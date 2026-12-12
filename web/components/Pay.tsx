'use client'
import { useEffect, useState } from 'react'

interface Inv { mode: 'test' | 'manual' | 'gateway'; amount: number; payUrl: string; qrSvg: string | null; qrImageUrl: string | null; note: string; status: string }

/** Kaspi QR: выставить счёт, показать QR, ждать оплату. */
export default function Pay({ id, initialStatus }: { id: string; initialStatus: string }) {
  const [inv, setInv] = useState<Inv | null>(null)
  const [status, setStatus] = useState(initialStatus)
  const [err, setErr] = useState<string | null>(null)
  const [payer, setPayer] = useState('')

  useEffect(() => {
    fetch(`/api/pay/${id}`, { method: 'POST' }).then(async (r) => {
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      if (j.status === 'paid') return location.reload()
      setInv(j); setStatus(j.status)
    }).catch((e) => setErr(e.message))
  }, [id])

  useEffect(() => {
    if (status === 'paid') { const t = setTimeout(() => location.reload(), 900); return () => clearTimeout(t) }
    const t = setInterval(async () => {
      const r = await fetch(`/api/pay/${id}`, { cache: 'no-store' }); if (!r.ok) return
      const j = await r.json(); setStatus(j.status)
    }, 3000)
    return () => clearInterval(t)
  }, [id, status])

  const confirm = async () => {
    const r = await fetch(`/api/pay/${id}/confirm`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ payerName: payer }) }); const j = await r.json()
    if (!r.ok) return setErr(j.error); setStatus(j.status)
  }

  return (
    <div className="pay" id="pay">
      <div className="pay-qr" aria-label="QR-код для оплаты в Kaspi">
        {inv?.qrImageUrl ? <img src={inv.qrImageUrl} alt="Kaspi QR магазина" /> : inv?.qrSvg ? <span style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: inv.qrSvg }} /> : <div className="ph" />}
      </div>
      <div>
        <span className="kaspi">Kaspi QR</span>{inv?.mode === 'test' && <span className="test-flag">тестовый режим</span>}
        <h3 className="num">Открыть ответ целиком — {(inv?.amount ?? 5000).toLocaleString('ru-RU')} ₸</h3>
        <ol>
          <li>Откройте приложение Kaspi.kz и нажмите «Kaspi QR».</li>
          <li>Наведите камеру на код слева.</li>
          <li>{inv?.mode === 'manual' ? `Введите ${(inv.amount).toLocaleString('ru-RU')} ₸, оплатите и вернитесь сюда.` : 'Подтвердите оплату — ответ откроется здесь сам.'}</li>
        </ol>
        {inv?.note && <p className="form-note" style={{ margin: '0 0 var(--s3)' }}>{inv.note}</p>}
        <div className={`pay-status ${status === 'paid' ? 'ok' : ''}`} role="status">
          <span className="dot" />
          {status === 'paid' ? 'Оплата получена, открываем ответ…' : status === 'awaiting_confirmation' ? 'Проверяем поступление — обычно это несколько минут.' : 'Ждём оплату…'}
        </div>
        <div className="pay-actions">
          {inv?.payUrl && <a className="ghost-btn" href={inv.payUrl} target="_blank" rel="noopener">Оплатить с этого телефона</a>}
          {inv?.mode === 'test' && <button className="ghost-btn" type="button" onClick={confirm}>Провести тестовую оплату</button>}
          {inv?.mode === 'manual' && status !== 'awaiting_confirmation' && (
            <>
              <label className="vh" htmlFor="payer">Имя, как оно видно в Kaspi</label>
              <input id="payer" className="payer" placeholder="Имя в Kaspi, например Анна К." value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={60} />
              <button className="thread-btn" type="button" onClick={confirm}>Я оплатил(а)</button>
            </>
          )}
        </div>
        {err && <p className="form-err" role="alert">{err}</p>}
      </div>
    </div>
  )
}
