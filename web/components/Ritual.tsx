'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { City } from '@/lib/cities'
import { quiz, type QuizAnswers, type Topic } from '@/lib/quiz'
import { getDict, href, type Lang } from '@/i18n'
import type { Sky } from '@/lib/sky'
import Constellation from './Constellation'

interface Birth { fullName: string; sex: 'female' | 'male'; date: string; time: string; timeUnknown: boolean; city: City | null }

export default function Ritual({ focus, donate = false, lang = 'ru' }: { focus?: Topic; donate?: boolean; lang?: Lang }) {
  const t = getDict(lang).ritual
  const [b, setB] = useState<Birth>({ fullName: '', sex: 'female', date: '', time: '', timeUnknown: false, city: null })
  const [err, setErr] = useState<string | null>(null)
  const [stage, setStage] = useState<'form' | 'quiz'>('form')
  const [sky, setSky] = useState<Sky | null>(null)
  const [busy, setBusy] = useState(false)
  const quizRef = useRef<HTMLDivElement>(null)
  // «Изменить данные» со страницы разбора: поля приходят в адресе (город выбирается заново).
  useEffect(() => {
    const u = new URLSearchParams(location.search)
    if (!u.get('n')) return
    setB((x) => ({ ...x, fullName: u.get('n') ?? '', sex: u.get('s') === 'male' ? 'male' : 'female', date: u.get('d') ?? '', time: u.get('t') ?? '', timeUnknown: u.get('u') === '1' }))
  }, [])

  const birthPayload = () => {
    const [y, m, d] = b.date.split('-').map(Number)
    const [hh, mm] = b.time.split(':').map(Number)
    return { fullName: b.fullName.trim(), sex: b.sex, year: y, month: m, day: d, hour: b.timeUnknown ? undefined : hh, minute: b.timeUnknown ? undefined : mm,
      timeUnknown: b.timeUnknown, city: b.city!.name, placeId: b.city!.id }
  }

  async function begin(e: React.FormEvent) {
    e.preventDefault()
    const words = b.fullName.trim().split(/\s+/).filter(Boolean)
    if (words.length < 2) return setErr(t.errName)
    if (!b.date) return setErr(t.errDate)
    const year = Number(b.date.slice(0, 4)); if (year < 1900 || year > new Date().getFullYear()) return setErr(t.errYear)
    if (!b.timeUnknown && !b.time) return setErr(t.errTime)
    if (!b.city) return setErr(t.errCity)
    setErr(null); setBusy(true)
    try {
      const r = await fetch(`/api/sky?lang=${lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(birthPayload()) })
      if (!r.ok) throw new Error((await r.json()).error ?? t.errSky)
      setSky((await r.json()).sky)
      setStage('quiz')
      requestAnimationFrame(() => quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e2) { setErr((e2 as Error).message) } finally { setBusy(false) }
  }

  return (
    <>
      <section className="ritual" id="ritual" aria-labelledby="ritual-h">
        <h2 id="ritual-h" className="section-h">{t.h}</h2>
        <p className="lede">{t.lede}</p>
        <form onSubmit={begin} noValidate>
          <p className="sentence">
            {t.p1}{' '}
            <span className="field"><input className="w-name" aria-label={t.nameAria} placeholder={t.namePlaceholder} autoComplete="name" style={{ width: `${Math.max(12, b.fullName.length + 1)}ch` }}
              value={b.fullName} onChange={(e) => setB({ ...b, fullName: e.target.value })} /></span>{t.p2}{' '}
            <span className="field"><select aria-label={t.sexAria} value={b.sex} onChange={(e) => setB({ ...b, sex: e.target.value as Birth['sex'] })}>
              <option value="female">{t.sexFemale}</option><option value="male">{t.sexMale}</option>
            </select><span className="chev" aria-hidden>▾</span></span>{t.p3}{' '}
            <span className="field"><input className="w-date num" type="date" aria-label={t.dateAria} min="1900-01-01" max={new Date().toISOString().slice(0, 10)}
              value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} /></span>{' '}
            {t.p4}{' '}
            <span className="field"><input className="w-time num" type="time" aria-label={t.timeAria} disabled={b.timeUnknown}
              value={b.time} onChange={(e) => setB({ ...b, time: e.target.value })} /></span>
            <label className="time-unknown"><input type="checkbox" checked={b.timeUnknown} onChange={(e) => setB({ ...b, timeUnknown: e.target.checked })} />{t.timeUnknown}</label>{t.p5 ? <>{t.p5.startsWith(',') ? '' : ' '}{t.p5}{' '}</> : ' '}
            <CityField lang={lang} value={b.city} onChange={(c) => setB({ ...b, city: c })} />{t.p6.startsWith('.') ? t.p6 : <>{' '}{t.p6}</>}
          </p>
          <div className="form-foot">
            <button className="btn solid" type="submit" disabled={busy}>{busy ? t.busy : t.submit}</button>
            {err ? <span className="form-err" role="alert">{err}</span>
              : <span className="form-note">{donate ? getDict(lang).donate.note : t.note}</span>}
          </div>
          <p className="form-legal">{getDict(lang).footer.consentPre} <Link href={href(lang, '/privacy')} target="_blank">{getDict(lang).footer.consentLink}</Link>.</p>
        </form>
      </section>
      {stage === 'quiz' && <div ref={quizRef}><Oracle lang={lang} sky={sky} birth={birthPayload} focus={focus} /></div>}
    </>
  )
}

function Oracle({ sky, birth, focus, lang }: { sky: Sky | null; birth: () => Record<string, unknown>; focus?: Topic; lang: Lang }) {
  const router = useRouter()
  const t = getDict(lang).quiz
  const QUIZ = quiz(lang)
  const first = focus ? 1 : 0
  const [i, setI] = useState(first)
  const [a, setA] = useState<Partial<QuizAnswers>>(focus ? { focus } : {})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const total = QUIZ.length - first
  const q = QUIZ[i]

  const pick = (v: string) => {
    setA((prev) => ({ ...prev, [q.id]: v }))
    setTimeout(() => setI((n) => n + 1), 380)
  }
  async function finish() {
    setBusy(true); setErr(null)
    try {
      const r = await fetch(`/api/reading?lang=${lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ birth: birth(), answers: { ...a, note: note.trim() || undefined } }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? t.errReading)
      router.push(href(lang, `/r/${j.id}`))
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }
  return (
    <section className="oracle" aria-live="polite">
      {sky ? <Constellation sky={sky} lang={lang} label={t.yourSky} /> : <div className="constellation" />}
      <div className="oracle-q">
        {q ? (
          <div key={q.id} className="q-enter">
            <p className="oracle-step num">{t.step(i + 1 - first, total)}</p>
            <h3 className="oracle-ask display">{q.ask}</h3>
            <div className="oracle-opts" role="group" aria-label={q.ask}>
              {q.options.map((o) => (
                <button key={o.v} type="button" className="opt" aria-pressed={a[q.id] === o.v} onClick={() => pick(o.v)}>{o.label}</button>
              ))}
            </div>
            {i > first && <div className="oracle-nav"><button type="button" className="linkish" onClick={() => setI(i - 1)}>{t.prev}</button></div>}
          </div>
        ) : (
          <div key="note" className="q-enter oracle-note">
            <p className="oracle-step num">{t.noteStep}</p>
            <h3 className="oracle-ask display">{t.noteAsk}</h3>
            <label className="vh" htmlFor="note">{t.noteLabel}</label>
            <textarea id="note" maxLength={600} placeholder={t.notePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="oracle-nav">
              <button className="btn solid" type="button" onClick={finish} disabled={busy}>{busy ? t.finishing : t.finish}</button>
              <button type="button" className="linkish" onClick={() => setI(i - 1)}>{t.back}</button>
            </div>
            {err && <p className="form-err" role="alert">{err}</p>}
          </div>
        )}
      </div>
    </section>
  )
}

function CityField({ value, onChange, lang }: { value: City | null; onChange: (c: City | null) => void; lang: Lang }) {
  const t = getDict(lang).ritual
  const [q, setQ] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [list, setList] = useState<City[]>([])
  useEffect(() => {
    setHi(0)
    if (q.trim().length < 2 || q === value?.name) { setList([]); return }
    const ctl = new AbortController()
    const tm = setTimeout(() => {
      fetch(`/api/places?lang=${lang}&q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => r.json()).then((j) => setList(j.list ?? [])).catch(() => {})
    }, 160)
    return () => { clearTimeout(tm); ctl.abort() }
  }, [q, lang, value?.name])
  const choose = (c: City) => { onChange(c); setQ(c.name); setOpen(false); setList([]) }
  return (
    <span className="field">
      <input className="w-city" role="combobox" aria-expanded={open} aria-controls="city-list" aria-autocomplete="list" aria-label={t.cityAria}
        placeholder={t.cityPlaceholder} value={q} autoComplete="off" style={{ width: `${Math.max(6, q.length + 1)}ch` }}
        onChange={(e) => { setQ(e.target.value); onChange(null); setOpen(true) }}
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
            <li key={c.id} role="option" aria-selected={k === hi} onMouseDown={(e) => { e.preventDefault(); choose(c) }}>
              {c.name}<small>{c.region}</small>
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}
