import test from 'node:test'
import assert from 'node:assert/strict'
import {blogFilters,filterBlogPosts} from '../src/lib/blog-search.mjs'

test('search handles both languages, accents, body text and inclusive month/date ranges',()=>{
 const posts=[{title:{en:'Faith',es:'Fe'},body:{es:[{children:[{text:'Oración y esperanza'}]}]},publishedAt:'2026-12-02T12:00:00Z'},{title:{en:'Hope'},publishedAt:'2026-11-01T12:00:00Z'}]
 assert.equal(filterBlogPosts(posts,blogFilters({q:'oracion',month:'2026-12',from:'2026-12-02',to:'2026-12-02'})).length,1)
 assert.equal(filterBlogPosts(posts,blogFilters({q:'Faith',month:'2026-11'})).length,0)
 assert.equal(blogFilters({month:'2026-13',q:['invalid']}).month,'')
})
