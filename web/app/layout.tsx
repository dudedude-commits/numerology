import type { Metadata, Viewport } from 'next'
import { Oranienbaum, Golos_Text, Noto_Sans_Symbols } from 'next/font/google'
import './globals.css'

const display = Oranienbaum({ weight: '400', subsets: ['latin', 'cyrillic'], variable: '--f-display', display: 'swap' })
const text = Golos_Text({ subsets: ['latin', 'cyrillic'], variable: '--f-text', display: 'swap' })
const glyphs = Noto_Sans_Symbols({ subsets: ['symbols'], weight: ['400', '500'], variable: '--f-glyph', display: 'block' })

export const metadata: Metadata = {
  title: 'Зеркало — ответ по вашей натальной карте',
  description: 'Назовите имя, день, час и место рождения и задайте свой вопрос. Зеркало покажет небо в минуту вашего рождения и ответит по нему.',
}
export const viewport: Viewport = { themeColor: '#120d0a', colorScheme: 'dark' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${text.variable} ${glyphs.variable}`}>
      <body>{children}</body>
    </html>
  )
}
