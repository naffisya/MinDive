'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';

type AuthUtilityMode = 'verify-email' | 'forgot-password' | 'reset-password';

const fieldClass = 'mt-1 w-full rounded-xl border border-white/10 bg-[#201F1F] px-4 py-3 text-sm text-white outline-none focus:border-[#A78BFA]';

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : 'Permintaan gagal. Coba lagi.';
}

export default function AuthUtilityPage({ mode }: { mode: AuthUtilityMode }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (mode !== 'reset-password') return;
    const queryToken = new URLSearchParams(window.location.search).get('access_token');
    const hashToken = new URLSearchParams(window.location.hash.slice(1)).get('access_token');
    setAccessToken(queryToken || hashToken || '');
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'forgot-password') {
        const response = await apiRequest<{ message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setNotice(response.message);
      } else {
        if (password !== confirmation) {
          setError('Konfirmasi password belum sama.');
          return;
        }
        if (!accessToken) {
          setError('Token pemulihan tidak ditemukan. Buka kembali tautan dari email.');
          return;
        }
        const response = await apiRequest<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ access_token: accessToken, new_password: password }),
        });
        setNotice(response.message);
      }
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'verify-email'
    ? 'Verifikasi email'
    : mode === 'forgot-password'
      ? 'Lupa password'
      : 'Atur password baru';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050505] px-4 py-10 text-white">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#1C1B1B] p-6 shadow-2xl sm:p-8">
        <Link href="/" className="text-sm font-semibold text-[#CEBDFF]">MinDive</Link>
        <h1 className="mt-6 font-serif text-3xl">{title}</h1>
        {mode === 'verify-email' ? (
          <>
            <p className="mt-3 text-sm leading-6 text-[#CBD5E1]">Jika konfirmasi email diperlukan, buka tautan yang kami kirim ke alamat emailmu sebelum masuk.</p>
            <Link href="/login" className="mt-6 inline-flex rounded-full bg-[#A78BFA] px-5 py-3 text-sm font-semibold text-[#0A0A0A]">Kembali ke login</Link>
          </>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            {mode === 'forgot-password' ? (
              <>
                <p className="text-sm text-[#CBD5E1]">Masukkan email akun. Kami akan menampilkan pesan yang sama agar status akun tetap privat.</p>
                <label className="block text-xs font-semibold">Email
                  <input className={fieldClass} type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} />
                </label>
              </>
            ) : (
              <>
                {!accessToken && <p className="rounded-xl bg-[#FB923C]/10 p-3 text-xs text-[#FBBF24]">Token reset belum terbaca dari tautan. Jika tautan tidak lengkap, minta email reset baru.</p>}
                <label className="block text-xs font-semibold">Password baru
                  <input className={fieldClass} type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />
                </label>
                <label className="block text-xs font-semibold">Konfirmasi password
                  <input className={fieldClass} type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                </label>
              </>
            )}
            {error && <p role="alert" className="text-xs text-[#FFB4AB]">{error}</p>}
            {notice && <p role="status" className="rounded-xl bg-[#A3B18A]/10 p-3 text-xs text-[#C4D5A9]">{notice}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-full bg-[#A78BFA] px-5 py-3 text-sm font-semibold text-[#0A0A0A] disabled:opacity-50">
              {busy ? 'Mengirim…' : mode === 'forgot-password' ? 'Kirim tautan pemulihan' : 'Simpan password baru'}
            </button>
          </form>
        )}
        {mode !== 'verify-email' && <Link href="/login" className="mt-5 block text-center text-xs text-[#94A3B8] hover:text-white">Kembali ke login</Link>}
      </section>
    </main>
  );
}
