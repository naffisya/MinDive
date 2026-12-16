import Link from 'next/link';

type PublicPage = 'about' | 'features' | 'privacy';

const pageContent: Record<PublicPage, { title: string; intro: string; points: string[] }> = {
  about: {
    title: 'Tentang MinDive',
    intro: 'MinDive membantu pengguna memahami pola kesejahteraan dari catatan harian mereka sendiri.',
    points: [
      'MinDive membaca kecenderungan statistik, bukan mendiagnosis kondisi medis.',
      'Analisis menggunakan data check-in, aktivitas, dan kebiasaan istirahat.',
      'Rekomendasi dapat dievaluasi agar pilihan berikutnya lebih sesuai dengan pengalaman pengguna.',
    ],
  },
  features: {
    title: 'Fitur MinDive',
    intro: 'Mulai dari check-in, pahami pola, lalu evaluasi tindakan kecil yang dicoba.',
    points: [
      'Daily Mind Check untuk mood, energi, stres, aktivitas, istirahat, dan catatan opsional.',
      'Dashboard dengan grafik mood, energi dan stres, serta tidur.',
      'Insight dan early warning yang menyertakan periode serta data pendukung.',
      'Recovery plan dengan feedback pengguna untuk membantu penyesuaian rekomendasi.',
      'Journal dan refleksi mingguan untuk meninjau catatan sendiri.',
    ],
  },
  privacy: {
    title: 'Privasi dan keamanan',
    intro: 'Catatan kesejahteraan bersifat pribadi. MinDive menggunakan persetujuan untuk menjelaskan bagaimana data diproses.',
    points: [
      'Persetujuan privasi diminta sebelum onboarding selesai.',
      'Persetujuan penggunaan data oleh AI Companion bersifat opsional dan dapat diubah di pengaturan.',
      'Admin hanya mengelola metadata akun dan konten; data emosional pengguna tidak ditampilkan pada panel admin.',
      'MinDive bukan alat diagnosis medis dan bukan layanan darurat.',
    ],
  },
};

export default function PublicInfoPage({ page }: { page: PublicPage }) {
  const content = pageContent[page];

  return (
    <main className="min-h-screen bg-[#050505] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <Link href="/" className="font-serif text-xl">MinDive</Link>
          <Link href="/login" className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold">Masuk</Link>
        </header>
        <article className="mt-16 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A3B18A]">Personal Wellbeing Intelligence</p>
          <h1 className="mt-3 font-serif text-4xl">{content.title}</h1>
          <p className="mt-5 text-lg leading-8 text-[#CBD5E1]">{content.intro}</p>
          <ul className="mt-8 space-y-4">
            {content.points.map((point) => <li key={point} className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-[#CBD5E1]">{point}</li>)}
          </ul>
          <Link href="/register" className="mt-8 inline-flex rounded-full bg-[#A78BFA] px-6 py-3 text-sm font-semibold text-[#0A0A0A]">Mulai dengan check-in</Link>
        </article>
        <footer className="mt-20 border-t border-white/10 pt-5 text-xs text-[#94A3B8]">Pola bersifat observasional dan bukan diagnosis medis.</footer>
      </div>
    </main>
  );
}
