import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import TarotOfTheDay from '@/components/tarot/TarotOfTheDay'
import { drawTarot } from './actions'

export const metadata = { title: 'Карта дня — Зеркало', description: 'Ваша карта таро на сегодня по дате рождения.' }

export default function Page() {
  return (
    <>
      <Smoke strength={0.7} />
      <Bar />
      <main className="page">
        <TarotOfTheDay draw={drawTarot} />
        <p style={{ textAlign: 'center', paddingBottom: 'var(--s8)' }}><Link href="/">На главную</Link></p>
      </main>
    </>
  )
}
