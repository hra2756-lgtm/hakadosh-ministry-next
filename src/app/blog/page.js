import Link from 'next/link'
import { getPageMetadata, getLanguage } from '../../lib/language'
import { getBlogCatalog } from '../../lib/blog'
import { localizePost, pageNumber, BLOG_PAGE_SIZE } from '../../lib/blog-data.mjs'
import { blogFilters, filterBlogPosts } from '../../lib/blog-search.mjs'
import { blogText } from '../../lib/blog-translations.mjs'
import { BlogDate, BlogImage } from '../components/blog-content'
import { BlogActions } from '../components/blog-actions'
import { PanelArt } from '../components/panel-art'

export async function generateMetadata() { return getPageMetadata('blog') }
function Card({post,featured,text,language,tone}) {
 return <article data-tone={tone} className={`blog-card${featured?' blog-featured':' blog-compact'}`}>
  <BlogImage post={post} priority={featured}/><div className="blog-card-content">
  {featured&&<p className="content-eyebrow">{text.latest}</p>}
  <div className="blog-meta"><span>{text.categories[post.category]}</span><BlogDate post={post} language={language}/></div>
  <h2 lang={post.language}><a href={`/blog/${post.slug}`}>{post.title}</a></h2>
  {post.language!==language&&<p className="blog-language-note">{text.fallback}</p>}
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
  <BlogActions post={post} text={text}/>
 </div></article>
}
export default async function Page({searchParams}) {
 const {language}=await getLanguage(),text=blogText[language],params=await searchParams
 const filters=blogFilters(params),response=await getBlogCatalog()
 const palette=['red','orange','yellow','green','blue','violet']
 const tones=new Map(response.posts.map((post,index)=>[post._id,palette[index%palette.length]]))
 const filtered=filterBlogPosts(response.posts,filters)
 const pages=Math.max(1,Math.ceil(filtered.length/BLOG_PAGE_SIZE)),page=Math.min(pageNumber(params?.page),pages)
 const posts=filtered.slice((page-1)*BLOG_PAGE_SIZE,page*BLOG_PAGE_SIZE).map(p=>localizePost(p,language)).filter(Boolean)
 const active=Object.values(filters).some(Boolean),featured=!active&&page===1?posts[0]:null


 const months=[...new Set(response.posts.map(p=>p.publishedAt?.slice(0,7)).filter(Boolean))].sort().reverse()
 const monthLabel=month=>new Intl.DateTimeFormat(language==='es'?'es-MX':'en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'))
 const href=n=>'/blog?'+new URLSearchParams({...filters,page:String(n)})
 return <section className="blog-shell">
  <p className="content-eyebrow blog-page-label">Hakadosh Ministry · Blog</p>
  <div className="blog-discovery" data-frame="purple">
  <PanelArt />
  <header className="blog-heading"><h1>{text.title}</h1><p>{text.intro}</p></header>
  <details className="blog-filters" open={active}>
  <summary aria-label={text.search} title={text.search}><span aria-hidden="true">+</span></summary>
  <form className="blog-search" action="/blog" role="search">
   <div className="blog-search-query"><label htmlFor="blog-query">{text.search}</label><input id="blog-query" type="search" name="q" maxLength={160} defaultValue={filters.q} placeholder={text.searchHint}/></div>
   <div><label htmlFor="blog-month">{text.month}</label><select id="blog-month" name="month" defaultValue={filters.month}><option value="">{text.allMonths}</option>{months.map(m=><option key={m} value={m}>{monthLabel(m)}</option>)}</select></div>
   <div><label htmlFor="blog-from">{text.from}</label><input id="blog-from" name="from" type="date" defaultValue={filters.from}/></div>
   <div><label htmlFor="blog-to">{text.to}</label><input id="blog-to" name="to" type="date" defaultValue={filters.to}/></div>
   <button className="hero-button hero-button-primary" type="submit">{text.apply}</button>{active&&<Link href="/blog">{text.clear}</Link>}
  </form>
  </details>
  </div>
  <div data-blog-results>
  {!response.ok?<p className="blog-empty" role="status">{text.unavailable}</p>:!posts.length?<p className="blog-empty">{active?text.noMatches:text.empty}</p>:<>
   <div className="blog-carousel" data-blog-carousel>
    <div className="blog-carousel-controls" hidden data-carousel-controls>
     <button type="button" data-carousel-prev aria-label={text.previous} aria-controls="blog-carousel-track">←</button>
     <span data-carousel-status aria-live="polite" aria-atomic="true" />
     <button type="button" data-carousel-next aria-label={text.next} aria-controls="blog-carousel-track">→</button>
    </div>
    <div id="blog-carousel-track" className="blog-carousel-track" data-carousel-track>
     {posts.map(p=><Card key={p.id} post={p} featured={p===featured} text={text} language={language} tone={tones.get(p.id)}/>)}
    </div>
   </div>  </>}
  {pages>1&&<nav className="blog-pagination" aria-label={text.page}>{page>1&&<a href={href(page-1)}>{text.previous}</a>}<span>{text.page} {page} / {pages}</span>{page<pages&&<a href={href(page+1)}>{text.next}</a>}</nav>}
  </div>
 </section>
}
