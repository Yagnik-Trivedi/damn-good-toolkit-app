import { expect, it } from 'vitest'
import { decodeGif } from '../src/engine/gif'
import { runTool } from '../src/engine/run'
import { at, paint, png } from './helpers'

it('makes one frame per image at the first image size', async () => {
  const files = [await png(paint(20, 10, () => [255, 0, 0])), await png(paint(10, 10, () => [0, 0, 255]))]
  const [out] = await runTool('gif-maker', files, { delay: 120 })
  const frames = [...decodeGif(out.bytes)]
  expect(frames.map((f) => [f.image.width, f.image.height, f.delay])).toEqual([[20, 10, 120], [20, 10, 120]])
  expect(at(frames[1].image, 10, 5).slice(0, 3)).toEqual([0, 0, 255])
})
