import test from 'node:test'
import assert from 'node:assert/strict'
import { scriptureShare, scriptureShareLinks, scriptureImageModel } from '../src/lib/scripture-share.mjs'
import { scriptureFrame } from '../src/lib/scripture-frame.mjs'

test('portrait downloads and landscape previews carry the self-contained Gospel frame', () => {
  for (const [portrait, width, height] of [[true, 1080, 1920], [false, 1200, 630]]) {
    const svg = scriptureFrame(portrait)
    assert.ok(svg.includes(`viewBox="0 0 ${width} ${height}"`))
    assert.equal(svg.match(/href="#corner"/g).length, 4)
    assert.match(svg, /href="#sky"/)
    assert.doesNotMatch(svg, /href="(?!#)/)
  }
})

test('sharing preserves the complete selection and explicit language in stable public links', () => {
  const share = scriptureShare('Matthew 24:1-3', 'en')
  assert.equal(share.rows.length, 3)
  assert.equal(share.query, 'MAT 24:1-3')
  assert.equal(share.version, 'BSB')
  const es = scriptureShare('Mateo 24:1–3', 'es')
  assert.equal(es.rows.length, 3)
  assert.equal(es.query, share.query)
  assert.equal(es.version, 'BES')
  assert.notEqual(es.rows[0].text, share.rows[0].text)
  for (const item of [share, es]) {
    const url = new URL(item.url)
    assert.equal(url.origin, 'https://www.hakadoshministry.com')
    assert.equal(url.searchParams.get('lang'), item.language)
    assert.equal(url.searchParams.get('q'), item.query)
    const links = scriptureShareLinks(item)
    assert.ok(new URL(links.whatsapp).searchParams.get('text').includes(item.url))
    assert.equal(new URL(links.x).searchParams.get('url'), item.url)
  }
})

test('image endpoints cannot accept arbitrary text, unsupported languages, unbounded input or invalid verses', () => {
  for (const query of [null, ['John 3:16'], 'faith', '<script>alert(1)</script>', 'John 3:999', 'John 3:16 '.repeat(150), 'Genesis 1-50']) assert.equal(scriptureShare(query, 'en'), null)
  assert.equal(scriptureShare('John 3:16', 'fr'), null)
  assert.equal(scriptureShare('John 3:16', undefined), null)
})

test('short passages fit; long images label excerpts without truncating the shared reader', () => {
  const short = scriptureShare('Psalm 23:1-2', 'en')
  const model = scriptureImageModel(short, true)
  assert.equal(model.excerpt, false)
  assert.ok(model.lines.join(' ').includes('The LORD is my shepherd'))
  const long = scriptureShare('Psalm 119', 'en')
  assert.ok(model.fontSize > scriptureImageModel(long, true).fontSize)
  assert.equal(long.rows.length, 176)
  for (const portrait of [false, true]) {
    const image = scriptureImageModel(long, portrait)
    assert.equal(image.excerpt, true)
    assert.ok(image.lines.length <= (portrait ? 23 : 9))
    assert.ok(image.lines.every(line => !line.includes('<')))
  }
  assert.equal(long.rows.length, 176)
  assert.equal(new URL(long.url).searchParams.get('q'), 'PSA 119')
})

test('portrait fallback leaves room for wide words in English and Spanish', () => {
  for (const [query, language] of [['John 13:34', 'en'], ['Mateo 6:31', 'es']]) {
    const share = scriptureShare(query, language)
    const model = scriptureImageModel(share, true)
    assert.equal(model.excerpt, false)
    assert.equal(model.lines.join(' '), `${share.rows[0].verse} ${share.rows[0].text}`.replace(/\s+/g, ' ').trim())
    assert.ok(model.fontSize <= 76 && model.fontSize > 50)
  }
})

test('multiple chapters retain identifying references in the image', () => {
  const share = scriptureShare('John 3:36-4:2; Romans 8:28', 'en')
  assert.equal(share.rows.length, 4)
  assert.match(scriptureImageModel(share, true).lines[0], /^John 3:36/)
})
