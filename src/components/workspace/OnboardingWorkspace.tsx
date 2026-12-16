'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { apiRequest } from '../../lib/api';
import BrandLogo from '../shared/BrandLogo';
import { ThemeToggle } from '../shared/ThemeProvider';
import {
  AvatarCharacterPicker,
  resolveAvatarCharacter,
  type MoodCharacterVariant,
} from '../shared/MoodBlobCharacter';

type OnboardingProfile = {
  display_name: string;
  birth_year: string;
  activity_profile: 'student' | 'worker' | 'general' | 'other';
  active_start: string;
  active_end: string;
  timezone: string;
};

function ActivityProfileIcon({ profile }: { profile: OnboardingProfile['activity_profile'] }) {
  const common = {
    className: 'h-5 w-5 shrink-0',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  switch (profile) {
    case 'student':
      return <svg {...common}><path d="m3 9 9-5 9 5-9 5-9-5Z" /><path d="M7 11.2V16c3.2 2.4 6.8 2.4 10 0v-4.8M21 9v6" /></svg>;
    case 'worker':
      return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;
    case 'general':
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
    case 'other':
      return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" fill="currentColor" /><circle cx="15" cy="12" r="2" fill="currentColor" /><circle cx="8" cy="18" r="2" fill="currentColor" /></svg>;
  }
}

export default function OnboardingWorkspace({
  initialName,
  initialAvatar = 'calm',
  onComplete,
}: {
  initialName: string;
  initialAvatar?: MoodCharacterVariant;
  onComplete: (displayName: string, avatarCharacter: MoodCharacterVariant) => void;
}) {
  const [profile, setProfile] = useState<OnboardingProfile>({
    display_name: initialName,
    birth_year: '2000',
    activity_profile: 'general',
    active_start: '07:00',
    active_end: '22:00',
    timezone: 'Asia/Jakarta',
  });
  const [avatarCharacter, setAvatarCharacter] = useState<MoodCharacterVariant>(
    resolveAvatarCharacter(initialAvatar)
  );
  const [privacyConsent, setPrivacyConsent] = useState(true);
  const [aiConsent, setAiConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privacyConsent) {
      setError('Persetujuan privasi wajib diberikan.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest('/me/consent', {
        method: 'POST',
        body: JSON.stringify({ consent_type: 'privacy', granted: true, version: '1.0' }),
      });
      await apiRequest('/me/consent', {
        method: 'POST',
        body: JSON.stringify({ consent_type: 'ai_data', granted: aiConsent, version: '1.0' }),
      });
      await apiRequest('/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
            birth_year: parseInt(profile.birth_year) || null,
            avatar_character: avatarCharacter,
        }),
      });
      await apiRequest('/onboarding/complete', {
        method: 'POST',
        body: JSON.stringify({
          display_name: profile.display_name.trim(),
          activity_profile: profile.activity_profile,
          active_hours: `${profile.active_start}-${profile.active_end}`,
          timezone: profile.timezone,
          avatar_character: avatarCharacter,
        }),
      });
      onComplete(profile.display_name.trim(), avatarCharacter);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Onboarding belum dapat diselesaikan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F9FA] px-4 py-6 font-sans text-[#000000] sm:px-6 sm:py-10">
      <section className="mx-auto w-full max-w-[1100px] rounded-[30px] border border-[#E2E8F0] bg-white px-5 py-6 shadow-lg sm:px-8 sm:py-8 lg:px-10 lg:py-10">
        <header className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex w-fit items-center gap-2.5 rounded-full focus:outline-none focus:ring-2 focus:ring-[#4F319C]">
              <BrandLogo className="h-8 w-8 object-contain" />
              <span className="text-lg font-bold text-[#21005E]">MinDive</span>
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <span className="rounded-full bg-[#F5EEFF] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#21005E]">PENGATURAN AWAL</span>
            </div>
          </div>
          <div>
            <h1 className="text-[32px] font-extrabold leading-tight tracking-tight text-[#000000] sm:text-4xl lg:text-[42px]">Sesuaikan Data Dasar Personal</h1>
            <p className="mt-2 text-sm leading-6 text-[#505F76]">Atur rutinitas harian dan preferensi privasi sebelum mulai mencatat kondisi harian.</p>
          </div>
        </header>

        <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,.85fr)]">
          <div className="space-y-8">
            <section className="space-y-4" aria-labelledby="basic-profile-heading">
              <h2 id="basic-profile-heading" className="text-base font-bold text-[#000000]">Profil Dasar</h2>
              <div>
                <p className="mb-2 text-sm font-bold text-[#000000]">Karakter Profil</p>
                <AvatarCharacterPicker
                  value={avatarCharacter}
                  onChange={setAvatarCharacter}
                  compact
                />
              </div>
              <label className="block text-sm font-bold text-[#000000]">
                Nama panggilan
                <input className="mt-2 w-full rounded-full border border-[#E2E8F0] bg-[#F8F9FA] px-4 py-3 text-sm font-normal text-[#000000] outline-none transition placeholder:text-[#64748B] focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" value={profile.display_name} minLength={2} maxLength={40} required onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm font-bold text-[#000000]">
                  Tahun lahir
                  <input className="mt-2 w-full rounded-full border border-[#E2E8F0] bg-[#F8F9FA] px-4 py-3 text-sm font-normal text-[#000000] outline-none transition placeholder:text-[#64748B] focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" type="number" value={profile.birth_year} placeholder="Opsional" onChange={(event) => setProfile({ ...profile, birth_year: event.target.value })} />
                </label>
                <label className="block text-sm font-bold text-[#000000]">
                  Zona waktu
                  <select className="mt-2 w-full rounded-full border border-[#E2E8F0] bg-[#F8F9FA] px-4 py-3 text-sm font-normal text-[#000000] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" value={profile.timezone} onChange={(event) => setProfile({ ...profile, timezone: event.target.value })}>
                    <option value="Asia/Jakarta">Asia/Jakarta</option>
                    <option value="Asia/Makassar">Asia/Makassar</option>
                    <option value="Asia/Jayapura">Asia/Jayapura</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="space-y-4" aria-labelledby="activity-profile-heading">
              <div>
                  <h2 id="activity-profile-heading" className="text-base font-bold text-[#000000]">Profil Aktivitas</h2>
                  <p className="mt-1 text-xs leading-5 text-[#505F76]">Membantu menyesuaikan data dasar tanpa mengubah izin akses.</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3" role="group" aria-labelledby="activity-profile-heading">
                {(['student', 'worker', 'general', 'other'] as const).map((activityProfile) => {
                  const selected = profile.activity_profile === activityProfile;
                  return (
                    <button
                      key={activityProfile}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setProfile({ ...profile, activity_profile: activityProfile })}
                      className={`flex min-h-14 items-center gap-3 rounded-[20px] border-2 px-3 py-3 text-left text-sm font-bold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F319C] focus-visible:ring-offset-2 sm:px-4 ${selected ? 'border-[#4F319C] bg-[#F5EEFF] text-[#21005E]' : 'border-[#E2E8F0] bg-[#F8F9FA] text-[#000000] hover:border-[#CBD5E1]'}`}
                    >
                      <ActivityProfileIcon profile={activityProfile} />
                      <span>{{ student: 'Pelajar/Mahasiswa', worker: 'Pekerja', general: 'Umum', other: 'Lainnya' }[activityProfile]}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] font-bold uppercase tracking-wide text-[#505F76]">
                  Mulai aktivitas
                  <input className="mt-2 w-full rounded-full border border-[#E2E8F0] bg-[#F8F9FA] px-4 py-2.5 font-mono text-sm text-[#000000] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" type="time" value={profile.active_start} onChange={(event) => setProfile({ ...profile, active_start: event.target.value })} />
                </label>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-[#505F76]">
                  Akhir aktivitas
                  <input className="mt-2 w-full rounded-full border border-[#E2E8F0] bg-[#F8F9FA] px-4 py-2.5 font-mono text-sm text-[#000000] outline-none transition focus:border-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF]" type="time" value={profile.active_end} onChange={(event) => setProfile({ ...profile, active_end: event.target.value })} />
                </label>
              </div>
            </section>
          </div>

          <section className="space-y-3" aria-labelledby="privacy-consent-heading">
            <h2 id="privacy-consent-heading" className="text-base font-bold text-[#000000]">Privasi dan Persetujuan</h2>
            <label className="flex cursor-pointer select-none items-start gap-3 rounded-[20px] border border-[#E2E8F0] bg-[#F8F9FA] p-4">
              <input className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-[#CBD5E1] text-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF] focus:ring-offset-0" type="checkbox" checked={privacyConsent} onChange={(event) => setPrivacyConsent(event.target.checked)} required />
              <span>
                <span className="block text-sm font-bold text-[#000000]">Persetujuan Privasi (Wajib)</span>
                <span className="mt-1 block text-xs leading-5 text-[#505F76]">Catatan emosiku bersifat pribadi dan dilindungi dengan pembatasan akses per baris, serta tidak digunakan untuk diagnosis medis. Baca <Link href="/privacy" className="font-bold text-[#4F319C] underline">Kebijakan Privasi</Link>.</span>
              </span>
            </label>
            <label className="flex cursor-pointer select-none items-start justify-between gap-4 rounded-[20px] border border-[#E2E8F0] bg-[#F8F9FA] p-4">
              <span>
                <span className="block text-sm font-bold text-[#000000]">Konteks AI Companion (Opsional)</span>
                <span className="mt-1 block text-xs leading-5 text-[#505F76]">Izinkan AI Companion membaca ringkasan wawasan pola. Secara bawaan, fitur ini nonaktif.</span>
              </span>
              <input className="mt-1 h-5 w-5 shrink-0 rounded-sm border-[#CBD5E1] text-[#4F319C] focus:ring-2 focus:ring-[#E8DDFF] focus:ring-offset-0" type="checkbox" checked={aiConsent} onChange={(event) => setAiConsent(event.target.checked)} />
            </label>
          </section>

          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 lg:col-span-2">{error}</p>}
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4F319C] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#402783] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 lg:col-start-2" disabled={busy || !privacyConsent}>
            {busy ? 'Menyimpan…' : 'Selesaikan Pengaturan'} <span aria-hidden="true">→</span>
          </button>
        </form>
      </section>
    </main>
  );
}
