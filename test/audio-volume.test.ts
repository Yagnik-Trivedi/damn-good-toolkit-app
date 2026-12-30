import { expect, it } from 'vitest'
import { level, listen, tone } from './audioHelpers'

it('scales sound and never goes past full volume', async () => {
  expect(level(await listen('audio-volume', tone(0.2), { volume: 50 }), 0, 0.2)).toBeCloseTo(0.25, 2)
  const loud = level(await listen('audio-volume', tone(0.2), { volume: 500 }), 0, 0.2)
  expect(loud).toBeGreaterThan(0.95)
  expect(loud).toBeLessThanOrEqual(1)
})
