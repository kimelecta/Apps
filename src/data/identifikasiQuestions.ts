import type { JenisPengadaan, PaketPengadaan } from '../types';

export interface IdentifikasiRow {
  type: 'section' | 'question';
  no: string;
  label: string;
  multiline?: boolean;
}

export const BARANG_QUESTIONS: IdentifikasiRow[] = [
  { type: 'section', no: 'A.', label: 'Identifikasi Kebutuhan Barang' },
  { type: 'question', no: '1', label: 'Nama Barang' },
  { type: 'question', no: '2', label: 'Fungsi/Kegunaan' },
  { type: 'question', no: '3', label: 'Ukuran/kapasitas' },
  { type: 'question', no: '4', label: 'Spesifikasi Teknis', multiline: true },
  { type: 'question', no: '5', label: 'Jumlah Barang yang diperlukan' },
  { type: 'question', no: '6', label: 'Pihak yang akan menggunakan/mengelola Barang' },
  {
    type: 'question',
    no: '7',
    label: 'Total perkiraan waktu pengadaan Barang (termasuk waktu pengiriman barang sampai tiba di lokasi)',
  },
  { type: 'question', no: '8', label: 'Terdapat di e-Katalog LKPP' },
  { type: 'question', no: '9', label: 'Tingkat prioritas kebutuhan Barang' },
  { type: 'question', no: '10', label: 'Perkiraan biaya' },
  { type: 'section', no: 'B.', label: 'Dalam rangka menunjang tugas dan fungsi organisasi' },
  { type: 'question', no: '11', label: 'Jumlah pegawai dalam unit kerja' },
  {
    type: 'question',
    no: '12',
    label: 'Tingkat beban tugas dan tanggungjawab pegawai dalam melaksanakan tugas dan fungsi unit kerja',
  },
  {
    type: 'question',
    no: '13',
    label: 'Jumlah barang yang telah tersedia/dimiliki/dikuasai dapat memenuhi kebutuhan pada unit kerja',
  },
  {
    type: 'section',
    no: 'C.',
    label: 'Identifikasi barang yang telah tersedia/ dimiliki/ dikuasai',
  },
  {
    type: 'question',
    no: '14',
    label: 'Jumlah barang sejenis yang telah tersedia/dimiliki/dikuasai',
  },
  { type: 'question', no: '15', label: 'Kondisi/kelayakan Barang', multiline: true },
  { type: 'question', no: '16', label: 'Lokasi/keberadaan Barang' },
  {
    type: 'question',
    no: '17',
    label: 'Sumber dana pengadaan barang yang telah tersedia/ dimiliki/ dikuasai',
    multiline: true,
  },
  { type: 'section', no: 'D.', label: 'Identifikasi pasokan (supply) barang' },
  {
    type: 'question',
    no: '18',
    label: 'Kemudahan memperoleh Barang di pasaran Indonesia sesuai dengan jumlah yang dibutuhkan',
  },
  {
    type: 'question',
    no: '19',
    label: 'Terdapat produsen/pelaku usaha yang dinilai mampu dan memenuhi syarat',
  },
  { type: 'question', no: '20', label: 'Kriteria Barang', multiline: true },
  { type: 'question', no: '21', label: 'Persyaratan Barang memiliki nilai TKDN tertentu', multiline: true },
  { type: 'section', no: 'E.', label: 'Persyaratan Lain Yang Diperlukan' },
  { type: 'question', no: '22', label: 'Cara Pengiriman' },
  { type: 'question', no: '23', label: 'Cara Pengangkutan' },
  { type: 'question', no: '24', label: 'Cara Pemasangan' },
  { type: 'question', no: '25', label: 'Cara Penyimpanan' },
  { type: 'question', no: '26', label: 'Cara Pengoperasian / Penggunaan' },
  { type: 'question', no: '27', label: 'Kebutuhan Pelatihan Untuk Pengoperasian/ Pemeliharaan Barang' },
  { type: 'question', no: '28', label: 'Aspek Pengadaan Berkelanjutan' },
  { type: 'section', no: 'F.', label: 'Konsolidasi pengadaan barang' },
  { type: 'question', no: '29', label: 'Terdapat Pengadaan Barang Sejenis Pada Kegiatan Lain' },
  { type: 'question', no: '30', label: 'Indikasi Konsolidasi Atas Pengadaan Barang' },
];

