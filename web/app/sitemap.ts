import type { MetadataRoute } from 'next'
import { absUrl, pathFor, LIVE_LANGS, DEFAULT_LANG } from '@/lib/seo'
import { allEntries, CATEGORIES, ROOT } from '@/lib/znachenie'
import { TOPICS } from '@/lib/topics'

/**
 * sitemap.xml: только страницы, которые просятся в индекс (noindex-страниц здесь нет),
 * у каждой — пары на открытых языках (xhtml:link hreflang).
 */
export const revalidate = 86400

type Item = { path: string; priority: number; freq: MetadataRoute.Sitemap[number]['changeFrequency'] }

export default function sitemap(): MetadataRoute.Sitemap {
  const items: Item[] = [
    { path: '/', priority: 1, freq: 'daily' },
    { path: '/chislo-sudby', priority: 0.9, freq: 'monthly' },
    { path: '/tarot', priority: 0.9, freq: 'daily' },
    { path: '/primer', priority: 0.6, freq: 'monthly' },
    ...TOPICS.map((t) => ({ path: `/tema/${t.slug}`, priority: 0.7, freq: 'monthly' as const })),
    { path: ROOT, priority: 0.8, freq: 'weekly' },
    ...CATEGORIES.map((c) => ({ path: `${ROOT}/${c.slug}`, priority: 0.7, freq: 'weekly' as const })),
    ...allEntries().filter((e) => e.index).map((e) => ({ path: e.path, priority: 0.6, freq: 'monthly' as const })),
  ]
  const now = new Date()
  return items.flatMap(({ path, priority, freq }) => LIVE_LANGS.map((lang) => ({
    url: absUrl(pathFor(lang, path)),
    lastModified: now,
    changeFrequency: freq,
    priority: lang === DEFAULT_LANG ? priority : Math.max(0.1, priority - 0.1),
    ...(LIVE_LANGS.length > 1 ? { alternates: { languages: Object.fromEntries(LIVE_LANGS.map((l) => [l, absUrl(pathFor(l, path))])) } } : {}),
  })))
}
