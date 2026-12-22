import { scriptureShareLinks, scriptureImageModel } from '../../lib/scripture-share.mjs'
import { PlatformIcon } from './platform-icon'
import { ShareLinks } from './share-links'
import './scripture-share.css'

export function ScriptureShare({ share, text }) {
  const links = scriptureShareLinks(share)
  const image = `${share.image}&format=portrait&download=1`
  return <div className="scripture-share" data-scripture-share data-title={`${share.title} (${share.version})`}
    data-image={`${share.image}&format=portrait`} data-preparing={text.imagePreparing} data-failed={text.imageFailed}
    data-instagram-help={text.instagramHelp} data-share-help={text.shareImageHelp}>
    <div className="scripture-share-buttons" role="group" aria-label={text.share}>
      <ShareLinks whatsapp={links.whatsapp} x={links.x} text={text} />
      <a className="share-icon scripture-instagram" href={image} download data-instagram-share aria-label={text.shareInstagram} title={text.shareInstagram}>
        <PlatformIcon platform="instagram" />
      </a>
      <a className="share-icon share-blue scripture-camera" href={image} download aria-label={text.downloadImage} title={text.downloadImage}>
        <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
          <path d="M6.5 8H9l1.4-2.2A3 3 0 0 1 13 4.4h6a3 3 0 0 1 2.6 1.4L23 8h2.5A4.5 4.5 0 0 1 30 12.5v11a4.5 4.5 0 0 1-4.5 4.5h-19A4.5 4.5 0 0 1 2 23.5v-11A4.5 4.5 0 0 1 6.5 8Z" />
          <circle cx="16" cy="17.5" r="7" fill="#143374" />
          <circle cx="16" cy="17.5" r="5.3" fill="#318bff" />
          <circle cx="16" cy="17.5" r="3.7" fill="#091e54" />
          <circle cx="14.3" cy="15.7" r="1.35" />
          <circle cx="25.3" cy="12.1" r="1.6" fill="#f6b526" />
        </svg>
      </a>
    </div>
    {scriptureImageModel(share, true).excerpt && <p className="scripture-share-help">{text.imageExcerpt}</p>}
    <p className="scripture-share-status" data-share-status role="status" aria-live="polite" />
    <noscript><p className="scripture-share-help">{text.instagramHelp}</p></noscript>
  </div>
}
