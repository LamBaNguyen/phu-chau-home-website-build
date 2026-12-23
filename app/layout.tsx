import { Analytics } from '@vercel/analytics/next'
import { Be_Vietnam_Pro } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { siteAssetUrl } from '@/lib/catalog'
import { ProductComparisonProvider } from '@/components/storefront/product-comparison-provider'
import { ImageCopyGuard } from '@/components/storefront/image-copy-guard'

const beVietnamPro = Be_Vietnam_Pro({ weight: ['400', '500', '600', '700'], subsets: ['latin', 'vietnamese'], variable: '--font-be-vietnam-pro', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL('https://phuchauhome.vn'),
  title: { default: 'Phú Châu Home | Chọn chất lượng', template: '%s | Phú Châu Home' },
  description: 'Thiết bị vệ sinh, thiết bị nhà bếp và nội thất được tuyển chọn cho không gian sống tinh tế. Liên hệ Phú Châu Home để được tư vấn.',
  applicationName: 'Phú Châu Home',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'Phú Châu Home',
    title: 'Phú Châu Home | Chọn chất lượng',
    description: 'Lựa chọn tinh tế cho không gian sống bền lâu.',
    images: [siteAssetUrl('phu-chau-hero.png')],
  },
  icons: {
    icon: [{ url: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    apple: siteAssetUrl('apple-icon.png'),
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f1f7fa',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className="bg-background">
      <body className={`${beVietnamPro.variable} font-sans antialiased`}>
        <ProductComparisonProvider>{children}</ProductComparisonProvider>
        <ImageCopyGuard />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
