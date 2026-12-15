import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewGrammar} from '../studio/lib/grammar-server.mjs'
import {translatePayload} from '../studio/lib/local-translation-server.mjs'
import {textChunks,chunkLimit} from '../studio/lib/text-chunks.mjs'
import {matchIssues} from '../studio/lib/grammar.mjs'

test('grammar does not offer multi-sentence rewrites',()=>{
  const text='We met today. We met yesterday.'
  assert.deepEqual(matchIssues([{text,parts:[{start:0,text}]}],[{index:0,original:text,replacement:'We met last week.'}]),[])
})

function mock(answer){
  return async(url,opts)=>{
    if(url.endsWith('/models'))return Response.json({data:[{id:'qwen3.5-9b'}]})
    const request=JSON.parse(opts.body)
    const format=request.response_format.json_schema
    const content=format.name==='verify_translation'?{verdict:'faithful'}:
      answer(request.messages[1].content)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(content)}}]})
  }
}

test('long Spanish paragraphs and sentences reassemble without changed separators',async()=>{
  const text='  '+('La oración nos da paz.  ').repeat(80)+'\r\n'+'esperanza '.repeat(180)
  const pieces=textChunks(text,'es')
  assert.equal(pieces.join(''),text)
  assert.ok(pieces.every(p=>p.length<=chunkLimit))
  let calls=0
  const result=await translatePayload({from:'es',to:'en',groups:[[{id:'0',text}]]},undefined,mock(input=>{
    calls++
    const batch=JSON.parse(input).targets
    assert.ok((calls===1?batch:batch.slice(1)).reduce((n,item)=>n+item.text.length,0)<=chunkLimit)
    return Object.fromEntries(batch.map(item=>[item.id,item.text]))
  }))
  assert.equal(result.translations[0],text)
  assert.ok(calls>3)
})

test('a grammar failure in paragraph five keeps valid suggestions and marks the gap',async()=>{
  const rows=['We is ready.','Two.','Three.','Four.','Five.','Six.'].map(text=>({lang:'en',text}))
  const seen=[]
  const result=await reviewGrammar({rows},undefined,mock(text=>{
    seen.push(text)
    if(text==='Five.')return {}
    return {issues:text==='We is ready.'?[{original:'We is',replacement:'We are',reason:'Agreement',category:'grammar'}]:[]}
  }))
  assert.deepEqual(result.incomplete,[5])
  assert.equal(result.issues[0].index,0)
  assert.deepEqual(seen,['We is ready.','Two.','Three.','Four.','Five.','Five.','Six.'])
})

test('only retry the affected section, using smaller pieces',async()=>{
  const text='One sentence. Another sentence. '.repeat(12)
  const seen=[]
  const result=await reviewGrammar({rows:[{text,lang:'en'}]},undefined,mock(piece=>{
    seen.push(piece.startsWith('{')?JSON.parse(piece).target:piece)
    return piece===text?{}:{issues:[]}
  }))
  assert.equal(seen.slice(1).join(''),text)
  assert.ok(seen.length>=3)
  assert.deepEqual(result.incomplete,[])
})
