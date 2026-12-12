// Native scrolling handles touch and trackpad gestures. These controls add
// one-card steps for mouse and keyboard users under the existing script policy.
(() => {
  function mount() {
    const hub = document.querySelector('[data-link-hub]')
    if (!hub || hub.dataset.ready) return
    hub.dataset.ready = 'true'

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hero = hub.querySelector('[data-hub-hero]')
    const video = hero.querySelector('[data-hub-video]')
    const videoControl = hero.querySelector('[data-hub-video-control]')

    function updateVideoControl() {
      videoControl.textContent = video.ended ? '↻' : video.paused ? '▶' : 'Ⅱ'
      const { play, pause, replay } = videoControl.dataset
      videoControl.setAttribute('aria-label', video.ended ? replay : video.paused ? play : pause)
    }

    videoControl.hidden = false
    videoControl.addEventListener('click', () => {
      if (video.paused || video.ended) video.play().catch(updateVideoControl)
      else video.pause()
    })
    video.addEventListener('playing', () => {
      hero.setAttribute('data-hub-playing', '')
      updateVideoControl()
    })
    video.addEventListener('pause', updateVideoControl)
    video.addEventListener('ended', () => {
      hero.removeAttribute('data-hub-playing')
      updateVideoControl()
    })
    video.addEventListener('error', () => {
      hero.removeAttribute('data-hub-playing')
      videoControl.hidden = true
    })
    if (!reduceMotion.matches) video.play().catch(updateVideoControl)

    const rail = hub.querySelector('[data-hub-rail]')
    const track = rail.querySelector('[data-hub-track]')
    const controls = rail.querySelector('[data-hub-rail-buttons]')
    const previous = controls.querySelector('[data-hub-previous]')
    const next = controls.querySelector('[data-hub-next]')

    const cards = Array.from(track.children)
    let active = 0
    let pointerStart = null
    let swiped = false
    track.dataset.carousel = 'true'
    controls.hidden = cards.length < 2

    function updateRail() {
      cards.forEach((card, index) => {
        const offset = (index - active + cards.length) % cards.length
        card.dataset.position = offset === 0 ? 'center' : offset === 1 ? 'right' : offset === cards.length - 1 ? 'left' : 'hidden'
        card.inert = card.dataset.position === 'hidden'
        card.tabIndex = index === active ? 0 : -1
      })
    }
    function moveRail(direction) {
      active = (active + direction + cards.length) % cards.length
      updateRail()
    }
    previous.addEventListener('click', () => moveRail(-1))
    next.addEventListener('click', () => moveRail(1))
    track.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      moveRail(event.key === 'ArrowRight' ? 1 : -1)
      cards[active].focus({ preventScroll: true })
    })
    track.addEventListener('pointerdown', event => {
      pointerStart = { x: event.clientX, y: event.clientY }
      swiped = false
    })
    track.addEventListener('pointerup', event => {
      if (!pointerStart) return
      const dx = event.clientX - pointerStart.x
      const dy = event.clientY - pointerStart.y
      pointerStart = null
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        swiped = true
        moveRail(dx < 0 ? 1 : -1)
      }
    })
    track.addEventListener('pointercancel', () => { pointerStart = null })
    track.addEventListener('dragstart', event => event.preventDefault())
    track.addEventListener('click', event => {
      if (swiped) { event.preventDefault(); swiped = false; return }
      const card = event.target.closest('a')
      const index = cards.indexOf(card)
      if (index !== -1 && index !== active) {
        event.preventDefault()
        active = index
        updateRail()
      }
    })
    updateRail()
  }
  mount()
  document.addEventListener('ministry:page-ready', mount)
})()
