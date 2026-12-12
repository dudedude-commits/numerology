/**
 * Языки сайта. Русский — по умолчанию и без префикса в адресе (/), казахский — /kz, английский — /en.
 * В коде язык — 'ru' | 'kk' | 'en' (BCP 47: kk — казахский), в URL казахский — kz.
 * Внутри приложения все страницы лежат в app/[lang]; proxy.ts переписывает адреса.
 */
import { ru, type Dict } from './ru'
import { kk } from './kk'
import { en } from './en'

export type Lang = 'ru' | 'kk' | 'en'
export const LANGS: readonly Lang[] = ['ru', 'kk', 'en']
export const DEFAULT_LANG: Lang = 'ru'
export const isLang = (x: unknown): x is Lang => x === 'ru' || x === 'kk' || x === 'en'
export const toLang = (x: unknown): Lang => (isLang(x) ? x : DEFAULT_LANG)

/** Префикс языка в адресе: '' / '/kz' / '/en' */
export const URL_PREFIX: Record<Lang, string> = { ru: '', kk: '/kz', en: '/en' }
/** Адрес страницы на нужном языке: href('kk', '/primer') → '/kz/primer' */
export function href(lang: Lang, path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`
  const pre = URL_PREFIX[lang]
  if (!pre) return p
  return p === '/' ? pre : p.startsWith('/#') ? `${pre}${p.slice(1)}` : `${pre}${p}`
}
/** Локаль для Intl (числа, даты) */
export const INTL: Record<Lang, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' }
export const fmtNumber = (lang: Lang, n: number) => n.toLocaleString(INTL[lang])

const DICTS: Record<Lang, Dict> = { ru, kk, en }
export const getDict = (lang: Lang): Dict => DICTS[lang] ?? ru
export type { Dict }
