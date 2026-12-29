'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const QUICK_PROMPTS = [
  'Wat kost een website?',
  'Hoe werkt de gratis preview?',
  'Wat is de doorlooptijd?',
  'Ik wil een bericht sturen',
];

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'Hoi! Ik ben de studio-assistent van Studio Maaijen. Waar kan ik je mee helpen?',
  actions: [
    { label: 'Gratis website-preview →', href: '/start?bron=chat' },
    { label: 'Bekijk pakketten →', href: '/pakketten' },
  ],
};

export default function StudioChatWidget() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showHandoff, setShowHandoff] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadMsg, setLeadMsg] = useState('');
  const [leadSending, setLeadSending] = useState(false);
  const [leadStatus, setLeadStatus] = useState(null);

  const threadRef = useRef(null);
  const inputRef = useRef(null);

  const hidden =
    pathname.startsWith('/start') ||
    pathname.startsWith('/preview') ||
    pathname.startsWith('/susan') ||
    pathname.startsWith('/leads-dashboard');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = e => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, open, showHandoff, leadStatus]);

  useEffect(() => {
    if (open && !showHandoff) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
  }, [open, showHandoff]);

  if (hidden) return null;

  async function sendQuestion(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setShowHandoff(false);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Laat gerust je bericht achter voor Eugène.',
          actions: Array.isArray(data.actions) ? data.actions : [],
        },
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'Er ging even iets mis. Laat hieronder je bericht achter, dan reageert Eugène persoonlijk.',
          actions: [{ label: 'Bericht achterlaten', type: 'handoff' }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleHandoffSubmit(e) {
    e.preventDefault();
    if (!leadName.trim() || !leadEmail.trim()) {
      setLeadStatus({ type: 'error', text: 'Vul je naam en e-mailadres in.' });
      return;
    }
    setLeadSending(true);
    setLeadStatus(null);

    const transcript = messages
      .filter(m => m.role === 'user')
      .map(m => `- ${m.content}`)
      .join('\n');

    const combinedMessage = [
      leadMsg.trim() || 'Vraag via Studio Maaijen chatwidget.',
      transcript ? `\nEerdere vragen in chat:\n${transcript}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: leadName.trim(),
          email: leadEmail.trim(),
          interests: ['Chat-assistent'],
          message: combinedMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLeadStatus({ type: 'error', text: data?.error || 'Versturen mislukt.' });
      } else {
        setLeadStatus({
          type: 'ok',
          text: 'Verstuurd! Eugène reageert binnen één werkdag op je e-mail.',
        });
        setLeadName('');
        setLeadEmail('');
        setLeadMsg('');
      }
    } catch {
      setLeadStatus({
        type: 'error',
        text: 'Versturen mislukt. Mail gerust naar info@studio-maaijen.nl.',
      });
    } finally {
      setLeadSending(false);
    }
  }

  return (
    <div className="sm-chat-root no-print">
      {open && (
        <section
          id="sm-chat-panel"
          className="sm-chat-panel"
          role="dialog"
          aria-label="Studio Maaijen assistent"
        >
          <header className="sm-chat-head">
            <div className="sm-chat-head-info">
              <span className="sm-chat-dot" aria-hidden="true" />
              <div>
                <strong className="sm-chat-title">Studio Maaijen</strong>
                <span className="sm-chat-sub">Direct antwoord · Of stuur Eugène een bericht</span>
              </div>
            </div>
            <button
              type="button"
              className="sm-chat-close"
              onClick={() => setOpen(false)}
              aria-label="Sluit chat"
            >
              ×
            </button>
          </header>

          <div className="sm-chat-thread" ref={threadRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`sm-chat-msg is-${m.role}`}>
                <p>{m.content}</p>
                {Array.isArray(m.actions) && m.actions.length > 0 && (
                  <div className="sm-chat-actions">
                    {m.actions.map((act, aIdx) =>
                      act.type === 'handoff' ? (
                        <button
                          key={aIdx}
                          type="button"
                          className="sm-chat-action-btn"
                          onClick={() => {
                            setShowHandoff(true);
                            setLeadStatus(null);
                          }}
                        >
                          {act.label}
                        </button>
                      ) : (
                        <Link
                          key={aIdx}
                          href={act.href}
                          className="sm-chat-action-link"
                          onClick={() => setOpen(false)}
                        >
                          {act.label}
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="sm-chat-msg is-assistant is-typing">
                <p>Even kijken…</p>
              </div>
            )}

            {showHandoff && (
              <form className="sm-chat-handoff" onSubmit={handleHandoffSubmit}>
                <p className="sm-chat-handoff-title">Stuur direct een bericht naar Eugène</p>
                <input
                  type="text"
                  placeholder="Jouw naam *"
                  value={leadName}
                  onChange={e => setLeadName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  placeholder="jouw@email.nl *"
                  value={leadEmail}
                  onChange={e => setLeadEmail(e.target.value)}
                  required
                />
                <textarea
                  rows={2}
                  placeholder="Waar gaat je project of vraag over?"
                  value={leadMsg}
                  onChange={e => setLeadMsg(e.target.value)}
                />
                {leadStatus && (
                  <p className={`sm-chat-lead-status is-${leadStatus.type}`}>{leadStatus.text}</p>
                )}
                <div className="sm-chat-handoff-foot">
                  <button
                    type="button"
                    className="sm-chat-cancel"
                    onClick={() => setShowHandoff(false)}
                  >
                    Annuleren
                  </button>
                  <button type="submit" className="sm-chat-send-lead" disabled={leadSending}>
                    {leadSending ? 'Versturen…' : 'Verstuur →'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="sm-chat-chips" aria-label="Veelgestelde vragen">
            {QUICK_PROMPTS.map(q => (
              <button
                key={q}
                type="button"
                className="sm-chat-chip"
                onClick={() => sendQuestion(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="sm-chat-form"
            onSubmit={e => {
              e.preventDefault();
              sendQuestion(input);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              className="sm-chat-input"
              placeholder="Stel een vraag…"
              value={input}
              onChange={e => setInput(e.target.value)}
              aria-label="Stel een vraag aan Studio Maaijen"
            />
            <button type="submit" className="sm-chat-submit" disabled={loading || !input.trim()}>
              Stuur
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`sm-chat-launcher ${open ? 'is-open' : ''}`}
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-controls="sm-chat-panel"
      >
        <span className="sm-chat-dot" aria-hidden="true" />
        <span>{open ? 'Sluit chat' : 'Stel een vraag'}</span>
      </button>
    </div>
  );
}
