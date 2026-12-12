/** Вопросы, которые зеркало задаёт человеку. Общие для браузера и сервера. */
export type Topic = 'love' | 'work' | 'money' | 'home' | 'health' | 'purpose' | 'travel'

export interface QuizOption { v: string; label: string }
export interface QuizQuestion { id: keyof QuizAnswers; ask: string; options: QuizOption[] }

export interface QuizAnswers {
  focus: Topic
  phase: 'start' | 'stuck' | 'crisis' | 'rise' | 'end'
  decide: 'head' | 'heart' | 'fast' | 'delay' | 'others'
  fear: 'mistake' | 'alone' | 'late' | 'lose' | 'same'
  hope: 'change' | 'calm' | 'meeting' | 'growth' | 'clarity'
  note?: string
}

export const QUIZ: QuizQuestion[] = [
  { id: 'focus', ask: 'О чём вы думаете чаще всего, когда не можете уснуть?', options: [
    { v: 'love', label: 'О любви и отношениях' }, { v: 'work', label: 'О работе и своём деле' }, { v: 'money', label: 'О деньгах' },
    { v: 'home', label: 'О доме и семье' }, { v: 'health', label: 'О силах и здоровье' }, { v: 'purpose', label: 'О том, туда ли я иду' },
    { v: 'travel', label: 'О переезде, о другой жизни' },
  ] },
  { id: 'phase', ask: 'Какая полоса у вас сейчас?', options: [
    { v: 'start', label: 'Что-то только начинается' }, { v: 'stuck', label: 'Всё будто застыло' }, { v: 'crisis', label: 'Что-то рушится' },
    { v: 'rise', label: 'Иду в гору' }, { v: 'end', label: 'Подвожу итоги' },
  ] },
  { id: 'decide', ask: 'Как вы принимаете важные решения?', options: [
    { v: 'head', label: 'Головой, всё взвешиваю' }, { v: 'heart', label: 'Сердцем, по ощущению' }, { v: 'fast', label: 'Сразу, разбираюсь потом' },
    { v: 'delay', label: 'Долго откладываю' }, { v: 'others', label: 'Советуюсь с близкими' },
  ] },
  { id: 'fear', ask: 'Чего вы боитесь сильнее?', options: [
    { v: 'mistake', label: 'Ошибиться с выбором' }, { v: 'alone', label: 'Остаться одному' }, { v: 'late', label: 'Не успеть' },
    { v: 'lose', label: 'Потерять то, что есть' }, { v: 'same', label: 'Что ничего не изменится' },
  ] },
  { id: 'hope', ask: 'Чего вы ждёте от ближайшего года?', options: [
    { v: 'change', label: 'Перемен' }, { v: 'calm', label: 'Покоя' }, { v: 'meeting', label: 'Встречи' },
    { v: 'growth', label: 'Роста и денег' }, { v: 'clarity', label: 'Ясности' },
  ] },
]

export const label = (q: keyof QuizAnswers, v: string) => QUIZ.find((x) => x.id === q)?.options.find((o) => o.v === v)?.label ?? v

export function isAnswers(a: unknown): a is QuizAnswers {
  if (!a || typeof a !== 'object') return false
  const o = a as Record<string, unknown>
  return QUIZ.every((q) => typeof o[q.id] === 'string' && q.options.some((op) => op.v === o[q.id]))
    && (o.note === undefined || (typeof o.note === 'string' && o.note.length <= 600))
}
