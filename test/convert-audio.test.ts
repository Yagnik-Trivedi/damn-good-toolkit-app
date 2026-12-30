import { expect, it } from 'vitest'
import { loadPcm } from '../src/engine/audioTool'
import { runTool } from '../src/engine/run'
import { level, tone, wav } from './audioHelpers'

it('keeps wav sound intact', async () => {
  const [out] = await runTool('convert-audio', [await wav(tone(0.5))], { format: 'wav' })
  const back = await loadPcm(out)
  expect(back.channels[0].length).toBe(8000)
  expect(level(back, 0, 0.5)).toBeCloseTo(0.5, 2)
})

it('explains files that are not sound', async () => {
  await expect(runTool('convert-audio', [{ name: 'a.mp3', bytes: new Uint8Array(50) }])).rejects.toThrow('a.mp3 could not be read')
})
