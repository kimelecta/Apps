export type JenisPengadaan =
  | 'Barang'
  | 'Jasa Lainnya'
  | 'Jasa Konsultansi'
  | 'Pekerjaan Konstruksi';

export type CaraPengadaan = 'Penyedia' | 'Swakelola' | 'Non Pengadaan';

export type MetodePemilihan =
  | 'E-Purchasing'
  | 'Pengadaan Langsung'
  | 'Penunjukan Langsung'
  | 'Tender Cepat'
  | 'Tender'
  | 'Seleksi'
  | '-';

export type KriteriaPelakuUsaha = 'Kecil' | 'Non Kecil';
export type TipeSwakelola = '1' | '2' | '3' | '4' | '-';
export type DocumentTab =
  | 'surat-penetapan'
  | 'identifikasi-kebutuhan'
  | 'formulir-perencanaan'
  | 'proyeksi-pengadaan';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  satker?: string;
  nip?: string;
  jabatan?: string;
  role: 'ppk' | 'operator' | 'admin';
}

export interface Workspace {
  id: string;
  ownerId: string;
  name: string;
  tahunAnggaran: number;
  namaPemda: string;
  namaSatker: string;
  unitOrganisasi: string;
  alamatSatker: string;
  telepon: string;
  fax: string;
  website: string;
  kota: string;
  tanggalSurat: string;
  noSuratPenetapan: string;
  logoDataUrl: string;
  namaPA: string;
  nipPA: string;
  namaPPK: string;
  nipPPK: string;
  programKode: string;
  programNama: string;
  kegiatanKode: string;
  kegiatanNama: string;
  keluaranKegiatan: string;
  sumberDana: string;
  status: 'draft' | 'final';
  memberUids: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubKegiatan {
  id: string;
  kode: string;
  nama: string;
  paguTotal: number;
  orderIndex: number;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaketPengadaan {
  id: string;
  subKegiatanId: string;
  kodeSubKegiatan: string;
  namaSubKegiatan: string;
  orderIndex: number;
  unitEselonIII: string;
  namaBarangJasa: string;
  kriteriaPelakuUsaha: KriteriaPelakuUsaha;
  uraianSingkat: string;
  lokasiPekerjaan: string;
  jenisPengadaan: JenisPengadaan;
  kodefikasiBarangJasa: string;
  caraPengadaan: CaraPengadaan;
  namaPaket: string;
  spesifikasi: string;
  kuantitas: number;
  satuan: string;
  tipeSwakelola: TipeSwakelola;
  penyelenggaraSwakelola: string;
  metodePemilihan: MetodePemilihan;
  jadwalPemilihan: string;
  jadwalPelaksanaan: string;
  jadwalPemanfaatan: string;
  jenisKontrak: string;
  nilaiAnggaran: number;
  sumberDana: string;
  kodeRekening: string;
  identifikasiJawaban: Record<string, string>;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceMember {
  uid: string;
  displayName: string;
  nip: string;
  jabatan: string;
  role: 'owner' | 'ppk' | 'operator' | 'viewer';
  addedAt?: unknown;
}

export interface ExtractedDpaJson {
  dokumen_info: {
    tahun_anggaran?: number;
    pemerintah_daerah?: string;
    opd?: string;
    unit_organisasi?: string;
    alamat_satker?: string;
    telepon?: string;
    fax?: string;
    website?: string;
    kota?: string;
    sumber_dana?: string;
    program_kode?: string;
    program_nama?: string;
    kegiatan_kode?: string;
    kegiatan_nama?: string;
    keluaran_kegiatan?: string;
    pengguna_anggaran?: {
      nama?: string;
      nip?: string;
    };
    ppk?: {
      nama?: string;
      nip?: string;
    };
  };
  sub_kegiatan_list: Array<{
    kode: string;
    nama: string;
    pagu_total?: number;
    rincian_belanja: Array<{
      kode_rekening: string;
      uraian: string;
      spesifikasi?: string;
      volume?: number;
      satuan?: string;
      nilai?: number;
      jenis_pengadaan?: JenisPengadaan;
      cara_pengadaan?: CaraPengadaan;
      metode_pemilihan?: MetodePemilihan;
    }>;
  }>;
}
