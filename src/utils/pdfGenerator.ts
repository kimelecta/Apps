import { jsPDF } from 'jspdf';
import autoTable, { type RowInput, type UserOptions } from 'jspdf-autotable';
import type { PaketPengadaan, SubKegiatan, Workspace } from '../types';
import {
  buildDefaultIdentifikasiJawaban,
  getJenisKebutuhanLabel,
  getQuestionsByJenis,
} from '../data/identifikasiQuestions';
import { formatRupiah, formatRupiahStrict } from '../data/serangTemplate';

export type PaperSize = 'A4' | 'F4' | 'Legal';

export const PAPER_DIMENSIONS: Record<PaperSize, { w: number; h: number; label: string }> = {
  A4: { w: 210, h: 297, label: 'A4 (210×297 mm)' },
  F4: { w: 215, h: 330, label: 'F4 / Folio (215×330 mm)' },
  Legal: { w: 216, h: 356, label: 'Legal (216×356 mm)' },
};

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\-.]+/g, '_').replace(/_+/g, '_').slice(0, 90);
}

function getFormatDims(size: PaperSize, orientation: 'portrait' | 'landscape'): [number, number] {
  const { w, h } = PAPER_DIMENSIONS[size];
  return orientation === 'portrait' ? [w, h] : [h, w];
}

async function savePdfWithPicker(doc: jsPDF, filename: string): Promise<'saved' | 'cancelled'> {
  const safeName = sanitizeFileName(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  const blob = doc.output('blob');

  // Coba dialog Pilih Folder / Save As native browser jika didukung & tidak diblokir iframe
  const win = window as Window & {
    showSaveFilePicker?: (opts: {
      suggestedName: string;
      types: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<{
      createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };

  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: safeName,
        types: [{ description: 'Dokumen PDF', accept: { 'application/pdf': ['.pdf'] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'saved';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // SecurityError inside sandboxed iframe -> lanjut ke download Blob langsung
    }
  }

  // Fallback universal: langsung unduh file .pdf ke folder Unduhan browser
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'saved';
}

function getLastTableY(doc: jsPDF, fallback = 40): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'PNG';
}

/**
 * Mencegah blok tanda tangan (dan baris JUMLAH) berdiri sendirian di halaman baru.
 * Jika setelah tabel selesai ruang sisa tidak cukup untuk tanda tangan — atau baris
 * terakhir hanya berisi baris JUMLAH tanpa baris data — helper akan menarik beberapa
 * baris data terakhir + baris JUMLAH ke halaman berikutnya lengkap dengan judul kolom
 * berulang (Print Titles) dan baris nomor kolom sehingga menemani blok tanda tangan.
 */
function renderTableWithSignatureGuard(opts: {
  doc: jsPDF;
  pw: number;
  ph: number;
  marginX: number;
  startY: number;
  marginTop: number;
  marginBottom: number;
  head: RowInput[];
  headStyles: UserOptions['headStyles'];
  styles: UserOptions['styles'];
  columnStyles: UserOptions['columnStyles'];
  dataRows: RowInput[];
  totalRow: RowInput;
  sigGapTop: number;
  sigBlockH: number;
  minTailRows?: number;
}): number {
  const {
    doc,
    pw,
    ph,
    marginX,
    startY,
    marginTop,
    marginBottom,
    head,
    headStyles,
    styles,
    columnStyles,
    dataRows,
    totalRow,
    sigGapTop,
    sigBlockH,
    minTailRows = 3,
  } = opts;

  const fullBody: RowInput[] = [...dataRows, totalRow];
  const baseTableOpts: Omit<UserOptions, 'startY' | 'body' | 'didDrawCell'> = {
    margin: { top: marginTop, left: marginX, right: marginX, bottom: marginBottom },
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head,
    headStyles,
    styles,
    columnStyles,
  };

  // 1. Simulasi render pada scratch jsPDF untuk memeriksa sisa ruang & isi halaman terakhir
  const scratch = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [pw, ph] });
  const rowsByPage = new Map<number, Set<number>>();
  autoTable(scratch, {
    ...baseTableOpts,
    startY,
    body: fullBody,
    didDrawCell: (data) => {
      if (data.section === 'body') {
        let set = rowsByPage.get(data.pageNumber);
        if (!set) {
          set = new Set<number>();
          rowsByPage.set(data.pageNumber, set);
        }
        set.add(data.row.index);
      }
    },
  });

  const endPage = scratch.getNumberOfPages();
  const simFinalY = getLastTableY(scratch, startY);
  const sigFits = simFinalY + sigGapTop + sigBlockH <= ph - marginBottom;

  const lastPageSet = rowsByPage.get(endPage) ?? new Set<number>();
  let lastPageDataCount = 0;
  for (const idx of lastPageSet) {
    if (idx < dataRows.length) lastPageDataCount += 1;
  }

  // Jika tanda tangan muat dan halaman terakhir sudah berisi baris data, render normal
  if (dataRows.length === 0 || (sigFits && lastPageDataCount > 0)) {
    autoTable(doc, {
      ...baseTableOpts,
      startY,
      body: fullBody,
    });
    return getLastTableY(doc, startY);
  }

  // 2. Hitung jumlah baris data terakhir yang perlu ditarik ke halaman berikutnya bersama JUMLAH + tanda tangan
  let preferredTail = Math.min(minTailRows, Math.max(1, dataRows.length - 1));
  if (!sigFits && lastPageDataCount > 0 && lastPageDataCount < preferredTail) {
    preferredTail = lastPageDataCount;
  }
  if (dataRows.length <= 1) {
    preferredTail = dataRows.length;
  }

  // Pastikan kombinasi (baris ekor + JUMLAH + tanda tangan) muat dalam 1 halaman baru
  let chosenTail = 1;
  for (let candidate = preferredTail; candidate >= 1; candidate -= 1) {
    const tailBody: RowInput[] = [...dataRows.slice(dataRows.length - candidate), totalRow];
    const tailScratch = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [pw, ph] });
    autoTable(tailScratch, {
      ...baseTableOpts,
      startY: marginTop,
      body: tailBody,
    });
    const tailPages = tailScratch.getNumberOfPages();
    const tailFinalY = getLastTableY(tailScratch, marginTop);
    if (tailPages === 1 && tailFinalY + sigGapTop + sigBlockH <= ph - marginBottom) {
      chosenTail = candidate;
      break;
    }
  }

  const splitIndex = Math.max(0, dataRows.length - chosenTail);
  if (splitIndex > 0) {
    autoTable(doc, {
      ...baseTableOpts,
      startY,
      body: dataRows.slice(0, splitIndex),
    });
    doc.addPage();
    autoTable(doc, {
      ...baseTableOpts,
      startY: marginTop,
      body: [...dataRows.slice(splitIndex), totalRow],
    });
  } else {
    autoTable(doc, {
      ...baseTableOpts,
      startY,
      body: fullBody,
    });
  }

  return getLastTableY(doc, startY);
}

