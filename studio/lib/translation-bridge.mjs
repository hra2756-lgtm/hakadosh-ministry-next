import {createServer} from 'node:http'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {translatePayload,validatePayload} from './local-translation-server.mjs'

const origins=new Set(['https://hakadosh-ministry.sanity.studio','https://www.sanity.io','https://sanity.io'])
export function bridgeRequestAllowed(req){
  return req.socket.remoteAddress==='127.0.0.1'&&req.headers.host==='127.0.0.1:3334'&&origins.has(req.headers.origin)
}
export function createTranslationBridge({translate=translatePayload,token=randomBytes(32).toString('hex')}={}){
  let busy=false
  return createServer(async(req,res)=>{
    const send=(status,data)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}}
    if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!=='127.0.0.1:3334')return send(403,{error:'Local access only.'})
    // Pairing secret is visible only in a top-level local page, never via CORS.
    if(req.url==='/'&&req.method==='GET'&&req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
      return res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Local translation pairing</title><h1>Connect your Sanity Studio</h1><p>Copy this private pairing key into the Local AI connection field in your ministry Studio. Do not share it. It changes when this helper restarts.</p><p><code>${token}</code></p><p>Keep this helper and LM Studio running on this PC. Close this page after copying.</p></html>`)
    }
    if(req.url!=='/translate'||!bridgeRequestAllowed(req))return send(403,{error:'Studio origin not allowed.'})
    res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
    res.setHeader('Vary','Origin')
    if(req.method==='OPTIONS'){
      const headers=(req.headers['access-control-request-headers']||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
      if(req.headers['access-control-request-method']!=='POST'||headers.some(h=>!['content-type','x-translation-key'].includes(h)))return send(403,{error:'Request not allowed.'})
      res.setHeader('Access-Control-Allow-Methods','POST');res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Translation-Key');res.setHeader('Access-Control-Allow-Private-Network','true');res.writeHead(204);return res.end()
    }
    const key=req.headers['x-translation-key']
    if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json'||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||key.length!==token.length||!timingSafeEqual(Buffer.from(key),Buffer.from(token)))return send(403,{error:'Pair this Studio with your local helper first. / Conecta este Studio con el asistente local.'})
    if(busy)return send(429,{error:'A translation is already running. Please wait.'})
    busy=true
    const controller=new AbortController(),timer=setTimeout(()=>{controller.abort();send(408,{error:'Translation timed out.'});req.destroy()},600000)
    const cancel=()=>{if(!res.writableEnded)controller.abort()};res.on('close',cancel)
    try{
      let bytes=0;const chunks=[]
      for await(const chunk of req){bytes+=chunk.length;if(bytes>240000){send(413,{error:'Translation request too large.'});req.destroy();return}chunks.push(chunk)}
      const payload=validatePayload(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      send(200,await translate(payload,controller.signal))
    }catch(error){send(400,{error:controller.signal.aborted?'Translation cancelled. Nothing was changed.':error.message})}
    finally{clearTimeout(timer);res.off('close',cancel);busy=false}
  })
}
