'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import AdminWorkspace from '../admin/AdminWorkspace';
import BrandLogo from '../shared/BrandLogo';
import MindiveLoadingScreen, { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';
import MoodBlobCharacter, {
  AVATAR_CHARACTER_OPTIONS,
  AvatarCharacterPicker,
  resolveAvatarCharacter,
  type MoodCharacterVariant,
} from '../shared/MoodBlobCharacter';
import CompanionWorkspace, { FloatingCompanion } from './CompanionWorkspace';
import DashboardOverview from './DashboardOverview';
import OnboardingWorkspace from './OnboardingWorkspace';
import SettingsWorkspace from './SettingsWorkspace';
import {
  WorkspaceIcon,
  workspaceNavigation,
  type WorkspaceView,
} from './WorkspaceLoadingShell';

export type { WorkspaceView };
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
  base_score?: number;
  effective_score?: number;
  demoted?: boolean;
};
type BaselineItem = {
  metric: string;
  window_days: number;
  sample_size: number;
  center_value: number;
  mad: number;
  band_lower: number;
  band_upper: number;
  status: 'provisional' | 'active';
  computed_at: string;
};
type BaselineResponse = {
  coverage: {
    sample_size: number;
    required_for_active: number;
    status: string;
  };
  items: BaselineItem[];
};
type RecoveryFeedbackItem = {
  id: string;
  recovery_plan_id: string;
  helpful: boolean;
  condition_change: 'better' | 'same' | 'worse';
  effort_level: number | null;
  note: string | null;
  created_at: string;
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
  base_score?: number;
  effective_score?: number;
  status: string;
  selected_at?: string | null;
  completed_at?: string | null;
  expires_at: string | null;
  created_at?: string;
  feedback_count?: number;
  feedback?: RecoveryFeedbackItem[];
};
type Reflection = {
  week_start: string;
  summary: Record<string, number | string | boolean | null>;
  reflection_questions: string[];
  notes?: Record<string, string>;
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
type RecommendationResponse = {
  items: Recommendation[];
  personalization_applied?: boolean;
};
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
  const [avatarCharacter, setAvatarCharacter] = useState<MoodCharacterVariant>('calm');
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
            avatar_character: avatarCharacter,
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
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-2.5 w-fit rounded-full focus:outline-none focus:ring-2 focus:ring-[#4F319C]">
                <BrandLogo className="h-10 w-10 object-contain" />
                <span className="font-bold text-lg text-[#21005E]">MinDive</span>
              </Link>
            </div>

            <div className="flex flex-col items-center text-center my-auto py-6">
              <MoodBlobCharacter
                variant={mode === 'login' ? 'happy' : avatarCharacter}
                alt={mode === 'login' ? 'Karakter Mood Blob kuning yang ceria' : `Karakter profil ${AVATAR_CHARACTER_OPTIONS.find((item) => item.variant === avatarCharacter)?.label ?? ''}`}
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
                    <svg aria-hidden="true" className="absolute left-4 h-4 w-4 text-[#505F76]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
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

              {mode === 'register' && (
                <div>
                  <p className="mb-1.5 text-xs font-bold text-black">Pilih Karakter Profilmu</p>
                  <AvatarCharacterPicker
                    value={avatarCharacter}
                    onChange={setAvatarCharacter}
                    compact
                  />
                </div>
              )}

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

function cleanAiText(text: string): string {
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

export default function WorkspaceApp({ view }: { view: WorkspaceView }) {
  const router = useRouter();
  const [session, setSession] = useState<ApiSession | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewInitialized, setPreviewInitialized] = useState(false);
  const [range, setRange] = useState<'7' | '14' | '30'>('7');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rangeLoading, setRangeLoading] = useState(false);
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
  const [personalizationApplied, setPersonalizationApplied] = useState(false);
  const [baselines, setBaselines] = useState<BaselineItem[]>([]);
  const [baselineCoverage, setBaselineCoverage] = useState<BaselineResponse['coverage'] | null>(null);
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

  function completeOnboarding(displayName: string, avatarCharacter: MoodCharacterVariant) {
    if (!session) return;
    const updatedSession: ApiSession = {
      ...session,
      user: {
        ...session.user,
        display_name: displayName,
        avatar_character: avatarCharacter,
        onboarding_completed: true,
      },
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
        baselineData,
        meData,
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
        apiRequest<BaselineResponse>('/baselines'),
        apiRequest<{ display_name: string; avatar_character?: string }>('/me'),
      ]);
      const syncedSession: ApiSession = {
        ...currentSession,
        user: {
          ...currentSession.user,
          display_name: meData.display_name || currentSession.user.display_name,
          avatar_character: resolveAvatarCharacter(
            meData.avatar_character ?? currentSession.user.avatar_character
          ),
        },
      };
      saveApiSession(syncedSession);
      setSession(syncedSession);
      setSummary(dashboardData);
      setCheckins(checkinData.items);
      setActivities(activityData.items);
      setLifestyles(lifestyleData.items);
      setInsights(insightData.items);
      setWarnings(warningData.items);
      setRecommendations(recommendationData.items);
      setPersonalizationApplied(Boolean(recommendationData.personalization_applied));
      setPlans(planData.items);
      setReflections(reflectionData.items);
      setBaselines(baselineData.items);
      setBaselineCoverage(baselineData.coverage);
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

  async function perform(action: () => Promise<string | void>, successMessage?: string) {
    if (previewMode) {
      setNotice('Mode pratinjau: perubahan tidak disimpan.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const resultMessage = await action();
      const finalMessage = typeof resultMessage === 'string' && resultMessage ? resultMessage : successMessage;
      if (finalMessage) setNotice(finalMessage);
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

    setRangeLoading(true);
    setError('');
    try {
      setSummary(await apiRequest<DashboardSummary>(`/dashboard/summary?range=${nextRange}`));
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setRangeLoading(false);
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

  const isStandaloneView = view === 'login' || view === 'register' || view === 'onboarding';
  const isAdminRoute =
    view === 'admin' ||
    view === 'admin-users' ||
    view === 'admin-contents' ||
    view === 'admin-reports' ||
    view === 'admin-system';
  const isBootLoading = !previewInitialized || Boolean(redirectDestination);
  const bootMessage = redirectDestination
    ? 'Mengarahkan ke halaman yang sesuai…'
    : 'Menyiapkan workspace…';
  const bootSubmessage = redirectDestination
    ? 'Sebentar lagi kamu sampai'
    : 'Memeriksa sesi dan ruang pribadimu';

  if (isStandaloneView || (!isBootLoading && !session)) {
    const standaloneContent: ReactNode = !isBootLoading ? (
      view === 'onboarding' && session ? (
        <OnboardingWorkspace
          initialName={session.user.display_name}
          initialAvatar={resolveAvatarCharacter(session.user.avatar_character)}
          onComplete={completeOnboarding}
        />
      ) : (
        <AuthPanel
          initialMode={view === 'register' ? 'register' : 'login'}
          onAuthenticated={(value) => void authenticate(value)}
        />
      )
    ) : null;

    return (
      <MindiveLoadingTransition
        loading={isBootLoading}
        fullScreen
        message={bootMessage}
        submessage={bootSubmessage}
      >
        {standaloneContent}
      </MindiveLoadingTransition>
    );
  }

  const showAdminNav = session ? session.user.role === 'admin' : isAdminRoute;
  const visibleNavItems = workspaceNavigation.filter((item) =>
    showAdminNav ? item.adminOnly : !item.adminOnly
  );
  const isSecondaryWorkspaceView =
    view === 'check-in' ||
    view === 'journal' ||
    view === 'insights' ||
    view === 'warnings' ||
    view === 'recovery' ||
    view === 'reflection';

  const sidebarAvatar = resolveAvatarCharacter(session?.user.avatar_character);
  const sidebarTile =
    AVATAR_CHARACTER_OPTIONS.find((item) => item.variant === sidebarAvatar)?.tile ?? 'bg-[#F0E8FF]';

  return (
    <main className="workspace-screen min-h-screen bg-[#FAF9FC] font-sans text-[#111827] lg:flex">
      <aside className="sticky top-0 hidden h-screen max-h-screen w-48 shrink-0 self-start flex-col justify-between overflow-y-auto border-r border-[#E2E8F0] bg-white p-4 lg:flex xl:w-64 xl:p-6">
        <div>
          <a href="/" className="mb-8 flex items-center gap-3 text-[#111827] no-underline">
            <BrandLogo className="h-10 w-10 shrink-0 object-contain" />
            <span>
              <span className="block font-display text-lg font-bold leading-tight">MinDive</span>
              <span className="text-[10px] text-[#64748B]">Wawasan Kesejahteraan</span>
            </span>
          </a>
          <nav aria-label="Workspace navigation" className="flex flex-col gap-2">
            {visibleNavItems.map((item) => {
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

        <div className="space-y-2.5 border-t border-[#ECE9F3] pt-4">
          <div className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-3">
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              className="flex w-full min-w-0 items-center gap-3 text-left focus:outline-none"
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${sidebarTile}`}>
                <MoodBlobCharacter variant={sidebarAvatar} className="h-8 w-8 object-contain" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-[#111827]">
                  {session ? session.user.display_name : 'MinDive'}
                </span>
                <span className="block text-[10px] text-[#64748B]">
                  {session ? (summary ? `Data dasar personal · ${summary.streak} hari beruntun` : 'Anggota MinDive') : 'Memeriksa sesi…'}
                </span>
              </span>
            </button>

            {session && (
              <div className="mt-2.5 border-t border-[#E5EAF2] pt-2.5">
                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#52627A] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{previewMode ? 'Keluar dari pratinjau' : 'Keluar'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 lg:px-7 lg:pb-8 lg:pt-7">
        <div className="mx-auto max-w-[1400px] space-y-5">
          <header className="mb-2 flex items-center justify-between lg:hidden">
            <a href="/" className="flex items-center gap-2 text-[#111827] no-underline">
              <BrandLogo className="h-9 w-9 shrink-0 object-contain" />
              <span className="font-display text-lg font-bold">MinDive</span>
            </a>
            <div className="flex items-center gap-2">
              {session && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE5EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{previewMode ? 'Keluar dari pratinjau' : 'Keluar'}</span>
                </button>
              )}
            </div>
          </header>

          {view !== 'dashboard' && view !== 'check-in' && view !== 'insights' && view !== 'recovery' && view !== 'warnings' && view !== 'reflection' && (
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B]">MinDive</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#111827]">{pageTitles[view]}</h1>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => void refresh()} disabled={loading || isBootLoading || !session} className="rounded-full border border-[#DFE5EF] bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#F8F9FA] disabled:cursor-not-allowed disabled:opacity-50">
                  {loading || isBootLoading ? 'Memuat…' : 'Muat ulang'}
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

          {view === 'dashboard' && (
            <DashboardOverview
              displayName={session?.user.display_name ?? ''}
              avatarCharacter={sidebarAvatar}
              summary={summary}
              recommendations={recommendations}
              range={range}
              rangeLoading={rangeLoading}
              todayCheckedIn={checkins.some((item) => item.checkin_date === localDate())}
              loading={isBootLoading || loading}
              onRangeChange={(nextRange) => void changeRange(nextRange)}
              onCheckin={() => navigateTo('check-in')}
              onInsights={() => navigateTo('insights')}
              onWarnings={() => navigateTo('warnings')}
              onRecovery={() => navigateTo('recovery')}
            />
          )}

          {isSecondaryWorkspaceView && (
            <MindiveLoadingTransition
              loading={isBootLoading || (loading && !summary)}
              fullScreen={false}
              message={isBootLoading ? bootMessage : 'Menyiapkan data ruangmu…'}
              submessage={isBootLoading ? bootSubmessage : 'Mengambil catatan dan wawasan terbarumu'}
            >
              {!isBootLoading && session ? (
                <>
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
                    <WarningWorkspace
                      warnings={warnings}
                      baselines={baselines}
                      baselineCoverage={baselineCoverage}
                      summary={summary}
                      busy={busy}
                      perform={perform}
                      refresh={refresh}
                      onCheckin={() => navigateTo('check-in')}
                      onRecovery={() => navigateTo('recovery')}
                      onSupport={() => navigateTo('support')}
                    />
                  )}

                  {view === 'recovery' && (
                    <RecoveryWorkspace
                      plans={plans}
                      recommendations={recommendations}
                      personalizationApplied={personalizationApplied}
                      latestInsight={insights[0] ?? null}
                      busy={busy}
                      perform={perform}
                      refresh={refresh}
                    />
                  )}

                  {view === 'reflection' && (
                    <ReflectionWorkspace
                      reflections={reflections}
                      busy={busy}
                      perform={perform}
                      refresh={refresh}
                      onCheckin={() => navigateTo('check-in')}
                      onInsights={() => navigateTo('insights')}
                      onRecovery={() => navigateTo('recovery')}
                    />
                  )}
                </>
              ) : null}
            </MindiveLoadingTransition>
          )}

          {view === 'companion' && (
            <MindiveLoadingTransition
              loading={isBootLoading}
              fullScreen={false}
              minDurationMs={600}
              message={bootMessage}
              submessage={bootSubmessage}
            >
              {!isBootLoading && session ? <CompanionWorkspace avatarCharacter={sidebarAvatar} /> : null}
            </MindiveLoadingTransition>
          )}

          {view === 'settings' && (
            isBootLoading || !session ? (
              <MindiveLoadingScreen
                fullScreen={false}
                message={bootMessage}
                submessage={bootSubmessage}
              />
            ) : (
              <SettingsWorkspace
                onProfileUpdated={({ display_name, avatar_character }) => {
                  setSession((prev) => {
                    if (!prev) return prev;
                    const nextSession: ApiSession = {
                      ...prev,
                      user: { ...prev.user, display_name, avatar_character },
                    };
                    saveApiSession(nextSession);
                    return nextSession;
                  });
                }}
              />
            )
          )}

          {isAdminRoute && (
            isBootLoading || !session ? (
              <MindiveLoadingScreen
                fullScreen={false}
                message={bootMessage}
                submessage={bootSubmessage}
              />
            ) : (
              <AdminWorkspace view={view} />
            )
          )}
        </div>
      </div>

      <nav aria-label="Mobile workspace navigation" className="fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full border border-[#DFE5EF] bg-white/95 p-1.5 shadow-xl backdrop-blur-xl lg:hidden">
        {visibleNavItems.map((item) => {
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
      {view !== 'companion' && !isBootLoading && session && (
        <FloatingCompanion previewOnly={previewMode} avatarCharacter={sidebarAvatar} />
      )}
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
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Catatan Kondisi Harian · Pencatatan</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-black sm:text-[38px]">Bagaimana perasaanmu?</h1></div><div className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs tracking-wide text-[#52627A]">{new Date(`${date}T12:00:00`).toLocaleDateString('id-ID', { weekday: 'long', month: 'short', day: '2-digit' })}</div></header>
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
          <section className="rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_16px_rgba(15,23,42,0.08)] sm:p-7"><div className="flex items-center justify-between gap-2"><h2 className="font-bold text-[#111827]"><span className="mr-2 text-[#A78BFA]">●</span>Dipilih: <span className="text-[#5533A5]">{selectedMood}</span></h2><span className="text-xs text-[#64748B]">Langkah 2 dari 2</span></div><div className="mt-5 grid grid-cols-2 gap-4"><label className="text-[11px] font-bold tracking-wide text-black">ENERGI <span className="float-right text-[#5533A5]">{energy}/5</span><input aria-label="Energi" className="mt-2 block w-full accent-[#5533A5]" type="range" min="1" max="5" value={energy} onChange={(event) => setEnergy(Number(event.target.value))} /></label><label className="text-[11px] font-bold tracking-wide text-black">STRES <span className="float-right text-amber-700">{stress}/5</span><input aria-label="Stres" className="mt-2 block w-full accent-[#D97706]" type="range" min="1" max="5" value={stress} onChange={(event) => setStress(Number(event.target.value))} /></label></div><label className="mt-5 block text-sm font-bold text-[#111827]">Durasi tidur <span className="float-right rounded-full bg-[#F3EDFF] px-3 py-1 text-xs font-semibold text-[#5533A5]">{sleep} jam</span><input aria-label="Durasi tidur" className="mt-2 block w-full accent-[#5533A5]" type="range" min="0" max="12" step="0.5" value={sleep} onChange={(event) => setSleep(Number(event.target.value))} /></label><fieldset className="mt-5"><legend className="text-sm font-bold text-[#111827]">Aktivitas harian</legend><div className="mt-2 flex flex-wrap gap-2">{categories.filter((a) => a !== 'homework').map((activity) => <button type="button" key={activity} aria-pressed={selectedCategories.includes(activity)} onClick={() => setSelectedCategories((current) => current.includes(activity) ? current.filter((item) => item !== activity) : [...current, activity])} className={`rounded-full border px-3.5 py-2 text-xs font-semibold capitalize ${selectedCategories.includes(activity) ? 'border-[#5533A5] bg-[#5533A5] text-white' : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#52627A]'}`}>{categoryLabels[activity] ?? activity}</button>)}</div>{checkinValidation && <p role="alert" className="mt-2 text-xs text-red-700">{checkinValidation}</p>}</fieldset><label className="mt-5 block text-sm font-bold text-[#111827]">Refleksi singkat<textarea className="mt-2 min-h-[68px] w-full rounded-[20px] border border-[#DCE4EF] bg-[#F8FAFC] p-3.5 text-sm font-normal outline-none placeholder:text-[#718096] focus:border-[#8062C2]" placeholder="Aktivitas atau istirahat apa yang memengaruhi suasana hatimu hari ini?" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label><div className="mt-4 rounded-[20px] border border-[#DCE4EF] bg-[#F8FAFC] p-4"><p className="text-[10px] font-bold tracking-wide text-[#5533A5]">RINGKASAN CATATAN</p><p className="mt-1 text-xs leading-5 text-[#52627A]">Suasana hati: {selectedMood} · Energi {energy}/5 · Stres {stress}/5 · Tidur {sleep} jam · {selectedCategories.map((c) => categoryLabels[c] ?? c).join(', ') || 'Belum ada aktivitas dipilih'}.</p></div><button type="button" onClick={() => void submitCheckin()} disabled={busy || selectedCategories.length === 0} className="mt-4 w-full rounded-full bg-gradient-to-r from-[#5533A5] to-[#29006B] py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50">{busy ? 'Menyimpan…' : 'Simpan Catatan Harian'}</button></section>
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
  const explanation = cleanAiText(String((latest as any)?.explanation || latest?.summary || ''));

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Analisis · Data dasar personal</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-black">Wawasan Pola</h1></div>
        <div className="flex items-center gap-3"><span className="rounded-full bg-[#F3EDFF] px-4 py-2 text-xs font-semibold text-[#351477]">Data dasar aktif · n = {latest?.sample_size ?? insights.length ?? 0}</span><button className="rounded-full bg-[#4F319C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3E267F]" disabled={busy} onClick={() => void perform(async () => { await apiRequest('/analysis/run', { method: 'POST', body: JSON.stringify({}) }); await refresh(); }, 'Analisis selesai.')}>{busy ? 'Menganalisis…' : 'Jalankan analisis'}</button></div>
      </header>
      <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-r from-[#5130A1] to-[#26005F] p-7 text-white shadow-lg sm:p-8"><div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-wider"><span className="rounded-full bg-white/15 px-3 py-1.5">✧ Ringkasan Pola AI</span><span className="font-mono normal-case">{latest ? `${latest.period.start} – ${latest.period.end}` : 'Pola kesejahteraan personal'}</span>{latest && <span className="font-mono normal-case">n = {latest.sample_size}</span>}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-6"><div className="max-w-3xl"><h2 className="text-2xl font-bold leading-tight sm:text-[30px]">{latest?.summary ?? 'Pola kesejahteraanmu akan muncul di sini.'}</h2><p className="mt-4 max-w-3xl text-sm leading-6 text-white/85">{explanation || 'Catat kondisi harian secara rutin untuk menyusun data dasar personal dan menemukan tren yang bermakna.'}</p></div><div className="min-w-[165px] rounded-[24px] border border-white/20 bg-white/10 px-6 py-5"><p className="text-[10px] font-semibold uppercase tracking-wide text-white/80">Data dasar personal</p><p className="mt-1 text-4xl font-bold">{metricValue}</p><p className="mt-1 text-xs text-white/80">{latest?.insight_type.replaceAll('_', ' ') ?? 'Menyusun data dasar'}</p></div></div></section>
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
        <section className="flex min-h-[300px] flex-col rounded-[26px] border border-[#FB923C] bg-[#FFF0E7] p-6 sm:p-7"><header className="flex items-center justify-between gap-3"><h2 className="font-bold text-[#44220B]"><span className="mr-2 text-amber-700">⚠</span>{severity === 'high' ? 'Risiko kelelahan' : 'Sinyal kesejahteraan'}</h2><span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-amber-800">{latest?.severity === 'high' ? 'TINGGI' : latest?.severity === 'moderate' ? 'SEDANG' : latest?.severity === 'low' ? 'RENDAH' : 'POLA'}</span></header><p className="mt-8 flex-1 text-sm leading-6 text-[#542D15]">{latest?.summary ?? (insights.length === 0 ? 'Belum ada peringatan pola. Terus catat kondisi harian agar perubahan terhadap data dasarmu dapat dikenali.' : 'Catatan terbarumu sedang dibandingkan dengan data dasar personal.')}</p><div className="flex flex-wrap items-center justify-between gap-3"><button className="rounded-full bg-[#A34B00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#853E00]" onClick={() => latest && void perform(async () => { const detail = await apiRequest<InsightDetail>(`/insights/${latest.id}`); setSelectedInsight(detail); }, 'Detail insight berhasil dimuat.')}>{latest ? 'Lihat insight' : 'Susun data dasar'}</button><span className="text-[11px] text-[#9A4A00]">Berdasarkan pengamatan, bukan diagnosis</span></div></section>
      </div>
      {insights.length > 0 && <section className="rounded-[26px] border border-[#DCE4EF] bg-white p-6"><h2 className="text-lg font-bold">Riwayat pola personal</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{insights.map((item) => <button key={item.id} className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFC] p-4 text-left hover:border-[#A78BFA]" onClick={() => void perform(async () => { const detail = await apiRequest<InsightDetail>(`/insights/${item.id}`); setSelectedInsight(detail); })}><div className="flex justify-between gap-2"><strong className="capitalize">{item.insight_type.replaceAll('_', ' ')}</strong><span className="text-xs uppercase text-[#64748B]">{item.severity === 'high' ? 'tinggi' : item.severity === 'moderate' ? 'sedang' : item.severity === 'low' ? 'rendah' : item.severity}</span></div><p className="mt-2 text-sm text-[#52627A]">{item.summary}</p><p className="mt-2 text-xs text-[#64748B]">{item.period.start} – {item.period.end} · {item.sample_size} catatan</p></button>)}</div>{selectedInsight && <div className="mt-5 rounded-2xl bg-[#F7F4FB] p-5"><h3 className="font-bold">Detail insight</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{cleanAiText(selectedInsight.explanation || selectedInsight.summary)}</p><p className="mt-3 text-xs text-[#64748B]">{selectedInsight.disclaimer}</p>{selectedInsight.recommendations.map(item => <article key={item.recommendation_type} className="mt-3 rounded-xl bg-white p-4"><h4 className="font-semibold">{item.title}</h4><p className="mt-1 text-sm text-[#52627A]">{item.description}</p><button className="mt-3 text-sm font-semibold text-[#4F319C]" disabled={busy} onClick={() => void perform(async () => { await apiRequest('/recovery/plans', { method: 'POST', body: JSON.stringify({ insight_id: selectedInsight.id, recommendation_type: item.recommendation_type }) }); await refresh(); }, 'Rekomendasi ditambahkan ke rencana pemulihan.')}>Buat rencana pemulihan</button></article>)}</div>}</section>}
    </div>
  );
}

function WarningWorkspace({
  warnings,
  baselines,
  baselineCoverage,
  summary,
  busy,
  perform,
  refresh,
  onCheckin,
  onRecovery,
  onSupport,
}: {
  warnings: Warning[];
  baselines: BaselineItem[];
  baselineCoverage: BaselineResponse['coverage'] | null;
  summary: DashboardSummary | null;
  busy: boolean;
  perform: (action: () => Promise<string | void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
  onCheckin: () => void;
  onRecovery: () => void;
  onSupport: () => void;
}) {
  const [status, setStatus] = useState<'all' | Warning['status']>('all');
  const metricLabels: Record<string, string> = {
    mood: 'Suasana hati',
    mood_score: 'Suasana hati',
    energy: 'Energi',
    energy_score: 'Energi',
    stress: 'Stres',
    stress_score: 'Stres',
    sleep_hours: 'Durasi tidur',
    sleep_quality: 'Kualitas tidur',
    screen_before_bed_minutes: 'Durasi penggunaan layar sebelum tidur',
    caffeine_cups: 'Konsumsi kafein',
  };
  const severityLabels: Record<Warning['severity'], string> = {
    watch: 'Pantau',
    alert: 'Peringatan',
  };
  const statusLabels: Record<Warning['status'], string> = {
    active: 'Aktif',
    acknowledged: 'Sudah dilihat',
    resolved: 'Selesai',
  };
  const coverageLabels: Record<string, string> = {
    insufficient_data: 'Belum cukup data',
    provisional: 'Provisional',
    active: 'Aktif',
  };

  const recordedDays = baselineCoverage?.sample_size ?? summary?.consistency.recorded_days ?? 0;
  const requiredForActive = baselineCoverage?.required_for_active ?? summary?.consistency.required_for_active ?? 7;
  const coverageStatus = baselineCoverage?.status ?? summary?.baseline_status ?? 'insufficient_data';
  const remainingDays = Math.max(0, requiredForActive - recordedDays);
  const progressPct = Math.max(0, Math.min(100, Math.round((recordedDays / Math.max(1, requiredForActive)) * 100)));

  const statusOrder: Record<Warning['status'], number> = { active: 0, acknowledged: 1, resolved: 2 };
  const sortedWarnings = [...warnings].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  const visibleWarnings = status === 'all' ? sortedWarnings : sortedWarnings.filter((w) => w.status === status);
  const counts = {
    all: warnings.length,
    active: warnings.filter((w) => w.status === 'active').length,
    acknowledged: warnings.filter((w) => w.status === 'acknowledged').length,
    resolved: warnings.filter((w) => w.status === 'resolved').length,
  };

  async function evaluateNow() {
    await perform(async () => {
      const result = await apiRequest<{
        warnings_created: number;
        baseline_status: string;
        sample_size: number;
      }>('/analysis/run', { method: 'POST', body: JSON.stringify({ force: true }) });
      await refresh();
      if (result.baseline_status !== 'active') {
        return `Evaluasi selesai (${result.sample_size}/${requiredForActive} hari). Pengingat Dini aktif setelah baseline mencapai ${requiredForActive} hari.`;
      }
      if (result.warnings_created > 0) {
        return `Evaluasi selesai: ${result.warnings_created} pengingat pola terdeteksi.`;
      }
      return 'Evaluasi selesai: tidak ada deviasi pengingat dini baru pada catatan terakhirmu.';
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Pemantauan · Data dasar personal</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#111827]">Pengingat Dini</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">
            Mendeteksi pergeseran pola suasana hati, energi, stres, dan tidur terhadap rentang normal pribadimu tanpa label diagnosis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void evaluateNow()}
            className="rounded-full bg-[#4F319C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3E267F] disabled:opacity-50"
          >
            {busy ? 'Mengevaluasi…' : 'Evaluasi sekarang'}
          </button>
          <button
            type="button"
            onClick={onCheckin}
            className="rounded-full border border-[#DFE5EF] bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] transition hover:bg-[#F8F9FA]"
          >
            Catat hari ini
          </button>
        </div>
      </header>

      <section className="rounded-[28px] border border-[#E5DCFA] bg-gradient-to-br from-[#F7F3FF] to-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#4F319C]">Status Baseline & Alur Pengingat Dini</p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#111827]">
              {coverageStatus === 'active'
                ? `Baseline aktif (${recordedDays} catatan dalam 28 hari terakhir)`
                : `Menyusun baseline personal (${recordedDays}/${requiredForActive} catatan)`}
            </h2>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${coverageStatus === 'active'
              ? 'bg-emerald-100 text-emerald-800'
              : coverageStatus === 'provisional'
                ? 'bg-[#FFF7D6] text-[#795900]'
                : 'bg-[#F1F5F9] text-[#475569]'
            }`}>
            {coverageLabels[coverageStatus] ?? coverageStatus}
          </span>
        </div>

        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#EAE3FA]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#4F319C] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-[#52627A]">
          {remainingDays > 0
            ? `Butuh ${remainingDays} hari catatan check-in lagi agar baseline menjadi Aktif dan Pengingat Dini mulai mendeteksi deviasi.`
            : 'Baseline sudah aktif. Sistem otomatis memeriksa 5 catatan terakhir dalam 7 hari setiap kali kamu check-in atau menjalankan evaluasi.'}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#EAE3FA] bg-white p-3.5 text-xs">
            <p className="font-bold text-[#4F319C]">1. Baseline ≥ {requiredForActive} hari</p>
            <p className="mt-1 leading-5 text-[#64748B]">Menghitung median dan rentang normal personal untuk mood, energi, stres, dan durasi tidur.</p>
          </div>
          <div className="rounded-2xl border border-[#EAE3FA] bg-white p-3.5 text-xs">
            <p className="font-bold text-[#4F319C]">2. Deviasi ≥ 3 dari 5 catatan</p>
            <p className="mt-1 leading-5 text-[#64748B]">Jika minimal 3 catatan terakhir (dalam 7 hari) keluar dari rentang normal searah, status menjadi Pantau atau Peringatan.</p>
          </div>
          <div className="rounded-2xl border border-[#EAE3FA] bg-white p-3.5 text-xs">
            <p className="font-bold text-[#4F319C]">3. Tindak Lanjut & Auto-Pulih</p>
            <p className="mt-1 leading-5 text-[#64748B]">Pilih langkah di Rencana Pemulihan. Bila 3 catatan terbaru kembali normal, pengingat otomatis ditandai Selesai.</p>
          </div>
        </div>
      </section>

      {baselines.length > 0 && (
        <section className={journalPanelClass}>
          <h2 className="font-display text-lg font-bold text-[#111827]">Rentang Normal Personal (Baseline)</h2>
          <p className="mt-1 text-xs text-[#64748B]">Rentang acuan yang dihitung dari catatan pribadimu 28 hari terakhir.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {baselines.map((item) => (
              <article key={item.metric} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#111827]">{metricLabels[item.metric] ?? item.metric}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-[#FFF7D6] text-[#795900]'
                    }`}>
                    {coverageLabels[item.status] ?? item.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#64748B]">
                  Rentang normal: <strong className="text-[#111827]">{item.band_lower} – {item.band_upper}</strong>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Median: <strong className="text-[#111827]">{item.center_value}</strong> · n = {item.sample_size}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className={journalPanelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#111827]">Daftar Pengingat Dini</h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status pengingat">
            {(
              [
                ['all', `Semua (${counts.all})`],
                ['active', `Aktif (${counts.active})`],
                ['acknowledged', `Sudah dilihat (${counts.acknowledged})`],
                ['resolved', `Selesai (${counts.resolved})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={status === key}
                onClick={() => setStatus(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${status === key
                    ? 'bg-[#4F319C] text-white'
                    : 'border border-[#DFE5EF] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {visibleWarnings.map((warning) => (
            <article key={warning.id} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-[#111827]">
                  {metricLabels[warning.metric] ?? warning.metric.replaceAll('_', ' ')}
                </h3>
                <div className="flex gap-2 text-[10px] font-semibold uppercase">
                  <span className={`rounded-full px-3 py-1 ${warning.severity === 'alert' ? 'bg-[#FFF1E8] text-[#B45309]' : 'bg-[#FFF7D6] text-[#795900]'}`}>
                    {severityLabels[warning.severity]}
                  </span>
                  <span className={`rounded-full px-3 py-1 ${warning.status === 'resolved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#F0E8FF] text-[#4F319C]'
                    }`}>
                    {statusLabels[warning.status]}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#475569]">{warning.evidence_text}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div><dt className="text-[#64748B]">Rentang</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.window.start} – {warning.window.end}</dd></div>
                <div><dt className="text-[#64748B]">Baseline</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.baseline_value}</dd></div>
                <div><dt className="text-[#64748B]">Rentang personal</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.band[0]} – {warning.band[1]}</dd></div>
                <div><dt className="text-[#64748B]">Nilai terkini</dt><dd className="mt-1 font-semibold text-[#1F2937]">{warning.current_value} · {warning.consecutive_days} hari deviasi</dd></div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E5EAF2] pt-3 text-xs">
                {warning.status === 'active' && (
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-full border border-[#D4C5F9] bg-white px-3.5 py-1.5 font-semibold text-[#4F319C] transition hover:bg-[#F5EEFF] disabled:opacity-50"
                    onClick={() => void perform(async () => {
                      await apiRequest(`/warnings/${warning.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'acknowledged' }) });
                      await refresh();
                    }, 'Pengingat ditandai sudah dilihat.')}
                  >
                    Tandai sudah dilihat
                  </button>
                )}
                {(warning.status === 'active' || warning.status === 'acknowledged') && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      className="rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                      onClick={() => void perform(async () => {
                        await apiRequest(`/warnings/${warning.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'resolved' }) });
                        await refresh();
                      }, 'Pengingat ditandai selesai.')}
                    >
                      Tandai selesai
                    </button>
                    <button
                      type="button"
                      onClick={onRecovery}
                      className="font-semibold text-[#4F319C] hover:underline"
                    >
                      Buka Rencana Pemulihan →
                    </button>
                    {warning.severity === 'alert' && (
                      <button
                        type="button"
                        onClick={onSupport}
                        className="font-semibold text-[#B45309] hover:underline"
                      >
                        Pusat Bantuan →
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          ))}
          {visibleWarnings.length === 0 && (
            <p className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-5 text-sm leading-6 text-[#64748B]">
              {status === 'all' && coverageStatus !== 'active'
                ? `Belum ada pengingat karena baseline masih ${coverageLabels[coverageStatus] ?? coverageStatus} (${recordedDays}/${requiredForActive} catatan). Lanjutkan check-in harian atau klik Evaluasi sekarang.`
                : status === 'active'
                  ? 'Tidak ada pengingat aktif saat ini. Pengingat hanya muncul jika ≥ 3 dari 5 catatan terakhir keluar dari rentang normal.'
                  : 'Tidak ada pengingat dengan status ini.'}
            </p>
          )}
        </div>
        <p className="mt-5 text-xs leading-5 text-[#64748B]">Informasi ini menggambarkan pola catatan, bukan diagnosis atau keadaan darurat.</p>
      </section>
    </div>
  );
}

function remainingHoursLabel(expiresAt: string | null) {
  if (!expiresAt) return 'Berlaku 72 jam';
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 'Segera berakhir';
  const hours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (hours <= 1) return 'Kurang dari 1 jam lagi';
  return `Sisa ${hours} jam`;
}

function RecoveryWorkspace({
  plans, recommendations, personalizationApplied, latestInsight, busy, perform, refresh,
}: {
  plans: RecoveryPlan[];
  recommendations: Recommendation[];
  personalizationApplied: boolean;
  latestInsight: Insight | null;
  busy: boolean;
  perform: (action: () => Promise<string | void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [helpful, setHelpful] = useState(true);
  const [conditionChange, setConditionChange] = useState<'better' | 'same' | 'worse'>('better');
  const [effortLevel, setEffortLevel] = useState<1 | 2 | 3>(2);
  const [note, setNote] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'completed' | 'closed'>('all');

  const selectedPlans = plans.filter((p) => p.status === 'selected');
  const activePlans = plans.filter((p) => p.status === 'selected' || p.status === 'in_progress');
  const completedPlans = plans.filter((p) => p.status === 'completed');
  const closedPlans = plans.filter((p) => p.status === 'skipped' || p.status === 'expired');
  const historyPlans = plans.filter((p) => p.status === 'completed' || p.status === 'skipped' || p.status === 'expired');
  const evaluablePlans = plans.filter((p) => p.status === 'in_progress' || p.status === 'completed');
  const unratedEvaluablePlans = evaluablePlans.filter(
    (p) => (p.feedback_count ?? p.feedback?.length ?? 0) === 0
  );

  const activeFeedbackPlan =
    evaluablePlans.find((p) => p.id === selectedPlanId) ??
    unratedEvaluablePlans[0] ??
    evaluablePlans[0] ??
    null;

  const topRecommendations = recommendations.slice(0, 3);
  const currentStep =
    activePlans.length > 0
      ? 2
      : evaluablePlans.length > 0 && unratedEvaluablePlans.length > 0
        ? 3
        : 1;

  const conditionLabels: Record<'better' | 'same' | 'worse', string> = {
    better: 'Membaik',
    same: 'Sama saja',
    worse: 'Memburuk',
  };

  const filteredHistoryPlans = historyPlans.filter((p) => {
    if (historyFilter === 'completed') return p.status === 'completed';
    if (historyFilter === 'closed') return p.status === 'skipped' || p.status === 'expired';
    return true;
  });

  function selectPlanForFeedback(plan: RecoveryPlan) {
    setSelectedPlanId(plan.id);
    const panel = document.getElementById('recovery-evaluation-panel');
    panel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function submitFeedback() {
    if (!activeFeedbackPlan) return;
    await perform(async () => {
      const result = await apiRequest<{
        personalization: {
          recommendation_type: string;
          adjustment: number;
          effective_score: number;
        };
      }>(`/recovery/plans/${activeFeedbackPlan.id}/feedback`, {
        method: 'POST',
        body: JSON.stringify({
          helpful,
          condition_change: conditionChange,
          effort_level: effortLevel,
          note: note.trim() ? note.trim() : null,
        }),
      });
      setNote('');
      await refresh();
      const adj = result.personalization.adjustment;
      if (adj > 0) {
        return 'Penilaian tersimpan! MinDive akan memprioritaskan saran ini lebih tinggi.';
      }
      if (adj < 0) {
        return 'Penilaian tersimpan! MinDive akan menurunkan prioritas saran ini di rekomendasi berikutnya.';
      }
      return 'Penilaian tersimpan! Kirim minimal 2 penilaian pada jenis aksi ini untuk menyesuaikan urutan saran.';
    });
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Rekomendasi dan Evaluasi</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-black sm:text-4xl">Rencana Pemulihan Adaptif</h1>
          <p className="mt-2 text-sm leading-6 text-[#52627A]">
            Langkah pemulihan ringan (5–20 menit) yang disesuaikan dengan pola catatan terakhirmu. Pilih aksinya, jalankan dalam 72 jam, lalu beri penilaian agar saran berikutnya makin cocok untukmu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#DCE4EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155]">
            Aktif: {activePlans.length} · Selesai: {completedPlans.length}
          </span>
          {personalizationApplied && (
            <span className="rounded-full bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800">
              Personalisasi aktif
            </span>
          )}
        </div>
      </header>

      <section aria-label="Alur Rencana Pemulihan" className="grid gap-3 sm:grid-cols-3">
        {(
          [
            {
              step: 1,
              title: '1. Pilih Saran',
              desc: 'Tambahkan 1–2 aksi ringan yang terasa paling realistis dilakukan hari ini.',
            },
            {
              step: 2,
              title: '2. Jalankan & Selesaikan',
              desc: 'Mulai jalankan dalam 72 jam dan tandai selesai setelah kamu mencobanya.',
            },
            {
              step: 3,
              title: '3. Nilai Hasilnya',
              desc: 'Beri penilaian jujur supaya MinDive otomatis menyesuaikan urutan saran berikutnya.',
            },
          ] as const
        ).map((item) => {
          const active = currentStep === item.step;
          return (
            <div
              key={item.step}
              className={`rounded-2xl border p-4 transition ${
                active
                  ? 'border-[#A78BFA] bg-[#F5EEFF] shadow-[0_4px_14px_rgba(79,49,156,0.08)]'
                  : 'border-[#E5EAF2] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-bold ${active ? 'text-[#4F319C]' : 'text-[#334155]'}`}>
                  {item.title}
                </p>
                {active && (
                  <span className="rounded-full bg-[#4F319C] px-2 py-0.5 text-[10px] font-semibold text-white">
                    Tahapmu
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-5 text-[#64748B]">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {!latestInsight && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>Jalankan analisis pola terlebih dahulu untuk mengaitkan rencana pemulihan dengan wawasan terbarumu.</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void perform(async () => {
              await apiRequest('/analysis/run', { method: 'POST', body: JSON.stringify({}) });
              await refresh();
            }, 'Analisis pola selesai dijalankan.')}
            className="rounded-full bg-[#4F319C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3E267F] disabled:opacity-50"
          >
            {busy ? 'Menganalisis…' : 'Jalankan analisis pola'}
          </button>
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(330px,.95fr)]">
        <div className="space-y-6">
          {activePlans.length > 0 && (
            <section aria-label="Rencana Aktifmu">
              <header className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-black">Rencana Aktifmu ({activePlans.length})</h2>
                  <p className="text-xs text-[#64748B]">Fokus jalankan satu per satu sebelum masa berlaku 72 jam habis.</p>
                </div>
              </header>

              <div className="space-y-3">
                {activePlans.map((plan) => {
                  const isInProgress = plan.status === 'in_progress';
                  return (
                    <article
                      key={plan.id}
                      className="rounded-[24px] border-2 border-[#A78BFA] bg-[#F5EEFF] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          isInProgress
                            ? 'bg-[#4F319C] text-white'
                            : 'bg-white text-[#4F319C]'
                        }`}>
                          {isInProgress ? 'Sedang dilakukan' : 'Belum dimulai'}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-[#5B4591]">
                          {remainingHoursLabel(plan.expires_at)}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-bold text-[#111827]">{plan.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-[#475569]">{plan.description}</p>

                      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#DED1FA] pt-3 text-xs">
                        {!isInProgress ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void perform(async () => {
                                await apiRequest(`/recovery/plans/${plan.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'in_progress' }),
                                });
                                setSelectedPlanId(plan.id);
                                await refresh();
                              }, 'Rencana mulai dijalankan. Selamat mencoba!')}
                              className="rounded-full bg-[#4F319C] px-4 py-2 font-semibold text-white transition hover:bg-[#3E267F] disabled:opacity-50"
                            >
                              Mulai sekarang
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void perform(async () => {
                                await apiRequest(`/recovery/plans/${plan.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'completed' }),
                                });
                                selectPlanForFeedback(plan);
                                await refresh();
                              }, 'Mantap! Sekarang beri penilaian di panel sebelah kanan.')}
                              className="font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                            >
                              Sudah dilakukan
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void perform(async () => {
                                await apiRequest(`/recovery/plans/${plan.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'completed' }),
                                });
                                selectPlanForFeedback(plan);
                                await refresh();
                              }, 'Rencana selesai! Beri penilaian di sebelah kanan agar saran makin personal.')}
                              className="rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Selesai & Beri Nilai
                            </button>
                            <button
                              type="button"
                              onClick={() => selectPlanForFeedback(plan)}
                              className="font-semibold text-[#4F319C] hover:underline"
                            >
                              Nilai sekarang
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void perform(async () => {
                            await apiRequest(`/recovery/plans/${plan.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'skipped' }),
                            });
                            await refresh();
                          }, 'Rencana dilewati.')}
                          className="font-semibold text-[#64748B] hover:text-red-700 hover:underline disabled:opacity-50"
                        >
                          Lewati
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <section aria-label="3 Saran Pemulihan Untukmu">
            <header className="mb-3">
              <h2 className="text-lg font-bold text-black">3 Saran Pemulihan Untukmu</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                {latestInsight
                  ? `Disusun dari pola ${latestInsight.insight_type.replaceAll('_', ' ')}${personalizationApplied ? ' dan penilaianmu sebelumnya' : ''}.`
                  : 'Rekomendasi ringan berdasarkan catatan terakhirmu.'}
              </p>
            </header>

            <div className="space-y-4">
              {topRecommendations.map((item, index) => {
                const alreadyActive = activePlans.some(
                  (entry) => entry.recommendation_type === item.recommendation_type
                );
                return (
                  <article
                    key={item.recommendation_type}
                    className={`rounded-[24px] border p-5 transition ${
                      alreadyActive ? 'border-[#D8C8F5] bg-[#FAF7FF]' : 'border-[#DCE4EF] bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#52627A]">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[#4F319C]">
                        {index === 0 ? 'Pilihan #1 · Paling cocok' : `Pilihan #${index + 1}`}
                      </span>
                      {item.duration_minutes ? (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[#334155]">
                          {item.duration_minutes} menit
                        </span>
                      ) : null}
                      {item.demoted && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                          Kurang cocok sebelumnya
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold leading-tight text-black">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[#475569]">{item.description}</p>
                    {item.reason && item.reason !== item.description && (
                      <p className="mt-1.5 text-xs text-[#64748B]">
                        <span className="font-semibold text-[#475569]">Kenapa disarankan:</span> {item.reason}
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5EAF2] pt-3 text-xs">
                      {alreadyActive ? (
                        <span className="font-semibold text-[#4F319C]">
                          ✓ Sedang ada di Rencana Aktifmu
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || !latestInsight}
                          onClick={() => void perform(async () => {
                            await apiRequest('/recovery/plans', {
                              method: 'POST',
                              body: JSON.stringify({
                                ...(latestInsight?.id ? { insight_id: latestInsight.id } : {}),
                                recommendation_type: item.recommendation_type,
                              }),
                            });
                            await refresh();
                          }, 'Ditambahkan ke Rencana Aktifmu! Klik Mulai sekarang saat siap mencoba.')}
                          className="rounded-full bg-[#4F319C] px-4 py-2 font-semibold text-white transition hover:bg-[#3E267F] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          + Tambahkan ke Rencanaku
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}

              {topRecommendations.length === 0 && (
                <div className="rounded-[24px] border border-dashed border-[#CBD5E1] bg-white p-6 text-sm text-[#64748B]">
                  Belum ada tindakan personal yang tersedia. Catat kondisi harian dan jalankan analisis pola untuk mendapatkan rekomendasi.
                </div>
              )}
            </div>
          </section>
        </div>

        <section id="recovery-evaluation-panel" className="rounded-[28px] border border-[#DCE4EF] bg-[#F8FAFC] p-6">
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-black">Nilai Rencana yang Kamu Coba</h2>
            <span className="text-[10px] font-bold tracking-wider text-[#4F319C]">LANGKAH 3</span>
          </header>
          <p className="mt-1.5 text-xs leading-5 text-[#64748B]">
            Penilaianmu melatih MinDive agar saran yang cocok naik ke urutan #1, dan yang kurang cocok tidak sering muncul lagi.
          </p>

          {evaluablePlans.length > 0 && activeFeedbackPlan ? (
            <div className="mt-4 space-y-4">
              {evaluablePlans.length > 1 ? (
                <label className="block text-xs font-semibold text-[#334155]">
                  Pilih rencana untuk dinilai
                  <select
                    className={journalInputClass}
                    value={activeFeedbackPlan.id}
                    onChange={(event) => setSelectedPlanId(event.target.value)}
                  >
                    {evaluablePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.status === 'in_progress' ? 'Sedang dilakukan' : 'Selesai'})
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="rounded-xl border border-[#E5EAF2] bg-white px-3.5 py-2.5">
                  <p className="text-[11px] text-[#64748B]">Rencana yang dinilai</p>
                  <p className="text-sm font-bold text-[#111827]">{activeFeedbackPlan.title}</p>
                </div>
              )}

              <div>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  (activeFeedbackPlan.feedback_count ?? activeFeedbackPlan.feedback?.length ?? 0) > 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-[#F0E8FF] text-[#4F319C]'
                }`}>
                  {(activeFeedbackPlan.feedback_count ?? activeFeedbackPlan.feedback?.length ?? 0) > 0
                    ? `Sudah dinilai ${activeFeedbackPlan.feedback_count ?? activeFeedbackPlan.feedback?.length}× · boleh perbarui`
                    : 'Belum dinilai'}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#334155]">1. Apakah tindakan ini membantu?</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={helpful}
                    onClick={() => setHelpful(true)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${helpful
                        ? 'border-[#5533A5] bg-[#5533A5] text-white'
                        : 'border-[#DCE4EF] bg-white text-[#111827] hover:border-[#A78BFA]'
                      }`}
                  >
                    Ya, membantu
                  </button>
                  <button
                    type="button"
                    aria-pressed={!helpful}
                    onClick={() => setHelpful(false)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${!helpful
                        ? 'border-[#5533A5] bg-[#5533A5] text-white'
                        : 'border-[#DCE4EF] bg-white text-[#111827] hover:border-[#A78BFA]'
                      }`}
                  >
                    Belum membantu
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#334155]">2. Bagaimana perasaanmu setelahnya?</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['better', 'same', 'worse'] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      aria-pressed={conditionChange === choice}
                      onClick={() => setConditionChange(choice)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${conditionChange === choice
                          ? 'border-[#5533A5] bg-[#5533A5] text-white'
                          : 'border-[#DCE4EF] bg-white text-[#111827] hover:border-[#A78BFA]'
                        }`}
                    >
                      {conditionLabels[choice]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#334155]">3. Seberapa berat menjalankannya?</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {([
                    [1, '1 · Ringan'],
                    [2, '2 · Sedang'],
                    [3, '3 · Berat'],
                  ] as const).map(([lvl, label]) => (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={effortLevel === lvl}
                      onClick={() => setEffortLevel(lvl)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${effortLevel === lvl
                          ? 'border-[#5533A5] bg-[#5533A5] text-white'
                          : 'border-[#DCE4EF] bg-white text-[#111827] hover:border-[#A78BFA]'
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block text-xs font-semibold text-[#334155]">
                Catatan singkat (opsional, {note.length}/300)
                <textarea
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Apa yang paling terasa setelah mencoba tindakan ini?"
                  className={journalInputClass}
                />
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={() => void submitFeedback()}
                className="w-full rounded-full bg-gradient-to-r from-[#5533A5] to-[#29006B] py-3 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Menyimpan…' : 'Simpan penilaian'}
              </button>
            </div>
          ) : selectedPlans.length > 0 ? (
            <div className="mt-4 space-y-3 rounded-2xl border border-dashed border-[#C7B3F7] bg-white p-4">
              <p className="text-xs leading-5 text-[#475569]">
                Kamu punya <strong>{selectedPlans.length} rencana</strong> yang belum dimulai. Klik <strong>Mulai sekarang</strong> pada Rencana Aktifmu di kiri, atau langsung mulai yang teratas:
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void perform(async () => {
                  await apiRequest(`/recovery/plans/${selectedPlans[0].id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status: 'in_progress' }),
                  });
                  setSelectedPlanId(selectedPlans[0].id);
                  await refresh();
                }, `Mulai menjalankan "${selectedPlans[0].title}".`)}
                className="w-full rounded-full bg-[#4F319C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3E267F] disabled:opacity-50"
              >
                Mulai: {selectedPlans[0].title}
              </button>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed border-[#DCE4EF] bg-white p-4 text-xs leading-5 text-[#64748B]">
              Pilih salah satu dari <strong>3 Saran Pemulihan</strong> di sebelah kiri dengan menekan <strong>+ Tambahkan ke Rencanaku</strong> untuk mulai mencoba.
            </p>
          )}
        </section>
      </div>

      {historyPlans.length > 0 && (
        <section className="rounded-[24px] border border-[#DCE4EF] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#111827]">Riwayat Rencana ({historyPlans.length})</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">Catatan rencana yang sudah kamu selesaikan, lewati, atau kedaluwarsa.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', `Semua (${historyPlans.length})`],
                  ['completed', `Selesai (${completedPlans.length})`],
                  ['closed', `Dilewati / Kedaluwarsa (${closedPlans.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setHistoryFilter(key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${historyFilter === key
                      ? 'bg-[#4F319C] text-white'
                      : 'border border-[#DFE5EF] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {filteredHistoryPlans.map((plan) => {
              const latestFeedback = plan.feedback?.[0] ?? null;
              const fbCount = plan.feedback_count ?? plan.feedback?.length ?? 0;
              const isSameTypeActive = activePlans.some(
                (entry) => entry.recommendation_type === plan.recommendation_type
              );
              return (
                <article key={plan.id} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111827]">{plan.title}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${plan.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                      }`}>
                      {plan.status === 'completed' ? 'Selesai' : plan.status === 'skipped' ? 'Dilewati' : 'Kedaluwarsa'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#64748B]">{plan.description}</p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#64748B]">
                    {plan.completed_at ? (
                      <span>Selesai {new Date(plan.completed_at).toLocaleString('id-ID')}</span>
                    ) : plan.expires_at ? (
                      <span>Berakhir {new Date(plan.expires_at).toLocaleString('id-ID')}</span>
                    ) : null}
                    {fbCount > 0 && <span>· {fbCount} penilaian</span>}
                  </div>
                  {latestFeedback && (
                    <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[11px] text-[#475569]">
                      Penilaian terakhir: <strong>{latestFeedback.helpful ? 'Membantu' : 'Belum membantu'}</strong> ({conditionLabels[latestFeedback.condition_change]})
                      {latestFeedback.note ? ` — "${latestFeedback.note}"` : ''}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E5EAF2] pt-2.5 text-xs">
                    {plan.status === 'completed' ? (
                      <button
                        type="button"
                        onClick={() => selectPlanForFeedback(plan)}
                        className="font-semibold text-[#4F319C] hover:underline"
                      >
                        {fbCount > 0 ? 'Nilai lagi' : 'Beri penilaian'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !latestInsight || isSameTypeActive}
                        onClick={() => void perform(async () => {
                          await apiRequest('/recovery/plans', {
                            method: 'POST',
                            body: JSON.stringify({
                              ...(latestInsight?.id ? { insight_id: latestInsight.id } : {}),
                              recommendation_type: plan.recommendation_type,
                            }),
                          });
                          await refresh();
                        }, `"${plan.title}" ditambahkan kembali ke Rencana Aktifmu.`)}
                        className="font-semibold text-[#4F319C] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSameTypeActive ? 'Sedang aktif' : 'Coba lagi'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

const MONTHS_ID_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function getMondayIso(offsetWeeks = 0) {
  const d = new Date();
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday + offsetWeeks * 7);
  return localDate(d);
}

function formatWeekRangeId(weekStartIso: string) {
  const [sy, sm, sd] = weekStartIso.split('-').map(Number);
  if (!sy || !sm || !sd) return weekStartIso;
  const endDate = new Date(Date.UTC(sy, sm - 1, sd + 6));
  const ey = endDate.getUTCFullYear();
  const em = endDate.getUTCMonth() + 1;
  const ed = endDate.getUTCDate();
  const sMonth = MONTHS_ID_SHORT[sm - 1] ?? '';
  const eMonth = MONTHS_ID_SHORT[em - 1] ?? '';

  if (sy === ey && sm === em) {
    return `${sd}–${ed} ${eMonth} ${ey}`;
  }
  if (sy === ey) {
    return `${sd} ${sMonth}–${ed} ${eMonth} ${ey}`;
  }
  return `${sd} ${sMonth} ${sy}–${ed} ${eMonth} ${ey}`;
}

function formatDeltaBadge(
  deltaValue: number | string | boolean | null | undefined,
  invertPolarity = false
): { text: string; toneClass: string } {
  if (typeof deltaValue !== 'number' || Number.isNaN(deltaValue)) {
    return { text: 'Minggu pertama', toneClass: 'bg-slate-100 text-slate-600' };
  }
  if (Math.abs(deltaValue) < 0.05) {
    return { text: 'Stabil vs minggu lalu', toneClass: 'bg-slate-100 text-slate-700' };
  }
  const absFormatted = Math.abs(deltaValue).toFixed(1).replace(/\.0$/, '').replace('.', ',');
  const isPositiveNum = deltaValue > 0;
  const signed = `${isPositiveNum ? '+' : '-'}${absFormatted}`;

  if (invertPolarity) {
    return isPositiveNum
      ? { text: `↑ ${signed} lebih tinggi`, toneClass: 'bg-amber-100 text-amber-900' }
      : { text: `↓ ${signed} lebih ringan`, toneClass: 'bg-emerald-100 text-emerald-800' };
  }

  return isPositiveNum
    ? { text: `↑ ${signed} membaik`, toneClass: 'bg-emerald-100 text-emerald-800' }
    : { text: `↓ ${signed} menurun`, toneClass: 'bg-amber-100 text-amber-900' };
}

function ReflectionWorkspace({
  reflections,
  busy,
  perform,
  refresh,
  onCheckin,
  onInsights,
  onRecovery,
}: {
  reflections: Reflection[];
  busy: boolean;
  perform: (action: () => Promise<string | void>, successMessage?: string) => Promise<void>;
  refresh: () => Promise<void>;
  onCheckin: () => void;
  onInsights: () => void;
  onRecovery: () => void;
}) {
  const thisWeekStart = getMondayIso(0);
  const lastWeekStart = getMondayIso(-1);
  const hasThisWeek = reflections.some((r) => r.week_start === thisWeekStart);
  const hasLastWeek = reflections.some((r) => r.week_start === lastWeekStart);

  const [selectedWeek, setSelectedWeek] = useState<string>(reflections[0]?.week_start ?? '');
  const activeReflection =
    reflections.find((r) => r.week_start === selectedWeek) ?? reflections[0] ?? null;

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>(
    activeReflection?.notes ? { ...activeReflection.notes } : {}
  );

  const activeNotesKey = JSON.stringify(activeReflection?.notes ?? {});
  useEffect(() => {
    setDraftNotes(activeReflection?.notes ? { ...activeReflection.notes } : {});
  }, [activeReflection?.week_start, activeReflection?.generated_at, activeNotesKey]);

  const numSummary = (key: string): number | null => {
    const val = activeReflection?.summary?.[key];
    return typeof val === 'number' && !Number.isNaN(val) ? val : null;
  };

  const daysRecorded = numSummary('days_recorded') ?? 0;
  const streakDays = numSummary('streak') ?? 0;
  const avgMood = numSummary('avg_mood');
  const avgEnergy = numSummary('avg_energy');
  const avgStress = numSummary('avg_stress');
  const avgSleep = numSummary('avg_sleep_hours');
  const plansSelected = numSummary('plans_selected') ?? 0;
  const plansCompleted = numSummary('plans_completed') ?? 0;
  const feedbackHelpful = numSummary('feedback_helpful') ?? 0;
  const isLowData = activeReflection?.summary?.low_data === true;
  const daysPct = Math.max(0, Math.min(100, Math.round((daysRecorded / 7) * 100)));

  const moodDelta = formatDeltaBadge(activeReflection?.summary?.mood_delta, false);
  const energyDelta = formatDeltaBadge(activeReflection?.summary?.energy_delta, false);
  const stressDelta = formatDeltaBadge(activeReflection?.summary?.stress_delta, true);

  async function generateWeek(targetWeekStart?: string) {
    await perform(async () => {
      const created = await apiRequest<Reflection>('/reflections/weekly/generate', {
        method: 'POST',
        body: JSON.stringify(targetWeekStart ? { week_start: targetWeekStart } : {}),
      });
      setSelectedWeek(created.week_start);
      await refresh();
      return `Refleksi periode ${formatWeekRangeId(created.week_start)} siap ditinjau.`;
    });
  }

  async function saveNotes() {
    if (!activeReflection) return;
    await perform(async () => {
      await apiRequest<Reflection>(
        `/reflections/weekly/${activeReflection.week_start}/notes`,
        {
          method: 'PATCH',
          body: JSON.stringify({ notes: draftNotes }),
        }
      );
      await refresh();
      return 'Catatan refleksi mingguan berhasil disimpan.';
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">Evaluasi Mingguan</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#111827]">Refleksi Mingguan</h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">
            Tinjau rangkuman 7 hari terakhirmu dan tulis catatan singkat untuk mengenali apa yang paling mendukung kesejahteraanmu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void generateWeek()}
            className={journalButtonClass}
          >
            {busy ? 'Menyiapkan…' : hasThisWeek ? 'Perbarui minggu ini' : 'Buat refleksi minggu ini'}
          </button>
          {!hasLastWeek && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void generateWeek(lastWeekStart)}
              className="rounded-full border border-[#DFE5EF] bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] transition hover:bg-[#F8F9FA] disabled:opacity-50"
            >
              Buat refleksi minggu lalu
            </button>
          )}
        </div>
      </header>

      {reflections.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Pilih minggu refleksi">
          {reflections.map((item) => {
            const active = activeReflection?.week_start === item.week_start;
            return (
              <button
                key={item.week_start}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedWeek(item.week_start)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#4F319C] text-white'
                    : 'border border-[#DFE5EF] bg-white text-[#475569] hover:bg-[#F8F9FA]'
                }`}
              >
                <span>{formatWeekRangeId(item.week_start)}</span>
                {item.week_start === thisWeekStart && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F0E8FF] text-[#4F319C]'
                  }`}>
                    Minggu ini
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {activeReflection ? (
        <>
          <section className={journalPanelClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[#F0E8FF] px-3.5 py-1.5 text-xs font-semibold text-[#4F319C]">
                  {formatWeekRangeId(activeReflection.week_start)}
                </span>
                {activeReflection.week_start === thisWeekStart && (
                  <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                    Minggu berjalan
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B]">
                Diperbarui {new Date(activeReflection.generated_at).toLocaleString('id-ID')}
              </p>
            </div>

            {isLowData && (
              <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                Catatan minggu ini masih kurang dari 3 hari. Tetap rutin check-in agar rangkuman mingguan makin akurat.
              </p>
            )}

            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Konsistensi Check-in</p>
                <p className="mt-2 font-display text-2xl font-bold text-[#111827]">
                  {daysRecorded} <span className="text-sm font-medium text-[#64748B]">dari 7 hari</span>
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#4F319C]"
                    style={{ width: `${daysPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#64748B]">
                  Streak: <strong className="text-[#111827]">{streakDays} hari beruntun</strong>
                </p>
              </article>

              <article className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Suasana Hati</p>
                <p className="mt-2 font-display text-2xl font-bold text-[#111827]">
                  {avgMood !== null ? (
                    <>
                      {String(avgMood).replace('.', ',')} <span className="text-sm font-medium text-[#64748B]">/ 5</span>
                    </>
                  ) : (
                    <span className="text-base font-medium text-[#64748B]">Belum tercatat</span>
                  )}
                </p>
                <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${moodDelta.toneClass}`}>
                  {moodDelta.text}
                </span>
              </article>

              <article className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Energi & Stres</p>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#475569]">
                      Energi: <strong className="text-[#111827]">{avgEnergy !== null ? `${String(avgEnergy).replace('.', ',')}/5` : '—'}</strong>
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${energyDelta.toneClass}`}>
                      {energyDelta.text}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#475569]">
                      Stres: <strong className="text-[#111827]">{avgStress !== null ? `${String(avgStress).replace('.', ',')}/5` : '—'}</strong>
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stressDelta.toneClass}`}>
                      {stressDelta.text}
                    </span>
                  </div>
                </div>
              </article>

              <article className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Tidur & Pemulihan</p>
                <p className="mt-2 font-display text-2xl font-bold text-[#111827]">
                  {avgSleep !== null ? (
                    <>
                      {String(avgSleep).replace('.', ',')} <span className="text-sm font-medium text-[#64748B]">jam/malam</span>
                    </>
                  ) : (
                    <span className="text-base font-medium text-[#64748B]">Tidur —</span>
                  )}
                </p>
                <p className="mt-2 text-xs text-[#64748B]">
                  {plansCompleted} dari {plansSelected} rencana selesai · {feedbackHelpful} dinilai membantu
                </p>
              </article>
            </div>
          </section>

          <section className={journalPanelClass}>
            <header>
              <h2 className="font-display text-xl font-bold text-[#111827]">Pertanyaan Refleksi Minggu Ini</h2>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Tulis jawaban singkat untuk dirimu sendiri — catatan ini tersimpan pribadi dan tidak dibagikan ke siapa pun.
              </p>
            </header>

            <div className="mt-5 space-y-4">
              {activeReflection.reflection_questions.map((question, idx) => {
                const key = String(idx);
                const val = draftNotes[key] ?? '';
                return (
                  <div key={question} className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#F0E8FF] font-mono text-xs font-bold text-[#4F319C]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`reflection-note-${key}`} className="block text-sm font-semibold leading-6 text-[#111827]">
                          {question}
                        </label>
                        <textarea
                          id={`reflection-note-${key}`}
                          rows={2}
                          maxLength={500}
                          value={val}
                          onChange={(event) =>
                            setDraftNotes((prev) => ({ ...prev, [key]: event.target.value }))
                          }
                          placeholder="Tulis refleksi singkatmu di sini…"
                          className={`${journalInputClass} mt-2.5 bg-white`}
                        />
                        <p className="mt-1 text-right text-[10px] text-[#64748B]">{val.length}/500</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAF2] pt-4">
              <p className="text-xs text-[#64748B]">
                Kamu bisa memperbarui jawaban refleksi kapan saja selama minggu berjalan maupun untuk arsip minggu sebelumnya.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveNotes()}
                className={journalButtonClass}
              >
                {busy ? 'Menyimpan…' : 'Simpan catatan refleksi'}
              </button>
            </div>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DCFA] bg-[#F7F3FF] px-5 py-4">
            <div>
              <p className="text-sm font-bold text-[#21005E]">Tindak Lanjut Cepat</p>
              <p className="text-xs text-[#5B4591]">Lanjutkan ke langkah berikutnya berdasarkan hasil refleksimu.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onCheckin}
                className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#4F319C] transition hover:bg-[#F0E8FF]"
              >
                Catat Kondisi Hari Ini
              </button>
              <button
                type="button"
                onClick={onInsights}
                className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#4F319C] transition hover:bg-[#F0E8FF]"
              >
                Lihat Wawasan Pola
              </button>
              <button
                type="button"
                onClick={onRecovery}
                className="rounded-full bg-[#4F319C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3E267F]"
              >
                Buka Rencana Pemulihan
              </button>
            </div>
          </section>
        </>
      ) : (
        <section className={journalPanelClass}>
          <div className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-6 text-center sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#111827]">Belum ada refleksi mingguan tersimpan</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#64748B]">
              Refleksi mingguan merangkum konsistensi check-in, rata-rata mood, energi, stres, tidur, serta rencana pemulihanmu selama 7 hari disertai pertanyaan jurnal pribadi.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void generateWeek()}
              className={`${journalButtonClass} mt-5`}
            >
              {busy ? 'Membuat…' : 'Buat refleksi minggu ini'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

