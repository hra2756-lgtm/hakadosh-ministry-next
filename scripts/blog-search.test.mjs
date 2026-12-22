import test from 'node:test'
import assert from 'node:assert/strict'
import {blogFilters,filterBlogPosts,blogArchive,blogHref} from '../src/lib/blog-search.mjs'

test('search handles both languages, accents, body text and inclusive month/date ranges',()=>{
 const posts=[{title:{en:'Faith',es:'Fe'},body:{es:[{children:[{text:'Oración y esperanza'}]}]},publishedAt:'2026-12-02T12:00:00Z'},{title:{en:'Hope'},publishedAt:'2026-11-01T12:00:00Z'}]
 assert.equal(filterBlogPosts(posts,blogFilters({q:'oracion',month:'2026-12',from:'2026-12-02',to:'2026-12-02'})).length,1)
 assert.equal(filterBlogPosts(posts,blogFilters({q:'Faith',month:'2026-11'})).length,0)
 assert.equal(blogFilters({month:'2026-13',q:['invalid']}).month,'')
})

test('archive separates years, keeps the newest matching post first and counts other eligible months', () => {
  const posts = [
    ['2027-01-11', 'Hope'], ['2027-01-04', 'Hope'], ['2026-12-17', 'Faith'],
    ['2026-12-01', 'Hope'], ['2026-01-01', 'Hope'],
  ].map(([publishedAt, en]) => ({ publishedAt, title: { en } }))
  const filters = blogFilters({ q: 'hope', month: '2026-01' })
  const archive = blogArchive(posts, filters)
  assert.deepEqual([...archive.years], [
    ['2027', [{ month: '2027-01', count: 2 }]],
    ['2026', [{ month: '2026-12', count: 1 }, { month: '2026-01', count: 1 }]],
  ])
  assert.equal(archive.total, 4)
  assert.deepEqual(archive.posts, [posts[4]])
  assert.deepEqual(blogArchive(posts, { ...filters, month: '2027-01' }).posts, posts.slice(0, 2))
  assert.deepEqual(blogArchive(posts, { ...filters, from: '2026-02-01' }).posts, [])
  assert.equal(blogArchive([], filters).total, 0)
})

test('archive and pagination links preserve the search without carrying an old page forward', () => {
  const filters = blogFilters({ q: 'fe & amor', from: '2025-01-01', month: '2026-12', page: '3' })
  assert.equal(blogHref(filters, 2), '/blog?q=fe+%26+amor&month=2026-12&from=2025-01-01&page=2')
  assert.equal(blogHref({ ...filters, month: '' }), '/blog?q=fe+%26+amor&from=2025-01-01')
  assert.equal(blogHref(blogFilters()), '/blog')
})
