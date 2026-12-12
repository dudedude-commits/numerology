'use client'
import { useState } from 'react'
import type { ForecastPair } from '@/lib/forecast'
import { getDict, INTL, type Lang } from '@/i18n'

/** Прогноз на неделю и месяц: переключатель периода, темы (тема вопроса — первой), главное и дни. */
export default function Forecast({ data, lang }: { data: ForecastPair; lang: Lang }) {
  const T = getDict(lang).reading, t = T.fc
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const [topic, setTopic] = useState(data.week.topics[0].topic)
  const f = data[period]
  const tp = f.topics.find((x) => x.topic === topic) ?? f.topics[0]
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat(INTL[lang], { ...o, timeZone: 'UTC' }).format(Date.parse(iso + 'T00:00:00Z'))
  const dates = (l: string[]) => (l.length ? l.map((d) => fmt(d, { day: 'numeric', month: 'short', weekday: 'short' })).join(', ') : t.none)
  const monthName = (y: number, m: number) => new Intl.DateTimeFormat(INTL[lang], { month: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, 1))
  return (
    <div className="sect fc" id="forecast">
      <h3>{t.h}</h3>
      <p>{t.note}{data.noHouses ? ` ${t.noTime}` : ''}</p>
      <div className="fc-tabs" role="tablist">
        {(['week', 'month'] as const).map((p) => (
          <button key={p} role="tab" aria-selected={period === p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>
            {t[p]} <small>{fmt(data[p].days[0].date, { day: 'numeric', month: 'short' })} – {fmt(data[p].days[data[p].days.length - 1].date, { day: 'numeric', month: 'short' })}</small>
          </button>
        ))}
      </div>

      {f.months.map((m) => (
        <div className="item" key={`${m.year}-${m.month}`}>
          <h4>{t.pm(monthName(m.year, m.month), m.value)}</h4>
          <p>{m.text}</p>
        </div>
      ))}

      <h4 className="fc-sub">{t.topics}</h4>
      <div className="fc-chips">
        {f.topics.map((x, k) => (
          <button key={x.topic} className={`${x.topic === tp.topic ? 'on' : ''} tone-${x.toneKey}`} onClick={() => setTopic(x.topic)}>
            {x.title}{k === 0 && <small> · {t.yourTopic}</small>}
          </button>
        ))}
      </div>
      <div className="item fc-topic">
        <h4>{tp.title}<small>{tp.tone}</small></h4>
        <p>{tp.text}</p>
        <p><b>{t.best}:</b> {dates(tp.best)}<br /><b>{t.careful}:</b> {dates(tp.careful)}</p>
        {tp.events.length > 0 && (
          <ul className="fc-ev">{tp.events.map((e, k) => <li key={k} className={`n-${e.nature}`}><span>{e.background ? t.bg : fmt(e.date)} · {e.label}</span> {e.text}</li>)}</ul>
        )}
      </div>

      {f.highlights.length > 0 && (
        <>
          <h4 className="fc-sub">{t.highlights}</h4>
          <ul className="fc-ev">{f.highlights.map((e, k) => <li key={k} className={`n-${e.nature}`}><span>{e.background ? t.bg : fmt(e.date)} · {e.label}</span> {e.text}</li>)}</ul>
        </>
      )}

      <details className="fc-more" open={period === 'week'} key={period}>
      <summary className="fc-sub">{t.days}</summary>
      <ol className="fc-days">
        {f.days.map((d) => (
          <li key={d.date} className={`tone-${d.tone}`}>
            <div className="fc-d"><b>{fmt(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><small>{t.pd} <span className="num">{d.personalDay}</span> · {t.moonIn} {d.moonSign} · {t.tone[d.tone]}</small></div>
            <p>{d.text}</p>
            {d.events.length > 0 && <ul className="fc-ev">{d.events.map((e, k) => <li key={k} className={`n-${e.nature}`}><span>{e.label}</span> {e.text}</li>)}</ul>}
          </li>
        ))}
      </ol>
      </details>
      <p className="form-note">{f.source} {f.disclaimer}</p>
    </div>
  )
}
