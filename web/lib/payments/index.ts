import 'server-only'
import type { Order } from '../orders'

/**
 * Оплата через Kaspi QR. Режим задаётся переменной PAYMENT_MODE:
 *  - test    (по умолчанию) — тестовый: QR ведёт на страницу-имитацию, оплату можно «провести» кнопкой;
 *  - manual  — QR магазина из Kaspi Pay (картинка KASPI_QR_IMAGE_URL, сумма вводится клиентом),
 *              клиент жмёт «Я оплатил(а)», владелец подтверждает ссылкой с ADMIN_TOKEN;
 *  - gateway — счёт через платёжного партнёра Kaspi (API выдаёт ссылку/QR на сумму, присылает вебхук).
 *              Заглушка: заполнить, когда будет договор и документация партнёра.
 */
export type PaymentMode = 'test' | 'manual' | 'gateway'
export const PRICE_KZT = Number(process.env.PRICE_KZT ?? 5000)
export const paymentMode = (): PaymentMode => (['manual', 'gateway'].includes(process.env.PAYMENT_MODE ?? '') ? process.env.PAYMENT_MODE as PaymentMode : 'test')

export interface Invoice { provider: PaymentMode; payUrl: string; qrImageUrl?: string; externalId?: string; note: string }

export async function createInvoice(order: Order, origin: string): Promise<Invoice> {
  const mode = paymentMode()
  if (mode === 'manual') {
    return {
      provider: 'manual',
      payUrl: process.env.KASPI_PAY_LINK || '',
      qrImageUrl: process.env.KASPI_QR_IMAGE_URL || undefined,
      note: `Отсканируйте QR в приложении Kaspi.kz и введите сумму ${PRICE_KZT.toLocaleString('ru-RU')} ₸. В комментарии укажите код ${order.id.slice(0, 6).toUpperCase()}.`,
    }
  }
  if (mode === 'gateway') {
    // TODO(договор Kaspi Pay): POST к API партнёра { amount, orderId, callbackUrl: `${origin}/api/kaspi/webhook` }
    // ответ: { paymentUrl / qrToken, id } → вернуть сюда. Вебхук помечает заказ оплаченным.
    throw new Error('Платёжный шлюз Kaspi ещё не подключён: нужен договор мерчанта и данные API.')
  }
  return {
    provider: 'test',
    payUrl: `${origin}/pay/${order.id}`,
    externalId: `test-${order.id}`,
    note: 'Тестовый режим: деньги не списываются. Отсканируйте QR телефоном или нажмите «Провести тестовую оплату».',
  }
}
