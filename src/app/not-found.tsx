import Link from 'next/link';
import MoodBlobCharacter from '../components/shared/MoodBlobCharacter';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9FC] px-6 py-12 text-center text-[#1B1438]">
      <div className="mb-6 flex items-center justify-center">
        <MoodBlobCharacter variant="calm" className="h-28 w-28" priority />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6D28D9]">404</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1B1438] sm:text-4xl">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5B527A]">
        Halaman yang kamu cari tidak tersedia atau mungkin sudah dipindahkan.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center justify-center rounded-full bg-[#4F319C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3F2582]"
      >
        Kembali ke Beranda
      </Link>
    </main>
  );
}
