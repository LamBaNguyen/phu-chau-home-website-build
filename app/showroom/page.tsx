import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { publicImageUrl } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'

export const metadata: Metadata = { title: 'Hệ thống showroom', description: 'Thông tin showroom và giờ mở cửa của Phú Châu Home.' }
export default async function ShowroomsPage() {
  const supabase = await createClient()
  const [{ data: showrooms }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('showrooms').select('id,name,address,phone,hours,map_url,image_path').eq('is_published', true).order('sort_order'),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>Hệ thống showroom</span></div><p className="eyebrow">GẶP GỠ PHÚ CHÂU HOME</p><h1>Không gian trải nghiệm.</h1><p className="content-index-intro">Tìm showroom gần bạn và kết nối với đội ngũ tư vấn.</p>{showrooms?.length ? <div className="showroom-directory">{showrooms.map((shop) => <article key={shop.id}>{shop.image_path && <img src={publicImageUrl(supabase, shop.image_path) ?? ''} alt={shop.name} />}<div><p className="eyebrow">SHOWROOM PHÚ CHÂU HOME</p><h2>{shop.name}</h2><p>{shop.address}</p>{shop.hours && <small>Giờ mở cửa · {shop.hours}</small>}{shop.phone && <a href={`tel:${shop.phone.replace(/\s+/g, '')}`}>{shop.phone}</a>}{shop.map_url && <a href={shop.map_url} target="_blank" rel="noreferrer">Xem bản đồ ↗</a>}</div></article>)}</div> : <div className="catalog-empty"><h2>Thông tin showroom đang được cập nhật</h2><p>Liên hệ để được tư vấn và tìm địa điểm phù hợp.</p><Link className="button button-dark" href="/lien-he">Liên hệ tư vấn</Link></div>}</main><SiteFooter phone={phone} /></>
}
