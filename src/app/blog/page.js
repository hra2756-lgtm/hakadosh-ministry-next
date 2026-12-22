// Blog navigation uses the site's progressively enhanced HTML links.
/* eslint-disable @next/next/no-html-link-for-pages */
import { getPageMetadata, getLanguage } from '../../lib/language'
import { getBlogCatalog } from '../../lib/blog'
import { localizePost, pageNumber, BLOG_PAGE_SIZE } from '../../lib/blog-data.mjs'
import { blogFilters, blogArchive, blogHref } from '../../lib/blog-search.mjs'
import { blogText } from '../../lib/blog-translations.mjs'
import { BlogDate, BlogImage } from '../components/blog-content'
import { BlogActions } from '../components/blog-actions'
import { PanelArt } from '../components/panel-art'

export async function generateMetadata() { return getPageMetadata('blog') }

function monthLabel(month, language, options = {}) {
  return new Intl.DateTimeFormat(language === 'es' ? 'es-MX' : 'en-US', {
    month: 'long', ...options, timeZone: 'UTC',
  }).format(new Date(month + '-01T12:00:00Z'))
}

function MonthArchive({ archive, filters, language, text }) {
  function option(value, count) {
    const label = value ? monthLabel(value, language) : text.allMonths
    const short = value ? monthLabel(value, language, { month: 'short' }) : text.all
    return <a key={value} id={'archive-' + (value || 'all')}
      href={blogHref({ ...filters, month: value })}
      aria-label={`${value ? monthLabel(value, language, { year: 'numeric' }) : label} (${count})`}
      aria-current={filters.month === value ? 'true' : undefined}>
      <span className="blog-month-name">{label}</span>
      <span className="blog-month-short">{short}</span>
      <span className="blog-count">{count}</span>
    </a>
  }
  return <nav className="blog-archive" aria-label={text.archive}>
    <h2 className="blog-section-title">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M7 3v4m10-4v4M3 10h18M7 14h1m3 0h1m3 0h1m-9 3h1m3 0h1" />
      </svg>
      {text.archive}
    </h2>
    <div className="blog-periods">
      {option('', archive.total)}
      {[...archive.years].map(([year, months]) =>
        <div className="blog-year" key={year} role="group" aria-label={year}>
          <h3>{year}</h3>
          {months.map(({ month, count }) => option(month, count))}
        </div>
      )}
    </div>
  </nav>
}

