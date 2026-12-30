import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'rotate-video',
  name: 'Rotate or flip video',
  description: 'Fix a sideways video or mirror it.',
  options: [
    { key: 'angle', label: 'Turn', type: 'select', default: '90', choices: [{ value: '0', label: 'None' }, { value: '90', label: 'Right' }, { value: '270', label: 'Left' }, { value: '180', label: 'Upside down' }] },
    { key: 'flip', label: 'Mirror', type: 'boolean', default: false },
  ],
  plan: (o) => ({ video: { rotate: Number(o.angle) as 0 | 90 | 180 | 270, flip: o.flip, allowTransformationMetadata: false } }),
})
