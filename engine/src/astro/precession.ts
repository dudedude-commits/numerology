/** Прецессия эклиптических координат J2000 → дата (Meeus, гл. 21, ф. 21.5–21.7; Lieske 1977). */
import { ARCSEC, normRad } from './math.js'
/** lon, lat в радианах (J2000) → эклиптика и равноденствие даты jde. */
export function precessEclipticFromJ2000(lon: number, lat: number, jde: number): [number, number] {
  const t = (jde - 2451545) / 36525
  const eta = (47.0029 * t - 0.03302 * t * t + 0.00006 * t * t * t) * ARCSEC
  const Pi = (174.876384 * 3600 - 869.8089 * t + 0.03536 * t * t) * ARCSEC
  const p = (5029.0966 * t + 1.11113 * t * t - 0.000006 * t * t * t) * ARCSEC
  const A = Math.cos(eta) * Math.cos(lat) * Math.sin(Pi - lon) - Math.sin(eta) * Math.sin(lat)
  const B = Math.cos(lat) * Math.cos(Pi - lon)
  const C = Math.cos(eta) * Math.sin(lat) + Math.sin(eta) * Math.cos(lat) * Math.sin(Pi - lon)
  return [normRad(p + Pi - Math.atan2(A, B)), Math.asin(Math.max(-1, Math.min(1, C)))]
}