// =============================================================================
// 1. SURAT PENETAPAN PERENCANAAN PENGADAAN (Portrait)
// =============================================================================
export async function exportSuratPenetapanPdf(
  workspace: Workspace,
  paperSize: PaperSize
): Promise<'saved' | 'cancelled'> {
  const [pw, ph] = getFormatDims(paperSize, 'portrait');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pw, ph] });
  const marginX = 20;
  const contentW = pw - marginX * 2;
  let y = 16;

  // Logo Pemda (opsional jika diunggah)
  if (workspace.logoDataUrl && workspace.logoDataUrl.startsWith('data:image/')) {
    try {
      doc.addImage(
        workspace.logoDataUrl,
        detectImageFormat(workspace.logoDataUrl),
        marginX,
        y,
        20,
        20
      );
    } catch {
      // Abaikan jika format logo tidak bisa di-embed jsPDF
    }
  }

  // Kop Surat
  const centerX = pw / 2 + (workspace.logoDataUrl?.startsWith('data:image/') ? 6 : 0);
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  const pemdaUpper = (workspace.namaPemda || 'NAMA PEMERINTAH KABUPATEN/KOTA')
    .toUpperCase()
    .replace(/^PEMERINTAH\s+/i, '');
  doc.text(`PEMERINTAH ${pemdaUpper}`, centerX, y + 6, { align: 'center' });

  doc.setFontSize(12);
  const satkerUpper = (workspace.namaSatker || 'NAMA SATKER/OPD').toUpperCase();
  const satkerLines = doc.splitTextToSize(satkerUpper, contentW - 26);
  doc.text(satkerLines, centerX, y + 12, { align: 'center' });

  let headerY = y + 12 + satkerLines.length * 4.8;
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  if (workspace.alamatSatker) {
    doc.text(workspace.alamatSatker, centerX, headerY, { align: 'center' });
    headerY += 4.2;
  }
  const kontakLine = [
    workspace.telepon ? `Telepon: ${workspace.telepon}` : '',
    workspace.fax ? `Faksimile: ${workspace.fax}` : '',
    workspace.website ? `Website: ${workspace.website}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
  if (kontakLine) {
    doc.text(kontakLine, centerX, headerY, { align: 'center' });
    headerY += 3;
  }

  y = Math.max(y + 23, headerY + 2);
  // Garis ganda kop surat
  doc.setLineWidth(0.8);
  doc.line(marginX, y, pw - marginX, y);
  doc.setLineWidth(0.25);
  doc.line(marginX, y + 1.3, pw - marginX, y + 1.3);
  y += 12;

  // Judul Surat
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  const titleText = 'SURAT PENETAPAN PERENCANAAN PENGADAAN';
  doc.text(titleText, pw / 2, y, { align: 'center' });
  const titleW = doc.getTextWidth(titleText);
  doc.setLineWidth(0.4);
  doc.line(pw / 2 - titleW / 2, y + 1, pw / 2 + titleW / 2, y + 1);
  y += 6.5;

  doc.setFontSize(12);
  doc.text(`TAHUN ANGGARAN ${workspace.tahunAnggaran}`, pw / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(
    `Nomor : ${workspace.noSuratPenetapan || '.../..../PA-PBJ/...'}`,
    pw / 2,
    y,
    { align: 'center' }
  );
  y += 11;

  // Menimbang & Dasar Hukum
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    styles: {
      font: 'times',
      fontSize: 10.5,
      textColor: [0, 0, 0],
      cellPadding: { top: 2, bottom: 2, left: 0.5, right: 1 },
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 5 },
      2: { cellWidth: contentW - 33, halign: 'justify' },
    },
    body: [
      [
        'Menimbang',
        ':',
        `bahwa untuk menindaklanjuti dokumen Perencanaan Pengadaan yang telah disusun oleh Pejabat Pembuat Komitmen (PPK), maka diperlukan penetapan Perencanaan Pengadaan Barang/Jasa Pemerintah di lingkungan ${workspace.namaSatker || '................................'} ${workspace.namaPemda}.`,
      ],
      [
        'Dasar Hukum',
        ':',
        'a. Peraturan Presiden Nomor 16 Tahun 2018 beserta perubahannya tentang Pengadaan Barang/Jasa Pemerintah.\n\nb. Peraturan Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP) Nomor 11 Tahun 2021 tentang Pedoman Perencanaan Pengadaan Barang/Jasa Pemerintah.\n\nc. Keputusan Deputi Bidang Monitoring Evaluasi Dan Pengembangan Sistem Informasi LKPP Nomor 10 Tahun 2019 tentang Petunjuk Teknis Perencanaan Pengadaan Barang/Jasa Pemerintah.',
      ],
    ],
  });

  y = getLastTableY(doc, y) + 10;
  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.text('MENETAPKAN :', pw / 2, y, { align: 'center' });
  y += 6;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    styles: {
      font: 'times',
      fontSize: 10.5,
      textColor: [0, 0, 0],
      cellPadding: { top: 2.2, bottom: 2.2, left: 0.5, right: 1 },
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 5 },
      2: { cellWidth: contentW - 33, halign: 'justify' },
    },
    body: [
      [
        'KESATU',
        ':',
        `Perencanaan Pengadaan Barang/Jasa Pemerintah dalam lingkup ${workspace.namaSatker || '................................'} ${workspace.namaPemda} Tahun Anggaran ${workspace.tahunAnggaran} sebagaimana tercantum dalam Lampiran yang merupakan bagian tidak terpisahkan dari Surat Penetapan ini.`,
      ],
      [
        'KEDUA',
        ':',
        `Hasil Perencanaan Pengadaan dituangkan ke dalam Rencana Umum Pengadaan (RUP) Barang/Jasa Pemerintah ${workspace.namaPemda} Tahun Anggaran ${workspace.tahunAnggaran}.`,
      ],
      [
        'KETIGA',
        ':',
        'Penetapan ini mulai berlaku pada tanggal ditetapkan dan dapat terus direvisi apabila mengalami perubahan atau revisi pada dokumen perencanaan anggaran (DPA/RKA).',
      ],
    ],
  });

  // Blok tanda tangan
  y = getLastTableY(doc, y) + 16;
  if (y + 52 > ph - 16) {
    doc.addPage();
    y = 24;
  }

  const sigX = pw - marginX - 72;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Ditetapkan di', sigX, y);
  doc.text(`: ${workspace.kota || 'Serang'}`, sigX + 25, y);
  y += 5;
  doc.text('Pada tanggal', sigX, y);
  doc.text(`: ${workspace.tanggalSurat || '....................'}`, sigX + 25, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.text('PENGGUNA ANGGARAN', sigX, y);
  y += 4.8;
  const sigSatkerLines = doc.splitTextToSize(satkerUpper, 72);
  doc.text(sigSatkerLines, sigX, y);
  y += sigSatkerLines.length * 4.5 + 22;

  const paName = workspace.namaPA || '................................';
  doc.text(paName, sigX, y);
  const paW = doc.getTextWidth(paName);
  doc.setLineWidth(0.35);
  doc.line(sigX, y + 0.8, sigX + paW, y + 0.8);
  y += 4.8;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.text(`NIP. ${workspace.nipPA || '................................'}`, sigX, y);

  const fileName = `Surat_Penetapan_PBJ_${workspace.tahunAnggaran}_${paperSize}.pdf`;
  return savePdfWithPicker(doc, fileName);
}

// =============================================================================
// 2. IDENTIFIKASI KEBUTUHAN (Auto-fit TEPAT 1 halaman per paket beserta tanda tangan)
// =============================================================================
function renderIdentifikasiContent(
  doc: jsPDF,
  workspace: Workspace,
  paket: PaketPengadaan,
  pw: number,
  marginX: number,
  marginTop: number,
  marginBottom: number,
  scale: number
): { finalY: number; sigBlockH: number; endPage: number } {
  const startPage = doc.getNumberOfPages();
  const contentW = pw - marginX * 2;
  const s = scale;
  let y = marginTop;

  // Judul
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(8, 10.5 * s));
  doc.text('FORMULIR PERTANYAAN IDENTIFIKASI KEBUTUHAN', pw / 2, y, { align: 'center' });
  y += Math.max(4, 6 * s);

  // Header identitas
  const metaRows = [
    ['Kementerian/Lembaga/Pemda', workspace.namaPemda || '-'],
    [
      'Satuan Kerja / OPD',
      `${workspace.namaSatker || '-'}${workspace.unitOrganisasi ? ` (${workspace.unitOrganisasi})` : ''}`,
    ],
    ['Pejabat Pembuat Komitmen', (workspace.namaPPK || '-').toUpperCase()],
    ['Program', `${workspace.programKode || ''} ${workspace.programNama || ''}`.trim() || '-'],
    ['Kegiatan', `${workspace.kegiatanKode || ''} ${workspace.kegiatanNama || ''}`.trim() || '-'],
    ['Sub Kegiatan', `${paket.kodeSubKegiatan || ''} ${paket.namaSubKegiatan || ''}`.trim() || '-'],
    ['Output / Paket', paket.namaBarangJasa || '-'],
    ['Jenis Kebutuhan', getJenisKebutuhanLabel(paket.jenisPengadaan)],
  ];

  autoTable(doc, {
    startY: y,
    margin: { top: marginTop, left: marginX, right: marginX, bottom: marginBottom },
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: Math.max(5.5, 7.8 * s),
      cellPadding: { top: 0.55 * s, bottom: 0.55 * s, left: 0.4, right: 0.4 },
      textColor: [0, 0, 0],
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: Math.max(36, 45 * s) },
      1: { cellWidth: 3 },
      2: { cellWidth: contentW - Math.max(36, 45 * s) - 3 },
    },
    body: metaRows.map(([k, v], i) => [
      k,
      ':',
      {
        content: v,
        styles: i === 2 || i === 7 ? { fontStyle: 'bold' } : {},
      },
    ]),
  });

  y = getLastTableY(doc, y) + Math.max(1.8, 3 * s);

  const qRows = getQuestionsByJenis(paket.jenisPengadaan);
  const defaults = buildDefaultIdentifikasiJawaban(paket, workspace.tahunAnggaran);

  const body: RowInput[] = qRows.map((row) => {
    if (row.type === 'section') {
      return [
        {
          content: row.no,
          styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'center' },
        },
        {
          content: row.label,
          colSpan: 2,
          styles: { fontStyle: 'bold', fillColor: [241, 245, 249] },
        },
      ];
    }

    const rawVal =
      paket.identifikasiJawaban && paket.identifikasiJawaban[row.no] !== undefined
        ? paket.identifikasiJawaban[row.no]
        : defaults[row.no] ?? '';

    const isCostRow =
      (paket.jenisPengadaan === 'Barang' && row.no === '10') ||
      (paket.jenisPengadaan === 'Jasa Konsultansi' && row.no === '8') ||
      ((paket.jenisPengadaan === 'Jasa Lainnya' ||
        paket.jenisPengadaan === 'Pekerjaan Konstruksi') &&
        row.no === '9');

    return [
      { content: row.no, styles: { halign: 'center' } },
      row.label,
      {
        content: rawVal || (isCostRow ? formatRupiahStrict(paket.nilaiAnggaran) : '-'),
        styles: isCostRow ? { fontStyle: 'bold' } : {},
      },
    ];
  });

  const tableFont = Math.max(4.8, 7.6 * s);
  const padY = Math.max(0.45, 1.05 * s);
  const padX = Math.max(0.9, 1.6 * s);

  autoTable(doc, {
    startY: y,
    margin: { top: marginTop, left: marginX, right: marginX, bottom: marginBottom },
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head: [['NO', 'PERTANYAAN', 'JAWABAN / EDIT']],
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: Math.max(5.2, 7.6 * s),
      lineWidth: 0.18,
      lineColor: [0, 0, 0],
      cellPadding: { top: Math.max(0.6, 1.1 * s), bottom: Math.max(0.6, 1.1 * s), left: padX, right: padX },
    },
    styles: {
      font: 'helvetica',
      fontSize: tableFont,
      textColor: [0, 0, 0],
      lineWidth: 0.16,
      lineColor: [0, 0, 0],
      cellPadding: { top: padY, bottom: padY, left: padX, right: padX },
      overflow: 'linebreak',
      valign: 'top',
    },
    columnStyles: {
      0: { cellWidth: Math.max(6.8, 8.5 * s) },
      1: { cellWidth: contentW * 0.44 },
      2: { cellWidth: contentW * 0.56 - Math.max(6.8, 8.5 * s) },
    },
    body,
  });

  const finalY = getLastTableY(doc, y);
  const endPage = doc.getNumberOfPages() - startPage + 1;
  const sigGapTop = Math.max(3.5, 6.5 * s);
  const sigSpaceSign = Math.max(10, 15 * s);
  const sigLine = Math.max(2.9, 3.6 * s);
  const sigBlockH = sigGapTop + sigLine * 3 + sigSpaceSign + sigLine + 2;

  return { finalY, sigBlockH, endPage };
}

export async function exportIdentifikasiKebutuhanPdf(
  workspace: Workspace,
  paketArray: PaketPengadaan[],
  paperSize: PaperSize,
  filenameLabel = 'Identifikasi_Kebutuhan'
): Promise<'saved' | 'cancelled'> {
  const [pw, ph] = getFormatDims(paperSize, 'portrait');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pw, ph] });
  const candidateScales = [1.0, 0.94, 0.89, 0.84, 0.79, 0.74, 0.69, 0.64, 0.59, 0.54, 0.49, 0.45, 0.41];

  paketArray.forEach((paket, pageIndex) => {
    if (pageIndex > 0) doc.addPage();

    // Cari skala terbesar yang memuat Judul + Identitas + Seluruh Baris Tabel + Tanda Tangan dalam TEPAT 1 halaman
    let chosenScale = candidateScales[candidateScales.length - 1];
    let chosenMarginX = 11;
    let chosenMarginTop = 9;
    let chosenMarginBottom = 7;

    for (const s of candidateScales) {
      const mX = s >= 0.85 ? 13 : s >= 0.65 ? 11 : 9;
      const mTop = s >= 0.85 ? 12 : s >= 0.65 ? 9 : 7;
      const mBot = s >= 0.85 ? 9 : 6;
      const scratch = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pw, ph] });
      const res = renderIdentifikasiContent(scratch, workspace, paket, pw, mX, mTop, mBot, s);
      if (res.endPage === 1 && res.finalY + res.sigBlockH <= ph - mBot) {
        chosenScale = s;
        chosenMarginX = mX;
        chosenMarginTop = mTop;
        chosenMarginBottom = mBot;
        break;
      }
    }

    const { finalY } = renderIdentifikasiContent(
      doc,
      workspace,
      paket,
      pw,
      chosenMarginX,
      chosenMarginTop,
      chosenMarginBottom,
      chosenScale
    );

    // Tanda tangan kiri PA, kanan PPK tepat di bawah tabel pada halaman yang sama
    const s = chosenScale;
    const sigFont = Math.max(5.8, 7.6 * s);
    const sigLine = Math.max(2.9, 3.6 * s);
    const sigGapTop = Math.max(3.5, 6.5 * s);
    const availableSpace = ph - chosenMarginBottom - (finalY + sigGapTop + sigLine * 3 + sigLine + 1);
    const sigSpaceSign = Math.max(8, Math.min(16 * s, Math.max(8, availableSpace * 0.72)));

    let y = finalY + sigGapTop;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(sigFont);
    doc.text(`${workspace.kota || 'Serang'}, ${workspace.tanggalSurat || '....................'}`, chosenMarginX, y);
    y += sigLine;

    doc.setFont('helvetica', 'bold');
    doc.text('DISETUJUI OLEH :', chosenMarginX, y);
    doc.text('DISUSUN OLEH :', pw - chosenMarginX, y, { align: 'right' });
    y += sigLine;
    doc.text('PENGGUNA ANGGARAN', chosenMarginX, y);
    doc.text('PEJABAT PEMBUAT KOMITMEN', pw - chosenMarginX, y, { align: 'right' });
    y += sigSpaceSign;

    const paName = (workspace.namaPA || '................................').toUpperCase();
    const ppkName = (workspace.namaPPK || '................................').toUpperCase();
    doc.text(paName, chosenMarginX, y);
    doc.setLineWidth(0.22);
    doc.line(chosenMarginX, y + 0.5, chosenMarginX + doc.getTextWidth(paName), y + 0.5);

    doc.text(ppkName, pw - chosenMarginX, y, { align: 'right' });
    const ppkW = doc.getTextWidth(ppkName);
    doc.line(pw - chosenMarginX - ppkW, y + 0.5, pw - chosenMarginX, y + 0.5);

    y += sigLine;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(Math.max(5.4, sigFont - 0.5));
    doc.text(`NIP. ${workspace.nipPA || '................................'}`, chosenMarginX, y);
    doc.text(`NIP. ${workspace.nipPPK || '................................'}`, pw - chosenMarginX, y, {
      align: 'right',
    });
  });

  const fileName = `${sanitizeFileName(filenameLabel)}_${workspace.tahunAnggaran}_${paperSize}.pdf`;
  return savePdfWithPicker(doc, fileName);
}

// =============================================================================
// 3. FORMULIR PERENCANAAN PENGADAAN (Penyedia 20 Kolom & Swakelola 22 Kolom — Landscape)
// =============================================================================
export async function exportFormulirPerencanaanPdf(
  workspace: Workspace,
  subKegiatanList: SubKegiatan[],
  paketList: PaketPengadaan[],
  filterTipe: 'semua' | 'Penyedia' | 'Swakelola',
  paperSize: PaperSize
): Promise<'saved' | 'cancelled'> {
  const [pw, ph] = getFormatDims(paperSize, 'landscape');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [pw, ph] });
  const marginX = 8;
  const contentW = pw - marginX * 2;
  const tableFontSize = paperSize === 'Legal' ? 6.2 : paperSize === 'F4' ? 5.8 : 5.1;
  const headFontSize = paperSize === 'Legal' ? 5.8 : paperSize === 'F4' ? 5.4 : 4.8;

  let y = 11;

  // Header metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('FORMULIR PERENCANAAN PENGADAAN BARANG/JASA', pw / 2, y, { align: 'center' });
  y += 5;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      textColor: [0, 0, 0],
      cellPadding: { top: 0.6, bottom: 0.6, left: 0.5, right: 0.5 },
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 3 },
      2: { cellWidth: contentW * 0.45 - 31 },
      3: { cellWidth: 28, fontStyle: 'bold' },
      4: { cellWidth: 3 },
      5: { cellWidth: contentW * 0.55 - 31 },
    },
    body: [
      [
        'Perangkat Daerah',
        ':',
        workspace.namaSatker || '-',
        'Kegiatan',
        ':',
        `${workspace.kegiatanKode || ''} ${workspace.kegiatanNama || ''}`.trim() || '-',
      ],
      [
        'Program',
        ':',
        `${workspace.programKode || ''} ${workspace.programNama || ''}`.trim() || '-',
        'Keluaran / Output',
        ':',
        workspace.keluaranKegiatan || '-',
      ],
    ],
  });
  y = getLastTableY(doc, y) + 3;

  // Daftar Sub Kegiatan Aktif (ringkas 3 kolom)
  if (subKegiatanList.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('DAFTAR SUB-KEGIATAN AKTIF (SUMBER DPA/RKA)', marginX, y + 1.5);
    y += 3;

    const subCells = subKegiatanList.map((s) => {
      const items = paketList.filter((p) => p.subKegiatanId === s.id);
      const pagu =
        items.length > 0
          ? items.reduce((acc, it) => acc + (Number(it.nilaiAnggaran) || 0), 0)
          : s.paguTotal;
      return `${s.kode}\n${s.nama}\nPagu Anggaran: ${formatRupiahStrict(pagu)}`;
    });

    const cols = Math.min(3, subCells.length);
    const chunked: string[][] = [];
    for (let i = 0; i < subCells.length; i += cols) {
      const row = subCells.slice(i, i + cols);
      while (row.length < cols) row.push('');
      chunked.push(row);
    }

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.2,
        textColor: [0, 0, 0],
        lineColor: [100, 116, 139],
        lineWidth: 0.2,
        cellPadding: 1.8,
        fillColor: [248, 250, 252],
      },
      body: chunked,
    });
    y = getLastTableY(doc, y) + 5;
  }

  const penyediaList = paketList.filter((p) => p.caraPengadaan === 'Penyedia');
  const swakelolaList = paketList.filter((p) => p.caraPengadaan === 'Swakelola');

  // Helper skala proporsional agar total lebar kolom PAS 100% printable width
  const scaleWidths = (weights: number[]): Record<number, { cellWidth: number; halign?: 'left' | 'center' | 'right' }> => {
    const sum = weights.reduce((a, b) => a + b, 0);
    const out: Record<number, { cellWidth: number }> = {};
    weights.forEach((wt, i) => {
      out[i] = { cellWidth: (wt / sum) * contentW };
    });
    return out;
  };

  if (filterTipe === 'semua' || filterTipe === 'Penyedia') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('FORMULIR PERENCANAAN PENGADAAN - TIPE PENYEDIA', marginX, y);
    y += 2;

    const totalPenyedia = penyediaList.reduce((acc, p) => acc + (Number(p.nilaiAnggaran) || 0), 0);
    // 20 kolom proporsional
    const w20 = [5, 22, 10, 26, 14, 13, 18, 11, 22, 24, 9, 10, 15, 11, 11, 11, 10, 16, 10, 19];

    const dataRows20: RowInput[] = penyediaList.map((p, i) => [
      { content: String(i + 1), styles: { halign: 'center' } },
      p.namaBarangJasa,
      { content: p.kriteriaPelakuUsaha, styles: { halign: 'center' } },
      p.uraianSingkat,
      { content: p.lokasiPekerjaan, styles: { halign: 'center' } },
      { content: p.jenisPengadaan, styles: { halign: 'center' } },
      { content: p.kodefikasiBarangJasa, styles: { halign: 'center' } },
      { content: p.caraPengadaan, styles: { halign: 'center' } },
      p.namaPaket,
      p.spesifikasi,
      { content: String(p.kuantitas), styles: { halign: 'center' } },
      { content: p.satuan, styles: { halign: 'center' } },
      { content: p.metodePemilihan, styles: { halign: 'center' } },
      { content: p.jadwalPemilihan, styles: { halign: 'center' } },
      { content: p.jadwalPelaksanaan, styles: { halign: 'center' } },
      { content: p.jadwalPemanfaatan, styles: { halign: 'center' } },
      { content: p.jenisKontrak, styles: { halign: 'center' } },
      { content: formatRupiah(p.nilaiAnggaran), styles: { halign: 'right', fontStyle: 'bold' } },
      { content: p.sumberDana, styles: { halign: 'center' } },
      { content: p.kodeRekening, styles: { halign: 'center' } },
    ]);

    const totalRow20: RowInput = [
      {
        content: 'JUMLAH ANGGARAN PENYEDIA',
        colSpan: 17,
        styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] },
      },
      {
        content: formatRupiahStrict(totalPenyedia).replace('Rp ', ''),
        styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] },
      },
      { content: '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    ];

    const finalPenyediaY = renderTableWithSignatureGuard({
      doc,
      pw,
      ph,
      marginX,
      startY: y,
      marginTop: 10,
      marginBottom: 10,
      head: [
        [
          { content: 'NO.', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NAMA BARANG/JASA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KRITERIA\nPELAKU\nUSAHA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'URAIAN SINGKAT\nPEKERJAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'LOKASI\nPEKERJAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JENIS\nPENGADAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KODEFIKASI\nBARANG/JASA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CARA\nPENGADAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NAMA PAKET', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SPESIFIKASI', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KUAN-\nTITAS', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SATUAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'METODE\nPEMILIHAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JADWAL PELAKSANAAN', colSpan: 3, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JENIS\nKONTRAK', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NILAI ANGGARAN\nPENGADAAN (RP)', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SUMBER\nDANA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KODE\nREKENING', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        ],
        [
          { content: 'PEMILIHAN\nPENYEDIA', styles: { halign: 'center' } },
          { content: 'PELAKSANAAN\nKONTRAK', styles: { halign: 'center' } },
          { content: 'PEMANFAATAN\nB/J', styles: { halign: 'center' } },
        ],
        Array.from({ length: 20 }, (_, i) => ({
          content: String(i + 1),
          styles: { halign: 'center' as const, fillColor: [248, 250, 252] as [number, number, number], fontSize: headFontSize - 0.5 },
        })),
      ],
      headStyles: {
        fillColor: [226, 232, 240],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: headFontSize,
        lineWidth: 0.15,
        lineColor: [0, 0, 0],
        cellPadding: 0.9,
      },
      styles: {
        font: 'helvetica',
        fontSize: tableFontSize,
        textColor: [0, 0, 0],
        lineWidth: 0.15,
        lineColor: [0, 0, 0],
        cellPadding: 0.9,
        overflow: 'linebreak',
      },
      columnStyles: scaleWidths(w20),
      dataRows: dataRows20,
      totalRow: totalRow20,
      sigGapTop: 7,
      sigBlockH: 34,
      minTailRows: 3,
    });

    y = finalPenyediaY + 7;

    // Jika cetak gabungan ('semua'), tampilkan tanda tangan Tipe Penyedia terlebih dahulu,
    // lalu pindah halaman baru sebelum masuk ke Tabel Tipe Swakelola
    if (filterTipe === 'semua') {
      if (y + 30 > ph - 8) {
        doc.addPage();
        y = 14;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.text(`${workspace.kota || 'Serang'}, ${workspace.tanggalSurat || '....................'}`, pw - marginX, y, { align: 'right' });
      y += 3.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('DISETUJUI OLEH :', marginX, y);
      doc.text('DISUSUN OLEH :', pw - marginX, y, { align: 'right' });
      y += 3.5;
      doc.text('PENGGUNA ANGGARAN', marginX, y);
      doc.text('PEJABAT PEMBUAT KOMITMEN', pw - marginX, y, { align: 'right' });
      y += 15;

      const paName1 = (workspace.namaPA || '................................').toUpperCase();
      const ppkName1 = (workspace.namaPPK || '................................').toUpperCase();
      doc.text(paName1, marginX, y);
      doc.setLineWidth(0.25);
      doc.line(marginX, y + 0.5, marginX + doc.getTextWidth(paName1), y + 0.5);
      doc.text(ppkName1, pw - marginX, y, { align: 'right' });
      const ppkW1 = doc.getTextWidth(ppkName1);
      doc.line(pw - marginX - ppkW1, y + 0.5, pw - marginX, y + 0.5);
      y += 3.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(`NIP. ${workspace.nipPA || '................................'}`, marginX, y);
      doc.text(`NIP. ${workspace.nipPPK || '................................'}`, pw - marginX, y, { align: 'right' });

      // Pindah halaman setelah tanda tangan
      doc.addPage();
      y = 12;
    }
  }

  if (filterTipe === 'semua' || filterTipe === 'Swakelola') {
    if (filterTipe !== 'semua' && y + 36 > ph - 12) {
      doc.addPage();
      y = 12;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('FORMULIR PERENCANAAN PENGADAAN - TIPE SWAKELOLA', marginX, y);
    y += 2;

    const totalSwakelola = swakelolaList.reduce((acc, p) => acc + (Number(p.nilaiAnggaran) || 0), 0);
    // 22 kolom proporsional
    const w22 = [5, 20, 9, 24, 13, 12, 16, 10, 20, 22, 8, 9, 8, 16, 9, 10, 10, 10, 9, 15, 9, 18];

    const dataRows22: RowInput[] = swakelolaList.map((p, i) => [
      { content: String(i + 1), styles: { halign: 'center' } },
      p.namaBarangJasa,
      { content: p.kriteriaPelakuUsaha, styles: { halign: 'center' } },
      p.uraianSingkat,
      { content: p.lokasiPekerjaan, styles: { halign: 'center' } },
      { content: p.jenisPengadaan, styles: { halign: 'center' } },
      { content: p.kodefikasiBarangJasa, styles: { halign: 'center' } },
      { content: p.caraPengadaan, styles: { halign: 'center' } },
      p.namaPaket,
      p.spesifikasi,
      { content: String(p.kuantitas), styles: { halign: 'center' } },
      { content: p.satuan, styles: { halign: 'center' } },
      { content: p.tipeSwakelola || '1', styles: { halign: 'center' } },
      { content: p.penyelenggaraSwakelola || workspace.unitOrganisasi || '-', styles: { halign: 'center' } },
      { content: '-', styles: { halign: 'center' } },
      { content: p.jadwalPemilihan, styles: { halign: 'center' } },
      { content: p.jadwalPelaksanaan, styles: { halign: 'center' } },
      { content: p.jadwalPemanfaatan, styles: { halign: 'center' } },
      { content: p.jenisKontrak, styles: { halign: 'center' } },
      { content: formatRupiah(p.nilaiAnggaran), styles: { halign: 'right', fontStyle: 'bold' } },
      { content: p.sumberDana, styles: { halign: 'center' } },
      { content: p.kodeRekening, styles: { halign: 'center' } },
    ]);

    const totalRow22: RowInput = [
      {
        content: 'JUMLAH ANGGARAN SWAKELOLA',
        colSpan: 19,
        styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] },
      },
      {
        content: formatRupiahStrict(totalSwakelola).replace('Rp ', ''),
        styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] },
      },
      { content: '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
      { content: '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    ];

    const finalSwakelolaY = renderTableWithSignatureGuard({
      doc,
      pw,
      ph,
      marginX,
      startY: y,
      marginTop: 10,
      marginBottom: 10,
      head: [
        [
          { content: 'NO.', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NAMA BARANG/JASA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KRITERIA\nPELAKU\nUSAHA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'URAIAN SINGKAT\nPEKERJAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'LOKASI', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JENIS\nPENGADAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KODEFIKASI\nB/J', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'CARA\nPENGADAAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NAMA PAKET', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SPESIFIKASI', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KUAN-\nTITAS', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SATUAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'TIPE\nSWA.', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'PENYELENGGARA\nSWAKELOLA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'METODE\nPEMILIHAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JADWAL PELAKSANAAN', colSpan: 3, styles: { halign: 'center', valign: 'middle' } },
          { content: 'JENIS\nKONTRAK', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'NILAI ANGGARAN\n(RP)', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'SUMBER\nDANA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'KODE\nREKENING', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        ],
        [
          { content: 'PEMILIHAN', styles: { halign: 'center' } },
          { content: 'PELAKSANAAN', styles: { halign: 'center' } },
          { content: 'PEMANFAATAN', styles: { halign: 'center' } },
        ],
        Array.from({ length: 22 }, (_, i) => ({
          content: String(i + 1),
          styles: { halign: 'center' as const, fillColor: [248, 250, 252] as [number, number, number], fontSize: headFontSize - 0.5 },
        })),
      ],
      headStyles: {
        fillColor: [226, 232, 240],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: headFontSize - 0.2,
        lineWidth: 0.15,
        lineColor: [0, 0, 0],
        cellPadding: 0.8,
      },
      styles: {
        font: 'helvetica',
        fontSize: tableFontSize - 0.15,
        textColor: [0, 0, 0],
        lineWidth: 0.15,
        lineColor: [0, 0, 0],
        cellPadding: 0.8,
        overflow: 'linebreak',
      },
      columnStyles: scaleWidths(w22),
      dataRows: dataRows22,
      totalRow: totalRow22,
      sigGapTop: 6,
      sigBlockH: 34,
      minTailRows: 3,
    });

    y = finalSwakelolaY + 6;
  }

  // Blok tanda tangan
  if (y + 34 > ph - 10) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('DISETUJUI OLEH :', marginX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${workspace.kota || 'Serang'}, ${workspace.tanggalSurat || '....................'}`, pw - marginX, y - 3.5, {
    align: 'right',
  });
  doc.setFont('helvetica', 'bold');
  doc.text('DISUSUN OLEH :', pw - marginX, y, { align: 'right' });
  y += 3.5;
  doc.text('PENGGUNA ANGGARAN', marginX, y);
  doc.text('PEJABAT PEMBUAT KOMITMEN', pw - marginX, y, { align: 'right' });
  y += 16;

  const paName = (workspace.namaPA || '................................').toUpperCase();
  const ppkName = (workspace.namaPPK || '................................').toUpperCase();
  doc.text(paName, marginX, y);
  doc.setLineWidth(0.25);
  doc.line(marginX, y + 0.5, marginX + doc.getTextWidth(paName), y + 0.5);

  doc.text(ppkName, pw - marginX, y, { align: 'right' });
  const ppkW = doc.getTextWidth(ppkName);
  doc.line(pw - marginX - ppkW, y + 0.5, pw - marginX, y + 0.5);

  y += 3.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`NIP. ${workspace.nipPA || '................................'}`, marginX, y);
  doc.text(`NIP. ${workspace.nipPPK || '................................'}`, pw - marginX, y, {
    align: 'right',
  });

  const label = filterTipe === 'semua' ? 'Formulir_Perencanaan_PBJ' : `Formulir_Perencanaan_${filterTipe}`;
  return savePdfWithPicker(doc, `${label}_${workspace.tahunAnggaran}_${paperSize}.pdf`);
}

