/**
 * SEO-помощники. Временная версия с той же сигнатурой, что готовит поток SEO (ветка claude/project-thread-6uf8r8):
 * при слиянии этот файл заменяется его версией целиком.
 */
import type { Metadata } from 'next'
import { LANGS, href, type Lang } from '@/i18n'

export { LANGS }
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '')
const HREFLANG: Record<Lang, string> = { ru: 'ru', kk: 'kk', en: 'en' }

/** Путь на нужном языке: pathFor('kk', '/primer') → '/kz/primer' */
export const pathFor = (lang: Lang, path = '/') => href(lang, path)

/** canonical + hreflang для страницы (path — без языкового префикса) */
export function alternates(path = '/', lang: Lang = 'ru'): NonNullable<Metadata['alternates']> {
  const languages: Record<string, string> = {}
  for (const l of LANGS) languages[HREFLANG[l]] = `${SITE_URL}${pathFor(l, path)}`
  languages['x-default'] = `${SITE_URL}${pathFor('ru', path)}`
  return { canonical: `${SITE_URL}${pathFor(lang, path)}`, languages }
}

export function buildMetadata({ lang, path, title, description }: { lang: Lang; path: string; title: string; description?: string }): Metadata {
  return {
    title, description,
    alternates: alternates(path, lang),
    openGraph: { title, description, locale: lang === 'kk' ? 'kk_KZ' : lang === 'en' ? 'en_GB' : 'ru_RU', url: `${SITE_URL}${pathFor(lang, path)}` },
  }
}
