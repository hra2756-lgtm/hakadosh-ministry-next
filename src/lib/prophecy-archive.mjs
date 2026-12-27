// Design fixtures only. Never load these as published ministry records.
export const topics = {
  church: ['Church', 'Iglesia'], economics: ['Economics', 'Economía'],
  endTimes: ['End times', 'Últimos tiempos'], nations: ['Nations', 'Naciones'],
  personal: ['Personal', 'Personal'],
}
export const prophecyTypes = {
  vision: ['Vision', 'Visión'], dream: ['Dream', 'Sueño'],
  knowledge: ['Word of knowledge', 'Palabra de conocimiento'],
  wisdom: ['Word of wisdom', 'Palabra de sabiduría'], warning: ['Warning', 'Advertencia'],
  intercession: ['Intercession', 'Intercesión'], prediction: ['Prediction', 'Predicción'],
}
export const statuses = {
  awaiting: ['Awaiting follow-up', 'Pendiente de seguimiento'],
  reviewing: ['Under review', 'En revisión'],
  documented: ['Outcome documented', 'Resultado documentado'],
  inconclusive: ['Inconclusive', 'No concluyente'],
  notObserved: ['Not observed', 'No observado'],
  corrected: ['Corrected', 'Corregido'],
}
export const label = (values, language) => values[language === 'es' ? 1 : 0]
export const cleanTag = value => typeof value === 'string' ? value.trim().replace(/^#+/, '').trim().slice(0,60) : ''
export const tagKey = value => cleanTag(value).toLocaleLowerCase('en')
export const normalizeTags = values => [...new Map((Array.isArray(values)?values:[]).map(cleanTag).filter(Boolean).map(tag=>[tagKey(tag),tag])).values()]
export const recordTags = record => record.tagPairs || (record.topics||[record.topic]).map(tag=>({key:tagKey(tag),en:tag,es:tag}))
export const archiveText = {
  en: {
    eyebrow: 'Hakadosh Ministry · The archive', title: 'Prophecy', titleAccent: 'Archive',
    intro: 'Remember what was shared. Follow the journey. Examine the evidence.',
    verse: '“Test all things. Hold fast to what is good.”', reference: '1 Thessalonians 5:20–21',
    preview: 'LOCAL DESIGN PREVIEW', previewNote: 'Illustrative entries only — these are not prophecies or reported outcomes from Hakadosh Ministry.',
    search: 'Search the archive', placeholder: 'A word, year, topic or message…',
    searchAndAccuracy: 'Search the archive and view the accuracy chart',
    accuracy: 'Accuracy chart', accuracyScope: 'All published entries. Filters do not change this chart.',
    year: 'Year shared', allYears: 'All years', type: 'Type of prophecy', allTypes: 'All types',
    status: 'Status', allStatuses: 'All statuses', from: 'Shared from', to: 'Shared through',
    group: 'Group by', byTopic: 'Topic', byYear: 'Year', chronology: 'Timeline',
    sort: 'Order', newest: 'Newest first', oldest: 'Oldest first', apply: 'Search', clear: 'Reset filters',
    allTopics: 'All topics', showing: 'records found', dateError: 'The start date must be on or before the end date.',
    description: 'Description', day: 'Day shared', prophecy: 'Prophecy', followUp: 'Follow-up',
    results: 'Results', evidence: 'Evidence', expand: 'Open record', close: 'Close record', sample: 'Sample',
    original: 'Original record', scripture: 'Related Scripture', updated: 'Last reviewed',
    source: 'Original source', noSource: 'Add the original video, post or document when you create this entry.',
    noUpdates: 'No follow-up recorded yet.', noEvidence: 'No supporting sources attached yet.',
    evidenceNote: 'Sources and the ministry’s interpretation are recorded separately. A linked article alone does not establish fulfillment.',
    methodTitle: 'Preserve the word. Document the journey.',
    method: 'Keep the original message and its shared date intact. Add dated updates, source links and a clear assessment as the record develops.',
    empty: 'No records match these filters.', emptyHelp: 'Try another word, topic or date range.',
    demoBody: 'This is a layout example. Your original message will appear here in full, exactly as you choose to record it. Later interpretation belongs in the follow-up, not in a rewritten original message.',
    demoUpdate: 'Example update: add what changed, the date, and the sources you reviewed. This is demonstration text, not a reported event.',
    demoResult: 'Example assessment: explain what was observed, what remains uncertain, and why you chose this status. No real outcome is claimed in this preview.',
    exampleSource: 'Example source · Ministry blog', linkCount: 'source links', updateCount: 'updates',
  },
  es: {
    eyebrow: 'Hakadosh Ministry · El archivo', title: 'Archivo de', titleAccent: 'Profecías',
    intro: 'Recuerda lo compartido. Sigue el camino. Examina la evidencia.',
    verse: '“Examínenlo todo y quédense con lo bueno.”', reference: '1 Tesalonicenses 5:20–21',
    preview: 'VISTA PREVIA LOCAL', previewNote: 'Solo ejemplos de diseño: no son profecías ni resultados reportados por Hakadosh Ministry.',
    search: 'Buscar en el archivo', placeholder: 'Una palabra, año, tema o mensaje…',
    searchAndAccuracy: 'Buscar en el archivo y ver el gráfico de precisión',
    accuracy: 'Gráfico de precisión', accuracyScope: 'Todas las entradas publicadas. Los filtros no cambian este gráfico.',
    year: 'Año compartido', allYears: 'Todos los años', type: 'Tipo de profecía', allTypes: 'Todos los tipos',
    status: 'Estado', allStatuses: 'Todos los estados', from: 'Compartida desde', to: 'Compartida hasta',
    group: 'Agrupar por', byTopic: 'Tema', byYear: 'Año', chronology: 'Cronología',
    sort: 'Orden', newest: 'Más recientes', oldest: 'Más antiguas', apply: 'Buscar', clear: 'Limpiar filtros',
    allTopics: 'Todos los temas', showing: 'registros encontrados', dateError: 'La fecha inicial debe ser anterior o igual a la fecha final.',
    description: 'Descripción', day: 'Día compartido', prophecy: 'Profecía', followUp: 'Seguimiento',
    results: 'Resultados', evidence: 'Evidencia', expand: 'Abrir registro', close: 'Cerrar registro', sample: 'Ejemplo',
    original: 'Registro original', scripture: 'Escritura relacionada', updated: 'Última revisión',
    source: 'Fuente original', noSource: 'Añade el video, publicación o documento original al crear este registro.',
    noUpdates: 'Aún no hay seguimiento registrado.', noEvidence: 'Aún no hay fuentes de apoyo adjuntas.',
    evidenceNote: 'Las fuentes y la interpretación del ministerio se registran por separado. Un artículo enlazado por sí solo no demuestra cumplimiento.',
    methodTitle: 'Conserva la palabra. Documenta el camino.',
    method: 'Conserva el mensaje original y su fecha. Añade actualizaciones fechadas, fuentes y una evaluación clara conforme avanza el registro.',
    empty: 'No hay registros con estos filtros.', emptyHelp: 'Prueba otra palabra, tema o rango de fechas.',
    demoBody: 'Este es un ejemplo de diseño. Aquí aparecerá tu mensaje original completo, tal como decidas registrarlo. Las interpretaciones posteriores van en el seguimiento, sin reescribir el mensaje original.',
    demoUpdate: 'Actualización de ejemplo: añade lo que cambió, la fecha y las fuentes consultadas. Este texto es demostrativo; no reporta un suceso.',
    demoResult: 'Evaluación de ejemplo: explica lo observado, lo que sigue sin aclararse y por qué elegiste este estado. Esta vista previa no afirma ningún resultado real.',
    exampleSource: 'Fuente de ejemplo · Blog del ministerio', linkCount: 'enlaces', updateCount: 'actualizaciones',
  },
}

const fixtures = [
  ['01', '2026-12-01', 'church', 'intercession', 'reviewing', ['A call to prayer for the Church', 'Un llamado a orar por la Iglesia'], ['Prayer, unity and discernment.', 'Oración, unidad y discernimiento.'], ['Ephesians 6:18', 'Efesios 6:18'], 2, 1],
  ['02', '2026-10-18', 'economics', 'wisdom', 'awaiting', ['Stewardship in a changing season', 'Mayordomía en una nueva temporada'], ['Faithfulness and the care of what is entrusted to us.', 'Fidelidad y cuidado de lo que se nos confía.'], ['Proverbs 3:5–6', 'Proverbios 3:5–6'], 0, 0],
  ['03', '2026-08-09', 'endTimes', 'vision', 'reviewing', ['Watchfulness and hope', 'Vigilancia y esperanza'], ['A record to examine alongside Scripture.', 'Un registro para examinar junto a las Escrituras.'], ['Matthew 24:42', 'Mateo 24:42'], 1, 1],
  ['04', '2026-03-15', 'nations', 'warning', 'inconclusive', ['A burden for the nations', 'Una carga por las naciones'], ['Making room for prayer and careful follow-up.', 'Un espacio para la oración y el seguimiento cuidadoso.'], ['1 Timothy 2:1–2', '1 Timoteo 2:1–2'], 1, 0],
  ['05', '2025-11-04', 'church', 'dream', 'documented', ['A season of renewal', 'Una temporada de renovación'], ['Remembering the original message and later observations.', 'Recordar el mensaje original y las observaciones posteriores.'], ['Joel 2:28', 'Joel 2:28'], 2, 1],
  ['06', '2025-06-22', 'personal', 'knowledge', 'awaiting', ['Encouragement for the journey', 'Ánimo para el camino'], ['A place for the message, context and related passages.', 'Un lugar para el mensaje, su contexto y los pasajes relacionados.'], ['Isaiah 40:31', 'Isaías 40:31'], 0, 0],
  ['07', '2024-09-10', 'nations', 'prediction', 'notObserved', ['An expectation to revisit', 'Una expectativa para revisar'], ['Recording uncertainty as carefully as an observed outcome.', 'Registrar la incertidumbre con el mismo cuidado que un resultado.'], ['1 Thessalonians 5:21', '1 Tesalonicenses 5:21'], 1, 0],
]
export const sampleRecords = fixtures.map(([id, sharedAt, topic, type, status, title, description, scriptures, updates, evidence]) => ({ id, sharedAt, topic, type, status, title, description, scriptures, updates, evidence }))

const plain = value => typeof value === 'string' ? value.trim().slice(0, 180) : ''
export const normalizeArchiveSearch = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—]/g, '-').replace(/\s*:\s*/g, ':').replace(/\s+/g, ' ').trim()
export function archiveFilters(params = {}) {
  return {
    q: plain(params.q), topic: tagKey(params.topic),
    type: Object.hasOwn(prophecyTypes, params.type) ? params.type : '',
    status: Object.hasOwn(statuses, params.status) ? params.status : '',
    workflow: ['open','followUp','inReview','closed'].includes(params.workflow) ? params.workflow : '',
    year: /^\d{4}$/.test(plain(params.year)) ? params.year : '',
    from: /^\d{4}-\d{2}-\d{2}$/.test(plain(params.from)) ? params.from : '',
    to: /^\d{4}-\d{2}-\d{2}$/.test(plain(params.to)) ? params.to : '',
    group: ['topic', 'year', 'timeline'].includes(params.group) ? params.group : 'topic',
    sort: params.sort === 'oldest' ? 'oldest' : 'newest',
  }
}
export function archiveByYear(records, filters) {
  // Count matches before applying the year, so the other years stay selectable.
  const matches = filterArchive(records, {...filters, year: ''})
  const grouped = new Map(records.map(record => [record.sharedAt.slice(0, 4), []]))
  if (filters.year) grouped.set(filters.year, [])
  for (const record of matches) grouped.get(record.sharedAt.slice(0, 4)).push(record)
  const years = [...grouped.keys()].sort().reverse().map(year => ({year, count: grouped.get(year).length}))
  return {
    choices: [{year: '', count: matches.length}, ...years],
    entries: filters.year ? grouped.get(filters.year) : matches,
  }
}

