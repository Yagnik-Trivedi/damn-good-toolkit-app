import { zip } from 'fflate'
import { extOf, uniqueNames } from './names'
import type { Bytes, FileData } from './types'

const STORED = new Set(['jpg', 'png', 'webp', 'avif', 'gif', 'pdf']) // already compressed

export function zipFiles(files: FileData[]): Promise<Bytes> {
  const names = uniqueNames(files.map((f) => f.name))
  const entries = Object.fromEntries(files.map((f, i) => [names[i], [f.bytes, { level: STORED.has(extOf(f.name)) ? 0 : 6 }] as const]))
  return new Promise((resolve, reject) => zip(entries as never, (err, out) => (err ? reject(err) : resolve(out as Bytes))))
}
