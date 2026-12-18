import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'

export type AdminRole = 'owner' | 'admin' | 'editor'
export type AdminContext = { user: User; role: AdminRole; client: ReturnType<typeof createServiceClient> }

export async function getAdminContext() {
  const authClient = await createClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user || !user.email_confirmed_at) return null
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  const client = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  const { data: profile, error } = await client.from('admin_profiles').select('role,is_active').eq('user_id', user.id).maybeSingle()
  if (error || !profile?.is_active || !['owner', 'admin', 'editor'].includes(profile.role)) return null
  return { user, role: profile.role as AdminRole, client }
}

export function canAccessRole(role: AdminRole, operation: 'read' | 'write' | 'delete', moduleKey: string) {
  if (moduleKey === 'activity_logs') return operation === 'read' && role !== 'editor'
  if (moduleKey === 'site_settings') return role !== 'editor'
  if (moduleKey === 'inquiries') return role !== 'editor'
  if (operation === 'delete') return role !== 'editor'
  return true
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  return Boolean(origin && origin === new URL(request.url).origin)
}
