// Progressive controls work with the site's strict, external-script-only CSP.
if (!window.hakadoshArchive) {
  window.hakadoshArchive = true
  document.addEventListener('change', event => {
    if (event.target.id === 'archive-sort') event.target.form.requestSubmit()
  })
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
  document.addEventListener('click', event => {
    const toggle = event.target.closest?.('[data-chart-toggle]')
    if (toggle) {
      expand(toggle.closest('[data-accuracy]'), toggle.getAttribute('aria-expanded') !== 'true')
      return
    }
  })
  document.addEventListener('ministry:page-ready', event => {
    if (event.detail.chartExpanded) expand(document.querySelector('[data-accuracy]'), true)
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
