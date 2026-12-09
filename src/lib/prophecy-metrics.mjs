export const fulfillmentOptions={fulfilled:['Fulfilled','Cumplida'],notFulfilled:['Not fulfilled','No cumplida'],inconclusive:['Inconclusive','No concluyente']}
export function prophecyMetrics(records=[]) {
  const workflow={open:0,followUp:0,inReview:0,closed:0}
  const outcomes={fulfilled:0,notFulfilled:0,inconclusive:0,unassessed:0}
  for(const record of records){
    const stage=Object.hasOwn(workflow,record.workflow)?record.workflow:'open'
    workflow[stage]++
    if(stage==='closed')outcomes[Object.hasOwn(fulfillmentOptions,record.fulfillment)?record.fulfillment:'unassessed']++
  }
  const decided=outcomes.fulfilled+outcomes.notFulfilled
  return {workflow,outcomes,total:records.length,decided,accuracy:decided?Math.round(outcomes.fulfilled/decided*1000)/10:null}
}
export function boardPage(records,stage,search='',limit=15) {
  const query=search.trim().replace(/^#/,'').toLowerCase()
  const matched=records.filter(r=>(r.workflow||'open')===stage&&[r.title?.en,r.title?.es,...(r.topics||[]),...(r.topicsEs||[])].join(' ').toLowerCase().includes(query)).sort((a,b)=>(b._createdAt||'').localeCompare(a._createdAt||'')||a.id.localeCompare(b.id))
  return {total:matched.length,items:matched.slice(0,limit)}
}
