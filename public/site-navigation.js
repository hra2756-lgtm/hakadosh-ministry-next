// Cross-page links use the browser's document navigation and the destination's
// CSP. Enhance reads within the current page using its own server-rendered HTML.
(() => {
  const main = document.querySelector('main.page-content')
  const status = document.getElementById('site-navigation-status')
  if (!main || !status) return
  const resultsPaths = ['/blog', '/gospel', '/prophecy-archive', '/youtube-english', '/youtube-spanish', '/music']
  // Routes in each family share their styles, installed controls and CSP.
  function family(path) {
    if (/^\/blog(?:\/[a-zA-Z0-9_-]+)?$/.test(path)) return 'blog'
    if (/^\/youtube-(english|spanish)$/.test(path)) return 'youtube'
    if (/^\/legal\/(terms|privacy|disclaimer)$/.test(path)) return 'legal'
    return null
  }
  function compatible(path) {
    const group = family(location.pathname)
    return group && family(path) === group
  }
  let pending
  let rendered = location.pathname + location.search
  let requestedLanguage = document.documentElement.lang

  const spanish = () => document.documentElement.lang === 'es'
  function loading() {
    main.setAttribute('aria-busy', 'true')
    status.replaceChildren()
  }
  function finish() {
    main.removeAttribute('aria-busy')
    status.replaceChildren()
  }
  function setLanguage(language) {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = 'site-language=' + language + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure
    requestedLanguage = language
  }
  function plainClick(event) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
  }
  function documentNavigation(url, replace = false) {
    pending?.abort()
    loading()
    if (replace) location.replace(url)
    else location.assign(url)
  }
  function restoreFocus(source, url, previousFocus) {
    let hash
    try { hash = document.getElementById(decodeURIComponent(url.hash.slice(1))) } catch { /* Malformed fragment. */ }
    if (hash) { hash.scrollIntoView(); return }
    if (document.activeElement !== document.body) return
    const field = previousFocus?.id && document.getElementById(previousFocus.id)
    const named = previousFocus?.name && main.querySelector('[name="' + CSS.escape(previousFocus.name) + '"]')
    const replacement = field || named
    if (replacement) { replacement.focus({ preventScroll: true }); return }
    if (source?.closest('.bible-reading-column, .bible-library, .bible-welcome')) {
      const reading = main.querySelector('.bible-reading-column')
      reading?.scrollIntoView({ block: 'start' })
      reading?.setAttribute('tabindex', '-1')
      reading?.focus({ preventScroll: true })
    }
  }

  function updateBlogResults(content, keepForm) {
    const results = main.querySelector('[data-blog-results]')
    const incoming = content.querySelector('[data-blog-results]')
    if (!results || !incoming) return false
    const form = main.querySelector('.blog-search')
    const nextForm = content.querySelector('.blog-search')
    // During a search the user can continue typing. Preserve the live form and
    // update its reset link. Back, pagination and reset restore server values.
    if (keepForm) {
      const currentReset = form.querySelector('a')
      const newReset = nextForm.querySelector('a')
      if (!newReset) currentReset?.remove()
      else if (!currentReset) form.append(newReset)
    } else {
      form.replaceWith(nextForm)
    }
    results.replaceWith(incoming)
    return true
  }

  async function navigate(url, { historyMode = 'push', source } = {}) {
    pending?.abort()
    const controller = new AbortController()
    pending = controller
    loading()
    try {
      const response = await fetch(url, {
        cache: 'no-store', credentials: 'same-origin', redirect: 'error',
        headers: { Accept: 'text/html' }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      })
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('page')
      const html = await response.text()
      if (controller.signal.aborted) return
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const language = doc.documentElement.lang
      const content = doc.querySelector('main.page-content')
      if (!content?.firstElementChild || language !== requestedLanguage) {
        documentNavigation(url, historyMode !== 'push')
        return
      }
      // Only the initial document supplies executable scripts.
      doc.querySelectorAll('script, noscript').forEach(node => node.remove())
      const chartExpanded = main.querySelector('[data-chart-toggle]')?.getAttribute('aria-expanded') === 'true'
      if (main.querySelector('[data-archive-search][open]')) {
        content.querySelector('[data-archive-search]')?.setAttribute('open', '')
      }
      const previousFocus = document.activeElement
      const changedPage = rendered.split('?')[0] !== url.pathname
      const languageChanged = document.documentElement.lang !== language
      if (languageChanged) {
        const header = doc.querySelector('body > .header')
        const footer = doc.querySelector('.site-footer')
        if (!header || !footer) { documentNavigation(url, true); return }
        document.querySelector('body > .header').replaceWith(header)
        document.querySelector('.site-footer').replaceWith(footer)
        document.documentElement.lang = language
        document.dispatchEvent(new CustomEvent('ministry:language', { detail: doc }))
      }
      if (languageChanged || changedPage || url.pathname !== '/blog' ||
        !updateBlogResults(content, source?.matches('form'))) {
        main.replaceChildren(...content.childNodes)
      }
      document.title = doc.title
      const metadata = 'meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[property^="article:"],meta[name^="twitter:"],link[rel="canonical"]'
      document.head.querySelectorAll(metadata).forEach(node => node.remove())
      document.head.append(...doc.querySelectorAll(metadata))
      if (historyMode === 'push' && url.href !== location.href) history.pushState(null, '', url)
      if (historyMode === 'replace' && url.href !== location.href) history.replaceState(null, '', url)
      rendered = location.pathname + location.search
      document.dispatchEvent(new CustomEvent('ministry:page-ready', { detail: { chartExpanded } }))
      if (changedPage && !url.hash && historyMode === 'push') {
        window.scrollTo({ top: 0, behavior: 'instant' })
        main.tabIndex = -1
        main.focus({ preventScroll: true })
      } else {
        restoreFocus(source, url, previousFocus)
      }
      finish()
    } catch {
      if (controller.signal.aborted) return
      if (historyMode !== 'push' || document.documentElement.lang !== requestedLanguage) {
        documentNavigation(url, true)
        return
      }
      main.removeAttribute('aria-busy')
      const retry = document.createElement('a')
      retry.href = url.href
      retry.dataset.nativeRetry = ''
      retry.textContent = spanish() ? 'Reintentar' : 'Retry'
      status.replaceChildren(spanish() ? 'No se pudo actualizar. Se muestra el contenido anterior. ' : 'Could not update. Showing the previous content. ', retry)
    } finally {
      if (pending === controller) pending = undefined
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || !plainClick(event)) return
    const option = event.target.closest?.('#language-menu [data-language], [data-hub-language] [data-language]')
    if (option) {
      const language = option.dataset.language
      if (!['en', 'es'].includes(language)) return
      const url = new URL(location.href)
      const channel = /^\/youtube-(english|spanish)$/.test(url.pathname)
      const target = language === 'es' ? '/youtube-spanish' : '/youtube-english'
      const menu = option.closest('details')
      if (menu) { menu.open = false; menu.querySelector('summary').focus() }
      const sharedPassage = url.pathname === '/gospel/share'
      if (!pending && language === document.documentElement.lang &&
        (!channel || target === url.pathname) && (!sharedPassage || url.searchParams.get('lang') === language)) return
      if (sharedPassage) url.searchParams.set('lang', language)
      setLanguage(language)
      if (channel && url.pathname !== target) {
        const destination = new URL(target, location.origin)
        if (url.searchParams.get('playlist') === 'shorts') destination.searchParams.set('playlist', 'shorts')
        navigate(destination, { source: option })
      } else if (url.pathname === '/contact') {
        // Let the browser initialize the document-bound verification widget.
        documentNavigation(url, true)
      } else {
        navigate(url, { historyMode: 'replace', source: option })
      }
      return
    }
    const link = event.target.closest?.('a[href]')
    if (!link || link.hasAttribute('data-queue-video') || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
    const url = new URL(link.href)
    if (url.origin !== location.origin || !['https:', 'http:'].includes(url.protocol)) return
    if (url.hash && url.pathname + url.search === location.pathname + location.search) return
    if (!link.hasAttribute('data-native-retry') && (compatible(url.pathname) || (main.contains(link) && resultsPaths.includes(url.pathname) && url.pathname === location.pathname))) {
      event.preventDefault()
      navigate(url, { source: link })
    } else {
      pending?.abort()
      loading()
    }
  })
  document.addEventListener('submit', event => {
    const form = event.target
    if (event.defaultPrevented || form.method !== 'get' || !main.contains(form)) return
    const url = new URL(form.action)
    if (url.origin !== location.origin || url.pathname !== location.pathname || !resultsPaths.includes(url.pathname)) return
    event.preventDefault()
    url.search = new URLSearchParams(new FormData(form, event.submitter))
    navigate(url, { source: form })
  })
  window.addEventListener('popstate', () => {
    pending?.abort()
    if (rendered !== location.pathname + location.search) navigate(new URL(location.href), { historyMode: 'restore' })
    else finish()
  })
  window.addEventListener('pagehide', () => pending?.abort())
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    const cookie = document.cookie.match(/(?:^|;\s*)site-language=(en|es)(?:;|$)/)
    if (cookie && cookie[1] !== document.documentElement.lang) location.reload()
    else finish()
  })
})()
