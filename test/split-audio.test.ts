import { expect, it } from 'vitest'
import { loadPcm } from '../src/engine/audioTool'
import { runTool } from '../src/engine/run'
import { tone, wav } from './audioHelpers'

const seconds = async (o: object) => {
  const input = tone(15)
  input.channels[0].fill(0, 5 * 16_000, 8 * 16_000)
  const out = await runTool('split-audio', [await wav(input)], o)
  return Promise.all(out.map(async (f) => Math.round((await loadPcm(f)).channels[0].length / 16_000)))
}

it('splits by length and at pauses', async () => {
  expect(await seconds({ minutes: 0.1 })).toEqual([6, 6, 3])
  expect(await seconds({ by: 'silence' })).toEqual([5, 7])
  expect(await seconds({ cuts: '0:12, 2' })).toEqual([2, 10, 3])
  await expect(seconds({ cuts: '20' })).rejects.toThrow('not inside')
})
