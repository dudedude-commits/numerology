import { NextResponse } from 'next/server'
import { calculateNatalChart } from '@numerology/engine'
import { toSky } from '@/lib/engine'
import { parseBirth, toEngineInput } from '@/lib/validate'

export async function POST(req: Request) {
  const b = parseBirth(await req.json().catch(() => null))
  if (typeof b === 'string') return NextResponse.json({ error: b }, { status: 400 })
  try {
    const ch = calculateNatalChart(toEngineInput(b).birth)
    return NextResponse.json({ sky: toSky(ch) })
  } catch (e) {
    return NextResponse.json({ error: `Не удалось построить карту: ${(e as Error).message}` }, { status: 422 })
  }
}
