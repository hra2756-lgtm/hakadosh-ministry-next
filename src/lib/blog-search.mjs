export const normalizeSearch = text => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function blogFilters(params = {}) {
 const scalar = (value, max) => typeof value === 'string' ? value.trim().slice(0,max) : ''
 const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : ''
 const month = scalar(params.month,7)
 return {q:scalar(params.q,160),month:/^\d{4}-(0[1-9]|1[0-2])$/.test(month)?month:'',from:date(scalar(params.from,10)),to:date(scalar(params.to,10))}
}
export function filterBlogPosts(posts, filters) {
 const words=normalizeSearch(filters.q).split(/\s+/).filter(Boolean)
 return posts.filter(post=>{
  const day=post.publishedAt?.slice(0,10)||''
  if(filters.month&&!day.startsWith(filters.month)||filters.from&&day<filters.from||filters.to&&day>filters.to)return false
  if(!words.length)return true
  const text=normalizeSearch([post.title?.en,post.title?.es,post.excerpt?.en,post.excerpt?.es,day,...['en','es'].flatMap(lang=>(post.body?.[lang]||[]).flatMap(b=>(b.children||[]).map(c=>c.text||'')))].join(' '))
  return words.every(word=>text.includes(word))
 })
}

// Keep the other search criteria when counting and switching archive months.
export function blogArchive(posts, filters) {
  const matches = filterBlogPosts(posts, { ...filters, month: '' })
  const counts = new Map()
  for (const post of matches) {
    const month = post.publishedAt.slice(0, 7)
    counts.set(month, (counts.get(month) || 0) + 1)
  }
  const years = new Map()
  for (const month of [...counts.keys()].sort().reverse()) {
    const year = month.slice(0, 4)
    if (!years.has(year)) years.set(year, [])
    years.get(year).push({ month, count: counts.get(month) })
  }
  return {
    years, total: matches.length,
    posts: filters.month ? matches.filter(p => p.publishedAt.startsWith(filters.month)) : matches,
  }
}

export function blogHref(filters, page = 1) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  if (page > 1) params.set('page', String(page))
  return params.size ? '/blog?' + params : '/blog'
}
