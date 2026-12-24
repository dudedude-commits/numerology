/**
 * Ключ IndexNow: Яндекс и Bing проверяют его по keyLocation. Это не секрет, протокол требует открытого файла,
 * поэтому значение лежит в коде. Переменная INDEXNOW_KEY на хостинге его заменяет.
 */
const PUBLIC_KEY = '3a2f70682426dfc2c778ccc50d5d673f'
export const dynamic = 'force-dynamic'
export function GET() {
  const key = process.env.INDEXNOW_KEY || PUBLIC_KEY
  return new Response(key, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
