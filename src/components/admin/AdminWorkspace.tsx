'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest, readApiSession } from '../../lib/api';
import { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';
import type { WorkspaceView } from '../workspace/WorkspaceApp';

type AdminView = Extract<WorkspaceView, `admin${string}`>;
type Overview = {
  total_users: number;
  new_users_7d?: number;
  checkins_7d: number;
  dau: number;
  wau: number;
  ai_fallback_rate: number;
  activity_profile_distribution?: { activity_profile: string; total: number }[];
};
type AdminUser = {
  user_id: string;
  email: string;
  display_name: string;
  role: 'user' | 'admin';
  activity_profile?: string;
  onboarding_completed: boolean;
  created_at?: string;
};
type AdminUserList = { items: AdminUser[]; page: number; limit: number; total: number };
type Content = {
  id: string;
  slug: string;
  title: string;
  category: 'article' | 'emergency_contact' | 'professional_reference';
  body_md: string;
  contact_phone: string | null;
  published: boolean;
  verified_at: string | null;
};
type ContentInput = Omit<Content, 'id'>;
type Report = {
  from: string;
  to: string;
  rows: { day: string; checkins: number; avg_mood: number | null; avg_energy: number | null; avg_stress: number | null; avg_sleep: number | null }[];
  suppressed_rows?: number;
};
type SystemStatus = {
  api_status: 'ok' | 'degraded' | 'down';
  avg_latency_ms: number;
  ai_fallback_24h: number;
  error_rate: number;
  gemini_status?: string;
  checked_at?: string;
};

const fieldClass = 'mt-1 w-full rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#8062C2] focus:ring-2 focus:ring-[#E8DDFF]';
const panelClass = 'rounded-[30px] border border-[#DCE4EF] bg-white p-6 text-[#111827] shadow-[0_8px_20px_rgba(15,23,42,0.04)]';

function getError(error: unknown) {
  return error instanceof Error ? error.message : 'Permintaan admin gagal.';
}

function dateInputValue(daysAgo = 0) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function AdminWorkspace({ view }: { view: AdminView }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUserList | null>(null);
  const [contents, setContents] = useState<Content[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<'all' | 'user' | 'admin'>('all');
  const [from, setFrom] = useState(dateInputValue(30));
  const [to, setTo] = useState(dateInputValue());
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (view === 'admin') setOverview(await apiRequest<Overview>('/admin/overview'));
      if (view === 'admin-users') {
        const query = new URLSearchParams({ page: '1', limit: '20' });
        if (search.trim()) query.set('search', search.trim());
        if (role !== 'all') query.set('role', role);
        setUsers(await apiRequest<AdminUserList>(`/admin/users?${query}`));
      }
      if (view === 'admin-contents') setContents(await apiRequest<Content[]>('/admin/contents'));
      if (view === 'admin-reports') {
        const query = new URLSearchParams({ from, to, format: 'json' });
        setReport(await apiRequest<Report>(`/admin/reports?${query}`));
      }
      if (view === 'admin-system') setSystem(await apiRequest<SystemStatus>('/admin/system'));
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  }, [from, role, search, to, view]);

  useEffect(() => { void load(); }, [load]);

  async function updateRole(user: AdminUser, nextRole: AdminUser['role']) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/admin/users/${user.user_id}/role`, { method: 'PATCH', body: JSON.stringify({ role: nextRole }) });
      setNotice(`Role untuk ${user.email} diperbarui.`);
      await load();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload: ContentInput = {
      slug: String(data.get('slug')).trim(),
      title: String(data.get('title')).trim(),
      category: String(data.get('category')) as ContentInput['category'],
      body_md: String(data.get('body_md')),
      contact_phone: String(data.get('contact_phone') || '') || null,
      published: data.get('published') === 'on',
      verified_at: String(data.get('verified_at') || '') || null,
    };
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest<Content>(editingContent ? `/admin/contents/${editingContent.id}` : '/admin/contents', {
        method: editingContent ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      setEditingContent(null);
      setNotice('Konten tersimpan.');
      await load();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function deleteContent(content: Content) {
    if (!window.confirm(`Hapus konten "${content.title}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest<void>(`/admin/contents/${content.id}`, { method: 'DELETE' });
      setNotice('Konten dihapus.');
      await load();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function exportCsv() {
    setBusy(true);
    setError('');
    try {
      const session = readApiSession();
      const query = new URLSearchParams({ from, to, format: 'csv' });
      const response = await fetch(`/api-proxy/admin/reports?${query}`, {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(`Ekspor laporan gagal (${response.status}).`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mindora-report-${from}-${to}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 font-sans text-[#111827]">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      <MindiveLoadingTransition
        loading={loading}
        fullScreen={false}
        message="Memuat data admin…"
        submessage="Mengambil metrik platform dan direktori"
      >
        <div className="space-y-5">

      {view === 'admin' && overview && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['Total pengguna', overview.total_users],
            ['Pengguna baru · 7 hari', overview.new_users_7d ?? '—'],
            ['Check-in · 7 hari', overview.checkins_7d],
            ['Pengguna aktif · hari ini', overview.dau],
            ['Pengguna aktif · 7 hari', overview.wau],
            ['Fallback AI', `${(overview.ai_fallback_rate * 100).toFixed(1)}%`],
          ].map(([label, value]) => <article key={String(label)} className={panelClass}><p className="text-xs font-medium text-[#64748B]">{label}</p><p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#111827]">{value}</p></article>)}
          <section className={`${panelClass} sm:col-span-2 xl:col-span-3`}>
            <h2 className="font-display text-lg font-bold tracking-tight">Profil aktivitas pengguna</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              {(overview.activity_profile_distribution ?? []).map((item) => <span key={item.activity_profile} className="rounded-full bg-[#F5EEFF] px-3 py-2 text-xs font-medium text-[#4F319C]">{item.activity_profile}: {item.total}</span>)}
            </div>
            <p className="mt-4 text-[10px] text-[#64748B]">Panel admin hanya menampilkan data agregat, tanpa catatan emosional.</p>
          </section>
        </section>
      )}

      {view === 'admin-users' && (
        <section className={panelClass}>
          <form onSubmit={(event) => { event.preventDefault(); void load(); }} className="mb-5 flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-[#334155]">Cari akun
              <input className={fieldClass} value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <label className="text-xs font-semibold text-[#334155]">Role
              <select className={fieldClass} value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
                <option value="all">Semua</option><option value="user">User</option><option value="admin">Admin</option>
              </select>
            </label>
            <button type="submit" className="rounded-full bg-[#4F319C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3E267F]">Terapkan</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead><tr className="border-b border-[#E5EAF2] text-[#64748B]"><th className="p-3">Nama</th><th className="p-3">Email</th><th className="p-3">Profil</th><th className="p-3">Onboarding</th><th className="p-3">Role</th></tr></thead>
              <tbody>{users?.items.map((user) => <tr key={user.user_id} className="border-b border-[#E5EAF2]">
                <td className="p-3 font-semibold">{user.display_name}</td><td className="p-3">{user.email}</td><td className="p-3">{user.activity_profile ?? '—'}</td><td className="p-3">{user.onboarding_completed ? 'Selesai' : 'Belum'}</td>
                <td className="p-3"><select aria-label={`Role ${user.email}`} disabled={busy} className={fieldClass} value={user.role} onChange={(event) => void updateRole(user, event.target.value as AdminUser['role'])}><option value="user">User</option><option value="admin">Admin</option></select></td>
              </tr>)}</tbody>
            </table>
          </div>
          {users && <p className="mt-3 text-xs text-[#64748B]">{users.total} akun · halaman {users.page}</p>}
        </section>
      )}

      {view === 'admin-contents' && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <form onSubmit={saveContent} className={panelClass}>
            <h2 className="font-display text-2xl font-bold tracking-tight">{editingContent ? 'Ubah konten' : 'Tambah konten'}</h2>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-[#334155]">Slug<input className={fieldClass} name="slug" pattern="[a-z0-9-]{3,80}" defaultValue={editingContent?.slug ?? ''} required /></label>
              <label className="block text-xs font-semibold text-[#334155]">Judul<input className={fieldClass} name="title" maxLength={120} defaultValue={editingContent?.title ?? ''} required /></label>
              <label className="block text-xs font-semibold text-[#334155]">Kategori<select className={fieldClass} name="category" defaultValue={editingContent?.category ?? 'article'}><option value="article">Artikel</option><option value="emergency_contact">Kontak darurat</option><option value="professional_reference">Referensi profesional</option></select></label>
              <label className="block text-xs font-semibold text-[#334155]">Isi<textarea className={fieldClass} name="body_md" rows={6} defaultValue={editingContent?.body_md ?? ''} required /></label>
              <label className="block text-xs font-semibold text-[#334155]">Telepon<input className={fieldClass} name="contact_phone" defaultValue={editingContent?.contact_phone ?? ''} /></label>
              <label className="block text-xs font-semibold text-[#334155]">Tanggal verifikasi<input className={fieldClass} type="datetime-local" name="verified_at" defaultValue={editingContent?.verified_at ? new Date(editingContent.verified_at).toISOString().slice(0, 16) : ''} /></label>
              <label className="flex items-center gap-2 text-xs text-[#334155]"><input type="checkbox" name="published" defaultChecked={editingContent?.published ?? false} className="accent-[#4F319C]" />Publikasikan</label>
              <div className="flex gap-2">
                <button disabled={busy} className="rounded-full bg-[#4F319C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3E267F] disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Menyimpan…' : 'Simpan konten'}</button>
                {editingContent && <button type="button" onClick={() => setEditingContent(null)} className="rounded-full border border-[#DCE4EF] px-4 py-2 text-xs font-semibold text-[#52627A] transition hover:bg-[#F8FAFC]">Batal</button>}
              </div>
            </div>
          </form>
          <section className="space-y-3">
            {contents.map((content) => <article key={content.id} className={panelClass}>
              <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase text-[#4F319C]">{content.category.replaceAll('_', ' ')} · {content.published ? 'published' : 'draft'}</p><h3 className="mt-1 font-semibold">{content.title}</h3><p className="mt-1 text-[10px] text-[#64748B]">/{content.slug}</p></div>
                <div className="flex gap-3 text-xs"><button onClick={() => setEditingContent(content)} className="font-semibold text-[#4F319C]">Ubah</button><button disabled={busy} onClick={() => void deleteContent(content)} className="font-semibold text-red-700">Hapus</button></div>
              </div>
            </article>)}
            {contents.length === 0 && !loading && <p className={panelClass}>Belum ada konten.</p>}
          </section>
        </div>
      )}

      {view === 'admin-reports' && (
        <section className={panelClass}>
          <form onSubmit={(event) => { event.preventDefault(); void load(); }} className="mb-5 flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-[#334155]">Dari<input className={fieldClass} type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
            <label className="text-xs font-semibold text-[#334155]">Sampai<input className={fieldClass} type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
            <button className="rounded-full bg-[#4F319C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3E267F]">Terapkan</button>
            <button type="button" onClick={() => void exportCsv()} disabled={busy} className="rounded-full border border-[#DCE4EF] bg-white px-5 py-2.5 text-xs font-semibold text-[#4F319C] transition hover:bg-[#F8FAFC] disabled:opacity-50">Ekspor CSV</button>
          </form>
          {report && <>
            <p className="mb-3 text-xs text-[#64748B]">{report.from} – {report.to} · {report.suppressed_rows ?? 0} kelompok disembunyikan karena jumlah data kurang dari 10.</p>
            <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs">
              <thead><tr className="border-b border-[#E5EAF2] text-[#64748B]">{['Tanggal', 'Check-in', 'Mood', 'Energi', 'Stres', 'Tidur'].map((label) => <th key={label} className="p-3">{label}</th>)}</tr></thead>
              <tbody>{report.rows.map((row) => <tr key={row.day} className="border-b border-[#E5EAF2]"><td className="p-3">{row.day}</td><td className="p-3">{row.checkins}</td><td className="p-3">{row.avg_mood ?? '—'}</td><td className="p-3">{row.avg_energy ?? '—'}</td><td className="p-3">{row.avg_stress ?? '—'}</td><td className="p-3">{row.avg_sleep ?? '—'}</td></tr>)}</tbody>
            </table></div>
          </>}
        </section>
      )}

      {view === 'admin-system' && system && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Status API', system.api_status],
            ['Latensi rata-rata', `${system.avg_latency_ms} ms`],
            ['Fallback AI · 24 jam', system.ai_fallback_24h],
            ['Error rate', `${(system.error_rate * 100).toFixed(2)}%`],
          ].map(([label, value]) => <article key={String(label)} className={panelClass}><p className="text-xs font-medium text-[#64748B]">{label}</p><p className="mt-2 font-display text-2xl font-bold capitalize">{value}</p></article>)}
          <p className={`${panelClass} sm:col-span-2 xl:col-span-4`}>Gemini: {system.gemini_status ?? 'tidak diketahui'}{system.checked_at && ` · diperiksa ${new Date(system.checked_at).toLocaleString('id-ID')}`}</p>
        </section>
      )}
        </div>
      </MindiveLoadingTransition>
    </div>
  );
}
