import { expect, it } from 'vitest'
import { level, listen, tone } from './audioHelpers'

it('mixes, doubles and copies one side', async () => {
  const input = tone(0.2, 440, 0.5, 2)
  input.channels[1] = new Float32Array(input.channels[0].length)
  const mono = await listen('audio-channels', input)
  expect([mono.channels.length, level(mono, 0, 0.2).toFixed(2)]).toEqual([1, '0.25'])
  const left = await listen('audio-channels', input, { to: 'left' })
  expect(level(left, 0, 0.2, 1)).toBeCloseTo(0.5, 2)
  expect((await listen('audio-channels', tone(0.1), { to: 'stereo' })).channels).toHaveLength(2)
})
