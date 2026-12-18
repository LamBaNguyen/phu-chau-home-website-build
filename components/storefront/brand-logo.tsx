import Image from 'next/image'

type BrandLogoProps = {
  alt?: string
  className?: string
}

export function BrandLogo({ alt = 'Phú Châu Home', className }: BrandLogoProps) {
  return (
    <span className={className ? `brand-logo ${className}` : 'brand-logo'}>
      <Image src="/phu-chau-logo-clean.png" alt={alt} width={991} height={249} />
      <span className="brand-logo-tagline">CHÂU CHỌN CHẤT</span>
    </span>
  )
}
