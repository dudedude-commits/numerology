'use client'
import { usePathname } from 'next/navigation'
import { href, LANGS, type Lang } from '@/i18n'

const SHORT: Record<Lang, string> = { ru: 'РУС', kk: 'ҚАЗ', en: 'ENG' }

/** Переключатель языка: та же страница на другом языке. Без автоопределения по браузеру. */
export default function LangSwitch({ lang, label, names }: { lang: Lang; label: string; names: Record<Lang, string> }) {
  const path = usePathname() || '/'
  // и внешний адрес (/kz/…), и внутренний после rewrite (/kk/…, /ru/…) приводим к пути без языка
  const m = path.match(/^\/(kz|en|ru|kk)(?=\/|$)/)
  const bare = m ? path.slice(m[0].length) || '/' : path
  return (
    <span className="lang" role="group" aria-label={label}>
      {LANGS.map((l) => l === lang
        ? <span key={l} aria-current="true" title={names[l]}>{SHORT[l]}</span>
        : <a key={l} href={href(l, bare)} hrefLang={l} lang={l} title={names[l]}>{SHORT[l]}</a>)}
    </span>
  )
}
