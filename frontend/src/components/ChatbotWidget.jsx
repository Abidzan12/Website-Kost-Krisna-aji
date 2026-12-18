import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, MessageSquare, X } from 'lucide-react'
import { api, apiMessage } from '../api'
import { getChatSessionId } from '../utils/format'

const QUICK_REPLIES = [
  'Berapa harga sewa kamar?',
  'Apa saja fasilitas kamar?',
  'Bagaimana cara booking?',
]

export function ChatbotWidget({ open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = useCallback(
    (next) => {
      if (onOpenChange) onOpenChange(next)
      else setInternalOpen(next)
    },
    [onOpenChange],
  )

  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Halo, saya asisten Kost Krisna Aji. Ada yang ingin ditanyakan tentang kamar, harga, fasilitas, atau lokasi?',
    },
  ])
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    inputRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, setOpen])

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages, loading])

  const send = async (preset) => {
    const text = (preset ?? message).trim()
    if (!text || loading) return
    setMessage('')
    setMessages((current) => [...current, { role: 'user', text }])
    setLoading(true)
    try {
      const response = await api.post('/chat', {
        session_id: getChatSessionId(),
        message: text,
      })
      setMessages((current) => [...current, { role: 'bot', text: response.data.data.reply }])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: 'bot',
          text: apiMessage(
            error,
            'Layanan asisten sedang tidak dapat dihubungi. Silakan coba lagi atau hubungi pengelola melalui WhatsApp.',
          ),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chatbot">
      <button
        type="button"
        className="chatbot-trigger"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Tutup asisten AI' : 'Buka asisten AI'}
        onClick={() => setOpen(!isOpen)}
      >
        {isOpen ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <MessageSquare size={20} aria-hidden="true" />
        )}
      </button>

      <section
        className={isOpen ? 'chatbot-panel open' : 'chatbot-panel'}
        aria-label="Asisten Kost Krisna Aji"
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <header>
          <div>
            <strong>Asisten Kost Krisna Aji</strong>
            <small>Siap membantu pertanyaan umum</small>
          </div>
          <button type="button" aria-label="Tutup asisten AI" onClick={() => setOpen(false)}>
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        <div className="chatbot-messages" aria-live="polite">
          {messages.map((item, index) => (
            <p className={item.role} key={`${item.role}-${index}`}>
              {item.text}
            </p>
          ))}
          {loading && <p className="bot typing">Mengirim pesan ke asisten AI...</p>}
          <div ref={messagesEndRef} />
        </div>

        <div className="quick-replies">
          {QUICK_REPLIES.map((reply) => (
            <button key={reply} type="button" disabled={loading} onClick={() => send(reply)}>
              {reply}
            </button>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            send()
          }}
        >
          <input
            ref={inputRef}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Tulis pertanyaan..."
            aria-label="Pesan untuk asisten"
          />
          <button type="submit" disabled={loading || !message.trim()} aria-label="Kirim pesan">
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  )
}
