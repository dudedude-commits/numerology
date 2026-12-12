/** Знаки, стихии, кресты, управители и достоинства (традиция Птолемея/Доротея). */
import type { BodyId } from './bodies.js'
export const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'] as const
export type Sign = typeof SIGNS[number]
export const SIGN_RU: Record<Sign, string> = { aries: 'Овен', taurus: 'Телец', gemini: 'Близнецы', cancer: 'Рак', leo: 'Лев', virgo: 'Дева', libra: 'Весы', scorpio: 'Скорпион', sagittarius: 'Стрелец', capricorn: 'Козерог', aquarius: 'Водолей', pisces: 'Рыбы' }
export const SIGN_GLYPH: Record<Sign, string> = { aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓' }
export const BODY_RU: Record<BodyId, string> = { sun: 'Солнце', moon: 'Луна', mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн', uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', chiron: 'Хирон', meanNode: 'Северный узел (средний)', trueNode: 'Северный узел (истинный)', meanLilith: 'Лилит (средняя)', trueLilith: 'Лилит (истинная)' }
export const BODY_GLYPH: Record<BodyId, string> = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', chiron: '⚷', meanNode: '☊', trueNode: '☊', meanLilith: '⚸', trueLilith: '⚸' }
export type Element = 'fire' | 'earth' | 'air' | 'water'
export type Modality = 'cardinal' | 'fixed' | 'mutable'
export const ELEMENT_RU: Record<Element, string> = { fire: 'Огонь', earth: 'Земля', air: 'Воздух', water: 'Вода' }
export const MODALITY_RU: Record<Modality, string> = { cardinal: 'Кардинальный', fixed: 'Фиксированный', mutable: 'Мутабельный' }
export const signOf = (lon: number): Sign => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]
export const elementOf = (s: Sign): Element => (['fire', 'earth', 'air', 'water'] as const)[SIGNS.indexOf(s) % 4]
export const modalityOf = (s: Sign): Modality => (['cardinal', 'fixed', 'mutable'] as const)[SIGNS.indexOf(s) % 3]
type P7 = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn'
/** Традиционные управители (Птолемей, Тетрабиблос I.17) */
export const DOMICILE: Record<Sign, P7> = { aries: 'mars', taurus: 'venus', gemini: 'mercury', cancer: 'moon', leo: 'sun', virgo: 'mercury', libra: 'venus', scorpio: 'mars', sagittarius: 'jupiter', capricorn: 'saturn', aquarius: 'saturn', pisces: 'jupiter' }
/** Современные управители высших планет (вариант XX в.) */
export const MODERN_RULER: Partial<Record<Sign, BodyId>> = { scorpio: 'pluto', aquarius: 'uranus', pisces: 'neptune' }
/** Экзальтации с градусами (Птолемей I.19; градусы — по Доротею/Фирмику) */
export const EXALTATION: Partial<Record<P7, [Sign, number]>> = { sun: ['aries', 19], moon: ['taurus', 3], mercury: ['virgo', 15], venus: ['pisces', 27], mars: ['capricorn', 28], jupiter: ['cancer', 15], saturn: ['libra', 21] }
/** Управители триплицитетов по Доротею: [дневной, ночной, участвующий] */
export const TRIPLICITY: Record<Element, [P7, P7, P7]> = { fire: ['sun', 'jupiter', 'saturn'], earth: ['venus', 'moon', 'mars'], air: ['saturn', 'mercury', 'jupiter'], water: ['venus', 'mars', 'moon'] }
/** Египетские термы (границы), Птолемей I.21 — [управитель, верхняя граница в градусах знака] */
export const TERMS: Record<Sign, [P7, number][]> = {
  aries: [['jupiter', 6], ['venus', 12], ['mercury', 20], ['mars', 25], ['saturn', 30]],
  taurus: [['venus', 8], ['mercury', 14], ['jupiter', 22], ['saturn', 27], ['mars', 30]],
  gemini: [['mercury', 6], ['jupiter', 12], ['venus', 17], ['mars', 24], ['saturn', 30]],
  cancer: [['mars', 7], ['venus', 13], ['mercury', 19], ['jupiter', 26], ['saturn', 30]],
  leo: [['jupiter', 6], ['venus', 11], ['saturn', 18], ['mercury', 24], ['mars', 30]],
  virgo: [['mercury', 7], ['venus', 17], ['jupiter', 21], ['mars', 28], ['saturn', 30]],
  libra: [['saturn', 6], ['mercury', 14], ['jupiter', 21], ['venus', 28], ['mars', 30]],
  scorpio: [['mars', 7], ['venus', 11], ['mercury', 19], ['jupiter', 24], ['saturn', 30]],
  sagittarius: [['jupiter', 12], ['venus', 17], ['mercury', 21], ['saturn', 26], ['mars', 30]],
  capricorn: [['mercury', 7], ['jupiter', 14], ['venus', 22], ['saturn', 26], ['mars', 30]],
  aquarius: [['mercury', 7], ['venus', 13], ['jupiter', 20], ['mars', 25], ['saturn', 30]],
  pisces: [['venus', 12], ['jupiter', 16], ['mercury', 19], ['mars', 28], ['saturn', 30]],
}
/** Халдейский порядок для деканов (лиц): начиная с Марса в 1-м декане Овна */
const CHALDEAN: P7[] = ['mars', 'sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter']
export const faceRuler = (lon: number): P7 => CHALDEAN[Math.floor((((lon % 360) + 360) % 360) / 10) % 7]
export const termRuler = (lon: number): P7 => { const s = signOf(lon); const d = (((lon % 360) + 360) % 360) % 30; return TERMS[s].find(([, end]) => d < end)![0] }

