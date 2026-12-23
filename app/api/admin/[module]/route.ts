import { NextResponse } from 'next/server'
import { z } from 'zod'
import sanitizeHtml from 'sanitize-html'
import { findAdminModule } from '@/lib/admin/modules'
import { canAccessRole, getAdminContext, isSameOrigin } from '@/lib/admin/server'

function error(message: string, status: number) { return NextResponse.json({ error: message }, { status }) }
function recordKeyValues(module: NonNullable<ReturnType<typeof findAdminModule>>, id: string) {
  const fields = module.keyFields ?? [module.primaryKey]
  const parts = id.split(':')
  if (parts.length !== fields.length || parts.some((part) => !part || part.length > 100)) return null
  const values = Object.fromEntries(fields.map((field, index) => [field, parts[index]]))
  if (fields.some((field) => (field === 'id' || field.endsWith('_id')) && !z.string().uuid().safeParse(values[field]).success)) return null
  return values
}
function withRecordKey(query: any, values: Record<string, string>) {
  return Object.entries(values).reduce((current, [field, value]) => current.eq(field, value), query)
}

async function getProductTypeCategoryIds(client: any) {
  const { data: roots, error: rootsError } = await client.from('categories').select('id').is('parent_id', null)
  if (rootsError) return null
  const rootIds = (roots ?? []).map((root: { id: string }) => root.id)
  if (!rootIds.length) return []
  const { data: types, error: typesError } = await client.from('categories').select('id').in('parent_id', rootIds)
  return typesError ? null : (types ?? []).map((category: { id: string }) => category.id)
}

async function replaceProductType(client: any, productId: string, categoryId: string) {
  const categoryIds = await getProductTypeCategoryIds(client)
  if (!categoryIds || !categoryIds.includes(categoryId)) return false
  const { data: currentRows, error: readError } = await client.from('product_categories').select('category_id').eq('product_id', productId).in('category_id', categoryIds)
  if (readError) return false
  const previousIds = [...new Set((currentRows ?? []).map((row: { category_id: string }) => row.category_id))]
  const { error: deleteError } = await client.from('product_categories').delete().eq('product_id', productId).in('category_id', categoryIds)
  if (deleteError) return false
  const { error: insertError } = await client.from('product_categories').insert({ product_id: productId, category_id: categoryId })
  if (insertError) {
    if (previousIds.length) await client.from('product_categories').insert(previousIds.map((previousId) => ({ product_id: productId, category_id: previousId })))
    return false
  }
  return true
}

async function replaceProductImages(client: any, productId: string, paths: string[], productName: string) {
  const { data: previousImages, error: readError } = await client
    .from('product_images')
    .select('id')
    .eq('product_id', productId)
  if (readError) return false

  const uniquePaths = [...new Set(paths)]
  let insertedIds: string[] = []
  if (uniquePaths.length) {
    const { data: assets, error: assetError } = await client
      .from('media_assets')
      .select('file_path,mime_type,alt_text')
      .in('file_path', uniquePaths)
    if (assetError || assets?.length !== uniquePaths.length || assets.some((asset: { mime_type: string | null }) => !asset.mime_type?.startsWith('image/'))) return false

    const assetByPath = new Map<string, { alt_text: string | null }>(assets.map((asset: { file_path: string; alt_text: string | null }) => [asset.file_path, asset] as const))
    const { data: inserted, error: insertError } = await client
      .from('product_images')
      .insert(uniquePaths.map((file_path, sort_order) => ({
        product_id: productId,
        file_path,
        alt_text: assetByPath.get(file_path)?.alt_text || productName,
        sort_order,
      })))
      .select('id')
    if (insertError || !inserted) return false
    insertedIds = inserted.map((image: { id: string }) => image.id)
  }

  if (previousImages?.length) {
    const { error: deleteError } = await client
      .from('product_images')
      .delete()
      .in('id', previousImages.map((image: { id: string }) => image.id))
    if (deleteError) {
      if (insertedIds.length) await client.from('product_images').delete().in('id', insertedIds)
      return false
    }
  }

  return true
}
export function normalizeAdminValues(values: unknown, fields: NonNullable<ReturnType<typeof findAdminModule>>['fields']) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return null
  const input = values as Record<string, unknown>
  const allowed = new Map(fields.map((field) => [field.name, field]))
  if (Object.keys(input).some((key) => !allowed.has(key))) return null
  const result: Record<string, unknown> = {}
  for (const [key, field] of allowed) {
    if (!(key in input)) continue
    const value = input[key]
    if (field.kind === 'boolean') {
      if (typeof value !== 'boolean') return null
      result[key] = value
    } else if (field.kind === 'number') {
      if (value === '' || value === null) { result[key] = null; continue }
      const numberValue = typeof value === 'number' ? value : Number(value)
      if (!Number.isFinite(numberValue) || Math.abs(numberValue) > 1_000_000_000) return null
      result[key] = numberValue
    } else if (field.kind === 'json') {
      if (typeof value !== 'string' && (typeof value !== 'object' || value === null)) return null
      try { result[key] = typeof value === 'string' ? JSON.parse(value) : value } catch { return null }
    } else if (field.kind === 'datetime') {
      if (value === '' || value === null) { result[key] = null; continue }
      if (typeof value !== 'string' || value.length > 40 || Number.isNaN(Date.parse(value))) return null
      result[key] = new Date(value).toISOString()
    } else if (field.kind === 'relation') {
      if (value === '' || value === null) { if (field.required) return null; result[key] = null; continue }
      if (typeof value !== 'string' || !z.string().uuid().safeParse(value).success) return null
      result[key] = value
    } else {
      if (value === null || value === '') { if (field.required) return null; result[key] = null; continue }
      if (typeof value !== 'string' || value.length > (field.maxLength ?? 8000)) return null
      if (field.required && !value.trim()) return null
      if (field.kind === 'select' && !field.options?.includes(value)) return null
      result[key] = field.kind === 'richtext'
        ? sanitizeHtml(value, { allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'blockquote', 'h2', 'h3', 'h4', 'a'], allowedAttributes: { a: ['href', 'target', 'rel'] }, allowedSchemes: ['http', 'https', 'mailto'] })
        : value.trim()
    }
  }
  for (const field of fields) if (field.required && !(field.name in result)) return null
  return result
}

