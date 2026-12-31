import { decode, encode, IMAGE_INPUTS, movie, resize, sameFormat } from '../../codecs'
import { encodeGif } from '../../gif'
import { rename } from '../../names'
import type { Bytes, Tool } from '../../types'

export default {
  id: 'compress',
  name: 'Compress image',
  description: 'Make images smaller by quality, or to fit under a file size.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [
    { key: 'quality', label: 'Quality', type: 'number', default: 70, min: 1, max: 100 },
    { key: 'target', label: 'Target size (0 = off)', type: 'number', default: 0, min: 0, max: 100_000, unit: 'KB' },
    {
      key: 'format', label: 'Save as', type: 'select', default: 'same',
      choices: [{ value: 'same', label: 'Same as original' }, { value: 'jpg', label: 'JPG' }, { value: 'webp', label: 'WebP (smaller)' }, { value: 'avif', label: 'AVIF (smallest, slow)' }],
    },
  ],
  async run([file], o, { progress }) {
    const same = sameFormat(file.bytes)
    const limit = o.target * 1000
    const frames = o.format === 'same' ? movie(file.bytes) : null
    if (frames) {
      const colours = Math.max(16, Math.round(o.quality * 2.56))
      let bytes = encodeGif(frames, true, colours)
      for (let round = 1; limit && bytes.length > limit && Math.max(frames[0].image.width, frames[0].image.height) > 32; round++) {
        for (const f of frames) f.image = await resize(f.image, f.image.width * 0.8, f.image.height * 0.8)
        bytes = encodeGif(frames, true, colours)
        progress(1 - 0.8 ** round)
      }
      return bytes.length < file.bytes.length ? [{ name: rename(file.name, 'gif', '-compressed'), bytes }] : [file]
    }
    let format = o.format === 'same' ? same : o.format
    // Formats without a quality setting barely shrink, so use WebP, which keeps transparency.
    if (!['jpg', 'webp', 'avif'].includes(format)) format = 'webp'
    let image = await decode(file)
    let best: Bytes = await encode(image, format, o.quality)

    while (limit && best.length > limit) {
      let [low, high] = [1, o.quality]
      let fits: Bytes | undefined
      while (low <= high) {
        const q = (low + high) >> 1
        const attempt = await encode(image, format, q)
        if (attempt.length <= limit) {
          fits = attempt
          low = q + 1
        } else {
          best = attempt
          high = q - 1
        }
        // Below this, shrinking the picture looks better than lowering quality further.
        if (!fits && high < 25) break
      }
      if (fits) best = fits
      else if (Math.max(image.width, image.height) <= 32) break
      else image = await resize(image, image.width * 0.75, image.height * 0.75)
    }
    if (format === same && best.length >= file.bytes.length) return [file]
    return [{ name: rename(file.name, format, '-compressed'), bytes: best }]
  },
} satisfies Tool
