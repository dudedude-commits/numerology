'use server'
import { dailyTarot } from '@numerology/engine'
import { getDict, toLang } from '@/i18n'

export async function drawTarot(input: { birthDate: string; date: string; lang?: string }) {
  const lang = toLang(input?.lang)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input?.birthDate ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(input?.date ?? '')) throw new Error(getDict(lang).tarot.badDate)
  return JSON.parse(JSON.stringify(dailyTarot({ birthDate: input.birthDate, date: input.date, locale: lang })))
}
