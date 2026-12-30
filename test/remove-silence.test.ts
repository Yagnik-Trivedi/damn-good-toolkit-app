import { expect, it } from 'vitest'
import { listen, tone } from './audioHelpers'

it('cuts long pauses but keeps short ones', async () => {
  const input = tone(4)
  input.channels[0].fill(0, 1 * 16_000, 3 * 16_000)
  input.channels[0].fill(0, 3.3 * 16_000, 3.6 * 16_000)
  const r = await listen('remove-silence', input)
  expect(r.channels[0].length / 16_000).toBeCloseTo(2.16, 1)
  await expect(listen('remove-silence', tone(1, 440, 0))).rejects.toThrow('silent')
})
