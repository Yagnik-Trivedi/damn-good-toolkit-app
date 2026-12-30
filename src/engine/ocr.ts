import { createWorker, type Worker as Reader } from 'tesseract.js'
import workerUrl from 'tesseract.js/dist/worker.min.js?url'
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import { encode } from './codecs'
import type { OptionDef, Raster } from './types'

const LANGUAGES = {
  eng: 'English', hin: 'Hindi', guj: 'Gujarati', mar: 'Marathi', ben: 'Bengali', tam: 'Tamil', tel: 'Telugu', kan: 'Kannada', mal: 'Malayalam', pan: 'Punjabi',
  urd: 'Urdu', ara: 'Arabic', spa: 'Spanish', fra: 'French', deu: 'German', por: 'Portuguese', rus: 'Russian', chi_sim: 'Chinese', jpn: 'Japanese', kor: 'Korean',
}

export const languageOption: OptionDef = {
  key: 'language', label: 'Language', type: 'select', default: 'eng',
  choices: Object.entries(LANGUAGES).map(([value, label]) => ({ value, label })),
}

export interface Page {
  text: string
  /** One PDF page with only invisible words, to lay over the picture. */
  layer: Uint8Array
}

/**
 * Opens a text reader. The first use of a language downloads its data, which the browser then keeps.
 * Only that data is fetched: pictures never leave the device.
 */
export async function withReader<T>(language: string, progress: (fraction: number) => void, work: (read: (image: Raster, dpi: number) => Promise<Page>) => Promise<T>): Promise<T> {
  const absolute = (url: string) => new URL(url, self.location.href).href
  // English is added because most documents mix in some English words and numbers.
  const reader: Reader = await createWorker(language === 'eng' ? 'eng' : [language, 'eng'], 1, {
    workerPath: absolute(workerUrl), corePath: absolute(coreUrl), workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && progress(m.progress),
  })
  try {
    return await work(async (image, dpi) => {
      await reader.setParameters({ user_defined_dpi: String(dpi) })
      const picture = new Blob([await encode(image, 'png')])
      const { data } = await reader.recognize(picture, { pdfTextOnly: true }, { text: true, pdf: true })
      return { text: data.text.trim(), layer: Uint8Array.from(data.pdf ?? []) }
    })
  } finally {
    await reader.terminate()
  }
}
