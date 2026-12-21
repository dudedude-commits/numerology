import { listOrders, type Order } from '@/lib/orders'
import { isAdmin } from '@/lib/admin'
import { paymentMode, donationMode, PRICE_KZT } from '@/lib/payments'
import { telegramEnabled, ownerChat, bindCode, botUsername } from '@/lib/telegram'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Оплаты — Зеркало', robots: { index: false } }

const fmt = (iso?: string) => iso ? new Date(iso).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
const ST: Record<Order['status'], string> = { new: 'смотрит разбор', pending: 'открыл оплату', awaiting_confirmation: 'ждёт подтверждения', paid: 'оплачено', failed: 'ошибка' }

export default async function Admin({ searchParams }: { searchParams: Promise<{ token?: string; tg?: string }> }) {
  const { token, tg } = await searchParams
  if (!isAdmin(token)) {
    return (
      <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
        <form method="get" style={{ display: 'grid', gap: '1rem', width: 'min(22rem, 100%)' }}>
          <h1 className="display" style={{ fontSize: '2.4rem', margin: 0 }}>Оплаты</h1>
          {!process.env.ADMIN_TOKEN && <p className="form-err">Задайте переменную ADMIN_TOKEN на сервере, чтобы включить эту страницу.</p>}
          <label className="form-note" htmlFor="t">Пароль владельца</label>
          <input id="t" name="token" type="password" autoComplete="current-password" style={{ padding: '.8rem 1rem', borderRadius: 12, border: '1px solid var(--smoke)', background: 'var(--soot-2)' }} />
          <button className="btn solid" type="submit" style={{ justifyContent: 'center' }}>Войти</button>
        </form>
      </main>
    )
  }
  const all = await listOrders(200)
  const orders = all.filter((o) => o.status !== 'new')
  const waiting = orders.filter((o) => o.status === 'awaiting_confirmation')
  const rest = orders.filter((o) => o.status !== 'awaiting_confirmation')
  const Row = ({ o }: { o: Order }) => (
    <div className="item" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '1rem', alignItems: 'center' }}>
      <div>
        <h4>{o.input.fullName}<small>{ST[o.status]}</small></h4>
        <p className="num" style={{ margin: 0 }}>
          {o.amountKzt.toLocaleString('ru-RU')} ₸ · заявлено {fmt(o.payment?.claimedAt)}{o.payment?.payerName ? ` · в Kaspi: ${o.payment.payerName}` : ''} · заказ {fmt(o.createdAt)}{o.status === 'paid' ? (o.payment?.openedAt ? ` · разбор открыт ${fmt(o.payment.openedAt)}` : ' · разбор ещё не открыт (возврат возможен 24 ч)') : ''}
        </p>
      </div>
      {o.status !== 'paid' && (
        <form method="post" action="/api/admin/confirm" style={{ display: 'flex', gap: '.5rem' }}>
          <input type="hidden" name="token" value={token} /><input type="hidden" name="id" value={o.id} />
          <button className="btn solid" name="action" value="confirm" type="submit">Подтвердить</button>
          {o.status === 'awaiting_confirmation' && <button className="btn quiet" name="action" value="reject" type="submit">Не пришло</button>}
        </form>
      )}
    </div>
  )
  return (
    <main className="reading">
      <h1 className="display" style={{ fontSize: '3rem', margin: '0 0 .5rem' }}>Оплаты</h1>
      {donationMode() && <p className="form-note">Режим донатов: полный разбор открыт всем бесплатно, оплату подтверждать не нужно. Донаты приходят в Kaspi Pay как обычные переводы по QR магазина. Разборов: {all.length}{all.length >= 200 ? '+' : ''}, последний {fmt(all[0]?.createdAt)}. Вернуть платный доступ: DONATION=0 в .env на NAS.</p>}
      <p className="form-note">Режим: {paymentMode()}. Сверяйте поступления {PRICE_KZT.toLocaleString('ru-RU')} ₸ в приложении Kaspi Pay по времени и имени плательщика, затем нажимайте «Подтвердить» — клиенту ответ откроется сам. Время — Алматы.</p>
      <div className="sect" style={{ marginTop: '2rem' }}><h3>Ждут подтверждения · {waiting.length}</h3>{waiting.length ? waiting.map((o) => <Row key={o.id} o={o} />) : <p>Пока никого.</p>}</div>
      <div className="sect"><h3>Остальные</h3>{rest.map((o) => <Row key={o.id} o={o} />)}</div>
      <Telegram token={token!} result={tg} />
    </main>
  )
}

/** Привязка Telegram-бота владельца: уведомления о заявленных оплатах с кнопками. */
async function Telegram({ token, result }: { token: string; result?: string }) {
  if (!telegramEnabled()) {
    return (
      <div className="sect"><h3>Уведомления в Telegram</h3>
        <p>Выключены. Создайте бота у @BotFather, впишите его токен в TELEGRAM_BOT_TOKEN в файле .env на сервере и перезапустите сайт.</p></div>
    )
  }
  const [chat, user] = await Promise.all([ownerChat(), botUsername()])
  const code = bindCode()
  return (
    <div className="sect"><h3>Уведомления в Telegram</h3>
      {result === 'ok' && <p>Бот подключён к сайту.</p>}
      {result === 'fail' && <p className="form-err">Не удалось подключить бота: проверьте токен и что сайт открыт по адресу из PUBLIC_URL (https).</p>}
      {chat ? <p>Бот {user ? `@${user}` : ''} привязан: заявленные оплаты приходят в Telegram с кнопками «Подтвердить» и «Не пришло».</p> : (
        <>
          <p>Шаг 1. Подключите бота к сайту (один раз, и после смены адреса сайта).</p>
          <form method="post" action="/api/admin/telegram"><input type="hidden" name="token" value={token} /><button className="btn" type="submit">Подключить бота</button></form>
          {user && code && <p style={{ marginTop: '1rem' }}>Шаг 2. Откройте <a href={`https://t.me/${user}?start=${code}`} target="_blank" rel="noopener">t.me/{user}</a> со своего телефона и нажмите «Start». Бот запомнит только вас.</p>}
        </>
      )}
    </div>
  )
}
