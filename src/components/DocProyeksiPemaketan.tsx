import React, { useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { PaketPengadaan, Workspace } from '../types';
import { formatRupiah } from '../data/serangTemplate';
import { PaperSizeSelector } from './PaperSizeSelector';
import { exportProyeksiPemaketanPdf, type PaperSize } from '../utils/pdfGenerator';

interface DocProyeksiPemaketanProps {
  workspace: Workspace;
  paketList: PaketPengadaan[];
  selectedSubId: string;
  onNotify?: (msg: string, type?: 'ok' | 'err') => void;
}

export const DocProyeksiPemaketan: React.FC<DocProyeksiPemaketanProps> = ({
  workspace,
  paketList,
  selectedSubId,
  onNotify,
}) => {
  const [paperSize, setPaperSize] = useState<PaperSize>('F4');
  const [exporting, setExporting] = useState(false);

  const rows = useMemo(() => {
    if (!selectedSubId || selectedSubId === 'all') return paketList;
    return paketList.filter((p) => p.subKegiatanId === selectedSubId);
  }, [paketList, selectedSubId]);

  const totals = useMemo(() => {
    const sum = {
      swakelola: 0,
      penyedia: 0,
      nonPengadaan: 0,
      barang: 0,
      jasaLainnya: 0,
      jasaKonsultansi: 0,
      konstruksi: 0,
      epurchasing: 0,
      pengadaanLangsung: 0,
      penunjukanLangsung: 0,
      tenderCepat: 0,
      tender: 0,
      seleksi: 0,
      grandTotal: 0,
    };

    for (const p of rows) {
      const v = Number(p.nilaiAnggaran) || 0;
      sum.grandTotal += v;

      if (p.caraPengadaan === 'Swakelola') sum.swakelola += v;
      else if (p.caraPengadaan === 'Penyedia') sum.penyedia += v;
      else sum.nonPengadaan += v;

      if (p.jenisPengadaan === 'Barang') sum.barang += v;
      else if (p.jenisPengadaan === 'Jasa Lainnya') sum.jasaLainnya += v;
      else if (p.jenisPengadaan === 'Jasa Konsultansi') sum.jasaKonsultansi += v;
      else if (p.jenisPengadaan === 'Pekerjaan Konstruksi') sum.konstruksi += v;

      if (p.caraPengadaan === 'Penyedia') {
        if (p.metodePemilihan === 'E-Purchasing') sum.epurchasing += v;
        else if (p.metodePemilihan === 'Pengadaan Langsung') sum.pengadaanLangsung += v;
        else if (p.metodePemilihan === 'Penunjukan Langsung') sum.penunjukanLangsung += v;
        else if (p.metodePemilihan === 'Tender Cepat') sum.tenderCepat += v;
        else if (p.metodePemilihan === 'Tender') sum.tender += v;
        else if (p.metodePemilihan === 'Seleksi') sum.seleksi += v;
      }
    }

    return sum;
  }, [rows]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportProyeksiPemaketanPdf(workspace, rows, paperSize);
      if (res === 'saved') {
        onNotify?.(`PDF Proyeksi Pemaketan (${paperSize} Landscape) berhasil dibuat & disimpan.`);
      }
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Gagal membuat file PDF.', 'err');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Toolbar */}
      <div className="no-print w-full flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="text-sm font-medium text-[#0F2942]">
          4. Formulir Proyeksi Pemaketan Pengadaan
          <span className="text-slate-500 font-normal ml-2">
            · {rows.length} paket
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaperSizeSelector
            value={paperSize}
            onChange={setPaperSize}
            orientation="Landscape"
          />
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2B7AB8] hover:bg-[#216396] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting ? 'Membuat PDF...' : 'Cetak PDF'}</span>
          </button>
        </div>
      </div>

      {/* Kertas A4 Landscape */}
      <div className="doc-paper bg-white w-full px-6 py-6 text-black overflow-x-auto">
        <div className="text-center mb-4">
          <h2 className="text-[12px] font-bold uppercase tracking-wide">
            FORMULIR PROYEKSI PEMAKETAN PENGADAAN BARANG/ JASA TAHUN ANGGARAN {workspace.tahunAnggaran}
          </h2>
          <div className="text-[10px] font-bold uppercase mt-1">
            NAMA OPD/SATKER : {workspace.namaSatker || '-'}
          </div>
        </div>

        <table className="w-full border-collapse border border-black text-[7.5px] leading-tight">
          <thead>
            <tr className="bg-slate-100">
              <th rowSpan={2} className="border border-black px-1 py-1 text-center w-[24px]">NO</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[100px]">UNIT ESELON III</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[130px]">NAMA PAKET</th>
              <th colSpan={3} className="border border-black px-1 py-0.5 text-center">CARA PENGADAAN</th>
              <th colSpan={4} className="border border-black px-1 py-0.5 text-center">JENIS PENGADAAN</th>
              <th colSpan={6} className="border border-black px-1 py-0.5 text-center">METODE PEMILIHAN PENYEDIA</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[66px]">NILAI PAKET (RP.)</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[82px]">KODE AKUN/REKENING</th>
            </tr>
            <tr className="bg-slate-100 text-[6.5px]">
              <th className="border border-black px-1 py-0.5 text-center">SWAKELOLA (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">PENYEDIA (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">NON PENGADAAN (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">BARANG (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">JASA LAINNYA (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">JASA KONSULTANSI (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">PEK. KONSTRUKSI (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">E-PURCHASING (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">PENGADAAN LANGSUNG (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">PENUNJUKAN LANGSUNG (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">TENDER CEPAT (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">TENDER (RP)</th>
              <th className="border border-black px-1 py-0.5 text-center">SELEKSI (RP)</th>
            </tr>
            <tr className="bg-slate-50 text-[6.5px] font-bold text-center">
              {Array.from({ length: 18 }, (_, i) => (
                <th key={i} className="border border-black py-0.5 font-mono">
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={18} className="border border-black px-3 py-6 text-center text-slate-500 text-[10px]">
                  Belum ada data paket pengadaan. Unggah DPA/RKA atau tambahkan paket di menu Formulir Perencanaan.
                </td>
              </tr>
            ) : (
              rows.map((p, idx) => {
                const v = Number(p.nilaiAnggaran) || 0;
                const isPenyedia = p.caraPengadaan === 'Penyedia';
                return (
                  <tr key={p.id} className="hover:bg-blue-50/30">
                    <td className="border border-black px-1 py-1 text-center tabular-nums">{idx + 1}</td>
                    <td className="border border-black px-1.5 py-1">{p.unitEselonIII || workspace.unitOrganisasi}</td>
                    <td className="border border-black px-1.5 py-1">{p.namaPaket}</td>
                    {/* Cara */}
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.caraPengadaan === 'Swakelola' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.caraPengadaan === 'Penyedia' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.caraPengadaan === 'Non Pengadaan' ? formatRupiah(v) : '-'}
                    </td>
                    {/* Jenis */}
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.jenisPengadaan === 'Barang' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.jenisPengadaan === 'Jasa Lainnya' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.jenisPengadaan === 'Jasa Konsultansi' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {p.jenisPengadaan === 'Pekerjaan Konstruksi' ? formatRupiah(v) : '-'}
                    </td>
                    {/* Metode */}
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'E-Purchasing' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'Pengadaan Langsung' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'Penunjukan Langsung' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'Tender Cepat' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'Tender' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums whitespace-nowrap">
                      {isPenyedia && p.metodePemilihan === 'Seleksi' ? formatRupiah(v) : '-'}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(v)}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-center font-mono text-[6.5px] whitespace-nowrap">
                      {p.kodeRekening}
                    </td>
                  </tr>
                );
              })
            )}
            <tr className="bg-slate-100 font-bold text-[7.5px]">
              <td colSpan={3} className="border border-black px-2 py-1.5 text-center uppercase">
                JUMLAH TOTAL
              </td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.swakelola)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.penyedia)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.nonPengadaan)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.barang)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.jasaLainnya)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.jasaKonsultansi)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.konstruksi)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.epurchasing)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.pengadaanLangsung)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.penunjukanLangsung)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.tenderCepat)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.tender)}</td>
              <td className="border border-black px-1 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.seleksi)}</td>
              <td className="border border-black px-1.5 py-1.5 text-right tabular-nums whitespace-nowrap">{formatRupiah(totals.grandTotal)}</td>
              <td className="border border-black px-1 py-1.5 text-center">-</td>
            </tr>
          </tbody>
        </table>

        {/* Blok Tanda Tangan */}
        <div className="print-avoid-break grid grid-cols-2 gap-8 mt-8 text-[9px] leading-snug">
          <div>
            <div className="mb-1">
              {workspace.kota || 'Serang'}, {workspace.tanggalSurat || '....................'}
            </div>
            <div className="font-bold uppercase">PENGGUNA ANGGARAN</div>
            <div className="h-14" />
            <div className="font-bold underline underline-offset-2 uppercase">
              {workspace.namaPA || '................................'}
            </div>
            <div className="tabular-nums mt-0.5">
              NIP. {workspace.nipPA || '................................'}
            </div>
          </div>
          <div className="text-right">
            <div className="mb-1">Disusun Oleh :</div>
            <div className="font-bold uppercase">PEJABAT PEMBUAT KOMITMEN</div>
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
    </div>
  );
};
