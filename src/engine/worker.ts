import { getTool, toolInfo } from './registry'
import { runTool } from './run'
import { type FileData, type OptionValues, UserError } from './types'

export interface Job {
  tool: string
  files: File[]
  options: OptionValues
  batch: number
}
export type Progress = { progress: number }
export type Reply = { ok: true; files: FileData[] } | { ok: false; error: string; detail?: string }

/** The technical reason, for bug reports. */
const describe = (e: unknown): string => (e instanceof Error ? `${e.stack ?? e}${e.cause ? `\nCaused by: ${describe(e.cause)}` : ''}` : JSON.stringify(e))

self.onmessage = async ({ data }: MessageEvent<Job | 'list'>) => {
  if (data === 'list') return self.postMessage(toolInfo)
  let reply: Reply
  try {
    const accept = getTool(data.tool)?.accept ?? []
    const stream = accept.includes('mp4') || accept.includes('mp3')
    const files = await Promise.all(
      data.files.map(async (f) => (stream ? { name: f.name, bytes: new Uint8Array(), blob: f } : { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })),
    )
    let last = 0
    const progress = (fraction: number) => {
      if (Date.now() - last < 100) return
      last = Date.now()
      self.postMessage({ progress: Math.min(1, Math.max(0, fraction)) } satisfies Progress)
    }
    reply = { ok: true, files: await runTool(data.tool, files, data.options, { progress, batch: data.batch }) }
  } catch (e) {
    if (!(e instanceof UserError)) console.error(e)
    reply = { ok: false, error: e instanceof UserError ? e.message : 'Something went wrong with this file.', detail: describe(e) }
  }
  const transfer = reply.ok ? [...new Set(reply.files.map((f) => f.bytes.buffer))] : []
  self.postMessage(reply, { transfer })
}
