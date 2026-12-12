import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

/**
 * Хранилище заказов. Сейчас — JSON-файлы в web/.data (для одного сервера и превью).
 * Для продакшена заменить на PostgreSQL (план проекта): интерфейс тот же.
 */
export type OrderStatus = 'new' | 'pending' | 'awaiting_confirmation' | 'paid' | 'failed'
export interface OrderInput {
  fullName: string; sex: 'male' | 'female'
  year: number; month: number; day: number; hour?: number; minute?: number; timeUnknown: boolean
  city: string; lat: number; lon: number; tz: string
  question: string
}
export interface OrderData { input: OrderInput; answers: import('./quiz').QuizAnswers }
export interface Order {
  id: string
  createdAt: string
  input: OrderInput
  answers: import('./quiz').QuizAnswers
  status: OrderStatus
  amountKzt: number
  payment?: { provider: string; externalId?: string; payUrl?: string; createdAt: string; paidAt?: string }
}

const DIR = path.join(process.cwd(), '.data', 'orders')
const file = (id: string) => path.join(DIR, `${id.replace(/[^a-z0-9]/gi, '')}.json`)

export function newId() { return crypto.randomBytes(9).toString('base64url').replace(/[-_]/g, 'x') }

export async function saveOrder(o: Order) {
  await fs.mkdir(DIR, { recursive: true })
  await fs.writeFile(file(o.id), JSON.stringify(o, null, 2))
  return o
}
export async function getOrder(id: string): Promise<Order | null> {
  try { return JSON.parse(await fs.readFile(file(id), 'utf8')) } catch { return null }
}
export async function updateOrder(id: string, patch: (o: Order) => Order) {
  const o = await getOrder(id)
  if (!o) return null
  return saveOrder(patch(o))
}
