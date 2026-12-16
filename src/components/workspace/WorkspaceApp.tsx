'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminWorkspace from '../admin/AdminWorkspace';
import BrandLogo from '../shared/BrandLogo';
import MoodBlobCharacter from '../shared/MoodBlobCharacter';
import CompanionWorkspace, { FloatingCompanion } from './CompanionWorkspace';
import DashboardOverview from './DashboardOverview';
import OnboardingWorkspace from './OnboardingWorkspace';
import SettingsWorkspace from './SettingsWorkspace';
import {
  apiRequest,
  ApiSession,
  clearApiSession,
  readApiSession,
  saveApiSession,
} from '../../lib/api';

type ListResponse<T> = { items: T[]; total?: number };
type Checkin = {
  id: string;
  checkin_date: string;
  mood_score: number;
  energy_score: number;
  stress_score: number;
  note: string | null;
  sleep_hours: number | null;
};
type Activity = {
  id: string;
  activity_date: string;
  category: string;
  intensity: number;
  duration_minutes: number | null;
};
type Lifestyle = {
  id: string;
  log_date: string;
  sleep_hours: number;
  sleep_quality: number | null;
  screen_before_bed_minutes: number | null;
  caffeine_cups: number | null;
};
type Recommendation = {
  recommendation_type: string;
  title: string;
  description: string;
  duration_minutes: number | null;
  reason?: string;
};
type Insight = {
  id: string;
  insight_type: string;
  severity: string;
  ai_status: string;
  sample_size: number;
  period: { start: string; end: string };
  summary: string;
  explanation?: string;
};
type InsightDetail = Insight & {
  explanation: string;
  evidence: unknown;
  disclaimer: string;
  recommendations: Recommendation[];
};
type Warning = {
  id: string;
  metric: string;
  severity: 'watch' | 'alert';
  status: 'active' | 'acknowledged' | 'resolved';
  window: { start: string; end: string };
  baseline_value: number;
  band: [number, number];
  current_value: number;
  consecutive_days: number;
  evidence_text: string;
};
type RecoveryPlan = {
  id: string;
  insight_id: string;
  recommendation_type: string;
  title: string;
  description: string;
  status: string;
  expires_at: string | null;
};
type Reflection = {
  week_start: string;
  summary: Record<string, number | string | boolean | null>;
  reflection_questions: string[];
  generated_at: string;
};
type DashboardSummary = {
  streak: number;
  baseline_status: string;
  consistency: { recorded_days: number; required_for_active: number };
  charts: {
    mood: { date: string; value: number }[];
    energy_stress: { date: string; energy: number; stress: number }[];
    sleep: { date: string; hours: number }[];
  };
  latest_insight: Insight | null;
  active_warning: { metric: string; severity: string; evidence_text: string } | null;
  active_plan: RecoveryPlan | null;
  empty_state: boolean;
};
type RecommendationResponse = { items: Recommendation[] };
type AuthResponse = {
  user: ApiSession['user'];
  access_token: string | null;
  refresh_token: string | null;
  email_verification_required: boolean;
};

const panelClass = 'rounded-3xl border border-[#283618]/10 bg-white p-6 shadow-sm';
const inputClass = 'mt-1 w-full rounded-xl border border-[#283618]/15 bg-white px-3 py-2 text-sm text-[#283618] outline-none focus:border-[#BC6C25]';
const buttonClass = 'rounded-full bg-[#283618] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#BC6C25] disabled:cursor-not-allowed disabled:opacity-50';
const journalPanelClass = 'rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_20px_rgba(15,23,42,0.04)] sm:p-7';
const journalInputClass = 'mt-1 w-full rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] outline-none transition focus:border-[#8062C2] focus:ring-2 focus:ring-[#E8DDFF]';
const journalButtonClass = 'rounded-full bg-[#4F319C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3E267F] disabled:cursor-not-allowed disabled:opacity-50';
const categories = ['work', 'study', 'exercise', 'social', 'rest', 'homework', 'other'];
const categoryLabels: Record<string, string> = {
  work: 'Kerja',
  study: 'Belajar',
  exercise: 'Olahraga',
  social: 'Sosial',
  rest: 'Istirahat',
  homework: 'Rumah',
  other: 'Lainnya',
};
const moodOptions: { label: string; score: number; tile: string; character: 'calm' | 'happy' | 'joyful' | 'focused' | 'neutral' | 'tired' | 'anxious' | 'stressed' | 'drained' }[] = [
  { label: 'Senang', score: 5, tile: 'bg-[#FFF0C7]', character: 'happy' },
  { label: 'Tenang', score: 4, tile: 'bg-[#F0E8FF]', character: 'calm' },
  { label: 'Gembira', score: 5, tile: 'bg-[#FFF0C7]', character: 'joyful' },
  { label: 'Fokus', score: 4, tile: 'bg-[#E9DEFF]', character: 'focused' },
  { label: 'Biasa saja', score: 3, tile: 'bg-[#F7F8FA]', character: 'neutral' },
  { label: 'Lelah', score: 2, tile: 'bg-[#EAF1FF]', character: 'tired' },
  { label: 'Cemas', score: 2, tile: 'bg-[#FFECE3]', character: 'anxious' },
  { label: 'Stres', score: 1, tile: 'bg-[#FFECE3]', character: 'stressed' },
  { label: 'Terkuras', score: 1, tile: 'bg-[#EAF1FF]', character: 'drained' },
];

export type WorkspaceView =
  | 'dashboard' | 'check-in' | 'journal' | 'insights' | 'warnings' | 'recovery'
  | 'companion' | 'reflection' | 'support' | 'settings' | 'onboarding'
  | 'admin' | 'admin-users' | 'admin-contents' | 'admin-reports' | 'admin-system'
  | 'login' | 'register';
function WorkspaceIcon({ view, className = 'h-[18px] w-[18px]' }: { view: WorkspaceView; className?: string }) {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  switch (view) {
    case 'dashboard': return <svg {...common}><path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5v-7h-5v7h-5a1 1 0 0 1-1-1z" /></svg>;
    case 'check-in': return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>;
    case 'journal': return <svg {...common}><path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5Z"/><path d="M7.5 8h8M7.5 12h8M7.5 16h5"/></svg>;
    case 'insights': return <svg {...common}><path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><circle cx="19" cy="7" r="1"/></svg>;
    case 'warnings': return <svg {...common}><path d="m12 3 9 17H3z"/><path d="M12 9v4M12 17h.01"/></svg>;
    case 'recovery': return <svg {...common}><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/><path d="M12 3.5v1"/></svg>;
    case 'companion': return <svg {...common}><path d="M12 3a8 8 0 0 0-4.5 14.6V21l4.5-2 4.5 2v-3.4A8 8 0 0 0 12 3Z"/><path d="M9 11h.01M15 11h.01M9.5 14s1 1 2.5 1 2.5-1 2.5-1"/></svg>;
    case 'reflection': return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h8M8 14h5"/></svg>;
    case 'support': return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.8 1.3-1.8 2.7M12 17h.01"/></svg>;
    case 'settings': return <svg {...common}><path d="M10 3.5h4l.55 2.2a6.9 6.9 0 0 1 1.45.84l2.15-.6 2 3.46-1.6 1.6a7 7 0 0 1 0 1.68l1.6 1.6-2 3.46-2.15-.6a6.9 6.9 0 0 1-1.45.84L14 20.2h-4l-.55-2.2A6.9 6.9 0 0 1 8 17.16l-2.15.6-2-3.46 1.6-1.6a7 7 0 0 1 0-1.68l-1.6-1.6 2-3.46 2.15.6a6.9 6.9 0 0 1 1.45-.84z"/><circle cx="12" cy="12" r="3.1"/></svg>;
    default: return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 12h8M8 15h5"/></svg>;
  }
}

const workspaceNavigation: { label: string; view: WorkspaceView; href: string; icon: string; adminOnly?: boolean }[] = [
  { label: 'Dashboard', view: 'dashboard', href: '/dashboard', icon: '⌂' },
  { label: 'Daily Mind Check', view: 'check-in', href: '/check-in', icon: '⊕' },
  { label: 'My Journal', view: 'journal', href: '/journal', icon: '♙' },
  { label: 'Wellbeing Insight', view: 'insights', href: '/insights', icon: '▥' },
  { label: 'Early Warning', view: 'warnings', href: '/warnings', icon: '!' },
  { label: 'Recovery Plan', view: 'recovery', href: '/recovery', icon: '✦' },
  { label: 'Weekly Reflection', view: 'reflection', href: '/reflection', icon: '◌' },
  { label: 'Support Center', view: 'support', href: '/support', icon: '?' },
  { label: 'Settings', view: 'settings', href: '/settings', icon: '⚙' },
  { label: 'Admin Overview', view: 'admin', href: '/admin', icon: '▦', adminOnly: true },
  { label: 'User Management', view: 'admin-users', href: '/admin/users', icon: '♧', adminOnly: true },
  { label: 'Educational Content', view: 'admin-contents', href: '/admin/contents', icon: '▤', adminOnly: true },
  { label: 'Report Management', view: 'admin-reports', href: '/admin/reports', icon: '▧', adminOnly: true },
  { label: 'System Monitoring', view: 'admin-system', href: '/admin/system', icon: '◷', adminOnly: true },
];

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Permintaan gagal. Silakan coba lagi.';
}