export const KONSULTANSI_QUESTIONS: IdentifikasiRow[] = [
  { type: 'section', no: 'A.', label: 'Identifikasi Kebutuhan Pekerjaan Jasa Konsultansi' },
  { type: 'question', no: '1', label: 'Nama Pekerjaan Jasa Konsultansi' },
  {
    type: 'question',
    no: '2',
    label: 'Jelaskan kriteria INDIKATOR KINERJA/SPESIFIKASI KINERJA yang dibutuhkan untuk pekerjaan ini',
    multiline: true,
  },
  { type: 'question', no: '3', label: 'Target/Sasaran Yang Diharapkan' },
  { type: 'question', no: '4', label: 'Manfaat' },
  { type: 'question', no: '5', label: 'Kuantitas' },
  { type: 'question', no: '6', label: 'Ruang lingkup pekerjaan', multiline: true },
  { type: 'question', no: '7', label: 'Waktu penggunaan' },
  { type: 'question', no: '8', label: 'Perkiraan Biaya' },
  { type: 'section', no: 'B.', label: 'Identifikasi Manajemen Penunjang Tugas dan Fungsi PPK' },
  {
    type: 'question',
    no: '9',
    label: 'Jumlah pegawai dalam unit kerja (dalam tim pengelolaan manajemen PPK)',
  },
  {
    type: 'question',
    no: '10',
    label: 'Tingkat beban tugas dan tanggung jawab pegawai dalam melaksanakan tugas dan fungsi Tim Pengelolaan Manajemen PPK',
  },
  { type: 'section', no: 'C.', label: 'Identifikasi Pelaku Usaha' },
  { type: 'question', no: '11', label: 'Jenis Pelaku Usaha' },
  {
    type: 'question',
    no: '12',
    label: 'Terdapat pelaku usaha yang dinilai mampu dan memenuhi syarat',
  },
  {
    type: 'question',
    no: '13',
    label: 'Apabila terbatas, jelaskan dan sebutkan nama penyedia...',
    multiline: true,
  },
  { type: 'section', no: 'D.', label: 'Konsolidasi pengadaan Jasa Konsultansi' },
  { type: 'question', no: '14', label: 'Terdapat pekerjaan sejenis pada kegiatan lain' },
  { type: 'question', no: '15', label: 'Indikasi konsolidasi atas pekerjaan' },
];

export const JASA_LAINNYA_QUESTIONS: IdentifikasiRow[] = [
  { type: 'section', no: 'A.', label: 'Identifikasi Kebutuhan Pekerjaan Jasa Lainnya' },
  { type: 'question', no: '1', label: 'Nama/jenis Pekerjaan Jasa Lainnya' },
  {
    type: 'question',
    no: '2',
    label: 'Jelaskan kriteria INDIKATOR KINERJA/SPESIFIKASI KINERJA yang dibutuhkan untuk pekerjaan ini',
    multiline: true,
  },
  { type: 'question', no: '3', label: 'Jelaskan fungsi/kegunaan pekerjaan tersebut', multiline: true },
  { type: 'question', no: '4', label: 'Jelaskan rincian ruang lingkup kegiatan pekerjaan', multiline: true },
  { type: 'question', no: '5', label: 'Jelaskan kapan pekerjaan ini direncanakan akan dimanfaatkan' },
  { type: 'question', no: '6', label: 'Jelaskan Pihak yang akan menggunakan/mengelola pekerjaan' },
  { type: 'question', no: '7', label: 'Jelaskan Total perkiraan JANGKA WAKTU PELAKSANAAN KONTRAK' },
  { type: 'question', no: '8', label: 'Apakah pekerjaan ini Terdapat di e-Katalog LKPP' },
  { type: 'question', no: '9', label: 'Perkiraan Biaya' },
  { type: 'section', no: 'B.', label: 'Identifikasi Manajemen Penunjang Tugas dan Fungsi PPK' },
  {
    type: 'question',
    no: '10',
    label: 'Jumlah pegawai dalam unit kerja (dalam tim pengelolaan manajemen PPK)',
  },
  {
    type: 'question',
    no: '11',
    label: 'Tingkat beban tugas dan tanggung jawab pegawai dalam melaksanakan tugas dan fungsi Tim Pengelolaan Manajemen PPK',
  },
  { type: 'section', no: 'C.', label: 'Identifikasi Pekerjaan Yang Telah Dilakukan' },
  { type: 'question', no: '12', label: 'Jelaskan lokasi pekerjaan yang dibutuhkan' },
  {
    type: 'question',
    no: '13',
    label: 'Jelaskan sumber dana pengadaan barang/jasa tersebut pada pengadaan tahun-tahun sebelumnya',
  },
  { type: 'section', no: 'D.', label: 'Konsolidasi pengadaan Pekerjaan Jasa Lainnya' },
  { type: 'question', no: '14', label: 'Terdapat pekerjaan sejenis pada kegiatan lain' },
  { type: 'question', no: '15', label: 'Indikasi konsolidasi atas pekerjaan' },
];

export function getQuestionsByJenis(jenis: JenisPengadaan): IdentifikasiRow[] {
  if (jenis === 'Jasa Konsultansi') return KONSULTANSI_QUESTIONS;
  if (jenis === 'Jasa Lainnya' || jenis === 'Pekerjaan Konstruksi') return JASA_LAINNYA_QUESTIONS;
  return BARANG_QUESTIONS;
}

