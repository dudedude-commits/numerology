// Запускает сверку с JPL/Swiss, только если сгенерирован большой эталон (python validate/gen_reference.py 3000 1).
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const [ref, ...scripts] = process.argv.slice(2)
if (!existsSync(ref)) { console.log(`${ref} нет — сверка с JPL/Swiss пропущена (сгенерируйте: python validate/gen_reference.py 3000 1)`); process.exit(0) }
for (const s of scripts) execFileSync('node', [s], { stdio: 'inherit' })
