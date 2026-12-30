// Node has no fetch for local files or ImageData, so hand the codecs their WebAssembly directly.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const { createCanvas, ImageData: NodeImageData } = await import('@napi-rs/canvas')
globalThis.ImageData ??= NodeImageData as never

export const wasm = (pkg: string, file: string) => {
  const root = join(process.cwd(), 'node_modules', pkg)
  return new WebAssembly.Module(readFileSync(join(root, file)))
}

const init = (m: { init: unknown }, w: WebAssembly.Module) => (m.init as (w: WebAssembly.Module) => Promise<unknown>)(w)
await Promise.all([
  init(await import('@jsquash/jpeg/decode.js'), wasm('@jsquash/jpeg', 'codec/dec/mozjpeg_dec.wasm')),
  init(await import('@jsquash/jpeg/encode.js'), wasm('@jsquash/jpeg', 'codec/enc/mozjpeg_enc.wasm')),
  init(await import('@jsquash/webp/decode.js'), wasm('@jsquash/webp', 'codec/dec/webp_dec.wasm')),
  init(await import('@jsquash/webp/encode.js'), wasm('@jsquash/webp', 'codec/enc/webp_enc_simd.wasm')),
  init(await import('@jsquash/avif/decode.js'), wasm('@jsquash/avif', 'codec/dec/avif_dec.wasm')),
  init(await import('@jsquash/avif/encode.js'), wasm('@jsquash/avif', 'codec/enc/avif_enc.wasm')),
  init(await import('@jsquash/png/decode.js'), wasm('@jsquash/png', 'codec/pkg/squoosh_png_bg.wasm')),
  init(await import('@jsquash/png/encode.js'), wasm('@jsquash/png', 'codec/pkg/squoosh_png_bg.wasm')),
  import('@jsquash/resize').then((m) => m.initResize(wasm('@jsquash/resize', 'lib/resize/pkg/squoosh_resize_bg.wasm'))),
  import('../src/engine/resvg').then((m) => m.initSvg(wasm('@resvg/resvg-wasm', 'index_bg.wasm'))),
])

const { qpdfWasm } = await import('../src/engine/qpdf')
qpdfWasm.url = join(process.cwd(), 'node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm')

// Node has no OffscreenCanvas either.
globalThis.OffscreenCanvas ??= function (width: number, height: number) {
  return createCanvas(width, height)
} as never
const { assets } = await import('../src/engine/render')
assets.load = async (url) => new Uint8Array(readFileSync(join(process.cwd(), url)))
