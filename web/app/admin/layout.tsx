import { Unbounded, Golos_Text } from 'next/font/google'
import type { Metadata } from 'next'
import '../globals.css'

export const metadata: Metadata = { metadataBase: new URL(process.env.PUBLIC_URL || 'http://localhost:3000'), robots: { index: false, follow: false } }

const display = Unbounded({ weight: ['200', '300', '400'], subsets: ['latin', 'cyrillic'], variable: '--f-display', display: 'swap' })
const text = Golos_Text({ subsets: ['latin', 'cyrillic'], variable: '--f-text', display: 'swap' })

/** Страница владельца — только на русском, вне языковых адресов. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  )
}
