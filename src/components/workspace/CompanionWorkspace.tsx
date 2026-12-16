'use client';

import Link from 'next/link';
import {
  FormEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { apiRequest } from '../../lib/api';
import MoodBlobCharacter, {
  AVATAR_CHARACTER_OPTIONS,
  resolveAvatarCharacter,
  type MoodCharacterVariant,
} from '../shared/MoodBlobCharacter';

type Message = { role: 'user' | 'assistant'; message: string };

function cleanAiDisplayText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\*\*([\s\S]+?)\*\*/g, '$1')
    .replace(/__([\s\S]+?)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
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
  avatarCharacter = 'calm',
}: {
  variant?: 'page' | 'floating';
  previewOnly?: boolean;
  avatarCharacter?: MoodCharacterVariant;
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

  const resolvedAvatar = resolveAvatarCharacter(avatarCharacter);
  const avatarTile =
    AVATAR_CHARACTER_OPTIONS.find((item) => item.variant === resolvedAvatar)?.tile ?? 'bg-[#F0E8FF]';

  const shellClass = variant === 'floating'
    ? 'flex h-[min(640px,calc(100dvh-9rem))] min-h-[360px] w-[min(390px,calc(100vw-2rem))] flex-col rounded-[26px] border border-[#DCE4EF] bg-white p-4 shadow-2xl sm:p-5'
    : 'flex h-[min(70vh,760px)] min-h-[460px] w-full flex-col rounded-[30px] border border-[#DCE4EF] bg-white p-5 shadow-[0_8px_20px_rgba(15,23,42,0.06)] sm:p-7';

  return (
    <section className={shellClass}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAF2] pb-4">
        <div className="flex items-start gap-3">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#E5DCFA] ${avatarTile}`}>
            <MoodBlobCharacter variant={resolvedAvatar} className="h-7 w-7 object-contain" />
          </span>
          <div>
            <h1 className={`font-display font-bold tracking-tight text-[#111827] ${variant === 'floating' ? 'text-lg' : 'text-2xl'}`}>AI Companion</h1>
            <p className={`mt-1 text-[#64748B] ${variant === 'floating' ? 'text-xs leading-5' : 'text-sm'}`}>{aiConsent ? 'Dapat menggunakan wawasan dan pengingat sesuai persetujuanmu.' : 'Mode umum: Companion tidak membaca data pribadimu.'}</p>
          </div>
        </div>
        {threadId && <button type="button" onClick={() => void deleteConversation()} disabled={busy} className="rounded-full px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">Hapus percakapan</button>}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-5" aria-live="polite">
        {messages.length === 0 && <p className="my-auto rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-5 text-sm leading-6 text-[#52627A]">{previewOnly ? 'Mode pratinjau: masuk ke akun untuk memulai percakapan dengan AI Companion.' : 'Tanyakan tentang cara kerja MinDive atau insight yang tersedia bagimu.'}</p>}
        {messages.map((item, index) => (
          <article key={`${index}-${item.role}`} className={`max-w-[90%] rounded-2xl border p-4 text-sm leading-6 ${item.role === 'user' ? 'ml-auto border-[#4F319C] bg-[#4F319C] text-white' : 'border-[#E5EAF2] bg-[#F8FAFC] text-[#1F2937]'}`}>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">{item.role === 'user' ? 'Kamu' : 'MinDive'}</p>
            <p className="whitespace-pre-wrap">{item.role === 'assistant' ? cleanAiDisplayText(item.message) : item.message}</p>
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

const POSITION_STORAGE_KEY = 'mindive.companion.position';
const BUTTON_SIZE = 48;
const VIEWPORT_MARGIN = 12;
const DRAG_THRESHOLD = 5;

function clampCompanionPosition(x: number, y: number) {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - BUTTON_SIZE - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - BUTTON_SIZE - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, Math.round(x)), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, Math.round(y)), maxY),
  };
}

