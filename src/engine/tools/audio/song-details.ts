import type { ConversionCopyOptions, MetadataTags } from 'mediabunny'
import { audioExt } from '../../audioTool'
import { AUDIO_INPUTS, convertMedia } from '../../media'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'song-details',
  name: 'Edit song details',
  description: 'Change the title, artist, album and other details inside a music file.',
  category: 'audio',
  accept: AUDIO_INPUTS,
  mode: 'each',
  options: [
    { key: 'title', label: 'Title', type: 'text', default: '' },
    { key: 'artist', label: 'Artist', type: 'text', default: '' },
    { key: 'album', label: 'Album', type: 'text', default: '' },
    { key: 'genre', label: 'Genre', type: 'text', default: '' },
    { key: 'clear', label: 'Remove all other details', type: 'boolean', default: false },
  ],
  // Songs often start a few hundredths of a second before zero. Allowing for that lets the sound be copied as it is.
  async run([file], o, context) {
    const format = audioExt(file, 'same')
    const changed = Object.fromEntries(['title', 'artist', 'album', 'genre'].filter((k) => o[k]).map((k) => [k, o[k]]))
    // raw holds the old values too, so it has to go or they would come back.
    const tags = ({ raw: _, ...old }: MetadataTags): MetadataTags => ({ ...(o.clear ? {} : old), ...changed })
    return [{ name: rename(file.name, format, '-tagged'), bytes: await convertMedia(file, format, context, { tags, copy: { boundaryTolerance: 0.2, shiftTolerance: 0.2 } as ConversionCopyOptions }) }]
  },
} satisfies Tool
