import { MapPin, MessageCircle, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useLocations } from '../hooks/useApiData'

interface Msg {
  role: 'user' | 'assistant'
  content: string
  mentions?: string[]
}

const SUGGESTIONS = [
  'Where is the library?',
  'Where can I eat on campus?',
  'Which shuttles are available?',
  'Is the EV charger free?',
]

const GREETING: Msg = {
  role: 'assistant',
  content: "Hi, I'm the Conflux assistant. Ask me about campus places, shuttles, bikes or EV charging.",
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([GREETING])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const { data: locations } = useLocations()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending, open])

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || sending) return

    const next: Msg[] = [...messages, { role: 'user', content }]
    setMessages(next)
    setInput('')
    setError('')
    setSending(true)

    try {
      // The greeting is UI-only, so skip it when sending history to the model.
      const history = next.slice(1).map(({ role, content }) => ({ role, content }))
      const res = await api.post('/chat', { messages: history })
      setMessages([...next, { role: 'assistant', content: res.data.reply, mentions: res.data.mentions }])
    } catch (e) {
      setError(errorMessage(e, 'The assistant is unavailable right now'))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="Open assistant">
          <MessageCircle size={22} />
          <span>Ask Conflux</span>
        </button>
      )}

      {open && (
        <section className="chat-panel" aria-label="Conflux assistant">
          <header>
            <div>
              <strong>Conflux assistant</strong>
              <small>Campus guide</small>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant">
              <X size={18} />
            </button>
          </header>

          <div className="chat-body">
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>
                <p>{m.content}</p>
                {m.mentions && m.mentions.length > 0 && (
                  <div className="chip-row">
                    {m.mentions.slice(0, 4).map((id) => {
                      const loc = locations.find((l) => l._id === id)
                      return loc ? (
                        <Link key={id} to={`/map?to=${id}`} className="chip" onClick={() => setOpen(false)}>
                          <MapPin size={12} /> {loc.name}
                        </Link>
                      ) : null
                    })}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 1 && (
              <div className="chip-row">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="chip" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {sending && <div className="bubble assistant typing">Thinking…</div>}
            {error && <div className="chat-error">{error}</div>}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about campus…"
              maxLength={500}
              aria-label="Message"
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send">
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  )
}
