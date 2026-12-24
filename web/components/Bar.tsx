import Link from 'next/link'
import { getDict, href, LANGS, type Lang } from '@/i18n'
import { GOD_PATH } from '@/lib/god'
import LangSwitch from './LangSwitch'

/** Тонкая шапка: имя сайта слева, пара тихих ссылок и переключатель языка справа. */
export default function Bar({ lang, note }: { lang: Lang; note?: string }) {
  const t = getDict(lang)
  return (
    <header className="bar">
      <Link className="brand" href={href(lang, '/')}>{t.meta.siteName}</Link>
      <nav aria-label={t.bar.sections}>
        {note && <span className="sky-now hide-m">{note}</span>}
        <Link href={href(lang, GOD_PATH)}>{t.bar.god}</Link>
        <Link href={href(lang, '/primer')}>{t.bar.primer}</Link>
        <Link href={href(lang, '/tarot')}>{t.bar.tarot}</Link>
        <LangSwitch lang={lang} label={t.bar.language} names={Object.fromEntries(LANGS.map((l) => [l, getDict(l).langName])) as Record<Lang, string>} />
      </nav>
    </header>
  )
}

export const disclaimer = (lang: Lang) => getDict(lang).disclaimer
