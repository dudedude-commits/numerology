import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Unbounded, Golos_Text, Noto_Sans_Symbols } from 'next/font/google'
import { LANGS, isLang, getDict } from '@/i18n'
import { buildMetadata, ldOrganization, ldWebSite, SITE_URL } from '@/lib/seo'
import JsonLd from '@/components/JsonLd'
import '../globals.css'

// cyrillic-ext — казахские буквы Ә Ғ Қ Ң Ө Ұ Ү Һ І
const display = Unbounded({ weight: ['200', '300', '400'], subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--f-display', display: 'swap' })
const text = Golos_Text({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--f-text', display: 'swap' })
const glyphs = Noto_Sans_Symbols({ subsets: ['symbols'], weight: ['400', '500'], variable: '--f-glyph', display: 'block' })

export const dynamicParams = false
export function generateStaticParams() { return LANGS.map((lang) => ({ lang })) }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  const t = getDict(lang).meta
  return {
    metadataBase: new URL(SITE_URL),
    ...buildMetadata({ lang, path: '/', title: t.title, description: t.description }),
  }
}
export const viewport: Viewport = { themeColor: '#0d0812', colorScheme: 'dark' }

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  return (
    <html lang={lang} className={`${display.variable} ${text.variable} ${glyphs.variable}`}>
      <body>
        <JsonLd data={[ldOrganization([], '/icon.png'), ldWebSite(lang)]} />
        {children}
      </body>
    </html>
  )
}
