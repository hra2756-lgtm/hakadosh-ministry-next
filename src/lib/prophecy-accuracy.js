import {createElement as h} from 'react'
import {prophecyMetrics} from './prophecy-metrics.mjs'

export function ProphecyAccuracy({records=[],language='en',scope=''}) {
  const es=language==='es',m=prophecyMetrics(records)
  const labels=es?['Abiertas','Seguimiento','En revisión','Cerradas']:['Open','Follow Up','In Review','Closed']
  const slices=[['open',labels[0],'#36a875'],['followUp',labels[1],'#477ce0'],['inReview',labels[2],'#a36bd4'],['closed',labels[3],'#e4c465']]
  const outcomes=[['fulfilled',es?'Cumplidas':'Fulfilled'],['notFulfilled',es?'No cumplidas':'Not fulfilled'],['inconclusive',es?'No concluyentes':'Inconclusive'],['unassessed',es?'Sin evaluar':'Not assessed']]
  let offset=0
  const stops=slices.map(([key,,color])=>{const start=offset;offset+=m.total?m.workflow[key]/m.total*100:0;return `${color} ${start}% ${offset}%`}).join(',')
  const panel={border:'1px solid #8e7741',borderRadius:16,padding:22,background:'#141412',color:'#f4efdf',marginBottom:26}
  return h('section',{style:panel,'aria-label':es?'Gráfico de precisión':'Accuracy chart'},
    h('style',null,'.prophecy-accuracy-summary{list-style:none;cursor:pointer;position:relative}.prophecy-accuracy-summary::-webkit-details-marker{display:none}.prophecy-accuracy-summary:focus-visible{outline:2px solid #ebd38a;outline-offset:6px}.prophecy-accuracy-toggle{position:absolute;right:0;top:0;width:36px;height:36px;display:grid;place-items:center;border:1px solid #8e7741;border-radius:50%;color:#ebd38a;font-size:26px}.prophecy-accuracy-toggle::before{content:"+"}details[open]>.prophecy-accuracy-summary .prophecy-accuracy-toggle::before{content:"−"}'),
    h('details',null,
    h('summary',{className:'prophecy-accuracy-summary'},
    h('span',{className:'prophecy-accuracy-toggle','aria-hidden':true}),
    h('h2',{style:{margin:'0 48px 6px 0',fontSize:23,color:'#ebd38a'}},es?'Gráfico de precisión':'Accuracy chart'),
    h('p',{style:{margin:'0 0 18px',fontSize:12,color:'#c7c2b5'}},scope),
    h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))',gap:12,marginBottom:20}},...Object.entries(m.workflow).map(([key,count],i)=>h('div',{key,style:{padding:12,border:'1px solid #514832',borderRadius:9}},h('strong',{style:{display:'block',fontSize:24,color:'#ecd38a'}},count),h('span',null,labels[i]))))),
    h('div',{style:{display:'flex',gap:28,flexWrap:'wrap',alignItems:'center'}},
      h('div',{role:'img','aria-label':slices.map(([key,title])=>`${title}: ${m.workflow[key]}`).join(', '),style:{width:170,height:170,flexShrink:0,borderRadius:'50%',background:m.total?`conic-gradient(${stops})`:'#39362f',display:'grid',placeItems:'center'}},
        h('div',{style:{width:126,height:126,borderRadius:'50%',background:'#141412',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}},h('strong',{style:{fontSize:30,color:'#ebd38a'}},m.total),h('small',null,es?'Entradas':'Entries'))),
      h('ul',{style:{listStyle:'none',padding:0,margin:0,display:'grid',gap:9}},...slices.map(([key,title,color])=>h('li',{key},h('span',{'aria-hidden':true,style:{display:'inline-block',width:10,height:10,borderRadius:3,background:color,marginRight:10}}),`${title}: ${m.workflow[key]}`)))),
    h('div',{style:{marginTop:22,paddingTop:18,borderTop:'1px solid #514832'}},h('strong',{style:{fontSize:32,color:'#ebd38a'}},m.accuracy===null?'—':`${m.accuracy}%`),h('span',{style:{marginLeft:12}},es?'Precisión de entradas cerradas':'Closed-entry accuracy'),h('ul',{style:{display:'flex',flexWrap:'wrap',gap:'10px 24px',listStyle:'none',padding:0,margin:'12px 0 0',fontSize:14}},...outcomes.map(([key,title])=>h('li',{key},`${title}: ${m.outcomes[key]}`)))),
    h('p',{style:{fontSize:13,margin:'18px 0 0'}},es?`Cumplidas ÷ (Cumplidas + No cumplidas). ${m.decided} entradas cerradas evaluadas.`:`Fulfilled ÷ (Fulfilled + Not fulfilled). ${m.decided} closed entries included in the percentage.`),
    h('p',{style:{fontSize:12,color:'#c7c2b5',margin:'6px 0 0'}},es?'Basado en las evaluaciones registradas por el ministerio, no en una verificación independiente. Las entradas abiertas, no concluyentes y sin evaluar se excluyen del porcentaje.':'Based on the ministry’s recorded assessments, not independent verification. Open, inconclusive and unassessed entries are excluded from the percentage.'),
    m.accuracy===null&&h('p',{style:{color:'#ecd38a'}},es?'Aún no hay resultados suficientes para calcular un porcentaje.':'No decided closed outcomes yet to calculate a percentage.')))
}
