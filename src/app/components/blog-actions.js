import { ShareLinks } from './share-links'

export function BlogActions({ post, text }) {
  const url = `https://www.hakadoshministry.com/blog/${post.slug}`
  return <footer className="blog-share">
    <h2>{text.share}</h2>
    <div className="blog-share-actions" role="group" aria-label={text.share}>
      <div className="blog-likes" hidden data-blog-likes data-endpoint={`/api/blog/${post.slug}/likes`}
        data-like={text.like} data-liked={text.liked} data-unlike={text.unlike} data-label={text.likePost}
        data-plural={text.likes} data-singular={text.oneLike} data-error={text.likesError}
        data-limited={text.likesLimited} data-retry={text.likesRetry} data-saved={text.likesSaved} data-removed={text.likesRemoved}>
        <button className="share-icon blog-like-button" type="button" disabled aria-pressed="false" aria-label={text.likePost} title={text.likePost}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M20 36C17 34 3 25 3 14.5C3 4.5 14 1.2 20 9C26 1.2 37 4.5 37 14.5C37 25 23 34 20 36Z" />
          </svg>
          <span data-like-label>{text.like}</span>
          <span className="blog-like-count" data-like-count>—</span>
        </button>
        <p className="blog-like-status blog-status-hidden" data-like-status role="status" aria-live="polite" />
      </div>
      <ShareLinks text={text}
        whatsapp={`https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`}
        x={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`} />
      <button className="share-icon share-blue" type="button" hidden data-copy-blog={url} data-copied={text.copied} data-failed={text.copyFailed} aria-label={text.copy} title={text.copy}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="m10 7 2.4-2.4a5 5 0 0 1 7 7L17 14M7 10l-2.4 2.4a5 5 0 0 0 7 7L14 17M8.5 15.5l7-7" />
        </svg>
      </button>
    </div>
    <p className="blog-copy-status" role="status" aria-live="polite" />
  </footer>
}
