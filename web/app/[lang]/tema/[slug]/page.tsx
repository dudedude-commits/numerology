import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import Ritual from '@/components/Ritual'
import { donationMode } from '@/lib/payments'
import { TOPICS, findTopic } from '@/lib/topics'
import { getDict, LANGS, toLang } from '@/i18n'
import { buildMetadata } from '@/lib/seo'

export const dynamicParams = false
export function generateStaticParams() { return LANGS.flatMap((lang) => TOPICS.map((t) => ({ lang, slug: t.slug }))) }
export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const p = await params, lang = toLang(p.lang), tp = findTopic(p.slug)
  if (!tp) return {}
  const d = getDict(lang), t = d.topics[tp.slug]
  return buildMetadata({ lang, path: `/tema/${tp.slug}`, title: d.meta.topicTitle(t.h1), description: t.lede })
}

export default async function TopicPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const p = await params, lang = toLang(p.lang)
  const tp = findTopic(p.slug)
  if (!tp) notFound()
  const d = getDict(lang), t = d.topics[tp.slug]
  return (
    <>
      <Smoke />
      <Bar lang={lang} />
      <main className="page">
        <section className="ritual" style={{ paddingBottom: 0 }}>
          <h1 className="section-h" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}>{t.h1}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>{t.lede}</p>
        </section>
        <Ritual focus={tp.focus} donate={donationMode()} lang={lang} />
        <footer className="foot"><p>{d.disclaimer}</p></footer>
      </main>
    </>
  )
}
