import test from 'node:test'
import assert from 'node:assert/strict'
import {translationPlan,translatedFields} from '../studio/lib/translation.mjs'
import {translatePayload} from '../studio/lib/local-translation-server.mjs'
import {textChunks,chunkLimit} from '../studio/lib/text-chunks.mjs'
import {checkFacts,glossaryFor,speakerChecks,meaningChecks} from '../studio/lib/translation-quality.mjs'
import {runTranslation,runGrammar} from '../studio/lib/translation-run.mjs'
import {reviewGrammar} from '../studio/lib/grammar-server.mjs'

function local(reply){
  const calls=[]
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'error')
    if(url==='http://127.0.0.1:1234/v1/models')return Response.json({data:[{id:'qwen3.5-9b'}]})
    assert.equal(url,'http://127.0.0.1:1234/v1/chat/completions')
    const body=JSON.parse(options.body)
    assert.equal(body.store,false)
    assert.equal(body.temperature,0)
    assert.equal(body.reasoning_effort,'none')
    const name=body.response_format.json_schema.name
    const input=JSON.parse(body.messages[1].content)
    if(input.targets)assert.deepEqual(input.targets.map(t=>t.id),Object.keys(body.response_format.json_schema.schema.properties))
    calls.push({name,input})
    const result=reply(input,name)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]})
  }
  return {calls,fetcher}
}
const en=text=>({from:'en',to:'es',groups:[[{id:'0',text}]]})
const faithful={verdict:'faithful'}
const signal=new AbortController().signal
const block=text=>({_type:'block',style:'normal',children:[{_type:'span',text,marks:['strong']}]})

test('retry an empty formatted fragment in smaller groups and audit the complete paragraph',async()=>{
  const spans=['We ', 'pray ', 'together.'].map((text,i)=>({id:String(i+7),text}))
  const previous={source:'Our family.',target:'Nuestra familia.'}
  const model=local(({targets,pairs,context,before,after})=>{
    if(pairs){
      assert.deepEqual(pairs.map(p=>p.candidate),['Nosotros','oramos','juntos.'])
      return faithful
    }
    if(targets.length===4)return {0:'Nuestra familia.',1:'Nosotros',2:'oramos juntos.',3:''}
    assert.deepEqual(context,previous)
    if(targets.length===2){
      assert.equal(after,'together.')
      return {0:'Nosotros',1:'oramos'}
    }
    assert.equal(before,'We pray')
    assert.deepEqual(targets,[{id:'0',text:'together.'}])
    return {0:'juntos.'}
  })
  const result=await translatePayload({from:'en',to:'es',groups:[spans],previous,continuations:[true]},signal,model.fetcher)
  assert.deepEqual(result.translations,{7:'Nosotros ',8:'oramos ',9:'juntos.'})
  assert.equal(result.report.verified,1)
  assert.equal(model.calls.length,4)
})

test('a failed retry for the last fragment still prevents any partial translation',async()=>{
  const model=local(({targets})=>targets.length>1?{0:'Hola',1:''}:{0:targets[0].text==='Hello'?'Hola':''})
  const groups=[[{id:'0',text:'Hello '},{id:'1',text:'world.'}]]
  await assert.rejects(translatePayload({from:'en',to:'es',groups},signal,model.fetcher),/invalid text twice/)
  assert.equal(model.calls.length,3)
})

test('facts recognize bilingual Scripture references, dates and percentages and detect mismatches',()=>{
  const source='On March 3, 2026, 10% read 1 John 4:1-3 and Psalm 91:1. #Faith https://example.org/a'
  const target='El 3 de marzo de 2026, el 10 % leyó 1 Juan 4:1-3 y Salmo 91:1. #Fe https://example.org/a'
  const {counts,flags}=checkFacts(source,target)
  assert.deepEqual(flags,[])
  assert.equal(counts.references,2)
  assert.equal(counts.dates,1)
  for(const [before,after,flag] of [['Juan','Pedro','references'],['marzo','abril','dates'],['10 %','10','numbers'],
    ['#Fe','Fe','tags'],['org/a','org/b','links'],['4:1-3','4:1-4','references']]){
    assert.ok(checkFacts(source,target.replace(before,after)).flags.includes(flag),flag)
  }
  assert.ok(checkFacts(source,'Breve.').flags.includes('omission'))
  assert.ok(checkFacts('We prayed together.','Oramos juntos. Oramos juntos.').flags.includes('repetition'))
})

