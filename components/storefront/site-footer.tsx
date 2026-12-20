import Image from 'next/image'
import Link from 'next/link'
import { MessageCircle, PhoneCall } from 'lucide-react'
import { formatContactPhone, SHOPEE_URL } from '@/lib/contact'
import { siteAssetUrl } from '@/lib/catalog'

export function SiteFooter({ phone, zalo, hideQuickContact = false }: { phone?: string | null; zalo?: string | null; hideQuickContact?: boolean }) {
  const phoneDigits = phone?.replace(/\D/g, '') ?? ''
  const zaloPhone = phoneDigits.startsWith('84') ? `0${phoneDigits.slice(2)}` : phoneDigits
  const zaloHref = zalo?.trim() || (zaloPhone ? `https://zalo.me/${zaloPhone}` : null)

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Link className="footer-logo-link" href="/" aria-label="Phú Châu Home - Trang chủ">
            <Image className="footer-brand-logo" src={siteAssetUrl('phu-chau-logo-footer.png')} alt="" width={991} height={249} />
          </Link>
          <p>CHỌN CHẤT LƯỢNG</p>
          <span>Chọn lựa tinh tế cho không gian sống bền lâu.</span>
        </div>
        <div><h2>Khám phá</h2><Link href="/san-pham">Sản phẩm</Link><Link href="/thuong-hieu">Thương hiệu</Link><Link href="/bo-suu-tap">Bộ sưu tập</Link><Link href="/cam-hung">Cảm hứng sống</Link><Link href="/du-an">Công trình</Link><Link href="/gioi-thieu">Về chúng tôi</Link></div>
        <div><h2>Hỗ trợ</h2><Link href="/chinh-sach/bao-hanh">Chính sách bảo hành</Link><Link href="/chinh-sach/doi-tra">Chính sách đổi trả</Link><Link href="/chinh-sach/van-chuyen">Chính sách vận chuyển</Link><Link href="/cau-hoi-thuong-gap">Câu hỏi thường gặp</Link></div>
        <div><h2>Kết nối</h2><Link href="/lien-he">Liên hệ</Link>{phone && <a href={`tel:${phoneDigits}`}>Hotline {formatContactPhone(phone)}</a>}{zaloHref && <a href={zaloHref} target="_blank" rel="noopener noreferrer">Tư vấn qua Zalo</a>}<Link href="/showroom">Hệ thống showroom</Link></div>
      </div>
      <div className="shell footer-bottom"><span>© {new Date().getFullYear()} Phú Châu Home</span><span>CHỌN CHẤT LƯỢNG</span></div>
      {!hideQuickContact && (phone || zaloHref || SHOPEE_URL) && <nav className="quick-contact" aria-label="Liên hệ nhanh">
        {phone && <a className="quick-contact-link quick-contact-phone" href={`tel:${phone.replace(/\s+/g, '')}`}><PhoneCall aria-hidden="true" /><span>Gọi điện</span></a>}
        <a className="quick-contact-link quick-contact-shopee" href={SHOPEE_URL} target="_blank" rel="noopener noreferrer" aria-label="Mở gian hàng Phú Châu Home trên Shopee"><Image className="quick-contact-shopee-icon" src="/shopee-logo.svg" alt="" width={18} height={18} /><span>Shopee</span></a>
        {zaloHref && <a className="quick-contact-link quick-contact-zalo" href={zaloHref} target="_blank" rel="noopener noreferrer" aria-label="Mở Zalo để gọi hoặc nhắn tin"><MessageCircle aria-hidden="true" /><span>Zalo</span></a>}
      </nav>}
    </footer>
  )
}
