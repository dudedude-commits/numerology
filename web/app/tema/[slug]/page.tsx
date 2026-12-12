import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar, { DISCLAIMER } from '@/components/Bar'
import Ritual from '@/components/Ritual'
import { TOPICS, findTopic } from '@/lib/topics'

export const dynamicParams = false
export function generateStaticParams() { return TOPICS.map((t) => ({ slug: t.slug })) }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const t = findTopic((await params).slug)
  return t ? { title: `${t.h1} — Зеркало`, description: t.lede } : {}
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = findTopic((await params).slug)
  if (!t) notFound()
  return (
    <>
      <Smoke />
      <Bar />
      <main className="page">
        <section className="ritual" style={{ paddingBottom: 0 }}>
          <h1 className="section-h" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}>{t.h1}</h1>
          <p className="lede" style={{ marginBottom: 0 }}>{t.lede}</p>
        </section>
        <Ritual focus={t.focus} />
        <footer className="foot"><p>{DISCLAIMER}</p></footer>
      </main>
    </>
  )
}
