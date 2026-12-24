import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Unbounded, Golos_Text, Noto_Sans_Symbols } from 'next/font/google'
import localFont from 'next/font/local'
import { LANGS, isLang, getDict } from '@/i18n'
import { buildMetadata, ldOrganization, ldWebSite, INSTAGRAM_URL, SITE_URL } from '@/lib/seo'
import JsonLd from '@/components/JsonLd'
import '../globals.css'

const display = Unbounded({ weight: ['200', '300', '400'], subsets: ['latin', 'cyrillic', 'cyrillic-ext'], display: 'swap' })
// В Unbounded нет Ә Ғ Қ Ң Ө Ұ Ү Һ — они дорисованы из деталей самого Unbounded
// (scripts/build-kz-font.py) и подключаются только для этих букв (unicode-range).
const displayKz = localFont({
  src: [
    { path: '../../assets/fonts/unbounded-kz-200.woff2', weight: '200' },
    { path: '../../assets/fonts/unbounded-kz-300.woff2', weight: '300' },
    { path: '../../assets/fonts/unbounded-kz-400.woff2', weight: '400' },
  ],
  declarations: [{ prop: 'unicode-range', value: 'U+0492-0493, U+049A-049B, U+04A2-04A3, U+04AE-04B1, U+04BA-04BB, U+04D8-04D9, U+04E8-04E9' }],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})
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
    <html lang={lang} className={`${text.variable} ${glyphs.variable}`} style={{ '--f-display': `${displayKz.style.fontFamily}, ${display.style.fontFamily}` } as React.CSSProperties}>
      <body>
        <JsonLd data={[ldOrganization([INSTAGRAM_URL], '/icon.png'), ldWebSite(lang)]} />
        {children}
      </body>
    </html>
  )
}
