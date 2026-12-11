import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { post } from './schema/post.js'
import { prophecy } from './schema/prophecy.js'
import { ProphecyBoard, archiveStructure } from './components/prophecy-board.js'
import {LocalTranslationInput} from './components/local-translation.jsx'

// Keep testing first; each workspace has its own dataset and clear destination.
const workspace = (dataset, title) => ({
  name: dataset,
  title,
  basePath: `/${dataset}`,
  projectId: '2a3jhsqe',
  dataset,
  plugins: [structureTool({structure:archiveStructure})],
  tools: prev => [...prev, {name:'prophecy-board',title:'Prophecy Board',component:ProphecyBoard}],
  schema: { types: [post, prophecy].map(type=>({...type,components:{...type.components,input:LocalTranslationInput}})) },
})

export default defineConfig([
  workspace('development', 'Hakadosh Ministry — Development (Testing)'),
  workspace('production', 'Hakadosh Ministry — Production (Live posts)'),
])
