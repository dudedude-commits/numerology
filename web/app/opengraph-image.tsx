import { ogCard, OG_SIZE } from '@/lib/og'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'Зеркало — натальная карта и ответ по ней'

export default async function Image() {
  return ogCard({ kicker: 'Натальная карта · числа · таро', title: 'Небо, под которым вы родились, всё ещё помнит вас', text: 'Карта и первые строки разбора бесплатно, без регистрации.' })
}
