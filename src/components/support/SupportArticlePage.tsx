'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { MindiveLoadingTransition } from '../shared/MindiveLoadingScreen';

type SupportArticle = {
  slug: string;
  title: string;
  category: 'article' | 'emergency_contact' | 'professional_reference';
  body_md?: string;
  contact_phone?: string | null;
  verified_at?: string | null;
};

export default function SupportArticlePage({ slug }: { slug: string }) {
  const [article, setArticle] = useState<SupportArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<SupportArticle>(`/support/contents/${encodeURIComponent(slug)}`)
      .then(setArticle)
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Konten dukungan tidak dapat dimuat.'))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <main className="workspace-screen min-h-screen bg-[#FAF9FC] px-4 py-8 text-[#111827] sm:px-6 lg:px-8">
      <article className="mx-auto max-w-4xl">
        <Link href="/support" className="inline-flex rounded-full border border-[#DCE4EF] bg-white px-4 py-2 text-sm font-semibold text-[#4F319C] transition hover:bg-[#F8FAFC]">← Support Center</Link>
        <MindiveLoadingTransition
          loading={loading}
          fullScreen={false}
          message="Memuat pusat bantuan…"
          submessage="Menyiapkan panduan dan kontak terverifikasi"
          className="mt-6"
        >
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          {article && (
            <section className="rounded-[30px] border border-[#DCE4EF] bg-white p-6 shadow-[0_8px_20px_rgba(15,23,42,0.04)] sm:p-8">
              <p className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide ${article.category === 'emergency_contact' ? 'bg-amber-100 text-amber-900' : 'bg-[#F0E8FF] text-[#4F319C]'}`}>{article.category.replaceAll('_', ' ')}</p>
              <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">{article.title}</h1>
              {article.verified_at && <p className="mt-2 text-xs text-[#64748B]">Diverifikasi {new Date(article.verified_at).toLocaleDateString('id-ID')}</p>}
              {article.contact_phone && <a href={`tel:${article.contact_phone}`} className="mt-5 inline-flex rounded-full bg-[#4F319C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3E267F]">Hubungi {article.contact_phone}</a>}
              <div className="mt-6 whitespace-pre-wrap border-t border-[#E5EAF2] pt-6 text-sm leading-7 text-[#475569]">{article.body_md}</div>
            </section>
          )}
        </MindiveLoadingTransition>
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">MinDive bukan layanan darurat dan tidak menggantikan tenaga profesional.</p>
      </article>
    </main>
  );
}
