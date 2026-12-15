// Only explicitly listed human-readable fields are translated. URLs and IDs never reach the model.
import {prophecyBlocks} from '../../src/lib/prophecy-richtext.mjs'
export function translationPlan(doc, from, to) {
  if (!['en','es'].includes(from) || !['en','es'].includes(to) || from===to) throw new Error('Invalid translation direction.')
  const fields=[], groups=[], continuations=[]
  let index=0
  const add=(parent,path)=>{
    const value=parent?.[from]
    if (value===undefined || value===null || value==='') return
    const template=structuredClone(value), slots=[]
    const firstGroup=groups.length
    if(typeof value==='string') {
      const id=String(index++); slots.push({id,path:[]}); groups.push([{id,text:value}])
    } else if(Array.isArray(value)) {
      value.forEach((block,b)=>{
        if(block._type!=='block') return
        const group=[]
        ;(block.children||[]).forEach((span,c)=>{
          if(span._type!=='span'||!span.text?.trim()) return
          const id=String(index++); slots.push({id,path:[b,'children',c,'text']}); group.push({id,text:span.text})
        })
        if(group.length) groups.push(group)
      })
    }
    for(let i=firstGroup;i<groups.length;i++)continuations.push(i>firstGroup)
    if(slots.length) fields.push({path,template,slots,previous:parent?.[to]})
  }
  const sources=(items,path)=>(items||[]).forEach(item=>{
    if(!item._key) return
    add(item.context,[...path,{_key:item._key},'context'])
  })
  if(doc?._type==='post') {
    for(const field of ['title','excerpt','body']) add(doc[field],[field])
    add(doc.image?.alt,['image','alt'])
  } else if(doc?._type==='prophecy') {
    for(const field of ['title','result']) add(doc[field],[field])
    add({en:prophecyBlocks(doc,'en'),es:prophecyBlocks(doc,'es')},['messageRich'])
    const sourceTags=doc[from==='en'?'topics':'topicsEs']
    const targetPath=[to==='en'?'topics':'topicsEs']
    if(Array.isArray(sourceTags)&&sourceTags.length) {
      const slots=[],group=[]
      sourceTags.forEach((tag,i)=>{
        if(typeof tag!=='string')return
        const source=tag.trim()
        const text=source.replace(/^#+/,'').trim()
        if(!text)return
        const id=String(index++)
        slots.push({id,path:[i],tagPrefix:source.startsWith('#')?'#':''})
        group.push({id,text})
      })
      if(group.length){groups.push(group);continuations.push(false);fields.push({targetPath,template:[...sourceTags],slots,previous:doc[targetPath[0]]})}
    }
    sources(doc.originalSources,['originalSources']); sources(doc.evidence,['evidence'])
    for(const update of doc.followUps||[]) {
      if(!update._key) continue
      const path=['followUps',{_key:update._key}]
      add(update.note,[...path,'note']); sources(update.sources,[...path,'sources'])
    }
  }
  return {from,to,fields,groups,continuations}
}

export function translatedFields(plan, translations) {
  const expected=plan.groups.flat()
  if(!translations||Object.keys(translations).length!==expected.length||expected.some(s=>typeof translations[s.id]!=='string'||!translations[s.id].trim())) throw new Error('Incomplete translation. Nothing was changed.')
  return plan.fields.map(field=>{
    let value=structuredClone(field.template)
    for(const slot of field.slots) {
      let translated=translations[slot.id]
      if(slot.tagPrefix!==undefined) {
        const text=translated.trim().replace(/^#+/,'').trim()
        if(!text)throw new Error('Incomplete translation. Nothing was changed.')
        translated=slot.tagPrefix+text
      }
      if(!slot.path.length) value=translated
      else {let parent=value; for(const part of slot.path.slice(0,-1))parent=parent[part];parent[slot.path.at(-1)]=translated}
    }
    return {path:field.targetPath||[...field.path,plan.to],value}
  })
}

export function translationSnapshot(doc) {
  // Metadata changes on autosave; content changes must cancel an outstanding translation.
  return JSON.stringify(Object.fromEntries(Object.entries(doc||{}).filter(([key])=>!['_rev','_updatedAt','_createdAt'].includes(key))))
}
