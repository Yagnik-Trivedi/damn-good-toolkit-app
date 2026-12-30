import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { rename } from '../../names'
import { blank, crop, flatten, paste } from '../../raster'
import type { Tool } from '../../types'

const DPI = 300
const px = (mm: number) => Math.round((mm / 25.4) * DPI)

export default {
  id: 'passport-photo',
  name: 'Passport photo',
  description: 'Crop to an ID photo size, or fill a 4 x 6 inch sheet ready to print.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [
    {
      key: 'size', label: 'Photo size', type: 'select', default: '35x45',
      choices: [{ value: '35x45', label: '35 x 45 mm (India, UK, EU)' }, { value: '51x51', label: '51 x 51 mm (US, India passport)' }, { value: '50x70', label: '50 x 70 mm (Canada)' }],
    },
    { key: 'sheet', label: 'Fill a 4 x 6 inch sheet', type: 'boolean', default: true },
  ],
  async run([file], o) {
    const [w, h] = o.size.split('x').map((n: string) => px(Number(n)))
    const image = flatten(await decode(file))
    const k = Math.max(w / image.width, h / image.height)
    const fit = await resize(image, Math.max(w, image.width * k), Math.max(h, image.height * k))
    const photo = crop(fit, (fit.width - w) >> 1, (fit.height - h) >> 1, w, h)
    if (!o.sheet) return [{ name: rename(file.name, 'jpg', '-id'), bytes: await encode(photo, 'jpg', 95) }]

    const sheet = blank(6 * DPI, 4 * DPI, [255, 255, 255, 255])
    const gap = 24
    const cols = Math.floor((sheet.width - gap) / (w + gap))
    const rows = Math.floor((sheet.height - gap) / (h + gap))
    const left = (sheet.width - cols * (w + gap) + gap) >> 1
    const top = (sheet.height - rows * (h + gap) + gap) >> 1
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) paste(sheet, photo, left + c * (w + gap), top + r * (h + gap))
    return [{ name: rename(file.name, 'jpg', '-id-sheet'), bytes: await encode(sheet, 'jpg', 95) }]
  },
} satisfies Tool
