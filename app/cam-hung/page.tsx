import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

export const metadata: Metadata = { title: 'Cảm hứng sống', description: 'Bài viết, ý tưởng và hướng dẫn từ Phú Châu Home.' }
export default async function JournalPage() {
  const supabase = await createClient()
  const now = new Date().toISOString()
  const [{ data: posts }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('posts').select('id,title,slug,excerpt,cover_path,author_name,published_at').eq('status', 'published').or(`published_at.is.null,published_at.lte.${now}`).order('published_at', { ascending: false }).limit(60),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>Cảm hứng sống</span></div><p className="eyebrow">GÓC CẢM HỨNG · PHÚ CHÂU HOME</p><h1>Ý tưởng cho<br />một tổ ấm riêng.</h1><p className="content-index-intro">Những bài viết và gợi ý được đội ngũ cập nhật trực tiếp.</p>{posts?.length ? <div className="article-grid">{posts.map((post) => <Link href={`/cam-hung/${post.slug}`} key={post.id} className="article-card">{post.cover_path ? <img src={publicImageUrl(supabase, post.cover_path) ?? ''} alt={post.title} /> : <div className="article-image-empty">PHÚ CHÂU HOME</div>}<div><small>{post.published_at ? new Date(post.published_at).toLocaleDateString('vi-VN') : 'PHÚ CHÂU HOME'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><span>Đọc bài viết →</span></div></Link>)}</div> : <div className="catalog-empty"><h2>Chưa có bài viết nào</h2><p>Góc cảm hứng đang được chuẩn bị.</p></div>}</main><SiteFooter phone={phone} /></>
}
