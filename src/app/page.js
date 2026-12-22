/* eslint-disable @next/next/no-img-element -- The existing feed adapters validate the CDN image URLs. */
import Image from 'next/image'
import Link from 'next/link'
import { getLanguage } from '../lib/language'
import { getDailyPassage, isNewTestament, passageHref } from '../lib/bible.mjs'
import { gospelText } from '../lib/gospel-translations.mjs'
import { scriptureShare } from '../lib/scripture-share.mjs'
import { ScriptureShare } from './components/scripture-share'
import { getBlogPage } from '../lib/blog'
import { localizePost } from '../lib/blog-data.mjs'
import { BlogDate } from './components/blog-content'
import { PanelArt } from './components/panel-art'
import glow from './components/panel-glow.module.css'
import { readArchive, workflowStatuses } from '../lib/prophecy-data.mjs'
import { label, prophecyTypes } from '../lib/prophecy-archive.mjs'
import { getChannelVideos, getPlaylist } from '../lib/youtube'
import { youtubeChannels } from '../lib/youtube-channels.mjs'
import { NavigationIcon } from './components/navigation-icon'
import styles from './hub.module.css'

const hubText = {
  en: {
    intro: 'A Place to reconcile your Path with Jesus Christ',
    daily: 'Verse of the Day',
    explore: 'Explore the ministry',
    latest: 'Latest from the ministry',
    video: 'Video',
    channel: 'Visit channel',
    blog: 'Words of Wisdom',
    archive: 'Prophecy Archive',
    emptyBlog: 'New posts will appear here as they’re published.',
    emptyArchive: 'Published entries and their follow-ups will appear here.',
    unavailable: 'This feed is temporarily unavailable.',
    previous: 'Previous card',
    next: 'Next card',
    play: 'Play ministry animation',
    pause: 'Pause ministry animation',
    replay: 'Replay ministry animation',
  },
  es: {
    intro: 'Un lugar para reconciliar tu camino con Jesucristo',
    daily: 'Verso del día',
    explore: 'Explora el ministerio',
    latest: 'Lo último del ministerio',
    video: 'Video',
    channel: 'Visita el canal',
    blog: 'Palabras de Sabiduría',
    archive: 'Archivo de Profecías',
    emptyBlog: 'Las nuevas publicaciones aparecerán aquí al publicarse.',
    emptyArchive: 'Las entradas publicadas y sus seguimientos aparecerán aquí.',
    unavailable: 'Este contenido no está disponible temporalmente.',
    previous: 'Tarjeta anterior',
    next: 'Siguiente tarjeta',
    play: 'Reproducir la animación del ministerio',
    pause: 'Pausar la animación del ministerio',
    replay: 'Volver a reproducir la animación del ministerio',
  },
}

const channelPaths = { en: 'youtube-english', es: 'youtube-spanish' }
const channelLabels = { en: 'English', es: 'Español' }

async function latestVideos(language) {
  const channel = youtubeChannels[language]
  const path = '/' + channelPaths[language]
  const playlist = await getPlaylist(channel.videos, channel.channelId)
  if (playlist.videos.length) {
    return playlist.videos.slice(0, 3).map(video => ({ video, href: path + '?' + new URLSearchParams({ v: video.id }) + '#youtube-watch' }))
  }

  const uploads = await getChannelVideos(channel.channelId)
  return uploads.videos.length
    ? uploads.videos.slice(0, 3).map(video => ({ video, href: 'https://www.youtube.com/watch?v=' + video.id }))
    : [{ href: path }]
}

export async function generateMetadata() {
  const { language } = await getLanguage()
  return {
    title: 'Hakadosh Ministry',
    description: hubText[language].intro,
  }
}

function Arrow() {
  return <span aria-hidden="true" className={styles.arrow}>↗</span>
}

function VerseCard({ verse, language }) {
  const [before, after] = hubText[language].daily.split('o')
  const share = scriptureShare(`${verse.book} ${verse.chapter}:${verse.verse}`, language)
  const text = gospelText[language]
  return <div
    className={styles.verseCard}
    data-frame="paper"
    data-gold-glow
    data-testament={isNewTestament(verse.book) ? 'new' : 'old'}
    data-daily-verse={verse.reference}
    data-version={text.version}
    lang={language}
  >
    <PanelArt />
    <Link className={styles.verseReading} href={passageHref(verse.book, verse.chapter, verse.verse, language)}>
      <h2 id="hub-daily" aria-label={hubText[language].daily}>
        {before}<span className={styles.verseStar}>o</span>{after}
      </h2>
      <span className={styles.verseLanguage}>{channelLabels[language]}</span>
      <blockquote data-photo-number={verse.verse}>{verse.text}</blockquote>
      <span className={styles.verseReference}>
        {verse.reference} <small>{language === 'es' ? 'BES' : 'BSB'}</small>
      </span>
      <Arrow />
    </Link>
    {share && <ScriptureShare share={share} text={text} />}
  </div>
}

function VideoCard({ video, href, language, copy }) {
  return <Link href={href} className={styles.featureCard} data-gold-glow>
    <div className={styles.cardArt} data-kind="video">
      {video?.thumbnail && <img src={video.thumbnail} alt="" width="640" height="360" loading="lazy" decoding="async" referrerPolicy="no-referrer" />}
      <span className={styles.playIcon} aria-hidden="true">▶</span>
      {video?.duration && <span className={styles.duration}>{video.duration}</span>}
    </div>
    <div className={styles.cardCaption}>
      <div>
        <span className={styles.itemLabel}>{copy.video} · {channelLabels[language]}</span>
        <h3 lang={video ? language : undefined}>{video?.title || copy.channel}</h3>
      </div>
      <Arrow />
    </div>
  </Link>
}

