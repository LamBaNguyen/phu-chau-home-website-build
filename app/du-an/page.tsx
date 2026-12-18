import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

export const metadata: Metadata = { title: 'Dự án', description: 'Các công trình và không gian được Phú Châu Home đồng hành.' }
export default async function ProjectsPage() {
  const supabase = await createClient()
  const [{ data: projects }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('projects').select('id,title,slug,description,cover_path,location,completed_at').eq('status', 'published').order('completed_at', { ascending: false }),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>Dự án</span></div><p className="eyebrow">DẤU ẤN KHÔNG GIAN</p><h1>Từ ý tưởng<br />đến tổ ấm.</h1><p className="content-index-intro">Mỗi công trình bắt đầu bằng một cuộc trò chuyện về không gian và cách sống.</p>{projects?.length ? <div className="project-directory">{projects.map((project) => <Link className="project-directory-card" href={`/du-an/${project.slug}`} key={project.id}>{project.cover_path && <img src={publicImageUrl(supabase, project.cover_path) ?? ''} alt={project.title} />}<div><small>{project.location || 'PHÚ CHÂU HOME'}{project.completed_at && ` · ${new Date(project.completed_at).getFullYear()}`}</small><h2>{project.title}</h2><p>{project.description || 'Khám phá câu chuyện không gian.'}</p><span>Xem dự án ↗</span></div></Link>)}</div> : <div className="catalog-empty"><h2>Danh sách dự án đang được cập nhật</h2><p>Các công trình mới sẽ được chia sẻ tại đây.</p></div>}</main><SiteFooter phone={phone} /></>
}