export async function GET(request: Request, { params }: { params: Promise<{ module: string }> }) {
  const { module: key } = await params
  const module = findAdminModule(key)
  const context = await getAdminContext()
  if (!module || !context || !canAccessRole(context.role, 'read', key)) return error('Không có quyền truy cập.', 403)
  const url = new URL(request.url)
  const search = (url.searchParams.get('q') || '').trim().slice(0, 100)
  const client = context.client
  let query = client.from(module.table).select('*').order(module.orderField, { ascending: module.orderAscending ?? false }).limit(100)
  if (search && module.searchField) query = query.ilike(module.searchField, `%${search.replace(/[%_,]/g, '')}%`)
  const { data, error: queryError } = await query
  if (queryError) return error('Không thể tải dữ liệu.', 503)
  let items = data ?? []
  if (key === 'products' && items.length) {
    const { data: imageRows, error: imageError } = await client
      .from('product_images')
      .select('product_id,file_path,sort_order')
      .in('product_id', items.map((item: Record<string, unknown>) => String(item.id)))
      .order('sort_order')
    if (imageError) return error('Không thể tải thư viện ảnh của sản phẩm.', 503)
    const imagesByProduct = new Map<string, string[]>()
    for (const image of imageRows ?? []) {
      const paths = imagesByProduct.get(image.product_id) ?? []
      paths.push(image.file_path)
      imagesByProduct.set(image.product_id, paths)
    }
    const typeCategoryIds = await getProductTypeCategoryIds(client)
    if (typeCategoryIds === null) return error('Không thể tải loại sản phẩm.', 503)
    const typeByProduct = new Map<string, string>()
    if (typeCategoryIds.length) {
      const { data: typeRows, error: typeError } = await client.from('product_categories').select('product_id,category_id').in('product_id', items.map((item: Record<string, unknown>) => String(item.id))).in('category_id', typeCategoryIds)
      if (typeError) return error('Không thể tải loại sản phẩm.', 503)
      for (const row of typeRows ?? []) if (!typeByProduct.has(row.product_id)) typeByProduct.set(row.product_id, row.category_id)
    }
    items = items.map((item: Record<string, unknown>) => ({ ...item, gallery_images: imagesByProduct.get(String(item.id)) ?? [], product_type_id: typeByProduct.get(String(item.id)) ?? '' }))
  }
  return NextResponse.json({ items, role: context.role })
}

