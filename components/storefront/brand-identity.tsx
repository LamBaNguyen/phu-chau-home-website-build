'use client'

import { useState } from 'react'

type BrandIdentityProps = {
  name: string
  logoUrl: string | null
  className?: string
}

export function BrandIdentity({ name, logoUrl, className = '' }: BrandIdentityProps) {
  const [logoFailed, setLogoFailed] = useState(false)

  return (
    <span className={`brand-identity ${className}`.trim()}>
      <span className="brand-identity-logo" aria-hidden="true">
        {logoUrl && !logoFailed ? (
          <img src={logoUrl} alt="" loading="lazy" onError={() => setLogoFailed(true)} />
        ) : (
          <span className="brand-identity-fallback">{name.slice(0, 1)}</span>
        )}
      </span>
      <span className="brand-identity-name">{name}</span>
    </span>
  )
}
