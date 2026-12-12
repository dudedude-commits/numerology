import 'server-only'
import type { Order } from '../orders'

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

export interface Invoice { provider: PaymentMode; payUrl: string; qrImageUrl?: string; externalId?: string; note: string }

export async function createInvoice(_order: Order, origin: string): Promise<Invoice> {
  const mode = paymentMode()
  if (mode === 'manual') {
    return {
      provider: 'manual',
      payUrl: process.env.KASPI_PAY_LINK || '',
      qrImageUrl: process.env.KASPI_QR_IMAGE_URL || undefined,
      note: `Введите сумму ${PRICE_KZT.toLocaleString('ru-RU')} ₸ — это QR магазина, сумма в нём не зашита. После оплаты нажмите «Я оплатил(а)»: мы сверим поступление и откроем ответ, обычно в течение нескольких минут.`,
    }
  }
  if (mode === 'gateway') {
    // TODO(договор Kaspi Pay): POST к API партнёра { amount, orderId, callbackUrl: `${origin}/api/kaspi/webhook` }
    // ответ: { paymentUrl / qrToken, id } → вернуть сюда. Вебхук помечает заказ оплаченным.
    throw new Error('Платёжный шлюз Kaspi ещё не подключён: нужен договор мерчанта и данные API.')
  }
  return {
    provider: 'test',
    payUrl: `${origin}/pay/${_order.id}`,
    externalId: `test-${_order.id}`,
    note: 'Тестовый режим: деньги не списываются. Отсканируйте QR телефоном или нажмите «Провести тестовую оплату».',
  }
}

/** Уведомление владельцу о заявленной оплате (необязательно): TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID. */
export async function notifyOwner(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID
  if (!token || !chat) return
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    })
  } catch { /* уведомление не должно ломать оплату */ }
}