export async function POST(request: Request, { params }: { params: Promise<{ module: string }> }) {
  const { module: key } = await params
  const module = findAdminModule(key)
  const context = await getAdminContext()
  if (!module || !context || module.readOnly || !canAccessRole(context.role, 'write', key)) return error('Không có quyền tạo nội dung.', 403)
  if (!isSameOrigin(request)) return error('Yêu cầu không hợp lệ.', 403)
  if (module.createRoles && !module.createRoles.includes(context.role)) return error('Không có quyền tạo nội dung.', 403)
  let body: unknown
  try { body = await request.json() } catch { return error('Dữ liệu không hợp lệ.', 400) }
  const parsed = z.object({ values: z.record(z.string(), z.unknown()), galleryImages: z.array(z.string().min(1).max(1000)).max(40).optional(), productTypeId: z.string().uuid().optional() }).safeParse(body)
  if (!parsed.success || (key !== 'products' && (parsed.data?.galleryImages !== undefined || parsed.data?.productTypeId !== undefined))) return error('Dữ liệu không hợp lệ.', 400)
  if (key === 'products' && !parsed.data.productTypeId) return error('Vui lòng chọn loại sản phẩm hợp lệ.', 400)
  const values = normalizeAdminValues(parsed.data.values, module.fields)
  if (!values) return error('Kiểm tra lại các trường bắt buộc và định dạng dữ liệu.', 400)
  const { data, error: writeError } = await context.client.from(module.table).insert(values).select().single()
  if (writeError) return error('Không thể lưu thay đổi. Hãy kiểm tra dữ liệu và các liên kết liên quan.', 400)
  if (key === 'products' && parsed.data.galleryImages !== undefined) {
    const saved = await replaceProductImages(context.client, String(data.id), parsed.data.galleryImages, String(values.name ?? 'Sản phẩm'))
    if (!saved) {
      await context.client.from('products').delete().eq('id', data.id)
      return error('Không thể lưu ảnh sản phẩm. Vui lòng kiểm tra các ảnh đã chọn rồi thử lại.', 400)
    }
  }
  if (key === 'products' && parsed.data.productTypeId) {
    const savedType = await replaceProductType(context.client, String(data.id), parsed.data.productTypeId)
    if (!savedType) {
      await context.client.from('products').delete().eq('id', data.id)
      return error('Không thể gán loại sản phẩm. Hãy chọn một loại hợp lệ rồi thử lại.', 400)
    }
  }
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'create', entity_type: key, entity_id: data[module.primaryKey] ?? null, details: { fields: [...Object.keys(values), ...(key === 'products' ? ['product_type_id'] : [])] } })
  return NextResponse.json({ item: data }, { status: 201 })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ module: string }> }) {
  const { module: key } = await params
  const module = findAdminModule(key)
  const context = await getAdminContext()
  if (!module || !context || module.readOnly || !canAccessRole(context.role, 'write', key)) return error('Không có quyền cập nhật nội dung.', 403)
  if (!isSameOrigin(request)) return error('Yêu cầu không hợp lệ.', 403)
  let body: unknown
  try { body = await request.json() } catch { return error('Dữ liệu không hợp lệ.', 400) }
  const parsed = z.object({ id: z.union([z.string().uuid(), z.string().min(1).max(100)]), values: z.record(z.string(), z.unknown()), galleryImages: z.array(z.string().min(1).max(1000)).max(40).optional(), productTypeId: z.string().uuid().optional() }).safeParse(body)
  if (!parsed.success || (key !== 'products' && (parsed.data?.galleryImages !== undefined || parsed.data?.productTypeId !== undefined))) return error('Dữ liệu không hợp lệ.', 400)
  if (key === 'products' && !parsed.data.productTypeId) return error('Vui lòng chọn loại sản phẩm hợp lệ.', 400)
  const values = normalizeAdminValues(parsed.data.values, module.fields)
  if (!values || Object.keys(values).length === 0) return error('Không có thay đổi hợp lệ.', 400)
  if ('updated_at' in Object(values)) values.updated_at = new Date().toISOString()
  const updatedTables = ['products', 'categories', 'brands', 'posts', 'pages', 'banners', 'home_sections', 'collections', 'projects', 'showrooms', 'inquiries', 'site_settings']
  if (updatedTables.includes(module.table)) values.updated_at = new Date().toISOString()
  const keyValues = recordKeyValues(module, parsed.data.id)
  if (!keyValues) return error('Mã nội dung không hợp lệ.', 400)
  const { data: before } = await withRecordKey(context.client.from(module.table).select('*'), keyValues).maybeSingle()
  if (!before) return error('Không tìm thấy nội dung cần cập nhật.', 404)
  const { data, error: writeError } = await withRecordKey(context.client.from(module.table).update(values), keyValues).select().maybeSingle()
  if (writeError || !data) return error('Không thể lưu thay đổi. Hãy kiểm tra dữ liệu và các liên kết liên quan.', 400)
  if (key === 'products' && parsed.data.productTypeId && !await replaceProductType(context.client, String(data.id), parsed.data.productTypeId)) return error('Thông tin sản phẩm đã lưu nhưng chưa cập nhật được loại sản phẩm. Hãy mở lại sản phẩm và thử lưu lại.', 503)
  const versionedModules = ['products', 'categories', 'brands', 'posts', 'pages', 'banners', 'home_sections', 'collections', 'projects', 'showrooms']
  const details = versionedModules.includes(key) ? { before, after: data } : { fields: Object.keys(values) }
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'update', entity_type: key, entity_id: data[module.primaryKey] ?? null, details })
  if (key === 'products' && parsed.data.galleryImages !== undefined) {
    const saved = await replaceProductImages(context.client, String(data.id), parsed.data.galleryImages, String(values.name ?? before.name ?? 'Sản phẩm'))
    if (!saved) return error('Thông tin sản phẩm đã lưu nhưng chưa cập nhật được thư viện ảnh. Hãy mở lại sản phẩm và thử lưu ảnh lần nữa.', 503)
  }
  return NextResponse.json({ item: data })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ module: string }> }) {
  const { module: key } = await params
  const module = findAdminModule(key)
  const context = await getAdminContext()
  if (!module || !context || module.readOnly || !canAccessRole(context.role, 'delete', key) || module.deleteRoles?.length === 0) return error('Không có quyền xóa nội dung.', 403)
  if (!isSameOrigin(request)) return error('Yêu cầu không hợp lệ.', 403)
  let body: unknown
  try { body = await request.json() } catch { return error('Dữ liệu không hợp lệ.', 400) }
  const parsed = z.object({ id: z.union([z.string().uuid(), z.string().min(1).max(100)]) }).safeParse(body)
  if (!parsed.success) return error('Dữ liệu không hợp lệ.', 400)
  if (key === 'media_assets') {
    const { data: asset, error: assetError } = await context.client.from('media_assets').select('file_path').eq('id', parsed.data.id).maybeSingle()
    if (assetError || !asset) return error('Không tìm thấy tệp trong thư viện.', 404)
    const references = await Promise.all([
      context.client.from('products').select('id').eq('main_image_path', asset.file_path).limit(1),
      context.client.from('categories').select('id').eq('image_path', asset.file_path).limit(1),
      context.client.from('brands').select('id').eq('logo_path', asset.file_path).limit(1),
      context.client.from('brands').select('id').eq('cover_path', asset.file_path).limit(1),
      context.client.from('posts').select('id').eq('cover_path', asset.file_path).limit(1),
      context.client.from('banners').select('id').eq('image_path', asset.file_path).limit(1),
      context.client.from('collections').select('id').eq('cover_path', asset.file_path).limit(1),
      context.client.from('projects').select('id').eq('cover_path', asset.file_path).limit(1),
      context.client.from('showrooms').select('id').eq('image_path', asset.file_path).limit(1),
      context.client.from('product_images').select('id').eq('file_path', asset.file_path).limit(1),
      context.client.from('home_sections').select('id,settings').limit(500),
    ])
    if (references.some((result) => result.error)) return error('Không thể xác minh việc sử dụng tệp. Không xóa được.', 503)
    const homeSectionUsesFile = (references[10].data ?? []).some((row) => JSON.stringify(row.settings).includes(asset.file_path))
    if (references.slice(0, 10).some((result) => result.data?.length) || homeSectionUsesFile) return error('Tệp đang được sử dụng trên website. Hãy gỡ ảnh khỏi nội dung trước khi xóa.', 409)
    const { error: storageError } = await context.client.storage.from('phu-chau-media').remove([asset.file_path])
    if (storageError) return error('Không thể xóa tệp khỏi bộ nhớ.', 503)
  }
  const keyValues = recordKeyValues(module, parsed.data.id)
  if (!keyValues) return error('Mã nội dung không hợp lệ.', 400)
  const { error: deleteError } = await withRecordKey(context.client.from(module.table).delete(), keyValues)
  if (deleteError) return error('Không thể xóa nội dung đang được tham chiếu.', 409)
  const entityId = Object.values(keyValues).length === 1 && z.string().uuid().safeParse(parsed.data.id).success ? parsed.data.id : null
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'delete', entity_type: key, entity_id: entityId, details: { key: entityId ? undefined : parsed.data.id } })
  return NextResponse.json({ ok: true })
}