function AuthPanel({ onAuthenticated, initialMode }: { onAuthenticated: (session: ApiSession) => void; initialMode: 'login' | 'register' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => setMode(initialMode), [initialMode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const registering = mode === 'register';
      const result = await apiRequest<AuthResponse>(registering ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(registering
          ? {
              email,
              password,
              display_name: displayName,
              privacy_consent: consent,
              consent_version: '2026-12-10',
            }
          : { email, password }),
      });

      if (!result.access_token || !result.refresh_token) {
        setMessage('Akun berhasil dibuat. Ikuti petunjuk verifikasi email, lalu masuk.');
        setMode('login');
        if (result.email_verification_required) router.replace('/verify-email');
        else router.replace('/login');
        return;
      }

      const session: ApiSession = {
        access_token: result.access_token,
        refresh_token: result.refresh_token,
        user: result.user,
      };
      saveApiSession(session);
      onAuthenticated(session);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F8F9FA] p-4 text-[#000000] selection:bg-[#E8DDFF] sm:p-6 lg:p-8 font-sans">
      <div className="relative z-10 flex w-full items-center justify-center">
        <section aria-label={mode === 'login' ? 'Masuk ke akun' : 'Daftar akun'} className="w-full max-w-4xl overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-lg grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Side: Mascot & Branding */}
          <aside className="lg:col-span-5 bg-[#F5EEFF] p-8 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-[#A78BFA]/20">
            <Link href="/" className="flex items-center gap-2.5 w-fit rounded-full focus:outline-none focus:ring-2 focus:ring-[#4F319C]">
              <BrandLogo className="h-10 w-10 object-contain" />
              <span className="font-bold text-lg text-[#21005E]">MinDive</span>
            </Link>

            <div className="flex flex-col items-center text-center my-auto py-6">
              <MoodBlobCharacter
                variant={mode === 'login' ? 'happy' : 'calm'}
                alt={mode === 'login' ? 'Karakter Mood Blob kuning yang ceria' : 'Karakter Mood Blob ungu yang tenang'}
                className="h-[156px] w-[156px] object-contain"
              />

              <p className="mt-6 font-bold text-lg text-[#21005E] max-w-xs">
                {mode === 'login' ? 'Catat kondisi diri dengan penuh kesadaran setiap hari.' : 'Jalani hari dengan lebih sadar, selangkah demi selangkah.'}
              </p>
            </div>

            <p className="text-xs text-[#505F76] text-center">
              Wawasan Kesejahteraan Personal
            </p>
          </aside>

          {/* Right Side: Form Panel */}
          <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center bg-white">
            <header className="mb-6 flex flex-col gap-1">
              <h1 className="text-3xl font-extrabold tracking-tight text-black">
                {mode === 'login' ? 'Selamat Datang Kembali' : 'Buat Akun'}
              </h1>
              <p className="text-sm text-[#505F76]">
                {mode === 'login' ? 'Masuk untuk membuka ruang kerja MinDive.' : 'Bergabung dengan MinDive dan mulai memahami kesejahteraanmu.'}
              </p>
            </header>

            <form onSubmit={submit} className="space-y-4">
              {mode === 'register' && (
                <label className="block text-xs font-bold text-black">
                  Nama tampilan
                  <div className="relative mt-1.5 flex items-center">
                    <svg aria-hidden="true" className="absolute left-4 h-4 w-4 text-[#505F76]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
                    <input className="w-full rounded-full border border-[#CBD5E1] bg-[#F8F9FA] py-3 pl-11 pr-4 text-sm text-black placeholder:text-[#64748B] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={40} placeholder="Namamu" required />
                  </div>
                </label>
              )}
              <label className="block text-xs font-bold text-black">
                Alamat Email
                <div className="relative mt-1.5 flex items-center">
                  <span aria-hidden="true" className="absolute left-4 text-[#505F76]">✉</span>
                  <input className="w-full rounded-full border border-[#CBD5E1] bg-[#F8F9FA] py-3 pl-11 pr-4 text-sm text-black placeholder:text-[#64748B] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </div>
              </label>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password-input" className="text-xs font-bold text-black">Kata sandi</label>
                  {mode === 'login' && <Link href="/forgot-password" className="text-xs font-bold text-[#4F319C] hover:underline">Lupa kata sandi?</Link>}
                </div>
                <div className="relative mt-1.5 flex items-center">
                  <span aria-hidden="true" className="absolute left-4 text-[#505F76]">🔒</span>
                  <input id="password-input" className="w-full rounded-full border border-[#CBD5E1] bg-[#F8F9FA] py-3 pl-11 pr-12 text-sm text-black placeholder:text-[#64748B] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Masukkan kata sandi" value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === 'register' ? 8 : 1} required />
                </div>
              </div>

              {mode === 'login' ? (
                <div className="flex items-center">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input type="checkbox" className="h-4 w-4 rounded border-[#CBD5E1] text-[#4F319C] focus:ring-[#E8DDFF]" />
                    <span className="text-sm text-[#505F76]">Ingat saya selama 30 hari</span>
                  </label>
                </div>
              ) : (
                <label className="flex items-start gap-2.5 text-xs text-[#505F76]">
                  <input className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#4F319C] focus:ring-[#E8DDFF]" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
                  <span>Saya menyetujui <Link href="/privacy" className="font-bold text-[#4F319C] underline">Kebijakan Privasi</Link> dan pemrosesan data.</span>
                </label>
              )}

              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
              {message && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">{message}</p>}

              <button className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4F319C] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || (mode === 'register' && !consent)}>
                <span>{busy ? 'Mohon tunggu…' : mode === 'login' ? 'Masuk ke MinDive' : 'Buat Akun MinDive'}</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>

            <footer className="mt-8 text-center">
              <p className="text-sm text-[#505F76]">
                {mode === 'login' ? 'Belum pernah menggunakan MinDive?' : 'Sudah memiliki akun?'}{' '}
                <button
                  type="button"
                  className="font-bold text-[#4F319C] hover:underline"
                  onClick={() => {
                    const nextMode = mode === 'login' ? 'register' : 'login';
                    setMode(nextMode);
                    router.push(nextMode === 'login' ? '/login' : '/register');
                    setError('');
                    setMessage('');
                  }}
                >
                  {mode === 'login' ? 'Buat akun' : 'Masuk'}
                </button>
              </p>
              {mode === 'login' && (
                <Link href="/dashboard?preview=1" className="mt-3 block text-xs text-[#64748B] hover:text-[#4F319C]">
                  Lihat pratinjau dashboard →
                </Link>
              )}
            </footer>
          </div>

        </section>
      </div>
    </main>
  );
}

function CheckinEditor({ item, onSave, onCancel, busy }: {
  item: Checkin;
  onSave: (id: string, values: Pick<Checkin, 'mood_score' | 'energy_score' | 'stress_score' | 'note'>) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [mood, setMood] = useState(item.mood_score);
  const [energy, setEnergy] = useState(item.energy_score);
  const [stress, setStress] = useState(item.stress_score);
  const [note, setNote] = useState(item.note ?? '');

  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(item.id, { mood_score: mood, energy_score: energy, stress_score: stress, note });
      }}
    >
      {[
        ['Suasana hati', mood, setMood],
        ['Energi', energy, setEnergy],
        ['Stres', stress, setStress],
      ].map(([label, value, setter]) => (
        <label key={String(label)} className="text-sm">
          {String(label)} (1–5)
          <select className={journalInputClass} value={Number(value)} onChange={(event) => (setter as (score: number) => void)(Number(event.target.value))}>
            {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}
          </select>
        </label>
      ))}
      <label className="text-sm sm:col-span-2">
        Catatan
        <textarea className={journalInputClass} value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} rows={2} />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button className={journalButtonClass} disabled={busy}>Simpan perubahan</button>
        <button type="button" className="rounded-full border border-[#DCE4EF] bg-white px-5 py-2 text-sm text-[#52627A] transition hover:bg-[#F8FAFC]" onClick={onCancel}>Batal</button>
      </div>
    </form>
  );
}

