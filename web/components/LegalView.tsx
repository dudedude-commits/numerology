import Bar from '@/components/Bar'
import { getDict, type Lang } from '@/i18n'
import type { LegalDoc } from '@/lib/legal'

/** Оферта и политика: спокойный текст без дыма, чтобы читалось как документ. */
export default function LegalView({ lang, doc }: { lang: Lang; doc: LegalDoc }) {
  const f = getDict(lang).footer
  const [y, m, d] = doc.updated.split('-')
  return (
    <>
      <Bar lang={lang} />
      <main className="page">
        <article className="reading legal">
          <h1 className="reading-h1">{doc.title}</h1>
          <p className="legal-date">{f.updated} {d}.{m}.{y}</p>
          <p>{doc.intro}</p>
          {doc.sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((p, i) => <p key={i}>{p}</p>)}
            </section>
          ))}
        </article>
      </main>
    </>
  )
}
