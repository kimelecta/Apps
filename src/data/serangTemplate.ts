import type { ExtractedDpaJson } from '../types';

export const EXTRACT_DPA_PROMPT = `Halo AI, Anda bertindak sebagai asisten analis dokumen perencanaan pengadaan barang/jasa dan SIPD untuk Pemerintah Daerah.

TUGAS UTAMA:
Saya memiliki dokumen DPA-SKPD / RKA (atau potongan rincian anggaran belanja OPD). Tolong ekstrak data anggaran ini dan ubah menjadi satu file JSON terstruktur yang valid untuk diunggah ke Aplikasi Sistem Perencanaan PBJ.

ATURAN EKSTRAKSI:
1. Ekstrak data metadata OPD:
   - Nama Pemerintah Daerah (misal: "Kabupaten Serang")
   - Nama OPD (misal: "Sekretariat Daerah - Bagian Pengadaan Barang dan Jasa")
   - Tahun Anggaran: 2026 / 2027 (sesuai dokumen DPA)
   - Nama & NIP Pengguna Anggaran (PA / Kepala Dinas)
2. Ekstrak Sub-Kegiatan:
   - Kode Sub-Kegiatan (misal: 4.01.03.2.03.0001)
   - Nama Sub-Kegiatan
3. Ekstrak Rincian Belanja Barang/Jasa & Modal (prioritaskan kolom Sesudah dengan nilai > 0):
   - Uraian Barang / Jasa
   - Kode Rekening Akun Belanja (misal: 5.1.02.01.001.00024)
   - Volume / Kuantitas (angka murni)
   - Satuan (misal: "Unit", "Paket", "Rim", "Bulan")
   - Nilai Anggaran / Pagu (angka bulat murni tanpa titik/koma/Rp)

FORMAT JSON:
{
  "dokumen_info": {
    "tahun_anggaran": 2026,
    "pemerintah_daerah": "Kabupaten Serang",
    "opd": "[NAMA DINAS / SATKER OPD]",
    "unit_organisasi": "[NAMA BIDANG / BAGIAN]",
    "program_kode": "4.01.03",
    "program_nama": "Program Penunjang Urusan Pemerintahan Daerah Kabupaten/Kota",
    "kegiatan_kode": "4.01.03.2.03",
    "kegiatan_nama": "Pengelolaan Pengadaan Barang dan Jasa",
    "pengguna_anggaran": {
      "nama": "[NAMA PA/KPA]",
      "nip": "[NIP PA]"
    },
    "ppk": {
      "nama": "[NAMA PPK]",
      "nip": "[NIP PPK]"
    }
  },
  "sub_kegiatan_list": [
    {
      "kode": "4.01.03.2.03.0001",
      "nama": "Pengelolaan Pengadaan Barang dan Jasa",
      "pagu_total": 62558000,
      "rincian_belanja": [
        {
          "kode_rekening": "5.1.02.01.001.00025",
          "uraian": "Kertas HVS A4 75Gr",
          "volume": 150,
          "satuan": "Rim",
          "nilai": 8145000
        }
      ]
    }
  ]
}`;

