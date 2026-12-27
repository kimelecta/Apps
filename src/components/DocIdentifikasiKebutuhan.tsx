import React, { useMemo, useState } from 'react';
import { Download, Loader2, RotateCcw } from 'lucide-react';
import type { PaketPengadaan, SubKegiatan, Workspace } from '../types';
import {
  buildDefaultIdentifikasiJawaban,
  getJenisKebutuhanLabel,
  getQuestionsByJenis,
} from '../data/identifikasiQuestions';
import { formatRupiahStrict } from '../data/serangTemplate';
import { PaperSizeSelector } from './PaperSizeSelector';
import { exportIdentifikasiKebutuhanPdf, type PaperSize } from '../utils/pdfGenerator';

interface DocIdentifikasiKebutuhanProps {
  workspace: Workspace;
  subKegiatanList: SubKegiatan[];
  paketList: PaketPengadaan[];
  selectedSubId: string;
  onUpdateJawaban: (paketId: string, questionNo: string, value: string) => void;
  onResetJawaban: (paketId: string, defaults: Record<string, string>) => void;
  onNotify?: (msg: string, type?: 'ok' | 'err') => void;
}

const SingleIdentifikasiSheet: React.FC<{
  workspace: Workspace;
  paket: PaketPengadaan;
  onUpdateJawaban: (paketId: string, questionNo: string, value: string) => void;
  onResetJawaban?: () => void;
  pageBreak?: boolean;
  readOnlyPrint?: boolean;
}> = ({
  workspace,
  paket,
  onUpdateJawaban,
  onResetJawaban,
  pageBreak = false,
  readOnlyPrint = false,
}) => {
  const rows = getQuestionsByJenis(paket.jenisPengadaan);
  const defaults = useMemo(
    () => buildDefaultIdentifikasiJawaban(paket, workspace.tahunAnggaran),
    [paket, workspace.tahunAnggaran]
  );

  const getValue = (no: string) => {
    if (paket.identifikasiJawaban && paket.identifikasiJawaban[no] !== undefined) {
      return paket.identifikasiJawaban[no];
    }
    return defaults[no] ?? '';
  };

  return (
    <div
      className={`doc-paper bg-white w-full max-w-[210mm] px-8 sm:px-10 py-8 text-black ${
        pageBreak ? 'print-page-break mb-6' : ''
      }`}
    >
      {/* Judul */}
      <div className="text-center mb-5 flex items-center justify-center relative">
        <h2 className="text-[13px] font-bold tracking-wide uppercase">
          FORMULIR PERTANYAAN IDENTIFIKASI KEBUTUHAN
        </h2>
        {!readOnlyPrint && onResetJawaban && (
          <button
            type="button"
            onClick={onResetJawaban}
            title="Isi otomatis jawaban standar dari DPA"
            className="no-print absolute right-0 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-[#163653] hover:bg-slate-100 rounded border border-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Auto-isi</span>
          </button>
        )}
      </div>

      {/* Header Identitas */}
      <table className="w-full text-[10.5px] leading-snug mb-4">
        <tbody>
          <tr>
            <td className="w-[180px] py-0.5">Kementerian/Lembaga/Pemda</td>
            <td className="w-[14px] py-0.5">:</td>
            <td className="py-0.5">{workspace.namaPemda || '-'}</td>
          </tr>
          <tr>
            <td className="py-0.5">Satuan Kerja / OPD</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5">
              {workspace.namaSatker}
              {workspace.unitOrganisasi ? ` (${workspace.unitOrganisasi})` : ''}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Pejabat Pembuat Komitmen</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 font-semibold uppercase">
              {workspace.namaPPK || '-'}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Program</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5">
              {workspace.programKode} {workspace.programNama}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Kegiatan</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5">
              {workspace.kegiatanKode} {workspace.kegiatanNama}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Sub Kegiatan</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5">
              {paket.kodeSubKegiatan} {paket.namaSubKegiatan}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Output / Paket</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5">{paket.namaBarangJasa}</td>
          </tr>
          <tr>
            <td className="py-0.5">Jenis Kebutuhan</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 font-semibold text-[#163653]">
              {getJenisKebutuhanLabel(paket.jenisPengadaan)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Tabel Pertanyaan & Jawaban */}
      <table className="w-full border-collapse border border-black text-[10px] leading-snug">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-black px-2 py-1.5 w-[34px] text-left font-bold">
              NO
            </th>
            <th className="border border-black px-2.5 py-1.5 w-[44%] text-left font-bold">
              PERTANYAAN
            </th>
            <th className="border border-black px-2.5 py-1.5 text-left font-bold">
              JAWABAN / EDIT
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            if (row.type === 'section') {
              return (
                <tr key={row.no} className="bg-slate-50">
                  <td className="border border-black px-2 py-1 font-bold">
                    {row.no}
                  </td>
                  <td
                    colSpan={2}
                    className="border border-black px-2.5 py-1 font-bold"
                  >
                    {row.label}
                  </td>
                </tr>
              );
            }

            const value = getValue(row.no);
            const isCostRow =
              (paket.jenisPengadaan === 'Barang' && row.no === '10') ||
              (paket.jenisPengadaan === 'Jasa Konsultansi' && row.no === '8') ||
              ((paket.jenisPengadaan === 'Jasa Lainnya' ||
                paket.jenisPengadaan === 'Pekerjaan Konstruksi') &&
                row.no === '9');

            return (
              <tr key={row.no}>
                <td className="border border-black px-2 py-1 text-center align-top tabular-nums">
                  {row.no}
                </td>
                <td className="border border-black px-2.5 py-1 align-top">
                  {row.label}
                </td>
                <td className="border border-black px-2 py-0.5 align-top">
                  {readOnlyPrint ? (
                    <div
                      className={`whitespace-pre-wrap py-0.5 px-0.5 ${
                        isCostRow ? 'font-bold tabular-nums' : ''
                      }`}
                    >
                      {value || formatRupiahStrict(paket.nilaiAnggaran)}
                    </div>
                  ) : row.multiline ? (
                    <textarea
                      rows={Math.max(2, Math.min(5, value.split('\n').length))}
                      value={value}
                      onChange={(e) =>
                        onUpdateJawaban(paket.id, row.no, e.target.value)
                      }
                      className={`print-input-plain w-full bg-transparent text-[10px] leading-snug py-0.5 px-1 rounded focus:outline-none focus:bg-blue-50/70 resize-y ${
                        isCostRow ? 'font-bold tabular-nums' : ''
                      }`}
                    />
                  ) : (
                    <input
                      type="text"
                      value={value}
                      onChange={(e) =>
                        onUpdateJawaban(paket.id, row.no, e.target.value)
                      }
                      className={`print-input-plain w-full bg-transparent text-[10px] leading-snug py-0.5 px-1 rounded focus:outline-none focus:bg-blue-50/70 ${
                        isCostRow ? 'font-bold tabular-nums' : ''
                      }`}
                    />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Blok Tanda Tangan */}
      <div className="print-avoid-break grid grid-cols-2 gap-8 mt-8 text-[10px] leading-snug">
        <div>
          <div className="italic mb-1">
            {workspace.kota || 'Serang'}, {workspace.tanggalSurat || '....................'}
          </div>
          <div className="font-bold uppercase">
            DISETUJUI OLEH :
            <br />
            PENGGUNA ANGGARAN
          </div>
          <div className="h-14" />
          <div className="font-bold underline underline-offset-2 uppercase">
            {workspace.namaPA || '................................'}
          </div>
          <div className="tabular-nums mt-0.5">
            NIP. {workspace.nipPA || '................................'}
          </div>
        </div>
        <div className="text-right">
          <div className="mb-1 opacity-0 select-none">.</div>
          <div className="font-bold uppercase">
            DISUSUN OLEH :
            <br />
            PEJABAT PEMBUAT KOMITMEN
          </div>
          <div className="h-14" />
          <div className="font-bold underline underline-offset-2 uppercase">
            {workspace.namaPPK || '................................'}
          </div>
          <div className="tabular-nums mt-0.5">
            NIP. {workspace.nipPPK || '................................'}
          </div>
        </div>
      </div>
    </div>
  );
};

export const DocIdentifikasiKebutuhan: React.FC<DocIdentifikasiKebutuhanProps> = ({
  workspace,
  subKegiatanList,
  paketList,
  selectedSubId,
  onUpdateJawaban,
  onResetJawaban,
  onNotify,
}) => {
  const filteredPaket = useMemo(() => {
    if (!selectedSubId || selectedSubId === 'all') return paketList;
    return paketList.filter((p) => p.subKegiatanId === selectedSubId);
  }, [paketList, selectedSubId]);

  const [activePaketId, setActivePaketId] = useState<string>('');
  const [paperSize, setPaperSize] = useState<PaperSize>('F4');
  const [exportingMode, setExportingMode] = useState<'single' | 'all' | null>(null);

  const currentPaket = useMemo(() => {
    return (
      filteredPaket.find((p) => p.id === activePaketId) ||
      filteredPaket[0] ||
      null
    );
  }, [filteredPaket, activePaketId]);

  const handlePrintSingle = async () => {
    if (!currentPaket) return;
    setExportingMode('single');
    try {
      const label = `Identifikasi_Kebutuhan_${currentPaket.namaBarangJasa.slice(0, 32)}`;
      const res = await exportIdentifikasiKebutuhanPdf(workspace, [currentPaket], paperSize, label);
      if (res === 'saved') {
        onNotify?.(`PDF Identifikasi Kebutuhan (${paperSize}) berhasil dibuat & disimpan.`);
      }
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Gagal membuat file PDF.', 'err');
    } finally {
      setExportingMode(null);
    }
  };

  const handlePrintAll = async () => {
    if (filteredPaket.length === 0) return;
    setExportingMode('all');
    try {
      const res = await exportIdentifikasiKebutuhanPdf(
        workspace,
        filteredPaket,
        paperSize,
        `Identifikasi_Kebutuhan_Semua_${filteredPaket.length}_Paket`
      );
      if (res === 'saved') {
        onNotify?.(`PDF Gabungan (${filteredPaket.length} dokumen, ${paperSize}) berhasil dibuat & disimpan.`);
      }
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Gagal membuat file PDF.', 'err');
    } finally {
      setExportingMode(null);
    }
  };

  if (paketList.length === 0) {
    return (
      <div className="w-full max-w-[215mm] mx-auto">
        <div className="bg-white doc-paper rounded-md p-10 text-center">
          <h2 className="text-base font-bold text-[#0F2942] mb-2">
            Belum Ada Paket Pengadaan Terdeteksi
          </h2>
          <p className="text-sm text-slate-600">
            Unggah dokumen DPA/RKA (PDF/JSON) melalui panel kiri atau tambahkan paket secara manual pada menu Formulir Perencanaan agar formulir Identifikasi Kebutuhan otomatis terbentuk sesuai jenisnya (Barang, Jasa Konsultansi, atau Jasa Lainnya).
          </p>
        </div>
      </div>
    );
  }

  const activeSubLabel =
    selectedSubId && selectedSubId !== 'all'
      ? subKegiatanList.find((s) => s.id === selectedSubId)?.kode || ''
      : 'Semua Sub Kegiatan';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Toolbar di atas kertas */}
      <div className="no-print w-full max-w-[215mm] flex flex-col gap-3 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-[#0F2942]">
            2. Formulir Identifikasi Kebutuhan
            <span className="text-slate-500 font-normal ml-2">
              · {filteredPaket.length} dokumen ({activeSubLabel})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PaperSizeSelector
              value={paperSize}
              onChange={setPaperSize}
              orientation="Portrait"
            />
            <button
              type="button"
              disabled={exportingMode !== null}
              onClick={handlePrintAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-60 text-[#163653] border border-slate-300 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {exportingMode === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{exportingMode === 'all' ? 'Membuat...' : `Cetak Semua (${filteredPaket.length})`}</span>
            </button>
            <button
              type="button"
              disabled={exportingMode !== null}
              onClick={handlePrintSingle}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2B7AB8] hover:bg-[#216396] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {exportingMode === 'single' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{exportingMode === 'single' ? 'Membuat...' : 'Cetak PDF'}</span>
            </button>
          </div>
        </div>

        {/* Selector Paket */}
        <div className="bg-white border border-slate-300 rounded-md p-2.5 flex flex-wrap items-center gap-2">
          <label
            htmlFor="paket-select"
            className="text-xs font-semibold text-[#163653] shrink-0"
          >
            Pilih Dokumen Paket:
          </label>
          <select
            id="paket-select"
            value={currentPaket?.id || ''}
            onChange={(e) => setActivePaketId(e.target.value)}
            className="flex-1 min-w-[220px] text-xs sm:text-sm px-2.5 py-1.5 border border-slate-300 rounded bg-white text-[#0F2942] focus:outline-none focus:border-[#2B7AB8]"
          >
            {filteredPaket.map((p, idx) => (
              <option key={p.id} value={p.id}>
                {idx + 1}. {p.namaBarangJasa} — [{p.jenisPengadaan}] ({formatRupiahStrict(p.nilaiAnggaran)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Preview satu lembar aktif */}
      {currentPaket && (
        <SingleIdentifikasiSheet
          workspace={workspace}
          paket={currentPaket}
          onUpdateJawaban={onUpdateJawaban}
          onResetJawaban={() =>
            onResetJawaban(
              currentPaket.id,
              buildDefaultIdentifikasiJawaban(
                currentPaket,
                workspace.tahunAnggaran
              )
            )
          }
        />
      )}
    </div>
  );
};
