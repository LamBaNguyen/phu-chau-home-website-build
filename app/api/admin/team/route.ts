import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAdminContext, isSameOrigin } from '@/lib/admin/server'

export async function GET() {
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 })
  const { data, error } = await context.client.from('admin_profiles').select('user_id,role,is_active,created_at').order('created_at', { ascending: true })
  if (error) return NextResponse.json({ error: 'Không thể tải danh sách thành viên.' }, { status: 503 })
  const items = await Promise.all((data ?? []).map(async (profile) => {
    const { data: { user } } = await context.client.auth.admin.getUserById(profile.user_id)
    return { ...profile, email: user?.email ?? null }
  }))
  return NextResponse.json({ items })
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 })
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return NextResponse.json({ error: 'Không có quyền mời thành viên.' }, { status: 403 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 }) }
  const schema = z.object({ email: z.string().trim().email().max(254), role: z.enum(['owner', 'admin', 'editor']) }).strict()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 })
  if (context.role !== 'owner' && parsed.data.role !== 'editor') return NextResponse.json({ error: 'Chỉ chủ sở hữu mới có thể cấp quyền quản trị.' }, { status: 403 })
  const { data: invite, error: inviteError } = await context.client.auth.admin.inviteUserByEmail(parsed.data.email, { redirectTo: `${new URL(request.url).origin}/auth/callback` })
  if (inviteError || !invite.user) return NextResponse.json({ error: 'Không thể gửi lời mời. Email có thể đã được mời hoặc tài khoản đã tồn tại.' }, { status: 400 })
  const { error: profileError } = await context.client.from('admin_profiles').insert({ user_id: invite.user.id, role: parsed.data.role, is_active: true })
  if (profileError) return NextResponse.json({ error: 'Lời mời đã gửi nhưng chưa thể gán vai trò. Hãy liên hệ chủ sở hữu để xử lý.' }, { status: 409 })
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'invite', entity_type: 'admin_profiles', entity_id: invite.user.id, details: { role: parsed.data.role } })
  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 })
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return NextResponse.json({ error: 'Không có quyền quản lý thành viên.' }, { status: 403 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 }) }
  const parsed = z.object({ userId: z.string().uuid(), role: z.enum(['owner', 'admin', 'editor']).optional(), is_active: z.boolean().optional() }).strict().safeParse(body)
  if (!parsed.success || (!parsed.data.role && parsed.data.is_active === undefined)) return NextResponse.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 })
  const { data: target, error: lookupError } = await context.client.from('admin_profiles').select('role,is_active').eq('user_id', parsed.data.userId).maybeSingle()
  if (lookupError || !target) return NextResponse.json({ error: 'Không tìm thấy thành viên.' }, { status: 404 })
  if (context.role !== 'owner' && (target.role !== 'editor' || (parsed.data.role && parsed.data.role !== 'editor'))) return NextResponse.json({ error: 'Chỉ chủ sở hữu mới có thể thay đổi quyền quản trị.' }, { status: 403 })
  const removesOwner = target.role === 'owner' && (parsed.data.role !== undefined && parsed.data.role !== 'owner' || parsed.data.is_active === false)
  if (removesOwner) {
    const { count } = await context.client.from('admin_profiles').select('user_id', { count: 'exact', head: true }).eq('role', 'owner').eq('is_active', true)
    if ((count ?? 0) <= 1) return NextResponse.json({ error: 'Không thể gỡ hoặc vô hiệu hóa chủ sở hữu đang hoạt động cuối cùng.' }, { status: 409 })
  }
  const updates = { ...(parsed.data.role ? { role: parsed.data.role } : {}), ...(parsed.data.is_active !== undefined ? { is_active: parsed.data.is_active } : {}), updated_at: new Date().toISOString() }
  const { error: updateError } = await context.client.from('admin_profiles').update(updates).eq('user_id', parsed.data.userId)
  if (updateError) return NextResponse.json({ error: 'Không thể cập nhật thành viên.' }, { status: 409 })
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'update_role', entity_type: 'admin_profiles', entity_id: parsed.data.userId, details: updates })
  return NextResponse.json({ ok: true })
}
