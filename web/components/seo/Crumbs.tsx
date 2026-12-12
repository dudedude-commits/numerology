import Link from 'next/link'
import s from './ref.module.css'

/** Видимые хлебные крошки (их разметка BreadcrumbList идёт отдельно, в JSON-LD). */
export default function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <nav aria-label="Навигация">
      <ol className={s.crumbs}>
        {items.map(([name, href], i) => (
          <li key={href}>{i < items.length - 1 ? <Link href={href}>{name}</Link> : <span aria-current="page">{name}</span>}</li>
        ))}
      </ol>
    </nav>
  )
}
