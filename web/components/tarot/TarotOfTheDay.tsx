'use client'
/**
 * «Карта дня»: ввод даты рождения → колода раскрывается веером из тумана → человек выбирает карту →
 * карта переворачивается и проявляется → описание и установка на день.
 *
 * Сама карта определяется движком (dailyTarot) по дате рождения и местной дате: какую бы рубашку человек
 * ни выбрал, в этот день ему откроется его карта. Повторный заход в тот же день сразу показывает её.
 *
 * Использование (серверная страница передаёт server action):
 *   <TarotOfTheDay draw={drawTarot} />
 *   // app/tarot/actions.ts: 'use server'; export async function drawTarot(i) { return dailyTarot(i) }
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { CardBack, CardFace } from './art'
import { getDict, INTL, type Lang } from '@/i18n'
import type { DrawInput, TarotDayData } from './types'
import s from './tarot.module.css'

const STORE = 'tarot-day:v1'
const FAN = 7
type Stage = 'input' | 'loading' | 'fan' | 'chosen' | 'read'

/** Местная дата пользователя в формате YYYY-MM-DD (не UTC). */
function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function localDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(INTL[lang], { day: 'numeric', month: 'long', weekday: 'long' })
}
function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export interface TarotOfTheDayProps {
  /** Вызов движка (обычно server action вокруг dailyTarot) */
  draw: (input: DrawInput) => Promise<TarotDayData>
  /** Дата рождения, если уже известна сайту (например, из анкеты) */
  initialBirthDate?: string
  /** Заголовок блока */
  title?: string
  /** Рисунки: оригинальная колода 1909 года (по умолчанию) или собственные гравюры */
  deck?: '1909' | 'engraving'
  /** Папка с рисунками колоды 1909 года в public/ (файлы {id}.webp) */
  imageBase?: string
  /** Язык интерфейса и текстов карты */
  lang?: Lang
}

