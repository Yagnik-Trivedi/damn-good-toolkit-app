import { expect, it } from 'vitest'
import { loadPcm } from '../src/engine/audioTool'
import { runTool } from '../src/engine/run'
import { tone, wav } from './audioHelpers'

it('keeps the chosen part and explains bad times', async () => {
  const file = await wav(tone(2))
  const [out] = await runTool('trim-audio', [file], { start: '0:00.5', end: '1.25' })
  expect((await loadPcm(out)).channels[0].length / 16_000).toBeCloseTo(0.75, 1)
  await expect(runTool('trim-audio', [file], { start: '5' })).rejects.toThrow('after the end of the file')
  await expect(runTool('trim-audio', [file], { start: '1', end: '0.5' })).rejects.toThrow('must be after the start')
  await expect(runTool('trim-audio', [file], { start: 'soon' })).rejects.toThrow('not a time')
})
