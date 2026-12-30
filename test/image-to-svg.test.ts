import { expect, it } from 'vitest'
import { rasterizeSvg } from '../src/engine/resvg'
import { runTool } from '../src/engine/run'
import { at, paint, png } from './helpers'

it('traces shapes that draw back to the same picture', async () => {
  const logo = paint(80, 80, (x, y) => (Math.hypot(x - 40, y - 40) < 25 ? [200, 0, 0] : [255, 255, 255]))
  const [out] = await runTool('image-to-svg', [await png(logo, 'logo.png')], { colors: 2 })
  expect(out.name).toBe('logo.svg')
  const back = await rasterizeSvg(out.bytes, 80)
  expect(at(back, 40, 40)[1]).toBeLessThan(60)
  expect(at(back, 4, 4)[1]).toBeGreaterThan(200)
})
