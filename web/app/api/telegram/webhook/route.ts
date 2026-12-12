import { NextResponse } from 'next/server'
import { handleUpdate } from '@/lib/telegram'
import { decideOrder } from '@/lib/admin'

/** Вебхук Telegram-бота владельца (подписан секретом, см. lib/telegram.ts). */
export async function POST(req: Request) {
  const u = await req.json().catch(() => ({}))
  const ok = await handleUpdate(req.headers.get('x-telegram-bot-api-secret-token'), u, decideOrder)
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'forbidden' }, { status: 403 })
}
