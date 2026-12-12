/**
 * Временный встроенный список городов (пока движок не отдал полноценный поиск по базе GeoNames).
 * Координаты — центр города, зона — IANA (движок сам учитывает историю поясов и летнее время).
 */
export interface City { name: string; region: string; lat: number; lon: number; tz: string }

export const CITIES: City[] = [
  { name: 'Алматы', region: 'Казахстан', lat: 43.2389, lon: 76.8897, tz: 'Asia/Almaty' },
  { name: 'Астана', region: 'Казахстан', lat: 51.1694, lon: 71.4491, tz: 'Asia/Almaty' },
  { name: 'Шымкент', region: 'Казахстан', lat: 42.3417, lon: 69.5901, tz: 'Asia/Almaty' },
  { name: 'Караганда', region: 'Казахстан', lat: 49.8047, lon: 73.1094, tz: 'Asia/Almaty' },
  { name: 'Актобе', region: 'Казахстан', lat: 50.2839, lon: 57.167, tz: 'Asia/Aqtobe' },
  { name: 'Тараз', region: 'Казахстан', lat: 42.9, lon: 71.3667, tz: 'Asia/Almaty' },
  { name: 'Павлодар', region: 'Казахстан', lat: 52.2873, lon: 76.9674, tz: 'Asia/Almaty' },
  { name: 'Усть-Каменогорск', region: 'Казахстан', lat: 49.9483, lon: 82.6279, tz: 'Asia/Almaty' },
  { name: 'Семей', region: 'Казахстан', lat: 50.4111, lon: 80.2275, tz: 'Asia/Almaty' },
  { name: 'Атырау', region: 'Казахстан', lat: 47.1167, lon: 51.8833, tz: 'Asia/Atyrau' },
  { name: 'Костанай', region: 'Казахстан', lat: 53.2144, lon: 63.6246, tz: 'Asia/Qostanay' },
  { name: 'Кызылорда', region: 'Казахстан', lat: 44.8528, lon: 65.5092, tz: 'Asia/Qyzylorda' },
  { name: 'Уральск', region: 'Казахстан', lat: 51.2333, lon: 51.3667, tz: 'Asia/Oral' },
  { name: 'Петропавловск', region: 'Казахстан', lat: 54.8753, lon: 69.1628, tz: 'Asia/Almaty' },
  { name: 'Актау', region: 'Казахстан', lat: 43.65, lon: 51.1667, tz: 'Asia/Aqtau' },
  { name: 'Темиртау', region: 'Казахстан', lat: 50.0549, lon: 72.9646, tz: 'Asia/Almaty' },
  { name: 'Туркестан', region: 'Казахстан', lat: 43.2973, lon: 68.2518, tz: 'Asia/Almaty' },
  { name: 'Талдыкорган', region: 'Казахстан', lat: 45.0156, lon: 78.3739, tz: 'Asia/Almaty' },
  { name: 'Экибастуз', region: 'Казахстан', lat: 51.7298, lon: 75.3266, tz: 'Asia/Almaty' },
  { name: 'Кокшетау', region: 'Казахстан', lat: 53.2833, lon: 69.4, tz: 'Asia/Almaty' },
  { name: 'Жезказган', region: 'Казахстан', lat: 47.7833, lon: 67.7667, tz: 'Asia/Almaty' },
  { name: 'Москва', region: 'Россия', lat: 55.7558, lon: 37.6173, tz: 'Europe/Moscow' },
  { name: 'Санкт-Петербург', region: 'Россия', lat: 59.9343, lon: 30.3351, tz: 'Europe/Moscow' },
  { name: 'Новосибирск', region: 'Россия', lat: 55.0084, lon: 82.9357, tz: 'Asia/Novosibirsk' },
  { name: 'Екатеринбург', region: 'Россия', lat: 56.8389, lon: 60.6057, tz: 'Asia/Yekaterinburg' },
  { name: 'Казань', region: 'Россия', lat: 55.7963, lon: 49.1088, tz: 'Europe/Moscow' },
  { name: 'Нижний Новгород', region: 'Россия', lat: 56.2965, lon: 43.9361, tz: 'Europe/Moscow' },
  { name: 'Челябинск', region: 'Россия', lat: 55.1644, lon: 61.4368, tz: 'Asia/Yekaterinburg' },
  { name: 'Самара', region: 'Россия', lat: 53.1959, lon: 50.1002, tz: 'Europe/Samara' },
  { name: 'Омск', region: 'Россия', lat: 54.9885, lon: 73.3242, tz: 'Asia/Omsk' },
  { name: 'Ростов-на-Дону', region: 'Россия', lat: 47.2357, lon: 39.7015, tz: 'Europe/Moscow' },
  { name: 'Уфа', region: 'Россия', lat: 54.7388, lon: 55.9721, tz: 'Asia/Yekaterinburg' },
  { name: 'Красноярск', region: 'Россия', lat: 56.0153, lon: 92.8932, tz: 'Asia/Krasnoyarsk' },
  { name: 'Пермь', region: 'Россия', lat: 58.0105, lon: 56.2502, tz: 'Asia/Yekaterinburg' },
  { name: 'Воронеж', region: 'Россия', lat: 51.6755, lon: 39.2089, tz: 'Europe/Moscow' },
  { name: 'Волгоград', region: 'Россия', lat: 48.708, lon: 44.5133, tz: 'Europe/Volgograd' },
  { name: 'Краснодар', region: 'Россия', lat: 45.0355, lon: 38.9753, tz: 'Europe/Moscow' },
  { name: 'Саратов', region: 'Россия', lat: 51.5331, lon: 46.0342, tz: 'Europe/Saratov' },
  { name: 'Тюмень', region: 'Россия', lat: 57.1522, lon: 65.5272, tz: 'Asia/Yekaterinburg' },
  { name: 'Барнаул', region: 'Россия', lat: 53.3548, lon: 83.7698, tz: 'Asia/Barnaul' },
  { name: 'Иркутск', region: 'Россия', lat: 52.2869, lon: 104.305, tz: 'Asia/Irkutsk' },
  { name: 'Хабаровск', region: 'Россия', lat: 48.4827, lon: 135.0838, tz: 'Asia/Vladivostok' },
  { name: 'Владивосток', region: 'Россия', lat: 43.1155, lon: 131.8855, tz: 'Asia/Vladivostok' },
  { name: 'Оренбург', region: 'Россия', lat: 51.7682, lon: 55.097, tz: 'Asia/Yekaterinburg' },
  { name: 'Астрахань', region: 'Россия', lat: 46.3497, lon: 48.0408, tz: 'Europe/Astrakhan' },
  { name: 'Ташкент', region: 'Узбекистан', lat: 41.2995, lon: 69.2401, tz: 'Asia/Tashkent' },
  { name: 'Бишкек', region: 'Кыргызстан', lat: 42.8746, lon: 74.5698, tz: 'Asia/Bishkek' },
  { name: 'Минск', region: 'Беларусь', lat: 53.9006, lon: 27.559, tz: 'Europe/Minsk' },
  { name: 'Киев', region: 'Украина', lat: 50.4501, lon: 30.5234, tz: 'Europe/Kyiv' },
  { name: 'Баку', region: 'Азербайджан', lat: 40.4093, lon: 49.8671, tz: 'Asia/Baku' },
  { name: 'Тбилиси', region: 'Грузия', lat: 41.7151, lon: 44.8271, tz: 'Asia/Tbilisi' },
  { name: 'Ереван', region: 'Армения', lat: 40.1792, lon: 44.4991, tz: 'Asia/Yerevan' },
  { name: 'Душанбе', region: 'Таджикистан', lat: 38.5598, lon: 68.787, tz: 'Asia/Dushanbe' },
]

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '')
export function searchCities(q: string, limit = 7): City[] {
  const n = norm(q)
  if (!n) return CITIES.slice(0, limit)
  const starts = CITIES.filter((c) => norm(c.name).startsWith(n))
  const inside = CITIES.filter((c) => !starts.includes(c) && norm(c.name).includes(n))
  return [...starts, ...inside].slice(0, limit)
}
export const findCity = (name: string) => CITIES.find((c) => norm(c.name) === norm(name))
