import './globals.css'
import './chat.css'
import './legal.css'
import './card-glow.css'
import './panel-art.css'
import { SiteFooter } from './components/site-footer'
import Link from 'next/link'
import Image from 'next/image'
import { getLanguage } from '../lib/language'
import { NavigationIcon } from './components/navigation-icon'
import { PanelArt } from './components/panel-art'
import { MinistryChat } from './components/ministry-chat'
import { assistantEnabled } from '../lib/assistant-enabled.mjs'

export async function generateMetadata() {
  const { text } = await getLanguage()
  return { title: 'Hakadosh Ministry', description: text.description }
}

export default async function RootLayout({ children }) {
  const { language, text } = await getLanguage()
  const navigation = [
    ['', text.nav.home],
    ['gospel', text.nav.gospel],
    ['blog', text.nav.blog],
    ['prophecy-archive', language === 'es' ? 'Archivo de Profecías' : 'Prophecy Archive'],
    ['music', text.nav.music],
    [language === 'es' ? 'youtube-spanish' : 'youtube-english', 'YouTube'],
    ['store', text.nav.store],
    ['contact', text.nav.contact],
  ]
  return (
    <html lang={language}>
      <body>
        <header className="header">
          <div className="header-top">
            <details className="site-menu" id="site-menu" name="header-menu" data-header-menu>
              <summary className="site-menu-toggle" aria-label={text.navigation} aria-controls="site-navigation">
                <span className="hamburger-lines" aria-hidden="true"><span /><span /><span /></span>
              </summary>
              <nav className="site-navigation" id="site-navigation" data-frame="menu" aria-label={text.mainNavigation}>
                <PanelArt />
                <div className="header-menu-items">
                  <p className="site-navigation-label">{text.explore}</p>
                  {navigation.map(([path, label]) => <Link href={`/${path}`} key={path}><NavigationIcon path={path} /><span>{label}</span></Link>)}
                </div>
              </nav>
            </details>
            <Link href="/" className="header-home" aria-label={text.nav.home}>
              <Image src="/favicon.png" alt="" width={44} height={44} priority />
            </Link>
            <details className="language-menu" id="language-menu" name="header-menu" data-header-menu>
              <summary className="language-toggle" aria-label={`${text.languageMenu}: ${text.selectedLanguage}`} aria-controls="language-options">
                <Image src="/globe.svg" alt="" width={19} height={19} />
              </summary>
              <div className="language-options" id="language-options" data-frame="menu" role="group" aria-label={text.languageMenu}>
                <PanelArt />
                <div className="header-menu-items">
                  {Object.entries(text.languageOptions).map(([code, label]) => (
                    <button type="button" key={code} data-language={code} lang={code} aria-pressed={language === code}>
                      <span>{label}</span><span aria-hidden="true">{language === code ? '✓' : ''}</span>
                    </button>
                  ))}
                  <noscript><p className="language-help">{text.languageHelp}</p></noscript>
                </div>
              </div>
            </details>
          </div>
        </header>

        <script src="/site-navigation.js" defer />
        <script src="/site-menu.js" defer />
        <div id="site-navigation-status" role="status" aria-live="polite" />

        <main className="page-content">
          {children}
        </main>
        <SiteFooter language={language} />
        {assistantEnabled() && <MinistryChat language={language} />}
      </body>
    </html>
  )
}
