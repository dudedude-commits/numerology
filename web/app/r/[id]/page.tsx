import { notFound } from 'next/navigation'
import Room from '@/components/Room'
import Mirror from '@/components/Mirror'
import Pay from '@/components/Pay'
import { getOrder } from '@/lib/orders'
import { report, toSky } from '@/lib/engine'
import { answerQuiz } from '@/lib/answer'
import { toEngineInput } from '@/lib/validate'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ответ зеркала', robots: { index: false } }

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const G: Record<string, string> = { sun: '☉', moon: '☽', asc: 'ASC' }

export default async function ReadingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOrder(id)
  if (!o) notFound()
  const r = report({ ...toEngineInput(o.input), forecastYear: forecastYear() })
  const sky = toSky(r.chart)
  const ans = answerQuiz(o.answers, r)
  const paid = o.status === 'paid'
  const P = (k: string) => r.chart.points.find((p) => p.id === k)!
  const i = o.input
  const born = `${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year}${i.timeUnknown ? ', час неизвестен' : `, ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}`}, ${i.city}`
  const big3 = [
    { g: G.sun, t: 'Солнце', v: P('sun').formatted, s: 'то, кем вы становитесь' },
    { g: G.moon, t: 'Луна', v: P('moon').formatted, s: 'то, что вам нужно для покоя' },
    ...(r.chart.angles ? [{ g: 'ASC', t: 'Асцендент', v: r.chart.angles.asc.formatted, s: 'то, каким вас видят' }] : []),
  ]

  return (
    <>
      <Room />
      <main>
        <section className="reading-top">
          <div className="hero-stage" style={{ minHeight: 'auto' }}>
            <Mirror sky={sky} caption={`небо ${born}`} fogLevel={0.78} delay={0.3} />
          </div>
          <div>
            <p className="who"><b>{i.fullName}</b> · {born}</p>
            <h1 className="display" style={{ fontSize: 'clamp(2.8rem, 5.4vw, 4.6rem)', margin: 0 }}>Зеркало ответило</h1>
            <div className="big3">
              {big3.map((x) => (
                <div key={x.t}><span className={x.g === 'ASC' ? 'num' : 'glyph'} style={x.g === 'ASC' ? { fontSize: '0.85rem', color: 'var(--silver)', letterSpacing: '0.08em' } : undefined}>{x.g}</span>
                  <span><b>{x.t} — {x.v}.</b> <span>{x.s}</span></span></div>
              ))}
              <div><span className="display num" style={{ fontSize: '1.7rem', color: 'var(--silver)' }}>{r.annual.personalYear}</span>
                <span><b>Личный год {r.annual.year}.</b> <span>Число, задающее ритм года.</span></span></div>
            </div>
            <a className="ghost-btn" href="#answer">Читать ответ</a>
          </div>
        </section>

        <section className="reading" id="answer" aria-labelledby="a-h">
          <h2 id="a-h" className="display">Про {ans.topicTitle}</h2>
          <ul className="heard" aria-label="Ваши ответы">{ans.heard.map((h) => <li key={h}>{h}</li>)}</ul>
          <div className="answer">
            {(paid ? ans.paragraphs : ans.paragraphs.slice(0, 1)).map((p, k) => <p key={k}>{p}</p>)}
          </div>
          {!paid && (
            <>
              <div className="veil" aria-hidden>
                <div className="veil-lines">{[92, 100, 86, 97, 74, 100, 88, 63].map((w, k) => <i key={k} style={{ width: `${w}%` }} />)}</div>
              </div>
              <Pay id={o.id} initialStatus={o.status} />
            </>
          )}
          {paid && (
            <>
              <div className="basis">На что опирается ответ:<ul>{ans.basis.map((b) => <li key={b}>{b}</li>)}</ul></div>

              <div className="sect">
                <h3>Ваш {r.annual.year} год по месяцам</h3>
                <p>Личный год {r.annual.personalYear}. Число каждого месяца подсказывает его настроение: 1 — начинать, 4 — трудиться, 5 — менять, 8 — пожинать, 9 — завершать.</p>
                <div className="months num">{r.annual.personalMonths.map((m) => <div key={m.month}><small>{MONTHS[m.month - 1]}</small><b>{m.value}</b></div>)}</div>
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
              <p className="form-note" style={{ marginTop: 'var(--s7)' }}>{r.disclaimer}</p>
            </>
          )}
        </section>
      </main>
    </>
  )
}

/** С октября прогноз строится на следующий год, чтобы окна не оказались в прошлом. */
function forecastYear() { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear() }
