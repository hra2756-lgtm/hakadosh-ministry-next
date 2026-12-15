import aliases from '../../src/data/bible/book-aliases.json' with {type:'json'}
import terms from './ministry-terms.json' with {type:'json'}

export function glossaryFor(text,from){
  const source=text.toLowerCase()
  return Object.entries(terms)
    .map(([en,es])=>from==='en'?[en,es]:[es,en])
    .filter(([key])=>source.includes(key.toLowerCase()))
}

const fold=text=>text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[–—]/g,'-')
const bookKey=name=>fold(name).replace(/[.\s]/g,'')
const books=new Map()
for(const [name,id] of Object.entries({...aliases,Psalm:'PSA',Salmo:'PSA',Jn:'JHN','1 Cor':'1CO','2 Cor':'2CO'})){
  books.set(bookKey(name),id)
  if(name.startsWith('San '))books.set(bookKey(name.slice(4)),id)
}
// Match a bounded book name before the chapter. Resolve aliases from the same
// bilingual list as the website, without loading either entire Bible into Studio.
function references(text){
  const refs=[]
  for(const m of text.matchAll(/(?<![\p{L}\d])(\d{1,3})(\s*:\s*\d{1,3})?(?:\s*-\s*(\d{1,3}(?:\s*:\s*\d{1,3})?))?(?!\d)/gu)){
    const before=text.slice(Math.max(0,m.index-52),m.index).trimEnd().split(/\s+/)
    for(let n=Math.min(6,before.length);n>0;n--){
      const key=bookKey(before.slice(-n).join(' ').replace(/^[^\p{L}\d]+/u,''))
      if(!books.has(key))continue
      refs.push(books.get(key)+' '+m[0].replace(/\s/g,''))
      break
    }
  }
  return refs
}

const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const meses=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
const datePattern=new RegExp('\\b(?:('+months.join('|')+')\\s+(\\d{1,2})(?:st|nd|rd|th)?|(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:(?:de|of)\\s+)?('+[...meses,...months].join('|')+'))\\b','g')

function facts(text){
  const links=[]
  const prose=text.replace(/(?:https?:\/\/|www\.)[^\s<>"«»]+/giu,url=>{
    links.push(url.replace(/[.,;!?)]*$/u,''))
    return ' '
  })
  const normalized=fold(prose).replace(/\s+%/g,'%')
  const dates=Array.from(normalized.matchAll(datePattern),m=>{
    const month=m[1]||m[4]
    return Math.max(months.indexOf(month),meses.indexOf(month))+'-'+Number(m[2]||m[3])
  })
  return {
    links, dates, references:references(normalized),
    numbers:normalized.match(/\d+(?:[.,]\d+)*%?/g)||[],
    tags:prose.match(/#(?=[\p{L}\d_])/gu)||[],
  }
}

function repeated(text){
  const sentences=fold(text).split(/[.!?¡¿\n]+/u).map(s=>s.trim()).filter(s=>s.length>=12)
  return sentences.length-new Set(sentences).size
}

export function checkFacts(source,target){
  const a=facts(source),b=facts(target)
  const flags=Object.keys(a).filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]))
  if(source.length>=60&&target.length<source.length*0.48)flags.push('omission')
  if(repeated(target)>repeated(source))flags.push('repetition')
  return {flags,counts:Object.fromEntries(Object.entries(a).map(([key,items])=>[key,items.length]))}
}

// A targeted backstop for high-impact shifts in first-person testimony.
// Only flag an explicit opposite form, never require a literal word-for-word match.
const testimony=[
  ['promised','prometí','prometimos'],['thought','pensé','pensamos'],['believed','creí','creímos'],
  ['felt','sentí','sentimos'],['heard','oí','oímos'],['heard','escuché','escuchamos'],
  ['saw','vi','vimos'],['received','recibí','recibimos'],['dreamed','soñé','soñamos'],
  ['said','dije','dijimos'],['prayed','oré','oramos'],['asked','pedí','pedimos'],
  ['understood','entendí','entendimos'],['believe','creo','creemos'],['think','pienso','pensamos'],
  ['feel','siento','sentimos'],['know','sé','sabemos'],['had','tuve','tuvimos'],
]
const subjects=testimony.map(([verb,single,plural])=>({
  verb,single,plural,
  i:new RegExp('\\bi (?:(?:never|also|only|just|really|first|once|then|had|have) ){0,2}'+verb+'\\b','i'),
  we:new RegExp('\\bwe (?:(?:never|also|only|just|really|first|once|then|had|have) ){0,2}'+verb+'\\b','i'),
  yo:new RegExp('(?<!\\p{L})'+single+'(?!\\p{L})','iu'),
  nosotros:new RegExp('(?<!\\p{L})'+plural+'(?!\\p{L})','iu'),
}))

export function speakerChecks(english,spanish){
  const hints=[]
  for(const {verb,single,plural,i,we,yo,nosotros} of subjects){
    const singular=i.test(english),first=yo.test(spanish)
    if(singular===we.test(english)||first===nosotros.test(spanish)||singular===first)continue
    hints.push('I '+verb+' = '+single+'; we '+verb+' = '+plural)
  }
  return hints
}

// Conservative signals for a dropped denial, hedge, or personal attribution.
// Leave idioms, alternative verb forms and more nuanced cases to the auditor.
export function meaningChecks(source,target,from){
  const [en,es]=from==='en'?[source,target]:[target,source]
  const findings=[]
  const enNegative=/\b(?:never|not|cannot|no|nothing|neither|without)\b|n['’]t\b/i
  const esNegative=/\b(?:no|nunca|jamás|nadie|nada|tampoco|ni|sin|ningun[oa]?)\b/iu
  if((from==='en'&&enNegative.test(en)&&!esNegative.test(es))||
     (from==='es'&&esNegative.test(es)&&!enNegative.test(en)))findings.push('negation')
  const enUncertain=/\b(?:might|maybe|could|possibly|perhaps|possible|may|likely)\b/i
  const esUncertain=/\b(?:podr[íi]an?|puede[n]?|quiz[aá]s?|tal vez|acaso|posible|probable|pudiera[n]?|a lo mejor|posiblemente|probablemente)\b/iu
  if((from==='en'&&/\b(?:might|could|perhaps|maybe)\s+(?:happen|occur|come|take place|be)\b/i.test(en)&&
       /\b(?:sucederá|ocurrirá|vendrá|será|pasará)(?!\p{L})/iu.test(es)&&!esUncertain.test(es))||
     (from==='es'&&esUncertain.test(es)&&/\bwill (?:happen|occur|come|take place|be)\b/i.test(en)&&!enUncertain.test(en)))findings.push('certainty')
  const enClaim=/\b(?:God|the Lord) (?:told|promised|said|revealed)\b/i
  const esClaim=/(?:Dios|el Señor) (?:me |nos )?(?:dijo|prometió|reveló)/iu
  if((from==='en'&&/\bI (?:believe|felt|think|thought)\b/i.test(en)&&!enClaim.test(en)&&esClaim.test(es))||
     (from==='es'&&/\b(?:creo|sentí|pienso|pensé) que/iu.test(es)&&!esClaim.test(es)&&enClaim.test(en)))findings.push('attribution')
  return findings
}
