'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../lib/api';

type Message = { role: 'user' | 'assistant'; message: string };
type CompanionResponse = {
  thread_id: string;
  reply: string;
  ai_status: 'success' | 'fallback';
  used_context?: string[];
  support_cta: boolean;
  disclaimer?: string;
};

export default function CompanionWorkspace({
  variant = 'page',
  previewOnly = false,
}: {
  variant?: 'page' | 'floating';
  previewOnly?: boolean;
}) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [aiConsent, setAiConsent] = useState(false);
  const [disclaimer, setDisclaimer] = useState('MinDive bukan alat diagnosis medis. Jawaban AI bersifat informatif dan tidak menggantikan tenaga profesional.');
  const [supportCta, setSupportCta] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (previewOnly) {
      setError('');
      return;
    }
    apiRequest<{ ai_data_consent: boolean }>('/me')
      .then((profile) => setAiConsent(profile.ai_data_consent))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Status persetujuan AI tidak dapat dimuat.'));
  }, [previewOnly]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    setMessages((current) => [...current, { role: 'user', message: text }]);
    try {
      const response = await apiRequest<CompanionResponse>('/ai/companion', {
        method: 'POST',
        body: JSON.stringify({ ...(threadId ? { thread_id: threadId } : {}), message: text }),
      });
      setThreadId(response.thread_id);
      setMessages((current) => [...current, { role: 'assistant', message: response.reply }]);
      setDisclaimer(response.disclaimer || disclaimer);
      setSupportCta(response.support_cta);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Pesan belum dapat dikirim.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteConversation() {
    if (!threadId) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest<void>(`/ai/conversations/${threadId}`, { method: 'DELETE' });
      setThreadId(null);
      setMessages([]);
      setSupportCta(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Percakapan belum dapat dihapus.');
    } finally {
      setBusy(false);
    }
  }

  const shellClass = variant === 'floating'
    ? 'flex h-[min(640px,calc(100dvh-9rem))] min-h-[360px] w-[min(390px,calc(100vw-2rem))] flex-col rounded-[26px] border border-[#DCE4EF] bg-white p-4 shadow-2xl sm:p-5'
    : 'flex h-[min(70vh,760px)] min-h-[460px] w-full flex-col rounded-[30px] border border-[#DCE4EF] bg-white p-5 shadow-[0_8px_20px_rgba(15,23,42,0.06)] sm:p-7';

  return (
    <section className={shellClass}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAF2] pb-4">
        <div>
          <h1 className={`font-display font-bold tracking-tight text-[#111827] ${variant === 'floating' ? 'text-lg' : 'text-2xl'}`}>AI Companion</h1>
          <p className={`mt-1 text-[#64748B] ${variant === 'floating' ? 'text-xs leading-5' : 'text-sm'}`}>{aiConsent ? 'Dapat menggunakan wawasan dan pengingat sesuai persetujuanmu.' : 'Mode umum: Companion tidak membaca data pribadimu.'}</p>
        </div>
        {threadId && <button type="button" onClick={() => void deleteConversation()} disabled={busy} className="rounded-full px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">Hapus percakapan</button>}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-5" aria-live="polite">
        {messages.length === 0 && <p className="my-auto rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-5 text-sm leading-6 text-[#52627A]">{previewOnly ? 'Mode pratinjau: masuk ke akun untuk memulai percakapan dengan AI Companion.' : 'Tanyakan tentang cara kerja MinDive atau insight yang tersedia bagimu.'}</p>}
        {messages.map((item, index) => (
          <article key={`${index}-${item.role}`} className={`max-w-[90%] rounded-2xl border p-4 text-sm leading-6 ${item.role === 'user' ? 'ml-auto border-[#4F319C] bg-[#4F319C] text-white' : 'border-[#E5EAF2] bg-[#F8FAFC] text-[#1F2937]'}`}>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">{item.role === 'user' ? 'Kamu' : 'MinDive'}</p>
            <p className="whitespace-pre-wrap">{item.message}</p>
          </article>
        ))}
        {supportCta && (
          <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            Jika kamu membutuhkan bantuan langsung, lihat sumber dukungan terverifikasi di <Link href="/support" className="font-semibold underline">Pusat Bantuan</Link>. MinDive bukan layanan darurat.
          </aside>
        )}
        {busy && <p className="text-sm text-[#64748B]">Menyiapkan jawaban…</p>}
        <div ref={bottomRef} />
      </div>

      {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-[#E5EAF2] pt-4">
        <label className="sr-only" htmlFor="companion-message">Pesan untuk AI Companion</label>
        <textarea id="companion-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={2} disabled={previewOnly} placeholder={previewOnly ? 'Masuk untuk memulai percakapan' : 'Tulis pertanyaan (maks. 500 karakter)'} className="min-h-12 flex-1 resize-y rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#718096] focus:border-[#8062C2] focus:ring-2 focus:ring-[#E8DDFF] disabled:cursor-not-allowed disabled:opacity-60" />
        <button type="submit" disabled={busy || previewOnly || !message.trim()} className="rounded-full bg-[#4F319C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3E267F] disabled:cursor-not-allowed disabled:opacity-50">Kirim</button>
      </form>
      <p className="mt-3 text-xs leading-5 text-[#64748B]">{disclaimer}</p>
    </section>
  );
}

export function FloatingCompanion({ previewOnly = false }: { previewOnly?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        toggleButtonRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  function toggleChat() {
    setHasOpened(true);
    setIsOpen((open) => !open);
  }

  return (
    <div className="fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-3 lg:bottom-6 lg:right-6">
      {hasOpened && (
        <div id="companion-chat-panel" role="dialog" aria-label="Percakapan AI Companion" aria-modal="false" hidden={!isOpen}>
          <CompanionWorkspace variant="floating" previewOnly={previewOnly} />
        </div>
      )}
      <button
        ref={toggleButtonRef}
        type="button"
        aria-label={isOpen ? 'Tutup AI Companion' : 'Buka AI Companion'}
        aria-expanded={isOpen}
        aria-controls={hasOpened ? 'companion-chat-panel' : undefined}
        onClick={toggleChat}
        className="flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-[#4F319C] px-4 text-sm font-bold text-white shadow-[0_8px_24px_rgba(79,49,156,0.35)] transition hover:bg-[#402783] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 active:scale-95"
      >
        {isOpen ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5"><path d="m6 6 12 12M18 6 6 18" /></svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 11h8M8 14h5" /></svg>
        )}
        <span className="hidden sm:inline">{isOpen ? 'Tutup' : 'AI Companion'}</span>
      </button>
    </div>
  );
}
