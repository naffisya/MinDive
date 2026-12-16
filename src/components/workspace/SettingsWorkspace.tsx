'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';

type Profile = {
  display_name: string;
  birth_year: number | null;
  activity_profile: 'student' | 'worker' | 'general' | 'other';
  active_hours: string | null;
  timezone: string;
  privacy_consent_at: string | null;
  ai_data_consent: boolean;
};

const panelClass = 'rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_20px_rgba(15,23,42,0.04)] sm:p-7';
const fieldClass = 'mt-1 w-full rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#111827] outline-none transition focus:border-[#8062C2] focus:ring-2 focus:ring-[#E8DDFF]';

export default function SettingsWorkspace() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [aiConsent, setAiConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    apiRequest<Profile>('/me')
      .then((data) => {
        setProfile(data);
        setAiConsent(data.ai_data_consent);
      })
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Profil tidak dapat dimuat.'))
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updated = await apiRequest<Profile>('/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          display_name: profile.display_name.trim(),
          ...(profile.birth_year ? { birth_year: profile.birth_year } : {}),
          activity_profile: profile.activity_profile,
          ...(profile.active_hours ? { active_hours: profile.active_hours } : {}),
          timezone: profile.timezone,
        }),
      });
      setProfile({ ...profile, ...updated });
      await apiRequest('/me/consent', {
        method: 'POST',
        body: JSON.stringify({ consent_type: 'ai_data', granted: aiConsent, version: '1.0' }),
      });
      setNotice('Profil dan preferensi privasi berhasil diperbarui.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Perubahan belum dapat disimpan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <MindiveLoadingTransition
      loading={loading}
      fullScreen={false}
      message="Memuat profil…"
      submessage="Mengambil preferensi dan status persetujuanmu"
    >
      {!profile && !loading && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Profil tidak tersedia.'}
        </p>
      )}
      {profile && (
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
      <form onSubmit={saveProfile} className={panelClass}>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">Profil</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#334155] sm:col-span-2">Nama panggilan
            <input className={fieldClass} value={profile.display_name} minLength={2} maxLength={40} required onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} />
          </label>
          <label className="text-xs font-semibold text-[#334155]">Tahun lahir (opsional)
            <input className={fieldClass} type="number" min="1900" max="2015" value={profile.birth_year ?? ''} onChange={(event) => setProfile({ ...profile, birth_year: event.target.value ? Number(event.target.value) : null })} />
          </label>
          <label className="text-xs font-semibold text-[#334155]">Profil aktivitas
            <select className={fieldClass} value={profile.activity_profile} onChange={(event) => setProfile({ ...profile, activity_profile: event.target.value as Profile['activity_profile'] })}>
              <option value="student">Pelajar/mahasiswa</option><option value="worker">Pekerja</option><option value="general">Umum</option><option value="other">Lainnya</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-[#334155]">Jam aktif tipikal
            <input className={fieldClass} pattern="([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]" placeholder="08:00-17:00" value={profile.active_hours ?? ''} onChange={(event) => setProfile({ ...profile, active_hours: event.target.value || null })} />
          </label>
          <label className="text-xs font-semibold text-[#334155]">Zona waktu
            <input className={fieldClass} value={profile.timezone} required onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} />
          </label>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <button type="submit" disabled={busy} className="mt-5 rounded-full bg-[#4F319C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3E267F] disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button>
      </form>

      <section className={panelClass}>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">Privasi</h2>
        <p className="mt-3 text-sm leading-6 text-[#64748B]">
          Persetujuan penggunaan data oleh AI Companion bersifat opsional. Jika dimatikan, Companion hanya menjawab pertanyaan umum.
        </p>
        <label className="mt-5 flex items-start gap-3 rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-4 text-sm leading-6 text-[#334155]">
          <input className="mt-1 h-4 w-4 shrink-0 accent-[#4F319C]" type="checkbox" checked={aiConsent} onChange={(event) => setAiConsent(event.target.checked)} />
          <span>Izinkan AI Companion menggunakan wawasan dan pengingat saya.</span>
        </label>
        <p className="mt-4 text-xs leading-5 text-[#64748B]">
          {profile.privacy_consent_at ? `Persetujuan privasi tercatat ${new Date(profile.privacy_consent_at).toLocaleDateString('id-ID')}.` : 'Persetujuan privasi belum tercatat.'}
        </p>
        <Link href="/privacy" className="mt-4 inline-flex rounded-full border border-[#DCE4EF] bg-white px-4 py-2 text-sm font-semibold text-[#4F319C] transition hover:bg-[#F8FAFC]">Baca Kebijakan Privasi</Link>
      </section>
        </div>
      )}
    </MindiveLoadingTransition>
  );
}
