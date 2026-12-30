import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { textOf } from './pdfHelpers'

it('wraps long lines and flows onto more pages', async () => {
  const words = Array.from({ length: 1500 }, (_, i) => `word${i}`)
  const [out] = await runTool('text-to-pdf', [{ name: 'a.txt', bytes: new TextEncoder().encode(words.join(' ') + '\n' + 'x'.repeat(500)) }])
  const pages = await textOf(out)
  expect(pages.length).toBeGreaterThan(1)
  expect(pages.join(' ')).toContain(words.join(' '))
})
