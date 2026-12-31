// One extra processor core for an AI model, where the browser does not let a model use several by itself.
import { openModel } from './ai'

let model: ReturnType<typeof openModel>
self.onmessage = async ({ data }: MessageEvent<Uint8Array | { input: Float32Array; size: number }>) => {
  if (data instanceof Uint8Array) return void (model = openModel(data))
  try {
    const out = await (await model)(data.input, data.size)
    self.postMessage(out, { transfer: [out.buffer as ArrayBuffer] })
  } catch (e) {
    self.postMessage(String(e))
  }
}
