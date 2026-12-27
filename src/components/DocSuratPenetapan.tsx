import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { Workspace } from '../types';
import { PemdaLogo } from './PemdaLogo';
import { PaperSizeSelector } from './PaperSizeSelector';
import { exportSuratPenetapanPdf, type PaperSize } from '../utils/pdfGenerator';

interface DocSuratPenetapanProps {
  workspace: Workspace;
  onNotify?: (msg: string, type?: 'ok' | 'err') => void;
}

export const DocSuratPenetapan: React.FC<DocSuratPenetapanProps> = ({ workspace, onNotify }) => {
  const [paperSize, setPaperSize] = useState<PaperSize>('F4');
  const [exporting, setExporting] = useState(false);

  const pemdaUpper = (workspace.namaPemda || 'NAMA PEMERINTAH KABUPATEN/KOTA').toUpperCase();
  const satkerUpper = (workspace.namaSatker || 'NAMA SATKER/OPD').toUpperCase();
  const kontakLine = [
    workspace.telepon ? `Telepon: ${workspace.telepon}` : '',
    workspace.fax ? `Faksimile: ${workspace.fax}` : '',
    workspace.website ? `Website: ${workspace.website}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await exportSuratPenetapanPdf(workspace, paperSize);
      if (result === 'saved') {
        onNotify?.(`PDF Surat Penetapan (${paperSize}) berhasil dibuat & disimpan.`);
      }
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Gagal membuat file PDF.', 'err');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Toolbar di atas kertas */}
      <div className="no-print w-full max-w-[215mm] flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="text-sm font-medium text-[#0F2942]">
          1. Surat Penetapan Perencanaan Pengadaan
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaperSizeSelector
            value={paperSize}
            onChange={setPaperSize}
            orientation="Portrait"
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

      {/* Kertas A4 Portrait */}
      <div
        className="doc-paper bg-white w-full max-w-[210mm] min-h-[297mm] px-10 sm:px-14 py-10 text-black"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {/* Kop Surat */}
        <div className="flex items-center gap-4 pb-3">
          <PemdaLogo
            src={workspace.logoDataUrl}
            alt={`Logo ${workspace.namaPemda}`}
            className="w-16 h-16"
          />
          <div className="flex-1 text-center pr-8">
            <div className="text-[14px] sm:text-[15px] font-bold tracking-wide leading-snug">
              PEMERINTAH {pemdaUpper.replace(/^PEMERINTAH\s+/i, '')}
            </div>
            <div className="text-[13px] sm:text-[14px] font-bold leading-snug">
              {satkerUpper}
            </div>
            {workspace.alamatSatker && (
              <div className="text-[10.5px] leading-snug mt-0.5">
                {workspace.alamatSatker}
              </div>
            )}
            {kontakLine && (
              <div className="text-[10px] leading-snug">
                {kontakLine}
              </div>
            )}
          </div>
        </div>
        <div className="kop-divider mb-7" />

        {/* Judul Surat */}
        <div className="text-center mb-7">
          <h1 className="text-[14px] sm:text-[15px] font-bold underline underline-offset-4 tracking-wide">
            SURAT PENETAPAN PERENCANAAN PENGADAAN
          </h1>
          <div className="text-[13.5px] font-bold mt-1.5">
            TAHUN ANGGARAN {workspace.tahunAnggaran}
          </div>
          <div className="text-[12px] font-semibold mt-1">
            Nomor : {workspace.noSuratPenetapan || '.../..../PA-PBJ/...'}
          </div>
        </div>

        {/* Menimbang & Dasar Hukum */}
        <table className="w-full text-[12px] leading-relaxed mb-6 border-collapse">
          <tbody>
            <tr>
              <td className="align-top w-[110px] font-bold py-2 pr-2">Menimbang</td>
              <td className="align-top w-[14px] py-2">:</td>
              <td className="align-top py-2 text-justify">
                bahwa untuk menindaklanjuti dokumen Perencanaan Pengadaan yang telah disusun oleh
                Pejabat Pembuat Komitmen (PPK), maka diperlukan penetapan Perencanaan Pengadaan
                Barang/Jasa Pemerintah di lingkungan{' '}
                {workspace.namaSatker || '................................'} {workspace.namaPemda}.
              </td>
            </tr>
            <tr>
              <td className="align-top font-bold py-2 pr-2">Dasar Hukum</td>
              <td className="align-top py-2">:</td>
              <td className="align-top py-2">
                <ol className="space-y-1.5 list-none pl-0">
                  <li className="flex gap-2">
                    <span>a.</span>
                    <span className="text-justify">
                      Peraturan Presiden Nomor 16 Tahun 2018 beserta perubahannya tentang Pengadaan
                      Barang/Jasa Pemerintah.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span>b.</span>
                    <span className="text-justify">
                      Peraturan Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP) Nomor 11
                      Tahun 2021 tentang Pedoman Perencanaan Pengadaan Barang/Jasa Pemerintah.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span>c.</span>
                    <span className="text-justify">
                      Keputusan Deputi Bidang Monitoring Evaluasi Dan Pengembangan Sistem Informasi
                      LKPP Nomor 10 Tahun 2019 tentang Petunjuk Teknis Perencanaan Pengadaan
                      Barang/Jasa Pemerintah.
                    </span>
                  </li>
                </ol>
              </td>
            </tr>
          </tbody>
        </table>

        {/* MENETAPKAN */}
        <div className="text-center text-[13px] font-bold tracking-wider my-6">
          MENETAPKAN :
        </div>

        <table className="w-full text-[12px] leading-relaxed mb-12 border-collapse">
          <tbody>
            <tr>
              <td className="align-top w-[110px] font-bold py-2 pr-2">KESATU</td>
              <td className="align-top w-[14px] py-2">:</td>
              <td className="align-top py-2 text-justify">
                Perencanaan Pengadaan Barang/Jasa Pemerintah dalam lingkup{' '}
                <strong className="font-bold">
                  {workspace.namaSatker || '................................'}
                </strong>{' '}
                {workspace.namaPemda} Tahun Anggaran {workspace.tahunAnggaran} sebagaimana tercantum
                dalam Lampiran yang merupakan bagian tidak terpisahkan dari Surat Penetapan ini.
              </td>
            </tr>
            <tr>
              <td className="align-top font-bold py-2 pr-2">KEDUA</td>
              <td className="align-top py-2">:</td>
              <td className="align-top py-2 text-justify">
                Hasil Perencanaan Pengadaan dituangkan ke dalam Rencana Umum Pengadaan (RUP)
                Barang/Jasa Pemerintah {workspace.namaPemda} Tahun Anggaran {workspace.tahunAnggaran}.
              </td>
            </tr>
            <tr>
              <td className="align-top font-bold py-2 pr-2">KETIGA</td>
              <td className="align-top py-2">:</td>
              <td className="align-top py-2 text-justify">
                Penetapan ini mulai berlaku pada tanggal ditetapkan dan dapat terus direvisi apabila
                mengalami perubahan atau revisi pada dokumen perencanaan anggaran (DPA/RKA).
              </td>
            </tr>
          </tbody>
        </table>

        {/* Blok Tanda Tangan */}
        <div className="print-avoid-break flex justify-end mt-14">
          <div className="w-[260px] text-[12px] leading-snug">
            <div className="grid grid-cols-[95px_10px_1fr] gap-y-0.5 mb-3">
              <span>Ditetapkan di</span>
              <span>:</span>
              <span>{workspace.kota || 'Serang'}</span>
              <span>Pada tanggal</span>
              <span>:</span>
              <span>{workspace.tanggalSurat || '....................'}</span>
            </div>
            <div className="font-bold uppercase leading-snug">
              PENGGUNA ANGGARAN
              <br />
              {satkerUpper}
            </div>
            <div className="h-20" />
            <div className="font-bold underline underline-offset-2">
              {workspace.namaPA || '........................................'}
            </div>
            <div className="text-[11px] tabular-nums mt-0.5">
              NIP. {workspace.nipPA || '................................'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
