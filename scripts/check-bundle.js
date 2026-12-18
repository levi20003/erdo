// Bundle budget: fails the build when what a phone downloads on first open grows past the limits.
// Run after `npm run build` (npm run size). Sizes are gzip, as served.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const BUDGET_KB = {
  entry: 120, // index-*.js: React + the Focus screen
  css: 25,
  screen: 15, // each lazily loaded screen chunk
  total: 190, // every JS and CSS file together
}

const dir = 'dist/assets'
const files = readdirSync(dir).filter((f) => /\.(js|css)$/.test(f))
const kb = (f) => gzipSync(readFileSync(join(dir, f))).length / 1024
const rows = files.map((f) => ({ file: f, kb: kb(f) })).sort((a, b) => b.kb - a.kb)
const failures = []
for (const { file, kb: size } of rows) {
  const kind = file.endsWith('.css') ? 'css' : /^index-/.test(file) ? 'entry' : 'screen'
  const limit = BUDGET_KB[kind]
  const ok = size <= limit
  if (!ok) failures.push(`${file}: ${size.toFixed(1)} kB > ${limit} kB (${kind})`)
  console.log(`${ok ? '✓' : '✗'} ${file.padEnd(36)} ${size.toFixed(1).padStart(6)} kB  / ${limit} kB`)
}
const total = rows.reduce((s, r) => s + r.kb, 0)
console.log(`${total <= BUDGET_KB.total ? '✓' : '✗'} ${'total'.padEnd(36)} ${total.toFixed(1).padStart(6)} kB  / ${BUDGET_KB.total} kB`)
if (total > BUDGET_KB.total) failures.push(`total: ${total.toFixed(1)} kB > ${BUDGET_KB.total} kB`)
if (failures.length) {
  console.error(`\nBundle budget exceeded:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}
