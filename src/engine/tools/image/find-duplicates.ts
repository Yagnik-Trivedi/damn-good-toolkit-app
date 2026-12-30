import { decode, IMAGE_INPUTS, resize } from '../../codecs'
import { flatten, luma } from '../../raster'
import type { FileData, Tool } from '../../types'

/** 64 bits saying whether each spot is brighter than its neighbour. Survives resizing and recompression. */
async function fingerprint(file: FileData): Promise<bigint> {
  const { data } = await resize(flatten(await decode(file)), 9, 8)
  const grey = (i: number) => luma(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
  let bits = 0n
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits = (bits << 1n) | BigInt(grey(y * 9 + x) > grey(y * 9 + x + 1) + 1)
  return bits
}

const distance = (a: bigint, b: bigint) => (a ^ b).toString(2).replaceAll('0', '').length

export default {
  id: 'find-duplicates',
  name: 'Remove duplicate photos',
  description: 'Keep one of each photo, even if copies were resized or renamed. Includes a list of what was left out.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [{ key: 'tolerance', label: 'How different copies can be', type: 'number', default: 3, min: 0, max: 16 }],
  async run(files, o) {
    const kept: { file: FileData; print: bigint }[] = []
    const removed: string[] = []
    // ponytail: compares every pair, fine for thousands of photos; use a BK-tree beyond that
    for (const file of files) {
      const print = await fingerprint(file)
      const match = kept.find((k) => distance(k.print, print) <= o.tolerance)
      if (match) removed.push(`${file.name} looks the same as ${match.file.name}`)
      else kept.push({ file, print })
    }
    const report = removed.length ? removed.join('\n') : 'No duplicates found.'
    return [...kept.map((k) => k.file), { name: 'duplicates.txt', bytes: new TextEncoder().encode(report + '\n') }]
  },
} satisfies Tool
