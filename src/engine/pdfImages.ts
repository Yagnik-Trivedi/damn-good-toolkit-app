import { PDFArray, type PDFDocument, PDFName, PDFNumber, PDFRawStream, type PDFRef } from 'pdf-lib'

export interface PdfImage {
  ref: PDFRef
  stream: PDFRawStream
  width: number
  height: number
  filter: string
  /** 1 = grey, 3 = colour. 0 = a colour type we do not handle, such as CMYK. */
  channels: number
}

export function* findImages(doc: PDFDocument): Generator<PdfImage> {
  for (const [ref, stream] of doc.context.enumerateIndirectObjects()) {
    if (!(stream instanceof PDFRawStream)) continue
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
    if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : undefined
    yield { ref, stream, width: num('Width'), height: num('Height'), filter: String(filter ?? ''), channels: [1, 3].includes(channels) ? channels : 0 }
  }
}
