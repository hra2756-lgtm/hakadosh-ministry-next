// Progressive controls work with the site's strict, external-script-only CSP.
if (!window.hakadoshArchive) {
  window.hakadoshArchive = true
  // Keep the selected year visible across filtered page replacements without scrolling the page.
  function revealYear() {
    const years = document.querySelector('[data-archive-years]')
    const selected = years?.querySelector('[aria-current]')
    if (!selected || years.scrollWidth <= years.clientWidth) return
    const edge = selected.getBoundingClientRect().right - years.getBoundingClientRect().right
    if (edge > 0) years.scrollLeft += edge + 8
  }
  revealYear()
  document.addEventListener('ministry:page-ready', revealYear)
  document.addEventListener('change', event => {
    if (event.target.id === 'archive-sort') event.target.form.requestSubmit()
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
