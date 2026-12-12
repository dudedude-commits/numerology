import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar, { DISCLAIMER } from '@/components/Bar'
import Constellation from '@/components/Constellation'
import Ritual from '@/components/Ritual'
import { skyNow } from '@/lib/engine'
import { PRICE_KZT } from '@/lib/payments'
import { TOPICS } from '@/lib/topics'

export const revalidate = 60

export default function Home() {
  const sky = skyNow()
  const sun = sky.points.find((p) => p.id === 'sun')!, moon = sky.points.find((p) => p.id === 'moon')!
  return (
    <>
      <Smoke />
      <main className="page">
        <section className="hero" aria-labelledby="h">
          <Bar note={`Солнце ${sun.deg} · Луна ${moon.deg} · ${sky.moonPhase.toLowerCase()}`} />
          <Constellation sky={sky} label={`Небо сейчас, ${sky.label ?? 'над Алматы'}`} />
          <div />
          <div className="hero-foot">
            <h1 id="h" className="display">Небо, под которым вы родились, всё ещё помнит вас</h1>
            <div className="hero-side">
              <p>Проведите рукой по дыму, и проступит небо этой минуты. Назовите имя, день, час и место рождения, ответьте на пять вопросов о своей жизни, и мы прочтём вашу карту вместе.</p>
              <a className="btn" href="#ritual">Развеять дым</a>
            </div>
          </div>
        </section>

        <Ritual />

        <section className="contents" aria-labelledby="c-h">
          <div>
            <h2 id="c-h" className="section-h">Что откроется целиком</h2>
            <div className="price num">{PRICE_KZT.toLocaleString('ru-RU')} <small>₸</small></div>
            <p className="form-note">Карту и первые строки ответа вы увидите бесплатно и без регистрации. Полный разбор открывается после оплаты через Kaspi QR. Расчёт детерминированный: одни и те же данные всегда дают один и тот же разбор.</p>
            <p style={{ marginTop: 'var(--s5)' }}><Link className="btn quiet" href="/primer">Посмотреть пример разбора</Link></p>
          </div>
          <dl>
            <dt><img className="em" src="/img/generated/emblem-answer.webp" alt="" width={67} height={67} />Ответ на то, что вас занимает</dt>
            <dd>Собран из ваших ответов и карты: хозяин нужного дома, планеты в нём, их сила и связи.</dd>
            <dt><img className="em" src="/img/generated/emblem-year.webp" alt="" width={67} height={67} />Когда действовать</dt>
            <dd>Благоприятные окна и время проверок на ближайший год, с датами.</dd>
            <dt><img className="em" src="/img/generated/emblem-character.webp" alt="" width={67} height={67} />Ваши планеты и дома</dt>
            <dd>Каждая планета в знаке и доме простыми словами, со ссылкой на источник толкования.</dd>
            <dt><img className="em" src="/img/generated/emblem-name.webp" alt="" width={67} height={67} />Числа имени и даты</dt>
            <dd>Число пути, выражения и души, кармические уроки, личный год и каждый месяц года.</dd>
            <dt>Главные связи в карте</dt>
            <dd>Тёплые нити напряжения и лиловые нити поддержки между планетами.</dd>
          </dl>
        </section>

        <section className="contents" aria-labelledby="day-h" style={{ paddingTop: 0 }}>
          <div>
            <h2 id="day-h" className="section-h">Каждый день</h2>
          </div>
          <dl>
            <dt>Разбор по одной теме</dt>
            <dd>Тот же расчёт, но сразу про то, что болит.<span className="topics">{TOPICS.map((t) => <Link key={t.slug} className="btn quiet" href={`/tema/${t.slug}`}>{t.title}</Link>)}</span></dd>
            <dt><Link href="/tarot">Карта дня</Link></dt>
            <dd>Одна карта старинной колоды 1909 года на сегодня, по вашей дате рождения. Бесплатно.</dd>
          </dl>
        </section>

        <footer className="foot">
          <p>{DISCLAIMER}</p>
          <p>Положения планет считает собственный движок по теориям VSOP87 и ELP/MPP02, сверенный с эфемеридами NASA JPL. Данные рождения нужны только для расчёта.</p>
        </footer>
      </main>
    </>
  )
}
