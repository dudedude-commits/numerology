import { readFile } from 'node:fs/promises'
import { join, normalize } from 'node:path'

/**
 * Картинки для Instagram: /ig/<пост>/<NN>.jpg из общей папки .data/ig/media (её пишет контейнер social).
 * Meta скачивает их по публичному адресу перед публикацией, поэтому путь /ig должен быть открыт
 * (в Cloudflare Access — правило Bypass для zerkaloneba.com/ig).
 */
const ROOT = join(process.cwd(), '.data', 'ig', 'media')

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params
  if (path.length !== 2 || !/^[a-z0-9-]+$/.test(path[0]) || !/^\d{2}\.jpg$/.test(path[1])) return new Response('Not found', { status: 404 })
  const file = normalize(join(ROOT, path[0], path[1]))
  if (!file.startsWith(ROOT)) return new Response('Not found', { status: 404 })
  try {
    const buf = await readFile(file)
    return new Response(new Uint8Array(buf), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' } })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
