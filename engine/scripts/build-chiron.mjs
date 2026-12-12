// Хирон (2060): численное интегрирование орбиты с возмущениями всех восьми планет.
// Начальные условия — оскулирующие элементы JPL SBDB (решение №171, эпоха JD 2461200.5 TDB, эклиптика J2000;
// данные NASA/JPL — общественное достояние). Положения планет — VSOP87B (гелиоцентр., J2000).
// Возмущения от всех восьми планет (Земля — как система Земля+Луна).
// Интегратор: RK4 с шагом 0.5 сут; вывод — гелиоцентрические xyz (а.е., эклиптика J2000) с шагом 10 сут.
// Usage: node scripts/build-chiron.mjs <path-to-astronomia>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const root = process.argv[2]
const EL = { epoch: 2461200.5, e: 0.3797656311453571, a: 13.68426760850124, i: 6.930574468846328, om: 209.2961258613147, w: 339.2878326589729, ma: 216.7198966018106, source: 'JPL SBDB 2060 Chiron, orbit solution 171 (2026-06-05)' }
const k = 0.01720209895, k2 = k * k, D = Math.PI / 180
const inner = 0
// массы систем планет (DE430/DE440), в долях массы Солнца
const PERT = { mercury: 1 / 6023682.155592, venus: 1 / 408523.71, earth: 1 / 328900.559707, mars: 1 / 3098703.59, jupiter: 1 / 1047.348644, saturn: 1 / 3497.9018, uranus: 1 / 22902.951, neptune: 1 / 19412.237 }
const vs = {}
for (const p of Object.keys(PERT)) vs[p] = (await import(pathToFileURL(path.join(root, `data/vsop87B${p}.js`)).href)).default
function ser(s, tau) { let tot = 0, tp = 1; for (const a of Object.keys(s).sort()) { let sum = 0; for (const [A, B, C] of s[a]) sum += A * Math.cos(B + C * tau); tot += sum * tp; tp *= tau } return tot }
function planet(p, jd) { const tau = (jd - 2451545) / 365250; const L = ser(vs[p].L, tau), B = ser(vs[p].B, tau), R = ser(vs[p].R, tau); return [R * Math.cos(B) * Math.cos(L), R * Math.cos(B) * Math.sin(L), R * Math.sin(B)] }
const T0 = 2378496.5 /* 1800-01-01 */, T1 = 2524593.5 /* 2200-01-01 */, G = 2 // сетка планет 2 сут
const grid = {}; for (const p of Object.keys(PERT)) { grid[p] = []; for (let t = T0 - 40; t <= T1 + 40; t += G) grid[p].push(planet(p, t)) }
function pAt(p, t) { // интерполяция Лагранжа по 8 узлам
  const x = (t - (T0 - 40)) / G, i0 = Math.floor(x) - 3, out = [0, 0, 0]
  for (let i = i0; i < i0 + 8; i++) { let w = 1; for (let j = i0; j < i0 + 8; j++) if (j !== i) w *= (x - j) / (i - j); const g = grid[p][i]; out[0] += w * g[0]; out[1] += w * g[1]; out[2] += w * g[2] }
  return out
}
function acc(t, r) {
  const r2 = r[0] * r[0] + r[1] * r[1] + r[2] * r[2], r3 = r2 * Math.sqrt(r2), m0 = k2 * (1 + inner)
  const a = [-m0 * r[0] / r3, -m0 * r[1] / r3, -m0 * r[2] / r3]
  for (const [p, m] of Object.entries(PERT)) {
    const q = pAt(p, t), d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]]
    const dd = Math.hypot(...d) ** 3, qq = Math.hypot(...q) ** 3
    for (let c = 0; c < 3; c++) a[c] += k2 * m * (d[c] / dd - q[c] / qq)
  }
  return a
}
// элементы → вектор состояния (задача двух тел, μ = k²)
function state(el) {
  let E = el.ma * D; for (let i = 0; i < 50; i++) E -= (E - el.e * Math.sin(E) - el.ma * D) / (1 - el.e * Math.cos(E))
  const n = k / Math.pow(el.a, 1.5)
  const xp = el.a * (Math.cos(E) - el.e), yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E)
  const vxp = -el.a * n * Math.sin(E) / (1 - el.e * Math.cos(E)), vyp = el.a * n * Math.sqrt(1 - el.e * el.e) * Math.cos(E) / (1 - el.e * Math.cos(E))
  const [O, w, I] = [el.om * D, el.w * D, el.i * D]
  const P = [Math.cos(w) * Math.cos(O) - Math.sin(w) * Math.sin(O) * Math.cos(I), Math.cos(w) * Math.sin(O) + Math.sin(w) * Math.cos(O) * Math.cos(I), Math.sin(w) * Math.sin(I)]
  const Q = [-Math.sin(w) * Math.cos(O) - Math.cos(w) * Math.sin(O) * Math.cos(I), -Math.sin(w) * Math.sin(O) + Math.cos(w) * Math.cos(O) * Math.cos(I), Math.cos(w) * Math.sin(I)]
  return [[0, 1, 2].map((c) => xp * P[c] + yp * Q[c]), [0, 1, 2].map((c) => vxp * P[c] + vyp * Q[c])]
}
function integrate(r0, v0, t0, t1, h, step, onOut) {
  let r = r0.slice(), v = v0.slice(), t = t0; const dir = Math.sign(t1 - t0); h *= dir
  const add = (a, b, s) => a.map((x, i) => x + b[i] * s)
  while (dir * (t1 - t) > 1e-9) {
    if (Math.abs(((t - T0) / step) - Math.round((t - T0) / step)) < 1e-6) onOut(t, r)
    const a1 = acc(t, r), k1v = a1, k1r = v
    const a2 = acc(t + h / 2, add(r, k1r, h / 2)), k2r = add(v, k1v, h / 2)
    const a3 = acc(t + h / 2, add(r, k2r, h / 2)), k3r = add(v, a2, h / 2)
    const a4 = acc(t + h, add(r, k3r, h)), k4r = add(v, a3, h)
    r = r.map((x, i) => x + h / 6 * (k1r[i] + 2 * k2r[i] + 2 * k3r[i] + k4r[i]))
    v = v.map((x, i) => x + h / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]))
    t += h
  }
  onOut(t, r)
}
const [r0, v0] = state(EL), STEP = 10, out = new Map()
const save = (t, r) => { const key = Math.round((t - T0) / STEP); if (Math.abs(t - (T0 + key * STEP)) < 1e-6) out.set(key, r.map((x) => Number(x.toFixed(9)))) }
console.time('integrate')
integrate(r0, v0, EL.epoch, T1, 0.5, STEP, save)
integrate(r0, v0, EL.epoch, T0, 0.5, STEP, save)
console.timeEnd('integrate')
const n = Math.floor((T1 - T0) / STEP) + 1, xyz = []
for (let i = 0; i < n; i++) { const r = out.get(i); if (!r) throw new Error('пропуск ' + i); xyz.push(...r) }
fs.writeFileSync('src/astro/data/chiron.json', JSON.stringify({ source: EL.source + '; интегрирование RK4, возмущения 8 планет (VSOP87B)', frame: 'heliocentric ecliptic J2000, au', start: T0, step: STEP, xyz }))
console.log('точек', n, (fs.statSync('src/astro/data/chiron.json').size / 1e3).toFixed(0), 'КБ')
