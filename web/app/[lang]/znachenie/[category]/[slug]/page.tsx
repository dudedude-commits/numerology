import Link from 'next/link'
import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar, { disclaimer } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import Crumbs from '@/components/seo/Crumbs'
import s from '@/components/seo/ref.module.css'
import { allEntries, findEntry, REF_LANGS } from '@/lib/znachenie'
import { buildMetadata, ldArticle, ldBreadcrumbs, ldFaq, METHOD_NAME, METHOD_NOTE } from '@/lib/seo'

export const dynamicParams = false
export function generateStaticParams() {
  return allEntries().map((e) => { const [, , category, slug] = e.path.split('/'); return { lang: 'ru', category, slug } })
}

type P = { params: Promise<{ lang: string; category: string; slug: string }> }
export async function generateMetadata({ params }: P) {
  const { category, slug } = await params
  const e = findEntry(category, slug)
  if (!e) return {}
  return buildMetadata({ langs: REF_LANGS, path: e.path, title: e.title, description: e.description, index: e.index, type: 'article', ogImage: `${e.path}/opengraph-image` })
}

export default async function EntryPage({ params }: P) {
  const { category, slug } = await params
  const e = findEntry(category, slug)
  if (!e) notFound()
  return (
    <>
      <Smoke strength={0.5} />
      <Bar lang="ru" />
      <main className={s.wrap}>
        <JsonLd data={[ldBreadcrumbs(e.crumbs), ldArticle({ path: e.path, headline: e.h1, description: e.description, image: e.image?.src ?? `${e.path}/opengraph-image` }), ...(e.faq.length ? [ldFaq(e.faq)] : [])]} />
        <Crumbs items={e.crumbs} />
        <article>
          <p className={s.glyph} aria-hidden>{e.glyph}</p>
          <h1 className={s.h1}>{e.h1}</h1>
          {e.badge && <p className={s.badge}>{e.badge}</p>}
          {e.image && <img className={s.card1909} src={e.image.src} alt={e.image.alt} width={300} height={483} loading="eager" />}
          <p className={s.answer}>{e.answer}</p>
          {e.sections.map((x) => (
            <section key={x.h} id={x.id} className={s.sect}>
              <h2>{x.h}</h2>
              {x.p.map((t, i) => <p key={i}>{t}</p>)}
            </section>
          ))}
          <div className={s.cta}>
            <p>Это общее толкование. В вашей карте его уточняют дом, знак и связи с другими планетами — их движок считает по вашим данным.</p>
            <Link className="btn" href={e.cta.href}>{e.cta.label}</Link>
          </div>
          {e.faq.length > 0 && <section className={s.sect}>
            <h2>Вопросы и ответы</h2>
            <dl className={s.faq}>{e.faq.map((f) => <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>)}</dl>
          </section>}
          {e.related.map((r) => (
            <section key={r.h} className={s.sect}>
              <h2>{r.h}</h2>
              <ul className={s.links}>{r.links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
            </section>
          ))}
          <section className={s.method}>
            <h2>Методика</h2>
            <p><strong>{METHOD_NAME}.</strong> {METHOD_NOTE}</p>
          </section>
          <p className={s.source}>Источник текста: {e.source}. {disclaimer('ru')}</p>
        </article>
      </main>
    </>
  )
}
