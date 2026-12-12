import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import ReadingView from '@/components/ReadingView'
import { findCity } from '@/lib/cities'
import type { OrderData } from '@/lib/orders'

export const revalidate = 86400
export const metadata = { title: 'Пример разбора — Зеркало', description: 'Как выглядит полный разбор: натальная карта, ответ на вопрос, год по месяцам, планеты и числа имени.' }

const city = findCity('Алматы')!
// Человек вымышленный: так посетитель видит полный разбор до оплаты.
const SAMPLE: OrderData = {
  input: { fullName: 'Алия Сейткали', sex: 'female', year: 1992, month: 4, day: 3, hour: 14, minute: 20, timeUnknown: false, city: city.name, lat: city.lat, lon: city.lon, tz: city.tz, question: '' },
  answers: { focus: 'work', phase: 'stuck', decide: 'delay', fear: 'late', hope: 'clarity', note: 'Стоит ли уходить с работы и начинать своё дело' },
}

export default function Primer() {
  return (
    <>
      <Smoke strength={0.85} />
      <Bar />
      <main className="page">
        <ReadingView data={SAMPLE} paid sample />
        <p className="reading" style={{ paddingTop: 0 }}><Link className="btn" href="/#ritual">Узнать своё</Link></p>
      </main>
    </>
  )
}
