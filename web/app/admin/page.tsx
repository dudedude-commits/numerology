import { listOrders, type Order } from '@/lib/orders'
import { isAdmin } from '@/lib/admin'
import { paymentMode, PRICE_KZT } from '@/lib/payments'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Оплаты — Зеркало', robots: { index: false } }

const fmt = (iso?: string) => iso ? new Date(iso).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
const ST: Record<Order['status'], string> = { new: 'смотрит разбор', pending: 'открыл оплату', awaiting_confirmation: 'ждёт подтверждения', paid: 'оплачено', failed: 'ошибка' }

export default async function Admin({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  if (!isAdmin(token)) {
    return (
      <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
        <form method="get" style={{ display: 'grid', gap: '1rem', width: 'min(22rem, 100%)' }}>
          <h1 className="display" style={{ fontSize: '2.4rem', margin: 0 }}>Оплаты</h1>
          {!process.env.ADMIN_TOKEN && <p className="form-err">Задайте переменную ADMIN_TOKEN на сервере, чтобы включить эту страницу.</p>}
          <label className="form-note" htmlFor="t">Пароль владельца</label>
          <input id="t" name="token" type="password" autoComplete="current-password" style={{ padding: '.8rem 1rem', borderRadius: 12, border: '1px solid var(--smoke)', background: 'var(--soot-2)' }} />
          <button className="thread-btn" type="submit" style={{ justifyContent: 'center' }}>Войти</button>
        </form>
      </main>
    )
  }
  const orders = (await listOrders(200)).filter((o) => o.status !== 'new')
  const waiting = orders.filter((o) => o.status === 'awaiting_confirmation')
  const rest = orders.filter((o) => o.status !== 'awaiting_confirmation')
  const Row = ({ o }: { o: Order }) => (
    <div className="item" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '1rem', alignItems: 'center' }}>
      <div>
        <h4>{o.input.fullName}<small>{ST[o.status]}</small></h4>
        <p className="num" style={{ margin: 0 }}>
          {o.amountKzt.toLocaleString('ru-RU')} ₸ · заявлено {fmt(o.payment?.claimedAt)}{o.payment?.payerName ? ` · в Kaspi: ${o.payment.payerName}` : ''} · заказ {fmt(o.createdAt)}
        </p>
      </div>
      {o.status !== 'paid' && (
        <form method="post" action="/api/admin/confirm" style={{ display: 'flex', gap: '.5rem' }}>
          <input type="hidden" name="token" value={token} /><input type="hidden" name="id" value={o.id} />
          <button className="thread-btn" name="action" value="confirm" type="submit">Подтвердить</button>
          {o.status === 'awaiting_confirmation' && <button className="ghost-btn" name="action" value="reject" type="submit">Не пришло</button>}
        </form>
      )}
    </div>
  )
  return (
    <main className="reading">
      <h1 className="display" style={{ fontSize: '3rem', margin: '0 0 .5rem' }}>Оплаты</h1>
      <p className="form-note">Режим: {paymentMode()}. Сверяйте поступления {PRICE_KZT.toLocaleString('ru-RU')} ₸ в приложении Kaspi Pay по времени и имени плательщика, затем нажимайте «Подтвердить» — клиенту ответ откроется сам. Время — Алматы.</p>
      <div className="sect" style={{ marginTop: '2rem' }}><h3>Ждут подтверждения · {waiting.length}</h3>{waiting.length ? waiting.map((o) => <Row key={o.id} o={o} />) : <p>Пока никого.</p>}</div>
      <div className="sect"><h3>Остальные</h3>{rest.map((o) => <Row key={o.id} o={o} />)}</div>
    </main>
  )
}
