import QRCode from 'qrcode'
import { donationLink } from '@/lib/payments'
import { getDict, type Lang } from '@/i18n'

/**
 * Добровольный донат через Kaspi QR магазина: сумму человек вводит сам, разбор уже открыт.
 * Серверный компонент: QR рисуется на сервере, ничего не опрашивается и заказ не меняется.
 * Без KASPI_PAY_LINK / KASPI_QR_IMAGE_URL блок не показывается.
 */
export default async function Donate({ lang = 'ru' }: { lang?: Lang }) {
  const link = donationLink()
  if (!link) return null
  const T = getDict(lang), t = T.donate
  const merchant = process.env.MERCHANT_NAME || 'ИП BATASH'
  const support = (process.env.SUPPORT_WHATSAPP || '77714294626').replace(/\D/g, '')
  const qrSvg = link.qrImageUrl ? null : await QRCode.toString(link.payUrl, { type: 'svg', margin: 0, color: { dark: '#120d0a', light: '#00000000' }, errorCorrectionLevel: 'M' })
  const qr = (
    <div className="pay-qr" aria-label={T.pay.qrAria}>
      {link.qrImageUrl ? <img src={link.qrImageUrl} alt={T.pay.qrAlt} /> : <span style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: qrSvg! }} />}
    </div>
  )
  const steps = <ol className="pay-steps"><li>{t.step1}</li><li>{t.step2}</li><li>{t.step3}</li></ol>
  return (
    <div className="pay donate" id="donate">
      <div className="pay-desk">{qr}</div>
      <div className="pay-body">
        <span className="kaspi">Kaspi</span>
        <h3>{t.h}</h3>
        <p className="pay-who" style={{ marginBottom: 'var(--s2)' }}>{t.text}</p>
        <p className="pay-who">{T.pay.recipient(merchant)}</p>
        {link.payUrl && <a className="btn solid pay-main" href={link.payUrl} target="_blank" rel="noopener">{t.btn}</a>}
        <details className="pay-mob"><summary>{t.showQr}</summary>{qr}{steps}</details>
        <div className="pay-desk">{steps}</div>
        <div className="pay-keep">
          <p>{t.thanks}</p>
          <p>{t.saveLink}</p>
          <p>{t.help} <a href={`https://wa.me/${support}`} target="_blank" rel="noopener">{T.pay.whatsapp}</a></p>
        </div>
      </div>
    </div>
  )
}
