import { ImageResponse } from 'next/og'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { scriptureShare, scriptureImageModel } from '../../../../lib/scripture-share.mjs'
import { scriptureFrame } from '../../../../lib/scripture-frame.mjs'
import { isNewTestament } from '../../../../lib/bible.mjs'
import { gospelText } from '../../../../lib/gospel-translations.mjs'

export const runtime = 'nodejs'
const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), 'public/favicon.png')).toString('base64')}`
const frame = portrait => `data:image/svg+xml;base64,${Buffer.from(scriptureFrame(portrait)).toString('base64')}`
const portraitFrame = frame(true)
const previewFrame = frame(false)

export function GET(request) {
  const params = new URL(request.url).searchParams
  const share = scriptureShare(params.get('q'), params.get('lang'))
  if (!share) return new Response('Invalid Scripture reference', { status: 400 })
  const portrait = params.get('format') === 'portrait'
  const model = scriptureImageModel(share, portrait)
  const width = portrait ? 1080 : 1200
  const height = portrait ? 1920 : 630
  const titleColor = isNewTestament(share.rows[0].book) ? '#793044' : '#27466a'
  const titleSize = portrait ? (model.title.length > 34 ? 43 : 76) : (model.title.length > 48 ? 23 : 36)
  const lineHeight = portrait ? Math.ceil(model.fontSize * 1.35) : 33
  const excerpt = share.language === 'es' ? 'Extracto · Lee el pasaje completo en nuestro sitio' : 'Excerpt · Read the full passage on our website'
  const version = gospelText[share.language].version
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', width, height, background: '#f4eedf', color: '#29251d', padding: portrait ? '110px 85px 62px' : '55px 74px' }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse embeds the reader artwork in the PNG. */}
      <img src={portrait ? portraitFrame : previewFrame} alt="" width={width} height={height} style={{position: 'absolute', top: 0, left: 0}} />
      <div style={{ display: 'flex', fontSize: titleSize, color: titleColor, lineHeight: 1.2, paddingBottom: portrait ? 28 : 12, borderBottom: '2px solid #a48c50' }}>{model.title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center', fontSize: model.fontSize, lineHeight: `${lineHeight}px` }}>
        {model.lines.map((line, index) => <div key={index} style={{ display: 'flex', minHeight: lineHeight, flexShrink: 0 }}>{line || ' '}</div>)}
      </div>
      {model.excerpt && <div style={{display: 'flex', color: '#625845', fontSize: portrait ? 26 : 18, marginBottom: 12}}>{excerpt}</div>}
      <div style={{ display: 'flex', flexDirection: portrait ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: portrait ? 22 : 14, borderTop: '2px solid #a48c50', color: '#625845', fontSize: portrait ? 30 : 20 }}>
        <div style={{ display: 'flex' }}>{version}</div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders embedded image bytes, not browser HTML. */}
        {portrait && <img src={logo} alt="" width={96} height={96} style={{ margin: '12px 0' }} />}
        <div style={{ display: 'flex' }}>www.hakadoshministry.com</div>
      </div>
    </div>,
    { width, height,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800', ...(params.get('download') === '1' ? { 'Content-Disposition': `attachment; filename="scripture-${share.language}-${share.rows[0].key}.png"` } : {}) } },
  )
}