export default function WorkspaceApp({ view }: { view: WorkspaceView }) {
  const router = useRouter();
  const [session, setSession] = useState<ApiSession | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewInitialized, setPreviewInitialized] = useState(false);
  const [range, setRange] = useState<'7' | '14' | '30'>('14');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [lifestyles, setLifestyles] = useState<Lifestyle[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [selectedInsight, setSelectedInsight] = useState<InsightDetail | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [plans, setPlans] = useState<RecoveryPlan[]>([]);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [editingCheckin, setEditingCheckin] = useState<string | null>(null);
  const [editingLifestyle, setEditingLifestyle] = useState<Lifestyle | null>(null);
  const isAuthView = view === 'login' || view === 'register';
  const isAdminView = view.startsWith('admin');
  const redirectDestination = !session
    ? null
    : isAuthView
      ? session.user.onboarding_completed
        ? session.user.role === 'admin' ? '/admin' : '/dashboard'
        : '/onboarding'
      : session.user.role === 'admin'
        ? isAdminView ? null : '/admin'
        : isAdminView
          ? session.user.onboarding_completed ? '/dashboard' : '/onboarding'
          : !session.user.onboarding_completed && view !== 'onboarding'
            ? '/onboarding'
            : session.user.onboarding_completed && view === 'onboarding'
              ? '/dashboard'
              : null;

  useEffect(() => {
    if (redirectDestination) router.replace(redirectDestination);
  }, [redirectDestination, router]);

  function completeOnboarding(displayName: string) {
    if (!session) return;
    const updatedSession: ApiSession = {
      ...session,
      user: { ...session.user, display_name: displayName, onboarding_completed: true },
    };
    saveApiSession(updatedSession);
    setSession(updatedSession);
    router.replace('/dashboard');
  }

  const loadWorkspace = useCallback(async (rangeDays: '7' | '14' | '30' = '14') => {
    const currentSession = readApiSession();
    if (!currentSession) {
      setSession(null);
      return;
    }
    setSession(currentSession);
    if (currentSession.user.role === 'admin' || !currentSession.user.onboarding_completed) return;

    setLoading(true);
    setError('');
    try {
      const [
        dashboardData,
        checkinData,
        activityData,
        lifestyleData,
        insightData,
        warningData,
        recommendationData,
        planData,
        reflectionData,
      ] = await Promise.all([
        apiRequest<DashboardSummary>(`/dashboard/summary?range=${rangeDays}`),
        apiRequest<ListResponse<Checkin>>('/checkins?limit=20'),
        apiRequest<ListResponse<Activity>>('/activities'),
        apiRequest<ListResponse<Lifestyle>>('/lifestyle'),
        apiRequest<ListResponse<Insight>>('/insights?limit=20'),
        apiRequest<ListResponse<Warning>>('/warnings?limit=20'),
        apiRequest<RecommendationResponse>('/recovery/recommendations'),
        apiRequest<ListResponse<RecoveryPlan>>('/recovery/plans?limit=20'),
        apiRequest<ListResponse<Reflection>>('/reflections/weekly'),
      ]);
      setSession(currentSession);
      setSummary(dashboardData);
      setCheckins(checkinData.items);
      setActivities(activityData.items);
      setLifestyles(lifestyleData.items);
      setInsights(insightData.items);
      setWarnings(warningData.items);
      setRecommendations(recommendationData.items);
      setPlans(planData.items);
      setReflections(reflectionData.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
      if (!readApiSession()) setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    if (isPreview) {
      const sampleEntries = [
        { daysAgo: 6, mood: 3, energy: 3, stress: 3, sleep: 6.2 },
        { daysAgo: 5, mood: 4, energy: 4, stress: 2, sleep: 7.1 },
        { daysAgo: 3, mood: 3, energy: 3, stress: 4, sleep: 5.8 },
        { daysAgo: 2, mood: 4, energy: 3, stress: 3, sleep: 7.4 },
        { daysAgo: 0, mood: 4, energy: 4, stress: 2, sleep: 7.2 },
      ];
      const previewCheckins: Checkin[] = sampleEntries.map((entry, index) => {
        const date = new Date();
        date.setDate(date.getDate() - entry.daysAgo);
        return {
          id: `preview-${index}`,
          checkin_date: localDate(date),
          mood_score: entry.mood,
          energy_score: entry.energy,
          stress_score: entry.stress,
          sleep_hours: entry.sleep,
          note: null,
        };
      });
      const previewSession: ApiSession = {
        access_token: '',
        refresh_token: '',
        user: {
          id: 'preview-user',
          display_name: 'Alya',
          email: 'preview@mindive.local',
          role: 'user',
          onboarding_completed: true,
        },
      };

      setPreviewMode(true);
      setSession(previewSession);
      setCheckins(previewCheckins);
      setSummary({
        streak: 3,
        baseline_status: 'provisional',
        consistency: { recorded_days: 9, required_for_active: 14 },
        charts: {
          mood: previewCheckins.map((item) => ({ date: item.checkin_date, value: item.mood_score })),
          energy_stress: previewCheckins.map((item) => ({
            date: item.checkin_date,
            energy: item.energy_score,
            stress: item.stress_score,
          })),
          sleep: previewCheckins.map((item) => ({ date: item.checkin_date, hours: item.sleep_hours ?? 0 })),
        },
        latest_insight: null,
        active_warning: null,
        active_plan: null,
        empty_state: false,
      });
      setRecommendations([
        {
          recommendation_type: 'rest',
          title: 'Coba rutinitas tenang sebelum tidur',
          description: 'Beri jeda sejenak antara aktivitas harian dan waktu tidur.',
          duration_minutes: 10,
        },
        {
          recommendation_type: 'movement',
          title: 'Jalan singkat untuk jeda',
          description: 'Ubah suasana sejenak di sela aktivitas harian.',
          duration_minutes: 5,
        },
      ]);
      setPreviewInitialized(true);
      return;
    }

    setPreviewInitialized(true);
    const stored = readApiSession();
    if (stored) {
      setSession(stored);
      void loadWorkspace();
    }
  }, [loadWorkspace]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      document.documentElement.style.setProperty('--pointer-x', `${event.clientX}px`);
      document.documentElement.style.setProperty('--pointer-y', `${event.clientY}px`);
      document.querySelectorAll<HTMLElement>('.auth-card, .workspace-panel, .service-status').forEach((card) => {
        const bounds = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${event.clientX - bounds.left}px`);
        card.style.setProperty('--mouse-y', `${event.clientY - bounds.top}px`);
      });
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  async function perform(action: () => Promise<void>, successMessage?: string) {
    if (previewMode) {
      setNotice('Mode pratinjau: perubahan tidak disimpan.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      if (successMessage) setNotice(successMessage);
    } catch (requestError) {
      setError(errorMessage(requestError));
      if (!readApiSession()) setSession(null);
    } finally {
      setBusy(false);
    }
  }

  async function authenticate(authenticatedSession: ApiSession) {
    setSession(authenticatedSession);
    await loadWorkspace(range);
    const destination = authenticatedSession.user.onboarding_completed
      ? authenticatedSession.user.role === 'admin' ? '/admin' : '/dashboard'
      : '/onboarding';
    router.replace(destination);
  }

  async function logout() {
    if (previewMode) {
      window.location.replace('/login');
      return;
    }
    await perform(async () => {
      try {
        await apiRequest<void>('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refresh_token: session?.refresh_token }),
        });
      } finally {
        clearApiSession();
        setSession(null);
        router.replace('/login');
      }
    }, 'Kamu sudah keluar.');
  }

  if (!previewInitialized) {
    return <main className="min-h-screen bg-[#050505] p-8 text-sm text-[#94A3B8]">Menyiapkan workspace…</main>;
  }
  if (redirectDestination) {
    return <main className="min-h-screen bg-[#050505] p-8 text-sm text-[#94A3B8]">Mengarahkan ke halaman yang sesuai…</main>;
  }
  if (!session) return <AuthPanel initialMode={view === 'register' ? 'register' : 'login'} onAuthenticated={(value) => void authenticate(value)} />;
  if (view === 'onboarding') {
    return <OnboardingWorkspace initialName={session.user.display_name} onComplete={completeOnboarding} />;
  }

  const refresh = async () => {
    if (previewMode) {
      setNotice('Mode pratinjau menggunakan data contoh lokal.');
      return;
    }
    await loadWorkspace(range);
  };

  async function changeRange(nextRange: '7' | '14' | '30') {
    setRange(nextRange);
    if (previewMode) return;

    setLoading(true);
    setError('');
    try {
      setSummary(await apiRequest<DashboardSummary>(`/dashboard/summary?range=${nextRange}`));
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }
  const pageTitles: Partial<Record<WorkspaceView, string>> = {
    dashboard: 'Ringkasan',
    'check-in': 'Catatan Harian',
    journal: 'Jurnal Saya',
    insights: 'Wawasan Kesejahteraan',
    warnings: 'Pengingat Dini',
    recovery: 'Rencana Pemulihan',
    companion: 'AI Companion',
    reflection: 'Refleksi Mingguan',
    support: 'Pusat Bantuan',
    settings: 'Profil dan Pengaturan',
    onboarding: 'Pengaturan Awal',
    admin: 'Admin Overview',
    'admin-users': 'User Management',
    'admin-contents': 'Educational Content',
    'admin-reports': 'Report Management',
    'admin-system': 'System Monitoring',
  };

  function navigateTo(nextView: WorkspaceView) {
    const item = workspaceNavigation.find((navigationItem) => navigationItem.view === nextView);
    if (!item) return;
    router.push(previewMode ? `${item.href}?preview=1` : item.href);
  }

  return (
    <main className="workspace-screen min-h-screen bg-[#FAF9FC] font-sans text-[#111827] lg:flex">
      <aside className="hidden w-48 shrink-0 flex-col justify-between border-r border-[#E2E8F0] bg-white p-4 lg:flex xl:w-64 xl:p-6">
        <div>
          <a href="/" className="mb-8 flex items-center gap-3 text-[#111827] no-underline">
            <BrandLogo className="h-10 w-10 shrink-0 object-contain" />
            <span>
              <span className="block font-display text-lg font-bold leading-tight">MinDive</span>
              <span className="text-[10px] text-[#64748B]">Wawasan Kesejahteraan</span>
            </span>
          </a>
          <nav aria-label="Workspace navigation" className="flex flex-col gap-2">
            {workspaceNavigation.filter((item) => item.adminOnly ? session.user.role === 'admin' : session.user.role !== 'admin').map((item) => {
              const active = view === item.view;
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateTo(item.view)}
                  className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold transition-all duration-150 ${active ? 'bg-[#F5EEFF] text-[#4F319C] shadow-[inset_0_0_0_1px_rgba(79,49,156,0.08)]' : 'text-[#52627A] hover:bg-[#F8F9FA] hover:text-[#21005E]'}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${active ? 'bg-white text-[#4F319C]' : 'text-[#7A8496] group-hover:bg-white group-hover:text-[#4F319C]'}`}>
                    <WorkspaceIcon view={item.view} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8F9FA] p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD84E] to-[#FB923C] text-sm font-bold text-[#301400]">
            {session.user.display_name.trim().charAt(0).toUpperCase() || 'U'}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-[#111827]">{session.user.display_name}</span>
            <span className="block text-[10px] text-[#64748B]">{summary ? `Data dasar personal · ${summary.streak} hari beruntun` : 'Anggota MinDive'}</span>
          </span>
          <button type="button" onClick={() => void logout()} disabled={busy} aria-label={previewMode ? 'Keluar dari pratinjau' : 'Keluar'} title={previewMode ? 'Keluar dari pratinjau' : 'Keluar'} className="text-xs text-[#64748B] hover:text-[#4F319C]">↗</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 lg:px-7 lg:pb-8 lg:pt-7">
        <div className="mx-auto max-w-[1400px] space-y-5">
          <header className="mb-2 flex items-center justify-between lg:hidden">
            <a href="/" className="flex items-center gap-2 text-[#111827] no-underline">
              <BrandLogo className="h-9 w-9 shrink-0 object-contain" />
              <span className="font-display text-lg font-bold">MinDive</span>
            </a>
            <button type="button" onClick={() => void logout()} disabled={busy} className="rounded-full border border-[#DFE5EF] bg-white px-3 py-2 text-xs text-[#475569]">{previewMode ? 'Keluar dari pratinjau' : 'Keluar'}</button>
          </header>

          {view !== 'dashboard' && view !== 'check-in' && view !== 'insights' && view !== 'recovery' && (
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B]">MinDive</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#111827]">{pageTitles[view]}</h1>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => void refresh()} disabled={loading} className="rounded-full border border-[#DFE5EF] bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#F8F9FA]">
                  {loading ? 'Memuat…' : 'Muat ulang'}
                </button>
                <button type="button" onClick={() => navigateTo('check-in')} className="rounded-full bg-[#4F319C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3E267F]">
                  Catat Kondisi Harian
                </button>
              </div>
            </header>
          )}

          {previewMode && (
            <p role="status" className="rounded-xl border border-[#FBBF24]/40 bg-[#FFF7D6] px-4 py-3 text-xs text-[#795900]">
              Pratinjau frontend · Data contoh lokal, tidak terhubung ke akun dan tidak disimpan.
            </p>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-800">{notice}</p>}
          {loading && <p className="text-xs text-[#64748B]">Memuat data kesejahteraan…</p>}

          {view === 'dashboard' && (
            <DashboardOverview
              displayName={session.user.display_name}
              summary={summary}
              recommendations={recommendations}
              range={range}
              todayCheckedIn={checkins.some((item) => item.checkin_date === localDate())}
              loading={loading}
              onRangeChange={(nextRange) => void changeRange(nextRange)}
              onCheckin={() => navigateTo('check-in')}
              onInsights={() => navigateTo('insights')}
              onWarnings={() => navigateTo('warnings')}
              onRecovery={() => navigateTo('recovery')}
            />
          )}

          {(view === 'check-in' || view === 'journal') && (
            <CheckinWorkspace
              mode={view}
              checkins={checkins}
              activities={activities}
              lifestyles={lifestyles}
              editingCheckin={editingCheckin}
              setEditingCheckin={setEditingCheckin}
              editingLifestyle={editingLifestyle}
              setEditingLifestyle={setEditingLifestyle}
              busy={busy}
              perform={perform}
              refresh={refresh}
            />
          )}

          {view === 'insights' && (
            <InsightWorkspace
              insights={insights}
              checkins={checkins}
              selectedInsight={selectedInsight}
              setSelectedInsight={setSelectedInsight}
              busy={busy}
              perform={perform}
              refresh={refresh}
            />
          )}

          {view === 'warnings' && (
            <WarningWorkspace warnings={warnings} busy={busy} perform={perform} refresh={refresh} />
          )}

          {view === 'recovery' && (
            <RecoveryWorkspace
              plans={plans}
              recommendations={recommendations}
              latestInsight={insights[0] ?? null}
              busy={busy}
              perform={perform}
              refresh={refresh}
            />
          )}

          {view === 'reflection' && (
            <ReflectionWorkspace reflections={reflections} busy={busy} perform={perform} refresh={refresh} />
          )}

          {view === 'companion' && <CompanionWorkspace />}
          {view === 'settings' && <SettingsWorkspace />}
          {(view === 'admin' || view === 'admin-users' || view === 'admin-contents' || view === 'admin-reports' || view === 'admin-system') && (
            <AdminWorkspace view={view} />
          )}
        </div>
      </div>

      <nav aria-label="Mobile workspace navigation" className="fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full border border-[#DFE5EF] bg-white/95 p-1.5 shadow-xl backdrop-blur-xl lg:hidden">
        {workspaceNavigation.filter((item) => item.adminOnly ? session.user.role === 'admin' : session.user.role !== 'admin').map((item) => {
          const active = view === item.view;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigateTo(item.view)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`group flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8062C2] focus-visible:ring-offset-2 ${active ? 'bg-[#F5EEFF] text-[#4F319C]' : 'text-[#64748B] hover:bg-[#F8F9FA] hover:text-[#4F319C]'}`}
            >
              <span className={`grid h-8 w-8 place-items-center rounded-full transition-all duration-200 ${active ? 'scale-105 bg-gradient-to-br from-[#A78BFA] to-[#4F319C] text-white shadow-[0_3px_8px_rgba(79,49,156,0.25)]' : 'group-hover:bg-white'}`}>
                <WorkspaceIcon view={item.view} className="h-5 w-5" />
              </span>
            </button>
          );
        })}
      </nav>
      {view !== 'companion' && <FloatingCompanion previewOnly={previewMode} />}
    </main>
  );
}

function CheckinWorkspace({
  mode, checkins, activities, lifestyles, editingCheckin, setEditingCheckin, editingLifestyle, setEditingLifestyle, busy, perform, refresh,
}: {
  mode: 'check-in' | 'journal';
  checkins: Checkin[];
  activities: Activity[];
  lifestyles: Lifestyle[];
  editingCheckin: string | null;
  setEditingCheckin: (id: string | null) => void;
  editingLifestyle: Lifestyle | null;
  setEditingLifestyle: (value: Lifestyle | null) => void;
  busy: boolean;
  perform: (action: () => Promise<void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const [date, setDate] = useState(localDate());
  const [mood, setMood] = useState(4);
  const [selectedMood, setSelectedMood] = useState('Tenang');
  const [energy, setEnergy] = useState(3);
  const [stress, setStress] = useState(3);
  const [note, setNote] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['study', 'exercise']);
  const [intensity, setIntensity] = useState(1);
  const [duration, setDuration] = useState('');
  const [sleep, setSleep] = useState(7);
  const [sleepQuality, setSleepQuality] = useState<number | null>(null);
  const [screenMinutes, setScreenMinutes] = useState('');
  const [caffeine, setCaffeine] = useState('');
  const [step, setStep] = useState(0);
  const [checkinValidation, setCheckinValidation] = useState('');
  const [analysisMessage, setAnalysisMessage] = useState('');
  const [latestInsight, setLatestInsight] = useState<string | null>(null);
  const [moodDetail, setMoodDetail] = useState<InsightDetail | null>(null);
  const [journalRange, setJournalRange] = useState<'7' | '30' | 'custom'>('30');
  const [customFrom, setCustomFrom] = useState(() => {
    const start = new Date();
    start.setDate(start.getDate() - 29);
    return localDate(start);
  });
  const [customTo, setCustomTo] = useState(localDate());
  const [journalPage, setJournalPage] = useState(1);
  const [journalCheckins, setJournalCheckins] = useState(checkins);
  const [journalActivities, setJournalActivities] = useState(activities);
  const [journalLifestyles, setJournalLifestyles] = useState(lifestyles);
  const [journalTotal, setJournalTotal] = useState(checkins.length);
  const [journalLoading, setJournalLoading] = useState(false);
  const [journalError, setJournalError] = useState('');
  const earliestDate = new Date();
  earliestDate.setDate(earliestDate.getDate() - 3);
  const minCheckinDate = localDate(earliestDate);
  const stepNames = ['Suasana hati', 'Energi', 'Stres', 'Aktivitas', 'Istirahat', 'Catatan'];
  const rangeEnd = journalRange === 'custom' ? customTo : localDate();
  const rangeStart = journalRange === 'custom'
    ? customFrom
    : (() => {
      const start = new Date();
      start.setDate(start.getDate() - Number(journalRange) + 1);
      return localDate(start);
    })();
  const journalPageCount = Math.max(1, Math.ceil(journalTotal / 20));

  const loadJournal = useCallback(async () => {
    const rangeLength = (Date.parse(`${rangeEnd}T00:00:00Z`) - Date.parse(`${rangeStart}T00:00:00Z`)) / 86400000 + 1;
    if (!rangeStart || !rangeEnd || rangeStart > rangeEnd || rangeLength > 365) {
      setJournalError('Pilih rentang tanggal yang valid, maksimal 365 hari.');
      return;
    }
    setJournalLoading(true);
    setJournalError('');
    try {
      const query = `from=${encodeURIComponent(rangeStart)}&to=${encodeURIComponent(rangeEnd)}`;
      const [checkinResult, activityResult, lifestyleResult] = await Promise.all([
        apiRequest<ListResponse<Checkin>>(`/checkins?${query}&page=${journalPage}&limit=20`),
        apiRequest<ListResponse<Activity>>(`/activities?${query}`),
        apiRequest<ListResponse<Lifestyle>>(`/lifestyle?${query}`),
      ]);
      setJournalCheckins(checkinResult.items ?? []);
      setJournalTotal(checkinResult.total ?? checkinResult.items?.length ?? 0);
      setJournalActivities(activityResult.items ?? []);
      setJournalLifestyles(lifestyleResult.items ?? []);
    } catch (error) {
      setJournalError(error instanceof Error ? error.message : 'Riwayat belum dapat dimuat.');
    } finally {
      setJournalLoading(false);
    }
  }, [journalPage, rangeEnd, rangeStart]);

  useEffect(() => {
    if (mode === 'journal') void loadJournal();
  }, [loadJournal, mode]);

  useEffect(() => {
    const existing = checkins.find((item) => item.checkin_date === date);
    const existingActivities = activities.filter((item) => item.activity_date === date);
    if (!existing) {
      setMood(4);
      setSelectedMood('Tenang');
      setEnergy(3);
      setStress(3);
      setSleep(7);
      setSleepQuality(null);
      setScreenMinutes('');
      setCaffeine('');
      setNote('');
      setSelectedCategories(['study', 'exercise']);
      setIntensity(1);
      setDuration('');
      return;
    }
    setMood(existing.mood_score);
    setSelectedMood(existing.mood_score >= 4 ? 'Senang' : existing.mood_score <= 2 ? 'Stres' : 'Tenang');
    setEnergy(existing.energy_score);
    setStress(existing.stress_score);
    setSleep(existing.sleep_hours ?? 7);
    setNote(existing.note ?? '');
    if (existingActivities.length > 0) {
      setSelectedCategories(existingActivities.map((item) => item.category));
      setIntensity(existingActivities[0].intensity);
      setDuration(existingActivities[0].duration_minutes?.toString() ?? '');
    }
    const existingLifestyle = lifestyles.find((item) => item.log_date === date);
    setSleepQuality(existingLifestyle?.sleep_quality ?? null);
    setScreenMinutes(existingLifestyle?.screen_before_bed_minutes?.toString() ?? '');
    setCaffeine(existingLifestyle?.caffeine_cups?.toString() ?? '');
  }, [checkins, activities, lifestyles, date]);

  async function submitCheckin() {
    await perform(async () => {
      const result = await apiRequest<{ analysis: { status: string; insight?: { summary?: string } | null } }>('/checkins', {
        method: 'POST',
        body: JSON.stringify({
          checkin_date: date,
          mood_score: mood,
          energy_score: energy,
          stress_score: stress,
          note: note || null,
          activities: selectedCategories.map((category) => ({
            category,
            intensity,
            duration_minutes: duration ? Number(duration) : null,
          })),
          lifestyle: {
            sleep_hours: sleep,
            sleep_quality: sleepQuality,
            screen_before_bed_minutes: screenMinutes ? Number(screenMinutes) : null,
            caffeine_cups: caffeine ? Number(caffeine) : null,
          },
        }),
      });
      setLatestInsight(result.analysis.insight?.summary ?? null);
      setAnalysisMessage(result.analysis.status === 'completed'
        ? 'Analisis wellbeing berhasil diperbarui.'
        : 'Catatan harian tersimpan. Analisis sedang diproses dan akan muncul di ringkasan.');
      await refresh();
      setNote('');
      setStep(0);
    }, 'Check-in berhasil disimpan.');
  }

  function nextCheckinStep() {
    if (step === 3 && selectedCategories.length === 0) {
      setCheckinValidation('Pilih setidaknya satu aktivitas.');
      return;
    }
    setCheckinValidation('');
    setStep((current) => Math.min(current + 1, 6));
  }

  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await perform(async () => {
      await apiRequest('/activities', {
        method: 'POST',
        body: JSON.stringify({
          activity_date: String(formData.get('activity_date')),
          category: String(formData.get('activity_category')),
          intensity: Number(formData.get('activity_intensity')),
          duration_minutes: formData.get('activity_duration') ? Number(formData.get('activity_duration')) : null,
        }),
      });
      await refresh();
      if (mode === 'journal') await loadJournal();
    }, 'Aktivitas tersimpan.');
  }

  async function submitLifestyle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await perform(async () => {
      const body = JSON.stringify({
        ...(editingLifestyle ? {} : { log_date: String(formData.get('log_date')) }),
        sleep_hours: Number(formData.get('sleep_hours')),
        sleep_quality: Number(formData.get('sleep_quality')),
        screen_before_bed_minutes: formData.get('screen_before_bed_minutes') ? Number(formData.get('screen_before_bed_minutes')) : null,
        caffeine_cups: formData.get('caffeine_cups') ? Number(formData.get('caffeine_cups')) : null,
      });
      await apiRequest(editingLifestyle ? `/lifestyle/${editingLifestyle.id}` : '/lifestyle', {
        method: editingLifestyle ? 'PATCH' : 'POST',
        body,
      });
      setEditingLifestyle(null);
      await refresh();
      if (mode === 'journal') await loadJournal();
    }, 'Catatan gaya hidup tersimpan.');
  }

  return (
    <div className="w-full">
      <section className={`${panelClass} ${mode === 'journal' ? 'hidden' : ''} !overflow-visible !border-0 !bg-transparent !p-0 !shadow-none`}>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Catatan Kondisi Harian · Pencatatan</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-black sm:text-[38px]">Bagaimana perasaanmu?</h1></div><div className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs tracking-wide text-[#52627A]">{new Date(`${date}T12:00:00`).toLocaleDateString('id-ID',{weekday:'long',month:'short',day:'2-digit'})}</div></header>
        {analysisMessage && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p>{analysisMessage}</p>{latestInsight && <p className="mt-2 font-medium">{latestInsight}</p>}</div>}
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#DCE4EF] bg-white px-5 py-3"><div><p className="text-sm font-bold text-[#15121D]">Catatan Kondisi Harian</p><p className="mt-0.5 text-[11px] text-[#64748B]">Luangkan waktu sejenak untuk memahami perasaanmu hari ini.</p></div><span className="rounded-full bg-[#F2EEFF] px-3 py-1.5 text-[11px] font-semibold text-[#4F319C]">Langkah 1 dari 2</span></div>
        <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-[#E9E6F0]"><div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#6641B5] to-[#432486]" /></div>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,.9fr)]">
          <section className="rounded-[30px] border border-[#DCE4EF] bg-white p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-black">Pilih karakter suasana hatimu</h2>
              <span className="text-xs text-[#64748B]">Langkah 1 dari 2</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {moodOptions.map(({ label, score, tile, character }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={selectedMood === label}
                  onClick={() => { setSelectedMood(label); setMood(score); }}
                  className={`flex min-h-[118px] flex-col items-center justify-center gap-2 rounded-[21px] border-2 transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5533A5] focus-visible:ring-offset-2 ${selectedMood === label ? 'border-[#5533A5] bg-[#F4EEFF]' : `${tile} border-transparent`}`}
                >
                  <MoodBlobCharacter variant={character} className="h-12 w-12 object-contain" />
                  <span className="text-sm font-semibold text-[#201B2A]">{label}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_16px_rgba(15,23,42,0.08)] sm:p-7"><div className="flex items-center justify-between gap-2"><h2 className="font-bold text-[#111827]"><span className="mr-2 text-[#A78BFA]">●</span>Dipilih: <span className="text-[#5533A5]">{selectedMood}</span></h2><span className="text-xs text-[#64748B]">Langkah 2 dari 2</span></div><div className="mt-5 grid grid-cols-2 gap-4"><label className="text-[11px] font-bold tracking-wide text-black">ENERGI <span className="float-right text-[#5533A5]">{energy}/5</span><input aria-label="Energi" className="mt-2 block w-full accent-[#5533A5]" type="range" min="1" max="5" value={energy} onChange={(event)=>setEnergy(Number(event.target.value))}/></label><label className="text-[11px] font-bold tracking-wide text-black">STRES <span className="float-right text-amber-700">{stress}/5</span><input aria-label="Stres" className="mt-2 block w-full accent-[#D97706]" type="range" min="1" max="5" value={stress} onChange={(event)=>setStress(Number(event.target.value))}/></label></div><label className="mt-5 block text-sm font-bold text-[#111827]">Durasi tidur <span className="float-right rounded-full bg-[#F3EDFF] px-3 py-1 text-xs font-semibold text-[#5533A5]">{sleep} jam</span><input aria-label="Durasi tidur" className="mt-2 block w-full accent-[#5533A5]" type="range" min="0" max="12" step="0.5" value={sleep} onChange={(event)=>setSleep(Number(event.target.value))}/></label><fieldset className="mt-5"><legend className="text-sm font-bold text-[#111827]">Aktivitas harian</legend><div className="mt-2 flex flex-wrap gap-2">{categories.filter((a)=>a!=='homework').map((activity)=><button type="button" key={activity} aria-pressed={selectedCategories.includes(activity)} onClick={()=>setSelectedCategories((current)=>current.includes(activity)?current.filter((item)=>item!==activity):[...current,activity])} className={`rounded-full border px-3.5 py-2 text-xs font-semibold capitalize ${selectedCategories.includes(activity)?'border-[#5533A5] bg-[#5533A5] text-white':'border-[#E2E8F0] bg-[#F8FAFC] text-[#52627A]'}`}>{categoryLabels[activity]??activity}</button>)}</div>{checkinValidation&&<p role="alert" className="mt-2 text-xs text-red-700">{checkinValidation}</p>}</fieldset><label className="mt-5 block text-sm font-bold text-[#111827]">Refleksi singkat<textarea className="mt-2 min-h-[68px] w-full rounded-[20px] border border-[#DCE4EF] bg-[#F8FAFC] p-3.5 text-sm font-normal outline-none placeholder:text-[#718096] focus:border-[#8062C2]" placeholder="Aktivitas atau istirahat apa yang memengaruhi suasana hatimu hari ini?" maxLength={500} value={note} onChange={(event)=>setNote(event.target.value)}/></label><div className="mt-4 rounded-[20px] border border-[#DCE4EF] bg-[#F8FAFC] p-4"><p className="text-[10px] font-bold tracking-wide text-[#5533A5]">RINGKASAN CATATAN</p><p className="mt-1 text-xs leading-5 text-[#52627A]">Suasana hati: {selectedMood} · Energi {energy}/5 · Stres {stress}/5 · Tidur {sleep} jam · {selectedCategories.map((c)=>categoryLabels[c]??c).join(', ')||'Belum ada aktivitas dipilih'}.</p></div><button type="button" onClick={()=>void submitCheckin()} disabled={busy||selectedCategories.length===0} className="mt-4 w-full rounded-full bg-gradient-to-r from-[#5533A5] to-[#29006B] py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50">{busy?'Menyimpan…':'Simpan Catatan Harian'}</button></section>
        </div>
      </section>

      <div className={`space-y-6 ${mode === 'check-in' ? 'hidden' : ''}`}>
        <section className={journalPanelClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">Riwayat check-in</h2>
              <p className="mt-1 text-sm text-[#64748B]">Catatan pribadi, hanya dapat dilihat oleh Anda.</p>
            </div>
            <select
              aria-label="Rentang riwayat"
              className={`${journalInputClass} !mt-0 w-auto`}
              value={journalRange}
              onChange={(event) => { setJournalRange(event.target.value as '7' | '30' | 'custom'); setJournalPage(1); }}
            >
              <option value="7">7 hari terakhir</option>
              <option value="30">30 hari terakhir</option>
              <option value="custom">Rentang khusus</option>
            </select>
          </div>
          {journalRange === 'custom' && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Dari"><input className={journalInputClass} type="date" value={customFrom} max={customTo} onChange={(event) => { setCustomFrom(event.target.value); setJournalPage(1); }} /></Field>
              <Field label="Sampai"><input className={journalInputClass} type="date" value={customTo} min={customFrom} max={localDate()} onChange={(event) => { setCustomTo(event.target.value); setJournalPage(1); }} /></Field>
            </div>
          )}
          {journalError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-800">{journalError}</p>}
          {journalLoading && <p className="mt-3 text-sm text-[#64748B]">Memuat riwayat…</p>}
          <div className="mt-4 space-y-3">
            {!journalLoading && journalCheckins.length === 0 && <div className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-5 text-sm text-[#52627A]">
              <p>Belum ada catatan pada rentang ini.</p>
              <Link href="/check-in" className="mt-3 inline-block font-semibold text-[#4F319C] hover:underline">Mulai catatan kondisi harian →</Link>
            </div>}
            {journalCheckins.map((item) => (
              <article key={item.id} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-[#111827]">{item.checkin_date}</p>
                    <p className="mt-1 text-sm text-[#64748B]">Suasana hati {item.mood_score} · Energi {item.energy_score} · Stres {item.stress_score} · Tidur {item.sleep_hours ?? '—'} jam</p>
                    <div className="mt-2 flex flex-wrap gap-1.5" aria-label={`Aktivitas ${item.checkin_date}`}>
                      {journalActivities.filter((activity) => activity.activity_date === item.checkin_date).map((activity) => (
                        <span key={activity.id} className="rounded-full bg-[#F0E8FF] px-2.5 py-1 text-[11px] font-medium capitalize text-[#4F319C]">
                          {categoryLabels[activity.category] ?? activity.category} · intensitas {activity.intensity}
                        </span>
                      ))}
                    </div>
                    {item.note && <p className="mt-3 text-sm leading-6 text-[#334155]">{item.note}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="text-sm font-semibold text-[#4F319C] hover:underline" onClick={() => setEditingCheckin(editingCheckin === item.id ? null : item.id)}>Edit</button>
                    <button type="button" className="text-sm font-semibold text-red-700 hover:underline" onClick={() => {
                      if (window.confirm(`Hapus check-in ${item.checkin_date}?`)) {
                        void perform(async () => {
                          await apiRequest<void>(`/checkins/${item.id}`, { method: 'DELETE' });
                          await refresh();
                          await loadJournal();
                        }, 'Check-in dihapus.');
                      }
                    }}>Hapus</button>
                  </div>
                </div>
                {editingCheckin === item.id && <CheckinEditor item={item} busy={busy} onCancel={() => setEditingCheckin(null)} onSave={(id, values) => void perform(async () => {
                  await apiRequest(`/checkins/${id}`, { method: 'PATCH', body: JSON.stringify(values) });
                  setEditingCheckin(null);
                  await refresh();
                  await loadJournal();
                }, 'Check-in diperbarui.')} />}
              </article>
            ))}
          </div>
          {journalPageCount > 1 && <div className="mt-4 flex items-center justify-between border-t border-[#E5EAF2] pt-4 text-sm">
            <button type="button" disabled={journalPage <= 1 || journalLoading} onClick={() => setJournalPage((page) => page - 1)} className="font-semibold text-[#4F319C] disabled:opacity-40">Sebelumnya</button>
            <span className="text-xs text-[#64748B]">Halaman {journalPage} dari {journalPageCount}</span>
            <button type="button" disabled={journalPage >= journalPageCount || journalLoading} onClick={() => setJournalPage((page) => page + 1)} className="font-semibold text-[#4F319C] disabled:opacity-40">Berikutnya</button>
          </div>}
        </section>

        <section className={journalPanelClass}>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">Log aktivitas</h2>
          <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submitActivity}>
            <Field label="Tanggal"><input className={journalInputClass} type="date" name="activity_date" defaultValue={localDate()} required /></Field>
            <Field label="Kategori"><select className={journalInputClass} name="activity_category">{categories.map((option) => <option key={option} value={option}>{categoryLabels[option]}</option>)}</select></Field>
            <Field label="Intensitas"><select className={journalInputClass} name="activity_intensity">{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
            <Field label="Durasi (menit)"><input className={journalInputClass} name="activity_duration" type="number" min="1" max="720" /></Field>
            <button className={`${journalButtonClass} sm:col-span-2`} disabled={busy}>Tambah aktivitas</button>
          </form>
          <div className="mt-4 space-y-2">
            {journalActivities.slice(0, 5).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] px-3 py-2 text-sm text-[#52627A]">
              <span>{item.activity_date} · {categoryLabels[item.category] ?? item.category} · intensitas {item.intensity}{item.duration_minutes ? ` · ${item.duration_minutes} menit` : ''}</span>
              <button type="button" className="font-semibold text-red-700 hover:underline" onClick={() => void perform(async () => {
                await apiRequest<void>(`/activities/${item.id}`, { method: 'DELETE' });
                await refresh();
                await loadJournal();
              }, 'Aktivitas dihapus.')}>Hapus</button>
            </div>)}
          </div>
        </section>

        <section className={journalPanelClass}>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">Log gaya hidup</h2>
          <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submitLifestyle}>
            {!editingLifestyle && <Field label="Tanggal"><input className={journalInputClass} type="date" name="log_date" defaultValue={localDate()} required /></Field>}
            <Field label="Jam tidur (kelipatan 0,5)"><input className={journalInputClass} type="number" name="sleep_hours" min="0" max="12" step="0.5" defaultValue={editingLifestyle?.sleep_hours ?? 7} required /></Field>
            <Field label="Kualitas tidur"><select className={journalInputClass} name="sleep_quality" defaultValue={editingLifestyle?.sleep_quality ?? 3}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
            <Field label="Screen sebelum tidur (menit)"><input className={journalInputClass} type="number" name="screen_before_bed_minutes" min="0" max="600" defaultValue={editingLifestyle?.screen_before_bed_minutes ?? ''} /></Field>
            <Field label="Kafein (cangkir)"><input className={journalInputClass} type="number" name="caffeine_cups" min="0" max="10" defaultValue={editingLifestyle?.caffeine_cups ?? ''} /></Field>
            <button className={`${journalButtonClass} sm:col-span-2`} disabled={busy}>{editingLifestyle ? 'Simpan perubahan gaya hidup' : 'Tambah log gaya hidup'}</button>
            {editingLifestyle && <button type="button" className="sm:col-span-2 text-sm font-semibold text-[#4F319C] hover:underline" onClick={() => setEditingLifestyle(null)}>Batal edit</button>}
          </form>
          <div className="mt-4 space-y-2">
            {journalLifestyles.slice(0, 5).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] px-3 py-2 text-sm text-[#52627A]">
              <span>{item.log_date} · tidur {item.sleep_hours} jam · kualitas {item.sleep_quality ?? '—'}</span>
              <button type="button" className="font-semibold text-[#4F319C] hover:underline" onClick={() => setEditingLifestyle(item)}>Edit</button>
            </div>)}
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium">{label}{children}</label>;
}

function ScoreField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <Field label={`${label} (1–5)`}><select className={inputClass} value={value} onChange={(event) => onChange(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>;
}

function InsightWorkspace({
  insights, checkins, selectedInsight, setSelectedInsight, busy, perform, refresh,
}: {
  insights: Insight[];
  checkins: Checkin[];
  selectedInsight: InsightDetail | null;
  setSelectedInsight: (value: InsightDetail | null) => void;
  busy: boolean;
  perform: (action: () => Promise<void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const latest = insights[0] ?? null;
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const chartDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + index);
    return day;
  });
  const chartBars = chartDays.map((day: Date) => {
    const key = localDate(day);
    const checkin = checkins.find((item) => item.checkin_date === key);
    return {
      label: dayNames[day.getDay()],
      value: checkin ? checkin.mood_score : 0,
    };
  });
  const loggedMoodValues = chartBars.map((b) => b.value).filter((v) => v > 0);
  const moodAverage = loggedMoodValues.length ? (loggedMoodValues.reduce((a, b) => a + b, 0) / loggedMoodValues.length).toFixed(1) : '—';
  const metricValue = checkins.length ? (checkins.reduce((total, item) => total + item.mood_score, 0) / checkins.length).toFixed(1) : '—';
  const severity = latest?.severity ?? 'moderate';
  
  // Cast latest to any or add a local check to fix the TS error if I can't update the type definition easily
  const explanation = (latest as any)?.explanation || latest?.summary || '';

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Analisis · Data dasar personal</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-black">Wawasan Pola</h1></div>
        <div className="flex items-center gap-3"><span className="rounded-full bg-[#F3EDFF] px-4 py-2 text-xs font-semibold text-[#351477]">Data dasar aktif · n = {latest?.sample_size ?? insights.length ?? 0}</span><button className="rounded-full bg-[#4F319C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3E267F]" disabled={busy} onClick={() => void perform(async () => { await apiRequest('/analysis/run', { method: 'POST', body: JSON.stringify({}) }); await refresh(); }, 'Analisis selesai.')}>{busy ? 'Menganalisis…' : 'Jalankan analisis'}</button></div>
      </header>
      <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-r from-[#5130A1] to-[#26005F] p-7 text-white shadow-lg sm:p-8"><div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-wider"><span className="rounded-full bg-white/15 px-3 py-1.5">✧ Ringkasan Pola AI</span><span className="font-mono normal-case">{latest ? `${latest.period.start} – ${latest.period.end}` : 'Pola kesejahteraan personal'}</span>{latest && <span className="font-mono normal-case">n = {latest.sample_size}</span>}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-6"><div className="max-w-3xl"><h2 className="text-2xl font-bold leading-tight sm:text-[30px]">{latest?.summary ?? 'Pola kesejahteraanmu akan muncul di sini.'}</h2><p className="mt-4 max-w-3xl text-sm leading-6 text-white/85">{explanation || 'Catat kondisi harian secara rutin untuk menyusun data dasar personal dan menemukan tren yang bermakna.'}</p></div><div className="min-w-[165px] rounded-[24px] border border-white/20 bg-white/10 px-6 py-5"><p className="text-[10px] font-semibold uppercase tracking-wide text-white/80">Data dasar personal</p><p className="mt-1 text-4xl font-bold">{metricValue}</p><p className="mt-1 text-xs text-white/80">{latest?.insight_type.replaceAll('_',' ') ?? 'Menyusun data dasar'}</p></div></div></section>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,.9fr)]">
        <section className="rounded-[26px] border border-[#DCE4EF] bg-[#F8FAFC] p-6 sm:p-7">
          <header className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-black">Tren Suasana Hati Mingguan</h2>
              <p className="mt-1 text-xs text-[#64748B]">Skor catatan 7 hari dibandingkan data dasar personal ({metricValue})</p>
            </div>
            <span className="text-xs font-mono text-[#4F319C]">Rata-rata {moodAverage}</span>
          </header>
          <div className="mt-7 flex h-44 items-end justify-between gap-3 border-b border-[#DCE4EF] px-2">
            {chartBars.map((bar) => (
              <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-[10px] text-[#64748B]">{bar.value > 0 ? bar.value : '—'}</span>
                <div
                  className={`w-8 rounded-full ${bar.value === 0 ? 'bg-[#E2E8F0]' : bar.value >= 4 ? 'bg-[#FFD84E]' : bar.value === 3 ? 'bg-[#A78BFA]' : 'bg-[#FB923C]'}`}
                  style={{ height: bar.value > 0 ? `${bar.value * 19}px` : '10px' }}
                />
                <span className="pb-1 text-[10px] font-semibold text-[#64748B]">{bar.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-5 text-[11px] text-[#64748B]">
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#A78BFA]" />Tenang / Biasa saja</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#FFD84E]" />Senang / Gembira</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#FB923C]" />Cemas / Stres</span>
          </div>
        </section>
        <section className="flex min-h-[300px] flex-col rounded-[26px] border border-[#FB923C] bg-[#FFF0E7] p-6 sm:p-7"><header className="flex items-center justify-between gap-3"><h2 className="font-bold text-[#44220B]"><span className="mr-2 text-amber-700">⚠</span>{severity==='high'?'Risiko kelelahan':'Sinyal kesejahteraan'}</h2><span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-amber-800">{latest?.severity === 'high' ? 'TINGGI' : latest?.severity === 'moderate' ? 'SEDANG' : latest?.severity === 'low' ? 'RENDAH' : 'POLA'}</span></header><p className="mt-8 flex-1 text-sm leading-6 text-[#542D15]">{latest?.summary ?? (insights.length===0?'Belum ada peringatan pola. Terus catat kondisi harian agar perubahan terhadap data dasarmu dapat dikenali.':'Catatan terbarumu sedang dibandingkan dengan data dasar personal.')}</p><div className="flex flex-wrap items-center justify-between gap-3"><button className="rounded-full bg-[#A34B00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#853E00]" onClick={()=>latest&&void perform(async()=>{const detail=await apiRequest<InsightDetail>(`/insights/${latest.id}`);setSelectedInsight(detail);},'Detail insight berhasil dimuat.')}>{latest?'Lihat insight':'Susun data dasar'}</button><span className="text-[11px] text-[#9A4A00]">Berdasarkan pengamatan, bukan diagnosis</span></div></section>
      </div>
      {insights.length>0&&<section className="rounded-[26px] border border-[#DCE4EF] bg-white p-6"><h2 className="text-lg font-bold">Riwayat pola personal</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{insights.map((item)=><button key={item.id} className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFC] p-4 text-left hover:border-[#A78BFA]" onClick={()=>void perform(async()=>{const detail=await apiRequest<InsightDetail>(`/insights/${item.id}`);setSelectedInsight(detail);})}><div className="flex justify-between gap-2"><strong className="capitalize">{item.insight_type.replaceAll('_',' ')}</strong><span className="text-xs uppercase text-[#64748B]">{item.severity === 'high' ? 'tinggi' : item.severity === 'moderate' ? 'sedang' : item.severity === 'low' ? 'rendah' : item.severity}</span></div><p className="mt-2 text-sm text-[#52627A]">{item.summary}</p><p className="mt-2 text-xs text-[#64748B]">{item.period.start} – {item.period.end} · {item.sample_size} catatan</p></button>)}</div>{selectedInsight&&<div className="mt-5 rounded-2xl bg-[#F7F4FB] p-5"><h3 className="font-bold">Detail insight</h3><p className="mt-2 text-sm leading-6">{selectedInsight.explanation||selectedInsight.summary}</p><p className="mt-3 text-xs text-[#64748B]">{selectedInsight.disclaimer}</p>{selectedInsight.recommendations.map(item=><article key={item.recommendation_type} className="mt-3 rounded-xl bg-white p-4"><h4 className="font-semibold">{item.title}</h4><p className="mt-1 text-sm text-[#52627A]">{item.description}</p><button className="mt-3 text-sm font-semibold text-[#4F319C]" disabled={busy} onClick={()=>void perform(async()=>{await apiRequest('/recovery/plans',{method:'POST',body:JSON.stringify({insight_id:selectedInsight.id,recommendation_type:item.recommendation_type})});await refresh();},'Rekomendasi ditambahkan ke rencana pemulihan.')}>Buat rencana pemulihan</button></article>)}</div>}</section>}
    </div>
  );
}

function WarningWorkspace({
  warnings, busy, perform, refresh,
}: {
  warnings: Warning[];
  busy: boolean;
  perform: (action: () => Promise<void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const [status, setStatus] = useState<'all' | Warning['status']>('active');
  const visibleWarnings = status === 'all' ? warnings : warnings.filter((warning) => warning.status === status);
  const metricLabels: Record<string, string> = {
    mood_score: 'Suasana hati',
    energy_score: 'Energi',
    stress_score: 'Stres',
    sleep_hours: 'Durasi tidur',
    sleep_quality: 'Kualitas tidur',
    screen_before_bed_minutes: 'Durasi penggunaan layar sebelum tidur',
    caffeine_cups: 'Konsumsi kafein',
  };
  const severityLabels: Record<Warning['severity'], string> = { watch: 'Pantau', alert: 'Peringatan' };
  const statusLabels: Record<Warning['status'], string> = {
    active: 'Aktif',
    acknowledged: 'Sudah dilihat',
    resolved: 'Selesai',
  };

  return (
    <section className={journalPanelClass}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">Pengingat Dini</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">Perubahan pola disajikan bersama data pendukung pribadi, tanpa label diagnosis.</p>
        </div>
        <label className="min-w-[180px] text-xs font-semibold text-[#334155]">
          Status
          <select className={journalInputClass} value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="active">Aktif</option>
            <option value="acknowledged">Sudah dilihat</option>
            <option value="resolved">Selesai</option>
            <option value="all">Semua</option>
          </select>
        </label>
      </header>

      <div className="mt-6 space-y-3">
        {visibleWarnings.map((warning) => (
          <article key={warning.id} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold capitalize text-[#111827]">{metricLabels[warning.metric] ?? warning.metric.replaceAll('_', ' ')}</h2>
              <div className="flex gap-2 text-[10px] font-semibold uppercase">
                <span className={`rounded-full px-3 py-1 ${warning.severity === 'alert' ? 'bg-[#FFF1E8] text-[#B45309]' : 'bg-[#FFF7D6] text-[#795900]'}`}>{severityLabels[warning.severity]}</span>
                <span className="rounded-full bg-[#F0E8FF] px-3 py-1 text-[#4F319C]">{statusLabels[warning.status]}</span>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#475569]">{warning.evidence_text}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div><dt className="text-[#64748B]">Rentang</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.window.start} – {warning.window.end}</dd></div>
              <div><dt className="text-[#64748B]">Baseline</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.baseline_value}</dd></div>
              <div><dt className="text-[#64748B]">Rentang personal</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.band[0]} – {warning.band[1]}</dd></div>
              <div><dt className="text-[#64748B]">Nilai terkini</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.current_value} · {warning.consecutive_days} hari deviasi</dd></div>
            </dl>
            {warning.status === 'active' && (
              <button
                type="button"
                disabled={busy}
                className="mt-4 text-sm font-semibold text-[#4F319C] hover:underline disabled:opacity-50"
                onClick={() => void perform(async () => {
                  await apiRequest(`/warnings/${warning.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'acknowledged' }) });
                  await refresh();
                }, 'Pengingat ditandai sudah dilihat.')}
              >
                Tandai sudah dilihat
              </button>
            )}
          </article>
        ))}
        {visibleWarnings.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-5 text-sm leading-6 text-[#64748B]">
            {status === 'active' ? 'Tidak ada pengingat aktif. Pengingat hanya ditampilkan jika pola dan jumlah data memenuhi kriteria.' : 'Tidak ada pengingat dengan status ini.'}
          </p>
        )}
      </div>
      <p className="mt-5 text-xs leading-5 text-[#64748B]">Informasi ini menggambarkan pola catatan, bukan diagnosis atau keadaan darurat.</p>
    </section>
  );
}

function RecoveryWorkspace({
  plans, recommendations, latestInsight, busy, perform, refresh,
}: {
  plans: RecoveryPlan[];
  recommendations: Recommendation[];
  latestInsight: Insight | null;
  busy: boolean;
  perform: (action: () => Promise<void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const [feedbackPlan, setFeedbackPlan] = useState<string | null>(null);
  const [rating, setRating] = useState(4);
  const activePlan = plans.find((plan) => ['in_progress', 'completed'].includes(plan.status));
  const completedCount = plans.filter((plan) => plan.status === 'completed').length;
  const topRecommendations = recommendations.slice(0, 3);
  const ratingText = (value: number) => value <= 2 ? 'worse' : value >= 4 ? 'better' : 'same';
  const planStatusLabels: Record<string, string> = {
    selected: 'Dipilih',
    in_progress: 'Sedang berjalan',
    completed: 'Selesai',
    skipped: 'Dilewati',
    expired: 'Kedaluwarsa',
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Rekomendasi dan Evaluasi</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-black">Rencana Pemulihan Adaptif</h1></div><span className="rounded-full bg-[#F3EDFF] px-4 py-2 text-xs font-mono font-semibold text-[#351477]">Berlaku 72 jam</span></header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(330px,.9fr)]">
        <section>
          <header className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-black">3 Saran Personal Teratas</h2><span className="text-xs text-[#64748B]">{completedCount} dari {Math.min(topRecommendations.length,3)} selesai</span></header>
          {!latestInsight && <p className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Jalankan analisis pola terlebih dahulu untuk mendapatkan saran pemulihan personal.</p>}
          <div className="space-y-4">
            {topRecommendations.map((item,index)=>{
              const plan=plans.find((entry)=>entry.recommendation_type===item.recommendation_type);
              const done=plan?.status==='completed';
              const selected=plan?.status==='selected'||plan?.status==='in_progress';
              return <article key={item.recommendation_type} className={`rounded-[24px] border-2 p-5 transition ${selected||done?'border-[#A78BFA] bg-[#F4EEFF]':'border-[#DCE4EF] bg-[#F8FAFC]'}`}><div className="flex items-center gap-4"><button type="button" aria-label={plan?'Tindakan sudah ada di rencanamu':'Tambahkan tindakan ke rencana pemulihan'} disabled={busy||!latestInsight||Boolean(plan)} onClick={()=>void perform(async()=>{await apiRequest('/recovery/plans',{method:'POST',body:JSON.stringify({insight_id:latestInsight?.id,recommendation_type:item.recommendation_type})});await refresh();},'Rencana pemulihan berhasil dibuat.')} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-lg font-bold ${plan?'border-[#5533A5] bg-[#5533A5] text-white':'border-[#CBD5E1] bg-white text-transparent'} disabled:cursor-not-allowed`}>{done?'✓':selected?'✓':'✓'}</button><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-[#52627A]">#{index+1} · {index===0?'Skor personal tertinggi':index===1?'Mengurangi stres':'Persiapan tidur'}</p><h3 className="mt-1 text-lg font-bold leading-tight text-black">{item.title}</h3>{item.description&&<p className="mt-1 text-xs text-[#64748B]">{item.description}</p>}</div><span className="shrink-0 text-right text-[10px] font-mono text-[#351477]">{item.duration_minutes?`${item.duration_minutes} menit`:item.reason??(index===0?'+40% fokus':'')}</span></div>{plan&&<div className="mt-3 flex flex-wrap gap-3 border-t border-[#D8C8F5] pt-3 text-xs">{plan.status==='selected'&&<button type="button" disabled={busy} onClick={()=>void perform(async()=>{await apiRequest(`/recovery/plans/${plan.id}`,{method:'PATCH',body:JSON.stringify({status:'in_progress'})});await refresh();},'Rencana pemulihan dimulai.')} className="font-semibold text-[#4F319C]">Mulai tindakan</button>}{['selected','in_progress'].includes(plan.status)&&<button type="button" disabled={busy} onClick={()=>void perform(async()=>{await apiRequest(`/recovery/plans/${plan.id}`,{method:'PATCH',body:JSON.stringify({status:'completed'})});await refresh();},'Rencana pemulihan selesai.')} className="font-semibold text-emerald-700">Tandai selesai</button>}{plan.status==='completed'&&<span className="font-semibold text-emerald-700">Selesai</span>}</div>}</article>;
            })}
            {topRecommendations.length===0&&<div className="rounded-[24px] border border-dashed border-[#CBD5E1] bg-white p-6 text-sm text-[#64748B]">Belum ada tindakan personal yang tersedia. Catat kondisi harian dan jalankan analisis pola untuk mendapatkan rekomendasi.</div>}
          </div>
          {plans.filter((plan)=>plan.status==='selected'||plan.status==='in_progress').map((plan)=><button key={plan.id} type="button" className="mt-3 text-xs font-semibold text-red-700" disabled={busy} onClick={()=>void perform(async()=>{await apiRequest(`/recovery/plans/${plan.id}`,{method:'PATCH',body:JSON.stringify({status:'skipped'})});await refresh();},'Rencana pemulihan dilewati.')}>Lewati {plan.title}</button>)}
        </section>
        <section className="rounded-[28px] border border-[#DCE4EF] bg-[#F8FAFC] p-6"><header className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-black">Bagaimana perasaanmu sekarang?</h2><span className="text-[10px] font-bold tracking-wider text-[#4F319C]">EVALUASI</span></header><p className="mt-1 text-xs text-[#64748B]">Nilai kesejahteraanmu setelah mencoba suatu tindakan.</p><div className="mt-5 grid grid-cols-5 gap-2">{[1,2,3,4,5].map((n)=><button type="button" key={n} aria-pressed={rating===n} onClick={()=>setRating(n)} className={`h-11 rounded-full border text-xs font-semibold transition ${rating===n?'border-[#5533A5] bg-[#5533A5] text-white':'border-[#DCE4EF] bg-white text-[#111827] hover:border-[#A78BFA]'}`}>{n}</button>)}</div><button type="button" disabled={busy||!activePlan} onClick={()=>activePlan&&void perform(async()=>{await apiRequest(`/recovery/plans/${activePlan.id}/feedback`,{method:'POST',body:JSON.stringify({helpful:rating>=3,condition_change:ratingText(rating),effort_level:rating<=2?3:rating===3?2:1,note:null})});await refresh();},'Masukan berhasil dikirim.')} className="mt-6 w-full rounded-full bg-gradient-to-r from-[#5533A5] to-[#29006B] py-3.5 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">{busy?'Mengirim…':'Kirim masukan'}</button>{activePlan?<p className="mt-3 text-center text-xs text-[#64748B]">Evaluasi: {activePlan.title}</p>:<p className="mt-3 text-center text-xs text-[#64748B]">Mulai atau selesaikan tindakan untuk mengirim masukan.</p>}</section>
      </div>
      {plans.length>0&&<section className="rounded-[24px] border border-[#DCE4EF] bg-white p-5"><h2 className="font-bold">Riwayat rencana</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{plans.map((plan)=><article key={plan.id} className="rounded-2xl bg-[#F8FAFC] p-4"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold">{plan.title}</h3><span className="rounded-full bg-[#F3EDFF] px-2.5 py-1 text-[10px] capitalize text-[#351477]">{planStatusLabels[plan.status] ?? plan.status.replaceAll('_',' ')}</span></div><p className="mt-2 text-xs text-[#64748B]">{plan.description}</p>{plan.expires_at&&<p className="mt-2 text-[10px] text-[#64748B]">Berlaku hingga {new Date(plan.expires_at).toLocaleString('id-ID')}</p>}</article>)}</div></section>}
    </div>
  );
}

function ReflectionWorkspace({
  reflections, busy, perform, refresh,
}: {
  reflections: Reflection[];
  busy: boolean;
  perform: (action: () => Promise<void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  return (
    <section className={journalPanelClass}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">Refleksi mingguan</h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">Ringkasan berbasis catatan dan kebiasaan mingguanmu.</p>
        </div>
        <button type="button" className={journalButtonClass} disabled={busy} onClick={() => void perform(async () => {
          await apiRequest('/reflections/weekly/generate', { method: 'POST', body: JSON.stringify({}) });
          await refresh();
        }, 'Refleksi minggu ini berhasil dibuat.')}>{busy ? 'Membuat…' : 'Buat refleksi minggu ini'}</button>
      </div>
      <div className="mt-6 space-y-4">
        {reflections.map((reflection) => (
          <article key={reflection.week_start} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-5 sm:p-6">
            <p className="inline-flex rounded-full bg-[#F0E8FF] px-3 py-1.5 text-xs font-semibold text-[#4F319C]">Minggu mulai {reflection.week_start}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Object.entries(reflection.summary).map(([key, value]) => (
                <div key={key} className="rounded-xl border border-[#E5EAF2] bg-white p-3">
                  <p className="text-xs capitalize text-[#64748B]">{key.replaceAll('_', ' ')}</p>
                  <p className="mt-1 font-semibold text-[#1F2937]">{value === null ? '—' : String(value)}</p>
                </div>
              ))}
            </div>
            <h2 className="mt-5 font-display font-bold text-[#111827]">Pertanyaan refleksi</h2>
            <ul className="mt-2 list-inside list-disc space-y-2 text-sm leading-6 text-[#475569]">
              {reflection.reflection_questions.map((question) => <li key={question}>{question}</li>)}
            </ul>
          </article>
        ))}
        {reflections.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-5 text-sm leading-6 text-[#64748B]">
            Belum ada refleksi tersimpan. Pilih “Buat refleksi minggu ini”.
          </p>
        )}
      </div>
    </section>
  );
}

