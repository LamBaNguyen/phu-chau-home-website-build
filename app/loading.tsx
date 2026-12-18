export default function Loading() {
  return (
    <main className="page-loader" role="status" aria-live="polite" aria-label="Đang tải Phú Châu Home">
      <div className="page-loader__content">
        <span className="page-loader__mark" aria-hidden="true">P</span>
        <p className="page-loader__name">PHÚ CHÂU HOME</p>
        <p className="page-loader__message">Đang chuẩn bị không gian của bạn</p>
        <span className="page-loader__track" aria-hidden="true" />
      </div>
    </main>
  )
}
