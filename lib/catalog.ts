import type { SupabaseClient } from '@supabase/supabase-js'

export type SiteAssetName =
  | 'phu-chau-hero.png'
  | 'phu-chau-logo-clean.png'
  | 'phu-chau-logo-footer.png'
  | 'icon-light-32x32.png'
  | 'icon-dark-32x32.png'
  | 'apple-icon.png'

export function siteAssetUrl(fileName: SiteAssetName) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!supabaseUrl) throw new Error('NEXT_PUBLIC_SUPABASE_URL is required to load site images.')

  return new URL(`/storage/v1/object/public/phu-chau-media/site-assets/${encodeURIComponent(fileName)}`, supabaseUrl).toString()
}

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
  is_best_selling: boolean
  price?: number | string | null
  brands?: { name: string; slug: string } | { name: string; slug: string }[] | null
}

export function formatReferencePrice(price?: number | string | null) {
  if (price === null || price === undefined || price === '') return null
  const amount = typeof price === 'number' ? price : Number(price)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount)
}

export function publicImageUrl(client: SupabaseClient, path?: string | null) {
  if (!path) return null
  if (/^https:\/\//i.test(path)) return path
  return client.storage.from('phu-chau-media').getPublicUrl(path).data.publicUrl
}

export function brandLogoUrl(client: SupabaseClient, logoPath?: string | null, website?: string | null) {
  const savedLogo = publicImageUrl(client, logoPath)
  if (savedLogo) return savedLogo
  if (!website) return null

  try {
    const brandSite = new URL(website)
    if (!['http:', 'https:'].includes(brandSite.protocol)) return null
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(brandSite.origin)}&sz=128`
  } catch {
    return null
  }
}
