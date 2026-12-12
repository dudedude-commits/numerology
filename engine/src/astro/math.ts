/** Базовые математические утилиты. Все углы в градусах, если не сказано иное. */
export const DEG = Math.PI / 180
export const RAD = 180 / Math.PI
export const ARCSEC = DEG / 3600
export const J2000 = 2451545.0
/** Скорость света, а.е./сутки (IAU 2012: c = 299792.458 км/с, 1 а.е. = 149597870.7 км). */
export const C_AU_PER_DAY = 299792.458 * 86400 / 149597870.7
export const AU_KM = 149597870.7

export const norm360 = (x: number): number => { const r = x % 360; return r < 0 ? r + 360 : r }
export const norm180 = (x: number): number => { const r = norm360(x); return r > 180 ? r - 360 : r }
export const normRad = (x: number): number => { const t = 2 * Math.PI; const r = x % t; return r < 0 ? r + t : r }
export const sind = (x: number) => Math.sin(x * DEG)
export const cosd = (x: number) => Math.cos(x * DEG)
export const tand = (x: number) => Math.tan(x * DEG)
export const asind = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) * RAD
export const acosd = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * RAD
export const atan2d = (y: number, x: number) => Math.atan2(y, x) * RAD
/** Схема Горнера: c[0] + c[1] t + c[2] t² + ... */
export function horner(t: number, c: readonly number[]): number {
  let s = 0
  for (let i = c.length - 1; i >= 0; i--) s = s * t + c[i]
  return s
}
export type Vec3 = [number, number, number]
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: Vec3) => Math.sqrt(dot(a, a))
/** Сферические (рад) → прямоугольные. */
export function sphToRect(lon: number, lat: number, r: number): Vec3 {
  const cb = Math.cos(lat)
  return [r * cb * Math.cos(lon), r * cb * Math.sin(lon), r * Math.sin(lat)]
}
/** Прямоугольные → сферические (рад): [lon 0..2π, lat, r]. */
export function rectToSph(v: Vec3): [number, number, number] {
  const r = len(v)
  return [normRad(Math.atan2(v[1], v[0])), Math.asin(v[2] / r), r]
}
/** Разность углов b − a в диапазоне (−180, 180]. */
export const angleDiff = (a: number, b: number) => norm180(b - a)
