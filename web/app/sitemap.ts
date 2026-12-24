import type { MetadataRoute } from 'next'
import { absUrl, pathFor, LIVE_LANGS, DEFAULT_LANG, type Lang } from '@/lib/seo'
import { allEntries, CATEGORIES, ROOT, REF_LANGS } from '@/lib/znachenie'
import { GOD_PATH } from '@/lib/god'
import { TOPICS } from '@/lib/topics'

/**
 * sitemap.xml: только страницы, которые просятся в индекс (noindex-страниц здесь нет),
 * у каждой — пары на открытых языках (xhtml:link hreflang).
 */
export const revalidate = 86400

type Item = { path: string; priority: number; freq: MetadataRoute.Sitemap[number]['changeFrequency']; langs?: readonly Lang[] }
/** справочник и калькулятор пока только на русском */
const ref = (x: Item): Item => ({ ...x, langs: REF_LANGS })

export default function sitemap(): MetadataRoute.Sitemap {
  const items: Item[] = [
    { path: '/', priority: 1, freq: 'daily' },
    ref({ path: '/chislo-sudby', priority: 0.9, freq: 'monthly' }),
    { path: GOD_PATH, priority: 0.9, freq: 'monthly' },
    { path: '/tarot', priority: 0.9, freq: 'daily' },
    { path: '/primer', priority: 0.6, freq: 'monthly' },
    { path: '/oferta', priority: 0.2, freq: 'yearly' },
    { path: '/privacy', priority: 0.2, freq: 'yearly' },
    ...TOPICS.map((t) => ({ path: `/tema/${t.slug}`, priority: 0.7, freq: 'monthly' as const })),
    ref({ path: ROOT, priority: 0.8, freq: 'weekly' }),
    ...CATEGORIES.map((c) => ref({ path: `${ROOT}/${c.slug}`, priority: 0.7, freq: 'weekly' })),
    ...allEntries().filter((e) => e.index).map((e) => ref({ path: e.path, priority: 0.6, freq: 'monthly' })),
  ]
  const now = new Date()
  return items.flatMap(({ path, priority, freq, langs: only }) => {
    const langs = only ? LIVE_LANGS.filter((l) => only.includes(l)) : LIVE_LANGS
    return langs.map((lang) => ({
      url: absUrl(pathFor(lang, path)),
      lastModified: now,
      changeFrequency: freq,
      priority: lang === DEFAULT_LANG ? priority : Math.max(0.1, priority - 0.1),
      ...(langs.length > 1 ? { alternates: { languages: Object.fromEntries(langs.map((l) => [l, absUrl(pathFor(l, path))])) } } : {}),
    }))
  })
}
