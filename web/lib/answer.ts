import { lensLines } from './lens'
import 'server-only'
import { ASPECTS, ASPECT_NAMES, DOMICILE, DIGNITY_NAMES, deep, type NatalChart } from '@numerology/engine'
import type { FullReport } from './engine'
import { deg } from './engine'
import { label, type QuizAnswers, type Topic } from './quiz'
import { ANSWER_TEXT } from './answer-text'
import type { Lang } from '@/i18n'

/**
 * Ответ на вопрос человека по его карте. Правила, а не «гадание»: тема вопроса → дома и планеты,
 * которые традиция связывает с этой темой → их положение, сила, аспекты и транзиты года.
 * Логика одна для всех языков; фразы — в answer-text.ts (ru — оригинал, kk и en — естественный пересказ).
 */

interface TopicDef { houses: number[]; planets: string[] }
const TOPICS: Record<Topic, TopicDef> = {
  love: { houses: [7, 5], planets: ['venus', 'moon'] },
  work: { houses: [10, 6], planets: ['sun', 'saturn', 'mars'] },
  money: { houses: [2, 8], planets: ['jupiter', 'venus'] },
  home: { houses: [4], planets: ['moon'] },
  health: { houses: [6, 1], planets: ['sun', 'mars'] },
  travel: { houses: [9, 3], planets: ['jupiter', 'mercury'] },
  purpose: { houses: [1, 10], planets: ['sun', 'trueNode'] },
}
const MINOR_PTS = new Set(['meanLilith', 'trueLilith', 'meanNode', 'trueNode'])
const signOfLon = (lon: number) => (['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'] as const)[Math.floor((((lon % 360) + 360) % 360) / 30)]
const PHASE_FITS: Record<QuizAnswers['phase'], number[]> = { start: [1, 3, 5, 11], stuck: [4, 7, 2], crisis: [9, 8, 22], rise: [8, 1, 3, 22], end: [9, 7, 6] }
const DECIDE_FIT: Record<QuizAnswers['decide'], string[]> = { head: ['air', 'earth'], heart: ['water', 'fire'], fast: ['fire', 'air'], delay: ['earth', 'water'], others: ['air', 'water'] }

export interface Answer { topic: Topic; topicTitle: string; topicAcc: string; heard: string[]; note?: string; free: string[]; paragraphs: string[]; basis: string[]; pyText: string }

