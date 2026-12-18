import { NextResponse } from 'next/server'
import { canAccessRole, getAdminContext } from '@/lib/admin/server'

const overviewTables = [
  { key: 'products', table: 'products' },
  { key: 'categories', table: 'categories' },
  { key: 'brands', table: 'brands' },
  { key: 'posts', table: 'posts' },
  { key: 'inquiries', table: 'inquiries' },
  { key: 'media_assets', table: 'media_assets' },
] as const

export async function GET() {
  const context = await getAdminContext()
  if (!context) return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 })

  const allowedTables = overviewTables.filter(({ key }) => canAccessRole(context.role, 'read', key))
  const results = await Promise.all(allowedTables.map(async ({ key, table }) => {
    const { count, error } = await context.client.from(table).select('*', { count: 'exact', head: true })
    return { key, count, error }
  }))

  if (results.some((result) => result.error)) {
    return NextResponse.json({ error: 'Không thể tải tổng quan nội dung.' }, { status: 503 })
  }

  return NextResponse.json({ counts: Object.fromEntries(results.map(({ key, count }) => [key, count ?? 0])) })
}
