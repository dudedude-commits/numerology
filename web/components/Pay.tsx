'use client'
import { useEffect, useState } from 'react'
import { getDict, fmtNumber, type Lang } from '@/i18n'

interface Inv { mode: 'test' | 'manual' | 'gateway'; amount: number; payUrl: string; qrSvg: string | null; qrImageUrl: string | null; note: string; status: string }

/** Kaspi QR: выставить счёт, показать QR, ждать оплату. */
export default function Pay({ id, initialStatus, lang = 'ru' }: { id: string; initialStatus: string; lang?: Lang }) {
  const t = getDict(lang).pay
  const money = (n: number) => fmtNumber(lang, n)
  const [inv, setInv] = useState<Inv | null>(null)
  const [status, setStatus] = useState(initialStatus)
  const [err, setErr] = useState<string | null>(null)
  const [payer, setPayer] = useState('')

  useEffect(() => {
    fetch(`/api/pay/${id}?lang=${lang}`, { method: 'POST' }).then(async (r) => {
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      if (j.status === 'paid') return location.reload()
      setInv(j); setStatus(j.status)
    }).catch((e) => setErr(e.message))
  }, [id, lang])

  useEffect(() => {
    if (status === 'paid') { const t = setTimeout(() => location.reload(), 900); return () => clearTimeout(t) }
    const t = setInterval(async () => {
      const r = await fetch(`/api/pay/${id}?lang=${lang}`, { cache: 'no-store' }); if (!r.ok) return
      const j = await r.json(); setStatus(j.status)
    }, 3000)
    return () => clearInterval(t)
  }, [id, status])

  const confirm = async () => {
    const r = await fetch(`/api/pay/${id}/confirm?lang=${lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ payerName: payer }) }); const j = await r.json()
    if (!r.ok) return setErr(j.error); setStatus(j.status)
  }

  return (
    <div className="pay" id="pay">
      <div className="pay-qr" aria-label={t.qrAria}>
        {inv?.qrImageUrl ? <img src={inv.qrImageUrl} alt={t.qrAlt} /> : inv?.qrSvg ? <span style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: inv.qrSvg }} /> : <div className="ph" />}
      </div>
      <div>
        <span className="kaspi">Kaspi QR</span>{inv?.mode === 'test' && <span className="test-flag">{t.testFlag}</span>}
        <h3 className="num">{t.openFull(money(inv?.amount ?? 5000))}</h3>
        <ol>
          <li>{t.step1}</li>
          <li>{t.step2}</li>
          <li>{inv?.mode === 'manual' ? t.step3manual(money(inv.amount)) : t.step3auto}</li>
        </ol>
        {inv?.note && <p className="form-note" style={{ margin: '0 0 var(--s3)' }}>{inv.note}</p>}
        <div className={`pay-status ${status === 'paid' ? 'ok' : ''}`} role="status">
          <span className="dot" />
          {status === 'paid' ? t.paid : status === 'awaiting_confirmation' ? t.awaiting : t.waiting}
        </div>
        <div className="pay-actions">
          {inv?.payUrl && <a className="btn quiet" href={inv.payUrl} target="_blank" rel="noopener">{t.payHere}</a>}
          {inv?.mode === 'test' && <button className="btn quiet" type="button" onClick={confirm}>{t.testPay}</button>}
          {inv?.mode === 'manual' && status !== 'awaiting_confirmation' && (
            <>
              <label className="vh" htmlFor="payer">{t.payerLabel}</label>
              <input id="payer" className="payer" placeholder={t.payerPlaceholder} value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={60} />
              <button className="btn solid" type="button" onClick={confirm}>{t.iPaid}</button>
            </>
          )}
        </div>
        {err && <p className="form-err" role="alert">{err}</p>}
      </div>
    </div>
  )
}
