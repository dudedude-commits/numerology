import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { updateOrder } from '@/lib/orders'

/** Ручное подтверждение оплаты владельцем (режим manual): /api/admin/confirm?id=...&token=ADMIN_TOKEN */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const token = process.env.ADMIN_TOKEN ?? ''
  const given = u.searchParams.get('token') ?? ''
  if (!token || given.length !== token.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token))) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const o = await updateOrder(u.searchParams.get('id') ?? '', (x) => ({ ...x, status: 'paid', payment: { ...(x.payment ?? { provider: 'manual', createdAt: new Date().toISOString() }), paidAt: new Date().toISOString() } }))
  if (!o) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 })
  return NextResponse.json({ ok: true, id: o.id, status: o.status })
}
