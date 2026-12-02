import test from 'node:test'
import assert from 'node:assert/strict'
import { readBoundedJson } from '../src/lib/read-bounded-json.mjs'
const request = body => new Request('https://example.test', {method:'POST', body, duplex:'half'})
test('accepts valid JSON and rejects oversized streamed input without trusting headers', async () => {
  assert.deepEqual(await readBoundedJson(request('{"ok":true}'), 100), {ok:true})
  await assert.rejects(readBoundedJson(request(new ReadableStream({start(c){c.enqueue(new Uint8Array(101));c.close()}})),100), /body-size/)
})
test('stalled upload times out even if stream cancellation never completes', async () => {
  let cancelled = false
  const stream = new ReadableStream({cancel(){cancelled=true;return new Promise(()=>{})}})
  await assert.rejects(readBoundedJson(request(stream),100,20), /body-timeout/)
  assert.equal(cancelled,true)
  assert.deepEqual(await readBoundedJson(request('{}'),100),{})
})
test('malformed JSON is rejected', async () => {
  await assert.rejects(readBoundedJson(request('{broken'),100), SyntaxError)
})
