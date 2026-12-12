import { NextResponse } from 'next/server'
import { parseBirth } from '@/lib/validate'
import { isAnswers } from '@/lib/quiz'
import { newId, saveOrder } from '@/lib/orders'
import { PRICE_KZT } from '@/lib/payments'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { birth?: unknown; answers?: unknown } | null
  const b = parseBirth(body?.birth)
  if (typeof b === 'string') return NextResponse.json({ error: b }, { status: 400 })
  if (!isAnswers(body?.answers)) return NextResponse.json({ error: 'Ответьте на все вопросы зеркала' }, { status: 400 })
  const o = await saveOrder({ id: newId(), createdAt: new Date().toISOString(), input: b, answers: body!.answers, status: 'new', amountKzt: PRICE_KZT })
  return NextResponse.json({ id: o.id })
}
