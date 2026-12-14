import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeProphecies} from '../src/lib/prophecy-data.mjs'
import {filterArchive,archiveFilters} from '../src/lib/prophecy-archive.mjs'
import {plainToBlocks,prophecyBlocks,blocksText} from '../src/lib/prophecy-richtext.mjs'
const record={_id:'one',slug:'one',title:{en:'One'},message:{en:'Original message'},sharedAt:'2026-12-07',topics:['church','nations'],type:'vision',workflow:'followUp',status:'reviewing',followUps:[{date:'2026-12-07T16:30:00Z',note:{es:'Seguimiento especial'}}],evidence:[{url:'javascript:alert(1)'},{url:'https://example.org/article',title:{en:'Article'}}]}
test('rich prophecy content preserves legacy paragraphs and supports search without leaking old text',()=>{
 const old='First paragraph.\n\nSecond paragraph.\nAnother line.'
 assert.equal(blocksText(plainToBlocks(old)),old)
 assert.deepEqual(prophecyBlocks({message:{en:old},messageRich:{en:[]}},'en'),[])
 const blocks=plainToBlocks('Formatted revelation');blocks[0].children[0].marks=['strong','highlight']
 const [r]=normalizeProphecies([{...record,messageRich:{en:blocks}}])
 assert.equal(r.message[0],'Formatted revelation')
 assert.deepEqual(r.messageBlocks[0],blocks)
 assert.equal(filterArchive([r],archiveFilters({q:'Formatted'})).length,1)
 assert.equal(filterArchive([r],archiveFilters({q:'Original message'})).length,0)
})
test('bilingual tags share filter keys and remain searchable in both languages',()=>{
 const records=normalizeProphecies([{...record,topics:['#Church','Warning'],topicsEs:['#Iglesia','Advertencia']}])
 assert.deepEqual(records[0].tagPairs,[{key:'church',en:'Church',es:'Iglesia'},{key:'warning',en:'Warning',es:'Advertencia'}])
 for(const topic of ['church','iglesia','warning','advertencia'])assert.equal(filterArchive(records,archiveFilters({topic})).length,1)
 assert.equal(filterArchive(records,archiveFilters({q:'Advertencia'})).length,1)
 assert.equal(normalizeProphecies([{...record,topicsEs:[]}])[0].tagPairs[0].es,'church')
})
test('source links use each language, preserve old URLs and reject unsafe links',()=>{
 const [r]=normalizeProphecies([{...record,evidence:[{links:{en:'https://example.org/en',es:'https://example.org/es'}},{url:'https://example.org/shared'},{links:{en:'javascript:alert(1)',es:'https://example.org/es'}}]}])
 assert.equal(r.evidenceLinks[0].links.es,'https://example.org/es')
 assert.equal(r.evidenceLinks[0].links.en,'https://example.org/en')
 assert.equal(r.evidenceLinks[1].links.es,'https://example.org/shared')
 assert.equal(r.evidenceLinks[2].links.en,'https://example.org/es')
})
test('related blog posts exclude drafts, deleted references and incomplete posts',()=>{
 const post={_id:'post1',_type:'post',slug:'my-post',title:{en:'My post',es:'Mi publicación'},publishedAt:'2026-12-07',hasBody:1}
 const [r]=normalizeProphecies([{...record,relatedPosts:[post,null,{...post,_id:'drafts.secret'},{...post,hasBody:0},{...post,slug:'../bad'}]}])
 assert.deepEqual(r.relatedPosts,[{id:'post1',slug:'my-post',title:['My post','Mi publicación']}])
})
test('normalization excludes drafts and invalid URLs and keeps bilingual content',()=>{
 const records=normalizeProphecies([record,{...record,_id:'drafts.hidden',slug:'hidden'}])
 assert.equal(records.length,1);assert.equal(records[0].evidence,1)
 assert.deepEqual(records[0].message,['Original message','Original message'])
 assert.equal(records[0].followUps[0].date,'2026-12-07T16:30:00Z')
})
test('linked entries resolve in both directions, exclude unpublished and self links',()=>{
 const records=normalizeProphecies([{...record,linkedIds:['two','drafts.secret','one']},{...record,_id:'two',slug:'two'}])
 assert.deepEqual(records[0].linked.map(r=>r.id),['two'])
 assert.deepEqual(records[1].linked.map(r=>r.id),['one'])
})
test('secondary topic, workflow and follow-up text are searchable together',()=>{
 const records=normalizeProphecies([record])
 assert.equal(filterArchive(records,archiveFilters({topic:'nations',workflow:'followUp',q:'especial'})).length,1)
 assert.equal(filterArchive(records,archiveFilters({workflow:'closed'})).length,0)
})

test('attachment headings use the bilingual kind and preserve publisher overrides',()=>{
 const [r]=normalizeProphecies([{...record,evidence:[{url:'https://example.org',kind:'article',title:{en:'Legacy'},publisher:'Example'}]}])
 assert.deepEqual(r.evidenceLinks[0].title,['Article','Artículo'])
 assert.equal(r.evidenceLinks[0].publisher,'Example')
})
