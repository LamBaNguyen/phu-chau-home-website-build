import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { sanitizeContent } from '@/lib/sanitize-content'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

type Props = { params: Promise<{ slug: string }> }
const policyTitles: Record<string, string> = { 'bao-hanh': 'Chính sách bảo hành', 'doi-tra': 'Chính sách đổi trả', 'van-chuyen': 'Chính sách vận chuyển', 'bao-mat': 'Chính sách bảo mật' }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const supabase = await createClient(); const { data } = await supabase.from('pages').select('title,seo_title,seo_description').eq('slug', `chinh-sach-${slug}`).eq('status', 'published').maybeSingle(); return data ? { title: data.seo_title || data.title, description: data.seo_description || undefined } : { title: 'Chính sách Phú Châu Home' } }
export default async function PolicyPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient()
  const [{ data: page }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('pages').select('title,content').eq('slug', `chinh-sach-${slug}`).eq('status', 'published').maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!page && !policyTitles[slug]) notFound()
  const title = page?.title ?? policyTitles[slug]
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="managed-page shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>{title}</span></div><p className="eyebrow">THÔNG TIN DỊCH VỤ</p><h1>{title}</h1>{page?.content ? <div className="content-richtext" dangerouslySetInnerHTML={{ __html: sanitizeContent(page.content) }} /> : <p className="managed-empty">Nội dung chính sách đang được cập nhật. Liên hệ với đội ngũ Phú Châu Home để được hỗ trợ.</p>}</main><SiteFooter phone={phone} /></>
}
