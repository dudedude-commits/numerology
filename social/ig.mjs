// Instagram API с входом через Instagram (graph.instagram.com) — бесплатно, своё приложение Meta.
// Нужны права instagram_business_basic + instagram_business_content_publish.
// Картинки — только JPEG по публичному URL (Meta скачивает их сама).
const API = 'https://graph.instagram.com/v23.0'

async function call(method, path, params) {
  const url = new URL(API + path)
  const body = new URLSearchParams(params)
  const res = method === 'GET'
    ? await fetch((url.search = body.toString(), url))
    : await fetch(url, { method, body })
  const j = await res.json().catch(() => ({}))
  if (!res.ok || j.error) throw new Error(`Instagram API ${path}: ${j.error?.message ?? res.status}`)
  return j
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function me(token) {
  return call('GET', '/me', { fields: 'user_id,username', access_token: token })
}

/** Продлить долгоживущий токен ещё на 60 дней (можно, если токену больше суток). */
export async function refreshToken(token) {
  const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`)
  const j = await res.json()
  if (!res.ok || j.error) throw new Error(`Продление токена: ${j.error?.message ?? res.status}`)
  return { token: j.access_token, expiresIn: j.expires_in }
}

async function waitReady(id, token) {
  for (let i = 0; i < 30; i++) {
    const s = await call('GET', `/${id}`, { fields: 'status_code,status', access_token: token })
    if (s.status_code === 'FINISHED') return
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`Контейнер ${id}: ${s.status}`)
    await sleep(4000)
  }
  throw new Error(`Контейнер ${id} не готов за 2 минуты`)
}

/** Опубликовать пост: одна картинка или карусель (2–10). Возвращает id публикации. */
export async function publish({ userId, token, imageUrls, caption }) {
  let creation
  if (imageUrls.length === 1) {
    creation = (await call('POST', `/${userId}/media`, { image_url: imageUrls[0], caption, access_token: token })).id
  } else {
    const children = []
    for (const u of imageUrls) children.push((await call('POST', `/${userId}/media`, { image_url: u, is_carousel_item: 'true', access_token: token })).id)
    for (const c of children) await waitReady(c, token)
    creation = (await call('POST', `/${userId}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption, access_token: token })).id
  }
  await waitReady(creation, token)
  const { id } = await call('POST', `/${userId}/media_publish`, { creation_id: creation, access_token: token })
  const { permalink } = await call('GET', `/${id}`, { fields: 'permalink', access_token: token })
  return { id, permalink }
}
