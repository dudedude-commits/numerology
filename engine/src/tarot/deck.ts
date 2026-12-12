/** Колода таро: 22 старших аркана + 56 младших (4 масти × 14). Порядок и названия традиционные (Уэйт, 1910). */
import texts from '../texts/tarot.json' with { type: 'json' }

export type Arcana = 'major' | 'minor'
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles'

export interface TarotCardText {
  name: string
  keywords: string[]
  /** Суть карты на сегодня, 2–3 предложения */
  essence: string
  /** Установка на день: конкретное действие */
  advice: string
  /** Вопрос дня для размышления */
  question: string
  /** Короткая аффирмация */
  affirmation: string
  /** На что обратить внимание (мягко, без запугивания) */
  shadow: string
}

export interface TarotCard {
  /** major-00..major-21, wands-01..wands-14 и т. д. */
  id: string
  /** Индекс в колоде 0..77 */
  index: number
  arcana: Arcana
  /** Для старших — номер 0..21, для младших — 1..14 (11 Паж, 12 Рыцарь, 13 Королева, 14 Король) */
  number: number
  suit?: Suit
  /** Стихия: огонь, вода, воздух, земля (у старших — по традиционному соответствию) */
  element: 'fire' | 'water' | 'air' | 'earth'
  /** Подпись ранга для младших: «Туз», «Тройка», «Королева»… */
  rank?: string
  text: TarotCardText
}

const T = texts as unknown as { disclaimer: string; source: string; cards: Record<string, TarotCardText> }

export const TAROT_DISCLAIMER = T.disclaimer
export const TAROT_SOURCE = T.source

export const SUIT_RU: Record<Suit, string> = { wands: 'Жезлы', cups: 'Кубки', swords: 'Мечи', pentacles: 'Пентакли' }
export const TAROT_ELEMENT_RU = { fire: 'Огонь', water: 'Вода', air: 'Воздух', earth: 'Земля' } as const
export const SUIT_ELEMENT: Record<Suit, TarotCard['element']> = { wands: 'fire', cups: 'water', swords: 'air', pentacles: 'earth' }
export const SUIT_SPHERE: Record<Suit, string> = {
  wands: 'дела, энергия, инициатива',
  cups: 'чувства, отношения, творчество',
  swords: 'мысли, слова, решения',
  pentacles: 'деньги, тело, быт',
}
export const RANK_RU = ['', 'Туз', 'Двойка', 'Тройка', 'Четвёрка', 'Пятёрка', 'Шестёрка', 'Семёрка', 'Восьмёрка', 'Девятка', 'Десятка', 'Паж', 'Рыцарь', 'Королева', 'Король']

/** Стихии старших арканов по соответствиям «Золотой Зари» (знак/планета → стихия), упрощённо. */
const MAJOR_ELEMENT: TarotCard['element'][] = [
  'air', 'air', 'water', 'earth', 'fire', 'earth', 'air', 'water', 'fire', 'earth', 'fire',
  'air', 'water', 'water', 'fire', 'earth', 'fire', 'air', 'water', 'fire', 'fire', 'earth',
]

const pad = (n: number) => String(n).padStart(2, '0')

function build(): TarotCard[] {
  const deck: TarotCard[] = []
  for (let n = 0; n <= 21; n++) {
    const id = `major-${pad(n)}`
    deck.push({ id, index: deck.length, arcana: 'major', number: n, element: MAJOR_ELEMENT[n], text: T.cards[id] })
  }
  for (const suit of ['wands', 'cups', 'swords', 'pentacles'] as Suit[]) {
    for (let n = 1; n <= 14; n++) {
      const id = `${suit}-${pad(n)}`
      deck.push({ id, index: deck.length, arcana: 'minor', number: n, suit, element: SUIT_ELEMENT[suit], rank: RANK_RU[n], text: T.cards[id] })
    }
  }
  return deck
}

export const TAROT_DECK: readonly TarotCard[] = build()
export const tarotCardById = (id: string) => TAROT_DECK.find((c) => c.id === id)
/** Римская цифра для старших арканов (0 → «0»). */
export function roman(n: number): string {
  if (n === 0) return '0'
  const map: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let s = '', v = n
  for (const [k, r] of map) while (v >= k) { s += r; v -= k }
  return s
}