export function FloatingCompanion({
  previewOnly = false,
  avatarCharacter = 'calm',
}: {
  previewOnly?: boolean;
  avatarCharacter?: MoodCharacterVariant;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const resolvedAvatar = resolveAvatarCharacter(avatarCharacter);
  const avatarTile =
    AVATAR_CHARACTER_OPTIONS.find((item) => item.variant === resolvedAvatar)?.tile ?? 'bg-[#F0E8FF]';

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(POSITION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          setPosition(clampCompanionPosition(parsed.x, parsed.y));
        }
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia atau corrupt
    }

    function handleResize() {
      setPosition((current) => (current ? clampCompanionPosition(current.x, current.y) : null));
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const rect = toggleButtonRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Abaikan jika pointer capture tidak didukung
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
      drag.moved = true;
      setDragging(true);
    }
    if (drag.moved) {
      setPosition(clampCompanionPosition(drag.originX + dx, drag.originY + dy));
    }
  }

  function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, allowClick: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Abaikan jika pointer sudah terlepas
    }

    if (drag.moved) {
      setDragging(false);
      const finalPos = clampCompanionPosition(
        drag.originX + (event.clientX - drag.startX),
        drag.originY + (event.clientY - drag.startY)
      );
      setPosition(finalPos);
      try {
        window.sessionStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(finalPos));
      } catch {
        // Non-fatal
      }
      return;
    }

    if (allowClick) {
      toggleChat();
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      toggleChat();
    }
  }

  function getPanelStyle(): CSSProperties | undefined {
    if (!position || typeof window === 'undefined') return undefined;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 12;
    const style: CSSProperties = {};

    if (position.x + BUTTON_SIZE / 2 < vw / 2) {
      style.left = Math.max(VIEWPORT_MARGIN, position.x);
    } else {
      style.right = Math.max(VIEWPORT_MARGIN, vw - (position.x + BUTTON_SIZE));
    }

    if (position.y + BUTTON_SIZE / 2 < vh / 2) {
      const top = position.y + BUTTON_SIZE + gap;
      style.top = top;
      style.maxHeight = Math.max(280, vh - top - VIEWPORT_MARGIN);
    } else {
      const bottom = vh - position.y + gap;
      style.bottom = bottom;
      style.maxHeight = Math.max(280, position.y - gap - VIEWPORT_MARGIN);
    }

    return style;
  }

  const panelStyle = isOpen ? getPanelStyle() : undefined;

  return (
    <>
      {hasOpened && (
        <div
          id="companion-chat-panel"
          role="dialog"
          aria-label="Percakapan AI Companion"
          aria-modal="false"
          hidden={!isOpen}
          style={panelStyle}
          className={`fixed z-[59] [&>section]:max-h-full [&>section]:min-h-[280px] ${
            position ? '' : 'bottom-36 right-4 lg:bottom-20 lg:right-6'
          }`}
        >
          <CompanionWorkspace variant="floating" previewOnly={previewOnly} avatarCharacter={resolvedAvatar} />
        </div>
      )}
      <button
        ref={toggleButtonRef}
        type="button"
        aria-label={isOpen ? 'Tutup AI Companion' : 'Buka AI Companion (dapat digeser)'}
        title={isOpen ? 'Tutup AI Companion' : 'AI Companion · geser untuk pindah posisi'}
        aria-expanded={isOpen}
        aria-controls={hasOpened ? 'companion-chat-panel' : undefined}
        style={position ? { left: position.x, top: position.y } : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishDrag(event, true)}
        onPointerCancel={(event) => finishDrag(event, false)}
        onClick={handleClick}
        className={`fixed z-[60] grid h-12 w-12 touch-none select-none place-items-center rounded-full shadow-[0_8px_22px_rgba(79,49,156,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 ${
          position ? '' : 'bottom-20 right-4 lg:bottom-6 lg:right-6'
        } ${dragging ? 'scale-105 cursor-grabbing shadow-[0_14px_30px_rgba(79,49,156,0.38)]' : 'cursor-grab transition hover:scale-105 active:scale-95'} ${
          isOpen
            ? 'bg-[#4F319C] text-white hover:bg-[#402783]'
            : `border-2 border-[#4F319C] ${avatarTile}`
        }`}
      >
        <span className="pointer-events-none select-none">
          {isOpen ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5"><path d="m6 6 12 12M18 6 6 18" /></svg>
          ) : (
            <MoodBlobCharacter variant={resolvedAvatar} alt="" className="h-8 w-8 object-contain" />
          )}
        </span>
      </button>
    </>
  );
}
