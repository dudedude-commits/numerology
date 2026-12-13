import { redirect } from 'next/navigation'
import { listOrders, type Order } from '@/lib/orders'
import { adminFromRequest } from '@/lib/admin'
import { paymentMode, PRICE_KZT } from '@/lib/payments'
import { telegramEnabled, ownerChat, bindCode, botUsername, webhookInfo } from '@/lib/telegram'
import { periods, money, igStatus } from '@/lib/stats'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Админка — Зеркало', robots: { index: false } }

const fmt = (iso?: string) => iso ? new Date(iso).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
const ST: Record<Order['status'], string> = { new: 'смотрит разбор', pending: 'открыл оплату', awaiting_confirmation: 'ждёт подтверждения', paid: 'оплачено', failed: 'ошибка' }
const LANG_PATH = { ru: '', kk: '/kz', en: '/en' } as const
const FILTERS: [string, string][] = [['', 'Все, кто открыл оплату'], ['paid', 'Оплачено'], ['pending', 'Открыли оплату'], ['new', 'Только смотрели'], ['all', 'Все заказы']]
const card = { padding: '1rem 1.2rem', borderRadius: 14, border: '1px solid var(--smoke)', background: 'var(--soot-2)' } as const
const input = { padding: '.6rem .9rem', borderRadius: 12, border: '1px solid var(--smoke)', background: 'var(--soot-2)' } as const

type SP = { token?: string; tg?: string; s?: string; q?: string; err?: string }

export default async function Admin({ searchParams }: { searchParams: Promise<SP> }) {
  const { token, tg, s = '', q = '', err } = await searchParams
  if (token) redirect(`/api/admin/login?token=${encodeURIComponent(token)}`)
  if (!(await adminFromRequest())) return <Login err={!!err} />

  const all = await listOrders(100000)
  const needle = q.trim().toLowerCase()
  const shown = all
    .filter((o) => s === 'all' ? true : s === 'new' ? o.status === 'new' : s === 'paid' ? o.status === 'paid' : s === 'pending' ? o.status === 'pending' : o.status !== 'new')
    .filter((o) => !needle || [o.id, o.input.fullName, o.payment?.payerName, o.input.city].some((x) => x?.toLowerCase().includes(needle)))
  const waiting = all.filter((o) => o.status === 'awaiting_confirmation')
  const rest = shown.filter((o) => o.status !== 'awaiting_confirmation').slice(0, 200)
  const back = `/admin${s || q ? `?${new URLSearchParams({ ...(s && { s }), ...(q && { q }) })}` : ''}`

  const Row = ({ o }: { o: Order }) => (
    <div className="item" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '1rem', alignItems: 'center' }}>
      <div>
        <h4>{o.input.fullName}<small>{ST[o.status]}</small></h4>
        <p className="num" style={{ margin: 0 }}>
          {o.amountKzt.toLocaleString('ru-RU')} ₸ · заказ {fmt(o.createdAt)}{o.payment?.claimedAt ? ` · заявлено ${fmt(o.payment.claimedAt)}` : ''}{o.payment?.payerName ? ` · в Kaspi: ${o.payment.payerName}` : ''}{o.status === 'paid' ? (o.payment?.openedAt ? ` · разбор открыт ${fmt(o.payment.openedAt)}` : ' · разбор ещё не открыт (возврат возможен 24 ч)') : ''}
        </p>
        <p className="form-note" style={{ margin: '.3rem 0 0' }}>
          {o.input.day}.{String(o.input.month).padStart(2, '0')}.{o.input.year}{o.input.timeUnknown ? '' : ` ${o.input.hour ?? 0}:${String(o.input.minute ?? 0).padStart(2, '0')}`} · {o.input.city} · {o.lang ?? 'ru'} · <a href={`${LANG_PATH[o.lang ?? 'ru']}/r/${o.id}`} target="_blank" rel="noopener">{o.id}</a>
          {o.input.question ? <><br />«{o.input.question.slice(0, 160)}{o.input.question.length > 160 ? '…' : ''}»</> : null}
        </p>
      </div>
      {o.status !== 'paid' && o.status !== 'new' && (
        <form method="post" action="/api/admin/confirm" style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
          <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} />
          <button className="btn solid" name="action" value="confirm" type="submit">Подтвердить</button>
          {o.status === 'awaiting_confirmation' && <button className="btn quiet" name="action" value="reject" type="submit">Не пришло</button>}
        </form>
      )}
    </div>
  )

  return (
    <main className="reading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem', flexWrap: 'wrap' }}>
        <h1 className="display" style={{ fontSize: '3rem', margin: '0 0 .5rem' }}>Админка</h1>
        <form method="post" action="/api/admin/logout"><button className="btn quiet" type="submit">Выйти</button></form>
      </div>
      <p className="form-note">Режим оплаты: {paymentMode()}. Сверяйте поступления {PRICE_KZT.toLocaleString('ru-RU')} ₸ в приложении Kaspi Pay по времени и имени плательщика, затем нажимайте «Подтвердить» — клиенту ответ откроется сам. Время — Алматы. Ваши просмотры разборов отсюда не считаются «открытием» для возврата.</p>

      <Stats orders={all} />

      <div className="sect" style={{ marginTop: '2rem' }}><h3>Ждут подтверждения · {waiting.length}</h3>{waiting.length ? waiting.map((o) => <Row key={o.id} o={o} />) : <p>Пока никого.</p>}</div>

      <div className="sect">
        <h3>Заказы</h3>
        <form method="get" style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', margin: '0 0 1rem' }}>
          <select name="s" defaultValue={s} style={input}>{FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <input name="q" defaultValue={q} placeholder="Имя, имя в Kaspi, город или номер" style={{ ...input, flex: '1 1 14rem' }} />
          <button className="btn" type="submit">Показать</button>
        </form>
        {rest.length ? rest.map((o) => <Row key={o.id} o={o} />) : <p>Ничего не найдено.</p>}
        {shown.length > rest.length + waiting.length && <p className="form-note">Показаны последние 200.</p>}
      </div>

      <Telegram result={tg} />
      <Instagram />
    </main>
  )
}

