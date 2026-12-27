import React, { useState } from 'react';
import { FileCheck2, FileSpreadsheet, Layers, Lock, ShieldCheck } from 'lucide-react';
import { PemdaLogo } from './PemdaLogo';

interface LoginScreenProps {
  onLogin: () => Promise<void>;
  error?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, error }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onLogin();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EDF1F5] flex flex-col">
      {/* Top Bar matching app mockup */}
      <header className="h-[68px] bg-white border-b border-slate-300 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <PemdaLogo className="w-10 h-10" />
          <span className="text-lg font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap">
            SISTEM PERENCANAAN PBJ
          </span>
        </div>
        <span className="text-xs font-medium text-slate-500 hidden sm:inline">
          Portal Kolaborasi Multi-PPK &amp; OPD
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-4xl grid md:grid-cols-12 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm">
          {/* Left Panel — Steel Blue matching mockup sidebar */}
          <div className="md:col-span-7 bg-[#CFDCE6] p-8 md:p-10 flex flex-col justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F2942] leading-tight mb-3 text-balance">
                Penyusunan Dokumen Perencanaan Pengadaan Otomatis &amp; Siap Cetak
              </h1>
              <p className="text-sm text-[#1E3B55] leading-relaxed mb-8">
                Unggah dokumen DPA atau RKA OPD Anda untuk diuraikan secara otomatis oleh AI menjadi 4 dokumen resmi sesuai format pengadaan pemerintah daerah. Setiap PPK dapat bekerja di ruang kerjanya sendiri secara bersamaan tanpa saling menimpa.
              </p>

              <div className="space-y-3 text-sm text-[#0F2942]">
                <div className="flex items-start gap-3">
                  <FileCheck2 className="w-4 h-4 mt-0.5 text-[#163653] shrink-0" />
                  <span>1. Surat Penetapan Perencanaan Pengadaan (A4 Portrait)</span>
                </div>
                <div className="flex items-start gap-3">
                  <Layers className="w-4 h-4 mt-0.5 text-[#163653] shrink-0" />
                  <span>2. Dokumen Identifikasi Kebutuhan Barang, Jasa Konsultansi &amp; Jasa Lainnya</span>
                </div>
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="w-4 h-4 mt-0.5 text-[#163653] shrink-0" />
                  <span>3. Formulir Perencanaan Pengadaan (Tipe Penyedia &amp; Swakelola)</span>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 mt-0.5 text-[#163653] shrink-0" />
                  <span>4. Formulir Proyeksi Pemaketan Pengadaan (18 Kolom Matriks Landscape)</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#B2C5D4] text-xs text-[#2E4D69]">
              Tersinkronisasi online dengan Firebase Firestore untuk akses aman lintas perangkat.
            </div>
          </div>

          {/* Right Panel — Sign In Action */}
          <div className="md:col-span-5 p-8 md:p-10 flex flex-col justify-center items-start bg-white">
            <div className="w-10 h-10 rounded-lg bg-[#E6F2FA] flex items-center justify-center mb-5">
              <Lock className="w-5 h-5 text-[#163653]" />
            </div>
            <h2 className="text-xl font-bold text-[#0F2942] mb-2">
              Masuk ke Aplikasi
            </h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              Gunakan akun Google Anda untuk mengakses atau membuat ruang kerja perencanaan PPK/OPD.
            </p>

            {error && (
              <div className="w-full mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleClick}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#163653] hover:bg-[#0F263B] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                />
              </svg>
              <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
            </button>

            <p className="mt-5 text-xs text-slate-500 leading-relaxed">
              Setiap akun dapat mengelola banyak ruang kerja PPK sekaligus dan mengundang anggota tim secara terpisah.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 text-right text-xs text-slate-500">
        © Sistem Perencanaan PBJ 2026
      </footer>
    </div>
  );
};
