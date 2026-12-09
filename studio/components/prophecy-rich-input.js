import {createElement as h} from 'react'
import {useFormValue,set} from 'sanity'
import {plainToBlocks} from '../../src/lib/prophecy-richtext.mjs'

export function ProphecyRichInput(props) {
  const language=props.path.at(-1)
  const legacy=useFormValue(['message',language])
  const needsImport=props.value===undefined&&typeof legacy==='string'&&legacy.trim()
  return h('div',null,needsImport&&h('div',{style:{border:'1px solid #b99a46',padding:16,borderRadius:8,marginBottom:12}},
    h('p',null,'This entry has an existing message. Load it into the formatting editor before editing. / Esta entrada ya tiene un mensaje. Cárgalo en el editor para darle formato.'),
    h('button',{type:'button',disabled:props.readOnly,onClick:()=>props.onChange(set(plainToBlocks(legacy)))},'Load existing message / Cargar mensaje existente'),
    h('p',{style:{whiteSpace:'pre-wrap'}},legacy)),props.renderDefault(props))
}
