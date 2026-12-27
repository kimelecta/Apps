import React, { useRef, useState } from 'react';
import { FileJson, FileText, Loader2, Upload, X } from 'lucide-react';
import type { ExtractedDpaJson } from '../types';
import { SERANG_PBJ_DPA_SAMPLE } from '../data/serangTemplate';

interface UploadDpaModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (extracted: ExtractedDpaJson, mode: 'replace' | 'append') => Promise<void>;
}

export const UploadDpaModal: React.FC<UploadDpaModalProps> = ({
  open,
  onClose,
  onImport,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'replace' | 'append'>('replace');
  const [jsonText, setJsonText] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ExtractedDpaJson | null>(null);

  if (!open) return null;

  const resetAndClose = () => {
    setError(null);
    setStatusMsg('');
    setPreview(null);
    setLoading(false);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreview(null);

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as ExtractedDpaJson;
        if (!parsed.sub_kegiatan_list || !Array.isArray(parsed.sub_kegiatan_list)) {
          throw new Error('Struktur JSON harus memiliki array "sub_kegiatan_list".');
        }
        setPreview(parsed);
        setStatusMsg(`File JSON "${file.name}" siap diimpor.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'File JSON tidak valid.');
      }
      e.target.value = '';
      return;
    }

    // PDF / Image -> AI Extraction via server route
    setLoading(true);
    setStatusMsg(`AI sedang menguraikan dokumen "${file.name}"...`);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Gagal membaca file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/extract-dpa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: dataUrl,
          mimeType: file.type || 'application/pdf',
          fileName: file.name,
        }),
      });

      const payload = (await res.json()) as { data?: ExtractedDpaJson; error?: string };
      if (!res.ok || !payload.data) {
        throw new Error(payload.error || 'Gagal menguraikan dokumen DPA/RKA.');
      }

      setPreview(payload.data);
      setStatusMsg('Ekstraksi AI selesai. Periksa ringkasan lalu klik Terapkan ke Ruang Kerja.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat ekstraksi AI.');
      setStatusMsg('');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleParseJsonText = () => {
    setError(null);
    try {
      const parsed = JSON.parse(jsonText) as ExtractedDpaJson;
      if (!parsed.sub_kegiatan_list || !Array.isArray(parsed.sub_kegiatan_list)) {
        throw new Error('Struktur JSON harus memiliki array "sub_kegiatan_list".');
      }
      setPreview(parsed);
      setStatusMsg('Teks JSON valid dan siap diimpor.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Format JSON tidak valid.');
    }
  };

  const handleApply = async () => {
    if (!preview) return;
    setLoading(true);
    setError(null);
    try {
      await onImport(preview, mode);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan hasil impor ke database.');
    } finally {
      setLoading(false);
    }
  };

  const totalItems = preview
    ? preview.sub_kegiatan_list.reduce(
        (sum, sub) => sum + (sub.rincian_belanja?.length || 0),
        0
      )
    : 0;

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F2942]">
            Upload DPA / RKA (AI Otomatis atau JSON)
          </h3>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          {/* Dropzone Upload */}
          <div className="border-2 border-dashed border-[#B2C5D4] bg-[#F4F8FB] rounded-lg p-6 text-center">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.json,image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-8 h-8 text-[#163653] mx-auto mb-2" />
            <div className="font-semibold text-[#0F2942] mb-1">
              Unggah File DPA/RKA (.PDF, .PNG/.JPG, atau .JSON)
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Dokumen PDF atau foto DPA/RKA akan diuraikan otomatis oleh AI menjadi Program, Kegiatan, Sub Kegiatan, PA/KPA, NIP, serta seluruh rincian paket pengadaan.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#163653] hover:bg-[#0F263B] disabled:opacity-60 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                <span>{loading ? 'Memproses AI...' : 'Pilih File DPA / RKA'}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setError(null);
                  setPreview(SERANG_PBJ_DPA_SAMPLE);
                  setStatusMsg('Contoh DPA Bagian PBJ Kab. Serang (dari lampiran PDF) siap diterapkan.');
                }}
                className="inline-flex items-center gap-2 px-3 py-2 bg-white hover:bg-slate-50 text-[#163653] border border-slate-300 text-xs font-semibold rounded-md cursor-pointer"
              >
                <FileJson className="w-4 h-4" />
                <span>Muat Contoh DPA Kab. Serang</span>
              </button>
            </div>
          </div>

          {/* Paste JSON Manual */}
          <div>
            <label className="block text-xs font-semibold text-[#163653] mb-1">
              Atau tempel hasil ekstraksi JSON secara manual:
            </label>
            <textarea
              rows={4}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{ "dokumen_info": { ... }, "sub_kegiatan_list": [ ... ] }'
              className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-xs"
            />
            {jsonText.trim() && (
              <button
                type="button"
                onClick={handleParseJsonText}
                className="mt-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#0F2942] text-xs font-semibold rounded cursor-pointer"
              >
                Validasi Teks JSON
              </button>
            )}
          </div>

          {statusMsg && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-[#163653]">
              {statusMsg}
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Ringkasan Hasil Ekstraksi */}
          {preview && (
            <div className="border border-slate-300 rounded-md p-3.5 bg-slate-50 space-y-2 text-xs">
              <div className="font-bold text-[#0F2942]">Ringkasan Data Terdeteksi</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-700">
                <div>Pemda: <strong>{preview.dokumen_info?.pemerintah_daerah || '-'}</strong></div>
                <div>TA: <strong>{preview.dokumen_info?.tahun_anggaran || '-'}</strong></div>
                <div className="col-span-2">OPD/Satker: <strong>{preview.dokumen_info?.opd || '-'}</strong></div>
                <div>PA/KPA: <strong>{preview.dokumen_info?.pengguna_anggaran?.nama || '-'}</strong></div>
                <div>NIP PA: <strong className="font-mono">{preview.dokumen_info?.pengguna_anggaran?.nip || '-'}</strong></div>
                <div>Sub Kegiatan: <strong>{preview.sub_kegiatan_list.length}</strong></div>
                <div>Total Paket/Item: <strong>{totalItems}</strong></div>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center gap-4">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === 'replace'}
                    onChange={() => setMode('replace')}
                  />
                  <span>Ganti seluruh isi ruang kerja</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === 'append'}
                    onChange={() => setMode('append')}
                  />
                  <span>Tambahkan ke data yang ada</span>
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={resetAndClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={!preview || loading}
            onClick={handleApply}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2B7AB8] hover:bg-[#216396] disabled:opacity-50 rounded cursor-pointer"
          >
            Terapkan ke Ruang Kerja
          </button>
        </div>
      </div>
    </div>
  );
};
