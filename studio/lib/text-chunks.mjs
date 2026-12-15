// Preserve separators when reassembling translated spans.
export const chunkLimit=850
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
  for(const {segment} of new Intl.Segmenter(lang,{granularity:'sentence'}).segment(text)){
    if(segment.length<=limit)add(segment)
    else for(const word of segment.match(/\S+\s*|^\s+/gu)||[])add(word)
  }
  if(current)chunks.push(current)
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
