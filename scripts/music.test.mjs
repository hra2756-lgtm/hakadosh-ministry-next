import test from 'node:test'
import assert from 'node:assert/strict'
import {fetchPlaylistVideos} from '../src/lib/youtube-data.mjs'

test('curated music keeps playlist order and publisher attribution without weakening channel galleries',async()=>{
 const ids=['aaaaaaaaaaa','bbbbbbbbbbb','ccccccccccc']
 const fetchImpl=async url=>Response.json(url.pathname.endsWith('/playlistItems')?{items:ids.map(videoId=>({contentDetails:{videoId}}))}:{items:[...ids].reverse().map((id,index)=>({id,snippet:{channelId:id===ids[0]?'ministry':'artist',channelTitle:'Artist channel',title:id,publishedAt:`2026-01-0${index+1}T00:00:00Z`,thumbnails:{}},status:{privacyStatus:id===ids[2]?'private':'public',embeddable:id===ids[0]},contentDetails:{duration:'PT3M'}}))})
 const options={playlistId:'test',channelId:'ministry',apiKey:'test',fetchImpl}
 const music=await fetchPlaylistVideos({...options,curatedMusic:true})
 assert.deepEqual(music.map(v=>v.id),ids.slice(0,2))
 assert.equal(music[1].embeddable,false)
 assert.equal(music[0].channelTitle,'Artist channel')
 const gallery=await fetchPlaylistVideos(options)
 assert.deepEqual(gallery.map(v=>v.id),[ids[0]])
})
