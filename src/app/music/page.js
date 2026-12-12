import { getPageMetadata, getLanguage } from '../../lib/language'
import './music.css'
import { getMusicPlaylist } from '../../lib/youtube'
import { PanelArt } from '../components/panel-art'

export async function generateMetadata() {
  return getPageMetadata('music')
}

export default async function Page({searchParams}) {
  const { language } = await getLanguage()
  const es = language === 'es'
  const playlist = 'PLWgcmr3svIpo'
  const result=await getMusicPlaylist(),params=await searchParams
  const selected=result.videos.find(video=>video.id===params?.v)||result.videos[0]
  return <section className="music-shell">
    <p className="content-eyebrow">Hakadosh Ministry · {es ? 'Música' : 'Music'}</p>
    <div className="music-panel" data-frame="black">
      <PanelArt />
      <header className="music-heading">
        <h1>{es ? 'Un momento de adoración' : 'A moment of worship'}</h1>
        <p>{es ? 'Haz una pausa y adora al Señor con esta selección de canciones.' : 'Take a moment to worship the Lord with this selection of songs.'}</p>
      </header>
      <div className="music-listening" id="music-listening">
        <div>
          {selected?.embeddable ? <iframe key={selected.id} className="music-player" src={`https://www.youtube-nocookie.com/embed/${selected.id}?hl=${language}&playsinline=1&autoplay=0`} title={selected.title} allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <p className="music-unavailable">{es ? 'Abre esta selección en YouTube para escucharla.' : 'Open this selection on YouTube to listen.'}</p>}
          {selected&&<div className="music-now"><h2>{selected.title}</h2><p>{selected.channelTitle}</p></div>}
          <a className="music-playlist-button" href={`https://www.youtube.com/playlist?list=${playlist}`} target="_blank" rel="noopener noreferrer">{es ? 'Ver la lista en YouTube' : 'View playlist on YouTube'} ↗</a>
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
  </section>
}
