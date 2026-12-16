'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiBaseUrl, apiRequest } from '../../lib/api';

type HealthResponse = {
  status?: string;
  version?: string;
  checks?: { database?: string; gemini?: string };
};

export default function ApiConnectionStatus() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setHealth(await apiRequest<HealthResponse>('/health'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const healthy = health?.status === 'ok' || health?.status === 'healthy';

  return (
    <section aria-live="polite" className="service-status rounded-2xl border border-[#494552]/50 bg-[#1C1B1B]/85 p-5 shadow-sm backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">Koneksi layanan MinDive</p>
          <p className="mt-1 text-xs text-[#94A3B8]">API: {apiBaseUrl}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${healthy ? 'bg-emerald-400/15 text-emerald-300' : health ? 'bg-amber-400/15 text-amber-200' : 'bg-white/10 text-[#94A3B8]'}`}>
          {loading ? 'Memeriksa…' : healthy ? 'Terhubung' : health?.status ? `Backend: ${health.status}` : 'Belum terhubung'}
        </span>
      </div>
      {health?.checks && <p className="mt-3 text-xs text-[#94A3B8]">Database: {health.checks.database ?? '—'} · AI: {health.checks.gemini ?? '—'}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-[#FFB4AB]">{error}</p>}
      <button type="button" onClick={() => void loadData()} disabled={loading} className="mt-4 rounded-full bg-gradient-to-r from-[#A78BFA] to-[#FB923C] px-4 py-2 text-sm font-semibold text-[#0A0A0A] transition hover:brightness-110 disabled:opacity-50">
        {loading ? 'Memeriksa…' : 'Cek koneksi lagi'}
      </button>
    </section>
  );
}
