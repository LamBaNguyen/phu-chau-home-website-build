import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { getSharedComparisonTypes, mapProductComparisonTypes } from '@/lib/product-comparison'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(request: Request) {
  const url = new URL(request.url)
  const rawIds = url.searchParams.get('ids')
  if (!rawIds || rawIds.length > 110) return NextResponse.json({ error: 'Danh sách sản phẩm không hợp lệ.' }, { status: 400 })

  const ids = [...new Set(rawIds.split(','))]
  if (ids.length < 2 || ids.length > 3 || ids.some((id) => !uuidPattern.test(id))) {
    return NextResponse.json({ error: 'Danh sách sản phẩm không hợp lệ.' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: productRows, error: productError } = await supabase
    .from('products')
    .select('id,name,slug,sku,short_description,main_image_path,price,warranty_information,features,brands(name)')
    .in('id', ids)
    .eq('is_published', true)

  if (productError) return NextResponse.json({ error: 'Không thể tải thông tin sản phẩm.' }, { status: 500 })

  const products = productRows ?? []
  if (!products.length) return NextResponse.json({ products: [] })

  const productIds = products.map((product) => product.id)
  const { data: attributeRows, error: attributeError } = await supabase
    .from('product_attribute_values')
    .select('product_id,value,product_attributes(name,unit,sort_order)')
    .in('product_id', productIds)

  if (attributeError) return NextResponse.json({ error: 'Không thể tải thông số sản phẩm.' }, { status: 500 })

  const [{ data: productCategoryLinks, error: categoryLinksError }, { data: categories, error: categoriesError }] = await Promise.all([
    supabase.from('product_categories').select('product_id,category_id').in('product_id', productIds),
    supabase.from('categories').select('id,parent_id,name').eq('is_published', true),
  ])
  if (categoryLinksError || categoriesError) return NextResponse.json({ error: 'Không thể xác thực loại sản phẩm.' }, { status: 500 })
  const comparisonTypesByProduct = mapProductComparisonTypes(categories ?? [], productCategoryLinks ?? [])

  const attributesByProduct = new Map<string, { name: string; value: string; unit: string | null; sortOrder: number }[]>()
  for (const row of attributeRows ?? []) {
    const attribute = Array.isArray(row.product_attributes) ? row.product_attributes[0] : row.product_attributes
    if (!attribute?.name) continue
    const current = attributesByProduct.get(row.product_id) ?? []
    current.push({ name: attribute.name, value: row.value, unit: attribute.unit, sortOrder: attribute.sort_order })
    attributesByProduct.set(row.product_id, current)
  }

  const productById = new Map(products.map((product) => [product.id, product]))
  const orderedProducts = ids.flatMap((id) => {
    const product = productById.get(id)
    if (!product) return []
    const brand = Array.isArray(product.brands) ? product.brands[0] : product.brands
    const features = Array.isArray(product.features)
      ? product.features.slice(0, 8).map((feature: unknown) => {
          if (typeof feature === 'string') return feature.trim().slice(0, 300)
          try { return JSON.stringify(feature).slice(0, 300) } catch { return '' }
        }).filter(Boolean)
      : []

    return [{
      id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      shortDescription: product.short_description,
      imageUrl: publicImageUrl(supabase, product.main_image_path),
      brand: brand?.name ?? null,
      price: product.price === null ? null : Number(product.price),
      warranty: product.warranty_information,
      features,
      attributes: attributesByProduct.get(product.id) ?? [],
      types: comparisonTypesByProduct.get(product.id) ?? [],
    }]
  })

  if (orderedProducts.length >= 2) {
    if (orderedProducts.some((product) => product.types.length === 0)) {
      return NextResponse.json({ error: 'Một hoặc nhiều sản phẩm chưa được phân loại để so sánh.', code: 'unclassified' }, { status: 422 })
    }
    if (!getSharedComparisonTypes(orderedProducts).length) {
      return NextResponse.json({ error: 'Chỉ có thể so sánh các sản phẩm cùng loại.', code: 'different_types' }, { status: 422 })
    }
  }

  return NextResponse.json({ products: orderedProducts }, { headers: { 'Cache-Control': 'private, no-store' } })
}
