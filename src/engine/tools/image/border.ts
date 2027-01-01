import { resize } from '../../codecs'
import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { blank, paste, roundOff } from '../../raster'
import type { Raster } from '../../types'

/** Darkens the frame around the photo, softly and a little lower, like a shadow on paper. */
function shade(out: Raster, side: number, w: number, h: number) {
  const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
  const soft = side * 0.5
  const along = (length: number, from: number, to: number) => Float32Array.from({ length }, (_, i) => ease((i - from + soft) / (2 * soft)) * ease((to + soft - i) / (2 * soft)))
  const across = along(out.width, side, side + w)
  const down = along(out.height, side * 1.2, side * 1.2 + h)
  for (let y = 0, i = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++, i += 4) {
      const k = 1 - 0.55 * across[x] * down[y]
      for (let c = 0; c < 3; c++) out.data[i + c] *= k
    }
  return out
}

export default imageTool({
  id: 'border',
  name: 'Add border',
  description: 'Put a frame around the image: plain, double, rounded, instant photo, shadow or blurred.',
  options: [
    {
      key: 'style', label: 'Type', type: 'select', default: 'plain',
      choices: [
        { value: 'plain', label: 'Plain' }, { value: 'double', label: 'Double line' }, { value: 'rounded', label: 'Rounded photo' },
        { value: 'instant', label: 'Instant photo' }, { value: 'shadow', label: 'Soft shadow' }, { value: 'blur', label: 'Blurred photo' },
      ],
    },
    { key: 'width', label: 'Size', type: 'number', default: 5, min: 0.5, max: 50, step: 0.5, unit: '%' },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffffff' },
    { key: 'line', label: 'Line colour', type: 'color', default: '#1a1815' },
  ],
  async apply(image, o) {
    const { width: w, height: h } = image
    // A share of the shorter side, so a frame looks the same on a small picture and a 50 megapixel one.
    const side = Math.max(1, Math.round((Math.min(w, h) * o.width) / 100))
    const color = [...parseColor(o.color), 255]
    const W = w + side * 2
    const H = h + side * (o.style === 'instant' ? 5 : 2)
    if (o.style === 'blur') {
      blank(W, H) // enforces the size limit
      const tiny = await resize(image, Math.min(w, 24), Math.min(h, 24), false)
      return paste(await resize(tiny, W, H, false), image, side, side)
    }
    const out = blank(W, H, color)
    if (o.style === 'double') {
      const third = Math.round(side / 3)
      paste(out, blank(W - third * 2, H - third * 2, [...parseColor(o.line), 255]), third, third)
      paste(out, blank(w + third * 2, h + third * 2, color), side - third, side - third)
    }
    if (o.style === 'shadow') shade(out, side, w, h)
    return paste(out, o.style === 'rounded' ? roundOff(image, Math.min(side * 1.5, Math.min(w, h) / 2)) : image, side, side)
  },
})
