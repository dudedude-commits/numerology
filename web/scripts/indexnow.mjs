// Сообщить Яндексу и Bing о новых/изменённых страницах (IndexNow) после выкладки.
// Запуск: NEXT_PUBLIC_SITE_URL=https://домен INDEXNOW_KEY=ключ node scripts/indexnow.mjs [адрес ...]
// Без адресов берёт все адреса из sitemap.xml живого сайта. Лимит протокола — 10 000 адресов за запрос.
const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
const key = process.env.INDEXNOW_KEY
if (!site || !key) { console.error('Нужны NEXT_PUBLIC_SITE_URL и INDEXNOW_KEY'); process.exit(1) }

let urls = process.argv.slice(2)
if (!urls.length) {
  const xml = await (await fetch(`${site}/sitemap.xml`)).text()
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
}
const body = { host: new URL(site).host, key, keyLocation: `${site}/indexnow.txt`, urlList: urls.slice(0, 10000) }
for (const endpoint of ['https://yandex.com/indexnow', 'https://api.indexnow.org/indexnow']) {
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) })
  console.log(endpoint, r.status, r.status === 200 || r.status === 202 ? 'принято' : await r.text())
}