function BlogCard({ post, language, copy, available }) {
  return <Link href={post ? '/blog/' + post.slug : '/blog'} className={styles.featureCard} data-gold-glow>
    <div className={styles.cardArt} data-kind="blog">
      {post?.image
        ? <img src={post.image} alt="" width="480" height="270" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
        : <NavigationIcon path="blog" />}
    </div>
    <div className={styles.cardCaption}>
      <div>
        <span className={styles.itemLabel}>{copy.blog}</span>
        <h3 lang={post?.language}>{post?.title || (available ? copy.emptyBlog : copy.unavailable)}</h3>
        {post && <p><BlogDate post={post} language={language} /></p>}
      </div>
      <Arrow />
    </div>
  </Link>
}

function ArchiveCard({ record, language, dateFormat, copy, available }) {
  return <Link
    href={record ? '/prophecy-archive?' + new URLSearchParams({ entry: record.id }) + '#entry-' + record.id : '/prophecy-archive'}
    className={styles.featureCard}
    data-gold-glow
  >
    <div className={styles.cardArt} data-kind="archive">
      <NavigationIcon path="prophecy-archive" />
    </div>
    <div className={styles.cardCaption}>
      <div>
        <span className={styles.itemLabel}>{copy.archive}</span>
        <h3>{record ? label(record.title, language) : available ? copy.emptyArchive : copy.unavailable}</h3>
        {record && <p>{label(prophecyTypes[record.type], language)} · <time dateTime={record.sharedAt}>{dateFormat.format(new Date(record.sharedAt))}</time></p>}
        {record && <span className={styles.status} data-workflow={record.workflow}>{label(workflowStatuses[record.workflow], language)}</span>}
      </div>
      <Arrow />
    </div>
  </Link>
}

export default async function HomePage() {
  const { language, text } = await getLanguage()
  const copy = hubText[language]
  const verse = getDailyPassage()[language]
  const [blog, archive, videos] = await Promise.all([
    getBlogPage(1),
    readArchive(),
    latestVideos(language),
  ])
  const posts = blog.posts.map(post => localizePost(post, language)).filter(Boolean).slice(0, 3)
  const records = archive.records.slice(0, 3)
  const dateFormat = new Intl.DateTimeFormat(language === 'es' ? 'es-MX' : 'en-US', { dateStyle: 'medium', timeZone: 'UTC' })
  const links = [
    ['gospel', text.nav.gospel],
    ['blog', text.nav.blog],
    ['prophecy-archive', copy.archive],
    [channelPaths[language], 'YouTube'],
    ['music', text.nav.music],
    ['contact', text.nav.contact],
  ]

  return <div className={styles.hub} data-link-hub>
    <script src="/link-hub.js" defer />
    <script src="/gospel-share.js" defer />
    <header className={styles.hero} data-hub-hero>
      <div className={styles.heroMedia} aria-hidden="true">
        <video id="hub-intro" className={styles.heroVideo} muted playsInline preload="none" tabIndex={-1} data-hub-video>
          <source src="/media/ministry-still-waters-intro.mp4" type="video/mp4" />
        </video>
      </div>
      <div className={styles.identity}>
        <button type="button" className={styles.emblem} data-hub-video-control
          data-play={copy.play} data-pause={copy.pause} data-replay={copy.replay}
          aria-controls="hub-intro" aria-label={copy.play}>
          <Image src="/favicon.png" alt="" width={160} height={160} priority />
        </button>
        <h1>Hakadosh Ministry</h1>
        <p>{copy.intro}</p>
      </div>
      <nav className={styles.shortcuts} aria-label={copy.explore}>
        {links.map(([path, name]) => <Link className={styles.shortcut} href={'/' + path} key={path}>
          <NavigationIcon path={path} />
          <span>{name}</span>
        </Link>)}
      </nav>
    </header>

    <div className={styles.content}>
      <section className={styles.daily} aria-labelledby="hub-daily">
        <div className={styles.languageSwitch} role="group" aria-label={text.languageMenu} data-hub-language>
          {Object.entries(text.languageOptions).map(([code, label]) => (
            <button type="button" key={code} data-language={code} lang={code} aria-pressed={language === code}>
              {label}
            </button>
          ))}
        </div>
        <div className={styles.verseGlow}>
          <span className={glow.lights} aria-hidden="true" data-continuous />
          <VerseCard verse={verse} language={language} />
        </div>
      </section>
      <section className={styles.latest} aria-labelledby="hub-latest" data-hub-rail>
        <div className={styles.sectionHeading}>
          <h2 id="hub-latest">{copy.latest}</h2>
          <div className={styles.railButtons} hidden data-hub-rail-buttons>
            <button type="button" data-hub-previous aria-label={copy.previous} aria-controls="hub-latest-track">←</button>
            <button type="button" data-hub-next aria-label={copy.next} aria-controls="hub-latest-track">→</button>
          </div>
        </div>
        <div id="hub-latest-track" className={styles.track} data-hub-track>
          {[0, 1, 2].flatMap(index => [
            videos[index] && <VideoCard key={'video-' + index} {...videos[index]} language={language} copy={copy} />,
            (posts[index] || index === 0) && <BlogCard key={'blog-' + index} post={posts[index]} language={language} copy={copy} available={blog.ok} />,
            (records[index] || index === 0) && <ArchiveCard key={'archive-' + index} record={records[index]} language={language} dateFormat={dateFormat} copy={copy} available={archive.ok} />,
          ])}
        </div>
      </section>
    </div>
  </div>
}
