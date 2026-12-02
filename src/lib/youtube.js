import 'server-only'
import { unstable_cache } from 'next/cache'
import { fetchPlaylistVideos, fetchChannelStatistics, fetchChannelVideos } from './youtube-data.mjs'

const cachedMusic = unstable_cache(async () => ({
  videos: await fetchPlaylistVideos({playlistId:'PLWgcmr3svIpo',curatedMusic:true,apiKey:process.env.YOUTUBE_API_KEY}),
  fetchedAt:Date.now(),
}), ['hakadosh-music-playlist-v1'], {revalidate:3600})
export async function getMusicPlaylist(){
  try{const result=await cachedMusic();if(Date.now()-result.fetchedAt>86400000)throw Error('expired');return {...result,unavailable:false}}
  catch{return {videos:[],unavailable:true}}
}

// Only sanitized public results are cached. Neither the secret nor request
// headers are cache arguments or stored fetch responses.
const cachedPlaylist = unstable_cache(async (playlistId, channelId) => ({
  videos: await fetchPlaylistVideos({ playlistId, channelId, apiKey: process.env.YOUTUBE_API_KEY }),
  fetchedAt: Date.now(),
}), ['hakadosh-youtube-v2'], { revalidate: 3600 })

const cachedChannel = unstable_cache(async channelId => ({
  statistics: await fetchChannelStatistics({ channelId, apiKey: process.env.YOUTUBE_API_KEY }),
  fetchedAt: Date.now(),
}), ['hakadosh-youtube-channel-v1'], { revalidate: 3600 })

const cachedUploads = unstable_cache(async channelId => ({
  videos: await fetchChannelVideos({channelId, apiKey: process.env.YOUTUBE_API_KEY}),
  fetchedAt: Date.now(),
}), ['hakadosh-assistant-uploads-v1'], { revalidate: 3600 })

export async function getChannelVideos(channelId) {
  try {
    const result = await cachedUploads(channelId)
    if (Date.now() - result.fetchedAt > 86400000) throw Error('expired')
    return { videos: result.videos, unavailable: false }
  } catch { return { videos: [], unavailable: true } }
}

export async function getChannelStatistics(channelId) {
  try {
    const result = await cachedChannel(channelId)
    if (Date.now() - result.fetchedAt > 86400000) return null
    return result.statistics
  } catch { return null }
}

export async function getPlaylist(playlistId, channelId) {
  if (!process.env.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY === 'PASTE_YOUR_KEY_HERE') {
    return { videos: [], unavailable: true }
  }
  try {
    const result = await cachedPlaylist(playlistId, channelId)
    // Do not continue showing stale/deleted metadata indefinitely on outages.
    if (Date.now() - result.fetchedAt > 86400000) throw new Error('YOUTUBE_CACHE_EXPIRED')
    return { videos: result.videos, unavailable: false }
  } catch {
    return { videos: [], unavailable: true }
  }
}
