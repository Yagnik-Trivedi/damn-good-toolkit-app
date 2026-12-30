import { expect, it } from 'vitest'
import { detect } from '../src/engine/detect'
import { runTool } from '../src/engine/run'
import { png, quarters, text } from './helpers'

it('converts to every output format', async () => {
  for (const format of ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico']) {
    const [out] = await runTool('convert', [await png(quarters(16, 16), 'photo.png')], { format })
    expect([out.name, detect(out.bytes)]).toEqual([`photo.${format}`, format])
  }
})

it('refuses files it does not support', async () => {
  await expect(runTool('convert', [text('a.exe', 'MZ')])).rejects.toThrow('does not accept')
})
