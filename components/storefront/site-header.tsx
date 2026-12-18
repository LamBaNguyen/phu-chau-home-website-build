import Link from 'next/link'
import { Search, Menu, Phone, ArrowUpRight } from 'lucide-react'
import type { Category } from '@/lib/catalog'

type SiteHeaderProps = { categories: Category[]; phone?: string | null }

export function SiteHeader({ categories, phone }: SiteHeaderProps) {
  const roots = categories.filter((category) => !category.parent_id)

  return (
    <>
      <div className="announcement-bar">
        <p>Không gian đẹp bắt đầu từ lựa chọn đúng</p>
        <Link href="/lien-he">Tư vấn cùng chuyên gia <ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <header className="site-header">
        <div className="header-main shell">
          <details className="mobile-menu">
            <summary aria-label="Mở danh mục"><Menu aria-hidden="true" /></summary>
            <nav className="mobile-menu-panel" aria-label="Điều hướng trên điện thoại">
              <Link href="/san-pham">Tất cả sản phẩm</Link>
              {roots.map((category) => <Link key={category.id} href={`/danh-muc/${category.slug}`}>{category.name}</Link>)}
              <Link href="/thuong-hieu">Thương hiệu</Link>
              <Link href="/bo-suu-tap">Bộ sưu tập</Link>
              <Link href="/du-an">Công trình</Link>
              <Link href="/gioi-thieu">Về chúng tôi</Link>
              <Link href="/cam-hung">Cảm hứng sống</Link>
              <Link href="/lien-he">Liên hệ</Link>
            </nav>
          </details>
          <Link className="brand-mark" href="/" aria-label="Phú Châu Home - Trang chủ">
            <span className="brand-symbol" aria-hidden="true">P</span>
            <span className="brand-wordmark"><strong>PHÚ CHÂU</strong><small>H O M E</small></span>
          </Link>
          <form className="header-search" action="/san-pham" role="search">
            <label className="sr-only" htmlFor="site-search">Tìm sản phẩm</label>
            <Search aria-hidden="true" />
            <input id="site-search" name="q" placeholder="Tìm sản phẩm, thương hiệu..." />
            <button type="submit" aria-label="Tìm kiếm">Tìm</button>
          </form>
          <div className="header-contact">
            <span className="contact-icon"><Phone aria-hidden="true" /></span>
            <span><small>Hotline tư vấn</small>{phone ? <a href={`tel:${phone}`}>{phone}</a> : <Link href="/lien-he">Liên hệ tư vấn</Link>}</span>
          </div>
        </div>
        <nav className="desktop-nav shell" aria-label="Điều hướng chính">
          <Link href="/san-pham">Tất cả sản phẩm</Link>
          {roots.slice(0, 5).map((category) => <Link key={category.id} href={`/danh-muc/${category.slug}`}>{category.name}</Link>)}
          <Link href="/thuong-hieu">Thương hiệu</Link>
          <Link href="/bo-suu-tap">Bộ sưu tập</Link>
          <Link href="/cam-hung">Cảm hứng sống</Link>
          <Link href="/lien-he">Liên hệ</Link>
        </nav>
      </header>
    </>
  )
}
