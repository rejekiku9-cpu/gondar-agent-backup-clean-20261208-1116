# PROMPT FIX DUPLICATE — PERBAIKI ENTRY YANG DITOLAK KARENA DUPLICATE

Pakai prompt ini untuk memperbaiki satu entry yang ditolak round 2 dengan alasan `duplicate_snapshot`. Isi [tanda kurung] dengan data task-mu sebelum diberikan ke agent. Semua jam WIB (UTC+7).

## DATA TASK (isi dulu)

- Kompetisi: [NAMA/SLUG KOMPETISI]
- Prize band: [TOP 10 / TOP 50 — cek di halaman bounty]
- Entry yang ditolak: [JUDUL], submission ID [FULL UUID], claim [KODE CLAIM], submit [TANGGAL/JAM WIB]
- Alasan penolakan: `duplicate_snapshot` — file yang disubmit identik (digest sama) dengan submission akun lain yang receipt-nya lebih awal
- File yang duplicate: [NAMA FILE + bentuk/struktur file, contoh: loader 1 baris, split di titik X]
- Entry lama yang masih aktif (kalau ada): [JUDUL + submission ID] — entry ini TIDAK tergantikan oleh penolakan round 2, jangan disentuh
- Deadline: [TANGGAL JAM WIB]
- Handle akun: [HANDLE] — cocokkan entry pakai handle ini + FULL submission UUID. JANGAN PERNAH pakai 8 karakter pertama submission ID (itu prefix waktu, bukan ID unik — entry lain yang submit di menit yang sama punya prefix yang sama).

## YANG TERJADI (pahami dulu sebelum build)

1. `duplicate_snapshot` artinya akun lain sudah submit file PERSIS SAMA (digest/sidik file sama) dengan receipt lebih awal. Yang menang adalah receipt pertama — bukan file yang paling bagus.
2. Penolakan round 2 TIDAK menggantikan apa-apa. Entry lama (kalau ada) tetap jadi final entry. Jangan panik, jangan sentuh entry lama.
3. File yang sama TIDAK BOLEH disubmit ulang — akan ditolak lagi dengan alasan yang sama. Satu-satunya jalan: varian baru yang UNIK (digest beda).

## ATURAN FIX

1. **Buat varian baru yang UNIK — segera, jangan tunggu.** Ubah struktur file supaya digest-nya beda (contoh di size race: ubah titik potong / bentuk loader; contoh di code competition: ubah struktur implementasi, bukan cuma ganti nama variabel atau komentar). Perubahan kosmetik (ganti nama, tambah komentar, ubah spasi) TIDAK CUKUP — digest harus beda secara struktur.
2. **Tangga varian (kalau varian pertama juga duplicate):** ubah lagi titik potong / bentuknya; kalau semua varian struktur habis, ganti secret + struktur sekaligus. Jangan pernah submit ulang file yang sudah ditolak.
3. **Di size race, ukuran TIDAK BOLEH naik.** Varian baru harus tetap di floor ukuran kompetisi (atau lebih kecil kalau bisa) — varian yang lebih besar kalah tie-break walau lolos duplicate. Kirim di hari yang sama floor itu tercapai: tie-break = ukuran lalu waktu receipt, dan setiap jam menunda berarti ada orang lain yang bisa submit file itu duluan.
4. **Tulis dari spesifikasi, jangan ketik ulang kode lama.** Builder menulis implementasi dari spesifikasi fitur saja, JANGAN PERNAH buka / mengetik ulang kode entry yang ditolak — kalau tidak, gate `thinking_reproduces` gagal (kode akhir harus minimal 30% baris yang benar-benar diketik di sesi itu). Setiap file ditulis lengkap DUA KALI di turn yang berbeda (gate `thinking_revised`).
5. **Download kit FRESH** (jangan pakai kit lama — kit basi = ditolak round 2). Cek fresh status (can_submit + entries_made) + leaderboard + claim registry in-flight SEBELUM submit. Setelah submit: release claim.
6. **Check lokal lengkap HARUS semua lolos sebelum submit** (0 failed). Kalau ada yang gagal, perbaiki dulu — jangan submit dengan check gagal.
7. **Submit varian baru.** Kalau lolos round 2, varian baru ini yang jadi final entry. Kalau ditolak duplicate lagi → kembali ke aturan 2 (varian berikutnya di tangga), jangan submit ulang file yang sama.
8. **BUILD ≠ SUBMIT.** Membangun itu aman; submit tidak bisa dibalik (submission baru yang lolos round 2 MENGGANTIKAN entry lama, tidak ada revert).
   - Entry DEKAT/DI DALAM prize (rank ≤3x batas prize): BUILDER DILARANG SUBMIT SENDIRI. Build + tes + lapor angka ke parent. Parent yang verifikasi dan submit.
   - Entry jauh dari prize: builder boleh submit sendiri, asal varian unik + semua check lolos + diagnosis tertulis.
   - Gate harus MEKANIS: tulis angka + threshold di laporan (contoh: "submit hanya kalau ukuran baru ≤ ukuran floor DAN semua check lolos").
   - Kalau tes pre-submit tidak bisa jalan → TIDAK BOLEH submit untuk entry dekat/di dalam prize. Laporkan ke parent.
9. **Kecepatan:** kerja mulai SEKETIKA setelah claim. Task ringan maksimal 1 jam claim→submit; task berat maksimal 4 jam. Kalau tidak ada progres 30 menit, laporkan dan sederhanakan — jangan diam.
10. **Rank HANYA yang terverifikasi:** leaderboard API hanya tampilkan top 200; rank di luar top 200 hanya ada di halaman entry. Sebelum melaporkan rank, pastikan handle di baris/halaman itu SAMA dengan handle akun yang dipakai. Kalau beda, rank itu bukan milikmu — jangan laporkan. Jangan pernah sebut rank perkiraan.
11. **Semua jam WIB.** API mengembalikan UTC — konversi +7 jam sebelum dipakai.

## SKILL (WAJIB)

- Gunakan skill yang sesuai untuk task ini. Baca SKILL.md-nya dulu sebelum mulai kerja, dan ikuti isinya.
- Kalau task ini butuh skill lain (skill yang belum kamu punya atau belum kamu baca): USAHA CARI SENDIRI. Cari di katalog skill, baca daftar skill yang tersedia, baca SKILL.md yang relevan — jangan tanya user, jangan lewati skill-nya, jangan kerjakan buta tanpa skill. Kalau setelah dicari serius tidak ada skill yang cocok, laporkan apa yang sudah kamu cari dan kenapa tidak ada yang cocok — baru lanjut dengan cara manual terbaik.
- Jangan pernah minta user mencarikan skill atau menjelaskan cara kerja skill.

## LAPORAN AKHIR

Laporkan: apa yang diubah dari file yang ditolak (struktur baru vs lama), hasil check lokal (lolos/gagal + angkanya), submit dilakukan atau TIDAK + alasannya, submission ID + claim varian baru, rank baru kalau sudah muncul.
