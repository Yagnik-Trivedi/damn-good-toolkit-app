// Downloads the AI models into public/models, so visitors get them from us and not from a third party.
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'

const HUB = 'https://huggingface.co'
const MODELS = [
  { // Apache-2.0, trained by schirrmacher/ormbg
    file: 'background-034e2d8.onnx', sha256: 'ffbcae62a7b675d616e64cb392ee028786c4cf74f83596590fba13733ef00171',
    url: `${HUB}/onnx-community/ormbg-ONNX/resolve/034e2d884afbab897e10e78fc5bb566b29533fd6/onnx/model_quantized.onnx`,
  },
  { // BSD-3-Clause, realesr-general-x4v3 by xinntao
    file: 'upscale-c6a9717.onnx', sha256: '1940a93ee08283a0a7286183186357b1688fe9fa8ede74604b424586aaddf112',
    url: `${HUB}/CoderViking/realesr-general-x4v3-onnx/resolve/c6a971706797c7502945a2b4c4274fce4900d4ab/realesr-general-x4v3.onnx`,
  },
]
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

await mkdir('public/models', { recursive: true })
await Promise.all(MODELS.map(async ({ file, url, sha256 }) => {
  const path = `public/models/${file}`
  const have = await readFile(path).catch(() => null)
  if (have && hash(have) === sha256) return console.log(`${file} is ready`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${file}: ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (hash(bytes) !== sha256) throw new Error(`${file} is not the file we expected`)
  await writeFile(`${path}.part`, bytes)
  await rename(`${path}.part`, path)
  console.log(`${file} downloaded, ${(bytes.length / 1e6).toFixed(0)} MB`)
}))
