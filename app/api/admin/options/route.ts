import { NextResponse } from 'next/server'
import { getAdminContext } from '@/lib/admin/server'

const resources: Record<string, { table: string; id: string; label: string }> = {
  products: { table: 'products', id: 'id', label: 'name' }, categories: { table: 'categories', id: 'id', label: 'name' }, brands: { table: 'brands', id: 'id', label: 'name' }, collections: { table: 'collections', id: 'id', label: 'title' }, posts: { table: 'posts', id: 'id', label: 'title' }, product_attributes: { table: 'product_attributes', id: 'id', label: 'name' },
}

export async function GET(request: Request) {
  const context = await getAdminContext()
  if (!context) return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 })
  const url = new URL(request.url)
  const resource = resources[url.searchParams.get('resource') || '']
  if (!resource) return NextResponse.json({ error: 'Danh mục liên kết không hợp lệ.' }, { status: 400 })
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100).replace(/[%_,().]/g, '')
  let query = context.client.from(resource.table).select(`${resource.id},${resource.label}`).order(resource.label, { ascending: true }).limit(500)
  if (q) query = query.ilike(resource.label, `%${q}%`)
  const { data, error } = await query
  if (error) return NextResponse.json({ error: 'Không thể tải danh sách liên kết.' }, { status: 503 })
  const rows = (data ?? []) as unknown as Record<string, unknown>[]
  return NextResponse.json({ items: rows.map((item) => ({ id: item[resource.id], label: item[resource.label] })) })
}
