import { expect, it } from 'vitest'
import { level, listen, tone } from './audioHelpers'

it('brings loud and quiet recordings to the same level', async () => {
  const quiet = level(await listen('normalize-audio', tone(0.3, 440, 0.02)), 0, 0.3)
  const loud = level(await listen('normalize-audio', tone(0.3, 440, 0.8)), 0, 0.3)
  expect(Math.abs(quiet - loud)).toBeLessThan(0.02)
  expect(level(await listen('normalize-audio', tone(0.1, 440, 0)), 0, 0.1)).toBe(0)
})
