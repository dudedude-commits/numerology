import Link from 'next/link'
import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar, { DISCLAIMER } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import Crumbs from '@/components/seo/Crumbs'
import s from '@/components/seo/ref.module.css'
import { CATEGORIES, ROOT, entriesOf, PLANETS, type CategorySlug } from '@/lib/znachenie'
import { buildMetadata, ldBreadcrumbs } from '@/lib/seo'

export const dynamicParams = false
export function generateStaticParams() { return CATEGORIES.map((c) => ({ category: c.slug })) }
const find = (slug: string) => CATEGORIES.find((c) => c.slug === slug)

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const c = find((await params).category)
  if (!c) return {}
  return buildMetadata({ path: `${ROOT}/${c.slug}`, title: `${c.title}: значения — Зеркало`, description: c.lede })
}

export default async function Category({ params }: { params: Promise<{ category: string }> }) {
  const c = find((await params).category)
  if (!c) notFound()
  const list = entriesOf(c.slug as CategorySlug)
  const crumbs: [string, string][] = [['Главная', '/'], ['Значения', ROOT], [c.title, `${ROOT}/${c.slug}`]]
  // планеты в знаках и домах — группами по планете, остальное одним списком
  const grouped = c.slug.startsWith('planety-')
    ? PLANETS.map((p) => ({ h: p.ru, items: list.filter((e) => e.path.split('/').pop()!.startsWith(`${p.slug}-v-`)) }))
    : [{ h: '', items: list }]
  return (
    <>
      <Smoke strength={0.55} />
      <Bar />
      <main className={s.wrap}>
        <JsonLd data={ldBreadcrumbs(crumbs)} />
        <Crumbs items={crumbs} />
        <h1 className={s.h1}>{c.title}</h1>
        <p className={s.answer}>{c.lede}</p>
        {grouped.map((g) => (
          <section key={g.h || 'all'} className={s.sect}>
            {g.h && <h2>{g.h}</h2>}
            <ul className={s.links}>{g.items.map((e) => <li key={e.path}><Link href={e.path}>{e.h1}</Link></li>)}</ul>
          </section>
        ))}
        <div className={s.cta}>
          <p>Хотите видеть это для себя, а не по отдельности? Карта покажет все положения разом.</p>
          <Link className="btn" href="/#ritual">Построить свою карту бесплатно</Link>
        </div>
        <p className={s.source}>{DISCLAIMER}</p>
      </main>
    </>
  )
}
