import {GrammarReview} from './grammar-review.jsx'
import {grammarRows,matchIssues} from '../lib/grammar.mjs'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {PatchEvent,set,setIfMissing} from 'sanity'
import {translationPlan,translatedFields,translationSnapshot} from '../lib/translation.mjs'
import './local-translation.css'
import {loadDevice,pairBrowser,deviceRequest,forgetDevice} from '../lib/browser-pairing.js'

export function LocalTranslationInput(props) {
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const [trusted,setTrusted]=useState(false)
  useEffect(()=>{loadDevice().then(d=>setTrusted(Boolean(d&&d.expires>Date.now()))).catch(()=>{});},[])
  const [pairingKey,setPairingKey]=useState('')
  const latest=useRef(props.value), controller=useRef(null)
  useLayoutEffect(()=>{latest.current=props.value},[props.value])
  useEffect(()=>()=>controller.current?.abort(),[])
  const local=typeof window!=='undefined'&&['localhost','127.0.0.1'].includes(window.location.hostname)&&import.meta.env.DEV
  const [review,update]=useState(null)
  const grammar=async()=>{
    if(controller.current)return
    if(!local&&!trusted){setMessage('Connect your local AI first. / Conecta tu IA local primero.');return}
    const rows=grammarRows(latest.current)
    update(null)
    if(!rows.length){setMessage('No text to review. / No hay texto para revisar.');return}
    controller.current=new AbortController()
    const {signal}=controller.current
    setBusy(true)
    setMessage('Checking grammar locally… / Revisando la gramática…')
    try{
      const payload={rows:rows.map(({lang,text})=>({lang,text}))}
      const response=local?await fetch('/__local-grammar',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Translation':'1'},body:JSON.stringify(payload),signal}):await deviceRequest('/grammar',payload,signal)
      const result=await response.json()
      if(!response.ok||!Array.isArray(result.issues))throw Error(result.error||'Update the local helper and try again.')
      const issues=matchIssues(rows,result.issues)
      update({rows,issues,skipped:result.issues.length-issues.length})
      if(result.incomplete?.length)setMessage('Partial review. Unfinished paragraphs / Revisión parcial. Párrafos pendientes: '+result.incomplete.join(', '))
      else setMessage('Grammar checked. / Revisión completada.')
    }catch(error){setMessage(signal.aborted?'Cancelled / Cancelado':error.message)}
    finally{controller.current=null;setBusy(false)}
  }
  const translate=async(from,to)=>{
    if(controller.current) return
    if(!local&&!trusted){setMessage('Connect your local AI below first. / Conecta tu IA local primero.');return}
    update(null)
    const doc=latest.current, snapshot=translationSnapshot(doc)
    const plan=translationPlan(doc,from,to)
    if(!plan.groups.length){setMessage('No source text to translate / No hay texto para traducir.');return}
    if(plan.fields.some(f=>f.previous!==undefined&&f.previous!==null&&f.previous!=='')&&!window.confirm(`Replace existing ${to==='es'?'Spanish':'English'} text for these fields? / ¿Reemplazar la traducción existente?`))return
    controller.current=new AbortController();setBusy(true);setMessage('Translating locally… You can cancel. / Traduciendo localmente… Puedes cancelar.')
    try {
      const response=local?await fetch('/__local-translation',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Translation':'1'},body:JSON.stringify({from,to,groups:plan.groups}),signal:controller.current.signal}):await deviceRequest('/translate',{from,to,groups:plan.groups},controller.current.signal)
      const result=await response.json()
      if(!response.ok)throw new Error(result.error||'Local translation unavailable.')
      if(translationSnapshot(latest.current)!==snapshot)throw new Error('The entry changed while translating. Nothing was replaced; click Translate again. / La entrada cambió; vuelve a traducir.')
      const fields=translatedFields(plan,result.translations)
      props.onChange(PatchEvent.from(fields.flatMap(field=>[...(field.path.length>1?[setIfMissing({},field.path.slice(0,-1))]:[]),set(field.value,field.path)])))
      setMessage(`Translated ${fields.length} fields with ${result.model}. Review and edit before publishing. / Revisa y edita antes de publicar.`)
    } catch(error) {setMessage(error.name==='AbortError'?'Cancelled. Nothing changed. / Cancelado.':error instanceof TypeError?'Cannot reach local AI. Start the translation helper and LM Studio, then allow local-device access in your browser. If using sanity.io, try the direct hakadosh-ministry.sanity.studio address. / Inicia el asistente local y LM Studio y permite el acceso local.':error.message)}
    finally {controller.current=null;setBusy(false)}
  }

  async function unpair() {
    setBusy(true)
    try {
      const response = await deviceRequest('/unpair', {})
      if (!response.ok) throw Error('Cannot revoke pairing. Start the helper and try again.')
      await forgetDevice()
      setTrusted(false)
      setMessage('Browser unpaired. / Navegador desconectado.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function trustBrowser() {
    setBusy(true)
    try {
      await pairBrowser(pairingKey)
      setPairingKey('')
      setTrusted(true)
      setMessage('Browser trusted. Future translations reconnect automatically. / Navegador autorizado.')
    } catch (error) {
      setMessage('Pairing failed. Check the helper and browser local-device permission. ' + error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <section className="ministry-translation">
        {!local && (
          <details className="ministry-translation-notice">
            <summary>{trusted ? 'Trusted browser / Navegador autorizado' : 'Connect local AI / Conectar IA local'}</summary>
            {trusted ? (
              <div>
                <p>This browser reconnects automatically for 90 days while the helper and LM Studio run. / Reconexión automática durante 90 días.</p>
                <button type="button" disabled={busy} onClick={unpair}>Unpair this browser / Desvincular navegador</button>
              </div>
            ) : (
              <div>
                <p>One-time setup: open the local pairing page, copy its key, then trust this browser. Use only your personal browser profile. / Autoriza tu navegador personal una vez.</p>
                <a href="http://127.0.0.1:3334" target="_blank" rel="noopener noreferrer">Open pairing page / Abrir conexión ↗</a>
                <label>
                  Pairing key / Clave de conexión
                  <input type="password" autoComplete="off" value={pairingKey} onChange={event => setPairingKey(event.target.value)} disabled={busy} style={{display:'block',width:'100%',marginTop:8,padding:10}} />
                </label>
                <button type="button" disabled={busy} onClick={trustBrowser}>Trust this browser / Autorizar este navegador</button>
              </div>
            )}
          </details>
        )}
        <div className="ministry-translation-actions" aria-label="Translation direction / Dirección de traducción">
          <button className="ministry-translation-button" type="button" disabled={busy || props.readOnly} onClick={() => translate('en', 'es')}>English → Español</button>
          <button className="ministry-translation-button" type="button" disabled={busy || props.readOnly} onClick={() => translate('es', 'en')}>Español → English</button>
          <button type="button" className="ministry-translation-button" disabled={busy || props.readOnly} onClick={grammar}>✓ Grammar / Gramática</button>
          {busy && <button className="ministry-translation-cancel" type="button" onClick={() => controller.current?.abort()}>Cancel / Cancelar</button>}
        </div>
        <div className="ministry-translation-notice">
          <strong>Local AI translation / Traducción con IA local</strong>
          <p>Translate text fields with LM Studio. Formatting and links are preserved. Empty source fields are skipped. Review before publishing.</p>
        </div>
        <div className="ministry-translation-result" role="status" aria-live="polite" aria-busy={busy}>
          <strong>Local AI status / Estado de IA local</strong>
          <p>{message || 'Choose a direction above to translate. / Elige una dirección para traducir.'}</p>
        </div>
        <GrammarReview review={review} update={update} input={props} busy={busy}/>
      </section>
      {props.renderDefault(props)}
    </div>
  )
}
