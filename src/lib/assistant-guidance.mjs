import {legalContent} from './legal-content.mjs'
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

// Only handle complete greetings and thanks here. Mixed requests and
// follow-up questions still go through the full knowledge and safety checks.
export function courtesyReply(messages) {
  const text = messages.at(-1).content.toLowerCase().replace(/^¡+|[!.]+$/gu, '').trim()
  const first = messages.length === 1
  let answer
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)$/.test(text)) {
    answer = first ? '👋 Welcome! What’s on your mind?' : 'Hi again! How can I help?'
  } else if (/^(hola|buenos días|buenos dias|buenas tardes|buenas noches)$/.test(text)) {
    answer = first ? '👋 ¡Hola! ¿En qué puedo ayudarte?' : '¡Hola de nuevo! ¿Qué tienes en mente?'
  } else if (/^(thanks|thank you)( so much| very much)?$/.test(text)) {
    answer = messages.at(-2)?.content === 'You’re welcome!' ? 'Of course!' : 'You’re welcome!'
  } else if (/^(gracias|muchas gracias|mil gracias)$/.test(text)) {
    answer = messages.at(-2)?.content === '¡Con gusto!' ? '¡De nada!' : '¡Con gusto!'
  }
  return answer ? {answer, quotations: [], sources: []} : null
}

export function guidedReply(result, message, language) {
  const es = language === 'es'
  const content = message + ' ' + result.answer
  const insight = /prophe(?:cy|cies|tic)|revelations?\b(?!\s+\d)|spiritual insight|profec[ií]a|prof[eé]tic|revelaci[oó]n|discernimiento espiritual|(?:hugo|ministry|ministerio).{0,60}(?:dream|vision|visión|sueño|insight)|(?:dream|vision|visión|sueño|insight).{0,60}(?:hugo|ministry|ministerio)/iu
  const attributed = /hugo.{0,100}(?:personal opinion|personal interpretation|opinión personal|interpretación personal)|(?:opinión|interpretación) personal de hugo/iu
  const note = es
    ? '🕊️ Las revelaciones y reflexiones que comparte Hugo expresan su opinión e interpretación personal. No garantizan resultados.'
    : '🕊️ The revelations and insights Hugo shares reflect his personal opinion and interpretation. They do not guarantee future events.'
  // Keep the standing invitation outside the transcript. Preserve specific
  // handoffs and safety guidance in full, even when they mention email.
  if (insight.test(content) && !attributed.test(result.answer)) {
    return {...result, answer: result.answer + '\n\n' + note}
  }
  return result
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
