import Image from 'next/image'

export function MinistryChat({ language }) {
  const es = language === 'es'
  return (
    <div className="ministry-chat" data-ministry-chat data-language={language}>
      <button type="button" className="chat-launch" aria-haspopup="dialog" aria-controls="ministry-chat-dialog"
        aria-label={es ? 'Hablemos — asistente IA de Hakadosh Ministry' : 'Let’s talk — Hakadosh Ministry AI assistant'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-3 2v-10a9 9 0 0 1 18 0Z" /><path d="M7 10h8M7 14h5" /></svg>
        <Image className="chat-fish" src="/favicon.png" alt="" width={42} height={42} />
      </button>
      <dialog id="ministry-chat-dialog" className="chat-dialog" aria-labelledby="chat-title">
        <header className="chat-heading">
          <Image src="/favicon.png" alt="" width={44} height={44} />
          <div><h2 id="chat-title">Hakadosh Ministry</h2><p>{es ? 'Tu asistente de estudio bíblico · IA' : 'Your Bible study assistant · AI'}</p></div>
          <button type="button" className="chat-close" aria-label={es ? 'Cerrar conversación' : 'Close conversation'}>×</button>
        </header>
        <div className="chat-scroll">
          <p className="chat-intro">{es ? 'Un espacio para preguntar, aprender y acercarte a la Palabra.' : 'A place to ask, learn, and draw closer to the Word.'}</p>
          <details className="chat-privacy"><summary>{es ? 'Tu privacidad y este asistente' : 'Your privacy and this assistant'}</summary>
            <p>{es ? 'La IA puede equivocarse. Verifica las respuestas en la Biblia. Esta pestaña guarda hasta 50 mensajes al recargar o cambiar de página. El historial vence tras 30 minutos de inactividad en el chat. En un dispositivo compartido, usa «Borrar conversación» al terminar. Al enviar, aceptas que nuestro servidor y Cloudflare Workers AI procesen tu pregunta y hasta tres intercambios previos para responder. No archivamos el chat ni lo reenviamos al ministerio. Conservamos contadores técnicos. Evita compartir datos sensibles.' : 'AI can make mistakes. Check answers against Scripture. This tab keeps up to 50 messages across pages and reloads. History expires after 30 minutes of chat inactivity. On a shared device, use Clear conversation when finished. By sending, you agree that our server and Cloudflare Workers AI process your question and up to three previous exchanges to reply. We keep technical usage counters but do not archive chats or forward them to the ministry. Avoid sharing sensitive information.'}</p>
          </details>
          <div className="chat-starters">
            <button type="button">{es ? 'Explícame Hebreos 11:1' : 'Explain Hebrews 11:1'}</button>
            <button type="button">{es ? '¿Cómo puedo contactar al ministerio?' : 'How can I contact the ministry?'}</button>
          </div>
          <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions" aria-label={es ? 'Conversación' : 'Conversation'} />
          <p className="chat-status" role="status" />
        </div>
        <form className="chat-form">
          <label htmlFor="chat-message">{es ? 'Tu pregunta' : 'Your question'}</label>
          <textarea id="chat-message" name="message" rows={2} maxLength={2000} required placeholder={es ? 'Pregunta sobre la Biblia o el ministerio…' : 'Ask about Scripture or the ministry…'} />
          <div className="chat-actions"><button type="button" className="chat-clear">{es ? 'Borrar conversación' : 'Clear conversation'}</button><button type="submit" className="chat-send">{es ? 'Enviar' : 'Send'}</button></div>
        </form>
        <footer className="chat-footer">
          <div className="chat-guidance">
            <span className="chat-prayer">{es ? 'Ora a Dios primero' : 'Pray to God first'}</span>
            <a href="/gospel">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 6c-3-2-6-2.5-10-1v14c4-1.5 7-1 10 1 3-2 6-2.5 10-1V5c-4-1.5-7-1-10 1v14M7 8v6m-2-4h4" />
              </svg>
              {es ? 'Lee la Biblia' : 'Read the Bible'}
            </a>
            <a href="mailto:hriver2756@hakadoshministry.com">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="4.5" width="20" height="15" rx="3" />
                <path d="m3 6 8 6.2a1.6 1.6 0 0 0 2 0L21 6" />
              </svg>
              {es ? 'Escríbenos' : 'Email us'}
            </a>
          </div>
          <span>{es ? 'No es un servicio de emergencia.' : 'Not an emergency service.'}</span>
        </footer>
      </dialog>
      <script src="/ministry-chat.js" defer />
    </div>
  )
}
