import { toolInfo } from './registry'
import { runTool } from './run'
import { type FileData, type OptionValues, UserError } from './types'

export interface Job {
  tool: string
  files: File[]
  options: OptionValues
}
export type Reply = { ok: true; files: FileData[] } | { ok: false; error: string }

self.onmessage = async ({ data }: MessageEvent<Job | 'list'>) => {
  if (data === 'list') return self.postMessage(toolInfo)
  let reply: Reply
  try {
    const files = await Promise.all(data.files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })))
    reply = { ok: true, files: await runTool(data.tool, files, data.options) }
  } catch (e) {
    if (!(e instanceof UserError)) console.error(e)
    reply = { ok: false, error: e instanceof UserError ? e.message : 'Something went wrong with this file.' }
  }
  const transfer = reply.ok ? [...new Set(reply.files.map((f) => f.bytes.buffer))] : []
  self.postMessage(reply, { transfer })
}
