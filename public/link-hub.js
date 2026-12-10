// Native scrolling handles touch and trackpad gestures. These controls add
// one-card steps for mouse and keyboard users under the existing script policy.
(() => {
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

  function updateRail() {
    const limit = track.scrollWidth - track.clientWidth
    // scrollWidth rounds to pixels while a snapped position can be fractional.
    const tolerance = 2
    controls.hidden = limit <= tolerance
    previous.disabled = track.scrollLeft <= tolerance
    next.disabled = track.scrollLeft >= limit - tolerance
  }

  function moveRail(direction) {
    const first = track.children[0]
    const second = track.children[1]
    if (!first || !second) return
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left
    track.scrollBy({ left: direction * step, behavior: reduceMotion.matches ? 'instant' : 'smooth' })
  }

  previous.addEventListener('click', () => moveRail(-1))
  next.addEventListener('click', () => moveRail(1))
  track.addEventListener('scroll', updateRail, { passive: true })
  new ResizeObserver(updateRail).observe(track)
  updateRail()
})()
