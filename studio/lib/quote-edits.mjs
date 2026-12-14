// Shift+Enter and pasted text can place several visible lines in a single block.
// Only split at the two outside boundaries. Leave interior breaks and marks intact.
function fragment(block, from, to, keyGenerator) {
  let offset = 0
  const children = []
  for (const span of block.children) {
    const text = span.text.slice(Math.max(0, from - offset), Math.max(0, to - offset))
    if (text) children.push({...span, text})
    offset += span.text.length
  }
  if (!children.length) children.push({...block.children[0], text: '', marks: []})
  // New siblings need their own span keys in case the author rejoins the paragraphs.
  if (keyGenerator) for (const child of children) child._key = keyGenerator()
  const marks = new Set(children.flatMap(span => span.marks || []))
  return {...block, _key: keyGenerator ? keyGenerator() : block._key, children,
    markDefs: (block.markDefs || []).filter(def => marks.has(def._key))}
}

function point(block, offset) {
  for (const span of block.children) {
    if (offset <= span.text.length) {
      return {path: [{_key: block._key}, 'children', {_key: span._key}], offset}
    }
    offset -= span.text.length
  }
}

export function quoteEdits(blocks, {start, end}, style, keyGenerator) {
  if (!blocks.length || blocks[0]._key !== start.path[0]._key || blocks.at(-1)._key !== end.path[0]._key) return false
  const collapsed = blocks.length === 1 && start.offset === end.offset
  const edits = []
  let custom = false, first, last
  for (const block of blocks) {
    if (block.children.some(child => child._type !== 'span')) return false
    const text = block.children.map(span => span.text).join('')
    const at = [{_key: block._key}]
    let from = block === blocks[0] ? start.offset : 0
    let to = block === blocks.at(-1) ? end.offset : text.length
    if (!collapsed) {
      // A drag ending at the first character of the next paragraph excludes it.
      while (from < to && /[\r\n]/.test(text[from])) from++
      while (to > from && /[\r\n]/.test(text[to - 1])) to--
      if (from === to) { custom = true; continue }
    }
    const left = text.slice(0, from).lastIndexOf('\n') + 1
    const next = text.indexOf('\n', to)
    const right = next < 0 ? text.length : next - Number(text[next - 1] === '\r')
    let selected = block
    if (block.style !== style && (left || next >= 0)) {
      custom = true
      if (left) {
        const before = left - 1 - Number(text[left - 2] === '\r')
        edits.push({type: 'insert', at, position: 'before', value: fragment(block, 0, before, keyGenerator)})
      }
      if (next >= 0) {
        edits.push({type: 'insert', at, position: 'after', value: fragment(block, next + 1, text.length, keyGenerator)})
      }
      selected = {...fragment(block, left, right), style}
      edits.push({type: 'set', at, value: selected})
      from -= left
      to -= left
    } else if (block.style !== style) {
      edits.push({type: 'block.set', at, props: {style}})
    }
    first ??= point(selected, from)
    last = point(selected, to)
  }
  // Let the native editor handle ordinary paragraph selections.
  return custom ? {edits, start: first, end: last} : false
}
