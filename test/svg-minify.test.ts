import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { str, text } from './helpers'

it('shrinks but keeps the viewBox', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><!-- Made in an editor --><metadata>x</metadata><path d="M 0.000001 0 L 10.00000 10"/></svg>'
  const out = str((await runTool('svg-minify', [text('a.svg', svg)]))[0].bytes)
  expect(out.length).toBeLessThan(svg.length / 1.5)
  expect(out).toContain('viewBox="0 0 10 10"')
  expect(out).not.toContain('editor')
})

it('explains broken files', async () => {
  await expect(runTool('svg-minify', [text('a.svg', '<svg><g></svg>')])).rejects.toThrow('not valid SVG')
})
