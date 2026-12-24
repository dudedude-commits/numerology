import Link from 'next/link'
import { notFound } from 'next/navigation'
import { lifePath } from '@numerology/engine'
import Smoke from '@/components/Smoke'
import Bar, { disclaimer } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import Crumbs from '@/components/seo/Crumbs'
import s from '@/components/seo/ref.module.css'
import { allEntries, lifePathEntryPath, NUMBERS, ROOT, REF_LANGS } from '@/lib/znachenie'
import { buildMetadata, ldBreadcrumbs, ldFaq, ldWebApp } from '@/lib/seo'

/** Бесплатный калькулятор числа судьбы (жизненного пути) — вход из поиска. Без JS: обычная GET-форма. */
const PATH = '/chislo-sudby'
const TITLE = 'Рассчитать число судьбы по дате рождения онлайн бесплатно — Зеркало неба'
const DESC = 'Калькулятор числа судьбы (жизненного пути): введите дату рождения и сразу получите число, ход расчёта и его значение. Бесплатно, без регистрации.'
type SP = { params: Promise<{ lang: string }>; searchParams: Promise<{ d?: string }> }

export async function generateMetadata({ searchParams }: SP) {
  const { d } = await searchParams
  // результат для конкретной даты не просится в индекс; canonical всегда на чистую страницу
  return buildMetadata({ langs: REF_LANGS, path: PATH, title: TITLE, description: DESC, index: !d })
}

function parse(d?: string) {
  const m = d?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const dt = new Date(Date.UTC(year, month - 1, day))
  if (year < 1900 || year > 2100 || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null
  return { year, month, day }
}

const FAQ = [
  { q: 'Что такое число судьбы?', a: 'Так в русской традиции часто называют число жизненного пути: главное число нумерологии, которое считается по полной дате рождения и описывает общий рисунок пути. Иногда «числом судьбы» называют число выражения по имени — оно есть в полном разборе.' },
  { q: 'Как считается число судьбы?', a: 'День, месяц и год рождения сокращаются до одной цифры по отдельности, затем складываются и сокращаются ещё раз. Мастер-числа 11, 22 и 33 не сокращаются.' },
  { q: 'Это бесплатно?', a: 'Да. Число и его значение бесплатны и без регистрации. Полный разбор с натальной картой, числами имени и прогнозом на год — платный.' },
]

export default async function LifePathCalc({ params, searchParams }: SP) {
  if ((await params).lang !== 'ru') notFound()
  const { d } = await searchParams
  const date = parse(d)
  const r = date ? lifePath(date) : null
  const entry = r ? allEntries().find((e) => e.path === lifePathEntryPath(r.value)) : null
  const crumbs: [string, string][] = [['Главная', '/'], ['Число судьбы', PATH]]
  return (
    <>
      <Smoke strength={0.55} />
      <Bar lang="ru" />
      <main className={s.wrap}>
        <JsonLd data={[ldBreadcrumbs(crumbs), ldWebApp({ path: PATH, name: 'Калькулятор числа судьбы', description: DESC }), ldFaq(FAQ)]} />
        <Crumbs items={crumbs} />
        <h1 className={s.h1}>Число судьбы по дате рождения</h1>
        <p className={s.answer}>Введите дату рождения: число жизненного пути посчитается сразу, с ходом расчёта и значением.</p>
        <form className={s.form} method="get" action={PATH}>
          <label>Дата рождения<input type="date" name="d" required min="1900-01-01" max="2100-12-31" defaultValue={d && date ? d : undefined} /></label>
          <button className="btn" type="submit">Рассчитать</button>
        </form>
        {d && !date && <p className="form-err">Не получилось прочитать дату. Выберите её в календаре.</p>}
        {r && (
          <section className={s.result} aria-live="polite">
            <p className={s.big}>{r.value}</p>
            <p className={s.trace}>Расчёт: {r.trace}</p>
            {entry && <p className={s.answer}>{entry.answer}</p>}
            <ul className={s.links}>
              <li><Link href={lifePathEntryPath(r.value)}>Подробнее о числе {r.value}</Link></li>
              <li><Link href="/tarot">Карта дня по вашей дате</Link></li>
            </ul>
          </section>
        )}
        <div className={s.cta}>
          <p>Число судьбы — одна цифра из десятка. В полном разборе к нему добавляются числа имени, личный год по месяцам и натальная карта, а ответ собирается под ваш вопрос.</p>
          <Link className="btn" href="/#ritual">Построить свою карту бесплатно</Link>
        </div>
        <section className={s.sect}>
          <h2>Вопросы и ответы</h2>
          <dl className={s.faq}>{FAQ.map((f) => <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>)}</dl>
        </section>
        <section className={s.sect}>
          <h2>Значения чисел</h2>
          <ul className={s.links}>{NUMBERS.map((k) => <li key={k}><Link href={`${ROOT}/chisla/chislo-${k}`}>Число {k}</Link></li>)}</ul>
        </section>
        <p className={s.source}>{disclaimer('ru')}</p>
      </main>
    </>
  )
}
