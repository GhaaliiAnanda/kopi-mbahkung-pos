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
    <main className="flex min-h-dvh items-center justify-center bg-[#F2F2F7] px-4 py-8">
      <div className="ios-card w-full max-w-sm p-6 sm:p-7">
        <div className="flex flex-col items-center border-b border-[#E5E5EA] pb-5 text-center">
          <img
            src="/logo.png"
            alt="Logo Kopi MbahKung"
            width="88"
            height="88"
            fetchPriority="high"
            className="mb-3.5 h-[88px] w-[88px] rounded-full border border-[#D1D1D6] object-cover"
          />
          <h1 className="text-[22px] font-bold tracking-tight text-[#1C1C1E]">
            Kopi MbahKung POS
          </h1>
          <p className="mt-1 text-[13px] text-[#5C5C62]">
            Masuk dengan akun Kasir atau Owner
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-medium text-[#1C1C1E]">
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5C62]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@toko.id"
                className="min-h-[46px] w-full rounded-[10px] border border-[#D1D1D6] bg-[#F7F7FA] py-2 pl-9 pr-3 text-[15px] text-[#1C1C1E] placeholder:text-[#5C5C62] focus:border-[#92400E] focus:bg-white"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-[13px] font-medium text-[#1C1C1E]">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5C62]"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="min-h-[46px] w-full rounded-[10px] border border-[#D1D1D6] bg-[#F7F7FA] py-2 pl-9 pr-3 text-[15px] text-[#1C1C1E] placeholder:text-[#5C5C62] focus:border-[#92400E] focus:bg-white"
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="tactile-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#B45309] px-4 text-[15px] font-semibold text-white hover:bg-[#92400E] disabled:opacity-55"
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
