export function PlatformIcon({ platform }) {
  if (platform === 'whatsapp') {
    return (
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="2.25" d="M5.3 22.2A12.6 12.6 0 1 1 10 27L3.4 28.8Z" />
        <path d="M11.3 9c.5 0 .8.1 1 .7l1.4 3.3c.2.4.1.7-.2 1.1l-1 1.2c-.2.3-.2.5 0 .8a10.5 10.5 0 0 0 5.2 4.4c.4.2.6.1.9-.2l1.5-1.9c.3-.4.6-.4 1-.2l3.1 1.5c.5.2.6.4.5.9-.1 2.4-2.3 3.6-4.4 3.3-5.4-.9-11-6.1-11.9-10.1-.5-2.1.9-4.8 2.3-4.8Z" />
      </svg>
    )
  }
  return platform === 'instagram' ? (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="5" y="5" width="38" height="38" rx="11" stroke="currentColor" strokeWidth="3" />
      <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="3" />
      <circle cx="35" cy="13" r="2.5" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.49h2.039L6.487 3.24H4.3l13.31 17.403Z" />
    </svg>
  )
}
