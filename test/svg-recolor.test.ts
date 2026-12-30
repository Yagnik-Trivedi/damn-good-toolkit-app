import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { str, text } from './helpers'

it('recolours attributes, styles and default black, but not "none"', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#abc" stroke="none"/><path style="fill:red;stroke:none"/><path/></svg>'
  const out = str((await runTool('svg-recolor', [text('a.svg', svg)], { color: '#00ff00' }))[0].bytes)
  expect(out).toBe('<svg xmlns="http://www.w3.org/2000/svg" fill="#00ff00"><path fill="#00ff00" stroke="none"/><path style="fill:#00ff00;stroke:none"/><path/></svg>')
  expect(str((await runTool('svg-recolor', [text('a.svg', svg)], { current: true }))[0].bytes)).toContain('fill="currentColor"')
})
