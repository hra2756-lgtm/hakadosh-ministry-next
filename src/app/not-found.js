import Link from 'next/link'
import { getLanguage } from '../lib/language'

export default async function NotFound() {
  const { text } = await getLanguage()
  return (
    <section className="content-shell">
      <p className="content-eyebrow">Hakadosh Ministry · 404</p>
      <div className="content-card">
        <h1 className="content-title">{text.notFound.title}</h1>
        <p className="content-copy">{text.notFound.body}</p>
        <Link href="/" className="hero-button hero-button-primary">{text.notFound.home}</Link>
      </div>
    </section>
  )
}
