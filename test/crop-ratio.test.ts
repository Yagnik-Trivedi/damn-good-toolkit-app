import { expect, it } from 'vitest'
import { edit, quarters } from './helpers'

it('crops around the centre', async () => {
  const wide = await edit('crop-ratio', quarters(80, 40))
  expect([wide.width, wide.height]).toEqual([40, 40])
  const story = await edit('crop-ratio', quarters(90, 160), { ratio: '16:9' })
  expect([story.width, story.height]).toEqual([90, 51])
})
