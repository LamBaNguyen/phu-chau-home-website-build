import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { sanitizeContent } from '@/lib/sanitize-content'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const supabase = await createClient(); const { data } = await supabase.from('posts').select('title,excerpt,seo_title,seo_description,published_at').eq('slug', slug).eq('status', 'published').maybeSingle(); return data ? { title: data.seo_title || data.title, description: data.seo_description || data.excerpt || undefined, openGraph: { type: 'article', publishedTime: data.published_at ?? undefined } } : { title: 'Không tìm thấy bài viết' } }
export default async function JournalDetailPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient(); const now = new Date().toISOString()
  const [{ data: post }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('posts').select('title,slug,excerpt,content,cover_path,author_name,published_at,seo_title,seo_description').eq('slug', slug).eq('status', 'published').or(`published_at.is.null,published_at.lte.${now}`).maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!post) notFound()
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="article-detail shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><Link href="/cam-hung">Cảm hứng sống</Link><span>/</span><span>{post.title}</span></div><article><p className="eyebrow">PHÚ CHÂU HOME · CẢM HỨNG SỐNG</p><h1>{post.title}</h1><div className="article-meta">{post.author_name || 'Phú Châu Home'}{post.published_at && <><span>·</span>{new Date(post.published_at).toLocaleDateString('vi-VN')}</>}</div>{post.cover_path && <img className="article-detail-cover" src={publicImageUrl(supabase, post.cover_path) ?? ''} alt={post.title} />}{post.excerpt && <p className="article-detail-excerpt">{post.excerpt}</p>}<div className="content-richtext" dangerouslySetInnerHTML={{ __html: sanitizeContent(post.content) }} /></article><Link className="back-link" href="/cam-hung">← Trở lại cảm hứng sống</Link></main><SiteFooter phone={phone} /></>
}
