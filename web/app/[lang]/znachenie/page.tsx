import Link from 'next/link'
import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar, { disclaimer } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import Crumbs from '@/components/seo/Crumbs'
import s from '@/components/seo/ref.module.css'
import { CATEGORIES, ROOT, REF_LANGS, entriesOf } from '@/lib/znachenie'
import { buildMetadata, ldBreadcrumbs, ldWebSite } from '@/lib/seo'

export const metadata = buildMetadata({
  path: ROOT,
  langs: REF_LANGS,
  title: 'Значения в астрологии и нумерологии: справочник — Зеркало неба',
  description: 'Справочник толкований: планеты в знаках и домах, аспекты, числа судьбы, старшие арканы. Короткий ответ, источник и как прочитать это в своей карте.',
})

export default async function Hub({ params }: { params: Promise<{ lang: string }> }) {
  if ((await params).lang !== 'ru') notFound()
  const crumbs: [string, string][] = [['Главная', '/'], ['Значения', ROOT]]
  return (
    <>
      <Smoke strength={0.55} />
      <Bar lang="ru" />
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
        <p className={s.source}>{disclaimer('ru')}</p>
      </main>
    </>
  )
}
