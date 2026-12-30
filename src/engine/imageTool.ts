import { decode, encode, IMAGE_INPUTS, sameFormat } from './codecs'
import { rename } from './names'
import type { OptionDef, OptionValues, Raster, Tool } from './types'

const OUTPUT: OptionDef[] = [
  {
    key: 'format', label: 'Save as', type: 'select', default: 'same',
    choices: [{ value: 'same', label: 'Same as original' }, ...['jpg', 'png', 'webp', 'avif'].map((f) => ({ value: f, label: f.toUpperCase() }))],
  },
  { key: 'quality', label: 'Quality', type: 'number', default: 90, min: 1, max: 100 },
]

interface Spec {
  id: string
  name: string
  description: string
  options?: OptionDef[]
  /** Used when the result needs transparency that JPG and BMP cannot store. */
  needsAlpha?: boolean
  apply(image: Raster, options: OptionValues): Raster | Promise<Raster>
}

/** Wraps a pixel operation with decoding, saving and the standard output options. */
export const imageTool = ({ id, name, description, options = [], needsAlpha, apply }: Spec): Tool => ({
  id, name, description, category: 'image', accept: IMAGE_INPUTS, mode: 'each',
  options: [...options, ...OUTPUT],
  async run([file], o) {
    let format = o.format === 'same' ? sameFormat(file.bytes) : o.format
    if (needsAlpha && ['jpg', 'bmp'].includes(format)) format = 'png'
    const result = await apply(await decode(file), o)
    return [{ name: rename(file.name, format, `-${id}`), bytes: await encode(result, format, o.quality) }]
  },
})
