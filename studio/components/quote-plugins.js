import {createElement as h, Fragment} from 'react'
import {defineBehavior, raise} from '@portabletext/editor/behaviors'
import {BehaviorPlugin} from '@portabletext/editor/plugins'
import {getBlockOffsets, getSelectedTextBlocks} from '@portabletext/editor/selectors'
import {quoteEdits} from '../lib/quote-edits.mjs'

const behaviors = [defineBehavior({
  on: 'style.add',
  guard: ({snapshot, event}) => {
    if (event.style !== 'blockquote' && event.style !== 'normal') return false
    const range = getBlockOffsets(snapshot)
    if (!range) return false
    const blocks = getSelectedTextBlocks(snapshot).map(entry => entry.node)
    if (event.style === 'normal' && !blocks.some(block => block.style === 'blockquote')) return false
    return quoteEdits(blocks, range, event.style, snapshot.context.keyGenerator)
  },
  actions: [({snapshot}, {edits, start, end}) => {
    if (start && end) {
      const at = snapshot.context.selection.backward
        ? {anchor: end, focus: start, backward: true}
        : {anchor: start, focus: end}
      edits.push({type: 'select', at})
    }
    return edits.map(edit => raise(edit))
  }],
})]

export function QuotePlugins(props) {
  return h(Fragment, null, props.renderDefault(props), h(BehaviorPlugin, {behaviors}))
}
