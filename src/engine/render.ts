import { getDocument, type PDFPageProxy, PDFWorker } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { blank, plain } from './raster'
import { type FileData, type Raster, UserError } from './types'

/**
 * pdf.js needs its own worker, started by hand. Left alone it looks for window, does not find it here,
 * and loads into our worker instead, where it takes over our messages. Node has no Worker and needs none.
 */
const startPdfWorker = () => (typeof Worker === 'undefined' ? undefined : new Worker(workerUrl, { type: 'module' }))

const urls = {
  ...import.meta.glob<string>('/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}', { query: '?url', import: 'default', eager: true }),
  ...import.meta.glob<string>('/node_modules/pdfjs-dist/cmaps/*.bcmap', { query: '?url', import: 'default', eager: true }),
  ...import.meta.glob<string>('/node_modules/pdfjs-dist/wasm/*.wasm', { query: '?url', import: 'default', eager: true }),
}
const byName = new Map(Object.entries(urls).map(([path, url]) => [path.replace(/^.*\//, ''), url]))

export const assets = {
  async load(url: string): Promise<Uint8Array> {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  },
}

class Assets {
  async fetch({ filename }: { filename: string }) {
    const url = byName.get(filename)
    if (!url) throw new Error(`Missing PDF asset ${filename}`)
    return assets.load(url)
  }
}

/** pdf.js normally makes canvases with document, which workers do not have. */
class Canvases {
  create(width: number, height: number) {
    const canvas = new OffscreenCanvas(width, height)
    return { canvas, context: canvas.getContext('2d') }
  }
  reset(entry: { canvas: OffscreenCanvas }, width: number, height: number) {
    entry.canvas.width = width
    entry.canvas.height = height
  }
  destroy(entry: { canvas: OffscreenCanvas | null; context: unknown }) {
    if (entry.canvas) entry.canvas.width = entry.canvas.height = 0
    entry.canvas = entry.context = null
  }
}

/** SVG filters also need document. ponytail: rare colour-transfer effects are skipped */
class Filters {
  addFilter = () => 'none'
  addHCMFilter = () => 'none'
  addAlphaFilter = () => 'none'
  addLuminosityFilter = () => 'none'
  addKnockoutFilter = () => 'none'
  addHighlightHCMFilter = () => 'none'
  addSelectionHCMFilter = () => 'none'
  addSelectionFilter = () => 'none'
  destroy() {}
}

/** Opens a PDF for reading or drawing, then closes it. */
export async function withPages<T>(file: FileData, work: (count: number, page: (index: number) => Promise<PDFPageProxy>) => Promise<T>, { fontNames = false } = {}): Promise<T> {
  const port = startPdfWorker()
  const task = getDocument({
    ...(port && { worker: new PDFWorker({ port } as never) }),
    data: file.bytes.slice(), verbosity: 0, disableFontFace: true, useSystemFonts: false, useWorkerFetch: false, isEvalSupported: false, fontExtraProperties: fontNames,
    BinaryDataFactory: Assets, CanvasFactory: Canvases, FilterFactory: Filters, cMapUrl: 'cmaps/', standardFontDataUrl: 'fonts/', wasmUrl: 'wasm/',
  } as never)
  try {
    const doc = await task.promise.catch((e: Error) => {
      if (e.name === 'PasswordException') throw new UserError(`${file.name} has a password. Use "Remove password" first.`)
      throw new UserError(`${file.name} could not be read. Try "Repair PDF".`, { cause: e })
    })
    return await work(doc.numPages, (index) => doc.getPage(index + 1))
  } finally {
    await task.destroy()
    port?.terminate()
  }
}

export async function drawPage(page: PDFPageProxy, dpi: number): Promise<Raster> {
  const viewport = page.getViewport({ scale: dpi / 72 })
  const [width, height] = [Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height))]
  blank(width, height) // enforces the size limit
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')!
  await page.render({ canvas: null, canvasContext: ctx as never, viewport, background: '#fff' }).promise
  page.cleanup()
  return plain(ctx.getImageData(0, 0, width, height))
}
