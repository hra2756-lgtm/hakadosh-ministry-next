import {createElement as h, useEffect, useState} from 'react'
import {useClient, useFormValue} from 'sanity'
import {IntentLink} from 'sanity/router'
import {prophecyTypes} from '../../src/lib/prophecy-archive.mjs'
import './prophecy-board.css'
import {boardPage} from '../../src/lib/prophecy-metrics.mjs'
import {ProphecyAccuracy} from '../../src/lib/prophecy-accuracy.js'

const stages = {open:'Open / Abiertas',followUp:'Follow Up / Seguimiento',inReview:'In Motion / En movimiento',closed:'Closed / Cerradas'}
export function CreationDate() {
  const created = useFormValue(['_createdAt'])
  return h('p',null,created ? new Date(created).toLocaleString() : 'Assigned automatically when saved / Se asigna al guardar')
}
export function ProphecyBoard() {
  const client = useClient({apiVersion:'2026-11-14'})
  const [records,setRecords] = useState([])
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [search,setSearch] = useState('')
  const [limits,setLimits]=useState({})
  useEffect(()=>{
    let active=true, timer
    const refresh=()=>client.fetch('*[_type == "prophecy" && !(_id in path("versions.**"))] | order(_createdAt desc){_id,_createdAt,title,workflow,fulfillment,type,topics,topicsEs}',{}, {perspective:'raw'}).then(rows=>{
      if(!active)return
      const merged=new Map()
      for(const r of rows){const id=r._id.replace(/^drafts\./,''); if(!merged.has(id)||r._id.startsWith('drafts.'))merged.set(id,{...r,id,draft:r._id.startsWith('drafts.')})}
      setRecords([...merged.values()]);setError('');setLoading(false)
    }).catch(()=>{if(active){setError('Cannot load the archive. Check your connection.');setLoading(false)}})
    refresh()
    const subscription=client.listen('*[_type == "prophecy"]',{}, {includeResult:false}).subscribe({next:()=>{clearTimeout(timer);timer=setTimeout(refresh,500)},error:()=>{if(active)setError('Live updates disconnected. Reload to refresh.')}})
    return()=>{active=false;clearTimeout(timer);subscription.unsubscribe()}
  },[client])
  return h('div',{className:'prophecy-board'},
    h('header',{className:'prophecy-board-header'},
      h('div',null,h('p',{className:'prophecy-board-eyebrow'},'HAKADOSH MINISTRY · '+client.config().dataset.toUpperCase()),
        h('h1',null,'Prophecy workspace'),h('p',{className:'prophecy-board-subtitle'},'Espacio de profecías')),
      h(IntentLink,{intent:'create',params:{type:'prophecy'},className:'prophecy-board-create'},h('span',{'aria-hidden':true},'+'),' Create entry / Crear entrada')),
    h('p',{className:'prophecy-board-notice'},'Open an entry to edit its message, follow-ups and evidence. Drafts appear here; only published content appears on the corresponding website.'),
    h('div',{className:'prophecy-board-toolbar'},
      h('div',{className:'prophecy-board-search'},
        h('label',{htmlFor:'prophecy-board-search'},'Search entries / Buscar entradas'),
        h('div',null,h('svg',{viewBox:'0 0 24 24',width:20,height:20,'aria-hidden':true},h('circle',{cx:10,cy:10,r:6.5}),h('path',{d:'m15 15 6 6'})),
          h('input',{id:'prophecy-board-search',type:'search',value:search,onChange:e=>{setSearch(e.target.value);setLimits({})},placeholder:'Title or #topic · Título o #tema'}))),
      h('div',{className:'prophecy-board-stats'},...[[records.length,'Entries / Entradas'],[records.filter(r=>r.draft).length,'Drafts / Borradores'],[records.filter(r=>r.workflow==='closed').length,'Closed / Cerradas']].map(([count,title])=>h('div',{key:title},h('strong',null,count),h('span',null,title))))),
    loading&&h('p',{role:'status'},'Loading / Cargando…'),error&&h('p',{role:'alert'},error),
    !loading&&!error&&h(ProphecyAccuracy,{records,scope:'All workspace entries, including draft changes. Search filters do not change this chart. / Todas las entradas de este espacio, incluidos los borradores.'}),
    h('div',{className:'prophecy-board-columns'},
      ...Object.entries(stages).map(([key,title])=>{
        const {items,total}=boardPage(records,key,search,limits[key]||15)
        return h('section',{key,className:'prophecy-board-column','data-stage':key},
          h('header',{className:'prophecy-board-column-header'},h('div',null,h('h2',null,title.split(' / ')[0]),h('p',null,title.split(' / ')[1])),h('span',{className:'prophecy-board-count'},total)),
          h('div',{className:'prophecy-board-cards',role:'region',tabIndex:0,'aria-label':title},...items.map(r=>h('article',{key:r.id,className:'prophecy-board-card'},
            h('p',{className:'prophecy-board-type'},prophecyTypes[r.type]?.join(' / ')||'Choose a type / Elige un tipo'),
            h(IntentLink,{intent:'edit',params:{id:r.id,type:'prophecy'},className:'prophecy-board-entry'},r.title?.en||r.title?.es||'Untitled / Sin título'),
            h('div',{className:'prophecy-board-tags'},...[...new Set([...(r.topics||[]),...(r.topicsEs||[])])].map(t=>h('span',{key:t},'#'+t.replace(/^#+/,'')))),
            h('footer',null,h('span',{className:r.draft?'prophecy-board-draft':''},r.draft?'Draft / Borrador':'Published / Publicada'),h('time',{dateTime:r._createdAt},new Date(r._createdAt).toLocaleDateString())))),
          total>items.length&&h('button',{type:'button',className:'prophecy-board-more',onClick:()=>setLimits(current=>({...current,[key]:(current[key]||15)+15}))},`Load more / Ver más (${items.length} / ${total})`),
          !items.length&&h('p',{className:'prophecy-board-empty'},search?'No matches / Sin coincidencias':'No entries yet / Aún sin entradas')))
      })))
}

export function archiveStructure(S){
  const entries=(title,filter)=>S.listItem().title(title).child(S.documentList().title(title).schemaType('prophecy').filter(filter).defaultOrdering([{field:'_createdAt',direction:'desc'}]))
  return S.list().title('Ministry content / Contenido').items([
    S.documentTypeListItem('post').title('Blog / Revelations'),S.divider(),
    S.listItem().title('Prophecy Archive / Archivo de Profecías').child(S.list().title('Prophecy Archive').items([
      entries('All entries / Todas','_type == "prophecy"'),
      ...Object.entries(stages).map(([key,title])=>entries(title,`_type == "prophecy" && workflow == "${key}"`)),
    ])),
  ])
}
