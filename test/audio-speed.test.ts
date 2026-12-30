import { expect, it } from 'vitest'
import { listen, pitch, tone } from './audioHelpers'

it('changes length, and pitch only when asked', async () => {
  for (const speed of [0.5, 1.5, 2]) {
    const natural = await listen('audio-speed', tone(2), { speed })
    expect(natural.channels[0].length / 16_000).toBeCloseTo(2 / speed, 1)
    expect(Math.abs(pitch(natural) - 440)).toBeLessThan(15)
  }
  expect(Math.abs(pitch(await listen('audio-speed', tone(2), { speed: 2, keepPitch: false })) - 880)).toBeLessThan(15)
})
