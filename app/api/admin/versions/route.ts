import { NextResponse } from 'next/server'
import { z } from 'zod'
import { findAdminModule } from '@/lib/admin/modules'
import { normalizeAdminValues } from '@/app/api/admin/[module]/route'
import { getAdminContext, isSameOrigin } from '@/lib/admin/server'

const versionedModules = new Set(['products', 'categories', 'brands', 'posts', 'pages', 'banners', 'home_sections', 'collections', 'projects', 'showrooms'])
const updatedTables = new Set(['products', 'categories', 'brands', 'posts', 'pages', 'banners', 'home_sections', 'collections', 'projects', 'showrooms'])
function fail(message: string, status: number) { return NextResponse.json({ error: message }, { status }) }

export async function GET(request: Request) {
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return fail('Không có quyền xem lịch sử.', 403)
  const url = new URL(request.url)
  const moduleKey = url.searchParams.get('module') || ''
  const id = url.searchParams.get('id') || ''
  if (!versionedModules.has(moduleKey) || !z.string().uuid().safeParse(id).success) return fail('Yêu cầu không hợp lệ.', 400)
  const { data, error } = await context.client.from('activity_logs').select('id,action,entity_type,entity_id,details,created_at').eq('entity_type', moduleKey).eq('entity_id', id).in('action', ['update', 'restore']).order('created_at', { ascending: false }).limit(20)
  if (error) return fail('Không thể tải lịch sử.', 503)
  return NextResponse.json({ items: data ?? [] })
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail('Yêu cầu không hợp lệ.', 403)
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return fail('Không có quyền khôi phục nội dung.', 403)
  let body: unknown
  try { body = await request.json() } catch { return fail('Yêu cầu không hợp lệ.', 400) }
  const parsed = z.object({ module: z.string().min(1).max(40), id: z.string().uuid(), versionId: z.string().uuid() }).strict().safeParse(body)
  if (!parsed.success || !versionedModules.has(parsed.data.module)) return fail('Yêu cầu không hợp lệ.', 400)
  const module = findAdminModule(parsed.data.module)
  if (!module) return fail('Nội dung không hợp lệ.', 400)
  const { data: version, error: versionError } = await context.client.from('activity_logs').select('details').eq('id', parsed.data.versionId).eq('entity_type', parsed.data.module).eq('entity_id', parsed.data.id).maybeSingle()
  const details = version?.details as { before?: unknown } | null
  if (versionError || !details?.before || typeof details.before !== 'object' || Array.isArray(details.before)) return fail('Phiên bản không còn khả dụng.', 404)
  const beforeSnapshot = details.before as Record<string, unknown>
  const safeValues = Object.fromEntries(module.fields.filter((field) => field.name in beforeSnapshot).map((field) => [field.name, beforeSnapshot[field.name]]))
  const values = normalizeAdminValues(safeValues, module.fields)
  if (!values) return fail('Không thể khôi phục phiên bản này.', 400)
  if (updatedTables.has(module.table)) values.updated_at = new Date().toISOString()
  const { data: current } = await context.client.from(module.table).select('*').eq(module.primaryKey, parsed.data.id).maybeSingle()
  if (!current) return fail('Không tìm thấy nội dung.', 404)
  const { data: restored, error: restoreError } = await context.client.from(module.table).update(values).eq(module.primaryKey, parsed.data.id).select().maybeSingle()
  if (restoreError || !restored) return fail('Không thể khôi phục phiên bản.', 409)
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'restore', entity_type: parsed.data.module, entity_id: parsed.data.id, details: { before: current, after: restored, restored_from: parsed.data.versionId } })
  return NextResponse.json({ ok: true })
}
