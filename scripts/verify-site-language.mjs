import assert from 'node:assert/strict'
import { translations } from '../src/lib/translations.mjs'
import { youtubeChannels } from '../src/lib/youtube-channels.mjs'
import { MINISTRY_EMAIL, SOCIAL_LINKS } from '../src/lib/contact-config.mjs'
import { gospelText } from '../src/lib/gospel-translations.mjs'
import { blogText } from '../src/lib/blog-translations.mjs'
import { archiveText } from '../src/lib/prophecy-archive.mjs'
import { getDailyPassage, passageHref } from '../src/lib/bible.mjs'

const base = new URL(process.argv[2] ?? 'http://localhost:3100')
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname), 'Use a local verification server')

function textKeys(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) => {
    const path = `${prefix}.${key}`
    if (typeof value === 'object') return textKeys(value, path)
    assert.ok(typeof value === 'string' && value.trim(), `Missing translation at ${path}`)
    return [path]
  }).sort()
}
assert.deepEqual(textKeys(translations.en), textKeys(translations.es), 'Translations must cover the same content')

async function page(path, language) {
  const response = await fetch(new URL(path, base), {
    headers: language === undefined ? {} : { Cookie: `site-language=${language}` },
  })
  assert.equal(response.status, 200, `Page failed: ${path}`)
  return { html: await response.text(), cache: response.headers.get('cache-control') }
}

