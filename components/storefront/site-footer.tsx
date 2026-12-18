import Link from 'next/link'
import { BrandLogo } from '@/components/storefront/brand-logo'

export function SiteFooter({ phone, zalo }: { phone?: string | null; zalo?: string | null }) {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Link className="brand-mark brand-mark-light" href="/" aria-label="Phú Châu Home - Trang chủ"><BrandLogo className="brand-logo-footer" alt="" /></Link>
          <p>CHỌN CHẤT LƯỢNG</p>
          <span>Chọn lựa tinh tế cho không gian sống bền lâu.</span>
        </div>
        <div><h2>Khám phá</h2><Link href="/san-pham">Sản phẩm</Link><Link href="/thuong-hieu">Thương hiệu</Link><Link href="/bo-suu-tap">Bộ sưu tập</Link><Link href="/cam-hung">Cảm hứng sống</Link><Link href="/du-an">Công trình</Link><Link href="/gioi-thieu">Về chúng tôi</Link></div>
        <div><h2>Hỗ trợ</h2><Link href="/chinh-sach/bao-hanh">Chính sách bảo hành</Link><Link href="/chinh-sach/doi-tra">Chính sách đổi trả</Link><Link href="/chinh-sach/van-chuyen">Chính sách vận chuyển</Link><Link href="/cau-hoi-thuong-gap">Câu hỏi thường gặp</Link></div>
        <div><h2>Kết nối</h2><Link href="/lien-he">Liên hệ</Link>{phone && <a href={`tel:${phone}`}>Hotline {phone}</a>}{zalo && <a href={zalo} target="_blank" rel="noreferrer">Tư vấn qua Zalo</a>}<Link href="/showroom">Hệ thống showroom</Link></div>
      </div>
      <div className="shell footer-bottom"><span>© {new Date().getFullYear()} Phú Châu Home</span><span>CHỌN CHẤT LƯỢNG</span></div>
    </footer>
  )
}
