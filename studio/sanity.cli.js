import { defineCliConfig } from 'sanity/cli'
import {localTranslationPlugin} from './lib/local-translation-server.mjs'

export default defineCliConfig({
  api: { projectId: '2a3jhsqe', dataset: 'development' },
  vite: config=>({...config,plugins:[...(config.plugins||[]),localTranslationPlugin()]}),
})
