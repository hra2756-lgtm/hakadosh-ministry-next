import {createElement as h,useEffect,useRef,useState} from 'react'
import {PatchEvent,set,setIfMissing} from 'sanity'
import {translationPlan,translatedFields,translationSnapshot} from '../lib/translation.mjs'
import './local-translation.css'

export function LocalTranslationInput(props) {
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const [pairingKey,setPairingKey]=useState('')
  const latest=useRef(props.value), controller=useRef(null)
  latest.current=props.value
  useEffect(()=>()=>controller.current?.abort(),[])
  const local=typeof window!=='undefined'&&['localhost','127.0.0.1'].includes(window.location.hostname)&&import.meta.env.DEV
  const translate=async(from,to)=>{
    if(controller.current) return
    if(!local&&!/^[a-f0-9]{64}$/.test(pairingKey.trim())){setMessage('Connect your local AI below first. / Conecta tu IA local primero.');return}
    const doc=latest.current, snapshot=translationSnapshot(doc)
    const plan=translationPlan(doc,from,to)
    if(!plan.groups.length){setMessage('No source text to translate / No hay texto para traducir.');return}
    if(plan.fields.some(f=>f.previous!==undefined&&f.previous!==null&&f.previous!=='')&&!window.confirm(`Replace existing ${to==='es'?'Spanish':'English'} text for these fields? / ¿Reemplazar la traducción existente?`))return
    controller.current=new AbortController();setBusy(true);setMessage('Translating locally… You can cancel. / Traduciendo localmente… Puedes cancelar.')
    try {
      const response=await fetch(local?'/__local-translation':'http://127.0.0.1:3334/translate',{method:'POST',credentials:'omit',redirect:'error',targetAddressSpace:'loopback',headers:{'Content-Type':'application/json',...(local?{'X-Studio-Translation':'1'}:{'X-Translation-Key':pairingKey.trim()})},body:JSON.stringify({from,to,groups:plan.groups}),signal:controller.current.signal})
      const result=await response.json()
      if(!response.ok)throw new Error(result.error||'Local translation unavailable.')
      if(translationSnapshot(latest.current)!==snapshot)throw new Error('The entry changed while translating. Nothing was replaced; click Translate again. / La entrada cambió; vuelve a traducir.')
      const fields=translatedFields(plan,result.translations)
      props.onChange(PatchEvent.from(fields.flatMap(field=>[...(field.path.length>1?[setIfMissing({},field.path.slice(0,-1))]:[]),set(field.value,field.path)])))
      setMessage(`Translated ${fields.length} fields with ${result.model}. Review and edit before publishing. / Revisa y edita antes de publicar.`)
    } catch(error) {setMessage(error.name==='AbortError'?'Cancelled. Nothing changed. / Cancelado.':error instanceof TypeError?'Cannot reach local AI. Start the translation helper and LM Studio, then allow local-device access in your browser. If using sanity.io, try the direct hakadosh-ministry.sanity.studio address. / Inicia el asistente local y LM Studio y permite el acceso local.':error.message)}
    finally {controller.current=null;setBusy(false)}
  }
  return h('div',null,h('section',{className:'ministry-translation'},
    !local&&h('details',{className:'ministry-translation-notice'},h('summary',null,'Connect local AI / Conectar IA local'),h('p',null,'Start the local translation helper and LM Studio on this PC. Open the pairing page, then paste its key here. The key stays in this editor’s memory only.'),h('a',{href:'http://127.0.0.1:3334',target:'_blank',rel:'noopener noreferrer'},'Open pairing page / Abrir conexión ↗'),h('label',null,'Pairing key / Clave de conexión',h('input',{type:'password',autoComplete:'off',value:pairingKey,onChange:e=>setPairingKey(e.target.value),disabled:busy,style:{display:'block',width:'100%',marginTop:8,padding:10}}))),
    h('div',{className:'ministry-translation-actions','aria-label':'Translation direction / Dirección de traducción'},
      h('button',{className:'ministry-translation-button',type:'button',disabled:busy||props.readOnly,onClick:()=>translate('en','es')},'English → Español'),
      h('button',{className:'ministry-translation-button',type:'button',disabled:busy||props.readOnly,onClick:()=>translate('es','en')},'Español → English'),
      busy&&h('button',{className:'ministry-translation-cancel',type:'button',onClick:()=>controller.current?.abort()},'Cancel / Cancelar')),
    h('div',{className:'ministry-translation-notice'},
      h('strong',null,'Local AI translation / Traducción con IA local'),
      h('p',null,'Translate text fields with LM Studio. Formatting and links are preserved. Empty source fields are skipped. Review before publishing.')),
    h('div',{className:'ministry-translation-result',role:'status','aria-live':'polite','aria-busy':busy},
      h('strong',null,'Translation status / Estado de traducción'),
      h('p',null,message||'Choose a direction above to translate. / Elige una dirección para traducir.'))),props.renderDefault(props))
}
