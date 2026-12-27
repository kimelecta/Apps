# Security Specification — Sistem Perencanaan PBJ

## 1. Data Invariants
1. **Isolasi PII (`users/{userId}`)**: Email, NIP, dan profil pengguna hanya dapat dibaca/ditulis oleh pemilik akun (`request.auth.uid == userId`) atau Admin terverifikasi.
2. **Anti-Privilege Escalation**: Pengguna tidak boleh menetapkan `role: "admin"` saat membuat atau mengubah profilnya sendiri. Hak admin hanya diperiksa melalui dokumen `/admins/{uid}` atau email admin terverifikasi (`email_verified == true`).
3. **Multi-User Tanpa Saling Menimpa (`workspaces/{workspaceId}`)**: Setiap ruang kerja memiliki `ownerId` tetap dan `memberUids` terbatas (maksimal 20 anggota). Query `list` dibatasi aturan Firestore secara langsung terhadap `resource.data.ownerId` dan `resource.data.memberUids`.
4. **Master Gate pada Sub-koleksi**: Akses baca/tulis pada `subKegiatan`, `paket`, dan `members` selalu memverifikasi keanggotaan pada dokumen induk `workspaces/{workspaceId}`.
5. **Integritas Paket & Timestamp**: Setiap `create` wajib menggunakan `request.time` untuk `createdAt` dan `updatedAt`. Field `ownerId`, `createdByUid`, dan `createdAt` bersifat immutable.
6. **Batas Ukuran & Anti-Shadow Fields**: Semua string dibatasi panjang maksimalnya, ID wajib cocok `^[a-zA-Z0-9_\-]+$`, dan `hasAll` + `hasOnly` / `affectedKeys().hasOnly` mencegah field bayangan.

## 2. "Dirty Dozen" Adversarial Payloads (Harus PERMISSION_DENIED)
1. **Self-Admin Profile Escalation**: `CREATE /users/u1` dengan `{ uid: "u1", displayName: "A", email: "a@x.id", role: "admin", createdAt: serverTime, updatedAt: serverTime }`.
2. **PII Read by Other User**: `GET /users/u2` dilakukan oleh `u1`.
3. **Shadow Field Injection on Workspace**: `CREATE /workspaces/w1` menyisipkan `{ ..., isVerified: true }`.
4. **Spoofed OwnerId on Workspace**: `CREATE /workspaces/w1` oleh `u1` dengan `ownerId: "u2"`.
5. **OwnerId Mutation on Update**: `UPDATE /workspaces/w1` mencoba mengubah `ownerId` menjadi `"u2"`.
6. **Client Fake Timestamp**: `CREATE /workspaces/w1` dengan `createdAt: "2020-01-01T00:00:00Z"`.
7. **ID Poisoning**: `CREATE /workspaces/bad$id%20space` atau ID > 128 karakter.
8. **Unverified Admin Email Spoof**: Request dengan `email: "kim.electa@gmail.com"` namun `email_verified: false`.
9. **Unauthorized Sub-collection Write**: `CREATE /workspaces/w1/paket/p1` oleh `u3` yang tidak ada di `memberUids`.
10. **Blanket List Query Scraping**: `LIST /workspaces` tanpa filter yang memenuhi `ownerId == uid` atau `uid in memberUids`.
11. **Value Poisoning on Finalized Workspace**: `UPDATE /workspaces/w1` saat `status == "final"` mencoba mengubah `namaPA` oleh non-admin tanpa membuka status dulu.
12. **Unbounded Member List Overflow**: `UPDATE /workspaces/w1` dengan `memberUids` berisi 25 UID (melebihi batas 20).

## 3. Verifikasi
Setiap payload di atas ditolak oleh aturan di `DRAFT_firestore.rules` dan diuji statis menggunakan ESLint `@firebase/eslint-plugin-security-rules`.
