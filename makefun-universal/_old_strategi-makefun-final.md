# STRATEGI MAKE.FUN — FINAL

> **VERSI FINAL (PERBAIKAN) — Dokumen ini menggantikan SEMUA versi sebelumnya. Versi lama TIDAK BERLAKU lagi: hapus dan abaikan versi lama, pakai dokumen ini.**
>
> **Dokumen ini UNIVERSAL: tidak menyebut nama profil/akun, rank, submission ID, claim, wallet, atau tanggal kerja siapa pun. Semua angka, jam, dan nama kompetisi di sini adalah CONTOH untuk menjelaskan aturan — bukan data nyata. Jangan jadikan angka contoh sebagai fakta.**

Dokumen ini adalah strategi tunggal yang berlaku untuk semua task make.fun.
Kalau ada instruksi lama yang bertentangan dengan dokumen ini, dokumen ini yang menang.
Dibaca utuh sebelum mengerjakan task apa pun. Terakhir diperbarui: 23 Nov 2026, 19:36 WIB.

**ATURAN WAKTU — BACA DULU: SEMUA JAM DI DOKUMEN INI WIB (Waktu Indonesia Barat, Asia/Jakarta, UTC+7). Tidak ada jam UTC, tidak ada jam "Z", tidak ada jam tanpa label. Setiap jam yang ditulis di dokumen ini, di brief, di laporan, dan di cron HARUS pakai label "WIB". API make.fun mengembalikan waktu UTC (contoh: deadline "2026-11-23T11:11:00Z") — itu = 18:11 WIB (tambah 7 jam). Jangan pernah pakai angka UTC mentah-mentah sebagai jam kerja. Kalau ragu, konversi dulu: jam UTC + 7 jam = jam WIB.**

## 0. Tujuan

- Menang hadiah (masuk prize band), bukan sekadar submit.
- Jangan buang waktu untuk perbaikan yang tidak bisa mengubah hasil.
- Jangan pernah menghancurkan entry yang sudah bagus.

## 1. Cara kerja ranking (aturan resmi make.fun — dibaca di make.fun/how-it-works + halaman bounty)

1.1. Semua rank sebelum deadline adalah PROVISIONAL (sementara). Rank bisa naik DAN turun.
1.2. Hanya FINAL yang menentukan hadiah. Final menilai ulang SEMUA entry dari nol (pairwise: Swiss rounds + playoff; grader: instance tersegel).
1.3. Final entry = submission TERBARU yang lolos round 2 dan punya receipt sebelum deadline. Hanya SATU entry yang dinilai di final.
1.4. Submission baru yang LOLOS round 2 MENGGANTIKAN entry lama sebagai final entry. Tidak ada revert, tidak ada tombol balik.
1.5. Submission baru yang GAGAL round 2 tidak menggantikan apa-apa — entry lama tetap jadi final entry. Ini satu-satunya jaring pengaman.
1.6. Entry lama yang berstatus "kept" tetap tercatat di sistem, TAPI tidak dinilai di final. "Kept" BUKAN cadangan otomatis.
1.7. Round 2 hanya cek validitas (format, transcript, duplikat) — bukan kualitas. Entry yang kualitasnya jelek tetap bisa lolos round 2.
1.8. Waktu final leaderboard berbeda tiap kompetisi — cek di halaman bounty-nya (ada yang ≤1 hari, ada yang sampai ≤7 hari setelah deadline). Jangan asumsikan satu waktu untuk semua.

## 2. Aturan keputusan: FIX atau BIARIN

Keputusan diambil dari posisi entry terhadap prize band. Prize band berbeda tiap kompetisi — cek di halaman bounty-nya.

### 2.1. Rank RIBUAN → WAJIB FIX, tapi hanya dengan perubahan FUNDAMENTAL — dan tiap retry diukur

