import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const DPA_EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    dokumen_info: {
      type: 'object',
      properties: {
        tahun_anggaran: { type: 'integer' },
        pemerintah_daerah: { type: 'string' },
        opd: { type: 'string' },
        unit_organisasi: { type: 'string' },
        alamat_satker: { type: 'string' },
        telepon: { type: 'string' },
        fax: { type: 'string' },
        website: { type: 'string' },
        kota: { type: 'string' },
        sumber_dana: { type: 'string' },
        program_kode: { type: 'string' },
        program_nama: { type: 'string' },
        kegiatan_kode: { type: 'string' },
        kegiatan_nama: { type: 'string' },
        keluaran_kegiatan: { type: 'string' },
        pengguna_anggaran: {
          type: 'object',
          properties: {
            nama: { type: 'string' },
            nip: { type: 'string' },
          },
          required: ['nama', 'nip'],
        },
        ppk: {
          type: 'object',
          properties: {
            nama: { type: 'string' },
            nip: { type: 'string' },
          },
          required: ['nama', 'nip'],
        },
      },
      required: [
        'tahun_anggaran',
        'pemerintah_daerah',
        'opd',
        'pengguna_anggaran',
      ],
    },
    sub_kegiatan_list: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kode: { type: 'string' },
          nama: { type: 'string' },
          pagu_total: { type: 'number' },
          rincian_belanja: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kode_rekening: { type: 'string' },
                uraian: { type: 'string' },
                spesifikasi: { type: 'string' },
                volume: { type: 'number' },
                satuan: { type: 'string' },
                nilai: { type: 'number' },
                jenis_pengadaan: {
                  type: 'string',
                  enum: ['Barang', 'Jasa Lainnya', 'Jasa Konsultansi', 'Pekerjaan Konstruksi'],
                },
                cara_pengadaan: {
                  type: 'string',
                  enum: ['Penyedia', 'Swakelola', 'Non Pengadaan'],
                },
                metode_pemilihan: {
                  type: 'string',
                  enum: [
                    'E-Purchasing',
                    'Pengadaan Langsung',
                    'Penunjukan Langsung',
                    'Tender Cepat',
                    'Tender',
                    'Seleksi',
                    '-',
                  ],
                },
              },
              required: [
                'kode_rekening',
                'uraian',
                'volume',
                'satuan',
                'nilai',
                'jenis_pengadaan',
                'cara_pengadaan',
                'metode_pemilihan',
              ],
            },
          },
        },
        required: ['kode', 'nama', 'pagu_total', 'rincian_belanja'],
      },
    },
  },
  required: ['dokumen_info', 'sub_kegiatan_list'],
};

