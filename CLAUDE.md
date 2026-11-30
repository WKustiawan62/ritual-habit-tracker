Proyek: Ritual — Habit Tracker Offline-First (web PWA).
Stack: React + Vite + TypeScript (strict), Tailwind CSS, Dexie (IndexedDB), vite-plugin-pwa, Zod, Vitest, Playwright.
Aturan:

- Database lokal adalah sumber kebenaran; UI tidak boleh menunggu jaringan.
- Semua akses data lewat src/repositories; UI tidak boleh memanggil Dexie langsung.
- Logika streak dan frekuensi ada di src/domain sebagai fungsi murni dan wajib dites.
- Tanggal disimpan sebagai string lokal YYYY-MM-DD, bukan timestamp.
- ID memakai UUID. Penghapusan data memakai soft delete (deletedAt).
- TypeScript strict, tanpa any.
- Kerjakan hanya tahap yang diminta; jangan menambah fitur atau dependency lain tanpa bertanya.
