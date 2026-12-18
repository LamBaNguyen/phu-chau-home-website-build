import { BrandLogo } from '@/components/storefront/brand-logo'

export default function Loading() {
  return (
    <main className="page-loader" role="status" aria-live="polite" aria-busy="true" aria-label="Đang tải Phú Châu Home">
      <div className="page-loader__content">
        <BrandLogo className="page-loader__logo" />
        <p className="page-loader__message">Đang chuẩn bị không gian của bạn</p>
        <span className="page-loader__track" aria-hidden="true" />
      </div>
    </main>
  )
}
