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
import type { DrawInput, TarotDayData } from './types'
import s from './tarot.module.css'

const STORE = 'tarot-day:v1'
const FAN = 7
const SUIT_SPHERE: Record<string, string> = {
  wands: 'дела, энергия, инициатива',
  cups: 'чувства, отношения, творчество',
  swords: 'мысли, слова, решения',
  pentacles: 'деньги, тело, быт',
}
const ELEMENT_RU = { fire: 'Огонь', water: 'Вода', air: 'Воздух', earth: 'Земля' } as const

type Stage = 'input' | 'loading' | 'fan' | 'chosen' | 'read'

/** Местная дата пользователя в формате YYYY-MM-DD (не UTC). */
function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function ruDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })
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
}

export default function TarotOfTheDay({ draw, initialBirthDate, title = 'Карта дня', deck = '1909', imageBase = '/tarot/1909' }: TarotOfTheDayProps) {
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
    const res = await draw({ birthDate: b, date: today })
    return res
  }, [draw])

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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) { setError('Укажите дату рождения'); return }
    if (birth > localToday()) { setError('Дата рождения не может быть в будущем'); return }
    setStage('loading')
    try {
      const r = await fetchCard(birth)
      setData(r); setPicked(null); setFlipped(false); setRevisit(false)
      setStage('fan')
    } catch {
      setError('Не получилось открыть колоду. Проверьте дату и попробуйте ещё раз.')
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
    const text = `Моя карта дня — ${c.name}.\n${c.essence}\n\nУстановка: ${c.advice}\n«${c.affirmation}»`
    try {
      if (navigator.share) await navigator.share({ title: `Карта дня: ${c.name}`, text })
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
          {stage === 'fan' ? 'Задержите взгляд на рубашках и выберите ту, что откликается.'
            : stage === 'chosen' ? 'Карта открывается…'
            : stage === 'read' && data ? (revisit ? `Карта на сегодня уже открыта. Новая придёт завтра.` : ruDate(data.date))
            : 'Одна карта на день — по вашей дате рождения. Завтра колода откроет новую.'}
        </p>
      </header>

      {(stage === 'input' || stage === 'loading') && (
        <form className={s.form} onSubmit={start} noValidate>
          <label className={s.label} htmlFor="tarot-birth">Дата рождения</label>
          <div className={s.row}>
            <input id="tarot-birth" className={s.input} type="date" value={birth} max={localToday()} min="1900-01-01"
              onChange={(e) => setBirth(e.target.value)} required aria-invalid={!!error} aria-describedby={error ? 'tarot-err' : undefined} />
            <button className={s.primary} type="submit" disabled={stage === 'loading'}>
              {stage === 'loading' ? 'Тасую колоду…' : 'Вытянуть карту'}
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
                  disabled={stage !== 'fan'} aria-label={stage === 'fan' ? `Карта ${i + 1} из ${FAN}` : undefined}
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
                {c.arcana === 'major' ? 'Старший аркан' : `${SUIT_SPHERE[c.suit!]}`} · стихия {ELEMENT_RU[c.element].toLowerCase()}
              </p>
              <ul className={s.keys}>{c.text.keywords.map((k) => <li key={k}>{k}</li>)}</ul>

              <div className={s.block}><h4>Суть дня</h4><p>{c.text.essence}</p></div>
              <div className={`${s.block} ${s.advice}`}><h4>Установка на день</h4><p>{c.text.advice}</p></div>
              <div className={s.block}><h4>Вопрос себе</h4><p className={s.question}>{c.text.question}</p></div>
              <div className={s.block}><h4>Будьте внимательны</h4><p>{c.text.shadow}</p></div>

              <blockquote className={s.affirm}>{c.text.affirmation}</blockquote>

              <div className={s.numbers}>
                <div><span className={s.big}>{data.personalDay}</span><span>ваше число дня — его аркан «{data.dayArcanum.text.name}»{data.dayArcanum.id === c.id ? ', и он совпал с картой: знак дня усилен' : ''}</span></div>
                <div><span className={s.big}>{data.cycleDay}</span><span>из 78: за цикл колода покажет вам каждую карту ровно один раз</span></div>
              </div>

              <div className={s.actions}>
                <button type="button" className={s.ghost} onClick={share}>{copied ? 'Скопировано' : 'Поделиться'}</button>
                <button type="button" className={s.link} onClick={reset}>Другая дата рождения</button>
              </div>
              <p className={s.disclaimer}>{data.disclaimer}</p>
            </article>
          )}
        </div>
      )}
    </section>
  )
}
