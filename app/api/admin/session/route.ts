import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { getAdminContext } from '@/lib/admin/server'

export async function GET() {
  const context = await getAdminContext()
  if (context) return NextResponse.json({ authenticated: true, user: { id: context.user.id, email: context.user.email }, role: context.role })
  const auth = await createClient()
  const { data: { user } } = await auth.auth.getUser()
  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase()
  if (!user && !bootstrapEmail) return NextResponse.json({ authenticated: false, canBootstrap: false }, { status: 401 })
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ authenticated: false, canBootstrap: false }, { status: 503 })
  const service = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { count, error } = await service.from('admin_profiles').select('user_id', { count: 'exact', head: true })
  if (error) return NextResponse.json({ authenticated: false, canBootstrap: false }, { status: 503 })
  const canBootstrap = Boolean(bootstrapEmail) && (count ?? 0) === 0 && (!user || user.email?.toLowerCase() === bootstrapEmail)
  if (!user) return NextResponse.json({ authenticated: false, canBootstrap }, { status: 401 })
  return NextResponse.json({ authenticated: false, canBootstrap, needsBootstrap: true }, { status: 403 })
}
