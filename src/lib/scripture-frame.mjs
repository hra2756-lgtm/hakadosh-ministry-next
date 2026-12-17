import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Flatten the reader's own artwork into one self-contained SVG. Both canvas
// and the social image renderer need every reference to resolve inside it.
function artwork(svg) {
  return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).replaceAll('href="#', 'xlink:href="#')
}
const corner = artwork(readFileSync(join(process.cwd(), 'public/media/gospel-corner.svg'), 'utf8'))
const sky = artwork(readFileSync(join(process.cwd(), 'public/media/gospel-sky.svg'), 'utf8'))
  .replace(/#[\da-f]{6}\b/gi, '#9a7028')

export function scriptureFrame(portrait) {
  const width = portrait ? 1080 : 1200
  const height = portrait ? 1920 : 630
  const inset = portrait ? 26 : 16
  const scale = portrait ? 1.4 : 0.9
  const rect = (offset, radius) => `x="${offset}" y="${offset}" width="${width - 2 * offset}" height="${height - 2 * offset}" rx="${radius}"`
  const paper = rect(inset, 22)
  const rim = rect(inset - 8, 30)
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="paper" x2="1" y2=".4">
        <stop stop-color="#eee2bf"/><stop offset=".28" stop-color="#f4eedf"/>
        <stop offset=".72" stop-color="#f4eedf"/><stop offset="1" stop-color="#eee2bf"/>
      </linearGradient>
      <linearGradient id="wash" x2="0" y2="1">
        <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="interior"><rect ${paper}/></clipPath>
      <mask id="soft"><rect width="640" height="360" fill="url(#wash)"/></mask>
      <g id="sky" transform="translate(${width - inset} ${inset}) scale(${portrait ? 1.8 : 1.4}) translate(-640 0)" mask="url(#soft)">${sky}</g>
      <g id="corner" transform="translate(${inset} ${inset}) scale(${scale})">${corner}</g>
    </defs>
    <rect width="100%" height="100%" fill="#080702"/>
    <g fill="none" stroke="#edcf76">
      <rect ${rim} stroke-width="16" opacity=".1"/>
      <rect ${rim} stroke-width="9" opacity=".15"/>
      <rect ${rim} stroke-width="3"/>
    </g>
    <rect ${paper} fill="url(#paper)"/>
    <g clip-path="url(#interior)" opacity=".25">
      <use xlink:href="#sky"/>
      <use xlink:href="#sky" transform="rotate(180 ${width / 2} ${height / 2})"/>
    </g>
    <rect ${rect(inset + 10 * scale, 16)} stroke="#b89349" stroke-width="${scale}" fill="none"/>
    <use xlink:href="#corner"/>
    <use xlink:href="#corner" transform="translate(${width} 0) scale(-1 1)"/>
    <use xlink:href="#corner" transform="translate(0 ${height}) scale(1 -1)"/>
    <use xlink:href="#corner" transform="translate(${width} ${height}) scale(-1 -1)"/>
  </svg>`
}
