/** Вопросы, которые зеркало задаёт человеку. Общие для браузера и сервера; подписи — в словарях i18n (quiz.questions). */
import { getDict, type Lang } from '@/i18n'

export type Topic = 'love' | 'work' | 'money' | 'home' | 'health' | 'purpose' | 'travel'

export interface QuizOption { v: string; label: string }
export interface QuizQuestion { id: Exclude<keyof QuizAnswers, 'note'>; ask: string; options: QuizOption[] }

export interface QuizAnswers {
  focus: Topic
  phase: 'start' | 'stuck' | 'crisis' | 'rise' | 'end'
  decide: 'head' | 'heart' | 'fast' | 'delay' | 'others'
  fear: 'mistake' | 'alone' | 'late' | 'lose' | 'same'
  hope: 'change' | 'calm' | 'meeting' | 'growth' | 'clarity'
  note?: string
}

const IDS = ['focus', 'phase', 'decide', 'fear', 'hope'] as const

export function quiz(lang: Lang = 'ru'): QuizQuestion[] {
  const Q = getDict(lang).quiz.questions
  return IDS.map((id) => ({ id, ask: Q[id].ask, options: Object.entries(Q[id].options).map(([v, label]) => ({ v, label })) }))
}
/** Русская анкета — для проверки ответов и обратной совместимости */
export const QUIZ: QuizQuestion[] = quiz('ru')

export const label = (q: keyof QuizAnswers, v: string, lang: Lang = 'ru') =>
  quiz(lang).find((x) => x.id === q)?.options.find((o) => o.v === v)?.label ?? v

export function isAnswers(a: unknown): a is QuizAnswers {
  if (!a || typeof a !== 'object') return false
  const o = a as Record<string, unknown>
  return QUIZ.every((q) => typeof o[q.id] === 'string' && q.options.some((op) => op.v === o[q.id]))
    && (o.note === undefined || (typeof o.note === 'string' && o.note.length <= 600))
}
