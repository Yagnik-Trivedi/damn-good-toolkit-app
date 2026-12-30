import { parseColor } from './options'
import { crop, paste } from './raster'
import { type OptionDef, type OptionValues, type Raster, UserError } from './types'

export const eraseOptions: OptionDef[] = [
  { key: 'x', label: 'Left', type: 'number', default: 70, min: 0, max: 100, unit: '%' },
  { key: 'y', label: 'Top', type: 'number', default: 85, min: 0, max: 100, unit: '%' },
  { key: 'width', label: 'Width', type: 'number', default: 28, min: 0.5, max: 100, step: 0.5, unit: '%' },
  { key: 'height', label: 'Height', type: 'number', default: 12, min: 0.5, max: 100, step: 0.5, unit: '%' },
  { key: 'only', label: 'Erase', type: 'select', default: 'all', choices: [{ value: 'all', label: 'Everything in the area' }, { value: 'color', label: 'Only one colour (best for text)' }] },
  { key: 'color', label: 'Colour of the mark', type: 'color', default: '#ffffff' },
  { key: 'tolerance', label: 'Colour range', type: 'number', default: 20, min: 1, max: 100, unit: '%' },
]

/** Fills unknown pixels smoothly by shrinking the known ones down, then spreading them back up. */
function fill(rgb: Float32Array, known: Float32Array, w: number, h: number): void {
  if (known.every((k) => k > 0) || (w === 1 && h === 1)) return
  const [sw, sh] = [Math.ceil(w / 2), Math.ceil(h / 2)]
  const small = new Float32Array(sw * sh * 3)
  const weight = new Float32Array(sw * sh)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [i, s] = [y * w + x, (y >> 1) * sw + (x >> 1)]
      if (!known[i]) continue
      weight[s]++
      for (let c = 0; c < 3; c++) small[s * 3 + c] += rgb[i * 3 + c]
    }
  for (let s = 0; s < weight.length; s++) if (weight[s]) for (let c = 0; c < 3; c++) small[s * 3 + c] /= weight[s]
  fill(small, weight, sw, sh)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (!known[y * w + x]) for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] = small[((y >> 1) * sw + (x >> 1)) * 3 + c]
  // Smooth at every size. The small sizes settle the overall blend, so the large ones need little work.
  for (let pass = 0; pass < 12; pass++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (known[i]) continue
        const [a, b, u, d] = [x ? i - 1 : i, x < w - 1 ? i + 1 : i, y ? i - w : i, y < h - 1 ? i + w : i]
        for (let c = 0; c < 3; c++) rgb[i * 3 + c] = (rgb[a * 3 + c] + rgb[b * 3 + c] + rgb[u * 3 + c] + rgb[d * 3 + c]) / 4
      }
}

/**
 * Replaces an area, or just one colour inside it, using the picture around it.
 * ponytail: a smooth blend, good for text and plain backgrounds but soft on detailed ones; an AI model would redraw texture
 */
export function erase(image: Raster, o: OptionValues): Raster {
  const { width: W, height: H } = image
  const x0 = Math.floor((W * o.x) / 100)
  const y0 = Math.floor((H * o.y) / 100)
  const x1 = Math.min(W, Math.ceil((W * (o.x + o.width)) / 100))
  const y1 = Math.min(H, Math.ceil((H * (o.y + o.height)) / 100))
  if (x1 <= x0 || y1 <= y0) return image

  // Work on the area plus a margin that supplies the colours.
  const pad = 6
  const [left, top] = [Math.max(0, x0 - pad), Math.max(0, y0 - pad)]
  const area = crop(image, left, top, Math.min(W, x1 + pad) - left, Math.min(H, y1 + pad) - top)
  const { width: w, height: h, data } = area
  const target = parseColor(o.color)
  const limit = (o.tolerance / 100) * 441.7 // distance from black to white
  let gone = new Uint8Array(w * h)
  for (let y = y0 - top; y < y1 - top; y++)
    for (let x = x0 - left; x < x1 - left; x++) {
      const i = y * w + x
      gone[i] = o.only === 'all' || Math.hypot(...target.map((v, c) => data[i * 4 + c] - v)) <= limit ? 1 : 0
    }
  if (o.only === 'color') {
    // Letters have soft edges in between colours, so widen the match by two pixels, staying inside the area.
    for (let pass = 0; pass < 2; pass++) {
      const wider = gone.slice()
      for (let y = y0 - top; y < y1 - top; y++)
        for (let x = x0 - left; x < x1 - left; x++) {
          const i = y * w + x
          if ((x && gone[i - 1]) || (x < w - 1 && gone[i + 1]) || (y && gone[i - w]) || (y < h - 1 && gone[i + w])) wider[i] = 1
        }
      gone = wider
    }
  }
  if (!gone.includes(1)) return image
  if (!gone.includes(0)) throw new UserError('Leave some of the picture outside the area, so there is something to fill it from.')

  const rgb = new Float32Array(w * h * 3)
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * 4 + c]
  fill(rgb, Float32Array.from(gone, (g) => 1 - g), w, h)
  const holes = [...gone.keys()].filter((i) => gone[i])
  for (const i of holes) {
    for (let c = 0; c < 3; c++) data[i * 4 + c] = rgb[i * 3 + c]
    data[i * 4 + 3] = 255
  }
  return paste({ ...image, data: image.data.slice() }, area, left, top)
}
