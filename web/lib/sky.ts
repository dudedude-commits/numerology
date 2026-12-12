/** Компактные данные неба для отрисовки в браузере (без тяжёлых данных движка). */
export interface SkyPoint { id: string; name: string; lon: number; sign: string; signRu: string; deg: string; house: number | null; retro: boolean }
export interface SkyAspect { a: string; b: string; kind: string; nature: 'neutral' | 'harmonious' | 'tense'; orb: number }
export interface Sky {
  points: SkyPoint[]
  cusps: number[] | null // 12 куспидов, начиная с 1-го дома
  asc: number | null
  mc: number | null
  aspects: SkyAspect[]
  moonPhase: string
  label?: string
}

export const SIGN_KEYS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'] as const
export const SIGN_RU_LIST = ['Овен', 'Телец', 'Близнецы', 'Рак', 'Лев', 'Дева', 'Весы', 'Скорпион', 'Стрелец', 'Козерог', 'Водолей', 'Рыбы']
