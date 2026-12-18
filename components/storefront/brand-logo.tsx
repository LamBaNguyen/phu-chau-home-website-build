import Image from 'next/image'
import { siteAssetUrl } from '@/lib/catalog'

type BrandLogoProps = {
  alt?: string
  className?: string
}

export function BrandLogo({ alt = 'Phú Châu Home', className }: BrandLogoProps) {
  return (
    <span className={className ? `brand-logo ${className}` : 'brand-logo'}>
      <Image src={siteAssetUrl('phu-chau-logo-clean.png')} alt={alt} width={991} height={249} />
      <span className="brand-logo-tagline">CHỌN CHẤT LƯỢNG</span>
    </span>
  )
}
