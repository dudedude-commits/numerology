/**
 * Данные карты дня, как их возвращает движок: dailyTarot() из @numerology/engine (engine/src/tarot/daily.ts).
 * Тип продублирован структурно, чтобы клиентский бандл не тянул движок.
 */
export type TarotSuit = 'wands' | 'cups' | 'swords' | 'pentacles'
export interface TarotCardData {
  id: string
  index: number
  arcana: 'major' | 'minor'
  number: number
  suit?: TarotSuit
  element: 'fire' | 'water' | 'air' | 'earth'
  rank?: string
  text: {
    name: string
    keywords: string[]
    essence: string
    advice: string
    question: string
    affirmation: string
    shadow: string
  }
}
export interface TarotDayData {
  date: string
  birthDate: string
  card: TarotCardData
  personalDay: number
  dayArcanum: TarotCardData
  cycleDay: number
  disclaimer: string
}
export interface DrawInput { birthDate: string; date: string; lang?: string }
