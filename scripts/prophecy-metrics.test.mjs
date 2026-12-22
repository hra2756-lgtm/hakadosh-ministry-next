import test from 'node:test'
import assert from 'node:assert/strict'
import {prophecyMetrics,boardPage,workflowSlices} from '../src/lib/prophecy-metrics.mjs'
test('status links and chart share the same workflow counts, including empty stages',()=>{
 const metrics=prophecyMetrics([{workflow:'open'},{workflow:'inReview'},{workflow:'open'}])
 const slices=workflowSlices(metrics,'en')
 assert.deepEqual(slices.map(({key,count})=>[key,count]),[['open',2],['followUp',0],['inReview',1],['closed',0]])
 assert.deepEqual(workflowSlices(metrics,'es').map(s=>s.label),['Abiertas','Seguimiento','En movimiento','Cerradas'])
 assert.equal(slices.reduce((sum,s)=>sum+s.count,0),metrics.total)
})
test('accuracy counts only explicit decided closed outcomes, including a real zero',()=>{
 const records=[{workflow:'open',fulfillment:'fulfilled'},{workflow:'followUp'},{workflow:'inReview'},...['fulfilled','fulfilled','notFulfilled','inconclusive',undefined].map(fulfillment=>({workflow:'closed',fulfillment}))]
 const m=prophecyMetrics(records)
 assert.deepEqual(m.workflow,{open:1,followUp:1,inReview:1,closed:5})
 assert.equal(m.accuracy,66.7);assert.equal(m.decided,3);assert.equal(m.outcomes.unassessed,1)
 assert.equal(prophecyMetrics([]).accuracy,null)
 assert.equal(prophecyMetrics([{workflow:'closed',fulfillment:'inconclusive'}]).accuracy,null)
 assert.equal(prophecyMetrics([{workflow:'closed',fulfillment:'notFulfilled'}]).accuracy,0)
})
test('100-entry board paginates after search and sorts newest first without losing counts',()=>{
 const records=Array.from({length:100},(_,i)=>({id:String(i),workflow:'open',_createdAt:new Date(Date.UTC(2026,0,1+i)).toISOString(),title:{en:`Entry ${i}`},topics:i===0?['Rare']:[]}))
 assert.equal(boardPage(records,'open').total,100)
 assert.equal(boardPage(records,'open').items.length,15)
 assert.equal(boardPage(records,'open').items[0].id,'99')
 assert.equal(boardPage(records,'open','',30).items.length,30)
 assert.equal(boardPage(records,'open','#Rare').items[0].id,'0')
 assert.equal(boardPage(records,'closed').total,0)
})

test('partial outcomes remain visible in motion without inflating closed accuracy',()=>{
 const m=prophecyMetrics([{workflow:'followUp',fulfillment:'partiallyFulfilled'},{workflow:'inReview',fulfillment:'partiallyFulfilled'},{workflow:'closed',fulfillment:'fulfilled'},{workflow:'closed',fulfillment:'notFulfilled'},{workflow:'closed',fulfillment:'inconclusive'},{workflow:'open'}])
 assert.equal(m.accuracy,50)
 assert.equal(m.chartOutcomes.partiallyFulfilled,2)
 assert.equal(m.unclassified,1)
 assert.equal(Object.values(m.chartOutcomes).reduce((a,b)=>a+b,0)+m.unclassified,m.total)
 assert.equal(prophecyMetrics([{workflow:'followUp',fulfillment:'partiallyFulfilled'}]).accuracy,null)
})
