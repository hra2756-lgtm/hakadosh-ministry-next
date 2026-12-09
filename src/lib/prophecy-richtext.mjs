export function plainToBlocks(text) {
  if(typeof text!=='string'||!text.trim())return []
  return text.split(/\r?\n\s*\r?\n/).map((paragraph,i)=>({_type:'block',_key:`legacy${i}`,style:'normal',markDefs:[],children:[{_type:'span',_key:`text${i}`,marks:[],text:paragraph}]}))
}
export function prophecyBlocks(doc,language) {
  // An intentionally emptied rich field must not resurrect its old plain text.
  return Array.isArray(doc?.messageRich?.[language])?doc.messageRich[language]:plainToBlocks(doc?.message?.[language])
}
export function blocksText(blocks) {
  return (blocks||[]).filter(b=>b?._type==='block').map(b=>(b.children||[]).filter(s=>s?._type==='span'&&typeof s.text==='string').map(s=>s.text).join('')).join('\n\n')
}
