import Link from 'next/link'
import { getDict, href, type Lang } from '@/i18n'
import { rhythm } from '@/lib/rhythm'

/** Ритм дня: универсальные числа дня, месяца и года (по Алматы). Бесплатно, без данных посетителя. */
export default function DayRhythm({ lang }: { lang: Lang }) {
  const t = getDict(lang).rhythm, r = rhythm(lang)
  const date = new Intl.DateTimeFormat(lang === 'kk' ? 'kk-KZ' : lang === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(Date.UTC(r.date.y, r.date.m - 1, r.date.d))
  const cells: ['day' | 'month' | 'year', number][] = [['day', r.day], ['month', r.month], ['year', r.year]]
  return (
    <section className="rhythm" aria-labelledby="rhythm-h">
      <h2 id="rhythm-h" className="section-h">{t.h} <span className="rhythm-date">{date}</span></h2>
      <p className="rhythm-tone">{t.tone[String(r.day)]}</p>
      <dl className="rhythm-nums">
        {cells.map(([k, n]) => (
          <div key={k}><dt>{t[k]}</dt><dd><span className="num">{n}</span><small>{r.kw[k]}</small></dd></div>
        ))}
      </dl>
      <p className="rhythm-sub">{t.sub} <Link href={href(lang, '/#ritual')}>{t.more}</Link></p>
    </section>
  )
}
