// Preserve separators when reassembling translated spans.
export const chunkLimit=500
const segmenters={en:new Intl.Segmenter('en',{granularity:'sentence'}),es:new Intl.Segmenter('es',{granularity:'sentence'})}

// The context slot is discarded after generation. Prefer a complete closing
// sentence so the next section can resolve pronouns without repeating a paragraph.
export function contextTail(text){
  const clean=text.replace(/\s+/gu,' ').trim()
  if(clean.length<=200)return clean
  const tail=clean.slice(-200).replace(/^\S*\s*/u,'').trim()
  const sentence=tail.replace(/^.*?[.!?]\s+/u,'')
  return sentence.length>=60?sentence:tail
}
export function textChunks(text,lang,limit=chunkLimit){
  if(text.length<=limit)return [text]
  const chunks=[]
  let current=''
  const add=piece=>{
    if(current&&current.length+piece.length>limit){
      chunks.push(current)
      current=''
    }
    current+=piece
  }
  for(const {segment} of segmenters[lang].segment(text)){
    if(segment.length<=limit)add(segment)
    else for(const word of segment.match(/\S+\s*|^\s+/gu)||[])add(word)
  }
  if(current)chunks.push(current)
  // Keep short closing thoughts with their antecedent when both fit.
  const last=chunks.length-1
  if(last>0&&chunks[last].length<limit/3){
    const sentences=Array.from(segmenters[lang].segment(chunks[last-1]))
    const tail=sentences.at(-1)
    if(tail?.index>0&&tail.segment.length+chunks[last].length<=limit){
      chunks[last-1]=chunks[last-1].slice(0,tail.index)
      chunks[last]=tail.segment+chunks[last]
    }
  }
  return chunks
}

export function batches(parts,maxCount){
  const result=[]
  let size=0
  for(const part of parts){
    if(!result.length||result.at(-1).length>=maxCount||size+part.text.length>chunkLimit){
      result.push([])
      size=0
    }
    result.at(-1).push(part)
    size+=part.text.length
  }
  return result
}
