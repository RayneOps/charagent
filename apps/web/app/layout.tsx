import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import './globals.css'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'CharAgent by RayneOps',
  description: 'Turn WhatsApp enquiries into bookings. You control prices and promises.',
}

export const viewport: Viewport = { themeColor: '#4648d4' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-screen">{children}</body>
    </html>
  )
}
