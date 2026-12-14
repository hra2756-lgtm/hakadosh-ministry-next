import {prophecyBlocks,blocksText} from './prophecy-richtext.mjs'
import {blogConfig, fetchBlog, safeHttpsUrl, validSlug} from './blog-data.mjs'
import {sourceKinds, cleanTag, tagKey, prophecyTypes, statuses} from './prophecy-archive.mjs'

export const workflowStatuses={open:['Open','Abierta'],followUp:['Follow Up','Seguimiento'],inReview:['In Motion','En movimiento'],closed:['Closed','Cerrada']}
const pair=v=>[v?.en||v?.es||'',v?.es||v?.en||'']
const sources=items=>(Array.isArray(items)?items:[]).flatMap(s=>{
  const shared=safeHttpsUrl(s.url), en=safeHttpsUrl(s.links?.en), es=safeHttpsUrl(s.links?.es)
  const url=en||shared||es
  const kind=Object.hasOwn(sourceKinds,s.kind)?s.kind:'other'
  return url?[{url,links:{en:en||shared||es,es:es||shared||en},title:sourceKinds[kind],context:pair(s.context),publisher:s.publisher||'',publishedAt:s.publishedAt||'',kind}]:[]
})
export const archiveQuery = '*[_type == "prophecy" && !(_id in path("drafts.**")) && !(_id in path("versions.**"))] | order(sharedAt desc){_id,_createdAt,"slug":slug.current,title,message,messageRich,sharedAt,receivedAt,reviewedAt,topics,topicsEs,topic,type,workflow,fulfillment,status,result,originalSources,followUps,evidence,"linkedIds":linkedEntries[]._ref,"relatedPosts":relatedPosts[]->{_id,_type,"slug":slug.current,title,publishedAt,"hasBody":coalesce(count(body.en),0)+coalesce(count(body.es),0)}}'

export function normalizeProphecies(rows){
  const records=(Array.isArray(rows)?rows:[]).flatMap(r=>{
    if(typeof r._id!=='string'||r._id.startsWith('drafts.')||r._id.startsWith('versions.')||!validSlug(r.slug)||!Number.isFinite(Date.parse(r.sharedAt))||!Object.hasOwn(prophecyTypes,r.type))return []
    const en=Array.isArray(r.topics)?r.topics:[r.topic], es=Array.isArray(r.topicsEs)?r.topicsEs:[]
    const tagPairs=[...new Map(Array.from({length:Math.max(en.length,es.length)},(_,i)=>{const english=cleanTag(en[i]),spanish=cleanTag(es[i]);return {key:tagKey(english||spanish),en:english||spanish,es:spanish||english}}).filter(t=>t.key).map(t=>[t.key,t])).values()]
    const tags=tagPairs.map(t=>t.en)
    const originalBlocks={en:prophecyBlocks(r,'en'),es:prophecyBlocks(r,'es')}
    const message=pair({en:blocksText(originalBlocks.en),es:blocksText(originalBlocks.es)})
    const messageBlocks=[blocksText(originalBlocks.en).trim()?originalBlocks.en:originalBlocks.es,blocksText(originalBlocks.es).trim()?originalBlocks.es:originalBlocks.en]
    if(!tags.length||!pair(r.title)[0]||!message[0])return []
    const followUps=(r.followUps||[]).filter(u=>Number.isFinite(Date.parse(u.date))).map(u=>({date:u.date,note:pair(u.note),sources:sources(u.sources)})).sort((a,b)=>b.date.localeCompare(a.date))
    const evidence=sources(r.evidence)
    return [{id:r.slug,documentId:r._id,title:pair(r.title),description:message.map(text=>text.length>180?text.slice(0,177)+'…':text),message,messageBlocks,result:pair(r.result),sharedAt:r.sharedAt,createdAt:r._createdAt,receivedAt:r.receivedAt,reviewedAt:r.reviewedAt,topics:tags,tagPairs,topic:tags[0],type:r.type,status:Object.hasOwn(statuses,r.status)?r.status:'awaiting',fulfillment:r.fulfillment,workflow:Object.hasOwn(workflowStatuses,r.workflow)?r.workflow:'open',followUps,updates:followUps.length,evidence:evidence.length,evidenceLinks:evidence,originalSources:sources(r.originalSources),linkedIds:r.linkedIds||[]}]
  })
  return records.map(r=>({...r,relatedPosts:(rows.find(raw=>raw._id===r.documentId)?.relatedPosts||[]).filter(p=>p&&p._type==='post'&&typeof p._id==='string'&&!p._id.startsWith('drafts.')&&!p._id.startsWith('versions.')&&validSlug(p.slug)&&pair(p.title)[0]&&Number.isFinite(Date.parse(p.publishedAt))&&p.hasBody>0).map(p=>({id:p._id,slug:p.slug,title:pair(p.title)})),linked:records.filter(other=>other.id!==r.id&&(r.linkedIds.includes(other.documentId)||other.linkedIds.includes(r.documentId))).map(other=>({id:other.id,title:other.title}))}))
}

export async function readArchive(){
  // Use the same explicit dataset as the blog; never request drafts or use a token.
  const response=await fetchBlog(blogConfig(),{query:archiveQuery,params:{}})
  return {ok:response.ok,records:normalizeProphecies(response.result)}
}
