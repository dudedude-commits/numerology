import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import ReadingView from '@/components/ReadingView'
import { sampleOrder } from '@/lib/sample'
import { getDict, href, toLang } from '@/i18n'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 86400
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang), t = getDict(lang).meta
  return buildMetadata({ lang, path: '/primer', title: t.primerTitle, description: t.primerDescription })
}

export default async function Primer({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang)
  return (
    <>
      <Smoke strength={0.85} />
      <Bar lang={lang} />
      <main className="page">
        <ReadingView data={sampleOrder(lang)} paid sample pdfId="primer" lang={lang} />
        <p className="reading" style={{ paddingTop: 0 }}><Link className="btn" href={href(lang, '/#ritual')}>{getDict(lang).reading.findOut}</Link></p>
      </main>
    </>
  )
}
