import type { Metadata } from 'next'

/**
 * Единая точка SEO: адреса, языковые пары (hreflang), canonical, метаданные и JSON-LD.
 * Русский — без префикса, казахский — /kz, английский — /en. В коде язык 'ru' | 'kk' | 'en'.
 * Адрес сайта берётся из NEXT_PUBLIC_SITE_URL (на хостинге: https://домен, без слэша в конце).
 */
export type Lang = 'ru' | 'kk' | 'en'
export const LANGS: readonly Lang[] = ['ru', 'kk', 'en']
export const DEFAULT_LANG: Lang = 'ru'
export const SITE_NAME = 'Зеркало неба'
/** Официальные аккаунты: для schema.org sameAs и ссылки в подвале */
export const INSTAGRAM_URL = 'https://www.instagram.com/zerkaloneba/'
/** Авторская методика сайта (решение Андрея, 12.12.2026) */
export const METHOD_NAME = 'Метод Speculum Caeli — зеркало неба и чисел'
export const METHOD_NOTE = 'Расчёты делает собственный движок «Зеркала» (астрономия по VSOP87 и ELP, нумерология по классическим школам), толкования написаны редакцией по первоисточникам и проверяются вручную.'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
/**
 * Языки, которые уже открыты на сайте. hreflang и sitemap ссылаются только на них, чтобы не вести поисковики на 404.
 * Когда появятся /kz и /en: NEXT_PUBLIC_LIVE_LANGS=ru,kk,en (или поменять значение по умолчанию здесь).
 */
export const LIVE_LANGS: readonly Lang[] = (process.env.NEXT_PUBLIC_LIVE_LANGS || 'ru,kk,en').split(',').map((s) => s.trim()).filter((s): s is Lang => (LANGS as readonly string[]).includes(s))

const DEFAULT_OG = '/opengraph-image.jpg'
const PREFIX: Record<Lang, string> = { ru: '', kk: '/kz', en: '/en' }
const OG_LOCALE: Record<Lang, string> = { ru: 'ru_RU', kk: 'kk_KZ', en: 'en_US' }
const SITE_NAME_BY_LANG: Record<Lang, string> = { ru: 'Зеркало неба', kk: 'Айна', en: 'Mirror' }

/** Путь страницы на нужном языке: pathFor('kk', '/tarot') → '/kz/tarot', pathFor('ru', '/') → '/'. */
export function pathFor(lang: Lang, path: string): string {
  const p = path === '/' || path === '' ? '' : path.startsWith('/') ? path : `/${path}`
  return `${PREFIX[lang]}${p}` || '/'
}
export const absUrl = (path: string) => `${SITE_URL}${path === '/' ? '' : path}` || SITE_URL

/**
 * canonical + hreflang для страницы. `langs` — языки, на которых страница реально есть
 * (по умолчанию LIVE_LANGS); x-default ведёт на русскую версию.
 */
export function alternates(path: string, lang: Lang = DEFAULT_LANG, langs: readonly Lang[] = LIVE_LANGS): NonNullable<Metadata['alternates']> {
  const languages: Record<string, string> = {}
  for (const l of langs) languages[l] = absUrl(pathFor(l, path))
  if (langs.includes(DEFAULT_LANG)) languages['x-default'] = absUrl(pathFor(DEFAULT_LANG, path))
  return { canonical: absUrl(pathFor(lang, path)), languages }
}

export interface SeoInput {
  lang?: Lang
  /** Путь без языкового префикса: '/', '/tarot', '/znachenie/chisla/chislo-7' */
  path: string
  title: string
  description: string
  /** Путь или абсолютный адрес картинки 1200×630; без него — opengraph-image сегмента, а если его нет, общая DEFAULT_OG */
  ogImage?: string
  /** false → noindex, follow (страница доступна людям, но не просится в индекс) */
  index?: boolean
  langs?: readonly Lang[]
  type?: 'website' | 'article'
}

