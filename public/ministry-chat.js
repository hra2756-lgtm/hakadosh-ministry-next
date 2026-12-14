(() => {
  const root = document.querySelector('[data-ministry-chat]')
  if (!root || root.dataset.ready) return
  let es = root.dataset.language === 'es'
  const dialog = root.querySelector('dialog'), launch = root.querySelector('.chat-launch')
  const form = root.querySelector('form'), input = root.querySelector('textarea'), send = root.querySelector('.chat-send')
  const log = root.querySelector('.chat-messages'), status = root.querySelector('.chat-status'), scroll = root.querySelector('.chat-scroll')
  const historyKey = 'hakadosh.chat.v1'
  const idleMs = 30 * 60 * 1000
  const maxTurns = 25
  let turns = [], pending = false, controller, timer, expiresAt = 0
  const moveDown = () => { scroll.scrollTop = scroll.scrollHeight }
  launch.addEventListener('click', () => {
    expireIfIdle()
    if (turns.length && !log.children.length) {
      for (const turn of turns) {
        bubble('user', turn.question)
        showReply(turn)
      }
    }
    dialog.showModal()
    input.focus()
    if (log.children.length) moveDown()
    if (turns.length) touch()
  })
  root.querySelector('.chat-close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => launch.focus())
  function resetPage() {
    clearTimeout(timer)
    expiresAt = 0
    controller?.abort(); controller = null; pending = false
    turns = []; log.replaceChildren(); status.textContent = ''; input.value = ''; send.disabled = false
  }
  function forgetStored() {
    try { sessionStorage.removeItem(historyKey) } catch { /* Storage can be disabled. */ }
  }
  function clear() {
    resetPage()
    forgetStored()
  }
  function expireIfIdle() {
    if (expiresAt && Date.now() >= expiresAt) clear()
  }
  function armTimer() {
    clearTimeout(timer)
    timer = setTimeout(expireIfIdle, Math.max(0, expiresAt - Date.now()))
  }
  function touch(persist = true) {
    expiresAt = Date.now() + idleMs
    armTimer()
    if (persist) save()
  }
  function save() {
    if (!turns.length) return
    try { sessionStorage.setItem(historyKey, JSON.stringify({expiresAt, turns})) }
    catch { forgetStored() } // Keep the current page usable even if storage is full.
  }
  // Treat browser data as untrusted. Roles are assigned here, never read from storage.
  const validText = (text, max) => typeof text === 'string' && text.length <= max && !!text.trim()
  const validLink = source => validText(source?.title, 220) && validText(source.url, 2048)
  function validTurn(turn) {
    return validText(turn?.question, 2000) && validText(turn.answer, 3000) &&
      Array.isArray(turn.sources) && turn.sources.length <= 5 && turn.sources.every(validLink) &&
      Array.isArray(turn.quotations) && turn.quotations.length <= 2 &&
      turn.quotations.every(q => validLink(q) && validText(q.text, 1800))
  }
  function restore() {
    try {
      const raw = sessionStorage.getItem(historyKey)
      if (!raw) return
      if (raw.length > 1000000) return forgetStored()
      const saved = JSON.parse(raw)
      const now = Date.now()
      if (!Number.isSafeInteger(saved.expiresAt) || saved.expiresAt <= now || saved.expiresAt > now + idleMs ||
          !Array.isArray(saved.turns) || saved.turns.length > maxTurns || !saved.turns.every(validTurn)) return forgetStored()
      turns = saved.turns
      expiresAt = saved.expiresAt
      armTimer() // Navigation alone never extends the conversation.
    } catch { forgetStored() }
  }
  function requestBody(text) {
    const messages = turns.slice(-3).flatMap(turn => [
      {role: 'user', content: turn.question},
      {role: 'assistant', content: turn.answer.slice(0, 2000)},
    ])
    messages.push({role: 'user', content: text})
    const encode = () => JSON.stringify({messages, language: es ? 'es' : 'en'})
    // Drop whole pairs if multibyte text would exceed the request limit.
    while (messages.length > 1 && new TextEncoder().encode(encode()).length > 24000) messages.splice(0, 2)
    return encode()
  }
  root.querySelector('.chat-clear').addEventListener('click', () => { clear(); input.focus() })
  window.addEventListener('pagehide', () => {
    expireIfIdle()
    save()
    resetPage()
    if (dialog.open) dialog.close()
  })
  window.addEventListener('pageshow', event => { if (event.persisted) restore() })
  document.addEventListener('visibilitychange', expireIfIdle)
  window.addEventListener('focus', expireIfIdle)
  input.addEventListener('input', () => {
    expireIfIdle()
    touch(false) // No storage writes per keystroke. Never save the draft.
  })
  restore()
  function element(tag, text, className) {
    const node = document.createElement(tag); node.textContent = text
    if (className) node.className = className
    return node
  }
  function link(source) {
    const node = element('a', source.title)
    try {
      const url = new URL(source.url, location.origin)
      const internal = url.origin === location.origin && /^\/(?:$|gospel(?:\/open)?(?:\?|$)|legal\/(?:privacy|terms|disclaimer)$|blog(?:\/|$)|contact(?:\?|$))/.test(url.pathname + url.search)
      const external = url.protocol === 'https:' && ['www.youtube.com', 'www.instagram.com', 'x.com'].includes(url.hostname)
      const email = url.href === 'mailto:hriver2756@hakadoshministry.com'
      if (!internal && !external && !email) return element('span', source.title)
      node.href = url.href
      if (external) { node.target = '_blank'; node.rel = 'noopener noreferrer' }
    } catch { return element('span', source.title) }
    return node
  }
  function bubble(role, text) {
    const article = element('article', '', `chat-bubble chat-${role}`)
    article.append(element('p', role === 'user' ? (es ? 'Tú' : 'You') : (es ? 'Asistente IA' : 'AI assistant'), 'chat-role'), element('p', text, 'chat-answer'))
    log.append(article)
    while (log.children.length > maxTurns * 2) log.firstElementChild.remove()
    return article
  }
  function showReply(turn) {
    const article = bubble('assistant', turn.answer)
    for (const source of turn.quotations) {
      const quote = element('blockquote', '')
      quote.append(element('p', source.text), link(source)); article.append(quote)
    }
    if (turn.sources.length) {
      const links = element('div', '', 'chat-sources'); links.setAttribute('aria-label', es ? 'Fuentes' : 'Sources')
      for (const source of turn.sources) links.append(link(source))
      article.append(links)
    }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault()
    expireIfIdle()
    const text = input.value.trim()
    if (pending || !text || text.length > 2000) return
    touch()
    pending = true; send.disabled = true; input.value = ''
    bubble('user', text); status.textContent = es ? 'Buscando en los recursos del ministerio…' : 'Looking through ministry resources…'; moveDown()
    const abort = new AbortController(); controller = abort
    try {
      const response = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: requestBody(text), signal: abort.signal, cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw Error(['usage_limit', 'rate_limit', 'busy'].includes(data.error) ? data.error : 'unavailable')
      expireIfIdle()
      if (abort.signal.aborted) return
      const turn = {question:text, answer:data.answer, sources:data.sources || [], quotations:data.quotations || []}
      if (!validTurn(turn)) throw Error('unavailable')
      showReply(turn)
      turns.push(turn)
      if (turns.length > maxTurns) turns.shift()
      touch()
      status.textContent = ''
    } catch (error) {
      if (abort.signal.aborted) return
      const message = error.message === 'usage_limit'
        ? (es ? 'Hemos alcanzado un límite temporal. Intenta más tarde o escribe al ministerio.' : 'We’ve reached a temporary usage limit. Please try later or email the ministry.')
        : ['rate_limit', 'busy'].includes(error.message)
          ? (es ? 'El asistente está ocupado o has enviado varias preguntas seguidas. Espera un minuto e inténtalo de nuevo.' : 'The assistant is busy or you’ve sent several questions quickly. Please wait a minute and try again.')
        : (es ? 'No puedo conectarme al asistente en este momento. Inténtalo de nuevo más tarde.\n\nTambién puedes escribir al ministerio.' : 'I can’t connect to the assistant right now. Please try again later.\n\nYou can also email the ministry.')
      const article = bubble('assistant', message)
      const links = element('div', '', 'chat-sources')
      links.append(link({ title: 'hriver2756@hakadoshministry.com', url: 'mailto:hriver2756@hakadoshministry.com' }))
      article.append(links); status.textContent = ''
      // Failed turns do not enter the model's conversation history.
    } finally {
      if (controller === abort) { pending = false; send.disabled = false; controller = null; moveDown(); input.focus() }
    }
  })
  root.querySelectorAll('.chat-starters button').forEach(button => button.addEventListener('click', () => {
    input.value = button.textContent; input.focus()
  }))
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit() }
  })
  document.addEventListener('ministry:language', event => {
    const translated = event.detail.querySelector('[data-ministry-chat]')
    if (!translated) return
    root.dataset.language = translated.dataset.language
    es = root.dataset.language === 'es'
    // Update only the interface. The current draft, prior messages and any
    // pending reply belong to the same conversation in this document.
    for (const selector of ['.chat-heading p', '.chat-intro',
      '.chat-privacy summary', '.chat-privacy p', '.chat-form label', '.chat-clear',
      '.chat-send', '.chat-footer a', '.chat-footer span', '.chat-starters button']) {
      const sources = translated.querySelectorAll(selector)
      root.querySelectorAll(selector).forEach((target, index) => {
        target.replaceChildren(...sources[index].childNodes)
      })
    }
    for (const selector of ['.chat-launch', '.chat-close', '.chat-messages']) {
      root.querySelector(selector).setAttribute('aria-label', translated.querySelector(selector).getAttribute('aria-label'))
    }
    input.placeholder = translated.querySelector('textarea').placeholder
    if (pending) status.textContent = es ? 'Buscando en los recursos del ministerio…' : 'Looking through ministry resources…'
  })
  root.dataset.ready = 'true'
})()
