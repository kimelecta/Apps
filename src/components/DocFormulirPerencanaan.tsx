import React, { useMemo, useState } from 'react';
import { Download, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import type { PaketPengadaan, SubKegiatan, Workspace } from '../types';
import { formatRupiah, formatRupiahStrict } from '../data/serangTemplate';
import { PaperSizeSelector } from './PaperSizeSelector';
import { exportFormulirPerencanaanPdf, type PaperSize } from '../utils/pdfGenerator';

interface DocFormulirPerencanaanProps {
  workspace: Workspace;
  subKegiatanList: SubKegiatan[];
  paketList: PaketPengadaan[];
  selectedSubId: string;
  onAddPaket: () => void;
  onEditPaket: (paket: PaketPengadaan) => void;
  onDeletePaket: (paketId: string) => void;
  onNotify?: (msg: string, type?: 'ok' | 'err') => void;
}

export const DocFormulirPerencanaan: React.FC<DocFormulirPerencanaanProps> = ({
  workspace,
  subKegiatanList,
  paketList,
  selectedSubId,
  onAddPaket,
  onEditPaket,
  onDeletePaket,
  onNotify,
}) => {
  const [filterTipe, setFilterTipe] = useState<'semua' | 'Penyedia' | 'Swakelola'>('semua');
  const [paperSize, setPaperSize] = useState<PaperSize>('Legal');
  const [exporting, setExporting] = useState(false);

  const filteredPaket = useMemo(() => {
    if (!selectedSubId || selectedSubId === 'all') return paketList;
    return paketList.filter((p) => p.subKegiatanId === selectedSubId);
  }, [paketList, selectedSubId]);

  const penyediaList = useMemo(
    () => filteredPaket.filter((p) => p.caraPengadaan === 'Penyedia'),
    [filteredPaket]
  );

  const swakelolaList = useMemo(
    () => filteredPaket.filter((p) => p.caraPengadaan === 'Swakelola'),
    [filteredPaket]
  );

  const totalPenyedia = useMemo(
    () => penyediaList.reduce((sum, p) => sum + (Number(p.nilaiAnggaran) || 0), 0),
    [penyediaList]
  );

  const totalSwakelola = useMemo(
    () => swakelolaList.reduce((sum, p) => sum + (Number(p.nilaiAnggaran) || 0), 0),
    [swakelolaList]
  );

  const displayedSubKegiatan = useMemo(() => {
    if (!selectedSubId || selectedSubId === 'all') return subKegiatanList;
    return subKegiatanList.filter((s) => s.id === selectedSubId);
  }, [subKegiatanList, selectedSubId]);

  const calcSubTotal = (subId: string, fallback: number) => {
    const items = paketList.filter((p) => p.subKegiatanId === subId);
    if (items.length === 0) return fallback;
    return items.reduce((sum, p) => sum + (Number(p.nilaiAnggaran) || 0), 0);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportFormulirPerencanaanPdf(
        workspace,
        displayedSubKegiatan,
        filteredPaket,
        filterTipe,
        paperSize
      );
      if (res === 'saved') {
        onNotify?.(`PDF Formulir Perencanaan (${paperSize} Landscape) berhasil dibuat & disimpan.`);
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
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-sm font-medium text-[#0F2942]">
            3. Formulir Perencanaan Pengadaan
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-md border border-slate-300">
            {(['semua', 'Penyedia', 'Swakelola'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTipe(t)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filterTipe === t
                    ? 'bg-white text-[#0F2942] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                {t === 'semua' ? 'Semua' : `Tipe ${t}`}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaperSizeSelector
            value={paperSize}
            onChange={setPaperSize}
            orientation="Landscape"
          />
          <button
            type="button"
            onClick={onAddPaket}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-[#163653] border border-slate-300 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Paket</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2B7AB8] hover:bg-[#216396] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting ? 'Membuat PDF...' : 'Cetak PDF'}</span>
          </button>
        </div>
      </div>

      {/* Kertas A4 Landscape */}
      <div className="doc-paper bg-white w-full px-6 py-6 text-black overflow-x-auto">
        {/* Header Perangkat Daerah / Program / Kegiatan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 text-[10px] mb-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="w-[125px] font-bold py-0.5 align-top">Perangkat Daerah</td>
                <td className="w-[10px] py-0.5 align-top">:</td>
                <td className="py-0.5">{workspace.namaSatker || '-'}</td>
              </tr>
              <tr>
                <td className="font-bold py-0.5 align-top">Program</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5">
                  {workspace.programKode} {workspace.programNama}
                </td>
              </tr>
            </tbody>
          </table>
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="w-[125px] font-bold py-0.5 align-top">Kegiatan</td>
                <td className="w-[10px] py-0.5 align-top">:</td>
                <td className="py-0.5">
                  {workspace.kegiatanKode} {workspace.kegiatanNama}
                </td>
              </tr>
              <tr>
                <td className="font-bold py-0.5 align-top">Keluaran / Output</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5">{workspace.keluaranKegiatan || '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Kartu Daftar Sub-Kegiatan Aktif */}
        {displayedSubKegiatan.length > 0 && (
          <div className="mb-5">
            <div className="text-[9px] font-bold uppercase tracking-wide mb-1.5">
              DAFTAR SUB-KEGIATAN AKTIF (SUMBER DPA/RKA)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {displayedSubKegiatan.map((sub) => (
                <div
                  key={sub.id}
                  className="border border-slate-500 rounded-[2px] px-2.5 py-2 flex flex-col justify-between bg-slate-50/40"
                >
                  <div>
                    <div className="text-[8.5px] font-bold font-mono text-black">
                      {sub.kode}
                    </div>
                    <div className="text-[9.5px] font-bold text-black leading-snug">
                      {sub.nama}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[8.5px] mt-2 pt-1 border-t border-slate-300">
                    <span>Pagu Anggaran:</span>
                    <span className="font-bold tabular-nums">
                      {formatRupiahStrict(calcSubTotal(sub.id, sub.paguTotal))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabel 1: TIPE PENYEDIA */}
        {(filterTipe === 'semua' || filterTipe === 'Penyedia') && (
          <div className="mb-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide mb-1.5">
              FORMULIR PERENCANAAN PENGADAAN - TIPE PENYEDIA
            </h2>
            <table className="w-full border-collapse border border-black text-[7.5px] leading-tight">
              <thead>
                <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">NO.</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[90px]">NAMA BARANG/JASA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KRITERIA PELAKU USAHA</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[110px]">URAIAN SINGKAT PEKERJAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">LOKASI PEKERJAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">JENIS PENGADAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KODEFIKASI BARANG/JASA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">CARA PENGADAAN</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[90px]">NAMA PAKET</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[110px]">SPESIFIKASI</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KUAN-TITAS</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">SATUAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">METODE PEMILIHAN</th>
                  <th colSpan={3} className="border border-black px-1 py-0.5 text-center">JADWAL PELAKSANAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">JENIS KONTRAK</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[66px]">NILAI ANGGARAN PENGADAAN (RP)</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">SUMBER DANA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center min-w-[78px]">KODE REKENING</th>
                  <th rowSpan={2} className="no-print border border-black px-1 py-1 text-center">AKSI</th>
                </tr>
                <tr className="bg-slate-100 text-[6.5px]">
                  <th className="border border-black px-1 py-0.5 text-center">PEMILIHAN PENYEDIA</th>
                  <th className="border border-black px-1 py-0.5 text-center">PELAKSANAAN KONTRAK</th>
                  <th className="border border-black px-1 py-0.5 text-center">PEMANFAATAN BARANG/JASA</th>
                </tr>
                <tr className="bg-slate-50 text-[6.5px] font-bold text-center">
                  {Array.from({ length: 20 }, (_, i) => (
                    <th key={i} className="border border-black py-0.5 font-mono">
                      {i + 1}
                    </th>
                  ))}
                  <th className="no-print border border-black py-0.5">-</th>
                </tr>
              </thead>
              <tbody>
                {penyediaList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={21}
                      className="border border-black px-3 py-4 text-center text-slate-500 text-[9px]"
                    >
                      Belum ada paket Tipe Penyedia pada filter ini.
                    </td>
                  </tr>
                ) : (
                  penyediaList.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-blue-50/40">
                      <td className="border border-black px-1 py-1 text-center tabular-nums">{idx + 1}</td>
                      <td className="border border-black px-1.5 py-1">{p.namaBarangJasa}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.kriteriaPelakuUsaha}</td>
                      <td className="border border-black px-1.5 py-1">{p.uraianSingkat}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.lokasiPekerjaan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jenisPengadaan}</td>
                      <td className="border border-black px-1 py-1 text-center font-mono text-[6.5px]">{p.kodefikasiBarangJasa}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.caraPengadaan}</td>
                      <td className="border border-black px-1.5 py-1">{p.namaPaket}</td>
                      <td className="border border-black px-1.5 py-1">{p.spesifikasi}</td>
                      <td className="border border-black px-1 py-1 text-center tabular-nums">{p.kuantitas}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.satuan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.metodePemilihan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPemilihan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPelaksanaan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPemanfaatan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jenisKontrak}</td>
                      <td className="border border-black px-1.5 py-1 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(p.nilaiAnggaran)}
                      </td>
                      <td className="border border-black px-1 py-1 text-center">{p.sumberDana}</td>
                      <td className="border border-black px-1 py-1 text-center font-mono text-[6.5px] whitespace-nowrap">{p.kodeRekening}</td>
                      <td className="no-print border border-black px-1 py-1 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditPaket(p)}
                            title="Edit Paket"
                            className="p-0.5 text-[#163653] hover:bg-blue-100 rounded cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePaket(p.id)}
                            title="Hapus Paket"
                            className="p-0.5 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-100 font-bold text-[8px]">
                  <td colSpan={17} className="border border-black px-2 py-1.5 text-center uppercase">
                    JUMLAH ANGGARAN PENYEDIA
                  </td>
                  <td className="border border-black px-1.5 py-1.5 text-right tabular-nums whitespace-nowrap">
                    {formatRupiahStrict(totalPenyedia).replace('Rp ', '')}
                  </td>
                  <td className="border border-black px-1 py-1.5 text-center">-</td>
                  <td className="border border-black px-1 py-1.5 text-center">-</td>
                  <td className="no-print border border-black px-1 py-1.5" />
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Tabel 2: TIPE SWAKELOLA */}
        {(filterTipe === 'semua' || filterTipe === 'Swakelola') && (
          <div className="mb-4">
            <h2 className="text-[11px] font-bold uppercase tracking-wide mb-1.5">
              FORMULIR PERENCANAAN PENGADAAN - TIPE SWAKELOLA
            </h2>
            <table className="w-full border-collapse border border-black text-[7.5px] leading-tight">
              <thead>
                <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">NO.</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[85px]">NAMA BARANG/JASA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KRITERIA PELAKU USAHA</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[105px]">URAIAN SINGKAT PEKERJAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">LOKASI PEKERJAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">JENIS PENGADAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KODEFIKASI BARANG/JASA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">CARA PENGADAAN</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[85px]">NAMA PAKET</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[105px]">SPESIFIKASI</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">KUAN-TITAS</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">SATUAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">TIPE SWAKELOLA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center min-w-[72px]">PENYELENGGARA SWAKELOLA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">METODE PEMILIHAN</th>
                  <th colSpan={3} className="border border-black px-1 py-0.5 text-center">JADWAL PELAKSANAAN</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">JENIS KONTRAK</th>
                  <th rowSpan={2} className="border border-black px-1.5 py-1 text-center min-w-[66px]">NILAI ANGGARAN PENGADAAN (RP)</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center">SUMBER DANA</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 text-center min-w-[78px]">KODE REKENING</th>
                  <th rowSpan={2} className="no-print border border-black px-1 py-1 text-center">AKSI</th>
                </tr>
                <tr className="bg-slate-100 text-[6.5px]">
                  <th className="border border-black px-1 py-0.5 text-center">PEMILIHAN PENYEDIA</th>
                  <th className="border border-black px-1 py-0.5 text-center">PELAKSANAAN KONTRAK</th>
                  <th className="border border-black px-1 py-0.5 text-center">PEMANFAATAN BARANG/JASA</th>
                </tr>
                <tr className="bg-slate-50 text-[6.5px] font-bold text-center">
                  {Array.from({ length: 22 }, (_, i) => (
                    <th key={i} className="border border-black py-0.5 font-mono">
                      {i + 1}
                    </th>
                  ))}
                  <th className="no-print border border-black py-0.5">-</th>
                </tr>
              </thead>
              <tbody>
                {swakelolaList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={23}
                      className="border border-black px-3 py-4 text-center text-slate-500 text-[9px]"
                    >
                      Belum ada paket Tipe Swakelola pada filter ini.
                    </td>
                  </tr>
                ) : (
                  swakelolaList.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-blue-50/40">
                      <td className="border border-black px-1 py-1 text-center tabular-nums">{idx + 1}</td>
                      <td className="border border-black px-1.5 py-1">{p.namaBarangJasa}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.kriteriaPelakuUsaha}</td>
                      <td className="border border-black px-1.5 py-1">{p.uraianSingkat}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.lokasiPekerjaan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jenisPengadaan}</td>
                      <td className="border border-black px-1 py-1 text-center font-mono text-[6.5px]">{p.kodefikasiBarangJasa}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.caraPengadaan}</td>
                      <td className="border border-black px-1.5 py-1">{p.namaPaket}</td>
                      <td className="border border-black px-1.5 py-1">{p.spesifikasi}</td>
                      <td className="border border-black px-1 py-1 text-center tabular-nums">{p.kuantitas}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.satuan}</td>
                      <td className="border border-black px-1 py-1 text-center tabular-nums">{p.tipeSwakelola || '1'}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.penyelenggaraSwakelola || workspace.unitOrganisasi}</td>
                      <td className="border border-black px-1 py-1 text-center">-</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPemilihan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPelaksanaan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jadwalPemanfaatan}</td>
                      <td className="border border-black px-1 py-1 text-center">{p.jenisKontrak}</td>
                      <td className="border border-black px-1.5 py-1 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(p.nilaiAnggaran)}
                      </td>
                      <td className="border border-black px-1 py-1 text-center">{p.sumberDana}</td>
                      <td className="border border-black px-1 py-1 text-center font-mono text-[6.5px] whitespace-nowrap">{p.kodeRekening}</td>
                      <td className="no-print border border-black px-1 py-1 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditPaket(p)}
                            title="Edit Paket"
                            className="p-0.5 text-[#163653] hover:bg-blue-100 rounded cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePaket(p.id)}
                            title="Hapus Paket"
                            className="p-0.5 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-100 font-bold text-[8px]">
                  <td colSpan={19} className="border border-black px-2 py-1.5 text-center uppercase">
                    JUMLAH ANGGARAN SWAKELOLA
                  </td>
                  <td className="border border-black px-1.5 py-1.5 text-right tabular-nums whitespace-nowrap">
                    {formatRupiahStrict(totalSwakelola).replace('Rp ', '')}
                  </td>
                  <td className="border border-black px-1 py-1.5 text-center">-</td>
                  <td className="border border-black px-1 py-1.5 text-center">-</td>
                  <td className="no-print border border-black px-1 py-1.5" />
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Blok Tanda Tangan */}
        <div className="print-avoid-break grid grid-cols-2 gap-8 mt-8 text-[9px] leading-snug">
          <div>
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
            <div className="mb-1">
              {workspace.kota || 'Serang'}, {workspace.tanggalSurat || '....................'}
            </div>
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
    </div>
  );
};
