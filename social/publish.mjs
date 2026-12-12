// Ставит готовые посты (папки out/day/<дата> и out/article/<slug>) в Postiz.
// По умолчанию — ЧЕРНОВИКАМИ (Андрей смотрит и одобряет в Postiz). --schedule — сразу в очередь публикации.
// Нужно: POSTIZ_API_KEY (Postiz → Settings → Public API) и postiz CLI (npm i -g postiz).
// Канал: POSTIZ_INSTAGRAM_ID или первый подключённый instagram* из integrations:list.
// Пример: node publish.mjs out/day/2026-12-14 out/article/chislo-sudby-za-minutu --at 2026-12-16T19:00:00+05:00
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const sh = (args) => {
  const out = execFileSync('postiz', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  const j = out.slice(out.search(/[[{]/)) // CLI может печатать строку-заголовок перед JSON
  return JSON.parse(j)
}
const argv = process.argv.slice(2)
const flag = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv.splice(i, 2)[1] : undefined }
const at = flag('--at')
const schedule = argv.includes('--schedule'); const dirs = argv.filter((a) => !a.startsWith('--'))
if (!process.env.POSTIZ_API_KEY) { console.error('Нет POSTIZ_API_KEY'); process.exit(1) }

let ig = process.env.POSTIZ_INSTAGRAM_ID
if (!ig) {
  const list = sh(['integrations:list'])
  const hit = list.find((x) => /^instagram/.test(x.identifier ?? x.providerIdentifier ?? '') && !x.disabled)
  if (!hit) { console.error('В Postiz не подключён Instagram'); process.exit(1) }
  ig = hit.id
}
for (const dir of dirs) {
  const post = JSON.parse(readFileSync(join(dir, 'post.json'), 'utf8'))
  const when = at ?? post.publishAt
  if (!when) { console.error(`${dir}: нет даты (укажите --at)`); continue }
  const media = post.files.map((f) => sh(['upload', join(dir, f)]).path)
  const res = sh(['posts:create', '-c', post.caption, '-m', media.join(','), '-s', new Date(when).toISOString(),
    '-t', schedule ? 'schedule' : 'draft', '--settings', JSON.stringify({ post_type: 'post' }), '-i', ig])
  console.log(`${dir}: ${schedule ? 'в очереди' : 'черновик'} на ${when}`, JSON.stringify(res).slice(0, 200))
}
