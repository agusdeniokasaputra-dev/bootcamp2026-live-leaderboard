# Bootcamp 2026 — Live Team Leaderboard

Aplikasi React mobile-first untuk menampilkan ranking 5–15 team. Google Sheets menjadi sumber data utama; website bersifat read-only.

## 1. Menjalankan aplikasi

```bash
npm install
cp .env.example .env
npm run dev
```

Buka alamat yang ditampilkan Vite. Tanpa URL API, aplikasi berjalan dalam **DEMO MODE** menggunakan data contoh.

## 2. Menyiapkan Google Sheets

Buat Google Spreadsheet baru. Buka **Extensions → Apps Script**, lalu salin seluruh isi `google-apps-script/Code.gs`.

Jalankan fungsi `setupSheets()` satu kali dari editor Apps Script. Berikan izin yang diminta. Fungsi ini membuat tiga worksheet beserta data contoh:
- `TEAMS`
- `MEMBERS`
- `SCORE_HISTORY`

> PERHATIAN: `setupSheets()` mengosongkan dan membuat ulang isi tiga tab tersebut. Jalankan hanya pada spreadsheet baru atau setelah membuat salinan cadangan.

### Struktur data

**TEAMS**: `Team_ID | Team_Name | Team_Color | Team_Leader | Total_Score | Status`

**MEMBERS**: `Member_ID | Team_ID | Member_Name | Peran` — isi `Korti` atau `Anggota` untuk membedakan peran member.

**SCORE_HISTORY**: `Timestamp | Team_ID | Team_Name | Activity | Score | Description`

Score dihitung dari penjumlahan semua nilai pada `SCORE_HISTORY` berdasarkan `Team_ID`. Nilai negatif mengurangi score. Kolom `Total_Score` di tab `TEAMS` hanya untuk referensi; API menghitung ulang dari riwayat score.

Untuk menginput score baru, tambahkan baris baru di `SCORE_HISTORY`. Jangan menimpa baris transaksi sebelumnya. Untuk mengurangi score, masukkan angka negatif, misalnya `-25`.

Status team harus `Active` agar muncul pada leaderboard. Warna harus berupa HEX enam digit, misalnya `#FF963F`.

## 3. Deploy Apps Script sebagai API

1. Di Apps Script, pilih **Deploy → New deployment**.
2. Klik ikon gear dan pilih **Web app**.
3. Description: `Bootcamp 2026 Leaderboard API`.
4. Execute as: **Me**.
5. Who has access: **Anyone**.
6. Klik Deploy, selesaikan otorisasi, lalu salin URL Web App yang berakhiran `/exec`.

API menyediakan GET dan JSONP read-only. Website memakai JSONP untuk menghindari masalah CORS yang umum terjadi saat memanggil Apps Script dari browser. Jangan menaruh data sensitif di spreadsheet yang dipublikasikan melalui endpoint ini.

## 4. Hubungkan React ke Google Sheets

Buat file `.env` di root project:

```env
VITE_GOOGLE_SHEETS_API_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
VITE_POLL_INTERVAL_MS=5000
```

Ganti URL dengan URL deployment milikmu. Restart server Vite setelah mengubah `.env`.

## 5. Fitur website

- Ranking otomatis dengan competition ranking (1, 2, 2, 4).
- Top 3 podium.
- Detail team, anggota, dan riwayat score.
- Public display untuk TV/proyektor di `/display`.
- Polling otomatis setiap 5 detik.
- Status LIVE / DEMO MODE / CONNECTION ERROR.
- Menyimpan tampilan data terakhir yang berhasil diterima selama koneksi terputus.

## 6. Build untuk deployment

```bash
npm run build
```

Upload folder `dist` ke layanan hosting static seperti Netlify, Vercel, atau Cloudflare Pages. Untuk React Router, atur rewrite semua route ke `/index.html` agar URL `/team/T001` dan `/display` dapat dibuka langsung.

## Catatan operasional

- Satu URL publik dapat dibagikan ke semua peserta.
- Website tidak memiliki halaman admin dan tidak dapat mengubah Google Sheets.
- Siapa pun yang memiliki akses ke endpoint dapat membaca data yang disediakan. Gunakan spreadsheet khusus leaderboard dan jangan simpan data rahasia.
- Google Apps Script memiliki kuota layanan Google. Polling 5 detik cocok untuk jumlah penonton acara kecil-menengah, tetapi lakukan uji beban sebelum acara.
- Setelah mengubah kode Apps Script, buat versi deployment baru atau edit deployment yang sudah ada agar perubahan aktif.
