import type { PreviewReply } from './preview'
import type { FileData, OptionValues, ToolInfo } from './types'
import type { Progress, Reply } from './worker'

export interface JobResult {
  /** The files that went in: one for "each" tools, all of them for "all" tools. */
  input: File[]
  output: FileData[]
  error?: string
  /** Technical reason, for bug reports. Not meant for the main message. */
  detail?: string
}

export interface RunOptions {
  signal?: AbortSignal
  /** Called as each job finishes, so results can appear one by one. */
  onResult?: (result: JobResult, done: number, total: number) => void
  /** How far one job has got, from 0 to 1. Only slow tools, such as video, report this. */
  onProgress?: (fraction: number, jobIndex: number) => void
}

const startWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })

let list: Promise<ToolInfo[]> | undefined
/** Asks a worker, so the page itself never loads the image and PDF libraries. */
export const getTools = () =>
  (list ??= new Promise((resolve, reject) => {
    const worker = startWorker()
    worker.onmessage = (e) => {
      worker.terminate()
      resolve(e.data)
    }
    worker.onerror = () => {
      worker.terminate()
      list = undefined
      reject(new Error('The tools could not be loaded.'))
    }
    worker.postMessage('list')
  }))

/** Runs a tool in background workers. One bad file never stops the rest. */
export async function run(toolId: string, files: File[], options: OptionValues, { signal, onResult, onProgress }: RunOptions = {}): Promise<JobResult[]> {
  const tool = (await getTools()).find((t) => t.id === toolId)
  if (!tool) throw new Error(`Unknown tool: ${toolId}`)
  const jobs = tool.mode === 'each' ? files.map((f) => [f]) : [files]
  const results: JobResult[] = []
  let next = 0
  let done = 0

  async function lane() {
    let worker: Worker | undefined
    try {
      while (next < jobs.length) {
        signal?.throwIfAborted()
        const i = next++
        worker ??= startWorker()
        const reply = await send(worker, { tool: toolId, files: jobs[i], options, batch: jobs.length }, signal, (p) => onProgress?.(p, i))
        if (!reply.ok && reply.crashed) {
          worker.terminate()
          worker = undefined
        }
        results[i] = { input: jobs[i], output: reply.ok ? reply.files : [], ...(!reply.ok && { error: reply.error, detail: reply.detail }) }
        onResult?.(results[i], ++done, jobs.length)
      }
    } finally {
      worker?.terminate()
    }
  }

  // Few lanes on purpose: each decoded photo can take 50-200 MB of memory.
  // AI models take up to 2 GB each and use several cores by themselves.
  const lanes = Math.min(tool.download ? 1 : 4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1), jobs.length)
  await Promise.all(Array.from({ length: lanes }, lane))
  return results
}

function send(worker: Worker, job: object, signal: AbortSignal | undefined, progress: (fraction: number) => void): Promise<Reply & { crashed?: boolean }> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal!.reason)
    signal?.addEventListener('abort', abort, { once: true })
    const finish = (reply: Reply & { crashed?: boolean }) => {
      signal?.removeEventListener('abort', abort)
      resolve(reply)
    }
    worker.onmessage = (e: MessageEvent<Reply | Progress>) => ('progress' in e.data ? progress(e.data.progress) : finish(e.data))
    worker.onerror = () => finish({ ok: false, error: 'This file needs more memory than the browser allows.', crashed: true })
    worker.postMessage(job)
  })
}

export interface PdfPreview {
  count: number
  /** Draws a page (from 0) this many pixels wide. width and height are the size of the page in points. */
  page(index: number, pixels: number): Promise<{ bitmap: ImageBitmap; width: number; height: number }>
  close(): void
}

/** Opens a PDF to show its pages on screen. */
export function openPdf(file: File): Promise<PdfPreview> {
  const worker = new Worker(new URL('./preview.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, { resolve: (page: any) => void; reject: (e: Error) => void }>()
  let last = 0
  return new Promise((resolve, reject) => {
    const fail = (message: string) => {
      worker.terminate()
      reject(new Error(message))
      for (const w of waiting.values()) w.reject(new Error(message))
    }
    worker.onerror = () => fail(`${file.name} could not be opened.`)
    worker.onmessage = ({ data }: MessageEvent<PreviewReply>) => {
      if ('count' in data) {
        const page = (index: number, pixels: number) => new Promise<any>((resolve, reject) => {
          waiting.set(++last, { resolve, reject })
          worker.postMessage({ id: last, index, width: pixels })
        })
        return resolve({ count: data.count, page, close: () => worker.terminate() })
      }
      if (!('id' in data)) return fail(data.error)
      const job = waiting.get(data.id)!
      waiting.delete(data.id)
      'error' in data ? job.reject(new Error(data.error)) : job.resolve(data)
    }
    worker.postMessage(file)
  })
}
