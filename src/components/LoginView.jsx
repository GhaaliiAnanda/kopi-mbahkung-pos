import { useState } from 'react';
import { Lock, Mail, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function LoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message?.toLowerCase().includes('fetch') || error.status === 0) {
          setErrorMsg('Gagal terhubung ke server. Periksa koneksi Wi-Fi atau internet Anda.');
        } else {
          setErrorMsg('Email atau kata sandi tidak sesuai.');
        }
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F2EB] px-4 py-8">
      <div className="w-full max-w-sm rounded-xl border border-[#E4DFD5] bg-white p-7 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo.png"
            alt="Logo Kopi MbahKung"
            className="mb-4 h-24 w-24 rounded-full border border-[#E4DFD5] object-cover shadow-xs"
          />
          <h1 className="text-xl font-bold tracking-tight text-[#1C1917]">
            Kopi MbahKung POS
          </h1>
          <p className="mt-1 text-xs font-medium text-[#1C1917]/60">
            Masuk dengan akun Kasir atau Owner untuk melanjutkan
          </p>
        </div>

        {errorMsg && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/80">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1C1917]/40" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@kopimbahkung.id"
                className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 py-2.5 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#1C1917]/35 focus:border-[#B45309] focus:bg-white focus:outline-none"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[#1C1917]/80">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1C1917]/40" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#E4DFD5] bg-[#F5F2EB]/40 py-2.5 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#1C1917]/35 focus:border-[#B45309] focus:bg-white focus:outline-none"
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="tactile-press flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memeriksa Akun...</span>
              </>
            ) : (
              <span>Masuk ke Kasir</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
