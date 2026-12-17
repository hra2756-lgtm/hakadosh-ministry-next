import { headers } from 'next/headers'
import { getPageMetadata, getLanguage } from '../../lib/language'
import './music.css'
import { getMusicPlaylist } from '../../lib/youtube'
import { PanelArt } from '../components/panel-art'
import glow from '../components/panel-glow.module.css'

export async function generateMetadata() {
  return getPageMetadata('music')
}

async function playerUrl(id, language) {
  const host = (await headers()).get('host') || ''
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
  const origin = local ? `http://${host}` : `https://${host}`
  const params = new URLSearchParams({ hl: language, playsinline: '1', autoplay: '0', enablejsapi: '1', origin })
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`
}

export default async function Page({searchParams}) {
  const { language } = await getLanguage()
  const es = language === 'es'
  const playlist = 'PLWgcmr3svIpo'
  const result=await getMusicPlaylist(),params=await searchParams
  const selected=result.videos.find(video=>video.id===params?.v)||result.videos[0]
  return <section className="music-shell">
    <p className="content-eyebrow">Hakadosh Ministry · {es ? 'Música' : 'Music'}</p>
    <div className="music-stage">
      <div className="music-aura" aria-hidden="true"><span className={glow.lights} /></div>
      <div className="music-panel" data-frame="black">
        <PanelArt />
        <header className="music-heading">
          <h1>{es ? 'Un momento de adoración' : 'A moment of worship'}</h1>
          <p>{es ? 'Haz una pausa y adora al Señor con esta selección de canciones.' : 'Take a moment to worship the Lord with this selection of songs.'}</p>
        </header>
        <div className="music-listening" id="music-listening">
          <div>
            {selected?.embeddable ? <iframe key={selected.id} className="music-player" src={await playerUrl(selected.id, language)} title={selected.title} allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <p className="music-unavailable">{es ? 'Abre esta selección en YouTube para escucharla.' : 'Open this selection on YouTube to listen.'}</p>}
            {selected&&<div className="music-now"><h2>{selected.title}</h2><p>{selected.channelTitle}</p></div>}
            <a className="music-playlist-button" href={`https://www.youtube.com/playlist?list=${playlist}`} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true">
                <path fill="#f03" d="M27.4 3.2A3.7 3.7 0 0 0 24.8.6C22.6 0 14 0 14 0S5.4 0 3.2.6A3.7 3.7 0 0 0 .6 3.2C0 5.4 0 10 0 10s0 4.6.6 6.8a3.7 3.7 0 0 0 2.6 2.6C5.4 20 14 20 14 20s8.6 0 10.8-.6a3.7 3.7 0 0 0 2.6-2.6C28 14.6 28 10 28 10s0-4.6-.6-6.8Z"/>
                <path fill="white" d="M11.2 5.7v8.6l7.5-4.3Z"/>
              </svg>
              {es ? 'Ver la lista en YouTube' : 'View playlist on YouTube'}
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
            </a>
          </div>
          <nav className="music-queue" aria-label={es?'Canciones de la lista':'Playlist songs'}>
            <h2>{es?'Canciones':'Songs'} · {result.videos.length}</h2>
            {result.unavailable&&<p>{es?'La lista no está disponible temporalmente.':'The song list is temporarily unavailable.'}</p>}
            <ol>{result.videos.map(video=><li key={video.id}><a href={`/music?v=${video.id}#music-listening`} aria-current={video.id===selected?.id?'true':undefined}><span className="music-song-title">{video.title}</span><span className="music-song-detail">{video.channelTitle} · {video.duration}{!video.embeddable?' · YouTube ↗':''}</span></a></li>)}</ol>
          </nav>
        </div>
        <div className="music-footer">
          <p>{es ? 'La música se reproduce desde YouTube. Si una canción no está disponible aquí, abre la lista en YouTube.' : 'Music plays through YouTube. If a song is unavailable here, open the playlist on YouTube.'}</p>
          <p className="music-credit">{es ? 'Música de sus respectivos artistas y titulares de derechos.' : 'Music by the respective artists and rights holders.'}</p>
          <p className="music-policy"><a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">{es ? 'Términos de YouTube' : 'YouTube Terms'}</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">{es ? 'Privacidad de Google' : 'Google Privacy'}</a></p>
        </div>
      </div>
    </div>
    <script src="/music-glow.js" defer />
  </section>
}
