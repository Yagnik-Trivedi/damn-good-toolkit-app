// Writes dist/licences.txt: the licence of every package that is part of the app.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const missing = [], parts = [`This app is built with the work of others. Thank you.

Fonts, under the SIL Open Font License 1.1 (https://openfontlicense.org): Mona Sans, Shrikhand, Baloo, Hind, Hind Vadodara.
AI models, under the Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0): ormbg by schirrmacher.
AI model realesr-general-x4v3, from Real-ESRGAN by Xintao Wang:

${readFileSync('scripts/licences/real-esrgan.txt', 'utf8').trim()}`]
for (const [path, info] of Object.entries(packages).sort(([a], [b]) => a.localeCompare(b))) {
  if (!path || info.dev || !existsSync(path)) continue
  const { name, version, license, author, repository } = JSON.parse(readFileSync(`${path}/package.json`, 'utf8'))
  const files = readdirSync(path, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f) && !/\.(js|ts|json)$/.test(f))
  if (!files.length) missing.push(`${name} (${typeof license === 'string' ? license : 'no licence named'})`)
  const by = typeof author === 'string' ? author : author?.name, from = typeof repository === 'string' ? repository : repository?.url
  parts.push([`${name} ${version}`, `Licence: ${typeof license === 'string' ? license : 'see below'}`, by && `By: ${by}`, from && `Source: ${from}`, '', ...files.map((f) => readFileSync(`${path}/${f}`, 'utf8').trim())].filter((x) => x !== undefined).join('\n'))
}
writeFileSync('dist/licences.txt', parts.join(`\n\n${'-'.repeat(80)}\n\n`))
console.log(`${parts.length - 1} packages listed. Without a licence file of their own: ${missing.join(', ') || 'none'}`)
