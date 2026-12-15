import {contextTail,textChunks} from './text-chunks.mjs'

// Limit each bridge request as well as each model call. Large pasted blocks
// keep their original slot, even when their text spans several signed requests.
const requestLimit=2200
function requests(items,size){
  const ranges=[]
  for(let start=0;start<items.length;){
    let end=start+1,length=size(items[start])
    while(end<items.length&&end-start<10&&length+size(items[end])<=requestLimit){
      length+=size(items[end++])
    }
    ranges.push([start,end])
    start=end
  }
  return ranges
}

function partition(plan){
  const groups=[],continuations=[],slots=[]
  let next=0
  for(const [index,group] of plan.groups.entries()){
    let part=[],length=0
    for(const {id,text} of group){
      const pieces=[]
      for(const piece of textChunks(text,plan.from,requestLimit)){
        if(!piece.trim()){pieces.push({literal:piece});continue}
        if(!part.length||length+piece.length>requestLimit||part.length>=150){
          continuations.push(part.length>0||plan.continuations[index])
          part=[]
          groups.push(part)
          length=0
        }
        const key=String(next++)
        pieces.push({key})
        part.push({id:key,text:piece})
        length+=piece.length
      }
      slots.push({id,pieces})
    }
  }
  return {groups,continuations,slots}
}

export async function runGrammar(rows,request,signal,progress){
  if(rows.length>500||rows.reduce((sum,row)=>sum+row.text.length,0)>60000)throw Error('This entry is too long for one grammar review.')
  const pieces=[]
  for(const [index,{lang,text,continues}] of rows.entries()){
    for(const piece of textChunks(text,lang,requestLimit)){
      if(piece.trim())pieces.push({index,lang,text:piece,continues:pieces.at(-1)?.index===index||!!continues})
    }
  }
  const issues=[],incomplete=new Set()
  for(const [start,end] of requests(pieces,p=>p.text.length)){
    signal.throwIfAborted()
    progress(start+1,pieces.length)
    const result=await request({
      rows:pieces.slice(start,end).map(({lang,text,continues})=>({lang,text,continues})),
      previous:start&&pieces[start].continues?contextTail(pieces[start-1].text):undefined,
    })
    signal.throwIfAborted()
    for(const issue of result.issues){
      if(Number.isInteger(issue.index)&&issue.index>=0&&issue.index<end-start)issues.push({...issue,index:pieces[start+issue.index].index})
    }
    for(const n of result.incomplete||[])incomplete.add(pieces[start+n-1].index+1)
  }
  return {issues,incomplete:[...incomplete]}
}

// Bound each signed request separately. Keep the destination draft unchanged
// until every request has finished and the editor checks the source snapshot.
export async function runTranslation(plan,request,signal,progress){
  const {from,to}=plan
  const size=group=>group.reduce((n,item)=>n+item.text.length,0)
  if(plan.groups.length>500||plan.groups.flat().length>2000||plan.groups.reduce((n,g)=>n+size(g),0)>60000)
    throw Error('This entry is too long for one translation.')
  const {groups,continuations,slots,owners}=partition(plan)
  let model,previous
  const translations={}
  const report={groups:0,sections:0,verified:0,corrected:0,unresolved:0,numbers:0,references:0,dates:0,tags:0,links:0}
  for(const [start,end] of requests(groups,size)){
    signal.throwIfAborted()
    progress(start+1,groups.length)
    const result=await request({from,to,groups:groups.slice(start,end),continuations:continuations.slice(start,end),
      previous:continuations[start]?previous:undefined})
    signal.throwIfAborted()
    if(!result?.report||result.report.groups!==end-start||result.report.verified+result.report.unresolved!==result.report.sections||
      result.report.sections<end-start||Object.keys(report).some(key=>!Number.isSafeInteger(result.report[key])||result.report[key]<0)){
      throw Error('No complete verification report. Update the local helper and retry. No edits made.')
    }
    for(const key of Object.keys(report))report[key]+=result.report[key]
    if(result.report.unresolved)return {report,total:groups.length}
    const last=groups[end-1]
    model=result.model
    for(const item of groups.slice(start,end).flat()){
      const value=result.translations?.[item.id]
      if(typeof value!=='string'||!value.trim())throw Error('Incomplete translation. No edits made.')
      translations[item.id]=value
    }
    previous={source:contextTail(last.map(item=>item.text).join(' ')),
      target:contextTail(last.map(item=>translations[item.id]).join(' '))}
  }
  // These elements are retained from the template, outside text generation.
  for(const field of plan.fields){
    report.tags+=field.slots.filter(slot=>slot.tagPrefix==='#').length
    if(Array.isArray(field.template)){
      for(const block of field.template)report.links+=block?.markDefs?.filter(mark=>mark._type==='link'&&mark.href).length||0
    }
  }
  const values=Object.fromEntries(slots.map(({id,pieces})=>[id,pieces.map(p=>p.literal??translations[p.key]).join('')]))
  return {model,translations:values,report,total:groups.length}
}
