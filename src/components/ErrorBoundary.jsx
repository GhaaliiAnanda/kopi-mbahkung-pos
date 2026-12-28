import { Component } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || String(error || 'Terjadi kesalahan saat menampilkan aplikasi.'),
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-[#F5F2EB] px-4 py-8 text-[#1C1917]">
          <div
            role="alert"
            className="w-full max-w-md rounded-[2px] border-2 border-[#1C1917] bg-white p-6"
          >
            <div className="flex items-start gap-3 border-b border-[#1C1917] pb-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" aria-hidden="true" />
              <div>
                <h1 className="text-base font-extrabold text-[#1C1917]">
                  Aplikasi Mengalami Kendala
                </h1>
                <p className="mt-1 text-xs text-[#57534E]">
                  Terjadi error saat merender tampilan Kopi MbahKung POS. Detail error ditampilkan di bawah agar mudah dilacak.
                </p>
              </div>
            </div>

            <pre className="font-mono-num mt-4 max-h-40 overflow-auto rounded-[2px] border border-[#991B1B] bg-[#FEF2F2] p-3 text-xs whitespace-pre-wrap break-words text-[#991B1B]">
              {this.state.errorMessage}
            </pre>

            <button
              type="button"
              onClick={this.handleReload}
              className="tactile-press mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#1C1917] bg-[#B45309] px-4 text-sm font-bold text-white hover:bg-[#92400E]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
