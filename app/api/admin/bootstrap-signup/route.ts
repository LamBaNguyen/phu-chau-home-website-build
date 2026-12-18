import { NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isSameOrigin } from '@/lib/admin/server'
import { z } from 'zod'

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(12).max(128) }).strict()

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 })
  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase()
  if (!bootstrapEmail) return NextResponse.json({ error: 'Chưa bật thiết lập quản trị ban đầu.' }, { status: 503 })
  let raw: unknown
  try { raw = await request.json() } catch { return NextResponse.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 }) }
  const parsed = schema.safeParse(raw)
  if (!parsed.success || parsed.data.email.toLowerCase() !== bootstrapEmail) return NextResponse.json({ error: 'Không thể tạo tài khoản với thông tin này.' }, { status: 400 })
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'Không thể tạo tài khoản lúc này.' }, { status: 503 })
  const service = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { count, error } = await service.from('admin_profiles').select('user_id', { count: 'exact', head: true })
  if (error || (count ?? 0) !== 0) return NextResponse.json({ error: 'Thiết lập ban đầu đã được sử dụng.' }, { status: 409 })
  const supabase = await createClient()
  const { error: signupError } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${new URL(request.url).origin}/auth/callback` },
  })
  if (signupError) return NextResponse.json({ error: 'Không thể tạo tài khoản. Hãy kiểm tra email và thử lại.' }, { status: 400 })
  return NextResponse.json({ ok: true, message: 'Hãy xác nhận email để kích hoạt quyền quản trị.' }, { status: 201 })
}
