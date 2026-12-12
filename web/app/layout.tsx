import type { Metadata, Viewport } from 'next'
import { Unbounded, Golos_Text, Noto_Sans_Symbols } from 'next/font/google'
import './globals.css'

const display = Unbounded({ weight: ['200', '300', '400'], subsets: ['latin', 'cyrillic'], variable: '--f-display', display: 'swap' })
const text = Golos_Text({ subsets: ['latin', 'cyrillic'], variable: '--f-text', display: 'swap' })
const glyphs = Noto_Sans_Symbols({ subsets: ['symbols'], weight: ['400', '500'], variable: '--f-glyph', display: 'block' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_URL || 'http://localhost:3000'),
  title: 'Зеркало — ваша натальная карта и ответ по ней',
  description: 'Назовите имя, день, час и место рождения и задайте свой вопрос. Мы покажем небо в минуту вашего рождения и ответим по нему.',
}
export const viewport: Viewport = { themeColor: '#0d0812', colorScheme: 'dark' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${text.variable} ${glyphs.variable}`}>
      <body>{children}</body>
    </html>
  )
}
