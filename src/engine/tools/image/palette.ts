import { quantize } from 'gifenc'
import { decode, IMAGE_INPUTS, resize } from '../../codecs'
import { rename } from '../../names'
import { flatten } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'palette',
  name: 'Colour palette',
  description: 'Get the main colours of an image as HEX codes and CSS.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [{ key: 'count', label: 'Colours', type: 'number', default: 6, min: 2, max: 32 }],
  async run([file], o) {
    const image = flatten(await decode(file))
    const k = Math.min(1, 200 / Math.max(image.width, image.height))
    const { data } = await resize(image, image.width * k, image.height * k)
    const hex = quantize(data, o.count).map((c) => '#' + c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join(''))
    const css = `:root {\n${hex.map((h, i) => `  --color-${i + 1}: ${h};`).join('\n')}\n}\n`
    return [{ name: rename(file.name, 'css', '-palette'), bytes: new TextEncoder().encode(css) }]
  },
} satisfies Tool
