import test from 'node:test'
import assert from 'node:assert/strict'
import {quoteEdits} from '../studio/lib/quote-edits.mjs'

const span = (text, key, marks = []) => ({_type:'span', _key:key, text, marks})
const block = (text, key = 'b') => ({
  _type:'block', _key:key, children:[span(text, key+'s')], markDefs:[], style:'normal',
})
function format(blocks, from, to, style = 'blockquote') {
  let id = 0
  return quoteEdits(blocks, {
    start:{path:[{_key:blocks[0]._key}], offset:from},
    end:{path:[{_key:blocks.at(-1)._key}], offset:to},
  }, style, () => 'key'+id++)
}

test('quotes only the touched lines in pasted text, even with a trailing line break', () => {
  const input = block('Inicio\r\nUno\r\nDos\r\nFin')
  const {edits, start, end} = format([input], 9, 18)
  const [before, after, selected] = edits.map(edit => edit.value)
  assert.deepEqual([before, selected, after].map(b => [b.style, b.children[0].text]), [
    ['normal','Inicio'], ['blockquote','Uno\r\nDos'], ['normal','Fin'],
  ])
  assert.equal(start.offset, 1)
  assert.equal(end.offset, 8)
  assert.equal(new Set([before, selected, after].map(b=>b.children[0]._key)).size, 3)
  assert.equal(input.children[0].text, 'Inicio\r\nUno\r\nDos\r\nFin')
})

test('only the selected paragraph keeps its link, highlight and bold marks', () => {
  const input = block('')
  input.children = [span('Intro\n','s1'), span('Faith','s2',['link1','strong']), span(' and hope\nEnd','s3',['highlight'])]
  input.markDefs = [{_type:'link',_key:'link1',href:'https://example.org'}]
  const [before, after, selected] = format([input], 6, 20).edits.map(edit=>edit.value)
  assert.deepEqual(selected.children,[input.children[1],span(' and hope','s3',['highlight'])])
  assert.deepEqual(selected.markDefs,input.markDefs)
  assert.deepEqual(before.markDefs,[])
  assert.deepEqual(after.markDefs,[])
  assert.deepEqual(after.children[0].marks,['highlight'])
})

test('an endpoint at offset zero does not quote the next paragraph', () => {
  const blocks = [block('First'), block('Second','c'), block('Third','d')]
  assert.deepEqual(format(blocks,0,0).edits.map(edit=>edit.at[0]._key),['b','c'])
  assert.equal(format(blocks,0,5),false) // native selection is already correct
})

test('Paragraph can remove the quote from just the line containing the caret', () => {
  const input = {...block('First\nSecond\nThird'), style:'blockquote'}
  const {edits} = format([input],8,8,'normal')
  assert.deepEqual(edits.map(edit=>edit.value.style),['blockquote','blockquote','normal'])
  assert.equal(edits.at(-1).value.children[0].text,'Second')
})
