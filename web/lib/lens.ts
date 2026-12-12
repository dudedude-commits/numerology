import type { Lang } from '@/i18n'
import type { Topic } from './quiz'
import ru from '@/content/lens/ru.json'
import kk from '@/content/lens/kk.json'
import en from '@/content/lens/en.json'

/**
 * Числовая линза темы: как три главных числа (путь, выражение, душа) проявляются
 * в выбранной посетителем теме. Тексты: content/lens/{lang}.json, формат —
 * { [topic]: { lifePath|expression|soulUrge: { "1".."9","11","22","33": "фраза" } } }.
 * Пишут GPT и Gemini по заданию docs/tasks/lens-texts.md. Нет текста — нет абзаца.
 */
type Role = 'lifePath' | 'expression' | 'soulUrge'
type LensTexts = Partial<Record<Topic, Partial<Record<Role, Record<string, string>>>>>
const BY_LANG: Record<Lang, LensTexts> = { ru: ru as LensTexts, kk: kk as LensTexts, en: en as LensTexts }
const ROLES: Role[] = ['lifePath', 'expression', 'soulUrge']

export function lensLines(lang: Lang, topic: Topic, nums: Record<Role, number>): string[] {
  const t = BY_LANG[lang]?.[topic]
  if (!t) return []
  const seen = new Set<number>()
  return ROLES.flatMap((role) => {
    const n = nums[role]
    // одно и то же число в двух ролях не повторяем: второй раз фраза звучала бы эхом
    if (seen.has(n)) return []
    seen.add(n)
    const s = t[role]?.[String(n)]?.trim()
    return s ? [s] : []
  })
}
