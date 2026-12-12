'use server'
import { dailyTarot } from '@numerology/engine'

export async function drawTarot(input: { birthDate: string; date: string }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input?.birthDate ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(input?.date ?? '')) throw new Error('Неверная дата')
  return JSON.parse(JSON.stringify(dailyTarot(input)))
}
