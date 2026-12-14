import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react'
import { buildWhatsAppUrl, normalizeWhatsAppNumber } from '../utils/whatsapp'

export function WhatsAppTemplateModal({
  open,
  onClose,
  recipientName,
  recipientPhone,
  templates = [],
  defaultTemplateId,
}) {
  const initialTemplate =
    templates.find((item) => item.id === defaultTemplateId) || templates[0] || null
  const [selectedId, setSelectedId] = useState(initialTemplate?.id || '')
  const [draft, setDraft] = useState(initialTemplate?.message || '')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const normalizedPhone = normalizeWhatsAppNumber(recipientPhone)
  const waUrl = buildWhatsAppUrl(normalizedPhone, draft)

  const selectTemplate = (template) => {
    setSelectedId(template.id)
    setDraft(template.message)
    setCopied(false)
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(draft)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      className="wa-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="wa-modal-card">
        <div className="wa-modal-header">
          <div>
            <span className="wa-modal-kicker">
              <MessageCircle size={14} aria-hidden="true" /> Template Pesan WhatsApp
            </span>
            <h2 id="wa-modal-title">{recipientName}</h2>
            <small>
              Tujuan: {recipientPhone || '-'}
              {normalizedPhone ? ` (wa.me/${normalizedPhone})` : ''}
            </small>
          </div>
          <button
            type="button"
            className="wa-modal-close"
            onClick={onClose}
            aria-label="Tutup modal template WhatsApp"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="wa-template-tabs" role="tablist" aria-label="Pilih jenis template pesan">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              role="tab"
              aria-selected={selectedId === template.id}
              className={selectedId === template.id ? 'wa-template-tab active' : 'wa-template-tab'}
              onClick={() => selectTemplate(template)}
            >
              <strong>{template.label}</strong>
              <span>{template.description}</span>
            </button>
          ))}
        </div>

        <label className="wa-preview-field" htmlFor="wa-message-preview">
          Pratinjau &amp; edit pesan
          <textarea
            id="wa-message-preview"
            rows={7}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>

        <div className="wa-modal-actions">
          <button type="button" className="button secondary" onClick={copyMessage}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? 'Pesan tersalin' : 'Salin Pesan'}
          </button>
          {waUrl ? (
            <a
              className="button primary wa-send-btn"
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Kirim via WhatsApp <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : (
            <button type="button" className="button primary" disabled>
              Nomor WA tidak valid
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
