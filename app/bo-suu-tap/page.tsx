import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

export const metadata: Metadata = { title: 'Bộ sưu tập', description: 'Khám phá các bộ sưu tập được tuyển chọn bởi Phú Châu Home.' }
export default async function CollectionIndexPage() {
  const supabase = await createClient()
  const [{ data: collections }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('collections').select('id,title,slug,description,cover_path').eq('status', 'published').order('created_at', { ascending: false }),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>Bộ sưu tập</span></div><p className="eyebrow">ĐƯỢC TUYỂN CHỌN BỞI PHÚ CHÂU HOME</p><h1>Bộ sưu tập cho<br />không gian sống.</h1><p className="content-index-intro">Những phối hợp sản phẩm được lựa chọn cho từng nhu cầu và phong cách.</p>{collections?.length ? <div className="collection-directory">{collections.map((collection) => <Link key={collection.id} href={`/bo-suu-tap/${collection.slug}`}>{collection.cover_path && <img src={publicImageUrl(supabase, collection.cover_path) ?? ''} alt="" />}<div><h2>{collection.title}</h2><p>{collection.description}</p><span>Khám phá bộ sưu tập ↗</span></div></Link>)}</div> : <div className="catalog-empty"><h2>Bộ sưu tập đang được cập nhật</h2><p>Các bộ sưu tập mới sẽ được chia sẻ tại đây.</p></div>}</main><SiteFooter phone={phone} /></>
}
