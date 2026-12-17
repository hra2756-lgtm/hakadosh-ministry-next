(() => {
  const youtube = 'https://www.youtube-nocookie.com'

  // Approximate pulse tempos, keyed by video so playlist reordering is safe.
  // Use a half-time pulse for faster songs. Live arrangements can drift.
  const tempos = new Map([
    ['CFfQFwjfTPY', 72],   // Mighty Name of Jesus
    ['PYUr_wRIMpw', 84],   // When Wind Meets Fire
    ['u9TCQuni5Jw', 63.5], // Revival's in the Air
    ['1ozGKlOzEVc', 70],   // New Wine
    ['6DjKbUQfe9U', 72],   // No One Like the Lord
    ['UaTkUvfk4jQ', 79],   // Heard About a River
    ['ZKSXhpAi3RE', 66],   // Center
    ['f3jsti63Q2E', 58],   // We Make Space
    ['AKaDtKRIFNY', 71],   // Holy Hands
    ['oOXvQz_gtfA', 72],   // Holy Forever
    ['awkO61T6i0k', 82],   // Raise a Hallelujah
    ['Q-Ahi8ScH6c', 68],   // Who Else
    ['QufS8jLfCj8', 68],
  ])

  let binding
  function mount() {
    binding?.abort()
    const stage = document.querySelector('.music-stage')
    const frame = stage?.querySelector('.music-player')
    if (!frame) return
    binding = new AbortController()
    const { signal } = binding
    const aura = stage.querySelector('.music-aura')
    const id = new URL(frame.src).pathname.split('/').pop()
    aura.style.setProperty('--measure', (240 / (tempos.get(id) || 72)) + 's')
    let speed = 1
    let playing = stage.hasAttribute('data-playing')

    function update(state, time, rate) {
      if (typeof state === 'number' && playing !== (state === 1)) {
        playing = state === 1
        stage.toggleAttribute('data-playing', playing)
      }
      if (Number.isFinite(rate) && rate > 0 && rate <= 4) speed = rate
      if (!playing || !aura.getAnimations) return
      if (!Number.isFinite(time) && rate === undefined && state === undefined) return
      // Keep the CSS pulse on the playback clock after a seek or speed change.
      for (const animation of aura.getAnimations({ subtree: true })) {
        if (!animation.animationName) continue
        if (animation.playbackRate !== speed) animation.playbackRate = speed
        if (Number.isFinite(time) && time >= 0 && Math.abs(animation.currentTime - time * 1000) > 180) {
          animation.currentTime = time * 1000
        }
      }
    }

    // Listen only to the active privacy-enhanced player. No audio capture,
    // automatic playback or third-party scripts in the parent document.
    function send(message) {
      frame.contentWindow?.postMessage(JSON.stringify(message), youtube)
    }
    function listen() {
      update(0)
      send({ event: 'listening', id: 1, channel: 'widget' })
    }
    window.addEventListener('message', event => {
      if (event.origin !== youtube || event.source !== frame.contentWindow || !frame.isConnected) return
      let message
      try { message = JSON.parse(event.data) } catch { return }
      if (message?.event === 'onReady') {
        for (const name of ['onStateChange', 'onPlaybackRateChange', 'onError']) {
          send({ event: 'command', func: 'addEventListener', args: [name], id: 1, channel: 'widget' })
        }
      } else if (message?.event === 'onStateChange') update(message.info)
      else if (message?.event === 'onPlaybackRateChange') update(undefined, undefined, message.info)
      else if (message?.event === 'onError') update(0)
      else if (message?.event === 'infoDelivery' || message?.event === 'initialDelivery') {
        const data = message.info
        if (data) update(data.playerState, data.currentTime, data.playbackRate)
      }
    }, { signal })
    frame.addEventListener('load', listen, { signal })
    // The deferred script may run after the iframe has already loaded.
    listen()
  }

  mount()
  document.addEventListener('ministry:page-ready', mount)
  window.addEventListener('pageshow', event => { if (event.persisted) mount() })
})()
