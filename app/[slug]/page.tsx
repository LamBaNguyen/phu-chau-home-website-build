import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { sanitizeContent } from '@/lib/sanitize-content'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

type Props = { params: Promise<{ slug: string }> }
const fallbacks: Record<string, { title: string; description: string }> = {
  'gioi-thieu': { title: 'Về Phú Châu Home', description: 'Thông tin giới thiệu đang được cập nhật. Liên hệ với đội ngũ Phú Châu Home để được tư vấn.' },
  'chinh-sach-bao-hanh': { title: 'Chính sách bảo hành', description: 'Chính sách bảo hành đang được cập nhật.' },
  'chinh-sach-doi-tra': { title: 'Chính sách đổi trả', description: 'Chính sách đổi trả đang được cập nhật.' },
  'chinh-sach-bao-mat': { title: 'Chính sách bảo mật', description: 'Chính sách bảo mật đang được cập nhật.' },
  'cau-hoi-thuong-gap': { title: 'Câu hỏi thường gặp', description: 'Câu trả lời cho các câu hỏi phổ biến đang được cập nhật.' },
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const supabase = await createClient()
  const { data } = await supabase.from('pages').select('title,seo_title,seo_description').eq('slug', slug).eq('status', 'published').maybeSingle()
  return data ? { title: data.seo_title || data.title, description: data.seo_description || undefined } : { title: fallbacks[slug]?.title ?? 'Không tìm thấy trang' }
}
export default async function ManagedPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient()
  const [{ data: page }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('pages').select('title,slug,content,seo_title,seo_description').eq('slug', slug).eq('status', 'published').maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!page && !fallbacks[slug]) notFound()
  const title = page?.title || fallbacks[slug]?.title || ''
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="managed-page shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>{title}</span></div><p className="eyebrow">PHÚ CHÂU HOME</p><h1>{title}</h1>{page?.content ? <div className="content-richtext" dangerouslySetInnerHTML={{ __html: sanitizeContent(page.content) }} /> : <p className="managed-empty">{fallbacks[slug]?.description}</p>}<Link className="button button-dark" href="/lien-he">Liên hệ tư vấn ↗</Link></main><SiteFooter phone={phone} /></>
}