function Feature({ post, initial, latest, text, language }) {
  return <article className="blog-feature" hidden={!initial}>
    <p className="blog-kicker">{latest ? text.latest : text.categories[post.category]}</p>
    <div className="blog-card blog-card-content">
      <div className="blog-meta"><BlogDate post={post} language={language} /></div>
      <h2 lang={post.language}><a href={`/blog/${post.slug}`}>{post.title}</a></h2>
      {post.language !== language && <p className="blog-language-note">{text.fallback}</p>}
      <p className="blog-excerpt" lang={post.language}>{post.excerpt}</p>
      <a className="blog-read" href={`/blog/${post.slug}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14" />
        </svg>
        {text.read}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h16m-7-7 7 7-7 7" />
        </svg>
      </a>
    </div>
    <a className="blog-cover" href={`/blog/${post.slug}`} aria-label={post.title} lang={post.language}>
      <BlogImage post={post} priority={initial} />
    </a>
    <BlogActions post={post} text={text} />
  </article>
}

function MorePosts({ posts, language, text }) {
  return <aside className="blog-more" aria-labelledby="blog-more-title">
    <h2 className="blog-section-title" id="blog-more-title">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="3" width="15" height="15" rx="2" />
        <path d="M3 7v12a2 2 0 0 0 2 2h12M10 8h7m-7 3h7m-7 3h4" />
      </svg>
      {text.more}
    </h2>
    <div className="blog-stories" role="region" aria-labelledby="blog-more-title" tabIndex={0}>
      {posts.map((post, index) =>
        <a key={post.id} className="blog-card blog-story" href={`/blog/${post.slug}`} hidden={index === 0}>
          <span className="blog-thumb"><BlogImage post={post} thumbnail /></span>
          <span>
            <BlogDate post={post} language={language} />
            <strong lang={post.language}>{post.title}</strong>
          </span>
        </a>
      )}
    </div>
  </aside>
}

export default async function Page({ searchParams }) {
  const { language } = await getLanguage()
  const text = blogText[language]
  const params = await searchParams
  const filters = blogFilters(params)
  const response = await getBlogCatalog()
  const catalog = response.posts
    .map(post => ({ ...post, localized: localizePost(post, language) }))
    .filter(post => post.localized)
  const archive = blogArchive(catalog, filters)
  const pages = Math.max(1, Math.ceil(archive.posts.length / BLOG_PAGE_SIZE))
  const page = Math.min(pageNumber(params?.page), pages)
  const posts = archive.posts.slice((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE)
    .map(post => post.localized)
  const active = Object.values(filters).some(Boolean)
  const months = [...new Set(catalog.map(post => post.publishedAt.slice(0, 7)))].sort().reverse()

  return <section className="blog-shell">
    <p className="content-eyebrow">Hakadosh Ministry · Blog</p>
    <div className="blog-discovery" data-frame="purple">
      <PanelArt />
      <header className="blog-heading"><h1>{text.title}</h1><p>{text.intro}</p></header>
      <details className="blog-filters" open={Boolean(filters.q || filters.from || filters.to)}>
        <summary aria-label={text.search} title={text.search}><span aria-hidden="true">+</span></summary>
        <form className="blog-search" action="/blog" role="search">
          <div className="blog-search-query">
            <label htmlFor="blog-query">{text.search}</label>
            <input id="blog-query" type="search" name="q" maxLength={160} defaultValue={filters.q} placeholder={text.searchHint} />
          </div>
          <div>
            <label htmlFor="blog-month">{text.month}</label>
            <select id="blog-month" name="month" defaultValue={filters.month}>
              <option value="">{text.allMonths}</option>
              {months.map(m => <option key={m} value={m}>{monthLabel(m, language, { year: 'numeric' })}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="blog-from">{text.from}</label>
            <input id="blog-from" name="from" type="date" defaultValue={filters.from} />
          </div>
          <div>
            <label htmlFor="blog-to">{text.to}</label>
            <input id="blog-to" name="to" type="date" defaultValue={filters.to} />
          </div>
          <button className="hero-button hero-button-primary" type="submit">{text.apply}</button>
          {active && <a href="/blog">{text.clear}</a>}
        </form>
      </details>
    </div>
    <div data-blog-results id="blog-results">
      {!response.ok ? <p className="blog-empty" role="status">{text.unavailable}</p> :
        <div className="blog-edition" data-blog-carousel>
          {archive.total > 0 && <MonthArchive archive={archive} filters={filters} text={text} language={language} />}
          {!posts.length ? <div className="blog-empty" role="status">
            <p>{active ? text.noMatches : text.empty}</p>
            {active && <a href="/blog">{text.clear}</a>}
          </div> : <>
            <div className="blog-spotlight">
              <div id="blog-carousel-track" data-carousel-track>
                {posts.map((post, index) => <Feature key={post.id} post={post} initial={index === 0}
                  latest={post === catalog[0]?.localized} text={text} language={language} />)}
              </div>
              <div className="blog-carousel-controls" hidden data-carousel-controls>
                <button type="button" data-carousel-prev aria-label={text.previousPost} aria-controls="blog-carousel-track">‹</button>
                <span className="blog-status-hidden" data-carousel-status aria-live="polite" aria-atomic="true" />
                <button type="button" data-carousel-next aria-label={text.nextPost} aria-controls="blog-carousel-track">›</button>
              </div>
            </div>
            {posts.length > 1 && <MorePosts posts={posts} language={language} text={text} />}
          </>}
        </div>}
      {pages > 1 && <nav className="blog-pagination" aria-label={text.page}>
        {page > 1 && <a href={blogHref(filters, page - 1) + '#blog-results'}>← {text.previous}</a>}
        <span>{text.page} {page} / {pages}</span>
        {page < pages && <a href={blogHref(filters, page + 1) + '#blog-results'}>{text.next} →</a>}
      </nav>}
    </div>
  </section>
}
