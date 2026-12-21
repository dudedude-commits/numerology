import 'server-only'
import type { Order } from '../orders'
import { getDict, fmtNumber, type Lang } from '@/i18n'

/**
 * Оплата через Kaspi QR. Режим задаётся переменной PAYMENT_MODE:
 *  - test    — тестовый: QR ведёт на страницу-имитацию, оплату можно «провести» кнопкой;
 *  - manual  — QR магазина из Kaspi Pay (ссылка KASPI_PAY_LINK вида https://qr.kaspi.kz/…, сумму клиент вводит сам),
 *              клиент жмёт «Я оплатил(а)», владелец сверяет поступление в Kaspi Pay и подтверждает на /admin;
 *              по умолчанию, если задан KASPI_PAY_LINK;
 *  - gateway — счёт через платёжного партнёра Kaspi (API выдаёт ссылку/QR на сумму, присылает вебхук).
 *              Заглушка: заполнить, когда будет договор и документация партнёра.
 */
export type PaymentMode = 'test' | 'manual' | 'gateway'
export const PRICE_KZT = Number(process.env.PRICE_KZT ?? 5000)
export const paymentMode = (): PaymentMode => {
  const m = process.env.PAYMENT_MODE
  if (m === 'test' || m === 'manual' || m === 'gateway') return m
  return process.env.KASPI_PAY_LINK ? 'manual' : 'test'
}

/**
 * Режим донатов (решение Андрея 21.12.2026): полный разбор открыт всем бесплатно,
 * а на странице разбора показывается Kaspi QR магазина для добровольного доната на любую сумму.
 * Включён по умолчанию; вернуть платный доступ — DONATION=0 (тогда снова работает PAYMENT_MODE).
 */
export const donationMode = (): boolean => process.env.DONATION !== '0'

/** Данные для блока доната: ссылка QR магазина (KASPI_PAY_LINK) или готовая картинка (KASPI_QR_IMAGE_URL). */
export const donationLink = (): { payUrl: string; qrImageUrl?: string } | null => {
  const payUrl = process.env.KASPI_PAY_LINK || ''
  const qrImageUrl = process.env.KASPI_QR_IMAGE_URL || undefined
  return payUrl || qrImageUrl ? { payUrl, qrImageUrl } : null
}

export interface Invoice { provider: PaymentMode; payUrl: string; qrImageUrl?: string; externalId?: string; note: string }

export async function createInvoice(_order: Order, origin: string, lang: Lang = 'ru'): Promise<Invoice> {
  const mode = paymentMode()
  const t = getDict(lang).pay
  if (mode === 'manual') {
    return {
      provider: 'manual',
      payUrl: process.env.KASPI_PAY_LINK || '',
      qrImageUrl: process.env.KASPI_QR_IMAGE_URL || undefined,
      note: t.noteManual(fmtNumber(lang, PRICE_KZT)),
    }
  }
  if (mode === 'gateway') {
    // TODO(договор Kaspi Pay): POST к API партнёра { amount, orderId, callbackUrl: `${origin}/api/kaspi/webhook` }
    // ответ: { paymentUrl / qrToken, id } → вернуть сюда. Вебхук помечает заказ оплаченным.
    throw new Error('Платёжный шлюз Kaspi ещё не подключён: нужен договор мерчанта и данные API.')
  }
  return {
    provider: 'test',
    payUrl: `${origin}${lang === 'ru' ? '' : lang === 'kk' ? '/kz' : '/en'}/pay/${_order.id}`,
    externalId: `test-${_order.id}`,
    note: t.noteTest,
  }
}
