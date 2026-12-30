import { UserError } from '../../types'
import { pdfTool } from '../../pdf'

export default pdfTool({
  id: 'flatten-pdf',
  name: 'Flatten PDF',
  description: 'Turn form fields into normal text that cannot be edited.',
  apply(doc) {
    try {
      doc.getForm().flatten()
    } catch (e) {
      throw new UserError('This form uses features that cannot be flattened.', { cause: e })
    }
  },
})
