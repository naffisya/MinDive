'use client';

import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';
import MoodBlobCharacter, { type MoodCharacterVariant } from '../shared/MoodBlobCharacter';

type Insight = {
  id: string;
  summary: string;
  sample_size: number;
  period: { start: string; end: string };
};
type Recommendation = {
  recommendation_type: string;
  title: string;
  description: string;
  duration_minutes: number | null;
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
  active_plan: { title: string; description: string; status: string } | null;
  empty_state: boolean;
};

type DashboardOverviewProps = {
  displayName: string;
  avatarCharacter?: MoodCharacterVariant;
  summary: DashboardSummary | null;
  recommendations: Recommendation[];
  range: '7' | '14' | '30';
  rangeLoading?: boolean;
  todayCheckedIn: boolean;
  loading: boolean;
  onRangeChange: (range: '7' | '14' | '30') => void;
  onCheckin: () => void;
  onInsights: () => void;
  onWarnings: () => void;
  onRecovery: () => void;
};

const cardClass =
  'rounded-[24px] border border-[#DCE4EF] bg-white p-5 shadow-[0_6px_18px_rgba(15,23,42,0.03)]';
const chartSubcardClass =
  'rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 sm:p-5';
const chartColors = {
  mood: '#6B45B7',
  energy: '#4784D4',
  stress: '#FB923C',
  sleep: '#6B45B7',
};

const metricLabels: Record<string, string> = {
  mood: 'Suasana hati',
  mood_score: 'Suasana hati',
  energy: 'Energi',
  energy_score: 'Energi',
  stress: 'Stres',
  stress_score: 'Stres',
  sleep_hours: 'Durasi tidur',
};

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function baselineLabel(status?: string) {
  switch (status) {
    case 'active':
      return 'Data dasar personal aktif';
    case 'provisional':
      return 'Data dasar sementara';
    case 'insufficient_data':
      return 'Menyusun data dasar';
    default:
      return 'Data dasar belum tersedia';
  }
}

function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={chartSubcardClass}>
      <h3 className="mb-3 text-sm font-bold text-[#172033]">{title}</h3>
      <div className="h-56 w-full" aria-label={title}>
        {children}
      </div>
    </section>
  );
}

function ChartEmptyState() {
  return (
    <div className="flex h-full items-center justify-center text-center text-xs text-[#64748B]">
      Belum ada catatan dalam rentang ini.
    </div>
  );
}

