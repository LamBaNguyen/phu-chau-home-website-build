import { NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isSameOrigin } from '@/lib/admin/server'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 })
  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase()
  if (!bootstrapEmail) return NextResponse.json({ error: 'Chưa bật thiết lập quản trị ban đầu.' }, { status: 503 })
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user || !user.email_confirmed_at || user.email?.toLowerCase() !== bootstrapEmail) return NextResponse.json({ error: 'Tài khoản chưa được xác thực hoặc không đủ điều kiện.' }, { status: 403 })
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'Không thể thiết lập quản trị lúc này.' }, { status: 503 })
  const service = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { count, error: countError } = await service.from('admin_profiles').select('user_id', { count: 'exact', head: true })
  if (countError || (count ?? 0) !== 0) return NextResponse.json({ error: 'Thiết lập ban đầu đã được sử dụng.' }, { status: 409 })
  const { error } = await service.from('admin_profiles').insert({ user_id: user.id, role: 'owner', is_active: true })
  if (error) return NextResponse.json({ error: 'Không thể thiết lập quản trị lúc này.' }, { status: 409 })
  await service.from('activity_logs').insert({ actor_id: user.id, action: 'bootstrap_owner', entity_type: 'admin_profiles', entity_id: user.id, details: {} })
  return NextResponse.json({ ok: true })
}
