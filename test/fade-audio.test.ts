import { expect, it } from 'vitest'
import { level, listen, tone } from './audioHelpers'

it('is quiet at both ends and full in the middle', async () => {
  const r = await listen('fade-audio', tone(1), { fadeIn: 0.4, fadeOut: 0.4 })
  expect(level(r, 0, 0.02)).toBeLessThan(0.03)
  expect(level(r, 0.98, 1)).toBeLessThan(0.03)
  expect(level(r, 0.45, 0.55)).toBeCloseTo(0.5, 1)
})
