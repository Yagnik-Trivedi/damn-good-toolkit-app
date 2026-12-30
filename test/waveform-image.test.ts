import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { tone, wav } from './audioHelpers'
import { at } from './helpers'

it('draws tall bars for sound and short ones for silence', async () => {
  const input = tone(1)
  input.channels[0].fill(0, 8000)
  const r = await decode((await runTool('waveform-image', [await wav(input)], { width: 120, height: 100, color: '#102030' }))[0])
  expect([r.width, r.height, at(r, 1, 5), at(r, 109, 5)[3], at(r, 109, 50)[3]]).toEqual([120, 100, [16, 32, 48, 255], 0, 255])
})
