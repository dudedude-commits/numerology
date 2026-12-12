import type { Topic } from './quiz'

/** Тематические входы: тот же расчёт, первый вопрос анкеты уже выбран. Тексты — в словарях i18n (topics.*). */
export type TopicSlug = 'dengi' | 'para' | 'rabota' | 'put'
export const TOPICS: { slug: TopicSlug; focus: Topic }[] = [
  { slug: 'dengi', focus: 'money' },
  { slug: 'para', focus: 'love' },
  { slug: 'rabota', focus: 'work' },
  { slug: 'put', focus: 'purpose' },
]
export const findTopic = (slug: string) => TOPICS.find((t) => t.slug === slug)
