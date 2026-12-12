'use client'
import { useEffect, useState } from 'react'
import { getDict, fmtNumber, href, type Lang } from '@/i18n'

interface Inv { mode: 'test' | 'manual' | 'gateway'; amount: number; payUrl: string; qrSvg: string | null; qrImageUrl: string | null; note: string; merchant: string; support: string; status: string }

/** Kaspi: на телефоне главная кнопка ведёт в приложение, QR — для оплаты с другого устройства. */
export default function Pay({ id, initialStatus, lang = 'ru' }: { id: string; initialStatus: string; lang?: Lang }) {
  const t = getDict(lang).pay
  const money = (n: number) => fmtNumber(lang, n)
  const [inv, setInv] = useState<Inv | null>(null)
  const [status, setStatus] = useState(initialStatus)
  const [err, setErr] = useState<string | null>(null)
  const [payer, setPayer] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch(`/api/pay/${id}?lang=${lang}`, { method: 'POST' }).then(async (r) => {
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      if (j.status === 'paid') return location.reload()
      setInv(j); setStatus(j.status)
    }).catch((e) => setErr(e.message))
  }, [id, lang])

  useEffect(() => {
    if (status === 'paid') { const tm = setTimeout(() => location.reload(), 900); return () => clearTimeout(tm) }
    const tm = setInterval(async () => {
      const r = await fetch(`/api/pay/${id}?lang=${lang}`, { cache: 'no-store' }); if (!r.ok) return
      const j = await r.json(); setStatus(j.status)
    }, 3000)
    return () => clearInterval(tm)
  }, [id, status, lang])

  const confirm = async () => {
    const r = await fetch(`/api/pay/${id}/confirm?lang=${lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ payerName: payer }) }); const j = await r.json()
    if (!r.ok) return setErr(j.error); setStatus(j.status)
  }
  const copy = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* нет доступа к буферу */ } }

  const amount = money(inv?.amount ?? 5000)
  const qr = (
    <div className="pay-qr" aria-label={t.qrAria}>
      {inv?.qrImageUrl ? <img src={inv.qrImageUrl} alt={t.qrAlt} /> : inv?.qrSvg ? <span style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: inv.qrSvg }} /> : <div className="ph" />}
    </div>
  )

  const steps = (
    <ol className="pay-steps">
      <li>{t.step1}</li>
      <li>{t.step2}</li>
      <li>{inv?.mode === 'manual' ? t.step3manual(amount) : t.step3auto}</li>
    </ol>
  )

  return (
    <div className="pay" id="pay">
      <div className="pay-desk">{qr}</div>
      <div className="pay-body">
        <span className="kaspi">Kaspi</span>{inv?.mode === 'test' && <span className="test-flag">{t.testFlag}</span>}
        <h3 className="num">{t.openFull(amount)}</h3>
        <p className="pay-who" style={{ marginBottom: 'var(--s2)' }}>{t.method}</p>
        {inv?.merchant && inv.mode !== 'test' && <p className="pay-who">{t.recipient(inv.merchant)}</p>}

        {inv?.payUrl && <a className="btn solid pay-main" href={inv.payUrl} target="_blank" rel="noopener">{t.payKaspi(amount)}</a>}
        <details className="pay-mob"><summary>{t.showQr}</summary>{qr}{steps}</details>
        <div className="pay-desk">{steps}</div>
        {inv?.note && <p className="form-note" style={{ margin: '0 0 var(--s3)' }}>{inv.note}</p>}

        <div className={`pay-status ${status === 'paid' ? 'ok' : ''}`} role="status">
          <span className="dot" />
          {status === 'paid' ? t.paid : status === 'awaiting_confirmation' ? t.awaiting : t.waiting}
        </div>
        {status === 'awaiting_confirmation' && <p className="form-note">{t.night}</p>}

        <div className="pay-actions">
          {inv?.mode === 'test' && <button className="btn quiet" type="button" onClick={confirm}>{t.testPay}</button>}
          {inv?.mode === 'manual' && status !== 'awaiting_confirmation' && (
            <>
              <label className="vh" htmlFor="payer">{t.payerLabel}</label>
              <input id="payer" className="payer" placeholder={t.payerPlaceholder} value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={60} />
              <button className="btn" type="button" onClick={confirm}>{t.iPaid}</button>
            </>
          )}
        </div>
        {err && <p className="form-err" role="alert">{err}</p>}

        <div className="pay-keep">
          <p className="pay-guarantee">{t.guarantee}</p>
          <p className="pay-legal">{getDict(lang).footer.payPre} <a href={href(lang, '/oferta')} target="_blank" rel="noopener">{getDict(lang).footer.payLink}</a>.</p>
          <p>{t.saveLink} <button type="button" className="linkish" onClick={copy}>{copied ? t.copied : t.copyLink}</button></p>
          {inv?.support && <p>{t.help} <a href={`https://wa.me/${inv.support}`} target="_blank" rel="noopener">{t.whatsapp}</a></p>}
        </div>
      </div>
    </div>
  )
}
