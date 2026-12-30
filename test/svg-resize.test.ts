import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { str, text } from './helpers'

const run = async (tag: string) => str((await runTool('svg-resize', [text('a.svg', tag)], { width: 100 }))[0].bytes)

it('keeps proportions and adds a missing viewBox', async () => {
  expect(await run('<svg viewBox="0 0 20 10"/>')).toBe('<svg viewBox="0 0 20 10" width="100" height="50"/>')
  expect(await run('<svg width="40px" height="10px"></svg>')).toBe('<svg viewBox="0 0 40 10" width="100" height="25"></svg>')
  await expect(run('<svg></svg>')).rejects.toThrow('how big')
})