export function answerQuiz(q: QuizAnswers, r: FullReport, lang: Lang = 'ru'): Answer {
  const X = ANSWER_TEXT[lang], D = deep(lang)
  const topic = q.focus
  const T = TOPICS[topic], TT = X.topics[topic]
  const ch = r.chart as NatalChart
  const P = (id: string) => ch.points.find((p) => p.id === id)
  const pos = (lon: number) => deg(lon, lang)
  const paragraphs: string[] = []
  const basis: string[] = []
  const keyIds = new Set<string>(T.planets)
  const note = q.note?.trim() || undefined
  if (note) paragraphs.push(X.noteLine(note, TT.title))

  // 1. Хозяин главного дома темы
  if (ch.houses) {
    const h = T.houses[0]
    const sign = signOfLon(ch.houses.cusps[h])
    const ruler = DOMICILE[sign]
    const rp = P(ruler)
    keyIds.add(ruler)
    let s = X.opening(TT.about, h, X.signName(sign), X.name(ruler))
    if (rp && rp.house) {
      s += rp.house === h ? X.ownHouse(X.name(ruler)) : X.ruled(X.name(ruler), X.inSign(rp.sign), rp.house, TT.title, X.houseTheme[rp.house])
      basis.push(X.basisRuler(h, X.name(ruler), pos(rp.lon), rp.house))
    }
    paragraphs.push(s)
    // развёрнуто: что значит, что хозяин дома темы стоит в этом доме (платная часть)
    const rd = rp?.house ? D.topicRuler(topic, rp.house) : undefined
    if (rd) paragraphs.push(...rd.split(/\n\s*\n/))

    // 2. Планеты в домах темы
    const inside = ch.points.filter((p) => p.house && T.houses.includes(p.house) && X.planetGift[p.id])
    if (inside.length) {
      paragraphs.push(X.gifts(inside.slice(0, 3).map((p) => X.giftInHouse(X.planetGift[p.id], p.house!))))
      inside.forEach((p) => basis.push(X.basisInHouse(X.name(p.id), p.house!, pos(p.lon))))
    } else {
      paragraphs.push(X.emptyHouses(T.houses))
    }
  } else {
    paragraphs.push(X.noTime(TT.about))
  }

  // 3. Главные планеты темы: сила и аспекты
  const kp = T.planets.map(P).filter(Boolean) as NonNullable<ReturnType<typeof P>>[]
  for (const p of kp.slice(0, 2)) {
    const asp = ch.aspects.filter((a) => ASPECTS[a.kind].major && (a.a === p.id || a.b === p.id) && !MINOR_PTS.has(a.a) && !MINOR_PTS.has(a.b))
    const soft = asp.filter((a) => ASPECTS[a.kind].nature === 'harmonious').map((a) => X.name(a.a === p.id ? a.b : a.a))
    const hard = asp.filter((a) => ASPECTS[a.kind].nature === 'tense').map((a) => X.name(a.a === p.id ? a.b : a.a))
    let s = X.planetIn(X.name(p.id), X.inSign(p.sign))
    const k = p.dignity?.kinds?.[0]
    if (k === 'domicile' || k === 'exaltation') s += X.strong(DIGNITY_NAMES[lang][k])
    else if (k === 'detriment' || k === 'fall') s += X.weak(DIGNITY_NAMES[lang][k])
    s += '.'
    if (soft.length) s += X.soft(X.list(soft))
    if (hard.length) s += X.hard(X.list(hard))
    if (!soft.length && !hard.length) s += X.alone
    paragraphs.push(s)
    basis.push(X.basisPlanet(X.name(p.id), pos(p.lon), asp.length))
  }

  // 3½. Числовая линза темы (если тексты для темы уже написаны)
  const pyth = r.numerology.pythagorean
  const lens = lensLines(lang, topic, { lifePath: pyth.lifePath.value, expression: pyth.expression.value, soulUrge: pyth.soulUrge.value })
  if (lens.length) {
    paragraphs.push(X.lensIntro(TT.title) + ' ' + lens.join(' '))
    basis.push(X.basisLens(pyth.lifePath.value, pyth.expression.value, pyth.soulUrge.value))
  }

  // 4. Время: личный год и транзиты
  const year = r.annual.year
  const py = r.annual.personalYear
  let ys = X.yearLine(year, py, X.pyText[py] ?? X.pyDefault)
  const ts = r.annual.transits.filter((t) => !MINOR_PTS.has(t.natal) && (keyIds.has(t.natal) || (q.hope === 'change' && ['asc', 'mc'].includes(t.natal))))
  const good = ts.filter((t) => ASPECTS[t.aspect].nature === 'harmonious').slice(0, 2)
  const hard = ts.filter((t) => ASPECTS[t.aspect].nature === 'tense').slice(0, 2)
  const win = (t: (typeof ts)[number]) => X.window(X.date(t.dateISO), X.name(t.transiting), X.name(t.natal), t.natal)
  if (good.length) ys += X.goodWindows(good.map(win))
  if (hard.length) ys += X.hardWindows(hard.map(win))
  if (!good.length && !hard.length) ys += X.quietYear
  paragraphs.push(ys)
  const yd = D.topicYear(topic, py)
  if (yd) paragraphs.push(...yd.split(/\n\s*\n/))
  basis.push(X.basisYear(year, py))
  ts.slice(0, 4).forEach((t) => basis.push(X.basisTransit(X.date(t.dateISO), X.name(t.transiting), ASPECT_NAMES[lang][t.aspect], X.name(t.natal))))

  // 5. Что сказали вы — и что говорит карта
  const mir = mirror(q, r, ch, lang)
  paragraphs.push(...mir)

  // 6. Итог
  const lp = r.numerology.pythagorean.lifePath.value
  paragraphs.push(X.summary(closing(topic, kp, ch, lang), lp, X.lpHint[lp] ?? X.lpDefault))
  const heard = (['focus', 'phase', 'decide', 'fear', 'hope'] as const).map((k) => label(k, q[k], lang))
  // Бесплатная часть: ваш вопрос, главный вывод по теме и связь с тем, что человек рассказал о себе.
  const free = paragraphs.slice(0, (note ? 1 : 0) + (ch.houses ? 1 : 2))
  free.push(mir[0])
  return { topic, topicTitle: TT.title, topicAcc: TT.acc, heard, note, free, paragraphs, basis, pyText: X.pyText[py] ?? X.pyDefault }
}

function closing(topic: Topic, kp: { id: string; dignity?: { score: number } }[], ch: NatalChart, lang: Lang) {
  const X = ANSWER_TEXT[lang]
  const score = kp.reduce((s, p) => s + (p.dignity?.score ?? 0), 0)
  const tense = ch.aspects.filter((a) => kp.some((p) => p.id === a.a || p.id === a.b) && ASPECTS[a.kind].nature === 'tense').length
  const soft = ch.aspects.filter((a) => kp.some((p) => p.id === a.a || p.id === a.b) && ASPECTS[a.kind].nature === 'harmonious').length
  const T = X.topics[topic].title
  if (soft > tense && score >= 0) return X.closingStrong(T)
  if (tense > soft) return X.closingTense(T)
  return X.closingBalanced(T)
}

function mirror(q: QuizAnswers, r: FullReport, ch: NatalChart, lang: Lang): string[] {
  const X = ANSWER_TEXT[lang]
  const out: string[] = []
  const py = r.annual.personalYear
  const ph = X.phase[q.phase]
  out.push(PHASE_FITS[q.phase].includes(py) ? ph.yes : ph.no)
  const el = ch.balance.elements
  const top = (Object.entries(el) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0]
  const style = label('decide', q.decide, lang).toLowerCase()
  if (DECIDE_FIT[q.decide].includes(top)) {
    out.push(X.decideFit(style, X.element[top]))
    out.push(X.fear[q.fear])
  } else {
    out.push(X.decideMiss(style, X.element[top], X.elHint[top], X.fear[q.fear]))
  }
  return out
}
