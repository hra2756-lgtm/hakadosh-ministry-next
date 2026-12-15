import {translationPlan} from './translation.mjs'

export function grammarRows(doc){
  const rows=[]
  for(const lang of ['en','es']){
    for(const {path,template} of translationPlan(doc,lang,lang==='en'?'es':'en').fields){
      if(!path)continue // tags
      const base=[...path,lang]
      if(typeof template==='string'){
        if(template.trim())rows.push({lang,text:template,parts:[{start:0,text:template,path:base}]})
        continue
      }
      if(path[0]==='messageRich'&&!Array.isArray(doc.messageRich?.[lang]))continue
      let continues=false
      for(const block of template){
        if(block._type!=='block'||block.style==='blockquote'||!block._key)continue
        let text=''
        const parts=[]
        for(const span of block.children||[]){
          const value=span.text||''
          if(span._type==='span'&&span._key&&!span.marks?.includes('inlineQuote')){
            parts.push({start:text.length,text:value,path:[...base,{_key:block._key},'children',{_key:span._key},'text']})
          }
          text+=value
        }
        if(parts.length&&text.trim()){
          rows.push({lang,text,parts,continues})
          continues=true
        }
      }
    }
  }
  return rows
}

const protectedText=/(?:https?:\/\/|www\.|#|@)\S+|\b\d+:\d+(?:[-–]\d+)?|"[^"]*"|“[^”]*”|«[^»]*»/gu
function withinWord(text,i){
  return /[\p{L}\p{M}\d]/u.test(text.charAt(i-1))&&/[\p{L}\p{M}\d]/u.test(text.charAt(i))
}

export function matchIssues(rows,issues){
  const found=[]
  for(const issue of issues){
    const {index,original,replacement}=issue
    const row=rows[index]
    if(!row||!original?.trim()||!replacement?.trim()||original===replacement||/[\r\n]/.test(original+replacement))continue
    // Skip broad rewrites that could change the author's account.
    if(Math.max(original.length,replacement.length)>150||/[.!?]\s+\p{Lu}/u.test(original))continue
    const start=row.text.indexOf(original),end=start+original.length
    if(start<0||row.text.lastIndexOf(original)!==start||withinWord(row.text,start)||withinWord(row.text,end))continue
    if([...row.text.matchAll(protectedText)].some(m=>start<m.index+m[0].length&&end>m.index))continue
    const part=row.parts.findIndex(p=>p.start<=start&&p.start+p.text.length>=end)
    if(part<0||found.some(f=>f.index===index&&start<f.end&&end>f.start))continue
    found.push({...issue,start,end,part})
  }
  return found.sort((a,b)=>a.index-b.index||a.start-b.start)
}

// Apply one exact match and shift only the remaining offsets in this paragraph.
export function correction(review,issue){
  const {index,part,start,end,replacement}=issue
  const rows=structuredClone(review.rows)
  const row=rows[index],span=row.parts[part]
  const delta=replacement.length-(end-start)
  const replace=(text,offset)=>text.slice(0,start-offset)+replacement+text.slice(end-offset)
  span.text=replace(span.text,span.start)
  row.text=replace(row.text,0)
  for(const p of row.parts.slice(part+1))p.start+=delta
  const issues=review.issues.filter(i=>i!==issue).map(i=>i.index===index&&i.start>=end?
    {...i,start:i.start+delta,end:i.end+delta}:i)
  return {path:span.path,value:span.text,review:{...review,rows,issues}}
}
