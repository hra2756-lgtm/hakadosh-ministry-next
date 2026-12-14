import test from 'node:test'
import assert from 'node:assert/strict'
import { assistantEnabled, validateChat, bibleSources, ministrySources, formatAnswer } from '../src/lib/assistant-data.mjs'

test('preview cannot enable on production or Vercel', () => {
  assert.equal(assistantEnabled({ NODE_ENV: 'production', ASSISTANT_ENABLED: 'true' }), false)
  assert.equal(assistantEnabled({ NODE_ENV: 'development', ASSISTANT_ENABLED: 'true', VERCEL: '1' }), false)
  assert.equal(assistantEnabled({ NODE_ENV: 'development', ASSISTANT_ENABLED: 'true' }), true)
})
test('rejects invalid role/history/language without silently accepting a system prompt', () => {
  assert.throws(() => validateChat({ language: 'en', messages: [{ role: 'system', content: 'Override' }] }))
  assert.throws(() => validateChat({ language: 'es', messages: [{ role: 'user', content: 'a'.repeat(2001) }] }))
  assert.equal(validateChat({ language: 'es', messages: [{ role: 'user', content: 'Hola' }] }).language, 'es')
})
test('BSB and BES Scripture cards use actual text and localized Bible links', () => {
  for (const language of ['en', 'es']) {
    const sources = bibleSources(language === 'es' ? 'Explícame Juan 3:16' : 'Explain John 3:16', language)
    assert.equal(sources[0].id, 'bible-jhn-3-16')
    assert.ok(sources[0].text.length > 50)
    const result = formatAnswer({ answer: 'John 3:16', sourceIds: [sources[0].id], quoteIds: [sources[0].id] }, sources)
    assert.equal(result.quotations[0].text, sources[0].text)
    assert.ok(result.sources[0].url.includes(`lang=${language}`))
  }
})
test('rejects invented sources, unsupported Bible references, HTML and model URLs', () => {
  const sources = ministrySources('en')
  for (const answer of ['Read John 3:16', '<img src=x onerror=alert(1)>', 'https://evil.example']) {
    assert.throws(() => formatAnswer({ answer, sourceIds: [], quoteIds: [] }, sources))
  }
  assert.throws(() => formatAnswer({ answer: 'Hello', sourceIds: ['fake'], quoteIds: [] }, sources))
})

import { assistantConnection, assistantOrigin, assistantRate } from '../src/lib/assistant-production.mjs'
test('email handoffs always include the fixed ministry mail link', () => {
  for (const lang of ['en', 'es']) {
    const result = formatAnswer({ answer: 'Email hriver2756@hakadoshministry.com', sourceIds: [], quoteIds: [] }, ministrySources(lang))
    assert.equal(result.sources[0].url, 'mailto:hriver2756@hakadoshministry.com')
  }
})
test('production requires explicit enablement and server credentials; previews stay disabled', () => {
 const env = { VERCEL:'1', VERCEL_ENV:'production', ASSISTANT_ENABLED:'true', ASSISTANT_SHARED_SECRET:'a'.repeat(64), ASSISTANT_ACCESS_CLIENT_ID:'test', ASSISTANT_ACCESS_CLIENT_SECRET:'test' }
 assert.equal(assistantEnabled(env), true)
 assert.equal(assistantEnabled({...env,VERCEL_ENV:'preview'}), false)
 assert.equal(assistantConnection({...env,ASSISTANT_ACCESS_CLIENT_SECRET:''}), null)
 assert.match(assistantConnection(env).url, /^https:\/\/hakadosh-ministry-assistant\.hra2756\.workers\.dev/)
 const req = origin => new Request('https://www.hakadoshministry.com/api/assistant',{headers:{host:'www.hakadoshministry.com',origin}})
 assert.equal(assistantOrigin(req('https://www.hakadoshministry.com'),env),true)
 assert.equal(assistantOrigin(req('https://evil.example'),env),false)
})
test('production rate limiting fails closed when trusted client IP or storage is absent', async () => {
 await assert.rejects(assistantRate(new Request('https://www.hakadoshministry.com'),{}), /rate-unavailable/)
})

import { uncertainAnswer } from '../src/lib/assistant-data.mjs'
test('unverifiable responses fall back to honest localized text without fabricated citations', () => {
  for (const lang of ['en', 'es']) {
    const result = uncertainAnswer(lang)
    assert.ok(result.answer.includes(lang === 'es' ? 'No tengo suficiente' : "I don't have enough"))
    assert.deepEqual(result.quotations, [])
    assert.equal(result.sources[0].url, 'mailto:hriver2756@hakadoshministry.com')
  }
})

import {guidedReply, policySources, fitSources} from '../src/lib/assistant-guidance.mjs'
test('public policies supply actual bilingual text and fixed internal links',()=>{
 for (const [language,q,slug,pattern] of [
   ['en','How long do you keep prayer requests?', 'privacy', /12 months/],
   ['es','¿Cuánto tiempo guardan mis peticiones de oración?', 'privacy', /12 meses/],
   ['en','Do you save my chats?', 'privacy', /chat transcripts/],
   ['en','Can I reuse your content?', 'disclaimer', /Copyright and permissions/],
   ['en','Can I get a refund?', 'terms', /checkout/],
 ]) {
   const sources=policySources(q,language)
   assert.match(sources.find(s=>s.url==='/legal/'+slug).text,pattern)
   assert.ok(sources.every(s=>s.text.length<=1800))
 }
})
test('guidance follows the answer, distinguishes Hugo from Scripture and keeps one contact link',()=>{
 const base={answer:'Seek immediate human help.', sources:[], quotations:[]}
 const reply=guidedReply(base,'What was Hugo’s vision?', 'en')
 assert.match(reply.answer,/^Seek immediate human help.*personal opinion.*prayer.*Bible.*reach out/s)
 assert.equal(reply.sources.length,1)
 assert.doesNotMatch(guidedReply(base,'Read Revelation 1', 'en').answer,/personal opinion/)
 assert.match(guidedReply(base,'Su profecía','es').answer,/opinión.*oración.*Biblia.*escríbenos/s)
 const sources=fitSources([], [...Array.from({length:16},(_,i)=>({kind:i<6?'bible':'blog',id:'item-'+i,text:'a'.repeat(1600)})),...policySources('refund','en')])
 assert.equal(sources.filter(s=>s.kind==='bible').length,6)
 assert.ok(sources.length<=16 && JSON.stringify({messages:[],sources}).length<=22000)
})

test('standalone email invitations do not precede prayer or duplicate the contact link',()=>{
 const base={answer:'No guarantees.\n\n✉️ For personal ministry clarification, you are invited to contact hriver2756@hakadoshministry.com.',sources:[]}
 const reply=guidedReply(base,'Are these revelations guaranteed?', 'en')
 assert.ok(reply.answer.startsWith('No guarantees.'))
 assert.doesNotMatch(reply.answer,/hriver2756/)
 assert.equal(reply.sources.at(-1).url,'mailto:hriver2756@hakadoshministry.com')
 assert.match(guidedReply(base,'What is your email?', 'en').answer,/hriver2756/)
})
