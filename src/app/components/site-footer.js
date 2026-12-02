import Link from 'next/link'
import {legalContent,LEGAL_EMAIL} from '../../lib/legal-content.mjs'

export function SiteFooter({language}){
 const text=legalContent[language]
 return <footer className="site-footer">
  <div className="footer-inner">
   <div className="footer-top"><Link href="/" className="footer-brand">Hakadosh Ministry<span>LLC</span></Link><nav aria-label={text.label}>{Object.entries(text.pages).map(([slug,page])=><Link key={slug} href={`/legal/${slug}`}>{page.title}</Link>)}<Link href="/contact">{language==='es'?'Contacto':'Contact'}</Link></nav></div>
   <p className="footer-notice">{text.summary}</p>
   <div className="footer-bottom"><div><p>{text.entity}</p><p>© {new Date().getFullYear()} Hakadosh Ministry LLC. {text.rights}</p></div><a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a></div>
  </div>
 </footer>
}
