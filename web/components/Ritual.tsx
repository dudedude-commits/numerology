'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CITIES, searchCities, type City } from '@/lib/cities'
import { QUIZ, type QuizAnswers, type Topic } from '@/lib/quiz'
import type { Sky } from '@/lib/sky'
import Constellation from './Constellation'

interface Birth { fullName: string; sex: 'female' | 'male'; date: string; time: string; timeUnknown: boolean; city: City | null }

export default function Ritual({ focus }: { focus?: Topic } = {}) {
  const [b, setB] = useState<Birth>({ fullName: '', sex: 'female', date: '', time: '', timeUnknown: false, city: null })
  const [err, setErr] = useState<string | null>(null)
  const [stage, setStage] = useState<'form' | 'quiz'>('form')
  const [sky, setSky] = useState<Sky | null>(null)
  const [busy, setBusy] = useState(false)
  const quizRef = useRef<HTMLDivElement>(null)

  const birthPayload = () => {
    const [y, m, d] = b.date.split('-').map(Number)
    const [hh, mm] = b.time.split(':').map(Number)
    return { fullName: b.fullName.trim(), sex: b.sex, year: y, month: m, day: d, hour: b.timeUnknown ? undefined : hh, minute: b.timeUnknown ? undefined : mm,
      timeUnknown: b.timeUnknown, city: b.city!.name, lat: b.city!.lat, lon: b.city!.lon, tz: b.city!.tz }
  }

  async function begin(e: React.FormEvent) {
    e.preventDefault()
    const words = b.fullName.trim().split(/\s+/).filter(Boolean)
    if (words.length < 2) return setErr('Назовите имя и фамилию, как в свидетельстве о рождении: числа имени считаются по полному имени.')
    if (!b.date) return setErr('Укажите день рождения.')
    const year = Number(b.date.slice(0, 4)); if (year < 1900 || year > new Date().getFullYear()) return setErr('Мы считаем небо с 1900 года по сегодняшний день.')
    if (!b.timeUnknown && !b.time) return setErr('Укажите час рождения или отметьте «не знаю»: без часа не строятся дома.')
    if (!b.city) return setErr('Выберите город рождения из списка.')
    setErr(null); setBusy(true)
    try {
      const r = await fetch('/api/sky', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(birthPayload()) })
      if (!r.ok) throw new Error((await r.json()).error ?? 'Не удалось построить карту')
      setSky((await r.json()).sky)
      setStage('quiz')
      requestAnimationFrame(() => quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e2) { setErr((e2 as Error).message) } finally { setBusy(false) }
  }

  return (
    <>
      <section className="ritual" id="ritual" aria-labelledby="ritual-h">
        <h2 id="ritual-h" className="section-h">Назовите себя</h2>
        <p className="lede">Одной фразой. По имени считаются числа, по дню, часу и месту — небо в минуту вашего рождения. Регистрация не нужна.</p>
        <form onSubmit={begin} noValidate>
          <p className="sentence">
            Меня зовут{' '}
            <span className="field"><input className="w-name" aria-label="Имя и фамилия" placeholder="имя и фамилия" autoComplete="name" style={{ width: `${Math.max(12, b.fullName.length + 1)}ch` }}
              value={b.fullName} onChange={(e) => setB({ ...b, fullName: e.target.value })} /></span>,{' '}
            я{' '}
            <span className="field"><select aria-label="Род" value={b.sex} onChange={(e) => setB({ ...b, sex: e.target.value as Birth['sex'] })}>
              <option value="female">родилась</option><option value="male">родился</option>
            </select></span>{' '}
            <span className="field"><input className="w-date num" type="date" aria-label="Дата рождения" min="1900-01-01" max={new Date().toISOString().slice(0, 10)}
              value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} /></span>{' '}
            в{' '}
            <span className="field"><input className="w-time num" type="time" aria-label="Время рождения" disabled={b.timeUnknown}
              value={b.time} onChange={(e) => setB({ ...b, time: e.target.value })} /></span>
            <label className="time-unknown"><input type="checkbox" checked={b.timeUnknown} onChange={(e) => setB({ ...b, timeUnknown: e.target.checked })} />не знаю часа</label>{' '}
            в городе{' '}
            <CityField value={b.city} onChange={(c) => setB({ ...b, city: c })} />.
          </p>
          <div className="form-foot">
            <button className="btn solid" type="submit" disabled={busy}>{busy ? 'Дым расходится…' : 'Развеять дым'}</button>
            {err ? <span className="form-err" role="alert">{err}</span>
              : <span className="form-note">Карта и первые строки ответа бесплатно. Данные нужны только для расчёта.</span>}
          </div>
        </form>
      </section>
      {stage === 'quiz' && <div ref={quizRef}><Oracle sky={sky} birth={birthPayload} focus={focus} /></div>}
    </>
  )
}

