import { notFound } from 'next/navigation'
import { getOrder } from '@/lib/orders'
import { paymentMode, PRICE_KZT } from '@/lib/payments'
import { getDict, fmtNumber, toLang } from '@/i18n'
import TestPay from './TestPay'

export const metadata = { robots: { index: false, follow: false } }

/** Имитация экрана оплаты Kaspi для тестового режима (сюда ведёт QR). */
export default async function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const p = await params, lang = toLang(p.lang), t = getDict(lang).pay
  const o = await getOrder(p.id)
  if (!o || paymentMode() !== 'test') notFound()
  return (
    <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
      <div style={{ maxWidth: '26rem', textAlign: 'center' }}>
        <span className="kaspi">Kaspi QR</span> <span className="test-flag">{t.testPageFlag}</span>
        <h1 className="display num" style={{ fontSize: '2.6rem', margin: '1rem 0 .5rem' }}>{fmtNumber(lang, PRICE_KZT)} ₸</h1>
        <p className="form-note" style={{ margin: '0 auto 1.5rem' }}>{t.testPageNote}</p>
        <TestPay id={p.id} paid={o.status === 'paid'} lang={lang} />
      </div>
    </main>
  )
}
