import Link from 'next/link'

/** Тонкая шапка: имя сайта слева, пара тихих ссылок справа. */
export default function Bar({ note }: { note?: string }) {
  return (
    <header className="bar">
      <Link className="brand" href="/">Зеркало</Link>
      <nav aria-label="Разделы">
        {note && <span className="sky-now hide-m">{note}</span>}
        <Link href="/primer">Пример разбора</Link>
        <Link href="/tarot">Карта дня</Link>
      </nav>
    </header>
  )
}

export const DISCLAIMER = 'Это разбор по астрологической и нумерологической традиции, а не гадание и не научный прогноз. Он не заменяет врача, юриста или психолога: читайте его как повод задуматься, а не как предписание.'
