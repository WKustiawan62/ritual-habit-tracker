# Keputusan Arsitektur & Desain (ADR)

Dokumen ini mencatat keputusan teknis utama pada proyek **Ritual — Habit Tracker Offline-First (PWA)** untuk menjaga konsistensi kode dan memudahkan penjelasan arsitektur.

## Tahap 0: Persiapan & Prinsip Arsitektur

1. **Database Lokal sebagai Sumber Kebenaran (Offline-First)**
   - **Keputusan:** Menggunakan IndexedDB (via Dexie.js) sebagai satu-satunya _source of truth_. UI membaca data secara reaktif (`useLiveQuery`) dan tidak pernah menunggu jaringan.
   - **Alasan:** Aplikasi harus terbuka instan dan berfungsi 100% dalam mode pesawat, tanpa latensi atau error jaringan.

2. **Repository Layer sebagai Pintu Tunggal Data**
   - **Keputusan:** Seluruh pemanggilan Dexie diisolasi di `src/repositories/`. Komponen React dan halaman (`src/pages/`, `src/components/`) dilarang mengakses `db` secara langsung.
   - **Alasan:** Memudahkan pengujian (unit test dengan `fake-indexeddb`), menjaga batas arsitektur bersih, dan memungkinkan penambahan sinkronisasi di masa depan (Tahap 12) tanpa mengubah UI.

3. **ID Berbasis UUID, bukan Auto-Increment**
   - **Keputusan:** Setiap entitas (`Habit`, `Completion`) menggunakan UUID v4 (`crypto.randomUUID()`).
   - **Alasan:** Menghindari tabrakan ID ketika data di-export/import dengan mode _merge_ antar perangkat atau saat sinkronisasi ditambahkan di kemudian hari.

4. **Tanggal Lokal `YYYY-MM-DD`, bukan Timestamp**
   - **Keputusan:** Tanggal penyelesaian kebiasaan (`Completion.date`) dan `Habit.startDate` disimpan sebagai string lokal `YYYY-MM-DD`. Aritmetika tanggal di `src/domain/` menggunakan perhitungan kalender integer murni tanpa mengandalkan `new Date(str)` yang rentan pergeseran zona waktu/DST.
   - **Alasan:** Perubahan zona waktu atau jam perangkat tidak boleh menggeser tanggal centang atau merusak perhitungan streak.

5. **Streak Dihitung dari Data Mentah (Derived State)**
   - **Keputusan:** `currentStreak`, `longestStreak`, dan `completionRate` selalu dihitung ulang dari daftar `Completion` menggunakan fungsi murni di `src/domain/`, tidak disimpan sebagai kolom statis di tabel `Habit`.
   - **Alasan:** Menjamin konsistensi data apabila pengguna mencentang/membatalkan tanggal lampau atau mengimpor cadangan JSON.

6. **Soft Delete (`deletedAt`) & Arsip (`archivedAt`)**
   - **Keputusan:** Penghapusan `Completion` memakai `deletedAt` dan penonaktifan `Habit` memakai `archivedAt`.
   - **Alasan:** Mendukung fitur _undo_ yang instan, menjaga integritas riwayat/audit, dan kompatibel dengan mekanisme sinkronisasi _last-write-wins_.

7. **Aset & Ikon 100% Lokal (Tanpa Dependensi CDN Saat Offline)**
   - **Keputusan:** Menyesuaikan desain Stitch (_Ritual_ — palet Forest Sage `#14422d` dan Warm Surface `#fbf8fc`) dengan bundling CSS lokal (Tailwind CSS via Vite) serta ikon/ilustrasi SVG lokal tanpa mengambil gambar atau font eksternal wajib saat runtime.
   - **Alasan:** Menjamin tampilan dan ikon tetap utuh 100% saat mode pesawat aktif.