test('glossary is bilingual and common speaker inversions are detected',()=>{
  assert.deepEqual(glossaryFor('A word of knowledge','en'),[['Word of Knowledge','Palabra de conocimiento']])
  assert.deepEqual(glossaryFor('El Espíritu Santo','es'),[['Espíritu Santo','Holy Spirit']])
  assert.ok(speakerChecks('I never promised we would.','Nunca prometimos hacerlo.').length)
  assert.ok(speakerChecks('We received a dream.','Recibí un sueño.').length)
  assert.deepEqual(speakerChecks('I thought we might','Pensé que podríamos'),[])
})

test('use previous context without duplicating it and repair only a speaker error',async()=>{
  const plan=translationPlan({_type:'post',title:{en:'Prayer'},body:{en:[block('Three keys broke.'),block('I never promised.')] }},'en','es')
  const {calls,fetcher}=local(({targets,correction})=>{
    if(!targets)return faithful
    if(targets.length===1)return {0:targets[0].text==='Prayer'?'Oración':'Tres teclas se rompieron.'}
    return {0:'Tres teclas se rompieron.',1:correction?'Nunca prometí.':'Nunca prometimos.'}
  })
  const result=await translatePayload(plan,signal,fetcher)
  assert.equal(result.report.corrected,1)
  assert.equal(result.report.verified,3)
  assert.equal(calls.filter(c=>c.name==='verify_translation').length,3)
  assert.deepEqual(calls.filter(c=>c.input.targets).map(c=>c.input.targets.length),[1,1,2,2])
  const fields=translatedFields(plan,result.translations)
  assert.deepEqual(fields[1].value[1].children[0],{_type:'span',text:'Nunca prometí.',marks:['strong']})
})

test('retry a semantic discrepancy once and audit its correction again',async()=>{
  let decisions=['certainty','faithful']
  const {calls,fetcher}=local(({targets,correction})=>targets?{0:correction?'Quizás mañana.':'Mañana.'}:{verdict:decisions.shift()})
  const result=await translatePayload(en('Maybe tomorrow.'),signal,fetcher)
  assert.equal(result.translations[0],'Quizás mañana.')
  assert.equal(result.report.corrected,1)
  assert.equal(calls.length,4)
})

test('a persistent discrepancy never yields a partial translation',async()=>{
  const {calls,fetcher}=local(({targets})=>targets?{0:'Juan 3:17'}:faithful)
  const result=await translatePayload(en('John 3:16'),signal,fetcher)
  assert.equal(result.translations,undefined)
  assert.equal(result.report.unresolved,1)
  assert.equal(calls.length,2)
  const model=local(({targets})=>targets?{0:'Lo vi.'}:{verdict:'omission'})
  const rejected=await translatePayload(en('I saw it yesterday.'),signal,model.fetcher)
  assert.equal(rejected.translations,undefined)
  assert.equal(rejected.report.unresolved,1)
  assert.equal(model.calls.length,4)
})

test('reject invalid auditor output and cancellation before returning any fields',async()=>{
  const model=local(({targets})=>targets?{0:'Amor'}:{})
  await assert.rejects(translatePayload(en('Love'),signal,model.fetcher),/did not finish/)
  const controller=new AbortController()
  const cancel=local(()=>{controller.abort();return {0:'Amor'}})
  await assert.rejects(translatePayload(en('Love'),controller.signal,cancel.fetcher),{name:'AbortError'})
  assert.equal(cancel.calls.length,1)
})

test('large documents retain context across requests, reset for other fields and report cumulative counts',async()=>{
  const plan=translationPlan({_type:'post',body:{en:Array.from({length:11},(_,i)=>block('Line '+i))},image:{alt:{en:'Cover'}}},'en','es')
  const requests=[]
  const {fetcher,calls}=local(({targets})=>targets?Object.fromEntries(targets.map(t=>[t.id,t.text.replace('Line','Línea').replace('Cover','Portada')])):faithful)
  const run=await runTranslation(plan,async payload=>{
    requests.push(payload)
    return translatePayload(payload,signal,fetcher)
  },signal,()=>{})
  assert.equal(requests.length,2)
  assert.equal(requests[1].previous.source,'Line 9')
  assert.equal(calls.at(-1).input.context.source,undefined)
  assert.equal(run.report.numbers,11)
  assert.equal(run.report.verified,12)
  assert.equal(run.translations['11'],'Portada')
  await assert.rejects(runTranslation(plan,async()=>({translations:{}}),signal,()=>{}),/verification report/)
})

