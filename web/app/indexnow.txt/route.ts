/** Ключ IndexNow (переменная INDEXNOW_KEY, 8–128 символов a-z0-9-). Яндекс и Bing проверяют его по keyLocation. */
export const dynamic = 'force-dynamic'
export function GET() {
  const key = process.env.INDEXNOW_KEY
  if (!key) return new Response('Not found', { status: 404 })
  return new Response(key, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
