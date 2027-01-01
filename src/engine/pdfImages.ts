import { decodePDFRawStream, PDFArray, PDFDict, type PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef } from 'pdf-lib'

import { blank } from './raster'
import type { Raster } from './types'

export interface PdfImage {
  ref: PDFRef
  stream: PDFRawStream
  width: number
  height: number
  filter: string
  /** 1 = grey, 3 = colour. 0 = a colour type we do not handle, such as CMYK. */
  channels: number
}

/** Many programs store rows the way PNG does: as the difference from the pixels to the left and above. */
function unfilter(raw: Uint8Array | Uint8ClampedArray, row: number, step: number): Uint8Array {
  const out = new Uint8Array((raw.length / (row + 1)) * row)
  for (let y = 0, o = 0; o < out.length; y++) {
    const kind = raw[y * (row + 1)]
    for (let x = 0; x < row; x++, o++) {
      const a = x >= step ? out[o - step] : 0, b = y ? out[o - row] : 0, c = x >= step && y ? out[o - row - step] : 0
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c)
      out[o] = raw[y * (row + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind]
    }
  }
  return out
}

/** The pixels of a picture that is stored without photo compression. */
export function plainPixels({ stream, width, height, filter, channels }: PdfImage): Raster | null {
  if (!['/FlateDecode', 'none'].includes(filter) || !channels) return null
  let parms = stream.dict.lookup(PDFName.of('DecodeParms'))
  if (parms instanceof PDFArray) parms = parms.lookup(0)
  const predictor = parms instanceof PDFDict ? (parms.lookupMaybe(PDFName.of('Predictor'), PDFNumber)?.asNumber() ?? 1) : 1
  if (predictor === 2) return null
  let raw = decodePDFRawStream(stream).decode()
  if (predictor >= 10) {
    if (raw.length !== (width * channels + 1) * height) return null
    raw = unfilter(raw, width * channels, channels)
  }
  // ponytail: plain 8-bit pictures only; palettes, masks and fax scans are left alone
  if (raw.length !== width * height * channels || !raw.length) return null
  const image = blank(width, height, [0, 0, 0, 255])
  for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) image.data[i * 4 + c] = raw[i * channels + (channels === 3 ? c : 0)]
  return image
}

export function* findImages(doc: PDFDocument): Generator<PdfImage> {
  const objects = doc.context.enumerateIndirectObjects()
  // Transparency is stored as a second image. It belongs to its picture and is not one itself.
  const masks = new Set<PDFRef>()
  for (const [, o] of objects) if (o instanceof PDFRawStream) for (const key of ['SMask', 'Mask']) {
    const mask = o.dict.get(PDFName.of(key))
    if (mask instanceof PDFRef) masks.add(mask)
  }
  for (const [ref, stream] of objects) {
    if (!(stream instanceof PDFRawStream) || masks.has(ref)) continue
    const get = (key: string) => doc.context.lookup(stream.dict.get(PDFName.of(key)))
    if (get('Subtype') !== PDFName.of('Image')) continue
    const num = (key: string) => (get(key) as PDFNumber | undefined)?.asNumber?.() ?? 0
    let space = get('ColorSpace')
    let channels = 0
    if (space instanceof PDFArray && space.get(0) === PDFName.of('ICCBased')) {
      const profile = space.lookup(1)
      if (profile instanceof PDFRawStream) channels = profile.dict.lookupMaybe(PDFName.of('N'), PDFNumber)?.asNumber() ?? 0
    } else if (space === PDFName.of('DeviceRGB')) channels = 3
    else if (space === PDFName.of('DeviceGray')) channels = 1
    let filter = get('Filter')
    if (filter instanceof PDFArray && filter.size() < 2) filter = filter.size() ? filter.lookup(0) : undefined
    yield { ref, stream, width: num('Width'), height: num('Height'), filter: String(filter ?? 'none'), channels: [1, 3].includes(channels) ? channels : 0 }
  }
}