export function filterArchive(records, filters) {
  const terms = normalizeArchiveSearch(filters.q).split(' ').filter(Boolean)
  return records.filter(r => {
    const eligible = (!filters.topic || recordTags(r).some(tag=>tag.key===filters.topic||tagKey(tag.es)===filters.topic)) && (!filters.type || r.type === filters.type) &&
      (!filters.workflow || r.workflow === filters.workflow) &&
      (!filters.status || r.status === filters.status) && (!filters.year || r.sharedAt.startsWith(filters.year)) &&
      (!filters.from || r.sharedAt >= filters.from) && (!filters.to || r.sharedAt <= filters.to)
    if (!eligible || !terms.length) return eligible
    const haystack = normalizeArchiveSearch([r.id, r.sharedAt, ...r.title, ...(r.description||[]), ...(r.message||[]), ...(r.result||[]), ...recordTags(r).flatMap(t=>[t.en,t.es,...(topics[t.en]||[])]), ...prophecyTypes[r.type], ...statuses[r.status], ...(r.followUps||[]).flatMap(u=>u.note), ...(r.evidenceLinks||[]).flatMap(e=>[...e.title,...e.context,e.publisher])].join(' '))
    return terms.every(term => haystack.includes(term))
  }).sort((a, b) => (filters.sort === 'oldest' ? 1 : -1) * a.sharedAt.localeCompare(b.sharedAt) || a.id.localeCompare(b.id))
}

export const sourceKinds = {
  article: ['Article', 'Artículo'],
  video: ['Video', 'Video'],
  website: ['Website', 'Sitio web'],
  document: ['Document', 'Documento'],
  other: ['Other', 'Otro'],
}