export type DignityKind = 'domicile' | 'exaltation' | 'detriment' | 'fall' | 'peregrine'
export const DIGNITY_RU: Record<DignityKind, string> = { domicile: 'в обители', exaltation: 'в экзальтации', detriment: 'в изгнании', fall: 'в падении', peregrine: 'без основных достоинств' }
const opp = (s: Sign): Sign => SIGNS[(SIGNS.indexOf(s) + 6) % 12]
export function essentialDignity(body: BodyId, lon: number): { kinds: DignityKind[]; score: number; term: string; face: string } {
  const s = signOf(lon); const kinds: DignityKind[] = []
  const p = body as P7
  if (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(body)) {
    if (DOMICILE[s] === p) kinds.push('domicile')
    if (DOMICILE[opp(s)] === p) kinds.push('detriment')
    const ex = EXALTATION[p]
    if (ex && ex[0] === s) kinds.push('exaltation')
    if (ex && opp(ex[0]) === s) kinds.push('fall')
  } else if (MODERN_RULER[s] === body) kinds.push('domicile')
  else if (MODERN_RULER[opp(s)] === body) kinds.push('detriment')
  if (!kinds.length) kinds.push('peregrine')
  // упрощённый балл Лилли (обитель 5, экзальтация 4, терм 2, лицо 1; изгнание −5, падение −4)
  let score = 0
  for (const k of kinds) score += k === 'domicile' ? 5 : k === 'exaltation' ? 4 : k === 'detriment' ? -5 : k === 'fall' ? -4 : 0
  if (termRuler(lon) === p) score += 2
  if (faceRuler(lon) === p) score += 1
  return { kinds, score, term: termRuler(lon), face: faceRuler(lon) }
}
export function formatDeg(lon: number, signNames: Record<Sign, string> = SIGN_RU): string {
  // как принято в астрологии — минуты отбрасываются, а не округляются (29°59.9′ остаётся в своём знаке);
  // считаем в целых угловых минутах, чтобы не получить «60′»
  const total = Math.floor(((((lon % 360) + 360) % 360) * 60) + 1e-9) % 21600
  const s = SIGNS[Math.floor(total / 1800)], inSign = total % 1800
  return `${Math.floor(inSign / 60)}°${String(inSign % 60).padStart(2, '0')}′ ${signNames[s]}`
}
