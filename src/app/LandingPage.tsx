'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import BrandLogo from '../components/shared/BrandLogo';
import MoodBlobCharacter from '../components/shared/MoodBlobCharacter';
import { ThemeToggle } from '../components/shared/ThemeProvider';

interface LandingProps {
  onStartCheckIn?: () => void;
  onExplorePatterns?: () => void;
  onOpenWebApp?: () => void;
}

const LOOP_STEPS: (
  | { number: string; character: 'calm' | 'happy'; description: string }
  | { number: string; icon: string; description: string }
)[] = [
  {
    number: '1. Catat',
    character: 'happy',
    description:
      'Pencatatan kondisi harian selama 2 menit dengan karakter Mood Blob 3D, pengaturan energi, durasi tidur, dan refleksi pribadi.',
  },
  {
    number: '2. Analisis',
    icon: '✦',
    description:
      'Sistem analisis menyusun data dasar personal (n ≥ 7) dan mengenali perubahan awal pada pola kesejahteraan.',
  },
  {
    number: '3. Rekomendasi',
    icon: '≡',
    description:
      'Dapatkan saran pemulihan sederhana yang disesuaikan dengan pola stres dan tidurmu saat ini.',
  },
  {
    number: '4. Evaluasi',
    icon: '↻',
    description:
      'Nilai apakah suatu tindakan membantumu agar rekomendasi berikutnya menyesuaikan hal yang paling efektif untukmu.',
  },
];

