'use client';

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
  todayCheckedIn: boolean;
  loading: boolean;
  onRangeChange: (range: '7' | '14' | '30') => void;
  onCheckin: () => void;
  onInsights: () => void;
  onWarnings: () => void;
  onRecovery: () => void;
};

const panelClass = 'rounded-[22px] border border-[#E5E7EB] bg-[#FBFAFC] p-5 sm:p-6';
const chartColors = { mood: '#6B45B7', energy: '#4784D4', stress: '#FB923C', sleep: '#6B45B7' };

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function baselineLabel(status?: string) {
  switch (status) {
    case 'active': return 'Data dasar personal aktif';
    case 'provisional': return 'Data dasar sementara';
    case 'insufficient_data': return 'Menyusun data dasar';
    default: return 'Data dasar belum tersedia';
  }
}

function ChartPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={panelClass}>
      <h2 className="mb-4 text-sm font-bold text-[#172033]">{title}</h2>
      <div className="h-56 w-full" aria-label={title}>{children}</div>
    </section>
  );
}

function ChartEmptyState() {
  return <div className="flex h-full items-center justify-center text-center text-xs text-[#64748B]">Belum ada catatan dalam rentang ini.</div>;
}

export default function DashboardOverview({
  displayName, avatarCharacter = 'calm', summary, recommendations, range, todayCheckedIn, loading, onRangeChange,
  onCheckin, onInsights, onWarnings, onRecovery,
}: DashboardOverviewProps) {
  const firstName = displayName.trim().split(/\s+/)[0] || 'Teman';
  const dateLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date()).toUpperCase();
  const isEmpty = summary?.empty_state ?? false;
  const insight = summary?.latest_insight;
  const warning = summary?.active_warning;
  const activePlan = summary?.active_plan;
  const latestSleep = summary?.charts.sleep.at(-1)?.hours;
  const latestStress = summary?.charts.energy_stress.at(-1)?.stress;
  const firstRecommendation = recommendations[0];
  const progressWidth = (value: number | undefined, max: number) => value == null ? '0%' : `${Math.max(0, Math.min(100, value / max * 100))}%`;

  return (
    <MindiveLoadingTransition
      loading={loading && !summary}
      fullScreen={false}
      message="Menyiapkan ringkasan wellbeing…"
      submessage="Menghitung streak, grafik, dan wawasan terbarumu"
    >
      <div className="space-y-6 font-sans text-[#111827]">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.1em] text-[#64748B]">{dateLabel}{summary ? ` · ${summary.streak} HARI BERUNTUN` : ''}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-black sm:text-[38px]">Halo, {firstName}!</h1>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onWarnings} aria-label="Notifikasi dan pengingat kesejahteraan" className="grid h-11 w-11 place-items-center rounded-full border border-[#DFE5EF] bg-[#F8F9FB] text-lg text-[#111827] transition hover:border-[#A78BFA] hover:bg-white">♧</button>
          <button type="button" onClick={onCheckin} className="inline-flex items-center gap-2 rounded-full bg-[#4F319C] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#3E267F]">⊕ <span>{todayCheckedIn ? 'Lihat catatan hari ini' : 'Catat hari ini'}</span></button>
        </div>
      </header>

      {!summary && !loading && <section className={panelClass} role="status"><p className="text-sm text-[#475569]">Ringkasan belum dapat dimuat. Coba muat ulang saat layanan tersedia.</p></section>}

      {summary && <>
        <section className="grid gap-4 xl:grid-cols-[1.38fr_1fr]" aria-label="Ringkasan kesejahteraan">
          <article className="flex min-h-[250px] items-center justify-between gap-4 rounded-[30px] border border-[#DDCEFF] bg-[#F5EEFF] p-6 sm:p-8">
            <div className="max-w-[390px]">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#21005E]"><span className="h-2 w-2 rounded-full bg-[#A78BFA]"/>{baselineLabel(summary.baseline_status)}</div>
              <p className="mt-2 font-mono text-[11px] text-[#21005E]">{summary.consistency.recorded_days} catatan · tampilan {range} hari</p>
              <h2 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-[#21005E]">{summary.baseline_status === 'active' ? 'Ringkasan kesejahteraanmu' : 'Data dasar personalmu sedang disusun'}</h2>
              <p className="mt-3 text-sm leading-6 text-[#505F76]">{isEmpty ? 'Mulai dengan mencatat kondisi harianmu. MinDive mempelajari catatanmu sendiri dan tidak memberikan diagnosis.' : 'Ringkasan suasana hati, energi, dan istirahatmu berasal dari catatan harian, bukan diagnosis.'}</p>
              {summary.baseline_status !== 'active' && <p className="mt-2 text-xs text-[#505F76]">{summary.consistency.recorded_days} dari {summary.consistency.required_for_active} catatan untuk mengaktifkan data dasar personal.</p>}
            </div>
            <MoodBlobCharacter variant={avatarCharacter} className="h-28 w-28 shrink-0 object-contain sm:h-32 sm:w-32" />
          </article>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <article className={panelClass}>
              <div className="flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Tidur</p><span className="text-xl text-[#4F319C]" aria-hidden="true">☾</span></div>
              <div className="mt-1 flex items-baseline gap-2"><strong className="text-2xl text-black">{latestSleep == null ? '—' : latestSleep.toFixed(1)}</strong><span className="text-sm text-[#64748B]">jam</span></div>
              <p className="mt-1 text-xs text-[#64748B]">{latestSleep == null ? 'Belum ada catatan tidur dalam rentang ini' : 'Dari catatan harian terbarumu'}</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EDF0F5]"><div className="h-full rounded-full bg-[#4F319C]" style={{ width: progressWidth(latestSleep, 10) }}/></div>
            </article>
            <article className={panelClass}>
              <div className="flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">Stres</p><span className="text-xl text-[#B45309]" aria-hidden="true">ϟ</span></div>
              <div className="mt-1 flex items-baseline gap-2"><strong className="text-2xl text-black">{latestStress == null ? '—' : latestStress.toFixed(1)}</strong><span className="text-sm text-[#64748B]">/ 5</span></div>
              <p className="mt-1 text-xs text-[#64748B]">{latestStress == null ? 'Belum ada catatan stres dalam rentang ini' : 'Tingkat stres yang kamu catat'}</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EDF0F5]"><div className="h-full rounded-full bg-[#FB923C]" style={{ width: progressWidth(latestStress, 5) }}/></div>
            </article>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.38fr_1fr]" aria-label="Pola dan pemulihan">
          <article className="flex min-h-[188px] flex-col justify-between rounded-[30px] bg-[#4F319C] p-6 text-white shadow-[0_10px_18px_rgba(50,35,85,0.14)] sm:p-7">
            <div className="flex items-center justify-between gap-3"><p className="text-[11px] font-bold uppercase tracking-wide text-white/80">✧ Analisis pola</p><span className="font-mono text-[10px] text-white/75">{insight ? `${formatDate(insight.period.start)} – ${formatDate(insight.period.end)} · n = ${insight.sample_size}` : 'Berdasarkan catatanmu'}</span></div>
            <p className="mt-5 text-xl font-bold leading-snug">{insight?.summary || (isEmpty ? 'Pola kesejahteraanmu akan muncul setelah kamu mulai mencatat.' : 'Terus catat kondisi harianmu untuk memahami pola personal dengan lebih jelas.')}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-white/75">{warning ? 'Ada sinyal perubahan pola. Tinjau untuk memahami konteksnya.' : `${summary.consistency.recorded_days} catatan membentuk ringkasan personalmu.`}</span><button type="button" onClick={warning ? onWarnings : onInsights} className="text-xs font-bold text-white hover:underline">{warning ? 'Tinjau pengingat' : 'Lihat pola'} →</button></div>
          </article>

          <article className={panelClass}>
            <div className="flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-wide text-[#4F319C]">Pemulihan adaptif</p><span className="text-xs text-[#64748B]">{firstRecommendation?.duration_minutes ? `${firstRecommendation.duration_minutes} menit` : ''}</span></div>
            <h2 className="mt-4 text-lg font-bold leading-snug text-black">{activePlan?.title || firstRecommendation?.title || 'Jeda singkat bisa menjadi awal yang baik'}</h2>
            <p className="mt-1 text-sm leading-5 text-[#64748B]">{activePlan?.description || firstRecommendation?.description || 'Saran pemulihan akan muncul di sini jika tersedia, berdasarkan catatan harianmu.'}</p>
            <button type="button" onClick={onRecovery} className="mt-4 rounded-full bg-[#EBDDFF] px-5 py-2.5 text-sm font-bold text-[#21005E] transition hover:bg-[#DCC7FF]">{activePlan ? 'Buka rencana pemulihan' : firstRecommendation ? 'Lihat saran pemulihan' : 'Lihat rencana pemulihan'}</button>
          </article>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFE5EF] bg-white px-5 py-4" aria-label="Status catatan harian">
          <div><p className="text-sm font-bold text-[#172033]">Catatan hari ini</p><p className="mt-1 text-xs text-[#64748B]">{todayCheckedIn ? 'Kamu sudah mencatat kondisi hari ini.' : 'Catatan singkat membantumu memahami kesejahteraan dari waktu ke waktu.'}</p></div>
          <button type="button" onClick={onCheckin} className="text-xs font-bold text-[#4F319C] hover:underline">{todayCheckedIn ? 'Tinjau catatan' : 'Mulai mencatat'} →</button>
        </section>

        <details className="group rounded-2xl border border-[#DFE5EF] bg-white p-5">
          <summary className="cursor-pointer text-sm font-bold text-[#172033]">Jelajahi tren kesejahteraan · {range} hari</summary>
          <div className="mt-4 flex items-center justify-end gap-2">
            <label htmlFor="dashboard-range" className="text-xs font-medium text-[#64748B]">Rentang</label>
            <select id="dashboard-range" value={range} onChange={(event) => onRangeChange(event.target.value as '7'|'14'|'30')} className="rounded-full border border-[#DFE5EF] bg-white px-3 py-2 text-xs text-[#475569] outline-none focus:border-[#4F319C]">
              <option value="7">7 hari</option><option value="14">14 hari</option><option value="30">30 hari</option>
            </select>
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            <ChartPanel title="Suasana hati"><>{summary.charts.mood.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={summary.charts.mood} margin={{top:8,right:8,bottom:0,left:-18}}><CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={formatDate} tick={{fill:'#64748B',fontSize:10}}/><YAxis domain={[1,5]} ticks={[1,2,3,4,5]} tick={{fill:'#64748B',fontSize:10}}/><Tooltip labelFormatter={(label)=>formatDate(String(label))}/><Line type="monotone" dataKey="value" name="Suasana hati" stroke={chartColors.mood} strokeWidth={2.5} dot={{r:3}} connectNulls/></LineChart></ResponsiveContainer> : <ChartEmptyState/>}</></ChartPanel>
            <ChartPanel title="Energi dan stres"><>{summary.charts.energy_stress.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={summary.charts.energy_stress} margin={{top:8,right:8,bottom:0,left:-18}}><CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={formatDate} tick={{fill:'#64748B',fontSize:10}}/><YAxis domain={[1,5]} ticks={[1,2,3,4,5]} tick={{fill:'#64748B',fontSize:10}}/><Tooltip labelFormatter={(label)=>formatDate(String(label))}/><Legend wrapperStyle={{color:'#475569',fontSize:10}}/><Line type="monotone" dataKey="energy" name="Energi" stroke={chartColors.energy} strokeWidth={2.5} dot={{r:3}} connectNulls/><Line type="monotone" dataKey="stress" name="Stres" stroke={chartColors.stress} strokeWidth={2.5} dot={{r:3}} connectNulls/></LineChart></ResponsiveContainer> : <ChartEmptyState/>}</></ChartPanel>
            <ChartPanel title="Tidur"><>{summary.charts.sleep.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={summary.charts.sleep} margin={{top:8,right:8,bottom:0,left:-18}}><CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={formatDate} tick={{fill:'#64748B',fontSize:10}}/><YAxis domain={[0,12]} tick={{fill:'#64748B',fontSize:10}}/><Tooltip labelFormatter={(label)=>formatDate(String(label))}/><Bar dataKey="hours" name="Jam tidur" fill={chartColors.sleep} radius={[5,5,0,0]}/></BarChart></ResponsiveContainer> : <ChartEmptyState/>}</></ChartPanel>
          </div>
        </details>
        <p className="text-[11px] text-[#64748B]">MinDive bukan alat diagnosis medis. Wawasan merangkum catatanmu dan tidak menyatakan hubungan sebab-akibat.</p>
      </>}
      </div>
    </MindiveLoadingTransition>
  );
}
