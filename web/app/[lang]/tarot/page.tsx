import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import DayRhythm from '@/components/DayRhythm'
import TarotOfTheDay from '@/components/tarot/TarotOfTheDay'
import { drawTarot } from './actions'
import { getDict, href, toLang } from '@/i18n'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600 // ритм дня меняется в полночь по Алматы

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang), t = getDict(lang).meta
  return buildMetadata({ lang, path: '/tarot', title: t.tarotTitle, description: t.tarotDescription })
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang), t = getDict(lang).tarot
  return (
    <>
      <Smoke strength={0.7} />
      <Bar lang={lang} />
      <main className="page">
        <TarotOfTheDay draw={drawTarot} lang={lang} title={t.title} />
        <DayRhythm lang={lang} />
        <p style={{ textAlign: 'center', paddingBottom: 'var(--s8)' }}><Link href={href(lang, '/')}>{t.home}</Link></p>
      </main>
    </>
  )
}