export default function DashboardOverview({
  displayName,
  avatarCharacter = 'calm',
  summary,
  recommendations,
  range,
  rangeLoading = false,
  todayCheckedIn,
  loading,
  onRangeChange,
  onCheckin,
  onInsights,
  onWarnings,
  onRecovery,
}: DashboardOverviewProps) {
  const firstName = displayName.trim().split(/\s+/)[0] || 'Teman';
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
    .format(new Date())
    .toUpperCase();

  const isEmpty = summary?.empty_state ?? false;
  const insight = summary?.latest_insight;
  const warning = summary?.active_warning;
  const activePlan = summary?.active_plan;
  const firstRecommendation = recommendations[0];

  const latestMood = summary?.charts.mood.at(-1)?.value;
  const latestEnergy = summary?.charts.energy_stress.at(-1)?.energy;
  const latestStress = summary?.charts.energy_stress.at(-1)?.stress;
  const latestSleep = summary?.charts.sleep.at(-1)?.hours;

  const recordedDays = summary?.consistency.recorded_days ?? 0;
  const targetDays = Math.max(1, summary?.consistency.required_for_active ?? 7);
  const progressDays = Math.min(recordedDays, targetDays);
  const baselinePct = Math.max(0, Math.min(100, Math.round((progressDays / targetDays) * 100)));
  const activeDates = summary?.charts.mood.length
    ? summary.charts.mood.map((point) => point.date)
    : summary?.charts.energy_stress.length
      ? summary.charts.energy_stress.map((point) => point.date)
      : summary?.charts.sleep.map((point) => point.date) ?? [];
  const trendStart = activeDates[0];
  const trendEnd = activeDates[activeDates.length - 1];

  const progressWidth = (value: number | undefined, max: number) =>
    value == null ? '0%' : `${Math.max(0, Math.min(100, (value / max) * 100))}%`;

  return (
    <MindiveLoadingTransition
      loading={loading && !summary}
      fullScreen={false}
      message="Menyiapkan ringkasan wellbeing…"
      submessage="Menghitung streak, grafik, dan wawasan terbarumu"
    >
      <div className="space-y-6 font-sans text-[#111827]">
        {/* Row 1: Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-bold tracking-[0.1em] text-[#64748B]">{dateLabel}</p>
              {summary && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EEFF] px-2.5 py-0.5 text-[11px] font-bold text-[#4F319C]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
                  {summary.streak} hari beruntun
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-[36px]">
              Halo, {firstName}!
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onWarnings}
              aria-label={warning ? 'Ada pengingat dini aktif — tinjau pengingat' : 'Pengingat dini dan notifikasi'}
              title="Pengingat Dini"
              className="relative grid h-11 w-11 place-items-center rounded-full border border-[#DFE5EF] bg-white text-[#334155] transition hover:border-[#A78BFA] hover:bg-[#F5EEFF] hover:text-[#4F319C]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {warning && (
                <span
                  aria-hidden="true"
                  className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#FB923C] ring-2 ring-white"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onCheckin}
              className="inline-flex items-center gap-2 rounded-full bg-[#4F319C] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3E267F]"
            >
              {todayCheckedIn ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
              <span>{todayCheckedIn ? 'Lihat catatan hari ini' : 'Catat hari ini'}</span>
            </button>
          </div>
        </header>

        {!summary && !loading && (
          <section className={cardClass} role="status">
            <p className="text-sm text-[#475569]">
              Ringkasan belum dapat dimuat. Coba muat ulang saat layanan tersedia.
            </p>
          </section>
        )}

        {summary && (
          <>
            {/* Row 2: Hero Card */}
            <section
              aria-label="Ringkasan status kesejahteraan"
              className="flex flex-col-reverse items-start justify-between gap-6 rounded-[28px] border border-[#DDCEFF] bg-[#F5EEFF] p-6 sm:flex-row sm:items-center sm:p-8"
            >
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#21005E]">
                    <span className="h-2 w-2 rounded-full bg-[#A78BFA]" />
                    {baselineLabel(summary.baseline_status)}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${
                      todayCheckedIn
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-white text-[#52627A]'
                    }`}
                  >
                    {todayCheckedIn ? '✓ Sudah check-in hari ini' : 'Belum check-in hari ini'}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-[#21005E] sm:text-[26px]">
                    {summary.baseline_status === 'active'
                      ? 'Ringkasan kesejahteraanmu siap dipantau'
                      : summary.baseline_status === 'provisional'
                        ? 'Data dasar awalmu sudah aktif'
                        : 'Data dasar personalmu sedang disusun'}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-[#505F76]">
                    {isEmpty
                      ? 'Mulai dengan mencatat kondisi harianmu selama 1–2 menit. MinDive merangkum polamu sendiri tanpa memberikan diagnosis.'
                      : 'Ringkasan suasana hati, energi, stres, dan tidurmu dihitung dari catatan harian pribadimu, bukan diagnosis medis.'}
                  </p>
                </div>

                {summary.baseline_status === 'active' ? (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    ✓ Target {targetDays} hari tercapai · Data dasar & Pengingat Dini aktif
                  </p>
                ) : (
                  <div className="max-w-md pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#4F319C]">
                      <span>
                        {recordedDays >= targetDays
                          ? `Target awal ${targetDays} hari tercapai`
                          : 'Progres data dasar awal'}
                      </span>
                      <span>
                        {progressDays} / {targetDays} hari
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          recordedDays >= targetDays ? 'bg-emerald-500' : 'bg-[#4F319C]'
                        }`}
                        style={{ width: `${baselinePct}%` }}
                      />
                    </div>
                  </div>
                )}

                {isEmpty && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onCheckin}
                      className="rounded-full bg-[#4F319C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#3E267F]"
                    >
                      Mulai check-in pertama →
                    </button>
                  </div>
                )}
              </div>

              <div className="grid h-32 w-32 shrink-0 place-items-center self-center rounded-full bg-white/95 shadow-[0_12px_28px_rgba(79,49,156,0.12)] sm:h-36 sm:w-36">
                <MoodBlobCharacter
                  variant={avatarCharacter}
                  className="h-24 w-24 object-contain sm:h-28 sm:w-28"
                  priority
                />
              </div>
            </section>

            {/* Row 3: Active Early Warning Banner */}
            {warning && (
              <section
                aria-label="Pengingat dini aktif"
                className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#FB923C]/50 bg-[#FFF0E7] p-5 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#B45309] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      {warning.severity === 'alert' ? 'Peringatan' : 'Pantau'}
                    </span>
                    <span className="text-xs font-bold text-[#44220B]">
                      Perubahan pola: {metricLabels[warning.metric] ?? warning.metric.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-[#542D15]">
                    {warning.evidence_text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onWarnings}
                  className="shrink-0 self-start rounded-full bg-white px-4 py-2 text-xs font-bold text-[#B45309] shadow-sm transition hover:bg-[#FFF7D6] sm:self-center"
                >
                  Tinjau pengingat →
                </button>
              </section>
            )}

            {/* Row 4: Symmetrical 4-Column Quick Metrics */}
            <section aria-label="Metrik terbaru" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <article className={cardClass}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Suasana Hati</p>
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#F5EEFF] text-[#4F319C]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
                    </svg>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <strong className="text-2xl font-extrabold text-[#111827]">
                    {latestMood == null ? '—' : latestMood.toFixed(1)}
                  </strong>
                  <span className="text-xs font-medium text-[#64748B]">/ 5</span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {latestMood == null ? 'Belum ada catatan' : 'Catatan terbarumu'}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EDF0F5]">
                  <div
                    className="h-full rounded-full bg-[#7C3AED] transition-all duration-500"
                    style={{ width: progressWidth(latestMood, 5) }}
                  />
                </div>
              </article>

              <article className={cardClass}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Energi</p>
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#EAF1FF] text-[#2563EB]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
                    </svg>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <strong className="text-2xl font-extrabold text-[#111827]">
                    {latestEnergy == null ? '—' : latestEnergy.toFixed(1)}
                  </strong>
                  <span className="text-xs font-medium text-[#64748B]">/ 5</span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {latestEnergy == null ? 'Belum ada catatan' : 'Tingkat energi terbaru'}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EDF0F5]">
                  <div
                    className="h-full rounded-full bg-[#4784D4] transition-all duration-500"
                    style={{ width: progressWidth(latestEnergy, 5) }}
                  />
                </div>
              </article>

              <article className={cardClass}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Stres</p>
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#FFF0E7] text-[#B45309]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <strong className="text-2xl font-extrabold text-[#111827]">
                    {latestStress == null ? '—' : latestStress.toFixed(1)}
                  </strong>
                  <span className="text-xs font-medium text-[#64748B]">/ 5</span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {latestStress == null ? 'Belum ada catatan' : 'Tingkat stres tercatat'}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EDF0F5]">
                  <div
                    className="h-full rounded-full bg-[#FB923C] transition-all duration-500"
                    style={{ width: progressWidth(latestStress, 5) }}
                  />
                </div>
              </article>

              <article className={cardClass}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Tidur</p>
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#F0E8FF] text-[#4F319C]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                    </svg>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <strong className="text-2xl font-extrabold text-[#111827]">
                    {latestSleep == null ? '—' : latestSleep.toFixed(1)}
                  </strong>
                  <span className="text-xs font-medium text-[#64748B]">jam</span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {latestSleep == null ? 'Belum ada catatan' : 'Durasi tidur terakhir'}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EDF0F5]">
                  <div
                    className="h-full rounded-full bg-[#4F319C] transition-all duration-500"
                    style={{ width: progressWidth(latestSleep, 10) }}
                  />
                </div>
              </article>
            </section>

            {/* Row 5: Insights & Adaptive Recovery Bento */}
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-12" aria-label="Pola dan pemulihan">
              <article className="flex min-h-[210px] flex-col justify-between rounded-[26px] bg-gradient-to-br from-[#5130A1] to-[#2B106B] p-6 text-white shadow-[0_12px_24px_rgba(43,16,107,0.16)] sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                    ✦ Analisis Pola Terbaru
                  </span>
                  <span className="font-mono text-[11px] text-white/80">
                    {insight
                      ? `${formatDate(insight.period.start)} – ${formatDate(insight.period.end)} · n = ${insight.sample_size}`
                      : 'Berdasarkan catatanmu'}
                  </span>
                </div>

                <p className="mt-5 text-lg font-bold leading-relaxed sm:text-xl">
                  {insight?.summary ||
                    (isEmpty
                      ? 'Pola kesejahteraanmu akan muncul setelah kamu mulai mencatat kondisi harian.'
                      : 'Terus catat kondisi harianmu untuk melihat keterkaitan pola mood, tidur, dan aktivitasmu.')}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
                  <span className="text-xs text-white/80">
                    {warning
                      ? 'Terdeteksi perubahan pola yang perlu diperhatikan.'
                      : `${recordedDays} catatan membentuk ringkasan personalmu.`}
                  </span>
                  <button
                    type="button"
                    onClick={onInsights}
                    className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/25"
                  >
                    Lihat detail pola →
                  </button>
                </div>
              </article>

              <article className={`${cardClass} flex flex-col justify-between p-6 lg:col-span-5`}>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F5EEFF] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#4F319C]">
                      {activePlan ? 'Rencana aktif' : 'Saran #1 Untukmu'}
                    </span>
                    {!activePlan && firstRecommendation?.duration_minutes ? (
                      <span className="text-xs font-semibold text-[#64748B]">
                        {firstRecommendation.duration_minutes} menit
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-4 text-lg font-bold leading-snug text-[#111827]">
                    {activePlan?.title ||
                      firstRecommendation?.title ||
                      'Jeda singkat bisa menjadi awal yang baik'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-6 text-[#64748B]">
                    {activePlan?.description ||
                      firstRecommendation?.description ||
                      'Saran pemulihan ringan akan muncul di sini berdasarkan catatan harianmu.'}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#E5EAF2] pt-4">
                  <button
                    type="button"
                    onClick={onRecovery}
                    className="w-full rounded-full bg-[#EBDDFF] px-5 py-2.5 text-sm font-bold text-[#21005E] transition hover:bg-[#DCC7FF]"
                  >
                    {activePlan ? 'Buka rencana pemulihan →' : 'Pilih aktivitas →'}
                  </button>
                </div>
              </article>
            </section>

            {/* Row 6: Always-Visible Charts with Segmented Range Switcher */}
            <section className={`${cardClass} p-5 sm:p-6`} aria-label="Tren kesejahteraan">
              <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-[#111827]">Tren Kesejahteraan</h2>
                    {rangeLoading ? (
                      <span className="rounded-full bg-[#F5EEFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F319C]">
                        Memuat data…
                      </span>
                    ) : trendStart && trendEnd ? (
                      <span className="rounded-full bg-[#F8FAFC] border border-[#E5EAF2] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                        {activeDates.length} catatan · {formatDate(trendStart)} – {formatDate(trendEnd)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Perkembangan suasana hati, energi, stres, dan durasi tidur selama {range} hari terakhir.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Rentang waktu grafik"
                  className="inline-flex rounded-full border border-[#DCE4EF] bg-[#F8FAFC] p-1"
                >
                  {(['7', '14', '30'] as const).map((option) => {
                    const selected = range === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        disabled={rangeLoading}
                        onClick={() => onRangeChange(option)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-wait ${
                          selected
                            ? 'bg-[#4F319C] text-white shadow-sm'
                            : 'text-[#52627A] hover:text-[#111827]'
                        }`}
                      >
                        {option} Hari
                      </button>
                    );
                  })}
                </div>
              </header>

              <div className={`mt-5 grid grid-cols-1 gap-4 transition-opacity duration-200 xl:grid-cols-3 ${rangeLoading ? 'pointer-events-none opacity-50' : 'opacity-100'}`}>
                <ChartPanel title="Suasana Hati">
                  {summary.charts.mood.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={summary.charts.mood}
                        margin={{ top: 8, right: 12, bottom: 0, left: -18 }}
                      >
                        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatDate}
                          minTickGap={18}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <YAxis
                          domain={[1, 5]}
                          ticks={[1, 2, 3, 4, 5]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, borderColor: '#DCE4EF', fontSize: 12 }}
                          labelFormatter={(label) => formatDate(String(label))}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          name="Suasana hati"
                          stroke={chartColors.mood}
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmptyState />
                  )}
                </ChartPanel>

                <ChartPanel title="Energi & Stres">
                  {summary.charts.energy_stress.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={summary.charts.energy_stress}
                        margin={{ top: 8, right: 12, bottom: 0, left: -18 }}
                      >
                        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatDate}
                          minTickGap={18}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <YAxis
                          domain={[1, 5]}
                          ticks={[1, 2, 3, 4, 5]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, borderColor: '#DCE4EF', fontSize: 12 }}
                          labelFormatter={(label) => formatDate(String(label))}
                        />
                        <Legend wrapperStyle={{ color: '#475569', fontSize: 10 }} />
                        <Line
                          type="monotone"
                          dataKey="energy"
                          name="Energi"
                          stroke={chartColors.energy}
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="stress"
                          name="Stres"
                          stroke={chartColors.stress}
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmptyState />
                  )}
                </ChartPanel>

                <ChartPanel title="Durasi Tidur">
                  {summary.charts.sleep.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.charts.sleep}
                        margin={{ top: 8, right: 12, bottom: 0, left: -18 }}
                      >
                        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatDate}
                          minTickGap={18}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <YAxis
                          domain={[0, 12]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: '#64748B', fontSize: 10 }}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, borderColor: '#DCE4EF', fontSize: 12 }}
                          labelFormatter={(label) => formatDate(String(label))}
                        />
                        <Bar
                          dataKey="hours"
                          name="Jam tidur"
                          fill={chartColors.sleep}
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmptyState />
                  )}
                </ChartPanel>
              </div>
            </section>

            <p className="text-[11px] text-[#64748B]">
              MinDive bukan alat diagnosis medis. Wawasan merangkum catatanmu dan tidak menyatakan hubungan sebab-akibat.
            </p>
          </>
        )}
      </div>
    </MindiveLoadingTransition>
  );
}
