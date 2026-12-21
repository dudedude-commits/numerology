import Constellation from './Constellation'
import Pay from './Pay'
import Donate from './Donate'
import Forecast from './Forecast'
import { forecasts } from '@/lib/forecast'
import { report, toSky, deg } from '@/lib/engine'
import { answerQuiz } from '@/lib/answer'
import { toEngineInput } from '@/lib/validate'
import type { OrderData } from '@/lib/orders'
import { getDict, href, INTL, type Lang } from '@/i18n'

/** С октября прогноз строится на следующий год, чтобы окна не оказались в прошлом. */
export function forecastYear() { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear() }

/** Страница ответа: карта-созвездие, главное, ответ на вопрос; без оплаты — только первый абзац и Kaspi QR.
 *  donate: разбор открыт бесплатно, после ответа — блок добровольного доната. */
export default function ReadingView({ data, paid, pay, paidAt, sample = false, donate = false, pdfId, lang = 'ru' }: { data: OrderData; paid: boolean; pay?: { id: string; status: string }; paidAt?: string; sample?: boolean; donate?: boolean; pdfId?: string; lang?: Lang }) {
  const T = getDict(lang), t = T.reading
  const r = report({ ...toEngineInput(data.input), forecastYear: forecastYear() }, lang)
  const sky = toSky(r.chart, lang)
  const ans = answerQuiz(data.answers, r, lang)
  const P = (k: string) => r.chart.points.find((p) => p.id === k)!
  const i = data.input
  const born = `${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year}${i.timeUnknown ? `, ${t.timeUnknown}` : `, ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}`}, ${i.city}`
  const big3 = [
    { g: '☉', t: t.sun, v: deg(P('sun').lon, lang), s: t.sunSub },
    { g: '☽', t: t.moon, v: deg(P('moon').lon, lang), s: t.moonSub },
    ...(r.chart.houses ? [{ g: 'ASC', t: t.asc, v: deg(r.chart.houses.asc, lang), s: t.ascSub }] : []),
  ]
  const firstName = i.fullName.trim().split(/\s+/)[0]
  const pyText = ans.pyText.charAt(0).toUpperCase() + ans.pyText.slice(1)
  const pad = (n?: number) => String(n ?? 0).padStart(2, '0')
  const edit = `${href(lang, '/')}?${new URLSearchParams({ n: i.fullName, s: i.sex, d: `${i.year}-${pad(i.month)}-${pad(i.day)}`, ...(i.timeUnknown ? { u: '1' } : { t: `${pad(i.hour)}:${pad(i.minute)}` }) })}#ritual`
  const locked = [t.lockedMore(ans.paragraphs.length - ans.free.length, ans.topicAcc), t.lockedYear(r.annual.year), t.fc.locked, ...r.text.map((x) => `${x.title} (${x.items.length})`)]

  return (
    <>
      <section className="reading-top">
        <Constellation sky={sky} lang={lang} label={t.skyOf(born)} />
        <div className="lift">
          {sample && <span className="sample-flag">{t.sampleFlag}</span>}
          <p className="method-line">{t.methodLine}</p>
          <p className="who"><b>{i.fullName}</b> · {born}</p>
          <h1 className="display reading-h1">{t.h1(firstName)}</h1>
          <div className="big3">
            {big3.map((x) => (
              <div key={x.t}>
                <span className={x.g === 'ASC' ? 'k' : 'glyph'}>{x.g}</span>
                <span><b>{x.t}: {x.v}.</b> <span>{x.s}</span></span>
              </div>
            ))}
            <div>
              <span className="display num" style={{ fontSize: '1.7rem', color: 'var(--star)' }}>{r.annual.personalYear}</span>
              <span><b>{t.personalYear(r.annual.year, r.annual.personalYear)}</b> <span>{pyText}.</span></span>
            </div>
          </div>
          <a className="btn" href="#answer">{t.readAnswer}</a>
          {paid && pdfId && <a className="btn quiet" style={{ marginLeft: 'var(--s3)' }} href={`/api/reading/${encodeURIComponent(pdfId)}/pdf?lang=${lang}`} download>{T.pdf.download}</a>}
          {donate && <a className="btn quiet" style={{ marginLeft: 'var(--s3)' }} href="#donate">{T.donate.top}</a>}
          {(!paid || donate) && !sample && <p className="hint">{i.timeUnknown ? t.timeUnknownHint : t.checkTime} <a href={edit}>{t.editData}</a></p>}
        </div>
      </section>

      <section className="reading" id="answer" aria-labelledby="a-h">
        <h2 id="a-h">{t.about(ans.topicAcc)}</h2>
        <ul className="heard" aria-label={t.yourAnswers}>{ans.heard.map((h) => <li key={h}>{h}</li>)}</ul>
        <div className="answer">
          {(paid ? ans.paragraphs : ans.free).map((p, k) => <p key={k}>{p}</p>)}
        </div>
        {paid && donate && <Donate lang={lang} />}
        {!paid && pay && (
          <>
            <div className="locked">
              <p>{t.lockedH}</p>
              <ul>{locked.map((l) => <li key={l}>{l}</li>)}</ul>
              <p className="form-note">{t.primerHint} <a href={href(lang, '/primer')}>{t.primerLink}</a>.</p>
            </div>
            <Pay id={pay.id} initialStatus={pay.status} lang={lang} />
          </>
        )}
        {paid && (
          <>
            {!sample && paidAt && <p className="hint">{t.accessUntil(new Date(new Date(paidAt).getTime() + 365 * 864e5).toLocaleDateString(INTL[lang], { day: 'numeric', month: 'long', year: 'numeric' }))}</p>}
            {pdfId && (
              <p className="pdf-dl">
                <a className="btn quiet" href={`/api/reading/${encodeURIComponent(pdfId)}/pdf?lang=${lang}`} download>{T.pdf.download}</a>
                <span className="form-note">{T.pdf.downloadNote}</span>
              </p>
            )}
            <div className="basis">{t.basis}<ul>{ans.basis.map((b) => <li key={b}>{b}</li>)}</ul></div>

            <div className="sect">
              <h3>{t.yearByMonths(r.annual.year)}</h3>
              <p>{t.yearByMonthsNote(r.annual.personalYear)}</p>
              <div className="months num">{r.annual.personalMonths.map((m) => <div key={m.month}><small>{t.monthsShort[m.month - 1]}</small><b>{m.value}</b></div>)}</div>
            </div>

            <Forecast data={forecasts(r.chart, r.numerology.date, lang, ans.topic)} lang={lang} />

            {r.text.map((s) => (
              <div className="sect" key={s.id}>
                <h3>{s.title}</h3>
                {s.intro && <p>{s.intro}</p>}
                {s.items.map((it) => (
                  <div className="item" key={it.key}>
                    <h4>{it.title}{it.value && <small>{it.value}</small>}</h4>
                    {it.text.split(/\n\s*\n/).map((x, k) => <p key={k}>{x}</p>)}
                    <cite>{it.source}</cite>
                  </div>
                ))}
              </div>
            ))}
            <p className="form-note" style={{ marginTop: 'var(--s7)', maxWidth: 'var(--measure)' }}>{r.disclaimer} {T.disclaimer}</p>
          </>
        )}
      </section>
    </>
  )
}
