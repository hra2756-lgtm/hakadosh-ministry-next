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
  const text=normalizeSearch([post.title?.en,post.title?.es,post.excerpt?.en,post.excerpt?.es,day,...['en','es'].flatMap(lang=>(post.body?.[lang]||[]).flatMap(b=>(b.children||[]).map(c=>c.text||'')))].join(' '))
  return words.every(word=>text.includes(word))
 })
}
