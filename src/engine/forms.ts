import { drawObject, PDFButton, PDFCheckBox, PDFDropdown, type PDFField, PDFOptionList, PDFRadioGroup, PDFSignature, PDFTextField, popGraphicsState, pushGraphicsState, type PDFFont, scale } from 'pdf-lib'
import { answerPicture } from './pdfText'
import { UserError } from './types'

export interface FormField {
  name: string
  type: 'text' | 'checkbox' | 'choice'
  value: string | boolean
  choices?: string[]
}

/** null for buttons and signature boxes, which hold no answer. */
export function readField(f: PDFField): FormField | null {
  const name = f.getName()
  if (f instanceof PDFTextField) return { name, type: 'text', value: f.getText() ?? '' }
  if (f instanceof PDFCheckBox) return { name, type: 'checkbox', value: f.isChecked() }
  if (f instanceof PDFRadioGroup) return { name, type: 'choice', value: f.getSelected() ?? '', choices: f.getOptions() }
  if (f instanceof PDFDropdown || f instanceof PDFOptionList) return { name, type: 'choice', value: f.getSelected()[0] ?? '', choices: f.getOptions() }
  return null
}

export function writeField(f: PDFField, value: unknown): void {
  const name = f.getName()
  if (f instanceof PDFButton || f instanceof PDFSignature) throw new UserError(`"${name}" cannot be filled in.`)
  if (f instanceof PDFCheckBox) {
    if (typeof value !== 'boolean') throw new UserError(`"${name}" is a tick box, so it needs true or false.`)
    return value ? f.check() : f.uncheck()
  }
  const text = String(value ?? '')
  if (f instanceof PDFTextField) {
    const max = f.getMaxLength()
    if (max !== undefined && text.length > max) throw new UserError(`"${name}" allows only ${max} letters.`)
    return f.setText(text)
  }
  if (f instanceof PDFRadioGroup || f instanceof PDFDropdown || f instanceof PDFOptionList) {
    if (!text) return f.clear()
    if (!f.getOptions().includes(text)) throw new UserError(`"${text}" is not a choice for "${name}". Choose from: ${f.getOptions().join(', ')}`)
    f.select(text)
  }
}

/** Shows answers the form's font cannot write, such as Gujarati or Hindi, as a picture. The answer itself is still stored as text. */
export async function drawAnswer(f: PDFField, font: PDFFont): Promise<void> {
  const text = f instanceof PDFTextField ? (f.getText() ?? '') : f instanceof PDFDropdown || f instanceof PDFOptionList ? f.getSelected().join(', ') : ''
  const chosen = f instanceof PDFDropdown || f instanceof PDFOptionList ? f.getSelected() : []
  try {
    font.encodeText(text.replace(/\s/g, ' '))
    return
  } catch {
    // needs a picture
  }
  const { doc } = f
  // The form's own look, with its border and background, but no answer.
  if (f instanceof PDFTextField) f.setText('')
  else (f as PDFDropdown).clear()
  ;(f as PDFTextField).updateAppearances(font)
  for (const widget of f.acroField.getWidgets()) {
    const { width, height } = widget.getRectangle()
    const image = await answerPicture(doc, text, width, height)
    await image.embed()
    const look = doc.context.formXObject([drawObject('Look'), pushGraphicsState(), scale(width, height), drawObject('Answer'), popGraphicsState()], { BBox: [0, 0, width, height], Resources: { XObject: { Look: widget.getNormalAppearance(), Answer: image.ref } } } as never)
    widget.setNormalAppearance(doc.context.register(look))
  }
  if (f instanceof PDFTextField) f.setText(text)
  else (f as PDFDropdown).select(chosen)
  doc.getForm().markFieldAsClean(f.ref)
}
