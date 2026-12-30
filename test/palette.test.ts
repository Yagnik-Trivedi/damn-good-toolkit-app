import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { png, quarters, str } from './helpers'

it('lists the main colours as css', async () => {
  const [out] = await runTool('palette', [await png(quarters(40, 40))], { count: 4 })
  const css = str(out.bytes)
  expect(css.match(/#[0-9a-f]{6}/g)).toHaveLength(4)
  expect(css).toContain('#ff0000')
})
