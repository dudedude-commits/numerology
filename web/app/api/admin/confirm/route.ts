import { NextResponse } from 'next/server'
import { updateOrder } from '@/lib/orders'
import { isAdmin } from '@/lib/admin'

/** Владелец подтверждает (или отклоняет) оплату заказа. Форма со страницы /admin. */
export async function POST(req: Request) {
  const f = await req.formData()
  const token = String(f.get('token') ?? '')
  if (!isAdmin(token)) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const id = String(f.get('id') ?? ''), action = String(f.get('action') ?? 'confirm')
  const now = new Date().toISOString()
  const o = await updateOrder(id, (x) => action === 'reject'
    ? { ...x, status: 'pending', payment: x.payment && { ...x.payment, claimedAt: undefined } }
    : { ...x, status: 'paid', payment: { ...(x.payment ?? { provider: 'manual', createdAt: now }), paidAt: now } })
  if (!o) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 })
  return NextResponse.redirect(new URL(`/admin?token=${encodeURIComponent(token)}`, req.url), 303)
}
