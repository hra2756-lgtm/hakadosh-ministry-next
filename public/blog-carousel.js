(() => {
  function mount() {
    const root = document.querySelector('[data-blog-carousel]')
    if (!root || root.dataset.ready) return
    root.dataset.ready = 'true'
    const track = root.querySelector('[data-carousel-track]')
    const cards = Array.from(track.children)
    const status = root.querySelector('[data-carousel-status]')
    let active = 0
    let start = null
    let swiped = false
    track.dataset.enhanced = 'true'
    root.querySelector('[data-carousel-controls]').hidden = cards.length < 2
    function update() {
      cards.forEach((card, index) => {
        const offset = (index - active + cards.length) % cards.length
        card.dataset.position = offset === 0 ? 'center' : offset === 1 ? 'right' : offset === cards.length - 1 ? 'left' : 'hidden'
        card.inert = index !== active
      })
      status.textContent = `${active + 1} / ${cards.length}`
    }
    function move(direction) { active = (active + direction + cards.length) % cards.length; update() }
    root.querySelector('[data-carousel-prev]').addEventListener('click', () => move(-1))
    root.querySelector('[data-carousel-next]').addEventListener('click', () => move(1))
    track.addEventListener('pointerdown', event => { start = { x: event.clientX, y: event.clientY }; swiped = false })
    track.addEventListener('pointerup', event => {
      if (!start) return
      const dx = event.clientX - start.x, dy = event.clientY - start.y
      start = null
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; move(dx < 0 ? 1 : -1) }
    })
    track.addEventListener('pointercancel', () => { start = null })
    track.addEventListener('dragstart', event => event.preventDefault())
    track.addEventListener('click', event => { if (swiped) { event.preventDefault(); event.stopImmediatePropagation(); swiped = false } }, true)
    update()
  }
  mount()
  document.addEventListener('ministry:page-ready', mount)
})()
