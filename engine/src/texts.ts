/** Тексты трактовок на трёх языках. Ключи во всех языках одинаковые; русский — оригинал. */
import ruClassical from './texts/astro-classical.json' with { type: 'json' }
import ruModern from './texts/astro-modern.json' with { type: 'json' }
import ruNum from './texts/numerology.json' with { type: 'json' }
import ruTarot from './texts/tarot.json' with { type: 'json' }
import ruForecast from './texts/forecast.json' with { type: 'json' }
import enForecast from './texts/en/forecast.json' with { type: 'json' }
import kkForecast from './texts/kk/forecast.json' with { type: 'json' }
import kkClassical from './texts/kk/astro-classical.json' with { type: 'json' }
import kkModern from './texts/kk/astro-modern.json' with { type: 'json' }
import kkNum from './texts/kk/numerology.json' with { type: 'json' }
import kkTarot from './texts/kk/tarot.json' with { type: 'json' }
import enClassical from './texts/en/astro-classical.json' with { type: 'json' }
import enModern from './texts/en/astro-modern.json' with { type: 'json' }
import enNum from './texts/en/numerology.json' with { type: 'json' }
import enTarot from './texts/en/tarot.json' with { type: 'json' }
import type { Locale } from './i18n.js'

export interface TextBundle { classical: any; modern: any; numerology: any; tarot: any; forecast: any }
const BUNDLES: Record<Locale, TextBundle> = {
  ru: { classical: ruClassical, modern: ruModern, numerology: ruNum, tarot: ruTarot, forecast: ruForecast },
  kk: { classical: kkClassical, modern: kkModern, numerology: kkNum, tarot: kkTarot, forecast: kkForecast },
  en: { classical: enClassical, modern: enModern, numerology: enNum, tarot: enTarot, forecast: enForecast },
}
export const textsFor = (locale: Locale = 'ru'): TextBundle => BUNDLES[locale] ?? BUNDLES.ru