export default function LandingPage({
  onStartCheckIn,
  onExplorePatterns,
  onOpenWebApp,
}: LandingProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleStartCheckIn = onStartCheckIn || (() => router.push('/workspace'));
  const handleExplorePatterns = onExplorePatterns || (() => router.push('/workspace'));
  const handleOpenWebApp = onOpenWebApp || (() => router.push('/workspace'));

  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#111827] antialiased font-display">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-[#ECE9F3]/50 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between px-6 py-5 lg:px-12">
          <button onClick={() => router.push('/')} className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-9 object-contain" />
            <span className="text-[17px] font-bold tracking-tight text-[#111827]">
              MinDive
            </span>
          </button>

          <nav className="hidden items-center gap-10 text-[14px] font-medium text-[#4B5563] md:flex">
            <a href="#how-it-works" className="transition hover:text-[#111827]">
              How It Works
            </a>
            <a href="#ai-safety" className="transition hover:text-[#111827]">
              AI Safety
            </a>
            <button
              type="button"
              onClick={handleOpenWebApp}
              className="transition hover:text-[#111827]"
            >
              Web App
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={handleOpenWebApp}
              className="hidden rounded-full bg-[#2E1065] px-6 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-purple-900/10 transition hover:bg-[#3B0764] md:inline-flex"
            >
              Open Web App
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="grid h-11 w-11 place-items-center rounded-full border border-[#E5E1EC] text-[#2E1065] transition hover:bg-[#F5F3FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] md:hidden"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5">
                {mobileMenuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className={`absolute inset-x-4 top-full rounded-2xl border border-[#ECE9F3] bg-white p-3 shadow-xl md:hidden ${mobileMenuOpen ? 'block' : 'hidden'}`}
        >
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-[#4B5563] transition hover:bg-[#F8F6FB]">
            How It Works
          </a>
          <a href="#ai-safety" onClick={() => setMobileMenuOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-[#4B5563] transition hover:bg-[#F8F6FB]">
            AI Safety
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleOpenWebApp();
            }}
            className="mt-1 w-full rounded-full bg-[#2E1065] px-4 py-3 text-left text-sm font-semibold text-white transition hover:bg-[#3B0764]"
          >
            Open Web App
          </button>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-white pt-12 pb-20 md:pt-20 md:pb-32">
          <div className="mx-auto grid max-w-screen-2xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-12 lg:px-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-bold tracking-[0.2em] text-[#6D28D9] uppercase">
                WAWASAN KESEJAHTERAAN PERSONAL
              </p>

              <h1 className="mt-5 text-[44px] leading-[1.05] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-[56px] lg:text-[72px]">
                Pahami Polamu,
                <br />
                Tingkatkan Kesejahteraanmu.
              </h1>

              <p className="mt-6 max-w-[560px] text-[16px] leading-[1.6] text-[#4B5563] lg:text-[18px]">
                MinDive membantu memahami catatan suasana hati harian dengan
                memetakan hubungan antara tidur, stres, dan aktivitas berdasarkan
                data dasarmu, tanpa memberikan diagnosis medis.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartCheckIn}
                  className="inline-flex items-center gap-3 rounded-full bg-[#4C1D95] px-8 py-4 text-[14px] font-bold text-white shadow-xl shadow-purple-900/20 transition hover:bg-[#5B21B6] hover:scale-[1.02] active:scale-95"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5 shrink-0">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v8M8 12h8" />
                  </svg>
                  <span>Mulai Catatan Harian</span>
                </button>

                <button
                  type="button"
                  onClick={handleExplorePatterns}
                  className="inline-flex items-center justify-center rounded-full bg-[#EDE9FE] px-8 py-4 text-[14px] font-bold text-[#4C1D95] transition hover:bg-[#DDD6FE] hover:scale-[1.02] active:scale-95"
                >
                  Jelajahi Analisis Pola
                </button>
              </div>
            </div>

            {/* Hero Right Showcase */}
            <div className="lg:col-span-6">
              <div className="relative flex min-h-[350px] items-center justify-center overflow-visible p-1 sm:min-h-[450px] sm:p-4 lg:min-h-[550px]">
                <Image
                  src="/images/mood-blobs-landing.png"
                  alt="Empat karakter Mood Blob dengan ekspresi gembira, tenang, cemas, dan lelah"
                  width={1376}
                  height={768}
                  priority
                  className="relative z-10 h-auto w-full max-w-[900px] object-contain drop-shadow-[0_24px_32px_rgba(76,29,149,0.12)] lg:w-[115%] lg:max-w-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Closed-Loop Intelligence */}
        <section id="how-it-works" className="bg-[#FAF9FC] py-24 md:py-32">
          <div className="mx-auto max-w-screen-2xl px-6 lg:px-12">
            <p className="text-center text-[11px] font-bold tracking-[0.2em] text-[#6D28D9] uppercase">
              SIKLUS PEMAHAMAN YANG BERKELANJUTAN
            </p>
            <h2 className="mx-auto mt-3 max-w-3xl text-center text-[32px] font-extrabold tracking-[-0.02em] text-[#0F172A] sm:text-[42px] lg:text-[48px]">
              Dari Catatan Harian hingga Pemulihan Adaptif
            </h2>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[220px_220px]">
              {LOOP_STEPS.map((item, index) => (
                <div
                  key={item.number}
                  className={`group relative isolate overflow-hidden rounded-[28px] p-6 shadow-[0_10px_24px_rgba(36,38,61,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(36,38,61,0.16)] active:scale-[0.98] sm:p-8 ${['bg-[#AEE96A]', 'bg-[#FFD83D]', 'bg-[#FF8A3D]', 'bg-[#EA69A8]'][index]} ${index === 0 ? 'lg:row-span-2' : index === 3 ? 'lg:col-span-2' : ''}`}
                >
                  <span aria-hidden="true" className="absolute -right-10 -top-12 -z-10 h-40 w-40 rounded-full bg-white/25 transition-transform duration-500 group-hover:scale-125" />
                  {'character' in item ? (
                    <MoodBlobCharacter variant={item.character} className="h-14 w-14 object-contain transition-transform group-hover:scale-110" />
                  ) : (
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white/65 text-xl font-bold text-[#2E1065] shadow-sm transition-transform group-hover:scale-110`}>
                      {item.icon}
                    </div>
                  )}
                  <div className={`mt-5 ${index === 0 ? 'lg:mt-auto' : ''}`}>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#182137]/65">0{index + 1} / 04</p>
                    <h3 className="mt-2 text-[20px] font-extrabold tracking-tight text-[#182137] sm:text-2xl">
                      {item.number}
                    </h3>
                    <p className="mt-2 max-w-xl text-[14px] leading-[1.6] text-[#26334A]/85 lg:text-[15px]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Banner Guardrails */}
        <section id="ai-safety" className="bg-[#FAF9FC] pb-24 md:pb-32">
          <div className="mx-auto max-w-screen-2xl px-6 lg:px-12">
            <div className="flex flex-col justify-between gap-10 rounded-[48px] bg-gradient-to-r from-[#5B21B6] via-[#4C1D95] to-[#3B0764] px-10 py-16 text-white shadow-2xl md:flex-row md:items-center lg:px-20">
              <div className="max-w-[800px]">
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#DDD6FE] uppercase">
                  DIBANGUN DENGAN BATASAN YANG TRANSPARAN
                </p>
                <h2 className="mt-3 text-[32px] font-extrabold tracking-[-0.02em] sm:text-[42px] lg:text-[48px]">
                  Algoritma Menentukan, AI Menjelaskan.
                </h2>
                <p className="mt-5 text-[14px] leading-[1.6] text-[#EDE9FE] lg:text-[16px] max-w-[640px]">
                  Setiap insight menyertakan rentang pengamatan dan jumlah sampel,
                  menggunakan bahasa observasional, serta menjaga jurnal pribadimu
                  tetap terenkripsi dengan kontrol akses yang ketat.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenWebApp}
                className="inline-flex shrink-0 items-center gap-3 self-start rounded-full bg-white px-10 py-5 text-[15px] font-bold text-[#2E1065] shadow-xl transition hover:bg-[#F5F3FF] hover:scale-105 active:scale-95 md:self-center"
              >
                <span>Buka MinDive Web</span>
                <span aria-hidden="true" className="text-lg">→</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ECE9F3] bg-[#FAF9FC] py-12">
        <div className="mx-auto flex max-w-screen-2xl flex-col items-center justify-between gap-6 px-6 lg:px-12 sm:flex-row text-[13px] font-medium text-[#64748B]">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-7 w-7 object-contain" />
            <p>MinDive · Wawasan Kesejahteraan Personal</p>
          </div>
          <p className="bg-purple-50 px-4 py-1.5 rounded-full text-purple-700">SDG 3 — Kehidupan Sehat dan Sejahtera</p>
        </div>
      </footer>
    </div>
  );
}
