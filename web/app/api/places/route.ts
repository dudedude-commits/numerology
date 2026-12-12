import { NextResponse } from 'next/server'
import { searchPlaces } from '@numerology/engine/geo'
import { toLang } from '@/i18n'
import { toCity } from '@/lib/cities'

/** Подсказки города рождения: база GeoNames (≈140 тыс. пунктов) из движка. ?q=алм&lang=kk */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const q = (u.searchParams.get('q') ?? '').slice(0, 80)
  const lang = toLang(u.searchParams.get('lang'))
  const places = q.trim().length < 2 ? [] : searchPlaces(q, 8)
  const list = places.map((p) => toCity(p, lang))
  // Одноимённые пункты в одной стране различаем по области (вне Казахстана — как в базе, латиницей)
  list.forEach((c, i) => {
    const twins = list.filter((x) => x.name === c.name && x.region === c.region).length > 1
    if (twins && places[i].region && !c.region.includes(',')) c.region = `${places[i].region}, ${c.region}`
  })
  return NextResponse.json({ list }, { headers: { 'cache-control': 'public, max-age=86400' } })
}
