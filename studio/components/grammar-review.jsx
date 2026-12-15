import {useLayoutEffect,useRef,useState} from 'react'
import {set,PatchEvent} from 'sanity'
import {grammarRows,correction} from '../lib/grammar.mjs'

export function GrammarReview({review,update,input,busy}){
  const [active,select]=useState(null)
  const list=useRef(null)
  useLayoutEffect(()=>{
    const box=list.current
    const row=box?.querySelector('.grammar-row.is-open')
    if(row)box.scrollTop=row.offsetTop
  },[active])
  if(!review)return null
  const {rows,issues,skipped}=review
  const stale=JSON.stringify(grammarRows(input.value))!==JSON.stringify(rows)
  const dismiss=()=>update(null)
  const ignore=all=>{
    update({...review,issues:issues.filter(i=>all?
      i.original!==active.original||i.replacement!==active.replacement||rows[i.index].lang!==rows[active.index].lang:i!==active)})
    select(null)
  }
  const apply=()=>{
    if(stale||input.readOnly||busy||!issues.includes(active))return
    const change=correction(review,active)
    input.onChange(PatchEvent.from(set(change.value,change.path)))
    update(change.review)
    select(null)
  }
  return <section className="ministry-translation-result grammar-panel" aria-label="Grammar review">
    <button type="button" className="grammar-close" onClick={dismiss}>Close / Cerrar</button>
    <strong aria-live="polite">Grammar / Gramática · {issues.length} {stale?'':'suggestions / sugerencias'}</strong>
    {stale?<p>Text changed. Run Grammar again. / El texto cambió. Revisa de nuevo.</p>:<>
      {!!issues.length&&<p>{['grammar','spelling','clarity'].map((type,i)=>
        ['Grammar / Gramática','Spelling / Ortografía','Clarity / Claridad'][i]+' '+issues.filter(x=>x.category===type).length).join(' · ')}</p>}
      {!!skipped&&<p>Skipped {skipped} unsafe or unclear matches. / Se omitieron {skipped} coincidencias dudosas.</p>}
      {!!issues.length&&<p>Right-click or tap underlined text. / Pulsa el texto subrayado.</p>}
      {!!issues.length&&<div ref={list} className="grammar-list" role="region" aria-label="Suggestions / Sugerencias" tabIndex={0}>
      {issues.map(issue=>{
        const row=rows[issue.index]
        const path=row.parts[0].path.filter(p=>typeof p==='string'&&!['children','text','en','es'].includes(p))
        const open=active===issue
        return <div key={issue.index+'-'+issue.start} className={'grammar-row'+(open?' is-open':'')} lang={row.lang}>
          <b>{row.lang.toUpperCase()} · {path.join(' / ')}</b>
          <p>
            <span className="grammar-before"><bdi dir="ltr">{row.text.slice(Math.max(0,issue.start-80),issue.start)}</bdi></span>
            <button type="button" className="grammar-mark" aria-expanded={active===issue}
              onContextMenu={event=>{event.preventDefault();select(issue)}}
              onClick={()=>select(active===issue?null:issue)}>{issue.original}</button>
            <span>{row.text.slice(issue.end,issue.end+80)}</span>
          </p>
            {issue===active&&<span className="grammar-choice" role="group" onKeyDown={e=>{if(e.key==='Escape')select(null)}}>
              <b>{issue.original} → {issue.replacement}</b>
              <span>{issue.reason}</span>
              <button type="button" disabled={busy||input.readOnly} onClick={apply}>Apply / Aplicar</button>
              <button type="button" onClick={()=>ignore(false)}>Ignore / Omitir</button>
              <button type="button" onClick={()=>ignore(true)}>Ignore all / Omitir todas</button>
            </span>}
        </div>
      })}</div>}
      {!!issues.length&&<button type="button" className="ministry-translation-cancel" onClick={dismiss}>Dismiss all / Descartar todo</button>}
    </>}
  </section>
}