// =============================================================================
// 4. PROYEKSI PEMAKETAN PENGADAAN (18 Kolom Matriks — Landscape)
// =============================================================================
export async function exportProyeksiPemaketanPdf(
  workspace: Workspace,
  paketList: PaketPengadaan[],
  paperSize: PaperSize
): Promise<'saved' | 'cancelled'> {
  const [pw, ph] = getFormatDims(paperSize, 'landscape');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [pw, ph] });
  const marginX = 8;
  const contentW = pw - marginX * 2;
  const tableFontSize = paperSize === 'Legal' ? 6.5 : paperSize === 'F4' ? 6.1 : 5.4;

  let y = 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `FORMULIR PROYEKSI PEMAKETAN PENGADAAN BARANG/ JASA TAHUN ANGGARAN ${workspace.tahunAnggaran}`,
    pw / 2,
    y,
    { align: 'center' }
  );
  y += 4.8;
  doc.setFontSize(8.5);
  doc.text(`NAMA OPD/SATKER : ${(workspace.namaSatker || '-').toUpperCase()}`, pw / 2, y, {
    align: 'center',
  });
  y += 5;

  const totals = {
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

  const dataRows18: RowInput[] = paketList.map((p, i) => {
    const v = Number(p.nilaiAnggaran) || 0;
    const isPenyedia = p.caraPengadaan === 'Penyedia';
    totals.grandTotal += v;
    if (p.caraPengadaan === 'Swakelola') totals.swakelola += v;
    else if (p.caraPengadaan === 'Penyedia') totals.penyedia += v;
    else totals.nonPengadaan += v;

    if (p.jenisPengadaan === 'Barang') totals.barang += v;
    else if (p.jenisPengadaan === 'Jasa Lainnya') totals.jasaLainnya += v;
    else if (p.jenisPengadaan === 'Jasa Konsultansi') totals.jasaKonsultansi += v;
    else if (p.jenisPengadaan === 'Pekerjaan Konstruksi') totals.konstruksi += v;

    if (isPenyedia) {
      if (p.metodePemilihan === 'E-Purchasing') totals.epurchasing += v;
      else if (p.metodePemilihan === 'Pengadaan Langsung') totals.pengadaanLangsung += v;
      else if (p.metodePemilihan === 'Penunjukan Langsung') totals.penunjukanLangsung += v;
      else if (p.metodePemilihan === 'Tender Cepat') totals.tenderCepat += v;
      else if (p.metodePemilihan === 'Tender') totals.tender += v;
      else if (p.metodePemilihan === 'Seleksi') totals.seleksi += v;
    }

    return [
      { content: String(i + 1), styles: { halign: 'center' } },
      p.unitEselonIII || workspace.unitOrganisasi || '-',
      p.namaPaket,
      { content: p.caraPengadaan === 'Swakelola' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.caraPengadaan === 'Penyedia' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.caraPengadaan === 'Non Pengadaan' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.jenisPengadaan === 'Barang' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.jenisPengadaan === 'Jasa Lainnya' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.jenisPengadaan === 'Jasa Konsultansi' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: p.jenisPengadaan === 'Pekerjaan Konstruksi' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'E-Purchasing' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'Pengadaan Langsung' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'Penunjukan Langsung' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'Tender Cepat' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'Tender' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: isPenyedia && p.metodePemilihan === 'Seleksi' ? formatRupiah(v) : '-', styles: { halign: 'right' } },
      { content: formatRupiah(v), styles: { halign: 'right', fontStyle: 'bold' } },
      { content: p.kodeRekening, styles: { halign: 'center' } },
    ];
  });

  const totalRow18: RowInput = [
    {
      content: 'JUMLAH TOTAL',
      colSpan: 3,
      styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] },
    },
    { content: formatRupiah(totals.swakelola), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.penyedia), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.nonPengadaan), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.barang), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.jasaLainnya), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.jasaKonsultansi), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.konstruksi), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.epurchasing), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.pengadaanLangsung), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.penunjukanLangsung), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.tenderCepat), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.tender), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.seleksi), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: formatRupiah(totals.grandTotal), styles: { halign: 'right', fontStyle: 'bold', fillColor: [241, 245, 249] } },
    { content: '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] } },
  ];

  const w18 = [6, 28, 36, 15, 15, 15, 15, 15, 16, 15, 15, 15, 15, 14, 14, 14, 18, 23];
  const w18Sum = w18.reduce((a, b) => a + b, 0);
  const colStyles18: Record<number, { cellWidth: number }> = {};
  w18.forEach((wt, i) => {
    colStyles18[i] = { cellWidth: (wt / w18Sum) * contentW };
  });

  const finalProyeksiY = renderTableWithSignatureGuard({
    doc,
    pw,
    ph,
    marginX,
    startY: y,
    marginTop: 10,
    marginBottom: 10,
    head: [
      [
        { content: 'NO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'UNIT ESELON III', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'NAMA PAKET', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'CARA PENGADAAN', colSpan: 3, styles: { halign: 'center', valign: 'middle' } },
        { content: 'JENIS PENGADAAN', colSpan: 4, styles: { halign: 'center', valign: 'middle' } },
        { content: 'METODE PEMILIHAN PENYEDIA', colSpan: 6, styles: { halign: 'center', valign: 'middle' } },
        { content: 'NILAI PAKET\n(RP.)', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'KODE\nAKUN/REKENING', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      ],
      [
        { content: 'SWAKELOLA\n(RP)', styles: { halign: 'center' } },
        { content: 'PENYEDIA\n(RP)', styles: { halign: 'center' } },
        { content: 'NON\nPENGADAAN', styles: { halign: 'center' } },
        { content: 'BARANG\n(RP)', styles: { halign: 'center' } },
        { content: 'JASA\nLAINNYA', styles: { halign: 'center' } },
        { content: 'JASA\nKONSULTANSI', styles: { halign: 'center' } },
        { content: 'PEK.\nKONSTRUKSI', styles: { halign: 'center' } },
        { content: 'E-PURCHASING\n(RP)', styles: { halign: 'center' } },
        { content: 'PENGADAAN\nLANGSUNG', styles: { halign: 'center' } },
        { content: 'PENUNJUKAN\nLANGSUNG', styles: { halign: 'center' } },
        { content: 'TENDER\nCEPAT', styles: { halign: 'center' } },
        { content: 'TENDER\n(RP)', styles: { halign: 'center' } },
        { content: 'SELEKSI\n(RP)', styles: { halign: 'center' } },
      ],
      Array.from({ length: 18 }, (_, i) => ({
        content: String(i + 1),
        styles: { halign: 'center' as const, fillColor: [248, 250, 252] as [number, number, number] },
      })),
    ],
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: tableFontSize - 0.5,
      lineWidth: 0.16,
      lineColor: [0, 0, 0],
      cellPadding: 0.9,
    },
    styles: {
      font: 'helvetica',
      fontSize: tableFontSize,
      textColor: [0, 0, 0],
      lineWidth: 0.16,
      lineColor: [0, 0, 0],
      cellPadding: 1,
      overflow: 'linebreak',
    },
    columnStyles: colStyles18,
    dataRows: dataRows18,
    totalRow: totalRow18,
    sigGapTop: 8,
    sigBlockH: 34,
    minTailRows: 3,
  });

  y = finalProyeksiY + 8;
  if (y + 34 > ph - 10) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`${workspace.kota || 'Serang'}, ${workspace.tanggalSurat || '....................'}`, marginX, y);
  doc.text('Disusun Oleh :', pw - marginX, y, { align: 'right' });
  y += 3.8;
  doc.setFont('helvetica', 'bold');
  doc.text('PENGGUNA ANGGARAN', marginX, y);
  doc.text('PEJABAT PEMBUAT KOMITMEN', pw - marginX, y, { align: 'right' });
  y += 16;

  const paName = (workspace.namaPA || '................................').toUpperCase();
  const ppkName = (workspace.namaPPK || '................................').toUpperCase();
  doc.text(paName, marginX, y);
  doc.setLineWidth(0.25);
  doc.line(marginX, y + 0.5, marginX + doc.getTextWidth(paName), y + 0.5);

  doc.text(ppkName, pw - marginX, y, { align: 'right' });
  const ppkW = doc.getTextWidth(ppkName);
  doc.line(pw - marginX - ppkW, y + 0.5, pw - marginX, y + 0.5);

  y += 3.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`NIP. ${workspace.nipPA || '................................'}`, marginX, y);
  doc.text(`NIP. ${workspace.nipPPK || '................................'}`, pw - marginX, y, {
    align: 'right',
  });

  return savePdfWithPicker(doc, `Proyeksi_Pemaketan_PBJ_${workspace.tahunAnggaran}_${paperSize}.pdf`);
}
