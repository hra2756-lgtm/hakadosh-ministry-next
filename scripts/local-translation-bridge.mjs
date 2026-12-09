import {createTranslationBridge} from '../studio/lib/translation-bridge.mjs'
const server=createTranslationBridge()
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Translation helper is already running on port 3334.':`Cannot start translation helper: ${error.code}`);process.exitCode=1})
server.listen(3334,'127.0.0.1',()=>console.log('Local translation helper ready. Open http://127.0.0.1:3334 to obtain your private pairing key. Keep LM Studio running on port 1234.'))