// Data langsung dari lampiran DPA_PBJ_2026_94db55ef.pdf & 4 PDF contoh Kab. Serang
export const SERANG_PBJ_DPA_SAMPLE: ExtractedDpaJson = {
  dokumen_info: {
    tahun_anggaran: 2027,
    pemerintah_daerah: 'Kabupaten Serang',
    opd: 'Sekretariat Daerah - Bagian Pengadaan Barang dan Jasa',
    unit_organisasi: 'Bagian Pengadaan Barang dan Jasa',
    alamat_satker: 'Jalan Veteran Nomor 1, Kota Serang, Provinsi Banten Kode Pos 42116',
    telepon: '(0254) 200123',
    fax: '(0254) 200456',
    website: 'www.serangkab.go.id',
    kota: 'Serang',
    sumber_dana: 'APBD',
    program_kode: '4.01.03',
    program_nama: 'Program Penunjang Urusan Pemerintahan Daerah Kabupaten/Kota',
    kegiatan_kode: '4.01.03.2.03',
    kegiatan_nama: 'Administrasi Keuangan Perangkat Daerah',
    keluaran_kegiatan:
      'Terpenuhinya sarana, prasarana, dan dukungan administratif operasional satuan kerja perangkat daerah.',
    pengguna_anggaran: {
      nama: 'ZALDI DHUHANA, SP., MPP., MT',
      nip: '197106041999011001',
    },
    ppk: {
      nama: 'LUKMAN H',
      nip: '198305102009121002',
    },
  },
  sub_kegiatan_list: [
    {
      kode: '4.01.03.2.03.0001',
      nama: 'Pengelolaan Pengadaan Barang dan Jasa',
      pagu_total: 62558000,
      rincian_belanja: [
        {
          kode_rekening: '5.1.02.01.001.00024',
          uraian: 'Ballpoint/Pulpen; Gel Pen',
          spesifikasi: 'Spesifikasi teknis standar untuk Ballpoint/Pulpen; Gel Pen sesuai kebutuhan operasional.',
          volume: 24,
          satuan: 'Pak',
          nilai: 1464000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.01.001.00024',
          uraian: 'Ballpoint Balliner Hitam/Biru',
          spesifikasi: 'Spesifikasi teknis standar untuk Ballpoint Balliner Hitam/Biru sesuai kebutuhan operasional.',
          volume: 24,
          satuan: 'Lusin',
          nilai: 4944000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.01.001.00024',
          uraian: 'Map Folio',
          spesifikasi: 'Spesifikasi teknis standar untuk Map Folio sesuai kebutuhan operasional.',
          volume: 50,
          satuan: 'Pak',
          nilai: 2380000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.01.001.00025',
          uraian: 'Kertas HVS A4 75Gr',
          spesifikasi: 'Spesifikasi teknis standar untuk Kertas HVS A4 75Gr sesuai kebutuhan operasional.',
          volume: 150,
          satuan: 'Rim',
          nilai: 8145000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.1.02.01.001.00025',
          uraian: 'Kertas HVS F4 75Gr',
          spesifikasi: 'Spesifikasi teknis standar untuk Kertas HVS F4 75Gr sesuai kebutuhan operasional.',
          volume: 150,
          satuan: 'Rim',
          nilai: 8865000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.1.02.01.001.00029',
          uraian: 'Tinta Epson',
          spesifikasi: 'Spesifikasi teknis standar untuk Tinta Epson sesuai kebutuhan operasional.',
          volume: 40,
          satuan: 'Botol',
          nilai: 6760000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.1.02.04.001.00001',
          uraian: 'Perjalanan dinas luar daerah tidak terencana',
          spesifikasi: 'Spesifikasi teknis standar untuk Perjalanan dinas luar daerah tidak terencana sesuai kebutuhan operasional.',
          volume: 5,
          satuan: 'Orang / Hari',
          nilai: 30000000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
      ],
    },
    {
      kode: '4.01.03.2.03.0002',
      nama: 'Pengelolaan Layanan Pengadaan Secara Elektronik',
      pagu_total: 325072000,
      rincian_belanja: [
        {
          kode_rekening: '5.1.02.01.001.00026',
          uraian: 'Fotocopy',
          spesifikasi: 'Spesifikasi teknis standar untuk Fotocopy sesuai kebutuhan operasional.',
          volume: 3110,
          satuan: 'Lembar',
          nilai: 1555000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.01.001.00029',
          uraian: 'Ic Power Laptop (suku cadang komputer/laptop/server/printer dan sejenisnya)',
          spesifikasi: 'Spesifikasi teknis standar untuk Ic Power Laptop sesuai kebutuhan operasional.',
          volume: 29,
          satuan: 'Unit',
          nilai: 10991000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.1.02.02.009.00011',
          uraian: 'Jasa konsultansi berorientasi layanan - jasa survei (Survei Indeks Kepuasan Masyarakat)',
          spesifikasi: 'Kajian/Naskah Akademik/Dokumen Survei Indeks Kepuasan Masyarakat.',
          volume: 1,
          satuan: 'Paket',
          nilai: 50000000,
          jenis_pengadaan: 'Jasa Konsultansi',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.04.001.00001',
          uraian: 'Perjalanan dinas luar daerah tidak terencana',
          spesifikasi: 'Spesifikasi teknis standar untuk Perjalanan dinas luar daerah tidak terencana sesuai kebutuhan operasional.',
          volume: 13,
          satuan: 'Orang / Hari',
          nilai: 78000000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
        {
          kode_rekening: '5.2.02.05.002.00004',
          uraian: 'AC Split 2 PK',
          spesifikasi: 'Spesifikasi teknis standar untuk AC Split 2 PK sesuai kebutuhan operasional.',
          volume: 2,
          satuan: 'Unit',
          nilai: 20026000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.2.02.10.001.00002',
          uraian: 'Laptop 512 GB SSD dan 16 GB RAM',
          spesifikasi: 'Spesifikasi teknis standar untuk Laptop 512 GB SSD dan 16 GB RAM sesuai kebutuhan operasional.',
          volume: 11,
          satuan: 'Unit',
          nilai: 148500000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
        {
          kode_rekening: '5.2.02.10.001.00002',
          uraian: 'Laptop Core i7',
          spesifikasi: 'Spesifikasi teknis standar untuk Laptop Core i7 sesuai kebutuhan operasional.',
          volume: 1,
          satuan: 'Unit',
          nilai: 16000000,
          jenis_pengadaan: 'Barang',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'E-Purchasing',
        },
      ],
    },
    {
      kode: '4.01.03.2.03.0003',
      nama: 'Pembinaan dan Advokasi Pengadaan Barang dan Jasa',
      pagu_total: 374372500,
      rincian_belanja: [
        {
          kode_rekening: '5.1.02.01.001.00026',
          uraian: 'Fotocopy',
          spesifikasi: 'Spesifikasi teknis standar untuk Fotocopy sesuai kebutuhan operasional.',
          volume: 4945,
          satuan: 'Lembar',
          nilai: 2472500,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.02.001.00003',
          uraian: 'Honorarium narasumber atau pembahas',
          spesifikasi: 'Honorarium narasumber atau pembahas pejabat eselon I/disetarakan.',
          volume: 17,
          satuan: 'Orang / Jam',
          nilai: 20400000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
        {
          kode_rekening: '5.1.02.02.009.00003',
          uraian: 'Jasa konsultan - Sistem Manajemen Pengelolaan Pengadaan Barang dan Jasa',
          spesifikasi: 'Sistem Manajemen Pengelolaan Pengadaan Barang dan Jasa.',
          volume: 1,
          satuan: 'Paket',
          nilai: 70000000,
          jenis_pengadaan: 'Jasa Konsultansi',
          cara_pengadaan: 'Penyedia',
          metode_pemilihan: 'Pengadaan Langsung',
        },
        {
          kode_rekening: '5.1.02.02.012.00001',
          uraian: 'Kursus, pelatihan, workshop',
          spesifikasi: 'Kursus, pelatihan, workshop biaya kontribusi peserta.',
          volume: 25,
          satuan: 'Orang / Kegiatan',
          nilai: 162500000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
        {
          kode_rekening: '5.1.02.04.001.00001',
          uraian: 'Perjalanan dinas luar daerah tidak terencana',
          spesifikasi: 'Spesifikasi teknis standar untuk Perjalanan dinas luar daerah tidak terencana sesuai kebutuhan operasional.',
          volume: 17,
          satuan: 'Orang / Hari',
          nilai: 102000000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
        {
          kode_rekening: '5.1.02.04.001.00003',
          uraian: 'Perjalanan dinas dalam daerah tidak terencana',
          spesifikasi: 'Spesifikasi teknis standar untuk Perjalanan dinas dalam daerah tidak terencana sesuai kebutuhan operasional.',
          volume: 34,
          satuan: 'Orang / Hari',
          nilai: 17000000,
          jenis_pengadaan: 'Jasa Lainnya',
          cara_pengadaan: 'Swakelola',
          metode_pemilihan: '-',
        },
      ],
    },
  ],
};

export function formatRupiah(val: number, withPrefix = false): string {
  const num = Math.round(Number(val) || 0);
  if (num === 0) return '-';
  const formatted = num.toLocaleString('id-ID');
  return withPrefix ? `Rp ${formatted}` : formatted;
}

export function formatRupiahStrict(val: number): string {
  const num = Math.round(Number(val) || 0);
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export function generateSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function printWithOrientation(orientation: 'portrait' | 'landscape'): void {
  const existingStyle = document.getElementById('dynamic-print-orientation');
  if (existingStyle) existingStyle.remove();

  const style = document.createElement('style');
  style.id = 'dynamic-print-orientation';
  style.media = 'print';
  style.textContent = `@page { size: A4 ${orientation}; margin: ${orientation === 'landscape' ? '8mm 8mm' : '12mm 14mm'}; }`;
  document.head.appendChild(style);

  setTimeout(() => {
    window.print();
  }, 80);
}
