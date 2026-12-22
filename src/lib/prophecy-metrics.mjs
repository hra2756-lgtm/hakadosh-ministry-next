export const fulfillmentOptions={fulfilled:['Fulfilled','Cumplida'],notFulfilled:['Not fulfilled','No cumplida'],partiallyFulfilled:['Partially fulfilled','Parcialmente cumplida'],inconclusive:['Inconclusive','No concluyente']}
export function prophecyMetrics(records=[]) {
  const workflow={open:0,followUp:0,inReview:0,closed:0}
  const outcomes={fulfilled:0,notFulfilled:0,partiallyFulfilled:0,inconclusive:0,unassessed:0}
  for(const record of records){
    const stage=Object.hasOwn(workflow,record.workflow)?record.workflow:'open'
    workflow[stage]++
    if(stage==='closed')outcomes[Object.hasOwn(fulfillmentOptions,record.fulfillment)?record.fulfillment:'unassessed']++
  }
  const chartOutcomes={fulfilled:outcomes.fulfilled,notFulfilled:outcomes.notFulfilled,partiallyFulfilled:records.filter(r=>r.fulfillment==='partiallyFulfilled').length,inconclusive:outcomes.inconclusive}
  const unclassified=records.length-Object.values(chartOutcomes).reduce((sum,n)=>sum+n,0)
  const decided=outcomes.fulfilled+outcomes.notFulfilled
  return {workflow,outcomes,chartOutcomes,unclassified,total:records.length,decided,accuracy:decided?Math.round(outcomes.fulfilled/decided*1000)/10:null}
}
export function workflowSlices(metrics,language='en') {
  const labels=language==='es'?['Abiertas','Seguimiento','En movimiento','Cerradas']:['Open','Follow Up','In Motion','Closed']
  const colors=['#36a875','#477ce0','#a36bd4','#e4c465']
  return ['open','followUp','inReview','closed'].map((key,i)=>({
    key,label:labels[i],color:colors[i],count:metrics.workflow[key],
  }))
}

export function boardPage(records,stage,search='',limit=15) {
  const query=search.trim().replace(/^#/,'').toLowerCase()
  const matched=records.filter(r=>(r.workflow||'open')===stage&&[r.title?.en,r.title?.es,...(r.topics||[]),...(r.topicsEs||[])].join(' ').toLowerCase().includes(query)).sort((a,b)=>(b._createdAt||'').localeCompare(a._createdAt||'')||a.id.localeCompare(b.id))
  return {total:matched.length,items:matched.slice(0,limit)}
}
