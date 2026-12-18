import Link from 'next/link'
import { Search, Menu, Phone } from 'lucide-react'
import type { Category } from '@/lib/catalog'
import { BrandLogo } from '@/components/storefront/brand-logo'
import { formatContactPhone } from '@/lib/contact'

type SiteHeaderProps = { categories: Category[]; phone?: string | null }

export function SiteHeader({ categories, phone }: SiteHeaderProps) {
  const roots = categories.filter((category) => !category.parent_id)

  return (
    <>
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
            <BrandLogo className="brand-logo-header" alt="" />
          </Link>
          <form className="header-search" action="/san-pham" role="search">
            <label className="sr-only" htmlFor="site-search">Tìm sản phẩm</label>
            <Search aria-hidden="true" />
            <input id="site-search" name="q" placeholder="Tìm sản phẩm, thương hiệu..." />
            <button type="submit" aria-label="Tìm kiếm">Tìm</button>
          </form>
          <details className="mobile-search">
            <summary aria-label="Mở tìm kiếm"><Search aria-hidden="true" /></summary>
            <form action="/san-pham" role="search">
              <label className="sr-only" htmlFor="mobile-site-search">Tìm sản phẩm</label>
              <input id="mobile-site-search" name="q" placeholder="Tìm sản phẩm, thương hiệu..." />
              <button type="submit" aria-label="Tìm kiếm"><Search aria-hidden="true" /></button>
            </form>
          </details>
          <div className="header-contact">
            {phone ? <a className="contact-icon" href={`tel:${phone.replace(/\D/g, '')}`} aria-label={`Gọi hotline ${formatContactPhone(phone)}`}><Phone aria-hidden="true" /></a> : <Link className="contact-icon" href="/lien-he" aria-label="Liên hệ tư vấn"><Phone aria-hidden="true" /></Link>}
            <span><small>Hotline tư vấn</small>{phone ? <a href={`tel:${phone.replace(/\D/g, '')}`}>{formatContactPhone(phone)}</a> : <Link href="/lien-he">Liên hệ tư vấn</Link>}</span>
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