export function getJenisKebutuhanLabel(jenis: JenisPengadaan): string {
  if (jenis === 'Jasa Konsultansi') return 'Pengadaan Jasa Konsultansi';
  if (jenis === 'Jasa Lainnya') return 'Pengadaan Jasa Lainnya';
  if (jenis === 'Pekerjaan Konstruksi') return 'Pekerjaan Konstruksi';
  return 'Pengadaan Barang';
}

export function buildDefaultIdentifikasiJawaban(
  paket: Pick<
    PaketPengadaan,
    | 'namaBarangJasa'
    | 'spesifikasi'
    | 'kuantitas'
    | 'satuan'
    | 'nilaiAnggaran'
    | 'lokasiPekerjaan'
    | 'sumberDana'
    | 'jenisPengadaan'
    | 'namaSubKegiatan'
    | 'metodePemilihan'
    | 'jadwalPemanfaatan'
  >,
  tahunAnggaran: number
): Record<string, string> {
  const rp = `Rp ${Math.round(paket.nilaiAnggaran || 0).toLocaleString('id-ID')}`;
  if (paket.jenisPengadaan === 'Jasa Konsultansi') {
    return {
      '1': paket.namaBarangJasa,
      '2': '1 Laporan Konsepsi\n2 Dokumen Detailed Engineering Design / Kajian Teknis\n3 Dokumen Laporan Akhir',
      '3': 'Dokumen Perencanaan / Laporan Lengkap',
      '4': 'Mendapatkan dokumen perencanaan/kajian yang berkualitas sesuai peraturan perundang-undangan',
      '5': `${paket.kuantitas} ${paket.satuan}`,
      '6': paket.spesifikasi || 'Survey lapangan, analisis teknis, penyusunan laporan dan rekomendasi',
      '7': '60 Hari',
      '8': rp,
      '9': '3 Orang',
      '10': 'Sedang',
      '11': 'Usaha Kecil / Non Kecil',
      '12': 'Ya, tersedia',
      '13': `Beberapa calon penyedia di wilayah ${paket.lokasiPekerjaan || 'daerah'} berkualifikasi lengkap.`,
      '14': 'Tidak',
      '15': 'Tidak ada indikasi konsolidasi',
    };
  }
  if (paket.jenisPengadaan === 'Jasa Lainnya' || paket.jenisPengadaan === 'Pekerjaan Konstruksi') {
    return {
      '1': paket.namaBarangJasa,
      '2': paket.spesifikasi || `Spesifikasi teknis standar untuk ${paket.namaBarangJasa} sesuai kebutuhan operasional.`,
      '3': `Pengadaan ${paket.namaBarangJasa} guna mendukung sub-kegiatan ${paket.namaSubKegiatan}.`,
      '4': `Pelaksanaan kegiatan ${paket.namaBarangJasa} sesuai standar operasional`,
      '5': paket.jadwalPemanfaatan || `Januari ${tahunAnggaran}`,
      '6': 'Staf unit kerja',
      '7': '12 Bulan',
      '8': paket.metodePemilihan === 'E-Purchasing' ? 'Ya' : 'Tidak',
      '9': rp,
      '10': '5 Pegawai',
      '11': 'Sedang',
      '12': paket.lokasiPekerjaan || 'Kabupaten Serang',
      '13': paket.sumberDana || 'APBD',
      '14': 'Tidak',
      '15': 'Tidak ada indikasi konsolidasi',
    };
  }
  return {
    '1': paket.namaBarangJasa,
    '2': 'Menunjang kelancaran operasional kerja sehari-hari',
    '3': `${paket.kuantitas} ${paket.satuan}`,
    '4': paket.spesifikasi || `Spesifikasi teknis standar untuk ${paket.namaBarangJasa} sesuai kebutuhan operasional.`,
    '5': `${paket.kuantitas} ${paket.satuan}`,
    '6': 'Staf dan Pegawai unit kerja',
    '7': '30 Hari',
    '8': paket.metodePemilihan === 'E-Purchasing' ? 'Ya' : 'Tidak',
    '9': 'Tinggi',
    '10': rp,
    '11': '10 orang',
    '12': 'Sedang',
    '13': 'Belum memenuhi',
    '14': '0 Unit',
    '15': 'Layak Pakai : 0 Unit\nRusak / Perbaikan : 0 Unit\nTidak Dapat Digunakan : 0 Unit',
    '16': 'Gedung Kantor',
    '17': 'APBN : 0 Unit\nAPBD : 0 Unit',
    '18': 'Mudah diperoleh',
    '19': 'Tersedia banyak pelaku usaha',
    '20': 'Produk Dalam Negeri\nPabrikan',
    '21': 'Ya\nNilai TKDN minimal : 40%',
    '22': 'Dikirim Lewat Darat',
    '23': 'Mobil Box',
    '24': 'Manual',
    '25': 'Gudang',
    '26': 'Manual',
    '27': 'Tidak diperlukan',
    '28': 'Aspek Ekonomi, Aspek Sosial & Aspek Ramah Lingkungan',
    '29': 'Tidak',
    '30': 'Tidak ada indikasi konsolidasi',
  };
}
