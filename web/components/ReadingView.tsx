import Constellation from './Constellation'
import Pay from './Pay'
import { report, toSky, deg } from '@/lib/engine'
import { answerQuiz } from '@/lib/answer'
import { toEngineInput } from '@/lib/validate'
import type { OrderData } from '@/lib/orders'
import { getDict, type Lang } from '@/i18n'

/** С октября прогноз строится на следующий год, чтобы окна не оказались в прошлом. */
export function forecastYear() { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear() }

/** Страница ответа: карта-созвездие, главное, ответ на вопрос; без оплаты — только первый абзац и Kaspi QR. */
export default function ReadingView({ data, paid, pay, sample = false, lang = 'ru' }: { data: OrderData; paid: boolean; pay?: { id: string; status: string }; sample?: boolean; lang?: Lang }) {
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

  return (
    <>
      <section className="reading-top">
        <Constellation sky={sky} lang={lang} label={t.skyOf(born)} />
        <div className="lift">
          {sample && <span className="sample-flag">{t.sampleFlag}</span>}
          <p className="who"><b>{i.fullName}</b> · {born}</p>
          <h1 className="display" style={{ fontSize: 'clamp(2.6rem, 5vw, 4.4rem)', margin: 0 }}>{t.h1}</h1>
          <div className="big3">
            {big3.map((x) => (
              <div key={x.t}>
                <span className={x.g === 'ASC' ? 'k' : 'glyph'}>{x.g}</span>
                <span><b>{x.t}: {x.v}.</b> <span>{x.s}</span></span>
              </div>
            ))}
            <div>
              <span className="display num" style={{ fontSize: '1.7rem', color: 'var(--star)' }}>{r.annual.personalYear}</span>
              <span><b>{t.personalYear(r.annual.year)}</b> <span>{t.personalYearSub}</span></span>
            </div>
          </div>
          <a className="btn" href="#answer">{t.readAnswer}</a>
          {!paid && !i.timeUnknown && <p className="hint">{t.checkTime}</p>}
        </div>
      </section>

      <section className="reading" id="answer" aria-labelledby="a-h">
        <h2 id="a-h">{t.about(ans.topicTitle)}</h2>
        <ul className="heard" aria-label={t.yourAnswers}>{ans.heard.map((h) => <li key={h}>{h}</li>)}</ul>
        <div className="answer">
          {(paid ? ans.paragraphs : ans.paragraphs.slice(0, 1)).map((p, k) => <p key={k}>{p}</p>)}
        </div>
        {!paid && pay && (
          <>
            <div className="veil" aria-hidden>
              <div className="veil-lines">{[92, 100, 86, 97, 74, 100, 88, 63].map((w, k) => <i key={k} style={{ width: `${w}%` }} />)}</div>
            </div>
            <Pay id={pay.id} initialStatus={pay.status} lang={lang} />
          </>
        )}
        {paid && (
          <>
            <div className="basis">{t.basis}<ul>{ans.basis.map((b) => <li key={b}>{b}</li>)}</ul></div>

            <div className="sect">
              <h3>{t.yearByMonths(r.annual.year)}</h3>
              <p>{t.yearByMonthsNote(r.annual.personalYear)}</p>
              <div className="months num">{r.annual.personalMonths.map((m) => <div key={m.month}><small>{t.monthsShort[m.month - 1]}</small><b>{m.value}</b></div>)}</div>
            </div>

            {r.text.map((s) => (
              <div className="sect" key={s.id}>
                <h3>{s.title}</h3>
                {s.intro && <p>{s.intro}</p>}
                {s.items.map((it) => (
                  <div className="item" key={it.key}>
                    <h4>{it.title}{it.value && <small>{it.value}</small>}</h4>
                    <p>{it.text}</p>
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
