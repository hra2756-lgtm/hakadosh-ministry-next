/* eslint-disable @next/next/no-img-element -- Sanity CDN URLs are validated; images need no browser JavaScript. */
export function BlogImage({ post, priority = false, thumbnail = false }) {
  if (!post.image) return null
  const src = new URL(post.image)
  if (thumbnail) src.searchParams.set('w', '320')
  return <img className="blog-image" src={src.href} alt={thumbnail ? '' : post.alt} loading={priority ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />
}

export function BlogDate({ post, language }) {
  return <time dateTime={post.publishedAt}>{new Intl.DateTimeFormat(language === 'es' ? 'es-MX' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(post.publishedAt))}</time>
}
