'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BrandLogo from '../components/shared/BrandLogo';

interface LandingProps {
  onStartCheckIn?: () => void;
  onExplorePatterns?: () => void;
  onOpenWebApp?: () => void;
}

const LOOP_STEPS = [
  {
    number: '1. Catat',
    image: '/images/mood-step-catat.png',
    description:
      'Pencatatan kondisi harian selama 2 menit dengan karakter Mood Blob 3D, pengaturan energi, durasi tidur, dan refleksi pribadi.',
  },
  {
    number: '2. Analisis',
    image: '/images/mood-step-analisis.png',
    description:
      'Sistem analisis menyusun data dasar personal (n ≥ 7) dan mengenali perubahan awal pada pola kesejahteraan.',
  },
  {
    number: '3. Rekomendasi',
    image: '/images/mood-step-rekomendasi.png',
    description:
      'Dapatkan saran pemulihan sederhana yang disesuaikan dengan pola stres dan tidurmu saat ini.',
  },
  {
    number: '4. Evaluasi',
    image: '/images/mood-step-evaluasi.png',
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
  const handleLogin = () => router.push('/login');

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
              onClick={handleLogin}
              className="transition hover:text-[#111827]"
            >
              Web App
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleLogin}
              className="hidden rounded-full bg-[#2E1065] px-6 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-purple-900/10 transition hover:bg-[#3B0764] md:inline-flex"
            >
              Open Web App
            </button>
            <button
              type="button"
              onClick={handleLogin}
              className="hidden rounded-full border border-[#E5E1EC] px-5 py-2.5 text-[13px] font-semibold text-[#2E1065] transition hover:bg-[#F5F3FA] md:inline-flex"
            >
              Login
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
              handleLogin();
            }}
            className="mt-1 w-full rounded-full bg-[#2E1065] px-4 py-3 text-left text-sm font-semibold text-white transition hover:bg-[#3B0764]"
          >
            Open Web App
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogin();
            }}
            className="mt-2 w-full rounded-full border border-[#E5E1EC] px-4 py-3 text-left text-sm font-semibold text-[#2E1065] transition hover:bg-[#F5F3FA]"
          >
            Login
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
        <section id="how-it-works" className="bg-[#FAF9FC] py-20 md:py-28">
          <div className="mx-auto max-w-screen-2xl px-6 lg:px-12">
            <div className="rounded-[36px] bg-[#F1F0FB] p-6 sm:rounded-[44px] sm:p-10 lg:p-14">
              <div className="mb-10 max-w-3xl sm:mb-14">
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#4F319C] uppercase">
                  SIKLUS PEMAHAMAN YANG BERKELANJUTAN
                </p>
                <h2 className="mt-3 text-[32px] font-extrabold tracking-[-0.02em] text-[#111827] sm:text-[42px] lg:text-[48px]">
                  Dari Catatan Harian hingga Pemulihan Adaptif
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
                {LOOP_STEPS.map((item, index) => (
                  <div
                    key={item.number}
                    className={`relative transition-transform duration-300 hover:-translate-y-1 active:scale-[0.98] ${
                      index === 1 ? 'lg:translate-y-10' : index === 2 ? 'lg:-translate-y-3' : index === 3 ? 'lg:translate-y-5' : 'lg:translate-y-2'
                    }`}
                  >
                    <div aria-hidden="true" className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                      <svg width="24" height="48" viewBox="0 0 24 48" fill="none" className="drop-shadow-sm">
                        <path d="M12 2C8.68629 2 6 4.68629 6 8V36C6 40.4183 9.58172 44 14 44C18.4183 44 22 40.4183 22 36V12" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round"/>
                        <path d="M14 12V36C14 38.2091 12.2091 40 10 40C7.79086 40 6 38.2091 6 36V8C6 4.68629 8.68629 2 12 2C15.3137 2 18 4.68629 18 8V32" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round"/>
                      </svg>
                    </div>

                    <article className={`group flex h-full flex-col overflow-hidden rounded-[28px] p-5 pt-9 shadow-[0_12px_28px_rgba(36,38,61,0.10)] transition-shadow duration-300 hover:shadow-[0_18px_36px_rgba(36,38,61,0.16)] sm:rounded-[32px] sm:p-6 sm:pt-10 ${['bg-[#F1EAFE]', 'bg-[#EAE5FB]', 'bg-[#FFF0D7]', 'bg-[#FCE8F3]'][index]}`}>
                      <h3 className="mb-4 text-lg font-extrabold tracking-tight text-[#182137]">
                        {item.number}
                      </h3>

                      <div className="relative mb-5 flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-white/75 p-3">
                        <Image
                          src={item.image}
                          alt=""
                          width={400}
                          height={400}
                          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <p className="text-[14px] leading-[1.6] text-[#26334A]/90">
                        {item.description}
                      </p>

                      <div className="mt-auto pt-5">
                        <span className="inline-flex h-6 items-center rounded-full bg-white/75 px-3 text-[10px] font-bold tracking-wide text-[#4F319C]">
                          LANGKAH 0{index + 1}
                        </span>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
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
      <footer className="border-t border-[#ECE9F3] bg-white/80">
        <div className="mx-auto max-w-screen-2xl px-6 py-12 lg:px-12 lg:py-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-5">
              <div className="flex items-center gap-3">
                <BrandLogo className="h-8 w-8 object-contain" />
                <div>
                  <p className="text-base font-extrabold tracking-tight text-[#21005E]">MinDive</p>
                  <p className="text-xs font-medium text-[#64748B]">Wawasan Kesejahteraan Personal</p>
                </div>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[#52627A]">
                Pendamping pemahaman pola kesejahteraan harian yang personal, observasional, dan menjaga privasi catatanmu.
              </p>
              <span className="inline-flex items-center rounded-full border border-[#E5DCFA] bg-[#F5EEFF] px-3.5 py-1 text-xs font-semibold text-[#4F319C]">
                SDG 3 — Kehidupan Sehat dan Sejahtera
              </span>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4F319C]">Navigasi</p>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#475569]">
                <li>
                  <a href="#how-it-works" className="transition hover:text-[#4F319C]">Cara Kerja</a>
                </li>
                <li>
                  <a href="#ai-safety" className="transition hover:text-[#4F319C]">Keamanan AI</a>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-[#4F319C]">Masuk</Link>
                </li>
                <li>
                  <Link href="/register" className="transition hover:text-[#4F319C]">Daftar</Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4F319C]">Privasi &amp; Batasan</p>
              <p className="mt-4 text-sm leading-6 text-[#52627A]">
                MinDive adalah alat analisis pola kesejahteraan pribadi, bukan layanan diagnosis medis ataupun layanan darurat. Seluruh catatan pribadimu terlindungi dan tetap berada dalam kendalimu.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#ECE9F3] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
            <p>© 2026 MinDive. Seluruh hak cipta dilindungi.</p>
            <p>Privasi terjaga · Bukan diagnosis medis</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
