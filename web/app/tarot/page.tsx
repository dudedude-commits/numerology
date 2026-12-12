import Room from '@/components/Room'
import TarotOfTheDay from '@/components/tarot/TarotOfTheDay'
import { drawTarot } from './actions'

export const metadata = { title: 'Карта дня — Зеркало', description: 'Ваша карта таро на сегодня по дате рождения.' }

export default function Page() {
  return (
    <>
      <Room />
      <main>
        <TarotOfTheDay draw={drawTarot} />
        <p style={{ textAlign: 'center', paddingBottom: 'var(--s8)' }}><a href="/">Вернуться к зеркалу</a></p>
      </main>
    </>
  )
}
