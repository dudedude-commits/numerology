import Constellation from './Constellation'
import Pay from './Pay'
import { report, toSky } from '@/lib/engine'
import { answerQuiz } from '@/lib/answer'
import { toEngineInput } from '@/lib/validate'
import type { OrderData } from '@/lib/orders'
import { DISCLAIMER } from './Bar'

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** С октября прогноз строится на следующий год, чтобы окна не оказались в прошлом. */
export function forecastYear() { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear() }

/** Страница ответа: карта-созвездие, главное, ответ на вопрос; без оплаты — только первый абзац и Kaspi QR. */
export default function ReadingView({ data, paid, pay, sample = false }: { data: OrderData; paid: boolean; pay?: { id: string; status: string }; sample?: boolean }) {
  const r = report({ ...toEngineInput(data.input), forecastYear: forecastYear() })
  const sky = toSky(r.chart)
  const ans = answerQuiz(data.answers, r)
  const P = (k: string) => r.chart.points.find((p) => p.id === k)!
  const i = data.input
  const born = `${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year}${i.timeUnknown ? ', час неизвестен' : `, ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}`}, ${i.city}`
  const big3 = [
    { g: '☉', t: 'Солнце', v: P('sun').formatted, s: 'то, кем вы становитесь' },
    { g: '☽', t: 'Луна', v: P('moon').formatted, s: 'то, что вам нужно для покоя' },
    ...(r.chart.angles ? [{ g: 'ASC', t: 'Асцендент', v: r.chart.angles.asc.formatted, s: 'то, каким вас видят' }] : []),
  ]

  return (
    <>
      <section className="reading-top">
        <Constellation sky={sky} label={`Небо ${born}`} />
        <div className="lift">
          {sample && <span className="sample-flag">Пример: человек вымышленный, разбор настоящий</span>}
          <p className="who"><b>{i.fullName}</b> · {born}</p>
          <h1 className="display" style={{ fontSize: 'clamp(2.6rem, 5vw, 4.4rem)', margin: 0 }}>Дым рассеялся</h1>
          <div className="big3">
            {big3.map((x) => (
              <div key={x.t}>
                <span className={x.g === 'ASC' ? 'k' : 'glyph'}>{x.g}</span>
                <span><b>{x.t}: {x.v}.</b> <span>{x.s}</span></span>
              </div>
            ))}
            <div>
              <span className="display num" style={{ fontSize: '1.7rem', color: 'var(--star)' }}>{r.annual.personalYear}</span>
              <span><b>Личный год {r.annual.year}.</b> <span>Число, задающее ритм года.</span></span>
            </div>
          </div>
          <a className="btn" href="#answer">Читать ответ</a>
          {!paid && !i.timeUnknown && <p className="hint">Проверьте время рождения до оплаты. Асцендент и дома меняются примерно каждые два часа, поэтому если время примерное, лучше уточнить его и пройти расчёт заново.</p>}
        </div>
      </section>

      <section className="reading" id="answer" aria-labelledby="a-h">
        <h2 id="a-h">Про {ans.topicTitle}</h2>
        <ul className="heard" aria-label="Ваши ответы">{ans.heard.map((h) => <li key={h}>{h}</li>)}</ul>
        <div className="answer">
          {(paid ? ans.paragraphs : ans.paragraphs.slice(0, 1)).map((p, k) => <p key={k}>{p}</p>)}
        </div>
        {!paid && pay && (
          <>
            <div className="veil" aria-hidden>
              <div className="veil-lines">{[92, 100, 86, 97, 74, 100, 88, 63].map((w, k) => <i key={k} style={{ width: `${w}%` }} />)}</div>
            </div>
            <Pay id={pay.id} initialStatus={pay.status} />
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
            <p className="form-note" style={{ marginTop: 'var(--s7)', maxWidth: 'var(--measure)' }}>{r.disclaimer} {DISCLAIMER}</p>
          </>
        )}
      </section>
    </>
  )
}
