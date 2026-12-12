import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar, { DISCLAIMER } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import Crumbs from '@/components/seo/Crumbs'
import s from '@/components/seo/ref.module.css'
import { CATEGORIES, ROOT, entriesOf } from '@/lib/znachenie'
import { buildMetadata, ldBreadcrumbs, ldWebSite } from '@/lib/seo'

export const metadata = buildMetadata({
  path: ROOT,
  title: 'Значения в астрологии и нумерологии: справочник — Зеркало',
  description: 'Справочник толкований: планеты в знаках и домах, аспекты, числа судьбы, старшие арканы. Короткий ответ, источник и как прочитать это в своей карте.',
})

export default function Hub() {
  const crumbs: [string, string][] = [['Главная', '/'], ['Значения', ROOT]]
  return (
    <>
      <Smoke strength={0.55} />
      <Bar />
      <main className={s.wrap}>
        <JsonLd data={[ldWebSite(), ldBreadcrumbs(crumbs)]} />
        <Crumbs items={crumbs} />
        <h1 className={s.h1}>Значения</h1>
        <p className={s.answer}>Справочник толкований, на которых строится разбор: что значит планета в знаке и доме, аспекты между планетами, числа и арканы. Тексты написаны для «Зеркала» по классическим трактатам и астрологии XX века.</p>
        <ul className={s.grid}>
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link className={s.card} href={`${ROOT}/${c.slug}`}>{c.title} <small>{entriesOf(c.slug).length} страниц · {c.lede}</small></Link>
            </li>
          ))}
        </ul>
        <div className={s.cta}>
          <p>Всё это сразу для вашей даты, времени и места рождения: карта, планеты по знакам и домам, числа имени.</p>
          <Link className="btn" href="/#ritual">Построить свою карту бесплатно</Link>
        </div>
        <p className={s.source}>{DISCLAIMER}</p>
      </main>
    </>
  )
}
