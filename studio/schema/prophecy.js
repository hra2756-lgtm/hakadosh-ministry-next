import { defineField, defineType } from 'sanity'
import { normalizeTags, sourceKinds } from '../../src/lib/prophecy-archive.mjs'
import { CreationDate } from '../components/prophecy-board.js'
import {fulfillmentOptions} from '../../src/lib/prophecy-metrics.mjs'
import {prophecyRichBlock} from './prophecy-rich-block.js'
import {ProphecyRichInput} from '../components/prophecy-rich-input.js'
import {QuotePlugins} from '../components/quote-plugins.js'
import {prophecyBlocks,blocksText} from '../../src/lib/prophecy-richtext.mjs'

const localized = (name, title, type = 'text', extra = {}) => defineField({
  name, title, type: 'object', fields: ['en', 'es'].map(language => defineField({
    name: language, title: language === 'en' ? 'English' : 'Español', type, ...extra,
  })),
})
const source = {
  type: 'object', name: 'archiveSource', title: 'Source / Fuente', fields: [
    {...localized('title', 'Source title / Título de la fuente', 'string'), hidden:true},
    localized('links', 'Links by language / Enlaces por idioma', 'url', {validation:rule=>rule.uri({scheme:['https']})}),
    defineField({name:'url', title:'Shared link (optional) / Enlace común (opcional)', description:'Used when a language-specific link is empty. Existing links are preserved.', type:'url', validation:rule=>rule.uri({scheme:['https']})}),
    defineField({name:'kind', title:'Type of entry / Tipo de entrada', type:'string', options:{list:Object.entries(sourceKinds).map(([value,labels])=>({value,title:labels.join(' / ')}))}, initialValue:'article'}),
    defineField({name:'publisher', initialValue:'Hakadosh Ministry', title:'Publisher / Publicación', type:'string'}),
    defineField({name:'publishedAt', title:'Source publication date / Fecha de publicación de la fuente', type:'date'}),
    localized('context', 'Why this source is relevant / Por qué es relevante'),
  ], validation:rule=>rule.custom(v=>v?.links?.en||v?.links?.es||v?.url?true:'Add an English, Spanish or shared link.'), preview:{select:{kind:'kind', subtitle:'links.en',spanishUrl:'links.es',sharedUrl:'url'},prepare:({kind,subtitle,spanishUrl,sharedUrl})=>({title:(Object.hasOwn(sourceKinds,kind)?sourceKinds[kind]:sourceKinds.other).join(' / '),subtitle:subtitle||spanishUrl||sharedUrl})},
}
const sourceList = (name,title) => defineField({name,title,type:'array',of:[source],validation:rule=>rule.max(30)})
const nonEmpty = value => Boolean(value?.en?.trim() || value?.es?.trim())

