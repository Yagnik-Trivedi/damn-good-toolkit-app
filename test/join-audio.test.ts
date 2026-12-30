import { expect, it } from 'vitest'
import { loadPcm } from '../src/engine/audioTool'
import { runTool } from '../src/engine/run'
import { level, tone, wav } from './audioHelpers'

it('joins different rates and channel counts in order', async () => {
  const files = [await wav(tone(1, 440, 0.5)), await wav(tone(1, 440, 0.2, 2, 8000))]
  const r = await loadPcm((await runTool('join-audio', files, { gap: 0.5, format: 'wav' }))[0])
  expect([r.sampleRate, r.channels.length, r.channels[0].length]).toEqual([16_000, 2, 40_000])
  expect([level(r, 0, 1), level(r, 1.1, 1.4), level(r, 1.6, 2.4)].map((v) => +v.toFixed(1))).toEqual([0.5, 0, 0.2])
})
