import { erase, eraseOptions } from '../../erase'
import { imageTool } from '../../imageTool'

export default imageTool({
  id: 'erase-mark',
  name: 'Remove watermark or object',
  description: 'Erase a logo, date stamp or stray object from your own pictures and fill the gap.',
  options: eraseOptions,
  apply: erase,
})
