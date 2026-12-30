import { decode, encode, IMAGE_INPUTS, IMAGE_OUTPUTS } from '../../codecs'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'convert',
  name: 'Convert image',
  description: 'Change any image to JPG, PNG, WebP, AVIF, GIF, BMP, TIFF or ICO.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [
    { key: 'format', label: 'Convert to', type: 'select', default: 'webp', choices: IMAGE_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
    { key: 'quality', label: 'Quality (JPG, WebP, AVIF)', type: 'number', default: 85, min: 1, max: 100 },
  ],
  async run([file], o) {
    return [{ name: rename(file.name, o.format), bytes: await encode(await decode(file), o.format, o.quality) }]
  },
} satisfies Tool
