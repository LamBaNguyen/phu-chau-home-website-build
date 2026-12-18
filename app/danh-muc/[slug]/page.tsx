import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { type Category } from '@/lib/catalog'
import ProductListingPage from '@/app/san-pham/page'

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: category } = await supabase.from('categories').select('id,slug').eq('slug', slug).eq('is_published', true).maybeSingle()
  if (!category) notFound()
  return ProductListingPage({ searchParams: Promise.resolve({ category: slug }) })
}
