import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  LogOut,
  Menu,
  Save,
  Upload,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';
import type {
  DocumentTab,
  ExtractedDpaJson,
  PaketPengadaan,
  SubKegiatan,
  Workspace,
  WorkspaceMember,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { PemdaLogo } from './components/PemdaLogo';
import { DocSuratPenetapan } from './components/DocSuratPenetapan';
import { DocIdentifikasiKebutuhan } from './components/DocIdentifikasiKebutuhan';
import { DocFormulirPerencanaan } from './components/DocFormulirPerencanaan';
import { DocProyeksiPemaketan } from './components/DocProyeksiPemaketan';
import { UploadDpaModal } from './components/UploadDpaModal';
import { PaketModal } from './components/PaketModal';
import { TeamModal } from './components/TeamModal';
import { GuideModal } from './components/GuideModal';
import { buildDefaultIdentifikasiJawaban } from './data/identifikasiQuestions';
import { generateSafeId } from './data/serangTemplate';

function clampStr(v: unknown, max: number): string {
  return String(v ?? '').slice(0, max);
}

function buildEmptyWorkspacePayload(uid: string, name: string, tahun = 2027) {
  return {
    ownerId: uid,
    name: clampStr(name, 160),
    tahunAnggaran: tahun,
    namaPemda: 'Kabupaten Serang',
    namaSatker: '',
    unitOrganisasi: '',
    alamatSatker: '',
    telepon: '',
    fax: '',
    website: '',
    kota: 'Serang',
    tanggalSurat: '23 Juli 2026',
    noSuratPenetapan: `027/001/PA-PBJ/${tahun}`,
    logoDataUrl: '',
    namaPA: '',
    nipPA: '',
    namaPPK: '',
    nipPPK: '',
    programKode: '',
    programNama: '',
    kegiatanKode: '',
    kegiatanNama: '',
    keluaranKegiatan: '',
    sumberDana: 'APBD',
    status: 'draft' as const,
    memberUids: [uid],
  };
}

async function resizeImageToDataUrl(file: File, maxDim = 160): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca gambar logo.'));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(rawUrl.slice(0, 140000));
      ctx.drawImage(img, 0, 0, w, h);
      const out = canvas.toDataURL('image/png', 0.85);
      if (out.length > 145000) {
        return resolve(canvas.toDataURL('image/jpeg', 0.75));
      }
      resolve(out);
    };
    img.onerror = () => reject(new Error('Format gambar logo tidak didukung.'));
    img.src = rawUrl;
  });
}

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspacesLoaded, setWorkspacesLoaded] = useState(false);
  const [activeWsId, setActiveWsId] = useState<string>('');
  const [draftWs, setDraftWs] = useState<Workspace | null>(null);
  const [isDirtyWs, setIsDirtyWs] = useState(false);

  const [subKegiatanList, setSubKegiatanList] = useState<SubKegiatan[]>([]);
  const [paketList, setPaketList] = useState<PaketPengadaan[]>([]);
  const [dirtyPaketIds, setDirtyPaketIds] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<WorkspaceMember[]>([]);

  const [activeTab, setActiveTab] = useState<DocumentTab>('surat-penetapan');
  const [selectedSubId, setSelectedSubId] = useState<string>('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [infoExpanded, setInfoExpanded] = useState(true);
  const [rkaExpanded, setRkaExpanded] = useState(false);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [guideMode, setGuideMode] = useState<'panduan' | 'prompt' | null>(null);
  const [paketModalOpen, setPaketModalOpen] = useState(false);
  const [editingPaket, setEditingPaket] = useState<PaketPengadaan | null>(null);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bootstrappingRef = useRef(false);

  const showToast = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  // Test Firestore connectivity on mount
  useEffect(() => {
    void testConnection();
  }, []);

  // Subscribe to Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: clampStr(nextUser.displayName || 'Pengguna PPK', 120),
              email: clampStr(nextUser.email || '', 180),
              role: 'ppk',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('User profile init warning:', err);
        }
      } else {
        setWorkspaces([]);
        setWorkspacesLoaded(false);
        setActiveWsId('');
        setDraftWs(null);
        setSubKegiatanList([]);
        setPaketList([]);
        setMembers([]);
        setIsDirtyWs(false);
        setDirtyPaketIds(new Set());
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid;

  // Load Workspaces where user is member/owner
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'workspaces';
    const q = query(
      collection(db, path),
      where('memberUids', 'array-contains', uid),
      limit(30)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Workspace, 'id'>),
        }));
        setWorkspaces(list);
        setWorkspacesLoaded(true);
        setActiveWsId((prev) => {
          if (prev && list.some((w) => w.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );

    return unsub;
  }, [authReady, uid]);

  // Auto-create an initial workspace for first-time PPK user (once)
  useEffect(() => {
    if (!authReady || !uid || !workspacesLoaded) return;
    if (workspaces.length > 0 || bootstrappingRef.current) return;
    bootstrappingRef.current = true;

    const wsId = generateSafeId('ws');
    const wsName = `Ruang Kerja ${user?.displayName?.split(' ')[0] || 'PPK'}`;
    const wsRef = doc(db, 'workspaces', wsId);
    const memberRef = doc(db, 'workspaces', wsId, 'members', uid);

    (async () => {
      try {
        const batch = writeBatch(db);
        batch.set(wsRef, {
          ...buildEmptyWorkspacePayload(uid, wsName, 2027),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(memberRef, {
          uid,
          displayName: clampStr(user?.displayName || 'Pemilik Ruang Kerja', 120),
          nip: '',
          jabatan: 'PPK',
          role: 'owner',
          addedAt: serverTimestamp(),
        });
        await batch.commit();
        setActiveWsId(wsId);
      } catch (err) {
        bootstrappingRef.current = false;
        handleFirestoreError(err, OperationType.CREATE, `workspaces/${wsId}`);
      }
    })();
  }, [authReady, uid, workspacesLoaded, workspaces.length, user?.displayName]);

  // Sync draftWs when active workspace changes (if not dirty)
  useEffect(() => {
    const found = workspaces.find((w) => w.id === activeWsId) || null;
    if (!found) {
      setDraftWs(null);
      return;
    }
    setDraftWs((prev) => {
      if (prev && prev.id === found.id && isDirtyWs) return prev;
      return { ...found };
    });
  }, [workspaces, activeWsId, isDirtyWs]);

  // Load subKegiatan, paket, members for active workspace
  useEffect(() => {
    if (!authReady || !uid || !activeWsId) {
      setSubKegiatanList([]);
      setPaketList([]);
      setMembers([]);
      return;
    }

    const subPath = `workspaces/${activeWsId}/subKegiatan`;
    const unsubSub = onSnapshot(
      query(collection(db, subPath), limit(100)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SubKegiatan, 'id'>) }))
          .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        setSubKegiatanList(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, subPath)
    );

    const paketPath = `workspaces/${activeWsId}/paket`;
    const unsubPaket = onSnapshot(
      query(collection(db, paketPath), limit(250)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PaketPengadaan, 'id'>) }))
          .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        setPaketList((prev) => {
          if (dirtyPaketIds.size === 0) return list;
          const prevMap = new Map(prev.map((p) => [p.id, p]));
          return list.map((item) =>
            dirtyPaketIds.has(item.id) && prevMap.has(item.id)
              ? prevMap.get(item.id)!
              : item
          );
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, paketPath)
    );

    const memberPath = `workspaces/${activeWsId}/members`;
    const unsubMembers = onSnapshot(
      query(collection(db, memberPath), limit(30)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as WorkspaceMember);
        setMembers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, memberPath)
    );

    return () => {
      unsubSub();
      unsubPaket();
      unsubMembers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid, activeWsId]);

  const handleLogin = async () => {
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const updateDraftField = <K extends keyof Workspace>(field: K, value: Workspace[K]) => {
    setDraftWs((prev) => (prev ? { ...prev, [field]: value } : prev));
    setIsDirtyWs(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      updateDraftField('logoDataUrl', dataUrl);
      showToast('Logo berhasil dimuat. Klik Simpan Database untuk menyimpan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat logo.', 'err');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveDatabase = async () => {
    if (!uid || !draftWs) return;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      const wsRef = doc(db, 'workspaces', draftWs.id);

      batch.update(wsRef, {
        name: clampStr(draftWs.name || 'Ruang Kerja PBJ', 160),
        tahunAnggaran: Number(draftWs.tahunAnggaran) || 2027,
        namaPemda: clampStr(draftWs.namaPemda, 160),
        namaSatker: clampStr(draftWs.namaSatker, 200),
        unitOrganisasi: clampStr(draftWs.unitOrganisasi, 200),
        alamatSatker: clampStr(draftWs.alamatSatker, 300),
        telepon: clampStr(draftWs.telepon, 60),
        fax: clampStr(draftWs.fax, 60),
        website: clampStr(draftWs.website, 120),
        kota: clampStr(draftWs.kota, 80),
        tanggalSurat: clampStr(draftWs.tanggalSurat, 80),
        noSuratPenetapan: clampStr(draftWs.noSuratPenetapan, 120),
        logoDataUrl: clampStr(draftWs.logoDataUrl, 150000),
        namaPA: clampStr(draftWs.namaPA, 160),
        nipPA: clampStr(draftWs.nipPA, 50),
        namaPPK: clampStr(draftWs.namaPPK, 160),
        nipPPK: clampStr(draftWs.nipPPK, 50),
        programKode: clampStr(draftWs.programKode, 60),
        programNama: clampStr(draftWs.programNama, 250),
        kegiatanKode: clampStr(draftWs.kegiatanKode, 60),
        kegiatanNama: clampStr(draftWs.kegiatanNama, 250),
        keluaranKegiatan: clampStr(draftWs.keluaranKegiatan, 350),
        sumberDana: clampStr(draftWs.sumberDana, 80),
        updatedAt: serverTimestamp(),
      });

      if (dirtyPaketIds.size > 0) {
        for (const pId of dirtyPaketIds) {
          const item = paketList.find((p) => p.id === pId);
          if (!item) continue;
          const sanitizedMap: Record<string, string> = {};
          Object.entries(item.identifikasiJawaban || {})
            .slice(0, 40)
            .forEach(([k, v]) => {
              sanitizedMap[clampStr(k, 10)] = clampStr(v, 1000);
            });
          batch.update(doc(db, 'workspaces', draftWs.id, 'paket', pId), {
            identifikasiJawaban: sanitizedMap,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setIsDirtyWs(false);
      setDirtyPaketIds(new Set());
      showToast('Data berhasil disimpan ke database Firebase.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${draftWs.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleImportDpa = async (extracted: ExtractedDpaJson, mode: 'replace' | 'append') => {
    if (!uid || !draftWs) return;
    const wsId = draftWs.id;
    const info = extracted.dokumen_info || {};
    const tahun = Number(info.tahun_anggaran) || draftWs.tahunAnggaran || 2027;

    try {
      const batch = writeBatch(db);

      if (mode === 'replace') {
        for (const s of subKegiatanList) {
          batch.delete(doc(db, 'workspaces', wsId, 'subKegiatan', s.id));
        }
        for (const p of paketList) {
          batch.delete(doc(db, 'workspaces', wsId, 'paket', p.id));
        }
      }

      const nextMeta = {
        tahunAnggaran: tahun,
        namaPemda: clampStr(info.pemerintah_daerah || draftWs.namaPemda, 160),
        namaSatker: clampStr(info.opd || draftWs.namaSatker, 200),
        unitOrganisasi: clampStr(info.unit_organisasi || info.opd || draftWs.unitOrganisasi, 200),
        alamatSatker: clampStr(info.alamat_satker || draftWs.alamatSatker, 300),
        telepon: clampStr(info.telepon || draftWs.telepon, 60),
        fax: clampStr(info.fax || draftWs.fax, 60),
        website: clampStr(info.website || draftWs.website, 120),
        kota: clampStr(info.kota || draftWs.kota || 'Serang', 80),
        sumberDana: clampStr(info.sumber_dana || draftWs.sumberDana || 'APBD', 80),
        programKode: clampStr(info.program_kode || draftWs.programKode, 60),
        programNama: clampStr(info.program_nama || draftWs.programNama, 250),
        kegiatanKode: clampStr(info.kegiatan_kode || draftWs.kegiatanKode, 60),
        kegiatanNama: clampStr(info.kegiatan_nama || draftWs.kegiatanNama, 250),
        keluaranKegiatan: clampStr(info.keluaran_kegiatan || draftWs.keluaranKegiatan, 350),
        namaPA: clampStr(info.pengguna_anggaran?.nama || draftWs.namaPA, 160),
        nipPA: clampStr(info.pengguna_anggaran?.nip || draftWs.nipPA, 50),
        namaPPK: clampStr(info.ppk?.nama || draftWs.namaPPK, 160),
        nipPPK: clampStr(info.ppk?.nip || draftWs.nipPPK, 50),
        updatedAt: serverTimestamp(),
      };

      batch.update(doc(db, 'workspaces', wsId), nextMeta);

      let subIdxOffset = mode === 'append' ? subKegiatanList.length : 0;
      let paketIdxOffset = mode === 'append' ? paketList.length : 0;

      for (const sub of extracted.sub_kegiatan_list || []) {
        const subId = generateSafeId('sub');
        const items = sub.rincian_belanja || [];
        const calculatedPagu = items.reduce((sum, it) => sum + (Number(it.nilai) || 0), 0);
        const paguTotal = Math.max(0, Number(sub.pagu_total) || calculatedPagu);

        batch.set(doc(db, 'workspaces', wsId, 'subKegiatan', subId), {
          kode: clampStr(sub.kode || '-', 60),
          nama: clampStr(sub.nama || 'Sub Kegiatan', 300),
          paguTotal,
          orderIndex: subIdxOffset++,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        for (const item of items) {
          const paketId = generateSafeId('pkt');
          const uraian = clampStr(item.uraian || 'Paket Pengadaan', 300);
          const nilai = Math.max(0, Number(item.nilai) || 0);
          const qty = Math.max(0, Number(item.volume) || 1);
          const satuan = clampStr(item.satuan || 'Paket', 60);
          const lower = uraian.toLowerCase();

          const jenis =
            item.jenis_pengadaan ||
            (lower.includes('konsultan') || lower.includes('survei') || lower.includes('kajian')
              ? 'Jasa Konsultansi'
              : lower.includes('perjalanan') ||
                  lower.includes('fotocopy') ||
                  lower.includes('honorarium') ||
                  lower.includes('kursus') ||
                  lower.includes('pelatihan') ||
                  lower.includes('workshop')
                ? 'Jasa Lainnya'
                : 'Barang');

          const cara =
            item.cara_pengadaan ||
            (lower.includes('perjalanan dinas') ||
            lower.includes('honorarium') ||
            lower.includes('kursus') ||
            lower.includes('pelatihan') ||
            lower.includes('workshop')
              ? 'Swakelola'
              : 'Penyedia');

          const metode =
            cara === 'Swakelola'
              ? '-'
              : item.metode_pemilihan ||
                (lower.includes('hvs') ||
                lower.includes('tinta') ||
                lower.includes('laptop') ||
                lower.includes('ac split')
                  ? 'E-Purchasing'
                  : 'Pengadaan Langsung');

          const spek = clampStr(
            item.spesifikasi ||
              `Spesifikasi teknis standar untuk ${uraian} sesuai kebutuhan operasional.`,
            600
          );

          const defaultJawaban = buildDefaultIdentifikasiJawaban(
            {
              namaBarangJasa: uraian,
              spesifikasi: spek,
              kuantitas: qty,
              satuan,
              nilaiAnggaran: nilai,
              lokasiPekerjaan: nextMeta.namaPemda,
              sumberDana: nextMeta.sumberDana,
              jenisPengadaan: jenis,
              namaSubKegiatan: sub.nama || '',
              metodePemilihan: metode,
              jadwalPemanfaatan: `Mei ${tahun}`,
            },
            tahun
          );

          batch.set(doc(db, 'workspaces', wsId, 'paket', paketId), {
            subKegiatanId: subId,
            kodeSubKegiatan: clampStr(sub.kode || '-', 60),
            namaSubKegiatan: clampStr(sub.nama || '-', 300),
            orderIndex: paketIdxOffset++,
            unitEselonIII: clampStr(nextMeta.unitOrganisasi || nextMeta.namaSatker, 160),
            namaBarangJasa: uraian,
            kriteriaPelakuUsaha: 'Kecil',
            uraianSingkat: clampStr(
              `Pengadaan ${uraian} guna mendukung sub-kegiatan ${sub.nama || ''}.`,
              600
            ),
            lokasiPekerjaan: clampStr(nextMeta.namaPemda || 'Kabupaten Serang', 160),
            jenisPengadaan: jenis,
            kodefikasiBarangJasa: clampStr(item.kode_rekening || '', 80),
            caraPengadaan: cara,
            namaPaket: uraian,
            spesifikasi: spek,
            kuantitas: qty,
            satuan,
            tipeSwakelola: cara === 'Swakelola' ? '1' : '-',
            penyelenggaraSwakelola:
              cara === 'Swakelola'
                ? clampStr(nextMeta.unitOrganisasi || nextMeta.namaSatker, 200)
                : '-',
            metodePemilihan: metode,
            jadwalPemilihan: `Maret ${tahun}`,
            jadwalPelaksanaan: `April ${tahun}`,
            jadwalPemanfaatan: `Mei ${tahun}`,
            jenisKontrak: 'Lumsum',
            nilaiAnggaran: nilai,
            sumberDana: clampStr(nextMeta.sumberDana || 'APBD', 80),
            kodeRekening: clampStr(item.kode_rekening || '', 80),
            identifikasiJawaban: defaultJawaban,
            createdByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setIsDirtyWs(false);
      setDirtyPaketIds(new Set());
      setSelectedSubId('all');
      showToast('Data DPA/RKA berhasil diimpor ke seluruh dokumen output.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}`);
    }
  };

  const handleSavePaket = async (
    payload: Omit<PaketPengadaan, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    if (!uid || !draftWs) return;
    const wsId = draftWs.id;
    try {
      if (payload.id) {
        const ref = doc(db, 'workspaces', wsId, 'paket', payload.id);
        await updateDoc(ref, {
          subKegiatanId: clampStr(payload.subKegiatanId, 128),
          kodeSubKegiatan: clampStr(payload.kodeSubKegiatan, 60),
          namaSubKegiatan: clampStr(payload.namaSubKegiatan, 300),
          orderIndex: payload.orderIndex,
          unitEselonIII: clampStr(payload.unitEselonIII, 160),
          namaBarangJasa: clampStr(payload.namaBarangJasa, 300),
          kriteriaPelakuUsaha: payload.kriteriaPelakuUsaha,
          uraianSingkat: clampStr(payload.uraianSingkat, 600),
          lokasiPekerjaan: clampStr(payload.lokasiPekerjaan, 160),
          jenisPengadaan: payload.jenisPengadaan,
          kodefikasiBarangJasa: clampStr(payload.kodefikasiBarangJasa, 80),
          caraPengadaan: payload.caraPengadaan,
          namaPaket: clampStr(payload.namaPaket, 300),
          spesifikasi: clampStr(payload.spesifikasi, 600),
          kuantitas: Number(payload.kuantitas) || 0,
          satuan: clampStr(payload.satuan, 60),
          tipeSwakelola: payload.tipeSwakelola,
          penyelenggaraSwakelola: clampStr(payload.penyelenggaraSwakelola, 200),
          metodePemilihan: payload.metodePemilihan,
          jadwalPemilihan: clampStr(payload.jadwalPemilihan, 60),
          jadwalPelaksanaan: clampStr(payload.jadwalPelaksanaan, 60),
          jadwalPemanfaatan: clampStr(payload.jadwalPemanfaatan, 60),
          jenisKontrak: clampStr(payload.jenisKontrak, 60),
          nilaiAnggaran: Number(payload.nilaiAnggaran) || 0,
          sumberDana: clampStr(payload.sumberDana, 80),
          kodeRekening: clampStr(payload.kodeRekening, 80),
          identifikasiJawaban: payload.identifikasiJawaban || {},
          updatedAt: serverTimestamp(),
        });
        showToast('Paket pengadaan diperbarui.');
      } else {
        const paketId = generateSafeId('pkt');
        const defaultJawaban = buildDefaultIdentifikasiJawaban(
          payload,
          draftWs.tahunAnggaran
        );
        await setDoc(doc(db, 'workspaces', wsId, 'paket', paketId), {
          subKegiatanId: clampStr(payload.subKegiatanId, 128),
          kodeSubKegiatan: clampStr(payload.kodeSubKegiatan, 60),
          namaSubKegiatan: clampStr(payload.namaSubKegiatan, 300),
          orderIndex: paketList.length,
          unitEselonIII: clampStr(payload.unitEselonIII, 160),
          namaBarangJasa: clampStr(payload.namaBarangJasa, 300),
          kriteriaPelakuUsaha: payload.kriteriaPelakuUsaha,
          uraianSingkat: clampStr(payload.uraianSingkat, 600),
          lokasiPekerjaan: clampStr(payload.lokasiPekerjaan, 160),
          jenisPengadaan: payload.jenisPengadaan,
          kodefikasiBarangJasa: clampStr(payload.kodefikasiBarangJasa, 80),
          caraPengadaan: payload.caraPengadaan,
          namaPaket: clampStr(payload.namaPaket, 300),
          spesifikasi: clampStr(payload.spesifikasi, 600),
          kuantitas: Number(payload.kuantitas) || 0,
          satuan: clampStr(payload.satuan, 60),
          tipeSwakelola: payload.tipeSwakelola,
          penyelenggaraSwakelola: clampStr(payload.penyelenggaraSwakelola, 200),
          metodePemilihan: payload.metodePemilihan,
          jadwalPemilihan: clampStr(payload.jadwalPemilihan, 60),
          jadwalPelaksanaan: clampStr(payload.jadwalPelaksanaan, 60),
          jadwalPemanfaatan: clampStr(payload.jadwalPemanfaatan, 60),
          jenisKontrak: clampStr(payload.jenisKontrak, 60),
          nilaiAnggaran: Number(payload.nilaiAnggaran) || 0,
          sumberDana: clampStr(payload.sumberDana, 80),
          kodeRekening: clampStr(payload.kodeRekening, 80),
          identifikasiJawaban: defaultJawaban,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Paket pengadaan ditambahkan.');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}/paket`);
    }
  };

  const handleDeletePaket = async (paketId: string) => {
    if (!draftWs) return;
    try {
      await deleteDoc(doc(db, 'workspaces', draftWs.id, 'paket', paketId));
      showToast('Paket dihapus.');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `workspaces/${draftWs.id}/paket/${paketId}`
      );
    }
  };

  const handleUpdateJawaban = (paketId: string, questionNo: string, value: string) => {
    setPaketList((prev) =>
      prev.map((p) =>
        p.id === paketId
          ? {
              ...p,
              identifikasiJawaban: {
                ...(p.identifikasiJawaban || {}),
                [questionNo]: value,
              },
            }
          : p
      )
    );
    setDirtyPaketIds((prev) => {
      const next = new Set(prev);
      next.add(paketId);
      return next;
    });
  };

  const handleResetJawaban = (paketId: string, defaults: Record<string, string>) => {
    setPaketList((prev) =>
      prev.map((p) =>
        p.id === paketId ? { ...p, identifikasiJawaban: { ...defaults } } : p
      )
    );
    setDirtyPaketIds((prev) => {
      const next = new Set(prev);
      next.add(paketId);
      return next;
    });
    showToast('Jawaban standar diisi otomatis. Klik Simpan Database untuk menyimpan.');
  };

  const handleCreateWorkspace = async (name: string) => {
    if (!uid) return;
    const wsId = generateSafeId('ws');
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', wsId), {
      ...buildEmptyWorkspacePayload(uid, name, draftWs?.tahunAnggaran || 2027),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'workspaces', wsId, 'members', uid), {
      uid,
      displayName: clampStr(user?.displayName || 'Pemilik', 120),
      nip: '',
      jabatan: 'PPK',
      role: 'owner',
      addedAt: serverTimestamp(),
    });
    await batch.commit();
    setActiveWsId(wsId);
    setIsDirtyWs(false);
    setDirtyPaketIds(new Set());
    showToast(`Ruang kerja "${name}" dibuat.`);
  };

  const handleDeleteWorkspace = async (workspaceId: string) => {
    await deleteDoc(doc(db, 'workspaces', workspaceId));
    showToast('Ruang kerja dihapus.');
  };

  const handleAddMember = async (member: {
    uid: string;
    displayName: string;
    nip: string;
    jabatan: string;
    role: 'ppk' | 'operator' | 'viewer';
  }) => {
    if (!draftWs) return;
    const safeUid = member.uid.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeUid) throw new Error('UID anggota tidak valid.');
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', draftWs.id), {
      memberUids: arrayUnion(safeUid),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'workspaces', draftWs.id, 'members', safeUid), {
      uid: safeUid,
      displayName: clampStr(member.displayName, 120),
      nip: clampStr(member.nip, 50),
      jabatan: clampStr(member.jabatan, 120),
      role: member.role,
      addedAt: serverTimestamp(),
    });
    await batch.commit();
    showToast(`Anggota ${member.displayName} ditambahkan.`);
  };

  const handleRemoveMember = async (memberUid: string) => {
    if (!draftWs) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', draftWs.id), {
      memberUids: arrayRemove(memberUid),
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'workspaces', draftWs.id, 'members', memberUid));
    await batch.commit();
    showToast('Anggota dikeluarkan dari ruang kerja.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#EDF1F5] flex items-center justify-center text-sm text-[#163653]">
        Memuat Sistem Perencanaan PBJ...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} error={loginError} />;
  }

  const hasUnsaved = isDirtyWs || dirtyPaketIds.size > 0;
  const headerSubtitle = [draftWs?.namaPemda, draftWs?.unitOrganisasi || draftWs?.namaSatker]
    .filter(Boolean)
    .join(' - ');

  return (
    <div className="min-h-screen flex flex-col bg-[#EDF1F5] text-[#0F2942]">
      {/* Top Header Bar (matches Template_Aplikasi_32684601.png) */}
      <header className="no-print h-[68px] bg-white border-b border-slate-300 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-[#163653] hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <PemdaLogo src={draftWs?.logoDataUrl} className="w-10 h-10 sm:w-11 sm:h-11" />
          <div className="min-w-0 leading-tight">
            <div className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F2942] truncate">
              SISTEM PERENCANAAN PBJ
            </div>
            <div className="text-[11px] font-semibold text-slate-600 uppercase truncate">
              {headerSubtitle || 'NAMA KAB - OPD'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#CFDCE6] border border-[#B2C5D4] flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profil'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-[#163653]" />
              )}
            </div>
            <div className="leading-tight max-w-[160px]">
              <div className="text-xs font-bold text-[#0F2942] truncate">
                {user.displayName || 'Pengguna PPK'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {draftWs?.name || 'Ruang Kerja'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0F2942] rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            LOGOUT
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="no-print lg:hidden fixed inset-0 top-[68px] bg-slate-900/40 z-20"
          />
        )}

        {/* Left Steel-Blue Sidebar (matches mockup #CFDCE6) */}
        <aside
          className={`no-print w-[296px] shrink-0 bg-[#CFDCE6] border-r border-[#B2C5D4] flex flex-col fixed lg:sticky top-[68px] left-0 h-[calc(100vh-68px)] z-20 transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex-1 overflow-y-auto sidebar-scroll p-4 space-y-4">
            {/* TA Aktif Switch */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#B2C5D4]">
              <span className="text-xs font-bold text-[#0F2942]">TA Aktif</span>
              <div className="inline-flex bg-white/70 border border-[#B2C5D4] rounded-full p-0.5">
                {[2026, 2027].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => updateDraftField('tahunAnggaran', yr)}
                    className={`px-3.5 py-1 text-xs font-bold rounded-full transition-colors cursor-pointer tabular-nums ${
                      draftWs?.tahunAnggaran === yr
                        ? 'bg-[#163653] text-white'
                        : 'text-[#163653] hover:bg-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {/* PARAMETER INPUT INFORMASI UMUM */}
            {draftWs && (
              <div>
                <button
                  type="button"
                  onClick={() => setInfoExpanded((v) => !v)}
                  className="w-full flex items-center justify-between text-left text-[11px] font-extrabold tracking-wide text-[#0F2942] uppercase mb-2 cursor-pointer"
                >
                  <span>Parameter Input Informasi Umum</span>
                  {infoExpanded ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>

                {infoExpanded && (
                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      value={draftWs.namaPemda}
                      onChange={(e) => updateDraftField('namaPemda', e.target.value)}
                      placeholder="Nama Pemda"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <input
                      type="text"
                      value={draftWs.namaSatker}
                      onChange={(e) => updateDraftField('namaSatker', e.target.value)}
                      placeholder="Nama Satker / OPD"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <div className="flex items-center justify-between gap-2 py-0.5">
                      <span className="font-semibold text-[#0F2942]">Logo Pemda</span>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/80 hover:bg-white border border-[#B2C5D4] rounded-md text-[#163653] font-medium cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={draftWs.alamatSatker}
                      onChange={(e) => updateDraftField('alamatSatker', e.target.value)}
                      placeholder="Alamat Satker"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={draftWs.kota}
                        onChange={(e) => updateDraftField('kota', e.target.value)}
                        placeholder="Kota"
                        className="w-full px-2.5 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                      />
                      <input
                        type="text"
                        value={draftWs.tanggalSurat}
                        onChange={(e) => updateDraftField('tanggalSurat', e.target.value)}
                        placeholder="Tanggal Surat"
                        className="w-full px-2.5 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                      />
                    </div>
                    <input
                      type="text"
                      value={draftWs.noSuratPenetapan}
                      onChange={(e) => updateDraftField('noSuratPenetapan', e.target.value)}
                      placeholder="No. Surat Penetapan"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <input
                      type="text"
                      value={draftWs.namaPA}
                      onChange={(e) => updateDraftField('namaPA', e.target.value)}
                      placeholder="Nama PA/KPA"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <input
                      type="text"
                      value={draftWs.nipPA}
                      onChange={(e) => updateDraftField('nipPA', e.target.value)}
                      placeholder="NIP PA"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] font-mono placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <input
                      type="text"
                      value={draftWs.namaPPK}
                      onChange={(e) => updateDraftField('namaPPK', e.target.value)}
                      placeholder="Nama PPK"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#2B7AB8]"
                    />
                    <input
                      type="text"
                      value={draftWs.nipPPK}
                      onChange={(e) => updateDraftField('nipPPK', e.target.value)}
                      placeholder="NIP PPK"
                      className="w-full px-3 py-1.5 bg-white border border-[#B2C5D4] rounded-md text-[#0F2942] font-mono placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-[#2B7AB8]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Tombol Upload RKA / DPA */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1B3A57] hover:bg-[#142D44] text-white text-xs font-bold uppercase tracking-wide rounded-lg transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload RKA / DPA</span>
              </button>
              <div className="flex flex-col gap-0.5 mt-1.5 pl-2 text-xs text-[#163653]">
                <button
                  type="button"
                  onClick={() => setGuideMode('panduan')}
                  className="text-left hover:underline cursor-pointer w-fit"
                >
                  - Panduan
                </button>
                <button
                  type="button"
                  onClick={() => setGuideMode('prompt')}
                  className="text-left hover:underline cursor-pointer w-fit"
                >
                  - Prompt
                </button>
              </div>
            </div>

            {/* Struktur RKA */}
            <div className="pt-2 border-t border-[#B2C5D4]">
              <button
                type="button"
                onClick={() => setRkaExpanded((v) => !v)}
                className="w-full flex items-center justify-between text-left text-xs font-bold text-[#0F2942] mb-1.5 cursor-pointer"
              >
                <span>Struktur RKA</span>
                {rkaExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {rkaExpanded && (
                <div className="bg-white/80 border border-[#B2C5D4] rounded-md p-2 text-[11px] space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSubId('all')}
                    className={`w-full text-left px-2 py-1 rounded cursor-pointer font-semibold ${
                      selectedSubId === 'all'
                        ? 'bg-[#E6F2FA] text-[#163653]'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Semua Sub Kegiatan ({paketList.length} paket)
                  </button>
                  {subKegiatanList.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSubId(s.id)}
                      className={`w-full text-left px-2 py-1 rounded cursor-pointer leading-snug ${
                        selectedSubId === s.id
                          ? 'bg-[#E6F2FA] text-[#163653] font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-mono text-[10px]">{s.kode}</div>
                      <div>{s.nama}</div>
                    </button>
                  ))}
                  {subKegiatanList.length === 0 && (
                    <div className="px-2 py-1 text-slate-500 italic">
                      Belum ada Sub Kegiatan. Unggah DPA/RKA untuk mendeteksi otomatis.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Output Dokumen */}
            <div className="pt-2 border-t border-[#B2C5D4]">
              <div className="text-xs font-bold text-[#0F2942] mb-2">
                Output Dokumen
              </div>
              <nav className="space-y-1 text-xs">
                {[
                  { id: 'surat-penetapan' as DocumentTab, label: '1. Surat Penetapan Perencanaan PBJ' },
                  { id: 'identifikasi-kebutuhan' as DocumentTab, label: '2. Identifikasi Kebutuhan' },
                  { id: 'formulir-perencanaan' as DocumentTab, label: '3. Formulir Perencanaan' },
                  { id: 'proyeksi-pengadaan' as DocumentTab, label: '4. Proyeksi Pengadaan' },
                ].map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 text-left px-3 py-2 rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6F2FA] text-[#0F2942] font-bold shadow-2xs'
                          : 'text-[#1E3B55] hover:bg-white/50 font-medium'
                      }`}
                    >
                      {active && <FileText className="w-3.5 h-3.5 text-[#163653] shrink-0" />}
                      <span className="leading-snug">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Kelola Tim */}
            <div className="pt-2 border-t border-[#B2C5D4] text-xs space-y-1.5">
              <div className="font-bold text-[#0F2942]">Kelola Tim</div>
              <button
                type="button"
                onClick={() => setTeamOpen(true)}
                className="w-full flex items-center gap-2 text-left pl-1 py-1 text-[#163653] hover:underline cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah Admin / Ruang Kerja PPK</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left pl-1 py-1 text-[#163653] hover:underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* Sticky Bottom Button: SIMPAN DATABASE */}
          <div className="p-3.5 border-t border-[#B2C5D4] bg-[#C4D4E0]">
            <button
              type="button"
              disabled={saving || !draftWs}
              onClick={handleSaveDatabase}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold uppercase tracking-wider text-white transition-colors cursor-pointer disabled:opacity-60 ${
                hasUnsaved
                  ? 'bg-[#2B7AB8] hover:bg-[#216396]'
                  : 'bg-[#163653] hover:bg-[#0F263B]'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? 'Menyimpan...'
                  : hasUnsaved
                    ? 'Simpan Database *'
                    : 'Simpan Database'}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Document Canvas */}
        <main className="print-area-wrapper flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
          {!draftWs ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
              Menyiapkan ruang kerja PPK Anda...
            </div>
          ) : (
            <div className="flex-1">
              {activeTab === 'surat-penetapan' && (
                <DocSuratPenetapan workspace={draftWs} onNotify={showToast} />
              )}
              {activeTab === 'identifikasi-kebutuhan' && (
                <DocIdentifikasiKebutuhan
                  workspace={draftWs}
                  subKegiatanList={subKegiatanList}
                  paketList={paketList}
                  selectedSubId={selectedSubId}
                  onUpdateJawaban={handleUpdateJawaban}
                  onResetJawaban={handleResetJawaban}
                  onNotify={showToast}
                />
              )}
              {activeTab === 'formulir-perencanaan' && (
                <DocFormulirPerencanaan
                  workspace={draftWs}
                  subKegiatanList={subKegiatanList}
                  paketList={paketList}
                  selectedSubId={selectedSubId}
                  onAddPaket={() => {
                    setEditingPaket(null);
                    setPaketModalOpen(true);
                  }}
                  onEditPaket={(paket) => {
                    setEditingPaket(paket);
                    setPaketModalOpen(true);
                  }}
                  onDeletePaket={handleDeletePaket}
                  onNotify={showToast}
                />
              )}
              {activeTab === 'proyeksi-pengadaan' && (
                <DocProyeksiPemaketan
                  workspace={draftWs}
                  paketList={paketList}
                  selectedSubId={selectedSubId}
                  onNotify={showToast}
                />
              )}
            </div>
          )}

          <footer className="no-print mt-8 text-right text-xs text-slate-500">
            © Sistem Perencanaan PBJ 2026
          </footer>
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md shadow-lg text-xs font-semibold text-white ${
            toast.type === 'err' ? 'bg-red-700' : 'bg-[#163653]'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modals */}
      <UploadDpaModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onImport={handleImportDpa}
      />

      {draftWs && (
        <PaketModal
          open={paketModalOpen}
          workspace={draftWs}
          subKegiatanList={subKegiatanList}
          initial={editingPaket}
          defaultSubId={selectedSubId}
          onClose={() => {
            setPaketModalOpen(false);
            setEditingPaket(null);
          }}
          onSave={handleSavePaket}
        />
      )}

      <TeamModal
        open={teamOpen}
        currentUid={user.uid}
        workspaces={workspaces}
        activeWorkspace={draftWs}
        members={members}
        onClose={() => setTeamOpen(false)}
        onSelectWorkspace={(id) => {
          setActiveWsId(id);
          setIsDirtyWs(false);
          setDirtyPaketIds(new Set());
          setSelectedSubId('all');
        }}
        onCreateWorkspace={handleCreateWorkspace}
        onDeleteWorkspace={handleDeleteWorkspace}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
      />

      <GuideModal mode={guideMode} onClose={() => setGuideMode(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
