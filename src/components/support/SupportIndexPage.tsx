'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import BrandLogo from '../shared/BrandLogo';
import { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';

type SupportContent = {
  id: string;
  slug: string;
  title: string;
  category: 'article' | 'emergency_contact' | 'professional_reference';
  verified_at: string | null;
};

export default function SupportIndexPage() {
  const [items, setItems] = useState<SupportContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<SupportContent[]>('/support/contents')
      .then(setItems)
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Konten dukungan tidak dapat dimuat.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="workspace-screen min-h-screen bg-[#FAF9FC] px-4 py-8 text-[#111827] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#111827]">
            <BrandLogo className="h-9 w-9 object-contain" />
            MinDive
          </Link>
          <Link href="/dashboard" className="rounded-full border border-[#DCE4EF] bg-white px-4 py-2 text-sm font-semibold text-[#4F319C] transition hover:bg-[#F8FAFC]">Kembali ke dashboard</Link>
        </header>
        <div className="mt-10 rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_20px_rgba(15,23,42,0.04)] sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">MinDive · Resources</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827] sm:text-4xl">Support Center</h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">Sumber edukasi dan dukungan yang dipublikasikan.</p>
        <MindiveLoadingTransition
          loading={loading}
          fullScreen={false}
          message="Memuat pusat bantuan…"
          submessage="Menyiapkan panduan dan kontak terverifikasi"
          className="mt-6"
        >
          <div className="space-y-3">
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {items.map((item) => (
              <Link key={item.id} href={`/support/${item.slug}`} className="group block rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-5 transition hover:border-[#A78BFA] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8062C2]">
                <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wide ${item.category === 'emergency_contact' ? 'bg-amber-100 text-amber-900' : 'bg-[#F0E8FF] text-[#4F319C]'}`}>{item.category.replaceAll('_', ' ')}</span>
                <h2 className="mt-3 font-display text-lg font-bold text-[#111827] group-hover:text-[#4F319C]">{item.title}</h2>
                {item.verified_at && <p className="mt-2 text-xs text-[#64748B]">Diverifikasi {new Date(item.verified_at).toLocaleDateString('id-ID')}</p>}
              </Link>
            ))}
            {!loading && !error && items.length === 0 && <p className="rounded-2xl border border-dashed border-[#DCE4EF] bg-[#F8FAFC] p-5 text-sm text-[#64748B]">Belum ada konten dukungan terverifikasi yang tersedia.</p>}
          </div>
        </MindiveLoadingTransition>
        </div>
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          MinDive bukan layanan darurat. Jika kamu berada dalam bahaya langsung, hubungi layanan darurat setempat.
        </p>
      </div>
    </main>
  );
}
