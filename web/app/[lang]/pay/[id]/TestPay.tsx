'use client'
import { useState } from 'react'
import { getDict, href, type Lang } from '@/i18n'
export default function TestPay({ id, paid, lang }: { id: string; paid: boolean; lang: Lang }) {
  const t = getDict(lang).pay
  const [done, setDone] = useState(paid)
  if (done) return <p>{t.testPageDone} <a href={href(lang, `/r/${id}`)}>{t.testPageOpen}</a></p>
  return <button className="btn solid" onClick={async () => { const r = await fetch(`/api/pay/${id}/confirm?lang=${lang}`, { method: 'POST' }); if (r.ok) setDone(true) }}>{t.testPageConfirm}</button>
}
