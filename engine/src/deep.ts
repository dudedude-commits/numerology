/**
 * Развёрнутые толкования (2–4 абзаца) для платного разбора. Ключи одинаковые во всех языках, русский — оригинал.
 * Пока текста нет (файл пуст или ключа нет), разбор берёт короткий текст из texts/*.json, так что пустые файлы ничего не ломают.
 * Формат и правила текстов: docs/tasks/deep-texts.md; проверка: node engine/scripts/check-deep.mjs <ru|kk|en>.
 */
import ruNumbers from './texts/deep/ru/numbers.json' with { type: 'json' }
import ruPlanetSign from './texts/deep/ru/planet-sign.json' with { type: 'json' }
import ruPlanetHouse from './texts/deep/ru/planet-house.json' with { type: 'json' }
import ruAspects from './texts/deep/ru/aspects.json' with { type: 'json' }
import ruAngles from './texts/deep/ru/angles.json' with { type: 'json' }
import ruTopics from './texts/deep/ru/topics.json' with { type: 'json' }
import kkNumbers from './texts/deep/kk/numbers.json' with { type: 'json' }
import kkPlanetSign from './texts/deep/kk/planet-sign.json' with { type: 'json' }
import kkPlanetHouse from './texts/deep/kk/planet-house.json' with { type: 'json' }
import kkAspects from './texts/deep/kk/aspects.json' with { type: 'json' }
import kkAngles from './texts/deep/kk/angles.json' with { type: 'json' }
import kkTopics from './texts/deep/kk/topics.json' with { type: 'json' }
import enNumbers from './texts/deep/en/numbers.json' with { type: 'json' }
import enPlanetSign from './texts/deep/en/planet-sign.json' with { type: 'json' }
import enPlanetHouse from './texts/deep/en/planet-house.json' with { type: 'json' }
import enAspects from './texts/deep/en/aspects.json' with { type: 'json' }
import enAngles from './texts/deep/en/angles.json' with { type: 'json' }
import enTopics from './texts/deep/en/topics.json' with { type: 'json' }
import type { Locale } from './i18n.js'

type Dict = Record<string, any>
export interface DeepBundle { numbers: Dict; planetSign: Dict; planetHouse: Dict; aspects: Dict; angles: Dict; topics: Dict }
const B: Record<Locale, DeepBundle> = {
  ru: { numbers: ruNumbers, planetSign: ruPlanetSign, planetHouse: ruPlanetHouse, aspects: ruAspects, angles: ruAngles, topics: ruTopics },
  kk: { numbers: kkNumbers, planetSign: kkPlanetSign, planetHouse: kkPlanetHouse, aspects: kkAspects, angles: kkAngles, topics: kkTopics },
  en: { numbers: enNumbers, planetSign: enPlanetSign, planetHouse: enPlanetHouse, aspects: enAspects, angles: enAngles, topics: enTopics },
}
/** Порядок планет для ключа аспекта: «sun-moon», а не «moon-sun». */
export const DEEP_PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const
export const DEEP_SIGN_POINTS = [...DEEP_PLANETS, 'node'] as const
export type AspectGroup = 'conj' | 'soft' | 'hard'
export const aspectGroup = (kind: string): AspectGroup | null =>
  kind === 'conjunction' ? 'conj' : kind === 'trine' || kind === 'sextile' ? 'soft' : kind === 'square' || kind === 'opposition' ? 'hard' : null

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

export function deep(locale: Locale = 'ru') {
  const D = B[locale] ?? B.ru
  return {
    /** role: lifePath | expression | soulUrge | personality | birthday | maturity */
    number: (role: string, n: number | string) => str(D.numbers?.[role]?.[String(n)]),
    karmicDebt: (n: number | string) => str(D.numbers?.karmicDebt?.[String(n)]),
    karmicLesson: (n: number | string) => str(D.numbers?.karmicLesson?.[String(n)]),
    planetSign: (p: string, sign: string) => str(D.planetSign?.[p]?.[sign]),
    planetHouse: (p: string, house: number | string) => str(D.planetHouse?.[p]?.[String(house)]),
    aspect: (a: string, b: string, kind: string) => {
      const g = aspectGroup(kind), ia = DEEP_PLANETS.indexOf(a as any), ib = DEEP_PLANETS.indexOf(b as any)
      if (!g || ia < 0 || ib < 0 || ia === ib) return undefined
      const key = ia < ib ? `${a}-${b}` : `${b}-${a}`
      return str(D.aspects?.[key]?.[g])
    },
    asc: (sign: string) => str(D.angles?.asc?.[sign]),
    mc: (sign: string) => str(D.angles?.mc?.[sign]),
    /** Хозяин главного дома темы стоит в доме house */
    topicRuler: (topic: string, house: number | string) => str(D.topics?.ruler?.[topic]?.[String(house)]),
    /** Что личный год значит для темы */
    topicYear: (topic: string, py: number | string) => str(D.topics?.year?.[topic]?.[String(py)]),
  }
}
