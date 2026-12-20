import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import './globals.css'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'RayneOps Communications — AI business communications assistant',
  description: 'Train an AI assistant on your business, prepare accurate customer replies, and manage WhatsApp and email conversations from one governed workspace.',
}

export const viewport: Viewport = { themeColor: '#4648d4' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-screen">{children}</body>
    </html>
  )
}
