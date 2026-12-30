import { expect, it } from 'vitest'
import { level, listen, tone } from './audioHelpers'

it('puts the end first', async () => {
  const input = tone(1)
  input.channels[0].fill(0, 0, 8000)
  const r = await listen('reverse-audio', input)
  expect([level(r, 0, 0.4) > 0.4, level(r, 0.6, 1)]).toEqual([true, 0])
})
