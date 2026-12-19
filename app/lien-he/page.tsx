import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { type Category } from '@/lib/catalog'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { InquiryForm } from '@/components/storefront/inquiry-form'
import { formatContactPhone } from '@/lib/contact'

export const metadata: Metadata = { title: 'Liên hệ & tư vấn', description: 'Liên hệ Phú Châu Home để được tư vấn lựa chọn thiết bị và nội thất phù hợp cho không gian sống.' }

export default async function ContactPage() {
  const supabase = await createClient()
  const [categoryResult, settingResult, showroomResult] = await Promise.all([
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').is('parent_id', null).eq('is_published', true).order('sort_order'),
    supabase.from('site_settings').select('setting_value').in('setting_key', ['contact']),
    supabase.from('showrooms').select('id,name,address,phone,hours,map_url').eq('is_published', true).order('sort_order'),
  ])
  const contact = (settingResult.data?.[0]?.setting_value ?? {}) as { phone?: string; email?: string; address?: string; zalo?: string }
  const showrooms = showroomResult.data ?? []
  return <><SiteHeader categories={(categoryResult.data ?? []) as Category[]} phone={contact.phone} /><main className="contact-page shell"><p className="eyebrow">PHÚ CHÂU HOME · CHỌN CHẤT LƯỢNG</p><h1>Hãy cùng bắt đầu<br />từ một cuộc trò chuyện.</h1><p className="contact-page-intro">Chia sẻ không gian bạn đang hoàn thiện. Đội ngũ Phú Châu Home sẽ liên hệ tư vấn theo nhu cầu của bạn.</p>
    <div className="contact-page-layout"><section className="contact-details"><h2>Thông tin liên hệ</h2>{contact.phone && <div><small>ĐIỆN THOẠI</small><a href={`tel:${contact.phone.replace(/\D/g, '')}`}>{formatContactPhone(contact.phone)}</a></div>}{contact.email && <div><small>EMAIL</small><a href={`mailto:${contact.email}`}>{contact.email}</a></div>}{contact.address && <div><small>ĐỊA CHỈ</small><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`} target="_blank" rel="noopener noreferrer" aria-label={`Mở bản đồ đến ${contact.address}`}>{contact.address}</a></div>}{contact.zalo && <div><small>NHẮN TIN</small><a href={contact.zalo} target="_blank" rel="noreferrer">Tư vấn qua Zalo ↗</a></div>}<div><small>FACEBOOK</small><a href="https://web.facebook.com/profile.php?id=61597662170077" target="_blank" rel="noopener noreferrer">Theo dõi Phú Châu Home trên Facebook ↗</a></div><div><small>SHOPEE</small><a href="https://vn.shp.ee/XpoEZdFf" target="_blank" rel="noopener noreferrer">Xem gian hàng Phú Châu Home trên Shopee ↗</a></div>{showrooms.map((showroom) => <div key={showroom.id}><small>SHOWROOM · {showroom.name}</small><p>{showroom.address}</p>{showroom.phone && <a href={`tel:${showroom.phone.replace(/\s+/g, '')}`}>{showroom.phone}</a>}{showroom.hours && <p>{showroom.hours}</p>}{showroom.map_url && <a href={showroom.map_url} target="_blank" rel="noreferrer">Xem bản đồ ↗</a>}</div>)}{!contact.phone && !contact.email && !contact.address && showrooms.length === 0 && <p>Thông tin liên hệ đang được cập nhật. Bạn có thể gửi yêu cầu qua biểu mẫu.</p>}</section>
      <section className="contact-form-card contact-page-form"><div><small>GỬI LỜI NHẮN</small><h2>Chúng tôi sẽ liên hệ</h2></div><InquiryForm /></section></div>
  </main><SiteFooter phone={contact.phone} zalo={contact.zalo} /></>
}
