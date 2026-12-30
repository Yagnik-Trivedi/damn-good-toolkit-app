import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, text } from './helpers'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><rect width="10" height="10" fill="red" fill-opacity=".5"/></svg>'

it('draws at the chosen width with correct transparency', async () => {
  const r = await decode((await runTool('svg-to-image', [text('a.svg', svg)], { width: 200 }))[0])
  expect([r.width, r.height, at(r, 150, 50)[3]]).toEqual([200, 100, 0])
  const [red, green, , alpha] = at(r, 50, 50)
  expect(red).toBeGreaterThan(250)
  expect(green).toBe(0)
  expect(Math.abs(alpha - 128)).toBeLessThan(3)
})

it('works through the normal converter too', async () => {
  expect((await runTool('convert', [text('a.svg', svg)], { format: 'jpg' }))[0].name).toBe('a.jpg')
})

it('rejects files that are not svg', async () => {
  await expect(runTool('svg-to-image', [text('a.svg', 'hello')])).rejects.toThrow('not an SVG')
})
