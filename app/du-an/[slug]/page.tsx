import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const supabase = await createClient(); const { data } = await supabase.from('projects').select('title,description').eq('slug', slug).eq('status', 'published').maybeSingle(); return data ? { title: data.title, description: data.description || undefined } : { title: 'Không tìm thấy dự án' } }
export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params; const supabase = await createClient()
  const [{ data: project }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('projects').select('title,slug,description,cover_path,location,completed_at').eq('slug', slug).eq('status', 'published').maybeSingle(),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  if (!project) notFound()
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="article-detail shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><Link href="/du-an">Dự án</Link><span>/</span><span>{project.title}</span></div><article><p className="eyebrow">DẤU ẤN KHÔNG GIAN · {project.location || 'PHÚ CHÂU HOME'}</p><h1>{project.title}</h1>{project.completed_at && <p className="article-meta">Hoàn thành {new Date(project.completed_at).toLocaleDateString('vi-VN')}</p>}{project.cover_path && <img className="article-detail-cover" src={publicImageUrl(supabase, project.cover_path) ?? ''} alt={project.title} />}<div className="content-richtext"><p>{project.description || 'Thông tin dự án đang được cập nhật.'}</p></div></article><Link className="back-link" href="/du-an">← Trở lại dự án</Link></main><SiteFooter phone={phone} /></>
}
