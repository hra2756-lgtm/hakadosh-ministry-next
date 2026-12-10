// Progressive controls work with the site's strict, external-script-only CSP.
if (!window.hakadoshArchive) {
  window.hakadoshArchive = true
  let pending
  function expand(root, expanded) {
    const button = root?.querySelector('[data-chart-toggle]')
    if (!button) return
    const panel = document.getElementById(button.getAttribute('aria-controls'))
    if (!panel) return
    panel.hidden = !expanded
    button.setAttribute('aria-expanded', String(expanded))
    button.setAttribute('aria-label', expanded ? button.dataset.hideLabel : button.dataset.showLabel)
    button.textContent = expanded ? '−' : '+'
  }
  async function navigate(url, push = true) {
    pending?.abort()
    const controller = new AbortController()
    pending = controller
    const root = document.querySelector('[data-archive]')
    if (!root) return
    root.setAttribute('aria-busy', 'true')
    try {
      const response = await fetch(url, {signal: controller.signal})
      if (!response.ok) throw new Error('Archive unavailable')
      const parsed = new DOMParser().parseFromString(await response.text(), 'text/html')
      const replacement = parsed.querySelector('[data-archive]')
      if (!replacement) throw new Error('Archive missing')
      // Only transplant the expected same-origin archive; never execute fetched scripts.
      replacement.querySelectorAll('script').forEach(script => script.remove())
      const expanded = root.querySelector('[data-chart-toggle]')?.getAttribute('aria-expanded') === 'true'
      root.replaceWith(replacement)
      expand(replacement, expanded)
      if (push) history.pushState(null, '', url)
    } catch (error) {
      if (error.name !== 'AbortError') {
        let message = root.querySelector('[data-archive-error]')
        if (!message) {
          message = document.createElement('p')
          message.dataset.archiveError = ''
          message.setAttribute('role', 'alert')
          root.prepend(message)
        }
        message.textContent = document.documentElement.lang === 'es' ? 'No se pudo actualizar. Inténtalo de nuevo.' : 'Could not update the archive. Please try again.'
      }
    } finally { if (pending === controller) root.removeAttribute('aria-busy') }
  }
  document.addEventListener('click', event => {
    const toggle = event.target.closest?.('[data-chart-toggle]')
    if (toggle) {
      expand(toggle.closest('[data-accuracy]'), toggle.getAttribute('aria-expanded') !== 'true')
      return
    }
    const link = event.target.closest?.('[data-workflow-link]')
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const url = new URL(link.href)
    if (url.origin !== location.origin) return
    event.preventDefault()
    navigate(url)
  })
  window.addEventListener('popstate', () => {
    if (location.pathname === '/prophecy-archive') navigate(location.href, false)
  })
  function showSlice(event) {
    const slice = event.target.closest?.('[data-slice-label]')
    const donut = slice?.closest('[data-accuracy] [data-donut]')
    if (!donut) return
    donut.querySelector('[data-donut-count]').textContent = slice.dataset.sliceCount
    donut.querySelector('[data-donut-label]').textContent = slice.dataset.sliceLabel
  }
  function resetSlice(event) {
    const donut = event.target.closest?.('[data-accuracy] [data-donut]')
    if (!donut) return
    donut.querySelector('[data-donut-count]').textContent = donut.dataset.total
    donut.querySelector('[data-donut-label]').textContent = donut.dataset.centerLabel
  }
  document.addEventListener('pointerover', showSlice)
  document.addEventListener('focusin', showSlice)
  document.addEventListener('pointerout', resetSlice)
  document.addEventListener('focusout', resetSlice)
}
