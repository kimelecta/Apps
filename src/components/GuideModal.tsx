import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { EXTRACT_DPA_PROMPT } from '../data/serangTemplate';

interface GuideModalProps {
  mode: 'panduan' | 'prompt' | null;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ mode, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!mode) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EXTRACT_DPA_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F2942]">
            {mode === 'panduan'
              ? 'Panduan Penggunaan Sistem Perencanaan PBJ'
              : 'Prompt Ekstraksi DPA/RKA ke JSON'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto text-sm text-slate-700 leading-relaxed space-y-3">
          {mode === 'panduan' ? (
            <>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Siapkan Ruang Kerja PPK:</strong> Buka menu <em>Kelola Tim</em> di panel kiri untuk membuat ruang kerja terpisah per PPK atau mengundang anggota tim agar pekerjaan tidak saling menimpa.
                </li>
                <li>
                  <strong>Unggah DPA / RKA:</strong> Klik tombol <strong>Upload RKA / DPA</strong> lalu pilih file PDF atau gambar DPA/RKA OPD. AI akan menguraikan Program, Kegiatan, Sub Kegiatan, PA/KPA, NIP, Nama Pemda, Satker, dan rincian belanja secara otomatis. Anda juga dapat mengunggah file <code>.json</code> atau memuat contoh DPA Kab. Serang.
                </li>
                <li>
                  <strong>Lengkapi Informasi Umum:</strong> Periksa atau sunting Nama Pemda, Satker, Logo Pemda, Alamat, Tanggal Surat, No. Surat, PA/KPA, dan PPK di panel kiri. Perubahan langsung tampil di semua dokumen.
                </li>
                <li>
                  <strong>Periksa 4 Dokumen Output:</strong>
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    <li>1. Surat Penetapan Perencanaan PBJ (A4 Portrait)</li>
                    <li>2. Identifikasi Kebutuhan (otomatis terdeteksi sebagai Barang, Jasa Konsultansi, atau Jasa Lainnya dan dapat diedit langsung per baris)</li>
                    <li>3. Formulir Perencanaan Pengadaan Tipe Penyedia &amp; Swakelola (A4 Landscape)</li>
                    <li>4. Proyeksi Pemaketan Pengadaan 18 Kolom (A4 Landscape)</li>
                  </ul>
                </li>
                <li>
                  <strong>Simpan &amp; Cetak PDF:</strong> Klik <strong>Simpan Database</strong> untuk menyimpan perubahan ke Firebase online, lalu klik tombol <strong>Cetak PDF</strong> di tiap dokumen (pilih tujuan <em>Save as PDF</em> pada dialog cetak browser).
                </li>
              </ol>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs text-slate-600">
                  Salin prompt ini jika Anda ingin mengekstrak DPA/RKA secara manual terlebih dahulu ke format JSON:
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#163653] hover:bg-[#0F263B] text-white text-xs font-semibold rounded cursor-pointer shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Disalin' : 'Salin Prompt'}</span>
                </button>
              </div>
              <pre className="bg-slate-50 border border-slate-300 rounded-md p-4 text-xs font-mono whitespace-pre-wrap overflow-x-auto text-[#0F2942]">
                {EXTRACT_DPA_PROMPT}
              </pre>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-[#163653] text-white rounded hover:bg-[#0F263B] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
