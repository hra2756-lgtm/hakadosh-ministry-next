import test from 'node:test'
import assert from 'node:assert/strict'
import { postScriptureQuotations, findScriptureLinks } from '../src/lib/scripture-links.mjs'
const block = (...texts) => ({ _type: 'block', children: texts.map(text => ({ _type: 'span', text, marks: ['strong'] })) })
test('English pasted post with soft breaks and split reference expands only its final section', () => {
  const posts = [block('Story: John 3:16\n\nScript', 'ures: \n\n2', ' Kings 4: 1-7\n\nMatthew 6:8')]
  const quotes = postScriptureQuotations(posts)
  assert.deepEqual(quotes.map(q => q.rows.length), [7, 1])
  assert.equal(quotes[0].rows[0].book, '2KI')
  assert.equal(findScriptureLinks('Story: John 3:16').length, 1)
})
test('Spanish separate blocks, casing, duplicate references and strict heading boundary', () => {
  const quotes = postScriptureQuotations([block('Juan 3:16'), block(' ESCRITURAS: '), block('2 Reyes 4:1-7'), block('Mateo 6:8'), block('Mateo 6:8')], 'es')
  assert.deepEqual(quotes.map(q => q.rows.length), [7, 1])
  for (const heading of ['Escrituras', 'Other heading:']) assert.deepEqual(postScriptureQuotations([block(heading), block('Juan 3:16')], 'es'), [])
  assert.deepEqual(postScriptureQuotations([block('Scriptures: Psalm 91; John 99:1')]), [])
})

import { inlineScriptureBlocks } from '../src/lib/scripture-links.mjs'
test('quotes immediately follow each reference, preserving split-span formatting', () => {
 const out=inlineScriptureBlocks([block('Story John 3:16\nScript','ures:\nJohn 3:16\nPsalm 23:1-2')])
 assert.equal(out.filter(b=>b.scriptureQuote).length,2)
 assert.match(out[0].children.map(c=>c.text).join(''),/John 3:16$/)
 assert.equal(out[0].scriptureQuote.rows[0].book,'JHN')
 assert.match(out[1].children.map(c=>c.text).join(''),/Psalm 23:1-2$/)
 assert.ok(out[0].children.every(c=>c.marks.includes('strong')))
 for(const title of ['Scriptures','Escrituras']) assert.ok(inlineScriptureBlocks([block(title),block('John 3:16')]).every(b=>!b.scriptureQuote))
 assert.ok(inlineScriptureBlocks([block('Scriptures:'),block('Daniel 10:23')]).every(b=>!b.scriptureQuote))
})
test('Spanish list references retain their list metadata and nearby quotes',()=>{
 const out=inlineScriptureBlocks([block('Escrituras:'),{...block('Juan 3:16'),listItem:'bullet'},{...block('Salmo 23:1'),listItem:'bullet'}],'es')
 assert.equal(out[1].listItem,'bullet')
 assert.equal(out[1].scriptureQuote.rows[0].book,'JHN')
 assert.equal(out[2].scriptureQuote.rows[0].book,'PSA')
})


test('colon markers work anywhere in a sentence in both languages',()=>{
 for(const [language,marker,reference] of [['en','Scriptures','John 3:16'],['es','Escrituras','Juan 3:16']]) {
  for(const line of [marker+': read this', 'Let us review '+marker+': today', 'Let us review '+marker+':']) {
   const blocks=[block(reference+' before the marker. '+line+' '+reference)]
   assert.equal(postScriptureQuotations(blocks,language).length,1)
   assert.equal(inlineScriptureBlocks(blocks,language).filter(b=>b.scriptureQuote).length,1)
  }
  for(const line of [marker, 'Not'+marker+':', marker+'Extra:']) assert.equal(postScriptureQuotations([block(line+' '+reference)],language).length,0)
 }
 const split=[block('Let’s Review these Script','ures: Proverbs 8:22-27')]
 assert.equal(inlineScriptureBlocks(split).filter(b=>b.scriptureQuote).length,1)
})
