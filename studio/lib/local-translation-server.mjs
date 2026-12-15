import {verifiedTranslation} from './verified-translation.mjs'
// Shared by the local Studio middleware and the paired helper for hosted Studio.
const endpoint='http://127.0.0.1:1234/v1'
const maxBytes=240000
export function validRequest(req) {
  return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&
    ['127.0.0.1:3333','localhost:3333'].includes(req.headers.host)&&
    req.headers.origin===`http://${req.headers.host}`&&req.headers['x-studio-translation']==='1'&&
    req.headers['content-type']?.split(';')[0]==='application/json'&&
    (!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin')
}
export function validatePayload(value) {
  if(!value||!['en','es'].includes(value.from)||!['en','es'].includes(value.to)||value.from===value.to||!Array.isArray(value.groups)||!value.groups.length||value.groups.length>500)throw new Error('Invalid translation request.')
  if(value.continuations!==undefined&&(!Array.isArray(value.continuations)||value.continuations.length!==value.groups.length||
    value.continuations.some(x=>typeof x!=='boolean')))throw Error('Invalid paragraph boundaries.')
  if(value.previous!==undefined&&(!value.previous||typeof value.previous!=='object'||Array.isArray(value.previous)||
    Object.entries(value.previous).some(([key,text])=>!['source','target'].includes(key)||typeof text!=='string'||text.length>200)))throw Error('Invalid paragraph context.')
  const ids=new Set();let size=0
  for(const group of value.groups) {
    if(!Array.isArray(group)||!group.length||group.length>150)throw new Error('Invalid translation paragraph.')
    let paragraph=0
    for(const item of group){
      if(!item||typeof item.id!=='string'||!/^\d{1,5}$/.test(item.id)||ids.has(item.id)||typeof item.text!=='string'||!item.text.trim())throw new Error('Invalid translation text.')
      ids.add(item.id);size+=item.text.length;paragraph+=item.text.length
    }
    if(paragraph>12000)throw new Error('A paragraph is too long. Split it into smaller paragraphs first.')
  }
  if(size>60000||ids.size>2000)throw new Error('This entry is too long for one translation.')
  return value
}
export async function limitedJson(response) {
  if(!response.ok)throw new Error('LM Studio request failed. Check that the local model is loaded and its context is large enough.')
  let content='';const reader=response.body.getReader(),decoder=new TextDecoder()
  try {while(true){const {done,value}=await reader.read();if(done)break;content+=decoder.decode(value,{stream:true});if(content.length>maxBytes)throw new Error('Model response too large.')}content+=decoder.decode()} finally {await reader.cancel()}
  return JSON.parse(content)
}
export async function localModel(signal,fetcher) {
  const headers={'Content-Type':'application/json'}
  // Optional local-server auth stays in the Node process, never in the Studio bundle.
  if(process.env.LOCAL_TRANSLATION_API_KEY)headers.Authorization=`Bearer ${process.env.LOCAL_TRANSLATION_API_KEY}`
  const options={headers,signal,redirect:'error'}
  let models
  try {models=await limitedJson(await fetcher(`${endpoint}/models`,options))}catch {throw new Error('Open LM Studio, load Qwen 3.5 9B, and start its local server on 127.0.0.1:1234. No cloud fallback is used.')}
  const model=models.data?.find(m=>/qwen.*3[._-]?5.*9b/i.test(m.id))?.id
  if(!model)throw new Error('Qwen 3.5 9B is not available in LM Studio. Load that model and try again.')
  return {options,model}
}

export async function translatePayload(payload,signal,fetcher=fetch) {
  validatePayload(payload)
  const {options,model}=await localModel(signal,fetcher)
  async function send(name,schema,system,data,limit){
    signal?.throwIfAborted()
    const result=await limitedJson(await fetcher(endpoint+'/chat/completions',{
      ...options,method:'POST',body:JSON.stringify({
        model,temperature:0,max_tokens:limit,stream:false,reasoning_effort:'none',store:false,
        messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(data)}],
        response_format:{type:'json_schema',json_schema:{name,strict:true,schema}},
      }),
    }))
    signal?.throwIfAborted()
    const choice=result?.choices?.[0]
    if(result?.choices?.length!==1||choice?.finish_reason!=='stop'||choice.message?.tool_calls?.length||
      choice.message?.function_call||choice.message?.refusal||result.usage?.completion_tokens>=limit){
      throw Error('The model did not finish the translation or accuracy check. Nothing was changed.')
    }
    try{return JSON.parse(choice.message?.content)}catch{return null}
  }
  return {model,...await verifiedTranslation(payload,send)}
}

export function localTranslationPlugin() {
  let busy=false
  return {name:'ministry-local-translation',apply:'serve',configureServer(server){
    server.middlewares.use(async(req,res,next)=>{
      if(!['/__local-translation','/__local-grammar'].includes(req.url))return next()
      const send=(status,value)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}}
      if(req.method!=='POST'||!validRequest(req))return send(403,{error:'Local Studio access only.'})
      if(busy)return send(429,{error:'A translation is already running. Please wait.'})
      busy=true
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),600000)
      const cancel=()=>{if(!res.writableEnded)controller.abort()};res.on('close',cancel)
      try {
        let bytes=0;const chunks=[]
        for await(const chunk of req){bytes+=chunk.length;if(bytes>maxBytes)throw new Error('Translation request too large.');chunks.push(chunk)}
        const payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))
        const run=req.url==='/__local-grammar'?(await import('./grammar-server.mjs')).reviewGrammar:translatePayload
        const output=await run(payload,controller.signal)
        send(200,output)
      } catch(error){send(400,{error:controller.signal.aborted?'Translation cancelled or timed out. Nothing was changed.':error.message})}
      finally{clearTimeout(timer);res.off('close',cancel);busy=false}
    })
  }}
}
