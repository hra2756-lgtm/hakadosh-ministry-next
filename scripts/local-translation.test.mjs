import test from 'node:test'
import assert from 'node:assert/strict'
import {translationPlan,translatedFields,translationSnapshot} from '../studio/lib/translation.mjs'
import {validRequest,validatePayload,translatePayload} from '../studio/lib/local-translation-server.mjs'
test('prophecy translation preserves rich formatting and converts older text safely',()=>{
 const block={_type:'block',_key:'b',style:'h2',markDefs:[],children:[{_type:'span',_key:'s',marks:['underline','inlineQuote'],text:'Hope'}]}
 const plan=translationPlan({_type:'prophecy',messageRich:{en:[block]}},'en','es')
 const [field]=translatedFields(plan,{'0':'Esperanza'})
 assert.deepEqual(field.path,['messageRich','es'])
 assert.deepEqual(field.value,[{...block,children:[{...block.children[0],text:'Esperanza'}]}])
 const legacy=translationPlan({_type:'prophecy',message:{en:'Hope'}},'en','es')
 assert.equal(translatedFields(legacy,{'0':'Esperanza'})[0].value[0].children[0].text,'Esperanza')
})

test('blog translations preserve block structure, marks, links and source',()=>{
  const block={_type:'block',_key:'b',style:'h2',markDefs:[{_key:'link',_type:'link',href:'https://example.org'}],children:[{_key:'a',_type:'span',text:'God ',marks:['strong','highlight']},{_key:'c',_type:'span',text:'is love.',marks:['link','underline']}]}
  const doc={_id:'drafts.test',_type:'post',title:{en:'Love',es:'Existing'},body:{en:[block]},resourceLinks:{en:'https://example.org'}}
  const before=JSON.stringify(doc),plan=translationPlan(doc,'en','es')
  const values=translatedFields(plan,{'0':'Amor','1':'Dios ','2':'es amor.'})
  assert.deepEqual(values[1].value,[{...block,children:[{...block.children[0],text:'Dios '},{...block.children[1],text:'es amor.'}]}])
  assert.equal(JSON.stringify(doc),before);assert.equal(plan.fields.length,2)
  assert.throws(()=>translatedFields(plan,{'0':'Amor'}),/Incomplete/)
})
test('prophecy translates reverse direction including follow-ups but never URLs or IDs',()=>{
  const doc={_type:'prophecy',title:{es:'Título'},message:{es:'Mensaje'},topics:['Iglesia'],followUps:[{_key:'u',note:{es:'Nota'},sources:[{_key:'s',title:{es:'Legacy'},context:{es:'Artículo'},links:{es:'https://example.org'}}]}],linkedEntries:[{_ref:'other'}]}
  const plan=translationPlan(doc,'es','en')
  assert.equal(plan.fields.length,4)
  assert.deepEqual(plan.fields[3].path,['followUps',{_key:'u'},'sources',{_key:'s'},'context'])
  assert.deepEqual(plan.groups.flat().map(item=>item.text),['Título','Mensaje','Nota','Artículo'])
  assert.equal(translationSnapshot({...doc,_rev:'a'}),translationSnapshot({...doc,_rev:'b'}))
  assert.notEqual(translationSnapshot(doc),translationSnapshot({...doc,message:{es:'Edited'}}))
})
test('local bridge rejects foreign origins, hosts, missing headers and oversized requests',()=>{
  const req={socket:{remoteAddress:'127.0.0.1'},headers:{host:'127.0.0.1:3333',origin:'http://127.0.0.1:3333','content-type':'application/json','x-studio-translation':'1'}}
  assert.equal(validRequest(req),true)
  for(const headers of [{...req.headers,origin:'https://evil.example'},{...req.headers,host:'evil.example'},{...req.headers,'x-studio-translation':undefined}])assert.ok(!validRequest({...req,headers}))
  assert.ok(!validRequest({...req,socket:{remoteAddress:'192.168.1.2'}}))
  assert.throws(()=>validatePayload({from:'en',to:'en',groups:[]}),/Invalid/)
  assert.throws(()=>validatePayload({from:'en',to:'es',groups:[[{id:'0',text:'x'.repeat(13000)}]]}),/too long/)
})
test('model adapter uses only local endpoints and refuses partial outputs',async()=>{
  const payload={from:'en',to:'es',groups:[[{id:'0',text:'God '}]]}
  const calls=[]
  const fake=async(url,opts)=>{calls.push({url,opts});return Response.json(url.endsWith('/models')?{data:[{id:'qwen/qwen3.5-9b'}]}:{output:[{type:'message',content:'{"0":"Dios"}'}],stats:{total_output_tokens:8}})}
  const result=await translatePayload(payload,undefined,fake)
  assert.equal(result.translations['0'],'Dios ')
  assert.ok(calls.every(c=>c.url.startsWith('http://127.0.0.1:1234/')))
  assert.equal(JSON.parse(calls[1].opts.body).tools,undefined)
  await assert.rejects(translatePayload(payload,undefined,async(url)=>Response.json(url.endsWith('/models')?{data:[{id:'qwen3.5-9b'}]}:{output:[{type:'message',content:'{}'}],stats:{total_output_tokens:8192}})),/did not finish/)
})

test('prophecy tags keep the source hash even when the model omits or adds one',()=>{
 const doc={_type:'prophecy',topics:['#Warning','Church'],topicsEs:['#Advertencia','Iglesia']}
 for(const [from,to,source,target] of [['en','es','topics','topicsEs'],['es','en','topicsEs','topics']]){
  const plan=translationPlan(doc,from,to)
  assert.deepEqual(plan.groups.flat().map(item=>item.text),doc[source].map(tag=>tag.replace(/^#/,'')))
  for(const first of [doc[target][0].slice(1),doc[target][0]]){
   assert.deepEqual(translatedFields(plan,{'0':first,'1':'#'+doc[target][1]}),[{path:[target],value:doc[target]}])
  }
  assert.throws(()=>translatedFields(plan,{'0':'#','1':'Church'}),/Incomplete translation/)
 }
})

test('prophecy tags translate in both directions and retain their order',()=>{
 const doc={_type:'prophecy',topics:['Church','Warning'],topicsEs:['Iglesia','Advertencia']}
 for(const [from,to,expected] of [['en','es','topicsEs'],['es','en','topics']]) {
  const plan=translationPlan(doc,from,to)
  assert.equal(plan.fields.length,1)
  const fields=translatedFields(plan,{'0':'First','1':'Second'})
  assert.deepEqual(fields,[{path:[expected],value:['First','Second']}])
  assert.deepEqual(doc.topics,['Church','Warning'])
 }
})
