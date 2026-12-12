import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import ReadingView from '@/components/ReadingView'
import { ALMATY } from '@/lib/cities'
import type { OrderData } from '@/lib/orders'
import { getDict, href, toLang } from '@/i18n'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 86400
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang), t = getDict(lang).meta
  return buildMetadata({ lang, path: '/primer', title: t.primerTitle, description: t.primerDescription })
}

// Человек вымышленный: так посетитель видит полный разбор до оплаты. Имя — под язык страницы.
function sample(lang: ReturnType<typeof toLang>): OrderData {
  const s = getDict(lang).sample
  return {
    input: { fullName: s.fullName, sex: 'female', year: 1992, month: 4, day: 3, hour: 14, minute: 20, timeUnknown: false, city: lang === 'en' ? ALMATY.nameEn : ALMATY.name, placeId: ALMATY.id, lat: ALMATY.lat, lon: ALMATY.lon, tz: ALMATY.tz, question: '' },
    answers: { focus: 'work', phase: 'stuck', decide: 'delay', fear: 'late', hope: 'clarity', note: s.note },
  }
}

export default async function Primer({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang)
  return (
    <>
      <Smoke strength={0.85} />
      <Bar lang={lang} />
      <main className="page">
        <ReadingView data={sample(lang)} paid sample lang={lang} />
        <p className="reading" style={{ paddingTop: 0 }}><Link className="btn" href={href(lang, '/#ritual')}>{getDict(lang).reading.findOut}</Link></p>
      </main>
    </>
  )
}
