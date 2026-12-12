import { notFound } from 'next/navigation'
import { getOrder } from '@/lib/orders'
import { paymentMode, PRICE_KZT } from '@/lib/payments'
import TestPay from './TestPay'

/** Имитация экрана оплаты Kaspi для тестового режима (сюда ведёт QR). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOrder(id)
  if (!o || paymentMode() !== 'test') notFound()
  return (
    <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
      <div style={{ maxWidth: '26rem', textAlign: 'center' }}>
        <span className="kaspi">Kaspi QR</span> <span className="test-flag">тест</span>
        <h1 className="display num" style={{ fontSize: '2.6rem', margin: '1rem 0 .5rem' }}>{PRICE_KZT.toLocaleString('ru-RU')} ₸</h1>
        <p className="form-note" style={{ margin: '0 auto 1.5rem' }}>Это тестовая страница вместо приложения Kaspi. Деньги не списываются.</p>
        <TestPay id={id} paid={o.status === 'paid'} />
      </div>
    </main>
  )
}
