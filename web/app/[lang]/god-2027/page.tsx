import Link from 'next/link'
import { deep, personalYear, textsFor } from '@numerology/engine'
import Smoke from '@/components/Smoke'
import Bar, { disclaimer } from '@/components/Bar'
import JsonLd from '@/components/JsonLd'
import ShareYear from '@/components/ShareYear'
import s from '@/components/seo/ref.module.css'
import { GOD, GOD_PATH, GOD_YEAR, godImage, MONTH_DAYS, YEAR_NUMBERS, YEAR_TOPICS, yearTrace } from '@/lib/god'
import { absUrl, buildMetadata, ldFaq, ldWebApp, pathFor } from '@/lib/seo'
import { href, toLang } from '@/i18n'

/** ?d=15&m=4 — свой расчёт; ?n=3 — ссылка, которой поделились: число в картинке, а дата рождения никуда не уходит. */
type Query = { d?: string; m?: string; n?: string }
type SP = { params: Promise<{ lang: string }>; searchParams: Promise<Query> }

function read({ d, m, n }: Query) {
  const day = Number(d), month = Number(m), asked = d !== undefined || m !== undefined
  const valid = Number.isInteger(day) && Number.isInteger(month) && month >= 1 && month <= 12 && day >= 1 && day <= MONTH_DAYS[month - 1]
  const own = asked && valid ? { day, month, value: personalYear({ year: 2000, month, day }, GOD_YEAR).value } : null
  return { own, bad: asked && !valid, shared: !asked && /^[1-9]$/.test(n ?? '') ? Number(n) : null }
}

export async function generateMetadata({ params, searchParams }: SP) {
  const lang = toLang((await params).lang), q = await searchParams, t = GOD[lang]
  const { own, shared } = read(q), n = own?.value ?? shared
  return buildMetadata({
    lang, path: GOD_PATH, description: t.description, index: Object.keys(q).every((k) => !['d', 'm', 'n'].includes(k)),
    title: n ? `${t.result(n)}. ${t.yearTitle[n - 1]}. ${t.ask}` : t.metaTitle, ogImage: godImage(lang, n ?? undefined),
  })
}

export default async function GodPage({ params, searchParams }: SP) {
  const lang = toLang((await params).lang), t = GOD[lang]
  const { own, bad, shared } = read(await searchParams)
  const short = textsFor(lang).numerology.personalYear as Record<string, string>
  const D = deep(lang)
  return (
    <>
      <Smoke strength={0.55} />
      <Bar lang={lang} />
      <main className={s.wrap}>
        <JsonLd data={[ldWebApp({ lang, path: GOD_PATH, name: t.h1, description: t.description }), ldFaq(t.faq)]} />
        <h1 className={s.h1}>{t.h1}</h1>
        {shared && <p className={s.big}>{shared}</p>}
        <p className={s.answer}>{shared ? t.sharedLede(shared) : t.lede}</p>
        <form className={s.form} method="get" action={href(lang, GOD_PATH)}>
          <label>{t.day}
            <select name="d" required defaultValue={own?.day ?? ''}>
              <option value="" disabled>–</option>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </label>
          <label>{t.month}
            <select name="m" required defaultValue={own?.month ?? ''}>
              <option value="" disabled>–</option>
              {t.months.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
            </select>
          </label>
          <button className="btn solid" type="submit">{t.submit}</button>
        </form>
        {bad && <p className="form-err">{t.bad}</p>}
        {own && (
          <section className={s.result} aria-label={t.result(own.value)}>
            <p className={s.big}>{own.value}</p>
            <p className={s.trace}>{t.trace}: {yearTrace(own.day, own.month)}</p>
            <p className={s.answer}>{short[own.value]}</p>
            <h2 className={s.shareH}>{t.shareH}</h2>
            <ShareYear text={t.shareText(own.value, t.yearTitle[own.value - 1])} url={`${absUrl(pathFor(lang, GOD_PATH))}?n=${own.value}`}
              image={godImage(lang, own.value, true)} fileName={`2027-${own.value}.png`} labels={{ share: t.share, story: t.story, copy: t.copy, copied: t.copied }} />
            {YEAR_TOPICS.map((k) => (
              <div className={s.sect} key={k}><h2>{t.topics[k]}</h2><p>{D.topicYear(k, own.value)}</p></div>
            ))}
          </section>
        )}
        <div className={s.cta}>
          <p>{t.ctaText}</p>
          <Link className="btn" href={href(lang, '/#ritual')}>{t.ctaBtn}</Link>
        </div>
        <section className={s.sect}>
          <h2>{t.allH}</h2>
          <dl className={s.faq}>{YEAR_NUMBERS.map((n) => <div key={n}><dt>{t.result(n)}</dt><dd>{short[n]}</dd></div>)}</dl>
        </section>
        <section className={s.sect}><h2>{t.howH}</h2><p>{t.how}</p></section>
        <section className={s.sect}>
          <h2>{t.faqH}</h2>
          <dl className={s.faq}>{t.faq.map((f) => <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>)}</dl>
        </section>
        <p className={s.source}>{disclaimer(lang)}</p>
      </main>
    </>
  )
}