/** Полные метаданные страницы: title, description, canonical, hreflang, Open Graph, Twitter, robots. */
export function buildMetadata({ lang = DEFAULT_LANG, path, title, description, ogImage, index = true, langs = LIVE_LANGS, type = 'website' }: SeoInput): Metadata {
  const url = absUrl(pathFor(lang, path))
  // Корневой app/opengraph-image.jpg на страницы внутри [lang] не распространяется, поэтому картинку указываем явно:
  // без неё ссылка в WhatsApp и Telegram приходит голой. Файл opengraph-image сегмента сильнее этой настройки.
  const img = ogImage ?? DEFAULT_OG
  const images = [{ url: img.startsWith('http') ? img : absUrl(img), width: 1200, height: 630, alt: title }]
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    // hreflang только у индексируемых страниц: пары с noindex-страницами поисковики считают ошибкой
    alternates: index ? alternates(path, lang, langs) : { canonical: url },
    openGraph: {
      type, url, title, description, siteName: SITE_NAME_BY_LANG[lang], locale: OG_LOCALE[lang],
      alternateLocale: langs.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
    robots: index ? { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } : { index: false, follow: true },
  }
}

/** Личные и служебные страницы: не индексировать и не показывать в сниппетах. */
export const PRIVATE_ROBOTS: Metadata['robots'] = { index: false, follow: false, nocache: true }

// ───────────────────────── JSON-LD (schema.org) ─────────────────────────

type Ld = Record<string, unknown>
const ORG_ID = () => `${SITE_URL}/#org`
const SITE_ID = () => `${SITE_URL}/#website`

export function ldOrganization(sameAs: string[] = [], logo?: string): Ld {
  return {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': ORG_ID(),
    name: SITE_NAME, url: SITE_URL, ...(logo ? { logo: absUrl(logo) } : {}),
    knowsAbout: [METHOD_NAME, 'астрология', 'нумерология', 'Таро', 'матрица судьбы'],
    ...(sameAs.length ? { sameAs } : {}),
  }
}

export function ldWebSite(lang: Lang = DEFAULT_LANG): Ld {
  return {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE_ID(),
    name: SITE_NAME_BY_LANG[lang], url: absUrl(pathFor(lang, '/')), inLanguage: lang, publisher: { '@id': ORG_ID() },
  }
}

/** Хлебные крошки: [['Главная', '/'], ['Толкования', '/znachenie'], ...] — пути без префикса языка. */
export function ldBreadcrumbs(items: [name: string, path: string][], lang: Lang = DEFAULT_LANG): Ld {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absUrl(pathFor(lang, path)) })),
  }
}

export function ldFaq(qa: { q: string; a: string }[]): Ld {
  return {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: qa.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
}

export function ldArticle(o: { lang?: Lang; path: string; headline: string; description: string; image?: string; dateModified?: string }): Ld {
  const lang = o.lang ?? DEFAULT_LANG
  return {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: o.headline, description: o.description, inLanguage: lang,
    mainEntityOfPage: absUrl(pathFor(lang, o.path)),
    ...(o.image ? { image: o.image.startsWith('http') ? o.image : absUrl(o.image) } : {}),
    ...(o.dateModified ? { dateModified: o.dateModified } : {}),
    author: { '@id': ORG_ID() }, publisher: { '@id': ORG_ID() },
    isBasedOn: { '@type': 'CreativeWork', name: METHOD_NAME, creator: { '@id': ORG_ID() } },
  }
}

/** Бесплатный калькулятор (число судьбы, карта дня, натальная карта). */
export function ldWebApp(o: { lang?: Lang; path: string; name: string; description: string; price?: number }): Ld {
  const lang = o.lang ?? DEFAULT_LANG
  return {
    '@context': 'https://schema.org', '@type': 'WebApplication',
    name: o.name, description: o.description, url: absUrl(pathFor(lang, o.path)), inLanguage: lang,
    applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: String(o.price ?? 0), priceCurrency: 'KZT' },
    publisher: { '@id': ORG_ID() },
  }
}
