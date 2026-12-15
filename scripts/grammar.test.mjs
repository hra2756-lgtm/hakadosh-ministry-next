import test from 'node:test'
import assert from 'node:assert/strict'
import {grammarRows,matchIssues,correction} from '../studio/lib/grammar.mjs'
import {reviewGrammar} from '../studio/lib/grammar-server.mjs'

const span=(_key,text,marks=[])=>({_type:'span',_key,text,marks})
const block={_type:'block',_key:'b',children:[span('s','God have '),span('t','give us hope.',['strong'])]}
const doc={_type:'post',body:{en:[block,{...block,style:'blockquote'}]},title:{es:'Los niños juega.'}}
const issue=(original,replacement,index=0)=>({original,replacement,index})

test('bilingual review keeps marks, keys, remaining offsets and original content',()=>{
  const rows=grammarRows(doc)
  assert.deepEqual(rows.map(r=>r.text),['God have give us hope.','Los niños juega.'])
  const issues=matchIssues(rows,[issue('have','has'),issue('give','given'),issue('juega','juegan',1)])
  const a=correction({rows,issues},issues[0])
  assert.deepEqual(a.path,['body','en',{_key:'b'},'children',{_key:'s'},'text'])
  assert.equal(a.value,'God has ')
  const next=structuredClone(doc)
  next.body.en[0].children[0].text=a.value
  assert.deepEqual(grammarRows(next),a.review.rows)
  assert.notDeepEqual(grammarRows(doc),a.review.rows)
  assert.equal(correction(a.review,a.review.issues[0]).value,'given us hope.')
  assert.equal(correction(a.review,a.review.issues[1]).value,'Los niños juegan.')
})

test('ambiguous, protected and cross-format matches cannot change the draft',()=>{
  const rows=grammarRows({_type:'post',title:{en:'Word Word #Hope John 3:16 “pray” https://example.org'},body:doc.body})
  assert.deepEqual(matchIssues(rows,[...['Word','Hope','3:16','pray','example','unknown'].map(x=>issue(x,'edit')),issue('have give','edit',1)]),[])
})
test('prophecy review includes follow-ups and excludes tags and inline quotes',()=>{
  const rows=grammarRows({_type:'prophecy',topics:['#Hope'],messageRich:{en:[{...block,children:[span('q','quoted',['inlineQuote'])]}]},followUps:[{_key:'f',note:{es:'Texto'}}]})
  assert.deepEqual(rows.map(r=>r.parts[0].path),[['followUps',{_key:'f'},'note','es']])
})
test('reject malformed output and incomplete responses without edits',async()=>{
  const payload={rows:[{lang:'en',text:'God have'}]}
  await assert.rejects(reviewGrammar({rows:[]}),/length/)
  for(const content of ['invalid','{"issues":[{}]}']){
    await assert.rejects(reviewGrammar(payload,undefined,async(url,options)=>{
      if(url.endsWith('/models'))return Response.json({data:[{id:'qwen3.5-9b'}]})
      assert.equal(url,'http://127.0.0.1:1234/v1/chat/completions')
      assert.equal(JSON.parse(options.body).store,false)
      return Response.json({choices:[{finish_reason:'stop',message:{content}}]})
    }),/Incomplete/)
  }
})
