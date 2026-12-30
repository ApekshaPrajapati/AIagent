import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Check, ChevronDown, CircleHelp, Command, MessageSquarePlus, MoreHorizontal, PanelLeftClose, Send, Sparkles, Trash2, X } from 'lucide-react';

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

const formatTime = (value) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));

function App() {
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try { setConversations(await api('/conversations')); }
    catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [active?.messages, busy]);

  async function newChat() {
    setError('');
    try {
      const conversation = await api('/conversations', { method: 'POST' });
      setActive(conversation);
      await loadConversations();
      inputRef.current?.focus();
    } catch (e) { setError(e.message); }
  }

  async function openChat(id) {
    setError('');
    try { setActive(await api(`/conversations/${id}`)); }
    catch (e) { setError(e.message); }
  }

  async function sendMessage(event) {
    event?.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setError('');
    let conversation = active;
    try {
      if (!conversation) {
        conversation = await api('/conversations', { method: 'POST' });
        setActive(conversation);
      }
      const optimistic = { ...conversation, messages: [...(conversation.messages || []), { id: `local-${Date.now()}`, role: 'user', content, createdAt: new Date().toISOString() }] };
      setActive(optimistic);
      setDraft('');
      setBusy(true);
      const result = await api(`/conversations/${conversation.id}/messages`, { method: 'POST', body: JSON.stringify({ content }) });
      setActive(result.conversation);
      await loadConversations();
    } catch (e) {
      setError(e.message);
      try { if (conversation) setActive(await api(`/conversations/${conversation.id}`)); } catch { /* keep current view */ }
    } finally { setBusy(false); }
  }

  async function deleteChat(id) {
    try {
      await api(`/conversations/${id}`, { method: 'DELETE' });
      if (active?.id === id) setActive(null);
      setMenuOpen(false);
      await loadConversations();
    } catch (e) { setError(e.message); }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? '' : 'sidebar-hidden'}`}>
      <div className="brand"><div className="brand-icon"><Sparkles size={17} /></div><span>muse<span className="brand-dot">.</span></span><button className="icon-button sidebar-collapse" title="Close sidebar" onClick={() => setSidebarOpen(false)}><PanelLeftClose size={17} /></button></div>
      <button className="new-chat" onClick={newChat}><MessageSquarePlus size={17} /><span>New conversation</span><kbd>⌘ K</kbd></button>
      <div className="section-label">YOUR CHATS <span>{conversations.length}</span></div>
      <div className="chat-list">
        {conversations.map((chat) => <div className={`chat-row ${active?.id === chat.id ? 'selected' : ''}`} key={chat.id}>
          <button className="chat-link" onClick={() => openChat(chat.id)}><span className="chat-bullet" /><span className="chat-title">{chat.title}</span></button>
          <button className="icon-button delete-chat" title="Delete conversation" onClick={() => deleteChat(chat.id)}><Trash2 size={14} /></button>
        </div>)}
        {!conversations.length && <div className="empty-list">Your conversations will<br />appear here.</div>}
      </div>
      <div className="sidebar-bottom"><div className="user-card"><div className="avatar">Y</div><div className="user-info"><strong>Your workspace</strong><span>Personal plan</span></div><MoreHorizontal size={18} className="muted" /></div></div>
    </aside>

    <main className="main-panel">
      <header className="topbar">
        <div className="top-left">{!sidebarOpen && <button className="icon-button open-sidebar" onClick={() => setSidebarOpen(true)}><PanelLeftClose size={17} /></button>}<div className="model-select"><span className="status-dot" />Groq Assistant<ChevronDown size={14} /></div><span className="model-caption">Llama 3.3 70B</span></div>
        <div className="top-right"><button className="icon-button help-button" title="About"><CircleHelp size={17} /></button><div className="top-avatar">Y</div></div>
      </header>

      {!active?.messages?.length ? <section className="welcome">
        <div className="welcome-mark"><Sparkles size={23} strokeWidth={1.7} /></div>
        <div className="eyebrow"><span /> A LITTLE CLARITY, ON DEMAND</div>
        <h1>Good ideas start<br />with <em>a question.</em></h1>
        <p className="welcome-copy">A calm space to think things through.<br />What’s on your mind today?</p>
        <div className="suggestions"><button onClick={() => setDraft('Help me break down a big project into clear, manageable steps.')}><span className="suggestion-icon peach">↗</span><span><strong>Make a plan</strong><small>Turn a big goal into small steps</small></span><span className="suggestion-arrow">→</span></button><button onClick={() => setDraft('Explain a complex topic to me in simple, clear language.')}><span className="suggestion-icon lavender">✳</span><span><strong>Learn something</strong><small>Make a tricky topic feel simple</small></span><span className="suggestion-arrow">→</span></button><button onClick={() => setDraft('Help me brainstorm some fresh ideas for a creative project.')}><span className="suggestion-icon mint">✎</span><span><strong>Find inspiration</strong><small>Explore a new idea together</small></span><span className="suggestion-arrow">→</span></button></div>
      </section> : <section className="conversation-view"><div className="messages">{active.messages.map((message) => <article className={`message ${message.role}`} key={message.id}><div className={`message-avatar ${message.role}`}>{message.role === 'assistant' ? <Sparkles size={14} /> : 'Y'}</div><div className="message-body"><div className="message-meta"><strong>{message.role === 'assistant' ? 'Muse' : 'You'}</strong><span>{formatTime(message.createdAt)}</span></div><div className="message-content">{message.content}</div></div></article>)}{busy && <article className="message assistant"><div className="message-avatar assistant"><Sparkles size={14} /></div><div className="message-body"><div className="message-meta"><strong>Muse</strong><span>thinking</span></div><div className="typing"><i /><i /><i /></div></div></article>}<div ref={bottomRef} /></div></section>}

      <div className={`composer-wrap ${active?.messages?.length ? 'has-messages' : ''}`}>
        {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss"><X size={15} /></button></div>}
        <form className="composer" onSubmit={sendMessage}><textarea ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Ask anything, or just start with what’s on your mind…" rows={1} aria-label="Message" /><div className="composer-footer"><span className="composer-hint"><Command size={12} /> Enter to send <span className="hint-separator">·</span> Shift + Enter for a new line</span><button className="send-button" disabled={!draft.trim() || busy} title="Send message"><Send size={16} /></button></div></form>
        <p className="disclaimer">Muse can make mistakes. Take a moment to check important details.</p>
      </div>
    </main>
  </div>;
}

export default App;