export default function TarotOfTheDay({ draw, initialBirthDate, title, deck = '1909', imageBase = '/tarot/1909', lang = 'ru' }: TarotOfTheDayProps) {
  const t = getDict(lang).tarot
  title ??= t.title
  const [birth, setBirth] = useState(initialBirthDate ?? '')
  const [stage, setStage] = useState<Stage>('input')
  const [data, setData] = useState<TarotDayData | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [revisit, setRevisit] = useState(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, prefersReducedMotion() ? 0 : ms)) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const fetchCard = useCallback(async (b: string) => {
    const today = localToday()
    const res = await draw({ birthDate: b, date: today, lang })
    return res
  }, [draw, lang])

  // Повторный визит в тот же день: сразу показываем открытую карту.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as { birthDate: string; opened?: string } | null
      if (!saved?.birthDate) return
      if (!initialBirthDate) setBirth(saved.birthDate)
      if (saved.opened === localToday()) {
        fetchCard(saved.birthDate).then((r) => { setData(r); setFlipped(true); setRevisit(true); setStage('read') }).catch(() => {})
      }
    } catch { /* localStorage недоступен — просто работаем без памяти */ }
  }, [fetchCard, initialBirthDate])

  async function start(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) { setError(t.errBirth); return }
    if (birth > localToday()) { setError(t.errFuture); return }
    setStage('loading')
    try {
      const r = await fetchCard(birth)
      setData(r); setPicked(null); setFlipped(false); setRevisit(false)
      setStage('fan')
    } catch {
      setError(t.errOpen)
      setStage('input')
    }
  }

  function pick(i: number) {
    if (stage !== 'fan') return
    setPicked(i); setStage('chosen')
    try { localStorage.setItem(STORE, JSON.stringify({ birthDate: birth, opened: localToday() })) } catch { /* ignore */ }
    later(() => setFlipped(true), 750)
    later(() => setStage('read'), 750 + 1300)
  }

  function reset() {
    try { localStorage.removeItem(STORE) } catch { /* ignore */ }
    setStage('input'); setData(null); setPicked(null); setFlipped(false); setRevisit(false)
  }

  async function share() {
    if (!data) return
    const c = data.card.text
    const text = `${t.shareText(c.name, c.essence, c.advice, c.affirmation)}\n\n${window.location.origin}${window.location.pathname}`
    try {
      if (navigator.share) await navigator.share({ title: t.shareTitle(c.name), text })
      else { await navigator.clipboard.writeText(text); setCopied(true); later(() => setCopied(false), 2200) }
    } catch { /* пользователь закрыл окно */ }
  }

  const showTable = stage === 'fan' || stage === 'chosen' || stage === 'read'
  const c = data?.card
  const imageSrc = deck === '1909' && c ? `${imageBase}/${c.id}.webp` : undefined
  // Загружаем рисунок заранее, пока человек выбирает рубашку, чтобы переворот не открыл пустую карту.
  useEffect(() => { if (imageSrc) { const img = new Image(); img.src = imageSrc } }, [imageSrc])

  return (
    <section className={s.root} aria-labelledby="tarot-title">
      <header className={s.head}>
        <h2 id="tarot-title" className={s.title}>{title}</h2>
        <p className={s.lead}>
          {stage === 'fan' ? t.fan
            : stage === 'chosen' ? t.opening
            : stage === 'read' && data ? (revisit ? t.revisit : localDate(data.date, lang))
            : t.intro}
        </p>
      </header>

      {(stage === 'input' || stage === 'loading') && (
        <form className={s.form} onSubmit={start} noValidate>
          <label className={s.label} htmlFor="tarot-birth">{t.birthLabel}</label>
          <div className={s.row}>
            <input id="tarot-birth" className={s.input} type="date" value={birth} max={localToday()} min="1900-01-01"
              onChange={(e) => setBirth(e.target.value)} required aria-invalid={!!error} aria-describedby={error ? 'tarot-err' : undefined} />
            <button className={s.primary} type="submit" disabled={stage === 'loading'}>
              {stage === 'loading' ? t.shuffling : t.draw}
            </button>
          </div>
          {error && <p id="tarot-err" className={s.error} role="alert">{error}</p>}
        </form>
      )}

      {showTable && data && c && (
        <div className={s.table}>
          <div className={`${s.fan} ${stage === 'read' ? s.fanDone : ''}`}>
            {Array.from({ length: FAN }, (_, i) => {
              const isPicked = picked === i || (revisit && i === Math.floor(FAN / 2))
              const spread = i - (FAN - 1) / 2
              const style = { '--i': i, '--rot': `${spread * 9}deg`, '--dx': `${spread * 34}px`, '--dy': `${Math.abs(spread) * 7}px` } as React.CSSProperties
              const cls = [s.slot, stage !== 'fan' && !isPicked ? s.gone : '', isPicked && stage !== 'fan' ? s.chosen : ''].join(' ')
              if (revisit && !isPicked) return null
              return (
                <button key={i} type="button" className={cls} style={style} onClick={() => pick(i)}
                  disabled={stage !== 'fan'} aria-label={stage === 'fan' ? t.cardOf(i + 1, FAN) : undefined}
                  tabIndex={stage === 'fan' ? 0 : -1}>
                  <span className={`${s.flip} ${isPicked && flipped ? s.flipped : ''}`}>
                    <span className={s.side}><CardBack className={s.svg} /></span>
                    <span className={`${s.side} ${s.face}`}>{isPicked && <CardFace card={c} className={s.svg} imageSrc={imageSrc} />}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {stage === 'read' && (
            <article className={s.reading} aria-live="polite">
              <h3 className={s.name}>{c.text.name}</h3>
              <p className={s.meta}>
                {c.arcana === 'major' ? t.major : t.suitSphere[c.suit!]} · {t.elementOf(t.element[c.element])}
              </p>
              <ul className={s.keys}>{c.text.keywords.map((k) => <li key={k}>{k}</li>)}</ul>

              <div className={s.block}><h4>{t.essence}</h4><p>{c.text.essence}</p></div>
              <div className={`${s.block} ${s.advice}`}><h4>{t.advice}</h4><p>{c.text.advice}</p></div>
              <div className={s.block}><h4>{t.question}</h4><p className={s.question}>{c.text.question}</p></div>
              <div className={s.block}><h4>{t.shadow}</h4><p>{c.text.shadow}</p></div>

              <blockquote className={s.affirm}>{c.text.affirmation}</blockquote>

              <div className={s.numbers}>
                <div><span className={s.big}>{data.personalDay}</span><span>{t.dayNumber(data.dayArcanum.text.name, data.dayArcanum.id === c.id)}</span></div>
                <div><span className={s.big}>{data.cycleDay}</span><span>{t.cycle}</span></div>
              </div>

              <div className={s.actions}>
                <button type="button" className={s.ghost} onClick={share}>{copied ? t.copied : t.share}</button>
                <button type="button" className={s.link} onClick={reset}>{t.otherDate}</button>
              </div>
              <p className={s.disclaimer}>{data.disclaimer}</p>
            </article>
          )}
        </div>
      )}
    </section>
  )
}
