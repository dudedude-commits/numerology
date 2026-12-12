import { NextResponse } from 'next/server'
import { calculateNatalChart } from '@numerology/engine'
import { toSky } from '@/lib/engine'
import { parseBirth, toEngineInput } from '@/lib/validate'
import { getDict, toLang } from '@/i18n'

export async function POST(req: Request) {
  const lang = toLang(new URL(req.url).searchParams.get('lang'))
  const b = parseBirth(await req.json().catch(() => null), lang)
  if (typeof b === 'string') return NextResponse.json({ error: b }, { status: 400 })
  try {
    const ch = calculateNatalChart(toEngineInput(b).birth)
    return NextResponse.json({ sky: toSky(ch, lang) })
  } catch (e) {
    return NextResponse.json({ error: getDict(lang).api.chartFail((e as Error).message) }, { status: 422 })
  }
}
