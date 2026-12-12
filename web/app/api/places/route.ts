import { NextResponse } from 'next/server'
import { searchPlaces } from '@numerology/engine/geo'
import { toLang } from '@/i18n'
import { toCity } from '@/lib/cities'

/** Подсказки города рождения: база GeoNames (≈140 тыс. пунктов) из движка. ?q=алм&lang=kk */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const q = (u.searchParams.get('q') ?? '').slice(0, 80)
  const lang = toLang(u.searchParams.get('lang'))
  const list = q.trim().length < 2 ? [] : searchPlaces(q, 8).map((p) => toCity(p, lang))
  return NextResponse.json({ list }, { headers: { 'cache-control': 'public, max-age=86400' } })
}
