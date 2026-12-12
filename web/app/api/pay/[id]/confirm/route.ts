import { NextResponse } from 'next/server'
import { updateOrder } from '@/lib/orders'
import { paymentMode } from '@/lib/payments'

/**
 * test   — проводит тестовую оплату сразу;
 * manual — клиент сообщает «я оплатил(а)», заказ ждёт подтверждения владельцем (/api/admin/confirm).
 */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id
  const mode = paymentMode()
  if (mode === 'gateway') return NextResponse.json({ error: 'Оплата подтверждается банком автоматически' }, { status: 400 })
  const o = await updateOrder(id, (x) => x.status === 'paid' ? x : ({
    ...x, status: mode === 'test' ? 'paid' : 'awaiting_confirmation',
    payment: { ...(x.payment ?? { provider: mode, createdAt: new Date().toISOString() }), paidAt: mode === 'test' ? new Date().toISOString() : undefined },
  }))
  if (!o) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 })
  return NextResponse.json({ status: o.status })
}
