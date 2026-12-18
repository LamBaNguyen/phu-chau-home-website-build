import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ProductListingPage from '@/app/san-pham/page'

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug } = await params
  const filters = await searchParams
  const supabase = await createClient()
  const { data: category } = await supabase.from('categories').select('id,slug').eq('slug', slug).eq('is_published', true).maybeSingle()
  if (!category) notFound()
  return ProductListingPage({ searchParams: Promise.resolve({ ...filters, category: slug }) })
}
