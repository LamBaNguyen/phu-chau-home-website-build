const LOGO_SOURCE_URL = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/933123741_122093028723588739_730095647524794801_n-yPftgcGaQm66d42gVnZ3gMBQBhCcmo.jpg'

type BrandLogoProps = {
  alt?: string
  className?: string
}

export function BrandLogo({ alt = 'Phú Châu — Chọn chất lượng', className }: BrandLogoProps) {
  return (
    <picture className={className ? `brand-logo ${className}` : 'brand-logo'}>
      <source srcSet={LOGO_SOURCE_URL} />
      <img src="/phu-chau-logo.jpg" alt={alt} width={1024} height={1024} />
    </picture>
  )
}
