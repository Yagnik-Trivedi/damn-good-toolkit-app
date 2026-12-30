import { audioExt, audioFormat, SOUND_INPUTS } from '../../audioTool'
import { convertMedia, openMedia, parseSpan, timeOptions } from '../../media'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'trim-audio',
  name: 'Trim audio',
  description: 'Keep only the part between two times.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'each',
  options: [
    ...timeOptions,
    audioFormat,
  ],
  async run([file], o, context) {
    const format = audioExt(file, o.format)
    using input = await openMedia(file)
    const trim = parseSpan(o as never, await input.computeDuration())
    return [{ name: rename(file.name, format, '-trimmed'), bytes: await convertMedia(file, format, context, { trim }) }]
  },
} satisfies Tool
