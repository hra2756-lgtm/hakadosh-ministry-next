import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {validateChat} from '../src/lib/assistant-data.mjs'

const client = readFileSync(new URL('../public/ministry-chat.js', import.meta.url), 'utf8')
const idleMs = 30 * 60 * 1000
const example = {
  answer: 'Be encouraged.',
  quotations: [{title:'John 3:16', text:'A verse', url:'/gospel/open?q=John+3%3A16'}],
  sources: [{title:'Privacy',url:'/legal/privacy'}],
}

// Drive the shipped script with a fake clock, browser events and no network.
function page(storage = new Map(), language = 'en') {
  const controls = new Map()
  function node(tag) {
    const events = new Map()
    return {
      tag, children: [], dataset: {language},
      addEventListener(name, fn) { events.set(name, fn) },
      fire(name, event = {}) { return events.get(name)(event) },
      append(...items) { this.children.push(...items) },
      replaceChildren() { this.children = [] },
      get firstElementChild() { return {remove: () => this.children.shift()} },
      querySelector: control, querySelectorAll: () => [],
      focus() {}, setAttribute() {}, showModal() { this.open = true }, close() { this.open = false },
    }
  }
  function control(selector) {
    if (!controls.has(selector)) controls.set(selector, node(selector))
    return controls.get(selector)
  }
  const requests = []
  let now = 1000, timer, response
  const document = Object.assign(node('document'), {createElement:node})
  const window = node('window')
  runInNewContext(client, {
    document, window, URL, TextEncoder, AbortController, location:{origin:'https://example.org'},
    sessionStorage: {
      getItem:key=>storage.get(key), setItem:(key, value)=>storage.set(key,value), removeItem:key=>storage.delete(key),
    },
    Date:{now:()=>now},
    setTimeout(fn, delay) { timer = {fn, deadline:now+delay} },
    clearTimeout() { timer = undefined },
    async fetch(url, {body}) {
      requests.push(JSON.parse(body))
      const result = await response
      return {ok:!!result, json:async()=>result || {error:'busy'}}
    },
  })
  return {
    storage, requests, window, document, control,
    get log() { return control('.chat-messages').children },
    open:()=>control('.chat-launch').fire('click'),
    clear:()=>control('.chat-clear').fire('click'),
    send(text, reply=example) {
      response = reply
      control('textarea').value = text
      control('textarea').fire('input')
      return control('form').fire('submit',{preventDefault(){}})
    },
    advance(ms, suspended=false) {
      now += ms
      if (!suspended && timer && now >= timer.deadline) timer.fn()
    },
  }
}

test('25 pairs survive navigation with links, but only 3 pairs go to the next request',async()=>{
  const first = page()
  first.open()
  for(let i=1;i<=26;i++) await first.send('Q'+i)
  assert.equal(first.log.length,50)
  first.window.fire('pagehide')
  const second = page(first.storage,'es')
  second.open()
  assert.equal(second.log.length,50)
  assert.equal(second.log[0].children[1].textContent,'Q2')
  assert.equal(second.log[1].children[0].textContent,'Asistente IA')
  assert.equal(second.log[1].children[2].children[0].textContent,'A verse')
  assert.equal(second.log[1].children[3].children[0].href,'https://example.org/legal/privacy')
  assert.equal(second.requests.length,0)
  await second.send('¿Y después?')
  const {messages, language} = validateChat(second.requests[0])
  assert.equal(language,'es')
  assert.deepEqual(messages.map(m=>m.content),['Q24',example.answer,'Q25',example.answer,'Q26',example.answer,'¿Y después?'])
  second.clear()
  assert.equal(second.storage.size,0)
  first.window.fire('pageshow',{persisted:true})
  first.open()
  assert.equal(first.log.length,0)
  await second.send('New')
  assert.equal(second.requests[1].messages.length,1)
})

test('idle, suspended, and reloaded sessions expire even without another question',async()=>{
  for(const event of ['timer','visibilitychange','reload']){
    const chat=page()
    await chat.send('Question')
    chat.advance(idleMs-1)
    assert.equal(chat.storage.size,1)
    chat.advance(1,event!=='timer')
    if(event==='visibilitychange') chat.document.fire(event)
    if(event==='reload') {
      chat.window.fire('pagehide')
      const fresh=page(chat.storage)
      fresh.open()
      assert.equal(fresh.log.length,0)
    }
    assert.equal(chat.log.length,0)
    assert.equal(chat.storage.size,0)
  }
  const chat=page()
  await chat.send('Question')
  const saved=new Map(chat.storage)
  chat.advance(idleMs-1000)
  chat.control('textarea').value='unsent text'
  chat.control('textarea').fire('input')
  chat.advance(1001)
  assert.equal(chat.log.length,2)
  assert.ok(![...chat.storage.values()][0].includes('unsent text'))
  const reopened=page(saved)
  reopened.advance(idleMs)
  reopened.open()
  assert.equal(reopened.log.length,0)
})

test('failed and interrupted requests are never restored or sent as context',async()=>{
  const chat=page()
  await chat.send('failed',null)
  await chat.send('success')
  assert.equal(chat.requests[1].messages.length,1)
  let finish
  const pending=chat.send('interrupted',new Promise(resolve=>{finish=resolve}))
  chat.clear()
  finish(example)
  await pending
  assert.equal(chat.log.length,0)
  assert.equal(chat.storage.size,0)
})

test('blocked storage falls back to page memory and unsafe restored links stay inert',async()=>{
  const blocked=page(null)
  await blocked.send('Question')
  await blocked.send('Again')
  assert.equal(blocked.requests[1].messages.length,3)
  const chat=page()
  await chat.send('Question')
  const [key,value]=[...chat.storage][0]
  chat.storage.set(key,value.replace('/legal/privacy','javascript:alert(1)'))
  const fresh=page(chat.storage)
  fresh.open()
  assert.equal(fresh.log[1].children[3].children[0].tag,'span')
  for(const invalid of ['{','null',value.replace('Question',''),value.replace('"expiresAt":1801000','"expiresAt":900')]){
    chat.storage.set(key,invalid)
    const bad=page(chat.storage)
    bad.open()
    assert.equal(bad.log.length,0)
    assert.equal(chat.storage.size,0)
  }
})
