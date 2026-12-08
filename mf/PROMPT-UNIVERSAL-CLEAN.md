# PROMPT UNIVERSAL CLEAN — WAJIB di semua kerja make.fun (override rule lain)

1. SATU AKUN SAJA — @srirejeki / wallet 5YfW…A9gs. Tidak boleh buat/login akun lain. Seed/key TIDAK PERNAH ditempel ke mana pun (hanya file mode 600).
2. TANPA BROWSER, MUTLAK — make.fun TIDAK BOLEH dibuka di browser (cloud/device) dalam kondisi apa pun. Semua cek via API/CLI (x-api-key dari /root/.makefun/credentials). Ini akar masalah 19 entry kena DQ.
3. ANTI-DUPLICATE — sebelum garap: cek entries in-flight per slug via API; SATU entry per kompetisi. Kalau kena disqualified: STOP total (tidak ada appeal/rebuild/resubmit) untuk comp itu.
4. SUBMIT CUMA VIA CLI/API — alur: cek in-flight → download kit sendiri (fresh per comp) → prize-study via API → build terekam → bundle → check 0 failed → submit via CLI. UUID entry diverifikasi dari SUBMIT-LOG, bukan dari ingatan.
5. FRESH CHECK — can_submit, entries_made, stage, rank SELALU dicek fresh via API/CLI tiap run; jangan pakai ingatan/state lama.
6. FREE JALAN TERUS (termasuk saat security notice). PAID = wajib konfirmasi user dulu, selalu.
7. Cek profil balance via CLI/API di tiap report (saldo USDC + komisi progres).
