import { expect, it } from 'vitest'
import { openMedia } from '../src/engine/media'
import { runTool } from '../src/engine/run'
import type { FileData } from '../src/engine/types'
import { tone, wav } from './audioHelpers'

const tags = async (f: FileData) => (await openMedia(f)).getMetadataTags()

it('changes some details, keeps others, and can clear them', async () => {
  const [first] = await runTool('song-details', [await wav(tone(0.1))], { title: 'Old', artist: 'Asha' })
  const [second] = await runTool('song-details', [first], { title: 'New' })
  expect(await tags(second)).toMatchObject({ title: 'New', artist: 'Asha' })
  const [third] = await runTool('song-details', [second], { clear: true })
  expect((await tags(third)).artist).toBeUndefined()
})
