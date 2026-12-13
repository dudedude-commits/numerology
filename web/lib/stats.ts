import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { Order } from './orders'

/** Сводка для /admin и команды /stats бота: воронка и выручка за период. */
export interface Period { label: string; orders: number; opened: number; claimed: number; paid: number; revenue: number }

const DAY = 864e5
/** Начало текущих суток по Алматы (UTC+5), в мс UTC. */
export function startOfTodayAlmaty(now = Date.now()) {
  const shifted = now + 5 * 3600e3
  return shifted - (shifted % DAY) - 5 * 3600e3
}

export function periods(orders: Order[], now = Date.now()): Period[] {
  const today = startOfTodayAlmaty(now)
  const defs: [string, number][] = [['Сегодня', today], ['7 дней', today - 6 * DAY], ['30 дней', today - 29 * DAY], ['Всё время', 0]]
  return defs.map(([label, from]) => {
    const xs = orders.filter((o) => Date.parse(o.createdAt) >= from)
    const paid = orders.filter((o) => o.status === 'paid' && Date.parse(o.payment?.paidAt ?? o.createdAt) >= from)
    return {
      label,
      orders: xs.length,
      opened: xs.filter((o) => o.status !== 'new').length,
      claimed: xs.filter((o) => !!o.payment?.claimedAt || o.status === 'paid').length,
      paid: paid.length,
      revenue: paid.reduce((s, o) => s + (o.amountKzt || 0), 0),
    }
  })
}

export const money = (n: number) => `${n.toLocaleString('ru-RU')} ₸`

/** Состояние автопостинга Instagram: файл state.json, который пишет контейнер social (общая папка .data/ig). */
export interface IgEntry { key: string; at?: string; permalink?: string; failed?: string; skipped?: boolean }
export async function igStatus(): Promise<{ entries: IgEntry[]; username?: string; errors: Record<string, number> } | null> {
  try {
    const s = JSON.parse(await fs.readFile(path.join(process.cwd(), '.data', 'ig', 'state.json'), 'utf8')) as {
      published?: Record<string, Omit<IgEntry, 'key'>>; username?: string; errors?: Record<string, number>
    }
    const entries = Object.entries(s.published ?? {}).map(([key, v]) => ({ key, ...v })).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
    return { entries, username: s.username, errors: s.errors ?? {} }
  } catch { return null }
}
