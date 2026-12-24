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
    <main className="flex min-h-dvh items-center justify-center bg-[#F5F2EB] px-4 py-8">
      <div className="w-full max-w-sm rounded-[2px] border-2 border-[#1C1917] bg-white p-7">
        <div className="flex flex-col items-center border-b border-[#1C1917] pb-5 text-center">
          <img
            src="/logo.png"
            alt="Logo Kopi MbahKung"
            width="96"
            height="96"
            fetchPriority="high"
            className="mb-4 h-24 w-24 rounded-full border border-[#1C1917] object-cover"
          />
          <h1 className="text-xl font-extrabold tracking-tight text-[#1C1917]">
            Kopi MbahKung POS
          </h1>
          <p className="mt-1 text-xs font-medium text-[#57534E]">
            Masuk dengan akun Kasir atau Owner untuk melanjutkan
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-[2px] border border-[#991B1B] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@toko.id"
                className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold text-[#1C1917]">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="min-h-[44px] w-full rounded-[2px] border border-[#78716C] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#92400E] focus:bg-white"
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="tactile-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#1C1917] bg-[#B45309] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#92400E] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memeriksa akun...</span>
              </>
            ) : (
              <span>Masuk ke Kasir</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
