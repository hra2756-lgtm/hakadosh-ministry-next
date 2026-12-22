import Link from 'next/link'
import {notFound} from 'next/navigation'
import {getLanguage} from '../../../lib/language'
import {legalContent,LEGAL_EMAIL} from '../../../lib/legal-content.mjs'

export async function generateMetadata({params}){
 const {document}=await params,{language}=await getLanguage()
 const page=legalContent[language].pages[document]
 return {title:page?`${page.title} | Hakadosh Ministry`:'Hakadosh Ministry'}
}
export default async function LegalPage({params}){
 const {document}=await params,{language}=await getLanguage(),text=legalContent[language]
 if(!Object.hasOwn(text.pages,document))notFound()
 const page=text.pages[document]
 return <article className="legal-shell">
  <p className="content-eyebrow">Hakadosh Ministry · {text.label}</p>
  <header className="legal-heading"><h1>{page.title}</h1><p>{page.intro}</p><p className="legal-date">{page.updated || text.updated}</p></header>
  <div className="legal-layout">
   <nav className="legal-index" aria-label={language==='es'?'En esta página':'On this page'}><p>{language==='es'?'En esta página':'On this page'}</p>{page.sections.map(([heading],i)=><a href={`#section-${i+1}`} key={heading}>{String(i+1).padStart(2,'0')} · {heading}</a>)}</nav>
   <div className="legal-copy">{page.sections.map(([heading,body],i)=><section id={`section-${i+1}`} key={heading}><h2><span>{String(i+1).padStart(2,'0')}</span>{heading}</h2><p>{body}</p></section>)}
    <section className="legal-contact"><h2>{text.contact}</h2><a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><p><Link href="/contact">{language==='es'?'Conecta con nosotros':'Connect with us'} →</Link></p></section>
    {document==='privacy'&&<section><h2>{language==='es'?'Privacidad de los proveedores':'Provider privacy information'}</h2><ul className="legal-provider-links">{[['Vercel','https://vercel.com/legal/privacy-policy'],['Sanity','https://www.sanity.io/legal/privacy'],['Cloudflare','https://www.cloudflare.com/privacypolicy/'],['Resend','https://resend.com/legal/privacy-policy'],['Google / YouTube','https://policies.google.com/privacy'],['Upstash','https://upstash.com/trust/privacy.pdf']].map(([name,url])=><li key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a></li>)}</ul></section>}
    {document==='terms'&&<p><a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">{language==='es'?'Términos de Servicio de YouTube':'YouTube Terms of Service'} ↗</a></p>}
   </div>
  </div>
 </article>
}
