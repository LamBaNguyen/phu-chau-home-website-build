import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import type { Category } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { ProductComparisonView } from '@/components/storefront/product-comparison-view'

export const metadata: Metadata = {
  title: 'So sánh sản phẩm',
  description: 'Đối chiếu giá thị trường, thương hiệu và thông số sản phẩm tại Phú Châu Home.',
}

export default async function ProductComparisonPage() {
  const supabase = await createClient()
  const [categoriesResult, contactResult] = await Promise.all([
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null).order('sort_order'),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const contact = (contactResult.data?.setting_value ?? {}) as { phone?: string }

  return <><SiteHeader categories={(categoriesResult.data ?? []) as Category[]} phone={contact.phone} /><ProductComparisonView /><SiteFooter phone={contact.phone} hideQuickContact /></>
}