let checkedPages = 0
for (const language of ['en', 'es']) {
  const { nav } = translations[language]
  for (const route of ['/', '/prophecy-archive', ...Object.keys(nav).filter(key => key !== 'home').map(key => `/${key}`)]) {
    const { html, cache } = await page(route, language)
    checkedPages++
    assert.ok(html.includes(`<html lang="${language}"`), `Wrong document language: ${route}`)
    assert.ok(html.includes(`>${translations[language].selectedLanguage}</span>`), 'Wrong selected-language marker')
    assert.ok(cache?.includes('private') || cache?.includes('no-store'), 'Personalized pages must not be publicly cached')
    const navigation = html.match(/<nav class="site-navigation"[\s\S]*?<\/nav>/)?.[0]
    assert.ok(navigation, 'Missing main navigation')
    const youtubeLinks = [...navigation.matchAll(/href="(\/youtube-[^"]+)"/g)]
    assert.equal(youtubeLinks.length, 1, 'Show exactly one YouTube menu entry')
    assert.equal(youtubeLinks[0][1], language === 'es' ? '/youtube-spanish' : '/youtube-english')
    const links = [...navigation.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
      .map(match => {
        // Read the layout's plain-text label span; this is not HTML sanitization.
        const label = match[2].match(/<span>([^<]*)<\/span>$/)
        assert.ok(label, 'Navigation links must end with a plain-text label span')
        return { href: match[1], label: label[1] }
      })
    assert.deepEqual(links, [
      { href: '/', label: nav.home },
      { href: '/gospel', label: nav.gospel },
      { href: '/blog', label: nav.blog },
      { href: '/prophecy-archive', label: language === 'es' ? 'Archivo de Profecías' : 'Prophecy Archive' },
      { href: '/music', label: nav.music },
      { href: language === 'es' ? '/youtube-spanish' : '/youtube-english', label: 'YouTube' },
      { href: '/store', label: nav.store },
      { href: '/contact', label: nav.contact },
    ], 'Menu destinations, order and translated labels must match')
    assert.equal((navigation.match(/class="site-navigation-icon"/g) || []).length, links.length, 'Each menu entry has an icon')
    if (route === '/contact') {
      assert.ok(html.includes(translations[language].pages.contact.title), 'Wrong welcome heading')
      assert.ok(html.includes(translations[language].contact.formTitle), 'Wrong form language')
      for (const url of Object.values(SOCIAL_LINKS)) assert.ok(html.includes(`href="${url}"`), 'Wrong social destination')
      assert.ok(html.includes(`href="mailto:${MINISTRY_EMAIL}"`), 'Missing ministry email')
      assert.ok(html.indexOf('social-card-instagram') < html.indexOf('social-card-x'), 'Instagram precedes X')
      assert.ok(html.includes('action="/api/contact"'), 'Form must use the server endpoint')
    } else if (route === '/') {
      const shortcuts = html.match(/<nav [^>]*aria-label="(?:Explore the ministry|Explora el ministerio)"[^>]*>[\s\S]*?<\/nav>/)?.[0]
      assert.ok(shortcuts?.includes('href="/gospel"') && shortcuts.includes(`<span>${nav.gospel}</span>`), 'Missing localized Gospel shortcut')
      const daily = html.match(/<section [^>]*aria-labelledby="hub-daily"[^>]*>[\s\S]*?<\/section>/)?.[0]
      assert.ok(daily, 'Missing daily verse section')
      const verse = getDailyPassage()[language]
      const href = passageHref(verse.book, verse.chapter, verse.verse, language).replaceAll('&', '&amp;')
      assert.equal((daily.match(/<blockquote>/g) || []).length, 1, 'Show one daily verse')
      assert.ok(daily.includes(`href="${href}"`) && daily.includes(verse.reference), 'Wrong daily passage or language')
      assert.ok(daily.includes(`data-language="${language}" lang="${language}" aria-pressed="true"`), 'Wrong home language toggle')
    } else if (route === '/prophecy-archive') {
      assert.ok(html.includes(archiveText[language].intro), 'Wrong archive introduction')
      assert.ok(html.includes(archiveText[language].search), 'Wrong archive search label')
    } else if (route.startsWith('/youtube-')) {
      assert.ok(html.includes(translations[language].youtube.videos), 'Wrong gallery labels')
      assert.ok(html.includes(translations[language].youtube.subtitle), 'Wrong gallery description')
      const channel = route.endsWith('spanish') ? 'es' : 'en'
      assert.ok(html.includes(`list=${youtubeChannels[channel].videos}`), 'Direct gallery routes must retain their own playlists')
      const channelActions = html.match(/<nav class="youtube-channel-actions"[\s\S]*?<\/nav>/)?.[0]
      assert.ok(channelActions, 'Missing channel buttons')
      assert.equal((channelActions.match(/<a /g) || []).length, 3, 'Expected two playlist tabs and Subscribe')
      assert.ok(!html.includes(`>youtube.com/${youtubeChannels[channel].handle}`), 'Duplicate channel URL in the gallery')
      for (const tab of ['videos', 'shorts']) {
        assert.ok(channelActions.includes(`href="${route}?playlist=${tab}#youtube-watch"`), 'Wrong playlist tab destination')
        assert.ok(channelActions.includes(`<span>${translations[language].youtube[tab]}</span>`), 'Wrong translated playlist label')
      }
      assert.ok(channelActions.includes(`href="https://www.youtube.com/channel/${youtubeChannels[channel].channelId}?sub_confirmation=1"`), 'Wrong subscription destination')
      assert.ok(channelActions.includes(`<span>${translations[language].youtube.subscribe}</span>`), 'Wrong translated subscription label')
      assert.ok(html.includes(`href="https://www.youtube.com/${youtubeChannels[channel].handle}"`), 'Wrong external channel destination')
    } else if (route === '/gospel') {
      assert.ok(html.includes(gospelText[language].intro), 'Wrong Gospel introduction')
      assert.ok(html.includes(gospelText[language].version), 'Wrong Bible edition')
    } else if (route === '/blog') {
      assert.ok(html.includes(blogText[language].title), 'Wrong blog heading')
      assert.ok(html.includes(blogText[language].search), 'Wrong blog search label')
    } else if (route === '/music') {
      assert.ok(html.includes(language === 'es' ? 'Un momento de adoración' : 'A moment of worship'), 'Wrong music heading')
    } else {
      assert.ok(html.includes(translations[language].pages[route.slice(1)].title), 'Wrong page content')
    }
  }
}
for (const cookie of [undefined, 'fr', 'invalid']) {
  assert.ok((await page('/', cookie)).html.includes('<html lang="en"'), 'Default and invalid preferences must use English')
}
console.log(`Passed: ${checkedPages} localized pages, language-aware navigation, playlist tabs and subscription links, defaults, private caching, playlist identity, and localized daily verses.`)
