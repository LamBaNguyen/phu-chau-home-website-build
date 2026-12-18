import type { SupabaseClient } from '@supabase/supabase-js'

export type Category = {
  id: string
  parent_id: string | null
  name: string
  slug: string
  description: string | null
  image_path: string | null
  sort_order: number
}

export type Product = {
  id: string
  name: string
  slug: string
  sku: string | null
  short_description: string | null
  description?: string | null
  main_image_path: string | null
  brand_id: string | null
  is_featured: boolean
  is_new_arrival: boolean
  brands?: { name: string; slug: string } | { name: string; slug: string }[] | null
}

export function publicImageUrl(client: SupabaseClient, path?: string | null) {
  if (!path) return null
  if (/^https:\/\//i.test(path)) return path
  return client.storage.from('phu-chau-media').getPublicUrl(path).data.publicUrl
}
