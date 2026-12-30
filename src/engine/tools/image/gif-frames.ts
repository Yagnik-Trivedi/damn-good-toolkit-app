import { encode } from '../../codecs'
import { decodeGif } from '../../gif'
import { rename } from '../../names'
import { choices } from '../../options'
import type { FileData, Tool } from '../../types'

export default {
  id: 'gif-frames',
  name: 'GIF to images',
  description: 'Save every frame of an animated GIF as an image.',
  category: 'image',
  accept: ['gif'],
  mode: 'each',
  options: [{ key: 'format', label: 'Save as', type: 'select', default: 'png', choices: choices('png', 'jpg', 'webp') }],
  async run([file], o) {
    const out: FileData[] = []
    for (const { image } of decodeGif(file.bytes))
      out.push({ name: rename(file.name, o.format, `-${String(out.length + 1).padStart(3, '0')}`), bytes: await encode(image, o.format, 90) })
    return out
  },
} satisfies Tool