test('grammar uses short context without accepting suggestions from the previous section',async()=>{
  const text='This is a sentence. '.repeat(40)+'We is ready.'
  assert.equal(textChunks(text,'en').join(''),text)
  assert.equal(chunkLimit,500)
  const inputs=[]
  const fetcher=async(url,options)=>{
    if(url.endsWith('/models'))return Response.json({data:[{id:'qwen3.5-9b'}]})
    const raw=JSON.parse(options.body).messages[1].content
    const part=raw.startsWith('{')?JSON.parse(raw):{target:raw}
    inputs.push(part)
    const issues=part.context?[{original:'Prior text',replacement:'Changed text',category:'grammar',reason:'test'}]:[]
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({issues})}}]})
  }
  const result=await reviewGrammar({rows:[{text,lang:'en'}]},signal,fetcher)
  assert.ok(inputs.length>1)
  assert.ok(inputs.every(input=>input.target.length<=500))
  assert.ok(inputs[1].context.length<=200)
  assert.deepEqual(result.issues,[])
})

test('personal attribution, denial and uncertainty have specific safeguards in both directions',()=>{
  assert.ok(meaningChecks('I did not say it.','Lo dije.','en').includes('negation'))
  assert.ok(meaningChecks('Nunca lo prometí.','I promised.','es').includes('negation'))
  assert.ok(meaningChecks('I felt that this might happen.','Dios me dijo que esto sucederá.','en').includes('attribution'))
  assert.ok(meaningChecks('This could happen.','Esto sucederá.','en').includes('certainty'))
  assert.ok(meaningChecks('Podría suceder.','It will happen.','es').includes('certainty'))
  assert.deepEqual(meaningChecks('I thought it might happen.','Pensé que podría suceder.','en'),[])
})

test('a pasted block over 12,000 characters is reassembled with whitespace, links and marks intact',async()=>{
  const source=Array.from({length:400},(_,i)=>'This is sentence number '+i+' about prayer.  ').join('\r\n')
  const doc={_type:'post',body:{en:[{...block(source),markDefs:[{_key:'a',_type:'link',href:'https://example.org'}]}]}}
  const plan=translationPlan(doc,'en','es')
  assert.ok(source.length>12000)
  const {fetcher}=local(({targets})=>targets?Object.fromEntries(targets.map(t=>[t.id,t.text.replaceAll('This is sentence number','Esta es la oración número').replaceAll('about prayer','sobre la oración')])):faithful)
  let count=0
  const result=await runTranslation(plan,async payload=>{
    count++
    assert.ok(payload.groups.flat().reduce((sum,p)=>sum+p.text.length,0)<=2200)
    return translatePayload(payload,signal,fetcher)
  },signal,()=>{})
  assert.ok(count>5)
  const translated=translatedFields(plan,result.translations)[0].value
  assert.equal(translated.length,1)
  assert.equal(translated[0].children[0].text,source.replaceAll('This is sentence number','Esta es la oración número').replaceAll('about prayer','sobre la oración'))
  assert.deepEqual(translated[0].markDefs,doc.body.en[0].markDefs)
  assert.equal(result.report.links,1)
  const review=await runGrammar([{text:source,lang:'en'}],async payload=>{
    assert.ok(payload.rows[0].text.length<=2200)
    return payload.rows[0].text.includes('number 399 ')?{issues:[{index:0,original:'number 399'}]}:{issues:[]}
  },signal,()=>{})
  assert.deepEqual(review.issues,[{index:0,original:'number 399'}])
})

test('a discrepancy in a later request leaves the entire destination untouched',async()=>{
  const doc={_type:'post',body:{en:Array.from({length:11},(_,i)=>block('Line '+i)),es:[block('Conservar')]}}
  const plan=translationPlan(doc,'en','es')
  const {fetcher}=local(({targets})=>targets?Object.fromEntries(targets.map(t=>[t.id,t.text.replace('Line 10','Línea 11')])):faithful)
  const result=await runTranslation(plan,payload=>translatePayload(payload,signal,fetcher),signal,()=>{})
  assert.equal(result.translations,undefined)
  assert.equal(result.report.unresolved,1)
  assert.deepEqual(doc.body.es,[block('Conservar')])
})
