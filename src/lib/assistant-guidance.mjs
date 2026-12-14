import {legalContent, LEGAL_EMAIL} from './legal-content.mjs'
import {terms, relevance} from './assistant-data.mjs'

// Pull directly from the published bilingual notices. Never accept policy text from the client.
export function policySources(message, language) {
  const words = terms(message).filter(word => !/^(you|your|are|can|any|does|have|from|this|they|give|our|about|mis|sus|como|puedo|por|del|las|los|con|para|una|que)$/.test(word))
  const hints = [
    [/chat|conversaci|transcript|assistant|asistente/i, 'conversations conversaciones'],
    [/privacy|privacidad|personal data|datos personales/i, 'privacy privacidad information información'],
    [/cookie|likes?|highlight|resaltado/i, 'cookies'],
    [/terms|términos|rules|reglas/i, 'lawful uso'],
    [/child|minor|niño|menor/i, 'children menores'],
    [/shar(e|ing)|publicar/i, 'permissions permisos'],
    [/financial|financ|invest|inversi|advis/i, 'financial professional advisory'],
    [/sell|buy|store|tienda|comprar/i, 'purchases compras'],
    [/retain|kept|how long|delete|erase|keep|cuanto tiempo|borrar|eliminar|conserv/i, 'retention conservación'],
    [/copy|repost|reuse|reprint|permission|compartir|reutilizar|permiso/i, 'copyright permissions reuse derechos permisos'],
    [/prophe|revel|insight|profec|vision|dream|sueño/i, 'prophetic revelations proféticas revelaciones'],
    [/refund|donat|donaci|reembolso/i, 'donations purchases donaciones compras'],
  ]
  for (const [pattern, extra] of hints) if (pattern.test(message)) words.push(...terms(extra))
  return Object.entries(legalContent[language].pages).map(([slug, page]) => {
    const ranked = page.sections.map(([heading, body], i) => {
      const english = legalContent.en.pages[slug].sections[i]?.[0] || ''
      return {text: heading + '. ' + body, score: 3 * relevance(heading + ' ' + english, words) + relevance(body, words)}
    }).sort((a,b) => b.score - a.score)
    let text = page.intro
    for (const section of ranked) {
      if (section.score >= 2 && text.length + section.text.length < 1760) text += '\n' + section.text
    }
    return {id:'policy-' + slug, kind:'ministry', title:page.title, url:'/legal/' + slug, text}
  })
}

export function guidedReply(result, message, language) {
  const es = language === 'es'
  const content = message + ' ' + result.answer
  const insight = /prophe(?:cy|cies|tic)|revelations?\b(?!\s+\d)|spiritual insight|profec[ií]a|prof[eé]tic|revelaci[oó]n|discernimiento espiritual|(?:hugo|ministry|ministerio).{0,60}(?:dream|vision|visión|sueño|insight)|(?:dream|vision|visión|sueño|insight).{0,60}(?:hugo|ministry|ministerio)/iu
  const attributed = /hugo.{0,100}(?:personal opinion|personal interpretation|opinión personal|interpretación personal)|(?:opinión|interpretación) personal de hugo/iu
  const note = es
    ? '🕊️ Las revelaciones y reflexiones que comparte Hugo expresan su opinión e interpretación personal. No garantizan resultados.'
    : '🕊️ The revelations and insights Hugo shares reflect his personal opinion and interpretation. They do not guarantee future events.'
  const closing = es
    ? '🙏 Lleva primero tus inquietudes a Dios en oración, luego lee la Biblia y, si deseas conversar, escríbenos.'
    : '🙏 Bring your questions to God in prayer first, then read the Bible. If you’d like to talk, reach out to us.'
  // Remove only standalone, routine email invitations. Keep safety guidance,
  // substantive policy information and direct answers to contact questions.
  const paragraphs = result.answer.split(/\n+/)
  const direct = /contact|email|e-mail|correo|escrib/i.test(message)
  const body = paragraphs.filter(paragraph => {
    if (direct || !paragraph.includes(LEGAL_EMAIL)) return true
    if (/emergency|urgent|danger|crisis|safety|emergencia|peligro|seguridad|privacy|privacidad|rights|derechos/i.test(paragraph)) return true
    return !/^(?:✉️?\s*|For (?:personal|more|a personal|further)|Para (?:una|más)|You can (?:email|contact)|Puedes (?:escribir|contactar))/iu.test(paragraph.trim())
  }).join('\n\n')
  const parts = [body || result.answer]
  if (insight.test(content) && !attributed.test(result.answer)) parts.push(note)
  parts.push(closing)
  const email = 'mailto:' + LEGAL_EMAIL
  const sources = result.sources.filter(source => source.url !== email)
  sources.push({title: LEGAL_EMAIL, url: email})
  return {...result, answer: parts.join('\n\n'), sources}
}

// Respect both Worker limits without dropping a verse to make room for a policy.
export function fitSources(messages, sources) {
  const chosen = sources.slice()
  const wireSize = () => JSON.stringify({messages,sources:chosen.map(({id,kind,title,text}) => ({id,kind,title,text}))}).length
  const priorities = [
    s => s.id.startsWith('policy-') && !s.text.includes('\n'),
    s => ['instagram','x','channel'].includes(s.id),
    s => s.kind === 'video' || s.kind === 'blog',
    s => s.id === 'library-status',
    s => s.kind !== 'bible' && s.id !== 'contact',
  ]
  for (const removable of priorities) {
    while (chosen.length > 16 || wireSize() > 22000) {
      const index = chosen.map(removable).lastIndexOf(true)
      if (index < 0) break
      chosen.splice(index,1)
    }
  }
  return chosen
}
