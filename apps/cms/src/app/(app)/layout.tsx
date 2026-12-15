import type { Metadata, Viewport } from 'next'
import React from 'react'
import { brand } from '../../lib/brand'
import '../../mobile/app.css'

/** The mobile app (/app): its own root layout, separate from the Payload admin. */
export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.name}` },
  applicationName: brand.name,
  description: `Edit your website with ${brand.name}`,
  manifest: '/app/manifest.webmanifest',
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: 'default' },
  icons: { icon: '/app/icon?size=192', apple: '/app/icon?size=180' },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
  other: { 'cms-brand-logo': brand.logoUrl, 'mobile-web-app-capable': 'yes' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f6f5f2',
}

export default function AppRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
