import { PDFButton, PDFCheckBox, PDFDropdown, type PDFField, PDFOptionList, PDFRadioGroup, PDFSignature, PDFTextField } from 'pdf-lib'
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