function Login({ err }: { err: boolean }) {
  return (
    <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
      <form method="post" action="/api/admin/login" style={{ display: 'grid', gap: '1rem', width: 'min(22rem, 100%)' }}>
        <h1 className="display" style={{ fontSize: '2.4rem', margin: 0 }}>Админка</h1>
        {!process.env.ADMIN_TOKEN && <p className="form-err">Задайте переменную ADMIN_TOKEN на сервере, чтобы включить эту страницу.</p>}
        {err && process.env.ADMIN_TOKEN && <p className="form-err">Неверный пароль.</p>}
        <label className="form-note" htmlFor="t">Пароль владельца</label>
        <input id="t" name="token" type="password" autoComplete="current-password" style={{ padding: '.8rem 1rem', borderRadius: 12, border: '1px solid var(--smoke)', background: 'var(--soot-2)' }} />
        <button className="btn solid" type="submit" style={{ justifyContent: 'center' }}>Войти</button>
        <p className="form-note" style={{ margin: 0 }}>Вход запоминается на этом устройстве на 30 дней.</p>
      </form>
    </main>
  )
}

function Stats({ orders }: { orders: Order[] }) {
  const ps = periods(orders)
  const th = { textAlign: 'right', padding: '.35rem .6rem', fontWeight: 400, opacity: .7 } as const
  const td = { textAlign: 'right', padding: '.35rem .6rem' } as const
  return (
    <div className="sect" style={{ marginTop: '1.5rem' }}>
      <h3>Сводка</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="num" style={{ borderCollapse: 'collapse', width: '100%', minWidth: '32rem' }}>
          <thead><tr><th style={{ ...th, textAlign: 'left' }}></th><th style={th}>Заказы</th><th style={th}>Открыли оплату</th><th style={th}>Заявили оплату</th><th style={th}>Оплачено</th><th style={th}>Выручка</th></tr></thead>
          <tbody>{ps.map((p) => (
            <tr key={p.label} style={{ borderTop: '1px solid var(--smoke)' }}>
              <td style={{ ...td, textAlign: 'left' }}>{p.label}</td><td style={td}>{p.orders}</td><td style={td}>{p.opened}</td><td style={td}>{p.claimed}</td><td style={td}>{p.paid}</td><td style={td}>{money(p.revenue)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="form-note">«Заказы» — анкеты, по которым построен бесплатный разбор. Оплаченные считаются по дню подтверждения.</p>
    </div>
  )
}

/** Telegram-бот владельца: привязка, проверка связи, состояние вебхука. */
async function Telegram({ result }: { result?: string }) {
  if (!telegramEnabled()) {
    return (
      <div className="sect" id="telegram"><h3>Telegram-бот</h3>
        <p>Выключен. Создайте бота у @BotFather, впишите его токен в TELEGRAM_BOT_TOKEN в файле .env на сервере и перезапустите сайт.</p></div>
    )
  }
  const [chat, user, hook] = await Promise.all([ownerChat(), botUsername(), webhookInfo()])
  const code = bindCode()
  const origin = (process.env.PUBLIC_URL || '').replace(/\/+$/, '')
  const hookOk = !!hook?.url && (!origin || hook.url.startsWith(origin))
  const Op = ({ op, label, quiet }: { op: string; label: string; quiet?: boolean }) => (
    <form method="post" action="/api/admin/telegram" style={{ display: 'inline' }}><input type="hidden" name="op" value={op} /><button className={quiet ? 'btn quiet' : 'btn'} type="submit">{label}</button></form>
  )
  return (
    <div className="sect" id="telegram"><h3>Telegram-бот {user ? `@${user}` : ''}</h3>
      {result === 'ok' && <p>Бот подключён к сайту.</p>}
      {result === 'sent' && <p>Проверочное сообщение отправлено — посмотрите в Telegram.</p>}
      {result === 'unbound' && <p>Бот отвязан. Привяжите его заново ссылкой ниже.</p>}
      {result === 'fail' && <p className="form-err">Не получилось: проверьте токен бота и что сайт открыт по адресу из PUBLIC_URL (https).</p>}
      {!user && <p className="form-err">Telegram не принимает токен бота (getMe не ответил). Проверьте TELEGRAM_BOT_TOKEN.</p>}

      <div style={{ ...card, display: 'grid', gap: '.4rem', margin: '0 0 1rem' }}>
        <span>Вебхук: {hook?.url ? (hookOk ? 'подключён' : `смотрит на другой адрес (${hook.url})`) : 'не подключён'}</span>
        {hook?.last_error_message && <span className="form-err">Последняя ошибка доставки ({hook.last_error_date ? fmt(new Date(hook.last_error_date * 1000).toISOString()) : '—'}): {hook.last_error_message}. Если это 302/403 — путь /api/telegram/webhook закрыт Cloudflare Access, нужно правило Bypass (см. DEPLOY.md).</span>}
        {!!hook?.pending_update_count && <span>Не доставлено сообщений: {hook.pending_update_count}</span>}
        <span>Владелец: {chat ? 'привязан' : 'не привязан'}</span>
      </div>

      {!hookOk && <p>Шаг 1. Подключите бота к сайту (один раз и после смены адреса сайта): <Op op="connect" label="Подключить бота" /></p>}
      {!chat && user && code && <p>Шаг {hookOk ? 1 : 2}. Откройте <a href={`https://t.me/${user}?start=${code}`} target="_blank" rel="noopener">t.me/{user}</a> со своего телефона и нажмите «Start». Бот запомнит только вас.</p>}
      {chat && (
        <>
          <p>Каждое «Я оплатил(а)» приходит в Telegram с кнопками «Подтвердить» и «Не пришло». Команды бота: /pending — кто ждёт, /stats — сводка, /last — последние заказы.</p>
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
            <Op op="test" label="Проверить связь" />
            {hookOk && <Op op="connect" label="Переподключить" quiet />}
            {!process.env.TELEGRAM_CHAT_ID && <Op op="unbind" label="Отвязать" quiet />}
          </div>
        </>
      )}
    </div>
  )
}

/** Автопостинг Instagram: что вышло, что пропущено, ошибки (из state.json контейнера social). */
async function Instagram() {
  const st = await igStatus()
  if (!st) return <div className="sect"><h3>Instagram</h3><p>Автопостинг ещё ничего не публиковал (нет файла ig/state.json).</p></div>
  const last = st.entries.slice(0, 12)
  const errs = Object.entries(st.errors).filter(([k]) => !st.entries.some((e) => e.key === k && e.permalink))
  return (
    <div className="sect"><h3>Instagram {st.username ? `@${st.username}` : ''}</h3>
      {errs.length > 0 && <p className="form-err">Повторяются ошибки: {errs.map(([k, n]) => `${k} (${n})`).join(', ')}</p>}
      {last.length ? last.map((e) => (
        <div className="item" key={e.key}>
          <h4>{e.key}<small>{e.permalink ? 'вышел' : e.failed ? 'не вышел' : e.skipped ? 'пропущен' : '—'}</small></h4>
          <p className="num" style={{ margin: 0 }}>{fmt(e.at)}{e.permalink ? <> · <a href={e.permalink} target="_blank" rel="noopener">открыть</a></> : ''}{e.failed ? ` · ${e.failed}` : ''}</p>
        </div>
      )) : <p>Публикаций пока нет.</p>}
    </div>
  )
}
