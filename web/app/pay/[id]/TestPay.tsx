'use client'
import { useState } from 'react'
export default function TestPay({ id, paid }: { id: string; paid: boolean }) {
  const [done, setDone] = useState(paid)
  if (done) return <p>Оплачено. Вернитесь на страницу ответа — он уже открыт. <a href={`/r/${id}`}>Открыть ответ</a></p>
  return <button className="thread-btn" onClick={async () => { const r = await fetch(`/api/pay/${id}/confirm`, { method: 'POST' }); if (r.ok) setDone(true) }}>Подтвердить тестовую оплату</button>
}
