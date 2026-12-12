import { ALMATY } from './cities'
import type { OrderData } from './orders'
import { getDict, type Lang } from '@/i18n'

/** Вымышленный человек для /primer: так посетитель видит полный разбор до оплаты. Имя — под язык страницы. */
export function sampleOrder(lang: Lang): OrderData {
  const s = getDict(lang).sample
  return {
    input: { fullName: s.fullName, sex: 'female', year: 1992, month: 4, day: 3, hour: 14, minute: 20, timeUnknown: false, city: lang === 'en' ? ALMATY.nameEn : ALMATY.name, placeId: ALMATY.id, lat: ALMATY.lat, lon: ALMATY.lon, tz: ALMATY.tz, question: '' },
    answers: { focus: 'work', phase: 'stuck', decide: 'delay', fear: 'late', hope: 'clarity', note: s.note },
  }
}
