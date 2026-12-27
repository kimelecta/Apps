import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2, Users, X } from 'lucide-react';
import type { Workspace, WorkspaceMember } from '../types';

interface TeamModalProps {
  open: boolean;
  currentUid: string;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  members: WorkspaceMember[];
  onClose: () => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: (name: string) => Promise<void>;
  onDeleteWorkspace: (workspaceId: string) => Promise<void>;
  onAddMember: (member: { uid: string; displayName: string; nip: string; jabatan: string; role: 'ppk' | 'operator' | 'viewer' }) => Promise<void>;
  onRemoveMember: (memberUid: string) => Promise<void>;
}

export const TeamModal: React.FC<TeamModalProps> = ({
  open,
  currentUid,
  workspaces,
  activeWorkspace,
  members,
  onClose,
  onSelectWorkspace,
  onCreateWorkspace,
  onDeleteWorkspace,
  onAddMember,
  onRemoveMember,
}) => {
  const [newWsName, setNewWsName] = useState('');
  const [memberUid, setMemberUid] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [nip, setNip] = useState('');
  const [jabatan, setJabatan] = useState('PPK');
  const [role, setRole] = useState<'ppk' | 'operator' | 'viewer'>('ppk');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isOwner = activeWorkspace?.ownerId === currentUid;

  const copyUid = async () => {
    try {
      await navigator.clipboard.writeText(currentUid);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleCreateWs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onCreateWorkspace(newWsName.trim());
      setNewWsName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat ruang kerja baru.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberUid.trim() || !displayName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onAddMember({
        uid: memberUid.trim(),
        displayName: displayName.trim(),
        nip: nip.trim(),
        jabatan: jabatan.trim(),
        role,
      });
      setMemberUid('');
      setDisplayName('');
      setNip('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan anggota tim.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#163653]" />
            <h3 className="text-base font-bold text-[#0F2942]">
              Kelola Tim &amp; Ruang Kerja Multi-PPK
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6 text-xs">
          {/* ID Pengguna Sendiri */}
          <div className="bg-[#F4F8FB] border border-[#CFDCE6] rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-[#163653]">ID Pengguna Anda (untuk undangan tim)</div>
              <div className="font-mono text-[11px] text-slate-700 break-all mt-0.5">{currentUid}</div>
            </div>
            <button
              type="button"
              onClick={copyUid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded font-medium text-[#163653] hover:bg-slate-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Disalin' : 'Salin ID'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700">
              {error}
            </div>
          )}

          {/* Daftar Ruang Kerja PPK */}
          <div>
            <h4 className="font-bold text-[#0F2942] text-sm mb-2">
              Ruang Kerja PPK Anda ({workspaces.length})
            </h4>
            <p className="text-slate-600 mb-2">
              Buat ruang kerja terpisah untuk setiap PPK atau bidang agar banyak PPK bisa bekerja bersamaan tanpa saling menimpa dokumen.
            </p>
            <div className="space-y-1.5 mb-3">
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded border ${
                    activeWorkspace?.id === ws.id
                      ? 'bg-[#E6F2FA] border-[#2B7AB8]'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      onClose();
                    }}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="font-semibold text-[#0F2942]">{ws.name}</div>
                    <div className="text-[11px] text-slate-600">
                      {ws.namaSatker || 'Belum diisi'} · TA {ws.tahunAnggaran} · PPK: {ws.namaPPK || '-'}
                    </div>
                  </button>
                  {ws.ownerId === currentUid && workspaces.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteWorkspace(ws.id)}
                      title="Hapus Ruang Kerja"
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateWs} className="flex gap-2">
              <input
                type="text"
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder="Nama ruang kerja PPK baru (mis. PPK Bidang Bina Marga)"
                className="flex-1 px-3 py-2 border border-slate-300 rounded"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#163653] hover:bg-[#0F263B] disabled:opacity-60 text-white font-semibold rounded cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Baru</span>
              </button>
            </form>
          </div>

          {/* Anggota Kolaborasi pada Ruang Kerja Aktif */}
          {activeWorkspace && (
            <div className="pt-4 border-t border-slate-200">
              <h4 className="font-bold text-[#0F2942] text-sm mb-2">
                Anggota Ruang Kerja: {activeWorkspace.name}
              </h4>
              <div className="space-y-1.5 mb-3">
                {members.length === 0 ? (
                  <div className="text-slate-500 italic">Hanya pemilik ruang kerja yang memiliki akses saat ini.</div>
                ) : (
                  members.map((m) => (
                    <div
                      key={m.uid}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-slate-200 bg-slate-50/50"
                    >
                      <div>
                        <div className="font-semibold text-[#0F2942]">
                          {m.displayName} <span className="font-normal text-slate-500">· {m.jabatan} ({m.role.toUpperCase()})</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">{m.nip || m.uid}</div>
                      </div>
                      {isOwner && m.uid !== activeWorkspace.ownerId && (
                        <button
                          type="button"
                          onClick={() => onRemoveMember(m.uid)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          title="Keluarkan Anggota"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {isOwner && (
                <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  <input
                    type="text"
                    required
                    value={memberUid}
                    onChange={(e) => setMemberUid(e.target.value)}
                    placeholder="ID Pengguna Anggota (Firebase UID)"
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded font-mono"
                  />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Nama Lengkap Anggota"
                    className="px-3 py-2 border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="NIP (opsional)"
                    className="px-3 py-2 border border-slate-300 rounded font-mono"
                  />
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Jabatan (mis. PPK / Admin OPD)"
                    className="px-3 py-2 border border-slate-300 rounded"
                  />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'ppk' | 'operator' | 'viewer')}
                    className="px-3 py-2 border border-slate-300 rounded bg-white"
                  >
                    <option value="ppk">PPK (Editor)</option>
                    <option value="operator">Operator (Editor)</option>
                    <option value="viewer">Viewer (Baca Saja)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="sm:col-span-2 px-4 py-2 bg-[#2B7AB8] hover:bg-[#216396] disabled:opacity-60 text-white font-semibold rounded cursor-pointer"
                  >
                    Tambah Anggota ke Ruang Kerja Ini
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