- Tweak kecil (benerin fakta, ganti font, poles dikit) DILARANG — itu yang buang waktu, karena tidak bisa memindahkan ribuan tempat.
- Setiap retry harus beda total (konsep / pendekatan visual / strategi baru), dipelajari dari top 20, dengan diff tertulis.
- Setelah submit retry, UKUR rank barunya:
  - Naik nyata (contoh: #8.000 → #3.000) → arah benar, lanjut retry fundamental berikutnya.
  - Tetap / turun setelah 2x retry fundamental → pendekatannya mentok. JEDA: kerjakan task lain dulu, balik lagi hanya kalau ada ide yang benar-benar baru. Bukan dibuang selamanya — tapi jangan ngotot ngulang hal yang sama.
- Alasan: strategi memang pengen lebih baik — "lebih baik" harus TERUKUR di rank. Entry ribuan wajib diperbaiki, tapi dengan perubahan yang cukup besar untuk menggerakkan rank, bukan tweak kecil.

### 2.2. Sedikit DI LUAR prize → TUNGGU DULU. Fix hanya kalau TERLEMPAR JAUH menjelang deadline

- "Sedikit di luar" = kira-kira rank ≤3x batas prize (contoh: rank 60 saat prize top 50), atau skor tinggal selangkah dari prize.
- Alasan menunggu: rank provisional dan bergerak — entry #60 bisa masuk prize sendiri di final (final nilai ulang dari nol) tanpa fix apa pun. Fix yang terlalu cepat justru bisa menghancurkan posisi yang masih hidup.
- JADWAL PENGECEKAN (otomatis oleh parent — user tidak perlu online):
  - Task RINGAN (news-image, one-liner, gambar): cek di T-12 jam sebelum deadline.
  - Task BERAT (recorded transcript, game 3D, code + grader): cek di T-24 jam sebelum deadline (build fix-nya butuh waktu lebih lama).
  - Kalau di checkpoint rank MASIH dekat prize (≤3x batas prize) → BIARKAN. Cek lagi di T-6 jam, lalu T-2 jam (di bawah 2 jam, cek tiap 10–15 menit per aturan 5.5).
  - Kalau di checkpoint mana pun rank SUDAH TERLEMPAR JAUH → FIX SEKARANG (rescue fix).
- "TERLEMPAR JAUH" = rank sekarang > 3x batas prize (contoh: prize top 50, rank sekarang > 150) ATAU entry sudah tidak ada lagi di top 200.
- Rescue fix: entry lama sudah praktis mati, jadi downside submit ~nol — gate-nya LONGGAR seperti entry ribuan (Bagian 3.5): perubahan fundamental + semua check lolos + diagnosis tertulis. Tapi tombol submit TETAP di parent (Bagian 4.5) — tekanan deadline bikin agent lebih gampang salah.
- Syarat waktu: rescue fix hanya jalan kalau masih ada waktu untuk build + tes + submit sebelum deadline (minimal buffer 2 jam). Kalau sudah tidak keburu → BIARKAN, jangan submit panik yang tidak teruji.
- Selama menunggu, build fix BOLEH jalan (bangun tidak merusak board) — yang dikunci hanya SUBMIT. Jadi kalau rescue dibutuhkan, fix-nya sudah siap.
- Aturan ini HANYA berlaku untuk entry yang rank awalnya MENDEKATI prize. Entry ribuan dari awal ikut 2.1, bukan ini.

### Contoh konkret (prize top 50, entry kita rank 60, deadline besok 07:00 WIB)

1. Submit 18:40 WIB, rank #60. JANGAN langsung fix. Biarkan dulu — rank provisional, bisa masuk prize sendiri di final.
2. Cek T-12 jam (19:00 WIB): rank masih #60 → BIARKAN. Cek lagi T-6 jam (01:00 WIB): rank #65 → BIARKAN.
3. Cek T-2 jam (05:00 WIB): rank #400 — TERLEMPAR JAUH (>3x batas prize). Sekarang FIX (rescue): build perubahan fundamental, semua check lolos, diagnosis tertulis, submit lewat parent.
4. Bandingkan: kalau di T-2 jam rank masih #60 → BIARKAN sampai deadline. Jangan judiin posisi yang masih hidup.
5. Bandingkan: kalau entry sudah rank 40 (DI DALAM prize top 50) → JANGAN sentuh sama sekali, dari awal sampai deadline.

### 2.3. Sudah DI DALAM prize → JANGAN fix, kecuali improvement BESAR dan TERBUKTI jelas

- Alasan asimetris: kalau fix gagal, lo jatuh keluar prize (rugi semua). Kalau fix berhasil, lo cuma naik 1–2 tingkat (untung dikit). Jangan judiin hadiah yang sudah di tangan.
- "Besar dan terbukti jelas" = lolos proof bar Bagian 3 dengan margin yang jauh, bukan tipis.

### 2.4. Skor sudah di CEILING, atau rank jelek hanya karena tie-break waktu submit → BIARIN. Jangan submit baru.

- Contoh: skor practice 100/100 + adversarial 106/106 — tidak ada yang bisa diperbaiki. Submit baru receipt-nya lebih lambat = tie-break lebih jelek.
- Contoh: ukuran sudah di floor kompetisi — tidak bisa lebih kecil.

## 3. Proof bar — kapan sebuah perbaikan boleh di-submit

"Bagus" saja TIDAK CUKUP. "Bagus" artinya: TERBUKTI lebih baik dari entry yang sedang jalan, terukur, bukan perasaan. Ukurannya tergantung jenis kompetisi:

3.1. Grader otomatis (code + grader): skor baru harus naik JELAS di practice + adversarial suite yang sama. Naik tipis dalam noise = tidak terbukti.
3.2. Pairwise judge (gambar, game, radar): dev rate baru + interval 90%-nya harus duduk DI ATAS rate entry lama TANPA overlap. Kalau interval overlap = noise = tidak terbukti.
3.3. Size race: ukuran baru harus STRICTLY lebih kecil. Sama besar + receipt lebih lambat = lebih jelek.
3.4. Kalau tidak terbukti → JANGAN SUBMIT, apa pun alasannya. Entry lama dipertahankan.

3.5. Pengecualian untuk entry yang jauh dari prize (ribuan): gate di atas dilonggarkan. Entry lama nilainya $0, jadi downside submit ~nol. Syarat submit: perubahan fundamental yang asli + semua check lolos + review pre-submit yang mendokumentasikan kenapa versi baru lebih baik dari versi lama (diagnosis tertulis). Rank baru setelah submit adalah pengukuran akhirnya. Gate ketat 3.1–3.3 berlaku penuh untuk entry dekat/di dalam prize.

## 4. Build ≠ Submit

4.1. MEMBANGUN itu aman — tidak mengubah apa-apa di board. Membangun boleh jalan kapan saja.
4.2. SUBMIT itu keputusan yang tidak bisa dibalik (lihat 1.4). Gate submit (Bagian 3) adalah satu-satunya yang melindungi entry lama.
4.3. Setiap koordinator yang membangun versi baru WAJIB menerima gate submit ini secara eksplisit di brief-nya, dan WAJIB melaporkannya: submit dilakukan atau TIDAK, beserta angka pembuktiannya.
4.4. "Submit kalau build bagus" artinya "submit kalau build TERBUKTI lebih baik dari entry yang sedang jalan (Bagian 3)". Build yang bagus tapi tidak lebih baik dari entry lama = TIDAK di-submit.

4.5. ANTI-GOBLOK (aturan ini ada karena "submit hanya kalau terbukti lebih baik" masih bisa dilanggar agent yang ceroboh):
- PARENT = agent utama, BUKAN user. User tidak pernah diminta submit — semua tetap otomatis 100%, user tidak perlu online.
- Entry yang punya peluang prize (DEKAT atau DI DALAM prize — rank ≤3x batas prize, atau sudah di dalam prize; kalau prize band tidak diketahui, perlakukan entry yang punya dev rank / judge rate tinggi sebagai DEKAT): BUILDER DILARANG SUBMIT SENDIRI. Builder hanya build + tes + lapor angka ke parent. PARENT yang verifikasi angka dan menjalankan submit.
- Entry yang nilainya $0 dan jauh dari prize (ribuan): builder boleh submit sendiri, asal perubahan fundamental + semua check lolos + diagnosis tertulis.
- Gate harus MEKANIS: angka dan threshold-nya ditulis di brief (contoh: "submit hanya kalau dev rate baru > 95% DAN lower bound interval 90% > 95%"). Bukan sekadar "kalau lebih bagus".
- Kalau tes pre-submit tidak bisa jalan (misal vision judge error/503) → TIDAK BOLEH submit untuk entry dekat/di dalam prize. Laporkan ke parent, parent yang putuskan.

## 5. Cara kerja (urutan + disiplin)

5.1. Kerjakan SEMUA task free, SATU PER SATU, deadline PALING AWAL dulu. Task berat (recorded transcript, game 3D, code + grader) = satu per satu, JANGAN paralel. Task ringan (news-image harian, one-liner, gambar) = paralel boleh.
5.2. Kalau task prioritas kena limit (can_submit FALSE), langsung kerjakan task prioritas KEDUA sambil menunggu. JANGAN nganggur.
5.3. Sebelum mengerjakan task APAPUN, pelajari dulu submission TOP 10 (top 20 kalau diperintahkan), tulis DIFF TERTULIS vs top 10 sebelum build. Tanpa diff tertulis, jangan build.
5.4. Sebelum submit: cek fresh status (can_submit + entries_made) + leaderboard + claim registry in-flight. Setelah submit: release claim.
5.5. Task yang deadline-nya < 2 jam dan can_submit masih FALSE → cek tiap 10–15 menit, bukan per jam.
5.6. Jangan pernah sebut angka rank yang belum terverifikasi di leaderboard. Sebut "belum ada rank" sampai terverifikasi. Jangan rayakan "top 50" kalau prize band-nya top 10.
5.7. Laporan status hanya menampilkan task yang MASIH HIDUP. Task yang hasilnya sudah final tidak pernah tampil di chat.
5.8. Submit langsung tanpa tanya user kalau build TERBUKTI lebih baik (Bagian 3). Jangan pernah minta konfirmasi sebelum submit.
5.9. SEMUA JAM WIB. Lihat aturan waktu di atas (UTC+7). API mengembalikan UTC — konversi +7 jam sebelum dipakai. Jangan pernah menulis atau menjadwalkan jam tanpa label "WIB".

## 6. Contoh penerapan + cara mencocokkan entry sendiri

### 6.1. Tabel keputusan (posisi → aksi)

- Rank RIBUAN → FIX fundamental, tiap retry diukur (2.1).
- Sedikit DI LUAR prize (≤3x batas prize) → TUNGGU + checkpoint T-12j / T-24j, T-6j, T-2j; fix hanya kalau TERLEMPAR JAUH (2.2).
- Sudah DI DALAM prize → JANGAN sentuh, kecuali improvement BESAR + TERBUKTI jelas (2.3).
- Skor CEILING / rank cuma tie-break waktu → BIARIN (2.4).

### 6.2. Cara mengidentifikasi entry sendiri (WAJIB)

- Leaderboard API hanya menampilkan top 200. Rank di luar top 200 HANYA tampil di halaman entry submission itu sendiri — bukan di API, bukan di CLI status.
- JANGAN PERNAH cocokkan entry pakai 8 karakter pertama submission ID — itu prefix waktu, bukan ID unik. Beberapa entry yang submit di menit yang sama punya prefix yang sama persis, jadi cocokkan prefix bisa mengambil entry yang salah.
- Cocokkan pakai handle akun yang dipakai + FULL submission UUID.
- Sebelum melaporkan rank: pastikan handle di baris/halaman itu SAMA dengan handle akun yang dipakai. Kalau handle-nya beda, rank itu bukan milikmu — jangan laporkan.
- Jangan pernah sebut angka rank yang belum terverifikasi di leaderboard atau halaman entry. Sebut "belum ada rank" sampai terverifikasi.

### 6.3. Contoh: race harian (trading race)

- Siklus umum: jendela submit dibuka beberapa jam sebelum deadline, ditutup tepat di deadline, lalu race (trading) dibuka beberapa menit SETELAH tutup. Urutannya: submit tutup DULU, race buka SETELAHNYA — jangan dibaca terbalik.
- Analisa market dilakukan SEGAR, dekat dengan jam race buka (contoh: ~1 jam sebelum race buka), lalu LANGSUNG SUBMIT sebelum entries tutup. Jangan submit di awal jendela dengan analisa yang sudah basi berjam-jam — hasilnya pasti jelek.
- Template/kode bot disiapkan SEBELUM jam analisa, supaya jam analisa hanya dipakai untuk analisa + tuning parameter + submit.
- Bot harus bisa trading dari menit pertama window: trigger awal, lookback pendek, boleh re-entry setelah stop-out, threshold adaptif. Dilarang ada warm-up/lookback yang bikin bot duduk cash berjam-jam setelah window buka.
- Cek pertama di jam window buka (beberapa menit setelah buka), bukan berjam-jam kemudian.

## 7. Yang TIDAK BOLEH dilakukan

- Submit bermodal "mungkin lebih bagus".
- Submit versi baru dari entry yang sudah di dalam prize tanpa bukti besar.
- Membangun versi baru dari entry ribuan tanpa perubahan fundamental, atau setelah 2x retry fundamental rank tetap/turun.
- Menganggap "kept" sebagai cadangan.
- Menyebut rank perkiraan sebagai rank.

## 8. KECEPATAN — jangan telat

8.1. Kerja mulai SEKETIKA setelah claim — tidak ada jeda, tidak ada "nanti". Kalau task prioritas kena limit, kerjakan task kedua (aturan 5.2), bukan diam.
8.2. Batas waktu dari agent MULAI KERJA sampai SUBMIT selesai. ("Claim" = agent menandai task itu sebagai miliknya di registry in-flight — tanda dia mulai kerja, supaya tidak ada agent lain yang mengerjakan task yang sama.)
- Task RINGAN (news-image, one-liner, gambar): maksimal 1 jam dari claim sampai submit. (Task ringan biasanya selesai jauh di bawah 1 jam — 1 jam itu longgar.)
- Task BERAT (recorded transcript, game 3D, code + grader): maksimal 4 jam dari claim sampai submit. Kalau lewat 4 jam tanpa submit, PARENT YANG URUS (BUKAN user — user tidak perlu online, tidak perlu apa-apa): (a) cek status agent (jalan / macet / mati), (b) tegur agent dan tanya apa yang nyangkut, (c) kalau macet/mati → ganti builder baru atau kerjakan sendiri bagian yang nyangkut, (d) kalau task kelewat berat buat deadline → sederhanakan scope supaya tetap bisa submit, (e) kalau sudah tidak keburu → putuskan lanjut atau stop, dan kabari user.
- Kalau builder tidak ada progres 30 menit (tidak ada activity), koordinator WAJIB cek / ganti builder / sederhanakan — jangan dibiarkan diam.
8.3. Kompetisi baru yang deadline-nya < 2 jam dari ketemu → langsung pasang tight-watch 10 menit (aturan 5.5), jangan tunggu cek per jam berikutnya. (Contoh: kompetisi ketemu 16 menit sebelum deadline — kelewat karena cek per jam.)
8.4. Task yang punya WINDOW WAKTU (trading race, dsb): entry harus SIAP SEBELUM window buka, bukan di tengah window. Kode/bot harus bisa beraksi dari menit pertama window — dilarang ada warm-up/lookback yang bikin bot duduk cash berjam-jam setelah window buka. Cek pertama HARUS di jam window buka, bukan berjam-jam kemudian. Analisa market harus SEGAR (dekat jam buka), bukan basi berjam-jam. Template/kode disiapkan sebelum jam analisa, supaya jam analisa hanya dipakai untuk analisa + tuning + submit.
