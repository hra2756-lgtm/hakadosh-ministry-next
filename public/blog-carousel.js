(() => {
  function mount() {
    const root = document.querySelector('[data-blog-carousel]')
    const periods = root?.querySelector('.blog-periods')
    const selected = periods?.querySelector('[aria-current]')
    if (selected && periods.scrollWidth > periods.clientWidth) {
      // Keep a selected month in view after the server replaces the results, without moving the page.
      const edge = selected.getBoundingClientRect().right - periods.getBoundingClientRect().right
      if (edge > 0) periods.scrollLeft += edge + 8
    }
    const track = root?.querySelector('[data-carousel-track]')
    if (!track || root.dataset.ready || track.childElementCount < 2) return
    root.dataset.ready = 'true'
    const cards = Array.from(track.children)
    const stories = root.querySelectorAll('.blog-story')
    const status = root.querySelector('[data-carousel-status]')
    let active = 0
    let start = null
    let handledGesture = false
    root.querySelector('[data-carousel-controls]').hidden = false
    function update() {
      cards.forEach((card, index) => {
        card.hidden = index !== active
        stories[index].hidden = index === active
      })
      status.textContent = `${active + 1} / ${cards.length} — ${cards[active].querySelector('h2').textContent}`
      document.dispatchEvent(new Event('ministry:blog-feature'))
    }
    function move(direction) { active = (active + direction + cards.length) % cards.length; update() }
    root.querySelector('[data-carousel-prev]').addEventListener('click', () => move(-1))
    root.querySelector('[data-carousel-next]').addEventListener('click', () => move(1))
    // The arrows overlay the photograph, so allow swipes to start on either.
    const spotlight = root.querySelector('.blog-spotlight')
    spotlight.addEventListener('pointerdown', event => {
      handledGesture = false
      start = event.isPrimary && event.button === 0 && event.target.closest('.blog-cover, .blog-carousel-controls button')
        ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
    })
    spotlight.addEventListener('pointerup', event => {
      if (start?.id !== event.pointerId) return
      const dx = event.clientX - start.x, dy = event.clientY - start.y
      start = null
      const button = event.target.closest('.blog-carousel-controls button')
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        handledGesture = true
        move(dx < 0 ? 1 : -1)
      } else if (button && event.pointerType === 'touch' && Math.hypot(dx, dy) < 12) {
        // A quick tap after a flick can deliver pointerup without a click.
        handledGesture = true
        move(button.hasAttribute('data-carousel-next') ? 1 : -1)
      }
    })
    spotlight.addEventListener('pointercancel', () => { start = null })
    spotlight.addEventListener('dragstart', event => { if (start) event.preventDefault() })
    spotlight.addEventListener('click', event => {
      // Skip the gesture's synthetic click, but keep keyboard and assistive clicks.
      if (!handledGesture || !event.detail) return
      event.preventDefault()
      event.stopImmediatePropagation()
      handledGesture = false
    }, true)
    update()
  }
  mount()
  document.addEventListener('ministry:page-ready', mount)
})()
