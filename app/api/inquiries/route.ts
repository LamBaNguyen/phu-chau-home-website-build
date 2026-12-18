import { createHmac } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const inquirySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.union([z.string().trim().email().max(254), z.literal('')]).optional(),
  message: z.string().trim().max(5000).optional().default(''),
  productId: z.string().uuid().optional(),
  productName: z.string().trim().max(240).optional(),
}).strict()

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 })
  }

  const parsed = inquirySchema.safeParse(payload)
  if (!parsed.success) return NextResponse.json({ error: 'Vui lòng kiểm tra lại thông tin.' }, { status: 400 })

  const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const hmacSecret = process.env.SUPABASE_JWT_SECRET
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!ip || !hmacSecret || !supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Không thể lưu yêu cầu lúc này.' }, { status: 503 })
  }

  const ipDigest = createHmac('sha256', hmacSecret).update(ip).digest('hex')
  const supabase = createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await supabase.rpc('submit_site_inquiry', {
    p_full_name: parsed.data.fullName,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email || null,
    p_product_id: parsed.data.productId || null,
    p_product_name: parsed.data.productName || null,
    p_message: parsed.data.message || null,
    p_ip_digest: ipDigest,
  })

  if (error) return NextResponse.json({ error: 'Không thể lưu yêu cầu lúc này.' }, { status: 503 })
  if (data === 'rate_limited') return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429 })
  if (data !== 'ok') return NextResponse.json({ error: 'Vui lòng kiểm tra lại thông tin.' }, { status: 400 })
  return NextResponse.json({ ok: true }, { status: 201 })
}
