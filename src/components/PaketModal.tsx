import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  CaraPengadaan,
  JenisPengadaan,
  KriteriaPelakuUsaha,
  MetodePemilihan,
  PaketPengadaan,
  SubKegiatan,
  TipeSwakelola,
  Workspace,
} from '../types';

interface PaketModalProps {
  open: boolean;
  workspace: Workspace;
  subKegiatanList: SubKegiatan[];
  initial?: PaketPengadaan | null;
  defaultSubId?: string;
  onClose: () => void;
  onSave: (data: Omit<PaketPengadaan, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
}

export const PaketModal: React.FC<PaketModalProps> = ({
  open,
  workspace,
  subKegiatanList,
  initial,
  defaultSubId,
  onClose,
  onSave,
}) => {
  const [subKegiatanId, setSubKegiatanId] = useState('');
  const [unitEselonIII, setUnitEselonIII] = useState('');
  const [namaBarangJasa, setNamaBarangJasa] = useState('');
  const [namaPaket, setNamaPaket] = useState('');
  const [kriteriaPelakuUsaha, setKriteriaPelakuUsaha] = useState<KriteriaPelakuUsaha>('Kecil');
  const [uraianSingkat, setUraianSingkat] = useState('');
  const [lokasiPekerjaan, setLokasiPekerjaan] = useState('');
  const [jenisPengadaan, setJenisPengadaan] = useState<JenisPengadaan>('Barang');
  const [caraPengadaan, setCaraPengadaan] = useState<CaraPengadaan>('Penyedia');
  const [metodePemilihan, setMetodePemilihan] = useState<MetodePemilihan>('E-Purchasing');
  const [tipeSwakelola, setTipeSwakelola] = useState<TipeSwakelola>('-');
  const [penyelenggaraSwakelola, setPenyelenggaraSwakelola] = useState('');
  const [spesifikasi, setSpesifikasi] = useState('');
  const [kuantitas, setKuantitas] = useState('1');
  const [satuan, setSatuan] = useState('Paket');
  const [nilaiAnggaran, setNilaiAnggaran] = useState('0');
  const [kodeRekening, setKodeRekening] = useState('');
  const [sumberDana, setSumberDana] = useState('APBD');
  const [jenisKontrak, setJenisKontrak] = useState('Lumsum');
  const [jadwalPemilihan, setJadwalPemilihan] = useState('');
  const [jadwalPelaksanaan, setJadwalPelaksanaan] = useState('');
  const [jadwalPemanfaatan, setJadwalPemanfaatan] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setSubKegiatanId(initial.subKegiatanId);
      setUnitEselonIII(initial.unitEselonIII);
      setNamaBarangJasa(initial.namaBarangJasa);
      setNamaPaket(initial.namaPaket);
      setKriteriaPelakuUsaha(initial.kriteriaPelakuUsaha);
      setUraianSingkat(initial.uraianSingkat);
      setLokasiPekerjaan(initial.lokasiPekerjaan);
      setJenisPengadaan(initial.jenisPengadaan);
      setCaraPengadaan(initial.caraPengadaan);
      setMetodePemilihan(initial.metodePemilihan);
      setTipeSwakelola(initial.tipeSwakelola);
      setPenyelenggaraSwakelola(initial.penyelenggaraSwakelola);
      setSpesifikasi(initial.spesifikasi);
      setKuantitas(String(initial.kuantitas));
      setSatuan(initial.satuan);
      setNilaiAnggaran(String(initial.nilaiAnggaran));
      setKodeRekening(initial.kodeRekening);
      setSumberDana(initial.sumberDana);
      setJenisKontrak(initial.jenisKontrak);
      setJadwalPemilihan(initial.jadwalPemilihan);
      setJadwalPelaksanaan(initial.jadwalPelaksanaan);
      setJadwalPemanfaatan(initial.jadwalPemanfaatan);
    } else {
      const subId = (defaultSubId && defaultSubId !== 'all' ? defaultSubId : subKegiatanList[0]?.id) || 'manual_sub';
      setSubKegiatanId(subId);
      setUnitEselonIII(workspace.unitOrganisasi || workspace.namaSatker || '');
      setNamaBarangJasa('');
      setNamaPaket('');
      setKriteriaPelakuUsaha('Kecil');
      setUraianSingkat('');
      setLokasiPekerjaan(workspace.namaPemda || '');
      setJenisPengadaan('Barang');
      setCaraPengadaan('Penyedia');
      setMetodePemilihan('E-Purchasing');
      setTipeSwakelola('-');
      setPenyelenggaraSwakelola(workspace.unitOrganisasi || '');
      setSpesifikasi('');
      setKuantitas('1');
      setSatuan('Paket');
      setNilaiAnggaran('0');
      setKodeRekening('');
      setSumberDana(workspace.sumberDana || 'APBD');
      setJenisKontrak('Lumsum');
      setJadwalPemilihan(`Maret ${workspace.tahunAnggaran}`);
      setJadwalPelaksanaan(`April ${workspace.tahunAnggaran}`);
      setJadwalPemanfaatan(`Mei ${workspace.tahunAnggaran}`);
    }
  }, [open, initial, defaultSubId, subKegiatanList, workspace]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarangJasa.trim()) return;
    setSaving(true);
    try {
      const sub = subKegiatanList.find((s) => s.id === subKegiatanId);
      const finalName = namaBarangJasa.trim();
      const finalPaket = namaPaket.trim() || finalName;
      await onSave({
        id: initial?.id,
        subKegiatanId: sub?.id || subKegiatanId || 'manual_sub',
        kodeSubKegiatan: sub?.kode || initial?.kodeSubKegiatan || '-',
        namaSubKegiatan: sub?.nama || initial?.namaSubKegiatan || 'Kegiatan Manual',
        orderIndex: initial?.orderIndex ?? 0,
        unitEselonIII: unitEselonIII.trim() || workspace.unitOrganisasi,
        namaBarangJasa: finalName,
        kriteriaPelakuUsaha,
        uraianSingkat:
          uraianSingkat.trim() ||
          `Pengadaan ${finalName} guna mendukung sub-kegiatan ${sub?.nama || 'operasional'}.`,
        lokasiPekerjaan: lokasiPekerjaan.trim() || workspace.namaPemda,
        jenisPengadaan,
        kodefikasiBarangJasa: kodeRekening.trim(),
        caraPengadaan,
        namaPaket: finalPaket,
        spesifikasi:
          spesifikasi.trim() ||
          `Spesifikasi teknis standar untuk ${finalName} sesuai kebutuhan operasional.`,
        kuantitas: Math.max(0, Number(kuantitas) || 0),
        satuan: satuan.trim() || 'Paket',
        tipeSwakelola: caraPengadaan === 'Swakelola' ? (tipeSwakelola === '-' ? '1' : tipeSwakelola) : '-',
        penyelenggaraSwakelola:
          caraPengadaan === 'Swakelola'
            ? penyelenggaraSwakelola.trim() || workspace.unitOrganisasi
            : '-',
        metodePemilihan: caraPengadaan === 'Penyedia' ? (metodePemilihan === '-' ? 'Pengadaan Langsung' : metodePemilihan) : '-',
        jadwalPemilihan: jadwalPemilihan.trim(),
        jadwalPelaksanaan: jadwalPelaksanaan.trim(),
        jadwalPemanfaatan: jadwalPemanfaatan.trim(),
        jenisKontrak: jenisKontrak.trim() || 'Lumsum',
        nilaiAnggaran: Math.max(0, Number(nilaiAnggaran) || 0),
        sumberDana: sumberDana.trim() || 'APBD',
        kodeRekening: kodeRekening.trim(),
        identifikasiJawaban: initial?.identifikasiJawaban || {},
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F2942]">
            {initial ? 'Edit Paket Pengadaan' : 'Tambah Paket Pengadaan'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#163653] mb-1">Sub Kegiatan</label>
              <select
                value={subKegiatanId}
                onChange={(e) => setSubKegiatanId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
              >
                {subKegiatanList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.kode} — {s.nama}
                  </option>
                ))}
                {subKegiatanList.length === 0 && (
                  <option value="manual_sub">Sub Kegiatan Umum (Manual)</option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Nama Barang/Jasa *</label>
              <input
                type="text"
                required
                value={namaBarangJasa}
                onChange={(e) => {
                  setNamaBarangJasa(e.target.value);
                  if (!initial) setNamaPaket(e.target.value);
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Nama Paket</label>
              <input
                type="text"
                value={namaPaket}
                onChange={(e) => setNamaPaket(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Cara Pengadaan</label>
              <select
                value={caraPengadaan}
                onChange={(e) => setCaraPengadaan(e.target.value as CaraPengadaan)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
              >
                <option value="Penyedia">Penyedia</option>
                <option value="Swakelola">Swakelola</option>
                <option value="Non Pengadaan">Non Pengadaan</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Jenis Pengadaan</label>
              <select
                value={jenisPengadaan}
                onChange={(e) => setJenisPengadaan(e.target.value as JenisPengadaan)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
              >
                <option value="Barang">Barang</option>
                <option value="Jasa Lainnya">Jasa Lainnya</option>
                <option value="Jasa Konsultansi">Jasa Konsultansi</option>
                <option value="Pekerjaan Konstruksi">Pekerjaan Konstruksi</option>
              </select>
            </div>

            {caraPengadaan === 'Penyedia' ? (
              <div>
                <label className="block font-semibold text-[#163653] mb-1">Metode Pemilihan</label>
                <select
                  value={metodePemilihan}
                  onChange={(e) => setMetodePemilihan(e.target.value as MetodePemilihan)}
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
                >
                  <option value="E-Purchasing">E-Purchasing</option>
                  <option value="Pengadaan Langsung">Pengadaan Langsung</option>
                  <option value="Penunjukan Langsung">Penunjukan Langsung</option>
                  <option value="Tender Cepat">Tender Cepat</option>
                  <option value="Tender">Tender</option>
                  <option value="Seleksi">Seleksi</option>
                </select>
              </div>
            ) : caraPengadaan === 'Swakelola' ? (
              <div>
                <label className="block font-semibold text-[#163653] mb-1">Tipe Swakelola</label>
                <select
                  value={tipeSwakelola}
                  onChange={(e) => setTipeSwakelola(e.target.value as TipeSwakelola)}
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
                >
                  <option value="1">Tipe 1 (Sendiri)</option>
                  <option value="2">Tipe 2 (K/L/PD Lain)</option>
                  <option value="3">Tipe 3 (Ormas)</option>
                  <option value="4">Tipe 4 (Pokmas)</option>
                </select>
              </div>
            ) : (
              <div />
            )}

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Nilai Anggaran (Rp)</label>
              <input
                type="number"
                min="0"
                value={nilaiAnggaran}
                onChange={(e) => setNilaiAnggaran(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Kuantitas &amp; Satuan</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={kuantitas}
                  onChange={(e) => setKuantitas(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded tabular-nums"
                />
                <input
                  type="text"
                  value={satuan}
                  onChange={(e) => setSatuan(e.target.value)}
                  placeholder="Rim / Unit / Paket"
                  className="px-3 py-2 border border-slate-300 rounded"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Kode Rekening</label>
              <input
                type="text"
                value={kodeRekening}
                onChange={(e) => setKodeRekening(e.target.value)}
                placeholder="5.1.02.01.001.00025"
                className="w-full px-3 py-2 border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Kriteria Pelaku Usaha</label>
              <select
                value={kriteriaPelakuUsaha}
                onChange={(e) => setKriteriaPelakuUsaha(e.target.value as KriteriaPelakuUsaha)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
              >
                <option value="Kecil">Kecil</option>
                <option value="Non Kecil">Non Kecil</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Unit Eselon III / Bagian</label>
              <input
                type="text"
                value={unitEselonIII}
                onChange={(e) => setUnitEselonIII(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Lokasi Pekerjaan</label>
              <input
                type="text"
                value={lokasiPekerjaan}
                onChange={(e) => setLokasiPekerjaan(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#163653] mb-1">Sumber Dana &amp; Jenis Kontrak</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={sumberDana}
                  onChange={(e) => setSumberDana(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={jenisKontrak}
                  onChange={(e) => setJenisKontrak(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded"
                />
              </div>
            </div>

            {caraPengadaan === 'Swakelola' && (
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#163653] mb-1">Penyelenggara Swakelola</label>
                <input
                  type="text"
                  value={penyelenggaraSwakelola}
                  onChange={(e) => setPenyelenggaraSwakelola(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded"
                />
              </div>
            )}

            <div className="sm:col-span-2 grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-[#163653] mb-1">Jadwal Pemilihan</label>
                <input
                  type="text"
                  value={jadwalPemilihan}
                  onChange={(e) => setJadwalPemilihan(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#163653] mb-1">Jadwal Pelaksanaan</label>
                <input
                  type="text"
                  value={jadwalPelaksanaan}
                  onChange={(e) => setJadwalPelaksanaan(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#163653] mb-1">Jadwal Pemanfaatan</label>
                <input
                  type="text"
                  value={jadwalPemanfaatan}
                  onChange={(e) => setJadwalPemanfaatan(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#163653] mb-1">Uraian Singkat Pekerjaan</label>
              <textarea
                rows={2}
                value={uraianSingkat}
                onChange={(e) => setUraianSingkat(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#163653] mb-1">Spesifikasi Teknis</label>
              <textarea
                rows={2}
                value={spesifikasi}
                onChange={(e) => setSpesifikasi(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#163653] hover:bg-[#0F263B] disabled:opacity-60 rounded cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Paket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