const SYSTEM_INSTRUCTION = `Anda adalah asisten analis dokumen perencanaan Pengadaan Barang/Jasa (PBJ) dan SIPD Pemerintah Daerah di Indonesia.
Tugas Anda mengekstrak dokumen DPA-SKPD atau RKA-BELANJA SKPD menjadi struktur JSON yang akurat dan lengkap.

Aturan Ekstraksi Penting:
1. Prioritaskan kolom "Rincian Perhitungan Sesudah" (jika ada kolom Sebelum dan Sesudah). Abaikan item belanja yang nilainya 0 atau dikurangi habis menjadi 0 pada kolom Sesudah.
2. Ekstrak metadata instansi:
   - tahun_anggaran: angka tahun (misal 2026 atau 2027).
   - pemerintah_daerah: nama pemerintah daerah tanpa kata "Pemerintahan" jika memungkinkan (misal "Kabupaten Serang").
   - opd: nama OPD/Satker dan Sub Unit Organisasi jika ada (misal "Sekretariat Daerah - Bagian Pengadaan Barang dan Jasa").
   - unit_organisasi: nama bagian / sub unit organisasi eselon III (misal "Bagian Pengadaan Barang dan Jasa").
   - program_kode, program_nama, kegiatan_kode, kegiatan_nama, keluaran_kegiatan, sumber_dana (misal "APBD" atau "PENDAPATAN ASLI DAERAH (PAD)" -> normalisasi singkat "APBD" jika PAD daerah).
   - pengguna_anggaran: nama lengkap dengan gelar & NIP (jika tertera di blok tanda tangan).
   - ppk: nama & NIP PPK jika tertera, jika tidak kosongkan string "".
   - alamat_satker, telepon, fax, website, kota: isi jika ditemukan dalam dokumen, jika tidak kosongkan "".
3. Ekstrak seluruh Sub Kegiatan yang terdeteksi beserta kode (contoh "4.01.03.2.03.0001"), nama, dan pagu_total (angka murni dari kolom Sesudah).
4. Ekstrak rincian belanja per Sub Kegiatan (abaikan baris header kategori/group total seperti "BELANJA OPERASI", "BELANJA BARANG DAN JASA", "[ # ]", "[ - ]", ambil baris item belanja terkecil yang punya volume/koefisien, satuan, dan nilai > 0).
5. Klasifikasi otomatis PBJ:
   - jenis_pengadaan:
     * ATK, kertas, tinta, komputer/laptop, AC, kendaraan, peralatan kantor -> "Barang"
     * Fotocopy, perjalanan dinas, honorarium narasumber, kursus/pelatihan/workshop, sewa -> "Jasa Lainnya"
     * Jasa konsultan, kajian, survei, DED, pengawasan -> "Jasa Konsultansi"
     * Renovasi, pembangunan gedung/jalan -> "Pekerjaan Konstruksi"
   - cara_pengadaan:
     * Perjalanan dinas dalam/luar daerah, honorarium narasumber/pembahas, kursus/pelatihan/workshop -> "Swakelola"
     * Barang modal/habis pakai, fotocopy, jasa konsultansi -> "Penyedia"
   - metode_pemilihan:
     * Jika cara_pengadaan == "Swakelola" -> "-"
     * Kertas HVS, Tinta, Laptop, AC, PC -> "E-Purchasing"
     * ATK kecil (ballpoint, map folio), fotocopy, jasa konsultansi <= 100 juta, barang < 200 juta non e-katalog -> "Pengadaan Langsung"
     * Jasa konsultansi > 100 juta -> "Seleksi"
     * Barang / Jasa Lainnya > 200 juta non e-katalog -> "Tender"
6. Nilai anggaran (nilai) dan volume harus angka murni tanpa titik, koma, atau "Rp".`;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/extract-dpa', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di server.',
        });
      }

      const { fileBase64, mimeType, rawText, fileName } = req.body ?? {};
      if (!fileBase64 && !rawText) {
        return res.status(400).json({
          error: 'Mohon lampirkan file DPA/RKA (PDF/gambar) atau teks dokumen.',
        });
      }

      const allowedMimeTypes = new Set([
        'application/pdf',
        'image/png',
        'image/jpeg',
        'image/webp',
      ]);

      const inputBlocks: Array<Record<string, unknown>> = [];

      if (fileBase64 && typeof fileBase64 === 'string') {
        const cleanMime = typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
          ? mimeType
          : 'application/pdf';
        const cleanBase64 = fileBase64.includes(',')
          ? fileBase64.split(',')[1]
          : fileBase64;

        if (cleanMime === 'application/pdf') {
          inputBlocks.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: cleanBase64,
          });
        } else {
          inputBlocks.push({
            type: 'image',
            mime_type: cleanMime,
            data: cleanBase64,
          });
        }
      }

      const promptText = rawText
        ? `Ekstrak dokumen DPA/RKA berikut menjadi JSON terstruktur sesuai skema:\n\n${String(rawText).slice(0, 120000)}`
        : `Ekstrak seluruh informasi OPD, Program, Kegiatan, Sub Kegiatan, PA/KPA, PPK, NIP, dan rincian belanja (prioritaskan kolom Sesudah dengan nilai > 0) dari dokumen "${String(fileName || 'DPA-RKA')}" ini menjadi JSON terstruktur sesuai skema.`;

      inputBlocks.push({
        type: 'text',
        text: promptText,
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: inputBlocks as never,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DPA_EXTRACTION_SCHEMA,
        },
      });

      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        return res.status(502).json({
          error: 'Model AI tidak mengembalikan data JSON. Silakan coba ulangi atau unggah file yang lebih jelas.',
        });
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(outputText);
      } catch {
        return res.status(502).json({
          error: 'Format hasil ekstraksi AI tidak valid.',
        });
      }

      return res.json({ data: parsed });
    } catch (error: unknown) {
      const errObj = error as { message?: string; status?: number };
      const message = errObj?.message || 'Gagal memproses dokumen DPA/RKA dengan AI.';
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
        ? errObj.status
        : 500;
      console.error('[extract-dpa] Error:', message);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