export const prophecy = defineType({
  name:'prophecy', title:'Prophecy Archive / Archivo de Profecías', type:'document',
  description:'Published fields and linked assets are public; do not include private notes.',
  groups:[
    {name:'original',title:'Original message / Mensaje original',default:true},
    {name:'tracking',title:'Follow-up & results / Seguimiento y resultados'},
    {name:'sources',title:'Evidence / Evidencia'},
  ],
  fields:[
    {...localized('title','Summary — Prophecy title / Resumen — Título','string',{validation:rule=>rule.max(180)}),group:'original'},
    {name:'creationInfo',title:'Creation date / Fecha de creación',type:'string',readOnly:true,components:{input:CreationDate},group:'original'},
    {name:'slug',title:'Permanent address / Dirección permanente',type:'slug',group:'original',options:{source:doc=>doc.title?.en||doc.title?.es,maxLength:96},validation:rule=>rule.required().custom(v=>!v?.current||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.current)||'Use lowercase letters, numbers and hyphens.')},
    {name:'sharedAt',title:'Day first shared / Día compartido por primera vez',type:'date',group:'original',validation:rule=>rule.required(),description:'The original public sharing date, not the date you entered it here.'},
    {name:'receivedAt',title:'Date received (optional) / Fecha recibida (opcional)',type:'date',group:'original'},
    {name:'topics',title:'# Tags — English',type:'array',of:[{type:'string',validation:rule=>rule.max(60).custom(v=>typeof v==='string'&&v.replace(/^#+/,'').trim()?true:'Enter a topic name.')}],group:'original',options:{layout:'tags'},description:'Type your own tags and press Enter. Keep both language lists in the same order. The # is optional.',validation:rule=>rule.required().min(1).max(30).custom(v=>!v||normalizeTags(v).length===v.length?true:'Remove duplicate or empty tags.')},
    {name:'topicsEs',title:'# Tags — Español',type:'array',of:[{type:'string',validation:rule=>rule.max(60).custom(v=>typeof v==='string'&&v.replace(/^#+/,'').trim()?true:'Enter a topic name.')}],group:'original',options:{layout:'tags'},description:'Keep the same order as English tags. Translate automatically or edit manually. / Mantén el mismo orden que las etiquetas en inglés.',validation:rule=>rule.max(30).custom(v=>!v||normalizeTags(v).length===v.length?true:'Remove duplicate or empty tags.')},
    {name:'type',title:'Work item type / Tipo de profecía',type:'string',group:'original',options:{layout:'dropdown',list:[
      {title:'Vision / Visión',value:'vision'},{title:'Dream / Sueño',value:'dream'},{title:'Word of knowledge / Palabra de conocimiento',value:'knowledge'},{title:'Word of wisdom / Palabra de sabiduría',value:'wisdom'},{title:'Warning / Advertencia',value:'warning'},{title:'Intercession / Intercesión',value:'intercession'},{title:'Prediction / Predicción',value:'prediction'},
    ]},validation:rule=>rule.required()},
    {...localized('message','Previous plain message / Mensaje anterior','text'),hidden:true},
    {...localized('messageRich','Original prophecy / Profecía original','array',{of:[prophecyRichBlock],components:{input:ProphecyRichInput,portableText:{plugins:QuotePlugins}}}),group:'original',description:'Preserve the original wording. Use the toolbar to format selected text. / Conserva el mensaje original. Usa la barra para dar formato al texto seleccionado.'},
    {...sourceList('originalSources','Original video, post or document / Fuente original'),group:'original'},
    {name:'relatedPosts',title:'Related blog posts / Publicaciones relacionadas',description:'Select existing posts from this Development dataset. Only published posts appear on the website.',type:'array',group:'original',of:[{type:'reference',to:[{type:'post'}],options:{disableNew:true}}],validation:rule=>rule.unique().max(30)},
    {name:'followUps',title:'Dated follow-ups / Seguimientos fechados',type:'array',group:'tracking',of:[{type:'object',name:'prophecyUpdate',fields:[
      {name:'date',title:'Timestamp / Fecha y hora',type:'datetime',initialValue:()=>new Date().toISOString(),validation:rule=>rule.required()},
      localized('note','Update or correction / Actualización o corrección'),sourceList('sources','Sources / Fuentes'),
    ],preview:{select:{date:'date',note:'note.en',es:'note.es'},prepare:({date,note,es})=>({title:date||'Update / Actualización',subtitle:note||es})}}]},
    {name:'workflow',title:'Status / Estado',type:'string',group:'tracking',initialValue:'open',options:{list:[{title:'Open / Abierta',value:'open'},{title:'Follow Up / Seguimiento',value:'followUp'},{title:'In Motion / En movimiento',value:'inReview'},{title:'Closed / Cerrada',value:'closed'}]},validation:rule=>rule.required()},
    {name:'status',title:'Outcome assessment / Evaluación del resultado',type:'string',group:'tracking',initialValue:'awaiting',options:{list:[
      {title:'Awaiting follow-up / Pendiente de seguimiento',value:'awaiting'},{title:'Under review / En revisión',value:'reviewing'},{title:'Outcome documented / Resultado documentado',value:'documented'},{title:'Inconclusive / No concluyente',value:'inconclusive'},{title:'Not observed / No observado',value:'notObserved'},{title:'Corrected / Corregido',value:'corrected'},
    ]},validation:rule=>rule.required()},
    {name:'fulfillment',title:'Fulfillment — Accuracy chart / Cumplimiento — Gráfico de precisión',type:'string',group:'tracking',options:{layout:'radio',list:Object.entries(fulfillmentOptions).map(([value,names])=>({value,title:names.join(' / ')}))},description:'Partial fulfillment can be recorded during follow-up. Pass/fail counts only closed Fulfilled or Not fulfilled entries. / El cumplimiento parcial puede registrarse durante el seguimiento.',validation:rule=>rule.custom((value,context)=>context.document?.workflow==='closed'&&!Object.hasOwn(fulfillmentOptions,value)?'Choose a fulfillment outcome before closing.':true)},
    {...localized('result','Results and assessment / Resultados y evaluación'),group:'tracking'},
    {name:'reviewedAt',title:'Last reviewed / Última revisión',type:'date',group:'tracking'},
    {...sourceList('evidence','Attachments — Links, articles & evidence / Adjuntos — Enlaces y evidencia'),group:'sources',description:'HTTPS links to articles, websites, videos or documents. Add context for each source.'},
    {name:'linkedEntries',title:'Linked entries / Profecías relacionadas',type:'array',group:'sources',of:[{type:'reference',to:[{type:'prophecy'}],options:{disableNew:true,filter:({document})=>({filter:'_id != $id',params:{id:document._id.replace(/^drafts\./,'')}})}}],validation:rule=>rule.unique().max(30)},
  ],
  validation:rule=>rule.custom(doc=>!nonEmpty(doc?.title)||!['en','es'].some(lang=>blocksText(prophecyBlocks(doc,lang)).trim())?'Add a title and body in English or Spanish.':doc.workflow==='closed'&&(!nonEmpty(doc.result)||doc.status==='awaiting')?'Before closing, add results and choose an outcome assessment.':true),
  orderings:[{title:'Newest shared first / Más recientes',name:'newest',by:[{field:'sharedAt',direction:'desc'}]}],
  preview:{select:{title:'title.en',es:'title.es',date:'sharedAt',status:'workflow'},prepare:({title,es,date,status})=>({title:title||es||'Untitled prophecy',subtitle:[date,status].filter(Boolean).join(' · ')})},
})
