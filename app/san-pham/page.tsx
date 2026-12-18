import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { type Category, type Product } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { ProductCard } from '@/components/storefront/product-card'

export const metadata: Metadata = {
  title: 'Sản phẩm thiết bị & nội thất',
  description: 'Khám phá danh mục thiết bị vệ sinh, nhà bếp, thiết bị nước, nội thất và vật liệu hoàn thiện tại Phú Châu Home.',
}

type SearchParams = Promise<{ q?: string; category?: string; brand?: string; sort?: string; page?: string; new?: string }>

export default async function ProductListingPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const query = (params.q || '').trim().slice(0, 100)
  const supabase = await createClient()
  const [categoryResult, brandResult, contactResult] = await Promise.all([
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).order('sort_order'),
    supabase.from('brands').select('id,name,slug').eq('is_published', true).order('name'),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const categories = (categoryResult.data ?? []) as Category[]
  const roots = categories.filter((item) => !item.parent_id)
  const activeCategory = categories.find((item) => item.slug === params.category)
  const activeBrand = (brandResult.data ?? []).find((item) => item.slug === params.brand)
  const selectedBrand = activeBrand?.id
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page || '1', 10) || 1))
  const pageSize = 24
  const sort = ['name', 'price'].includes(params.sort || '') ? params.sort! : 'recent'
  let productIds: string[] | null = null

  if (activeCategory) {
    const categoryIds = [activeCategory.id]
    let parents = [activeCategory.id]
    while (parents.length) {
      const children = categories.filter((item) => item.parent_id && parents.includes(item.parent_id))
      const newIds = children.map((item) => item.id).filter((id) => !categoryIds.includes(id))
      categoryIds.push(...newIds)
      parents = newIds
    }
    const { data: relations } = await supabase.from('product_categories').select('product_id').in('category_id', categoryIds)
    productIds = [...new Set((relations ?? []).map((row) => row.product_id))]
  }

  let productQuery = supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,brand_id,is_featured,is_new_arrival,price,created_at,brands(name,slug)', { count: 'exact' }).eq('is_published', true)
  if (query) productQuery = productQuery.ilike('name', `%${query.replace(/[%_]/g, '')}%`)
  if (productIds !== null) productQuery = productQuery.in('id', productIds)
  if (selectedBrand) productQuery = productQuery.eq('brand_id', selectedBrand)
  if (params.new === '1') productQuery = productQuery.eq('is_new_arrival', true)
  if (sort === 'name') productQuery = productQuery.order('name', { ascending: true })
  else if (sort === 'price') productQuery = productQuery.order('price', { ascending: true, nullsFirst: false })
  else productQuery = productQuery.order('created_at', { ascending: false })
  const { data: productRows, count } = await productQuery.range((page - 1) * pageSize, page * pageSize - 1)
  const contact = (contactResult.data?.setting_value ?? {}) as { phone?: string }
  const products = (productRows ?? []) as Product[]
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const filterPath = activeCategory ? `/danh-muc/${activeCategory.slug}` : '/san-pham'
  const pageUrl = (targetPage: number) => {
    const url = new URL(filterPath, 'https://phuchauhome.vn')
    if (query) url.searchParams.set('q', query)
    if (params.brand) url.searchParams.set('brand', params.brand)
    if (params.sort) url.searchParams.set('sort', params.sort)
    if (params.new === '1') url.searchParams.set('new', '1')
    if (targetPage > 1) url.searchParams.set('page', String(targetPage))
    return `${url.pathname}${url.search}`
  }

  return <><SiteHeader categories={roots} phone={contact.phone} /><main className="catalog-page shell">
    <div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>{activeCategory?.name || 'Sản phẩm'}</span></div>
    <div className="catalog-heading"><div><p className="eyebrow">DANH MỤC PHÚ CHÂU HOME</p><h1>{activeCategory?.name || 'Sản phẩm'}</h1><p>Khám phá danh mục được cập nhật trực tiếp từ Phú Châu Home.</p></div><span className="catalog-count">{total} sản phẩm</span></div>
    <nav className="catalog-filters" aria-label="Lọc theo danh mục"><Link className={!activeCategory ? 'active' : ''} href="/san-pham">Tất cả</Link>{roots.map((item) => <Link className={activeCategory?.id === item.id ? 'active' : ''} key={item.id} href={`/danh-muc/${item.slug}`}>{item.name}</Link>)}</nav>
    <form className="catalog-filter-form" action={filterPath} method="get">
      {query && <input type="hidden" name="q" value={query} />}
      <label>Thương hiệu<select name="brand" defaultValue={params.brand || ''}><option value="">Tất cả thương hiệu</option>{(brandResult.data ?? []).map((brand) => <option value={brand.slug} key={brand.id}>{brand.name}</option>)}</select></label>
      <label>Sắp xếp<select name="sort" defaultValue={sort}><option value="recent">Mới nhất</option><option value="name">Tên A–Z</option><option value="price">Giá thấp đến cao</option></select></label>
      <label className="catalog-new-filter"><input type="checkbox" name="new" value="1" defaultChecked={params.new === '1'} /> Hàng mới về</label>
      <button className="button button-dark" type="submit">Áp dụng bộ lọc</button>
    </form>
    {query && <p className="search-context">Kết quả tìm kiếm cho <strong>“{query}”</strong></p>}
    {products.length ? <div className="product-grid listing-grid">{products.map((product) => <ProductCard key={product.id} product={product} client={supabase} />)}</div> : <div className="catalog-empty"><span className="empty-mark">P</span><h2>{query || params.brand || params.new ? 'Chưa tìm thấy sản phẩm phù hợp' : 'Danh mục đang được cập nhật'}</h2><p>{query || params.brand || params.new ? 'Thử thay đổi bộ lọc hoặc liên hệ để được hỗ trợ tìm sản phẩm.' : 'Sản phẩm sẽ xuất hiện tại đây khi được cập nhật từ hệ thống quản trị.'}</p><Link className="button button-dark" href="/lien-he">Nhờ tư vấn tìm sản phẩm</Link></div>}
    {pages > 1 && <nav className="catalog-pagination" aria-label="Phân trang"><Link aria-disabled={page <= 1} href={pageUrl(Math.max(1, page - 1))}>← Trước</Link><span>Trang {page} / {pages}</span><Link aria-disabled={page >= pages} href={pageUrl(Math.min(pages, page + 1))}>Tiếp →</Link></nav>}
  </main><SiteFooter phone={contact.phone} /></>
}
