import { initWasm, Resvg } from '@resvg/resvg-wasm'
import wasmUrl from '@resvg/resvg-wasm/index_bg.wasm?url'
import { type Bytes, type Raster, UserError } from './types'

let ready: Promise<void> | undefined
/** Loads once. The download starts only if nothing has loaded it before. */
export const initSvg = (source?: Parameters<typeof initWasm>[0]) => (ready ??= initWasm(source ?? fetch(wasmUrl)))

/** Draws an SVG at its own size, or at an exact width. */
export async function rasterizeSvg(bytes: Bytes, width?: number): Promise<Raster> {
  await initSvg()
  try {
    let svg = new Resvg(bytes, width ? { fitTo: { mode: 'width', value: width } } : {})
    const k = width ? width / svg.width : 1
    // A drawing has no real size, so one that claims to be gigantic is drawn smaller. Without this the drawing code crashes.
    if (svg.width * svg.height * k * k > 100e6) svg = new Resvg(bytes, { fitTo: svg.width > svg.height ? { mode: 'width', value: 4096 } : { mode: 'height', value: 4096 } })
    const image = svg.render()
    const data = new Uint8ClampedArray(image.pixels)
    // resvg returns premultiplied alpha
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]
      if (a && a < 255) for (let c = 0; c < 3; c++) data[i + c] = (data[i + c] * 255) / a
    }
    return { width: image.width, height: image.height, data }
  } catch (e) {
    throw new UserError('This SVG could not be drawn. It is damaged or far too complicated.', { cause: e })
  }
}
