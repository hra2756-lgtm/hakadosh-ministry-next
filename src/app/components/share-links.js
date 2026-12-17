import { PlatformIcon } from './platform-icon'
import './share-icons.css'

export function ShareLinks({ whatsapp, x, text }) {
  return <>
    <a className="share-icon share-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={text.shareWhatsApp} title={text.shareWhatsApp}>
      <PlatformIcon platform="whatsapp" />
    </a>
    <a className="share-icon share-x" href={x} target="_blank" rel="noopener noreferrer" aria-label={text.shareX} title={text.shareX}>
      <PlatformIcon platform="x" />
    </a>
  </>
}
