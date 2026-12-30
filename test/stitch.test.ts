import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { near, paint, png } from './helpers'

it('joins in order at a shared width', async () => {
  const files = [await png(paint(20, 10, () => [255, 0, 0])), await png(paint(10, 10, () => [0, 0, 255]))]
  const down = await decode((await runTool('stitch', files, { gap: 2 }))[0])
  expect([down.width, down.height]).toEqual([10, 17])
  expect([near(down, 5, 0), near(down, 5, 5), near(down, 5, 7)]).toEqual([[255, 0, 0, 255], [255, 255, 255, 255], [0, 0, 255, 255]])
  const across = await decode((await runTool('stitch', files, { direction: 'horizontal' }))[0])
  expect([across.width, across.height]).toEqual([30, 10])
})
