import { expect, it } from 'vitest'
import { toolInfo } from '../src/engine/registry'
import { did, facts, timeLeft } from '../src/ui/changed'
import { catalog } from '../src/ui/catalog'

it('explains every tool', () => {
  expect(catalog(toolInfo).filter((t) => !t.link && !did(t.id, {})).map((t) => t.id)).toEqual([])
})
it('compares a file with its result', () => {
  expect(facts({ bytes: 14_800_000, width: 4000, height: 3000, ext: 'jpeg' }, { bytes: 1_600_000, width: 2000, height: 1500, ext: 'jpg' })).toEqual(['The file is 9.3 times smaller, so it is quicker to send.', 'It is 50% as wide and as tall. Before 4000 × 3000 dots, now 2000 × 1500.'])
  expect(facts({ bytes: 100, pages: 8, seconds: 67, ext: 'png' }, { bytes: 100, pages: 1, seconds: 30, ext: 'mp3' })).toEqual(['It is shorter. Before 1 min 7 s, now 30 seconds.', 'It had 8 pages. Now it has 1.', 'It was a PNG file. Now it is an MP3 file.'])
})
it('guesses the time left', () => {
  expect([[500, 0.5], [3000, 0], [9000, 0], [10_000, 0.5], [30_000, 0.1], [60_000, 0.4], [9000, 0.9]].map(([ms, p]) => timeLeft(ms, p))).toEqual(['', 'Getting ready', '9 seconds so far', 'About 10 seconds left', 'About 5 minutes left', 'About a minute left', 'Almost done'])
})
