import { searchBible, readablePassageQuery } from './bible.mjs'

export const SITE_ORIGIN = 'https://www.hakadoshministry.com'

// Public share pages use an explicit language, never a visitor's cookie. Only
// validated Bible references can reach image generation; no arbitrary text/URLs.
export function scriptureShare(query, language) {
  if (!['en', 'es'].includes(language) || typeof query !== 'string' || query.length > 1000) return null
  const result = searchBible(query, language)
  if (result.type !== 'passage' || !result.rows.length) return null
  const canonical = result.selections.map(({ book, chapter, endChapter, start, end }) => {
    if (end === Infinity) return `${book.id} ${chapter}${endChapter !== chapter ? `-${endChapter}` : ''}`
    return `${book.id} ${chapter}:${start}${endChapter !== chapter ? `-${endChapter}:${end}` : end !== start ? `-${end}` : ''}`
  }).join('; ')
  const params = new URLSearchParams({ lang: language, q: canonical })
  const title = readablePassageQuery(result)
  return {
    language, query: canonical, title, rows: result.rows,
    version: language === 'es' ? 'BES' : 'BSB',
    path: `/gospel/share?${params}`,
    url: `${SITE_ORIGIN}/gospel/share?${params}`,
    // New editions must not reuse cached images of the previous translations.
    image: `/gospel/share/image?${params}&edition=${language === 'es' ? 'bes-2026' : 'bsb-3'}&layout=4`,
    reader: `/gospel/open?${params}`,
  }
}

export function scriptureShareLinks(share) {
  const text = `${share.title} (${share.version})`
  return {
    whatsapp: `https://wa.me/?${new URLSearchParams({ text: `${text}\n${share.url}` })}`,
    x: `https://twitter.com/intent/tweet?${new URLSearchParams({ text: text.slice(0, 160), url: share.url })}`,
  }
}

function wrap(text, width) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if (line && line.length + word.length + 1 > width) { lines.push(line); line = '' }
    line += `${line ? ' ' : ''}${word}`
  }
  if (line) lines.push(line)
  return lines
}

// Keep the text readable at social-preview sizes. Long selections are explicitly
// marked as excerpts; the link always retains the entire requested passage.
export function scriptureImageModel(share, portrait = false) {
  // Short portraits can use larger type. Reserve a line between verses.
  const textLength = share.rows.reduce((total, row) => total + row.text.length + 6, 0)
  let width = portrait ? Math.min(56, Math.max(20, Math.ceil(Math.sqrt(textLength * 2.6)))) : 72
  const maxLines = portrait ? 23 : 9
  const oneChapter = new Set(share.rows.map(row => `${row.book}.${row.chapter}`)).size === 1
  const verseText = row => `${oneChapter ? row.verse : row.reference}  ${row.text}`
  if (width < 56 && share.rows.reduce((count, row) => count + wrap(verseText(row), width).length + 1, -1) > maxLines) {
    width = 56
  }
  const lines = []
  let included = 0
  for (const row of share.rows) {
    const next = wrap(verseText(row), width)
    const gap = lines.length ? 1 : 0
    if (lines.length + gap + next.length > maxLines) {
      if (!lines.length) lines.push(...next.slice(0, maxLines - 1), '…')
      break
    }
    if (gap) lines.push('')
    lines.push(...next)
    included++
  }
  // Allow 0.6 em per character across the 910px portrait text area.
  const fontSize = portrait ? Math.min(Math.floor(910 / (width * 0.6)), Math.floor(900 / lines.length)) : 26
  return { lines, fontSize, excerpt: included < share.rows.length, title: share.title.length > 85 ? `${share.title.slice(0, 82)}…` : share.title }
}
