import type { NextConfig } from 'next'
import path from 'node:path'

const root = path.resolve(process.cwd(), '..')
const config: NextConfig = {
  // Движок грузится Node.js напрямую из engine/dist: данные эфемерид (~1.7 МБ) не попадают в браузер
  serverExternalPackages: ['@numerology/engine', 'pdfkit'],
  turbopack: { root },
  outputFileTracingRoot: root,
  poweredByHeader: false,
}
export default config
