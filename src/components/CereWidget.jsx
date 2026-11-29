import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { apiFetch } from '../lib/apiClient'

const STORAGE_KEY = 'cere-chat'
const RATE_LIMIT_TEXT = 'I need a short break — come back in a bit!'
const SUGGESTIONS = ['What should I study next?', 'Where are the COA Unit 3 practicals?', 'Explain my weakest topic simply']

function loadMessages() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || []
  } catch {
    return []
  }
}

function inline(line, onNavigate) {
  const parts = []
  const pattern = /\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let match
  while ((match = pattern.exec(line))) {
    if (match.index > last) parts.push(line.slice(last, match.index))
    parts.push(
      match[1] ? (
        <Link key={match.index} to={match[2]} onClick={onNavigate}>
          {match[1]}
        </Link>
      ) : (
        <strong key={match.index}>{match[3]}</strong>
      )
    )
    last = pattern.lastIndex
  }
  if (last < line.length) parts.push(line.slice(last))
  return parts
}

function RichText({ text, onNavigate }) {
  return text
    .split('\n')
    .filter((line) => line.trim())
    .map((line, i) => {
      const bullet = /^\s*[-*•]\s+/.test(line)
      const content = inline(line.replace(/^\s*[-*•]\s+/, ''), onNavigate)
      return bullet ? (
        <p key={i} className="cere-bullet">
          <span aria-hidden="true">•</span> <span>{content}</span>
        </p>
      ) : (
        <p key={i}>{content}</p>
      )
    })
}

export default function CereWidget() {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(loadMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)))
    } catch {
      // storage unavailable (private mode); the chat still works in memory
    }
  }, [messages])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, sending, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function send(text) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    const next = [...messages, { role: 'user', text: trimmed }]
    setMessages(next)
    setInput('')
    setSending(true)
    let reply
    try {
      const r = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: next.filter((m) => !m.local), page: location.pathname }),
      })
      if (r.error === 'rate_limited') reply = { role: 'assistant', text: RATE_LIMIT_TEXT, local: true }
      else if (r.error) reply = { role: 'assistant', text: "Hmm, my brain glitched for a second. Try asking again?", local: true }
      else reply = { role: 'assistant', text: r.data.reply }
    } catch {
      reply = { role: 'assistant', text: "I couldn't reach the server. Check your connection and try again.", local: true }
    }
    setMessages((m) => [...m, reply])
    setSending(false)
  }

  const closeOnSmallScreens = () => window.innerWidth < 720 && setOpen(false)
  const raised = location.pathname.startsWith('/quiz/')

  return (
    <div className={`cere ${raised ? 'cere-raised' : ''}`}>
      {open && (
        <section className="cere-panel" role="dialog" aria-label="Chat with Cere">
          <header className="cere-head">
            <span className="cere-avatar" aria-hidden="true">
              🧠
            </span>
            <div>
              <b>Cere</b>
              <small>Your study buddy</small>
            </div>
            {messages.length > 0 && (
              <button type="button" className="cere-icon-btn" onClick={() => setMessages([])} title="Clear chat">
                ↺
              </button>
            )}
            <button type="button" className="cere-icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">
              ✕
            </button>
          </header>

          <div className="cere-list" ref={listRef} aria-live="polite">
            <div className="cere-msg cere-bot">
              <p>Hey! I'm Cere 👋 I can find any topic for you or suggest what to study next based on your quizzes.</p>
            </div>
            {messages.length === 0 && (
              <div className="cere-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="cere-chip" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`cere-msg ${m.role === 'user' ? 'cere-user' : 'cere-bot'}`}>
                {m.role === 'user' ? <p>{m.text}</p> : <RichText text={m.text} onNavigate={closeOnSmallScreens} />}
              </div>
            ))}
            {sending && (
              <div className="cere-msg cere-bot cere-typing" aria-label="Cere is typing">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form
            className="cere-form"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Cere anything about your subjects…"
              maxLength={500}
              aria-label="Message Cere"
            />
            <button type="submit" className="cere-send" disabled={sending || !input.trim()} aria-label="Send">
              ↑
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="cere-launcher"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close Cere' : 'Chat with Cere'}
        aria-expanded={open}
      >
        <span aria-hidden="true">{open ? '✕' : '🧠'}</span>
        {!open && <b>Ask Cere</b>}
      </button>
    </div>
  )
}
