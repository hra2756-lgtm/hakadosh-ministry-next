'use client'
import {createElement as h,useState,useId} from 'react'
import {prophecyMetrics,workflowSlices} from './prophecy-metrics.mjs'

function Donut({title,slices,total,centerLabel}){
  const [active,setActive]=useState(null)
  const visible=slices.filter(s=>s.count>0)
  return h('section',{'data-donut':'','data-total':total,'data-center-label':centerLabel,style:{flex:'1 1 300px',minWidth:0}},
    h('h3',{style:{color:'#ebd38a',fontSize:19}},title),
    h('div',{style:{position:'relative',width:240,height:240,maxWidth:'100%',margin:'18px auto'}},
      h('svg',{viewBox:'0 0 240 240',style:{width:'100%',height:'100%',overflow:'visible'},'aria-label':title},
        h('circle',{cx:120,cy:120,r:90,fill:'none',stroke:'#39362f',strokeWidth:34}),
        ...visible.map((slice,index)=>{
          const fraction=slice.count/total,start=visible.slice(0,index).reduce((sum,s)=>sum+s.count,0)/total
          return h('circle',{key:slice.key,'data-slice-label':slice.label,'data-slice-count':slice.count,cx:120,cy:120,r:90,fill:'none',stroke:slice.color,strokeWidth:active?.key===slice.key?42:34,pathLength:100,strokeDasharray:`${fraction*100} ${100-fraction*100}`,strokeDashoffset:-start*100,transform:'rotate(-90 120 120)',tabIndex:0,role:'img','aria-label':`${slice.label}: ${slice.count}`,onMouseEnter:()=>setActive(slice),onMouseLeave:()=>setActive(null),onFocus:()=>setActive(slice),onBlur:()=>setActive(null),onClick:()=>setActive(active?.key===slice.key?null:slice),style:{cursor:'pointer',transition:'stroke-width .15s',pointerEvents:'stroke'}})
        })),
      h('div',{style:{position:'absolute',inset:'65px 48px',display:'flex',flexDirection:'column',justifyContent:'center',textAlign:'center',pointerEvents:'none'}},h('strong',{'data-donut-count':'',style:{fontSize:34,color:'#ebd38a'}},active?active.count:total),h('span',{'data-donut-label':'',style:{fontSize:13}},active?active.label:centerLabel))),
    h('ul',{style:{listStyle:'none',padding:0,display:'grid',gap:8}},...slices.map(slice=>h('li',{key:slice.key},h('button',{type:'button','data-slice-label':slice.label,'data-slice-count':slice.count,onMouseEnter:()=>setActive(slice),onMouseLeave:()=>setActive(null),onFocus:()=>setActive(slice),onBlur:()=>setActive(null),onClick:()=>setActive(active?.key===slice.key?null:slice),style:{background:'transparent',border:0,color:'#f4efdf',cursor:'pointer',padding:'4px 0',textAlign:'left',font:'inherit'}},h('span',{'aria-hidden':true,style:{display:'inline-block',width:11,height:11,background:slice.color,borderRadius:3,marginRight:10}}),`${slice.label}: ${slice.count}`)))))
}

// Studio keeps its own toggle. The public archive expands the charts with search.
export function ProphecyAccuracy({records=[],language='en',scope=''}) {
  const [expanded,setExpanded]=useState(false)
  const id=useId()
  const es=language==='es'
  const title=es?'Gráfico de precisión':'Accuracy chart'
  const metrics=prophecyMetrics(records)
  return h('section',{'aria-label':title,style:{border:'1px solid #8e7741',borderRadius:16,padding:22,background:'#141412',color:'#f4efdf',marginBottom:26}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16}},
      h('h2',{style:{margin:'0 0 6px',fontSize:23,color:'#ebd38a'}},title),
      h('button',{
        type:'button','aria-expanded':expanded,'aria-controls':id,
        'aria-label':es?(expanded?'Ocultar gráficos':'Mostrar gráficos'):(expanded?'Hide charts':'Show charts'),
        onClick:()=>setExpanded(!expanded),
        style:{width:40,height:40,borderRadius:'50%',border:'1px solid #8e7741',color:'#ebd38a',background:'transparent',fontSize:28,cursor:'pointer'},
      },expanded?'−':'+')),
    h('p',{style:{margin:'0 0 18px',fontSize:12,color:'#c7c2b5'}},scope),
    h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))',gap:12}},
      ...workflowSlices(metrics,language).map(slice=>h('div',{key:slice.key,style:{padding:16,border:'1px solid #514832',borderRadius:9,color:'#f4efdf'}},
        h('strong',{style:{display:'block',fontSize:24,color:'#ecd38a',marginBottom:10}},slice.count),
        h('span',null,slice.label)))),
    h('div',{id,hidden:!expanded},h(AccuracyCharts,{metrics,language})))
}

export function AccuracyCharts({metrics:m,language='en'}) {
  const es=language==='es'
  const statusSlices=workflowSlices(m,language)
  const resultSlices=[['fulfilled',es?'Cumplidas':'Fulfilled','#36a875'],['notFulfilled',es?'No cumplidas':'Not fulfilled','#dc5960'],['partiallyFulfilled',es?'Parcialmente cumplidas':'Partially fulfilled','#477ce0'],['inconclusive',es?'No concluyentes':'Inconclusive','#999999']].map(([key,label,color])=>({key,label,color,count:m.chartOutcomes[key]}))
  const resultTotal=resultSlices.reduce((sum,s)=>sum+s.count,0)
  return h('div',
    null,
    h('div',{style:{display:'flex',flexWrap:'wrap',gap:32,marginTop:24}},h(Donut,{title:es?'Estado de las entradas':'Entry status',slices:statusSlices,total:m.total,centerLabel:es?'Entradas':'Entries'}),h(Donut,{title:es?'Resultados de cumplimiento':'Fulfillment outcomes',slices:resultSlices,total:resultTotal,centerLabel:es?'Resultados':'Results'})),
    h('p',{style:{fontSize:13,color:'#c7c2b5'}},es?`${m.unclassified} entradas pendientes o sin evaluar no se incluyen en el gráfico de resultados.`:`${m.unclassified} pending or unassessed entries are not included in the outcome chart.`),
    h('div',{style:{borderTop:'1px solid #514832',paddingTop:18}},h('strong',{style:{fontSize:32,color:'#ebd38a'}},m.accuracy===null?'—':`${m.accuracy}%`),' ',es?'Precisión de entradas cerradas':'Closed-entry accuracy'),
    h('p',null,es?`Cumplidas ÷ (Cumplidas + No cumplidas) × 100. ${m.decided} entradas cerradas evaluadas.`:`Fulfilled ÷ (Fulfilled + Not fulfilled) × 100. ${m.decided} decided closed entries.`),
    h('p',{style:{fontSize:12,color:'#c7c2b5'}},es?'El cumplimiento parcial puede estar en seguimiento; se excluye del porcentaje, junto con los resultados no concluyentes y sin evaluar. Basado en las evaluaciones del ministerio, no en verificación independiente.':'Partial fulfillment can remain in follow-up; it is excluded from the percentage along with inconclusive and unassessed outcomes. Based on ministry assessments, not independent verification.'),
    m.accuracy===null&&h('p',null,es?'Aún no hay resultados definitivos para calcular el porcentaje.':'No decided closed outcomes yet to calculate a percentage.'))
}
