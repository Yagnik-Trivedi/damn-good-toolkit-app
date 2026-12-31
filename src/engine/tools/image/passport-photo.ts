import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { rename } from '../../names'
import { blank, crop, flatten, paste } from '../../raster'
import type { Bytes, Raster, Tool } from '../../types'

const DPI = 300
const px = (mm: number) => Math.round((mm / 25.4) * DPI)

/** A JPG that knows its real size, so a printer does not stretch it. */
async function printable(image: Raster): Promise<Bytes> {
  const bytes = await encode(image, 'jpg', 95)
  if (bytes[6] === 0x4a && bytes[7] === 0x46) bytes.set([1, DPI >> 8, DPI & 255, DPI >> 8, DPI & 255], 13) // JFIF: dots per inch
  return bytes
}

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
    if (!o.sheet) return [{ name: rename(file.name, 'jpg', '-id'), bytes: await printable(photo) }]

    const sheet = blank(6 * DPI, 4 * DPI, [255, 255, 255, 255])
    const gap = 24
    const cols = Math.floor((sheet.width - gap) / (w + gap))
    const rows = Math.floor((sheet.height - gap) / (h + gap))
    const left = (sheet.width - cols * (w + gap) + gap) >> 1
    const top = (sheet.height - rows * (h + gap) + gap) >> 1
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) paste(sheet, photo, left + c * (w + gap), top + r * (h + gap))
    return [{ name: rename(file.name, 'jpg', '-id-sheet'), bytes: await printable(sheet) }]
  },
} satisfies Tool
