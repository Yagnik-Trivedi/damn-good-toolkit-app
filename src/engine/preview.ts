import { drawPage, withPages } from './render'
import { UserError } from './types'

export type PreviewReply = { count: number } | { error: string } | { id: number; error: string } | { id: number; bitmap: ImageBitmap; width: number; height: number }

/** Keeps one PDF open and draws its pages on request. Stopping the worker closes it. */
const reply = (message: PreviewReply, transfer: Transferable[] = []) => self.postMessage(message, { transfer })
let page: Parameters<Parameters<typeof withPages>[1]>[1]
let queue = Promise.resolve() // one page at a time, so quick scrolling cannot use up the memory

self.onmessage = async ({ data }: MessageEvent<File | { id: number; index: number; width: number }>) => {
  if (!(data instanceof File)) {
    queue = queue.then(async () => {
      try {
        const p = await page(data.index)
        const { width, height } = p.getViewport({ scale: 1 })
        const picture = await drawPage(p, (72 * data.width) / width)
        const bitmap = await createImageBitmap(new ImageData(picture.data, picture.width, picture.height))
        reply({ id: data.id, bitmap, width, height }, [bitmap])
      } catch (e) {
        reply({ id: data.id, error: String(e) })
      }
    })
    return
  }
  try {
    await withPages({ name: data.name, bytes: new Uint8Array(await data.arrayBuffer()) }, (count, get) => {
      page = get
      reply({ count })
      return new Promise(() => {}) // stay open
    })
  } catch (e) {
    reply({ error: e instanceof UserError ? e.message : `${data.name} could not be opened.` })
  }
}
