import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { type Category, type Product } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { ProductCard } from '@/components/storefront/product-card'
import { BrandLogo } from '@/components/storefront/brand-logo'
import { CatalogFilterToolbar, type CatalogActiveFilter } from '@/components/storefront/catalog-filter-toolbar'
import { mapProductComparisonTypes } from '@/lib/product-comparison'

export const metadata: Metadata = {
  title: 'Sản phẩm thiết bị & nội thất',
  description: 'Khám phá danh mục thiết bị vệ sinh, nhà bếp, thiết bị nước, nội thất và vật liệu hoàn thiện tại Phú Châu Home.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function ProductListingPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const param = (key: string) => {
    const value = params[key]
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
  }
  const query = param('q').slice(0, 100)
  const supabase = await createClient()
  const [categoryResult, brandResult, attributeResult, contactResult] = await Promise.all([
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).order('sort_order'),
    supabase.from('brands').select('id,name,slug').eq('is_published', true).order('name'),
    supabase.from('product_attributes').select('id,name,slug,unit,sort_order').order('sort_order').limit(6),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const categories = (categoryResult.data ?? []) as Category[]
  const roots = categories.filter((item) => !item.parent_id)
  const allTypeCategories = roots.flatMap((root) => categories.filter((item) => item.parent_id === root.id))
  const attributes = attributeResult.data ?? []
  const activeCategory = categories.find((item) => item.slug === param('category'))
  const typeCategories = activeCategory ? categories.filter((item) => item.parent_id === activeCategory.id) : []
  const typeOptions = activeCategory ? typeCategories : allTypeCategories
  const activeType = typeOptions.find((item) => item.slug === param('type'))
  const getCategoryTreeIds = (parentId: string) => {
    const ids = [parentId]
    let parents = [parentId]
    while (parents.length) {
      const children = categories.filter((item) => item.parent_id && parents.includes(item.parent_id)).map((item) => item.id).filter((id) => !ids.includes(id))
      ids.push(...children)
      parents = children
    }
    return ids
  }
  const activeBrand = (brandResult.data ?? []).find((item) => item.slug === param('brand'))
  const selectedBrand = activeBrand?.id
  const page = Math.max(1, Math.min(1000, Number.parseInt(param('page') || '1', 10) || 1))
  const pageSize = 24
  const sortParam = param('sort')
  const sort = ['name', 'price', 'price-desc'].includes(sortParam) ? sortParam : 'recent'
  let productIds: string[] | null = null

  if (activeCategory) {
    const categoryIds = getCategoryTreeIds(activeCategory.id)
    const { data: relations } = await supabase.from('product_categories').select('product_id').in('category_id', categoryIds)
    productIds = [...new Set((relations ?? []).map((row) => row.product_id))]
  }
  if (activeType) {
    const categoryIds = getCategoryTreeIds(activeType.id)
    const { data: relations } = await supabase.from('product_categories').select('product_id').in('category_id', categoryIds)
    const matchingProductIds = new Set((relations ?? []).map((row) => row.product_id))
    productIds = productIds === null ? [...matchingProductIds] : productIds.filter((id) => matchingProductIds.has(id))
  }

  const selectedAttributes = attributes.flatMap((attribute) => {
    const value = param(`attr_${attribute.id}`).slice(0, 80)
    return value ? [{ id: attribute.id, value }] : []
  })
  const attributeMatches = await Promise.all(selectedAttributes.map(async (attribute) => {
    const { data } = await supabase.from('product_attribute_values').select('product_id').eq('attribute_id', attribute.id).eq('value', attribute.value).limit(2000)
    return new Set((data ?? []).map((row) => row.product_id))
  }))
  for (const matchingIds of attributeMatches) {
    productIds = productIds === null ? [...matchingIds] : productIds.filter((id) => matchingIds.has(id))
  }

  let productQuery = supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,brand_id,is_featured,is_new_arrival,is_best_selling,price,created_at,brands(name,slug)', { count: 'exact' }).eq('is_published', true)
  const safeQuery = query.replace(/[\\,().:%_*\"]/g, '')
  if (safeQuery) {
    const normalizedQuery = safeQuery.toLocaleLowerCase('vi')
    const matchingBrandIds = (brandResult.data ?? [])
      .filter((brand) => brand.name.toLocaleLowerCase('vi').includes(normalizedQuery))
      .map((brand) => brand.id)
    const searchFilters = [`name.ilike.%${safeQuery}%`, `sku.ilike.%${safeQuery}%`]
    if (matchingBrandIds.length) searchFilters.push(`brand_id.in.(${matchingBrandIds.join(',')})`)
    productQuery = productQuery.or(searchFilters.join(','))
  }
  if (productIds !== null && productIds.length) productQuery = productQuery.in('id', productIds)
  if (selectedBrand) productQuery = productQuery.eq('brand_id', selectedBrand)
  if (param('new') === '1') productQuery = productQuery.eq('is_new_arrival', true)
  if (param('featured') === '1') productQuery = productQuery.eq('is_featured', true)
  if (sort === 'name') productQuery = productQuery.order('name', { ascending: true })
  else if (sort === 'price') productQuery = productQuery.order('price', { ascending: true, nullsFirst: false })
  else if (sort === 'price-desc') productQuery = productQuery.order('price', { ascending: false, nullsFirst: false })
  else productQuery = productQuery.order('created_at', { ascending: false })
  const result = productIds?.length === 0 ? { data: [], count: 0 } : await productQuery.range((page - 1) * pageSize, page * pageSize - 1)
  const productRows = result.data
  const count = result.count
  const contact = (contactResult.data?.setting_value ?? {}) as { phone?: string }
  const products = (productRows ?? []) as Product[]
  const { data: productCategoryLinks } = products.length
    ? await supabase.from('product_categories').select('product_id,category_id').in('product_id', products.map((product) => product.id))
    : { data: [] }
  const comparisonTypesByProduct = mapProductComparisonTypes(categories, productCategoryLinks ?? [])
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const filterPath = activeCategory ? `/danh-muc/${activeCategory.slug}` : '/san-pham'
  const brandValue = activeBrand?.slug ?? ''
  const typeValue = activeType?.slug ?? ''
  const attributeValues = Object.fromEntries(selectedAttributes.map((attribute) => [String(attribute.id), attribute.value]))
  const catalogHref = (changes: Record<string, string | null> = {}, targetPage = 1) => {
    const entries = new Map<string, string>()
    if (query) entries.set('q', query)
    if (brandValue) entries.set('brand', brandValue)
    if (typeValue) entries.set('type', typeValue)
    if (sort !== 'recent') entries.set('sort', sort)
    if (param('new') === '1') entries.set('new', '1')
    if (param('featured') === '1') entries.set('featured', '1')
    for (const [id, value] of Object.entries(attributeValues)) entries.set(`attr_${id}`, value)
    for (const [key, value] of Object.entries(changes)) {
      if (value) entries.set(key, value)
      else entries.delete(key)
    }
    if (targetPage > 1) entries.set('page', String(targetPage))
    const search = new URLSearchParams([...entries]).toString()
    return search ? `${filterPath}?${search}` : filterPath
  }
  const pageUrl = (targetPage: number) => catalogHref({}, targetPage)
  const clearFiltersHref = catalogHref({ brand: null, type: null, new: null, featured: null, ...Object.fromEntries(selectedAttributes.map((attribute) => [`attr_${attribute.id}`, null])) })
  const activeFilters = ([
    activeBrand ? { key: 'brand', label: `Thương hiệu: ${activeBrand.name}`, removeHref: catalogHref({ brand: null }) } : null,
    activeType ? { key: 'type', label: `Loại sản phẩm: ${activeType.name}`, removeHref: catalogHref({ type: null }) } : null,
    param('new') === '1' ? { key: 'new', label: 'Hàng mới về', removeHref: catalogHref({ new: null }) } : null,
    param('featured') === '1' ? { key: 'featured', label: 'Hàng nổi bật', removeHref: catalogHref({ featured: null }) } : null,
    ...selectedAttributes.map((attribute) => {
      const meta = attributes.find((item) => item.id === attribute.id)
      return { key: `attr_${attribute.id}`, label: `${meta?.name ?? 'Thông số'}: ${attribute.value}`, removeHref: catalogHref({ [`attr_${attribute.id}`]: null }) }
    }),
  ] as (CatalogActiveFilter | null)[]).filter((item): item is CatalogActiveFilter => item !== null)
  const typeGroups = activeCategory
    ? [{ label: null, options: typeCategories.map((item) => ({ slug: item.slug, name: item.name })) }]
    : roots.map((root) => ({ label: root.name, options: allTypeCategories.filter((item) => item.parent_id === root.id).map((item) => ({ slug: item.slug, name: item.name })) })).filter((group) => group.options.length > 0)
  const brandOptions = (brandResult.data ?? []).map((brand) => ({ slug: brand.slug, name: brand.name }))

  return <><SiteHeader categories={roots} phone={contact.phone} /><main className="catalog-page shell">
    <div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>{activeCategory?.name || 'Tất cả sản phẩm'}</span></div>
    <div className="catalog-heading"><div><p className="eyebrow">DANH MỤC PHÚ CHÂU HOME</p><h1>{activeCategory?.name || 'Tất cả sản phẩm'}</h1><p>Khám phá danh mục được cập nhật trực tiếp từ Phú Châu Home.</p></div><span className="catalog-count">{total} sản phẩm</span></div>
    <nav className="catalog-filters" aria-label="Lọc theo danh mục"><Link className={!activeCategory ? 'active' : ''} href="/san-pham">Tất cả</Link>{roots.map((item) => <Link className={activeCategory?.id === item.id ? 'active' : ''} key={item.id} href={`/danh-muc/${item.slug}`}>{item.name}</Link>)}</nav>
    <CatalogFilterToolbar
      action={filterPath}
      query={query}
      sort={sort}
      brands={brandOptions}
      brand={brandValue}
      typeGroups={typeGroups}
      typeValue={typeValue}
      newChecked={param('new') === '1'}
      featuredChecked={param('featured') === '1'}
      attributes={attributes.map((attribute) => ({ id: String(attribute.id), name: attribute.name, unit: attribute.unit ?? null }))}
      attributeValues={attributeValues}
      activeFilters={activeFilters}
      clearHref={clearFiltersHref}
    />
    {query && <p className="search-context">Kết quả tìm kiếm theo tên hoặc mã sản phẩm cho <strong>“{query}”</strong></p>}
    {products.length ? <div className="product-grid listing-grid">{products.map((product) => <ProductCard key={product.id} product={product} client={supabase} comparisonTypes={comparisonTypesByProduct.get(product.id) ?? []} />)}</div> : <div className="catalog-empty"><BrandLogo className="empty-mark" alt="" /><h2>{query || param('brand') || activeType || param('new') || param('featured') || selectedAttributes.length ? 'Chưa tìm thấy sản phẩm phù hợp' : 'Danh mục đang được cập nhật'}</h2><p>{query || param('brand') || activeType || param('new') || param('featured') || selectedAttributes.length ? 'Thử thay đổi bộ lọc hoặc liên hệ để được hỗ trợ tìm sản phẩm.' : 'Sản phẩm sẽ xuất hiện tại đây khi được cập nhật từ hệ thống quản trị.'}</p><Link className="button button-dark" href="/lien-he">Nhờ tư vấn tìm sản phẩm</Link></div>}
    {pages > 1 && <nav className="catalog-pagination" aria-label="Phân trang"><Link aria-disabled={page <= 1} href={pageUrl(Math.max(1, page - 1))}>← Trước</Link><span>Trang {page} / {pages}</span><Link aria-disabled={page >= pages} href={pageUrl(Math.min(pages, page + 1))}>Tiếp →</Link></nav>}
  </main><SiteFooter phone={contact.phone} /></>
}