function Oracle({ sky, birth, focus }: { sky: Sky | null; birth: () => Record<string, unknown>; focus?: Topic }) {
  const router = useRouter()
  const first = focus ? 1 : 0
  const [i, setI] = useState(first)
  const [a, setA] = useState<Partial<QuizAnswers>>(focus ? { focus } : {})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const total = QUIZ.length + 1 - first
  const q = QUIZ[i]

  const pick = (v: string) => {
    setA((prev) => ({ ...prev, [q.id]: v }))
    setTimeout(() => setI((n) => n + 1), 380)
  }
  async function finish() {
    setBusy(true); setErr(null)
    try {
      const r = await fetch('/api/reading', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ birth: birth(), answers: { ...a, note: note.trim() || undefined } }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? 'Не удалось собрать разбор')
      router.push(`/r/${j.id}`)
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }
  return (
    <section className="oracle" aria-live="polite">
      {sky ? <Constellation sky={sky} label="Ваше небо в минуту рождения" /> : <div className="constellation" />}
      <div className="oracle-q">
        {q ? (
          <div key={q.id} className="q-enter">
            <p className="oracle-step num">Вопрос {i + 1 - first} из {total}</p>
            <h3 className="oracle-ask display">{q.ask}</h3>
            <div className="oracle-opts" role="group" aria-label={q.ask}>
              {q.options.map((o) => (
                <button key={o.v} type="button" className="opt" aria-pressed={a[q.id] === o.v} onClick={() => pick(o.v)}>{o.label}</button>
              ))}
            </div>
            {i > first && <div className="oracle-nav"><button type="button" className="linkish" onClick={() => setI(i - 1)}>вернуться к прошлому вопросу</button></div>}
          </div>
        ) : (
          <div key="note" className="q-enter oracle-note">
            <p className="oracle-step num">Вопрос {total} из {total}</p>
            <h3 className="oracle-ask display">Хотите добавить что-то своими словами?</h3>
            <label className="vh" htmlFor="note">Ваши слова</label>
            <textarea id="note" maxLength={600} placeholder="Например: стоит ли менять работу этой весной" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="oracle-nav">
              <button className="btn solid" type="button" onClick={finish} disabled={busy}>{busy ? 'Собираем ответ…' : 'Увидеть ответ'}</button>
              <button type="button" className="linkish" onClick={() => setI(i - 1)}>назад</button>
            </div>
            {err && <p className="form-err" role="alert">{err}</p>}
          </div>
        )}
      </div>
    </section>
  )
}

function CityField({ value, onChange }: { value: City | null; onChange: (c: City | null) => void }) {
  const [q, setQ] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const list = searchCities(q)
  useEffect(() => { setHi(0) }, [q])
  const choose = (c: City) => { onChange(c); setQ(c.name); setOpen(false) }
  return (
    <span className="field">
      <input className="w-city" role="combobox" aria-expanded={open} aria-controls="city-list" aria-autocomplete="list" aria-label="Город рождения"
        placeholder="Алматы" value={q} autoComplete="off" style={{ width: `${Math.max(6, q.length + 1)}ch` }}
        onChange={(e) => { setQ(e.target.value); onChange(CITIES.find((c) => c.name.toLowerCase() === e.target.value.trim().toLowerCase()) ?? null); setOpen(true) }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          else if (e.key === 'Enter' && open && list[hi]) { e.preventDefault(); choose(list[hi]) }
          else if (e.key === 'Escape') setOpen(false)
        }} />
      {open && list.length > 0 && (
        <ul className="combo" id="city-list" role="listbox">
          {list.map((c, k) => (
            <li key={c.name} role="option" aria-selected={k === hi} onMouseDown={(e) => { e.preventDefault(); choose(c) }}>
              {c.name}<small>{c.region}</small>
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}
