import {safeHttpsUrl} from '../../lib/blog-data.mjs'

function spans(block) {
  return (block.children||[]).filter(s=>s?._type==='span'&&typeof s.text==='string').map((span,i)=>{
    let content=span.text.split('\n').map((line,j)=><span key={j}>{j>0&&<br/>}{line}</span>)
    for(const mark of span.marks||[]) {
      if(mark==='strong')content=<strong>{content}</strong>
      else if(mark==='em')content=<em>{content}</em>
      else if(mark==='highlight')content=<mark className="blog-highlight">{content}</mark>
      else if(mark==='underline')content=<u className="blog-gold-underline">{content}</u>
      else if(mark==='inlineQuote')content=<q>{content}</q>
      else {
        const href=safeHttpsUrl(block.markDefs?.find(d=>d._key===mark&&d._type==='link')?.href)
        if(href)content=<a href={href} rel="noopener noreferrer">{content}</a>
      }
    }
    return <span key={span._key||i}>{content}</span>
  })
}
export function ProphecyMessage({blocks=[]}) {
  const valid=blocks.filter(b=>b?._type==='block'),elements=[]
  for(let i=0;i<valid.length;i++) {
    const block=valid[i]
    if(['bullet','number'].includes(block.listItem)) {
      const kind=block.listItem,items=[]
      do {items.push(<li key={i}>{spans(valid[i])}</li>);i++}while(i<valid.length&&valid[i].listItem===kind)
      i--;const List=kind==='number'?'ol':'ul';elements.push(<List key={`list-${i}`}>{items}</List>)
    } else {
      const Tag=['h2','h3','blockquote'].includes(block.style)?block.style:'p'
      elements.push(<Tag key={block._key||i}>{spans(block)}</Tag>)
    }
  }
  return <div className="prophecy-rich-message">{elements}</div>
}
