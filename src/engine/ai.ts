import type { InferenceSession, Tensor } from 'onnxruntime-web'
import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { UserError } from './types'

/** Keeps models on the device after the first use, so they also work offline. */
async function download(url: string, progress: (fraction: number) => void): Promise<Uint8Array> {
  const cache = await globalThis.caches?.open('models').catch(() => undefined) // private windows may refuse
  let response = await cache?.match(url)
  if (!response) {
    response = await fetch(url).catch((e) => {
      throw new UserError('The AI model could not be downloaded. Check your connection and try again.', { cause: e })
    })
    // A missing file can come back as a web page.
    if (!response.ok || /html/.test(response.headers.get('content-type') ?? '')) throw new UserError('The AI model is not available right now.')
    await cache?.put(url, response.clone()).catch(() => {}) // a full disk must not stop the tool
  }
  const total = Number(response.headers.get('content-length')) || Infinity
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  for (const reader = response.body!.getReader(); ; ) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    progress((size += value.length) / total)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

export type Model = (input: Float32Array, size: number) => Promise<Float32Array>

const loaded = new Map<string, Promise<Model>>()

/** Loads a model that turns one square RGB image (all reds, then greens, then blues) into another. */
export function loadModel(file: string, progress: (fraction: number) => void): Promise<Model> {
  if (!loaded.has(file)) {
    const model = start(file, progress)
    loaded.set(file, model)
    model.catch(() => loaded.delete(file)) // so trying again can work
  }
  return loaded.get(file)!
}

async function start(file: string, progress: (fraction: number) => void): Promise<Model> {
  const [ort, bytes] = await Promise.all([import('onnxruntime-web/wasm'), download(`/models/${file}`, progress)])
  const absolute = (url: string) => new URL(url, self.location.href).href
  ort.env.wasm.wasmPaths = { mjs: absolute(mjs), wasm: absolute(wasm) }
  // Several threads need the page to be isolated, which our server's headers switch on.
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1
  ort.env.logLevel = 'error'
  const session: InferenceSession = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] })
  return async (input, size) => {
    const result = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, size, size]) })
    const out: Tensor = result[session.outputNames[0]]
    const data = (out.data as Float32Array).slice()
    out.dispose()
    return data
  }
}
