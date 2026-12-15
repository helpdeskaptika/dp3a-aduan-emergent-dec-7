# Product Requirements Document (PRD)
# Website & Sistem Pengaduan DP3A Kabupaten Dompu

| | |
|---|---|
| **Produk** | Website resmi & Sistem Pengaduan Dinas Pemberdayaan Perempuan dan Perlindungan Anak (DP3A) Kabupaten Dompu |
| **Pemilik produk** | DP3A Kabupaten Dompu, Nusa Tenggara Barat |
| **Versi dokumen** | 1.0 |
| **Status** | MVP + Dashboard Superadmin — sudah dibangun dan diuji (preview); versi sebelumnya sudah tayang |
| **URL produksi** | https://aptikaba.my.id (cadangan: https://dp3a-dompu.emergent.host) |
| **Bahasa** | Situs publik: Indonesia (utama) & Inggris · Dashboard: Indonesia |

---

## 1. Ringkasan Produk

Website resmi DP3A Kabupaten Dompu yang berfungsi sebagai:
1. **Wajah publik dinas** — profil, layanan, berita/edukasi, statistik kasus, dan kontak.
2. **Kanal pengaduan daring** — masyarakat dapat melaporkan kekerasan terhadap perempuan dan anak secara **anonim atau beridentitas**, lalu memantau perkembangan dengan **nomor tiket**.
3. **Dashboard petugas berbasis peran** — superadmin, admin, dan petugas mengelola pengaduan, konten situs, berita, statistik, pengguna, serta mengunduh **laporan CSV** untuk administrasi dinas.

## 2. Latar Belakang & Masalah

- Korban dan saksi kekerasan sering enggan melapor karena takut identitasnya terbuka dan tidak tahu ke mana harus melapor.
- Pelaporan yang hanya lewat telepon/kunjungan langsung sulit dipantau, didokumentasikan, dan direkap.
- Informasi layanan, dasar hukum, dan edukasi pencegahan belum terpusat dan mudah diakses warga.
- Dinas membutuhkan data dan rekap kasus yang rapi untuk pelaporan berkala ke pimpinan/instansi terkait.

## 3. Tujuan & Sasaran

| Tujuan | Indikator keberhasilan |
|---|---|
| Mempermudah dan mengamankan pelaporan | Pengaduan bisa dikirim < 5 menit, opsi anonim tersedia, nomor tiket langsung diterima |
| Transparansi tindak lanjut | Pelapor dapat melihat status, riwayat, dan tanggapan resmi petugas |
| Respons cepat | Verifikasi pengaduan oleh petugas ≤ 1×24 jam |
| Data yang dapat dipertanggungjawabkan | Rekap & data pengaduan dapat diunduh (CSV) per periode, kategori, kecamatan, status |
| Pengelolaan mandiri | Konten, berita, dan statistik dapat diubah oleh dinas tanpa bantuan teknis |
| Akuntabilitas | Setiap perubahan oleh petugas tercatat di log aktivitas |

## 4. Pengguna & Persona

| Persona | Kebutuhan utama |
|---|---|
| **Korban / pelapor** (perempuan, anak, keluarga) | Melapor dengan aman, rahasia, bisa anonim; tahu perkembangan laporan |
| **Saksi / masyarakat umum** | Melaporkan kejadian di sekitarnya; mendapat informasi layanan & edukasi |
| **Petugas UPTD PPA (Admin)** | Memverifikasi, memprioritaskan, menindaklanjuti, dan menanggapi pengaduan; membuat laporan |
| **Pengelola sistem / Kepala Bidang (Superadmin)** | Mengatur konten situs, berita, statistik resmi, akun petugas, dan memantau aktivitas |
| **Pimpinan / instansi mitra** | Menerima rekap dan statistik kasus |

## 5. Ruang Lingkup

### 5.1 Termasuk (sudah dibangun)
- Halaman publik: Beranda, Tentang, Layanan, Pengaduan, Lacak Kasus, Statistik, Berita & detail berita, Kontak, Panduan Deploy.
- Pengaduan anonim/beridentitas + nomor tiket + pelacakan.
- Login petugas (email + kata sandi, atau Google) dengan 3 peran.
- Dashboard: Ringkasan, Pengaduan, Laporan CSV, Berita, Konten Halaman, Statistik, Pengguna, Log Aktivitas.
- Unggah foto berita dari perangkat.
- Dua bahasa (ID/EN) di situs publik, mode terang/gelap.

### 5.2 Belum termasuk (kandidat pengembangan)
- Notifikasi email/WhatsApp otomatis ke petugas/pelapor.
- Unggah file bukti oleh pelapor (saat ini berupa tautan).
- Ekspor PDF / format Word laporan resmi bertanda tangan.
- Aplikasi seluler native.
- Integrasi dengan SIMFONI-PPA KemenPPPA.

## 6. Kebutuhan Fungsional

### 6.1 Situs Publik
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-01 | Beranda menampilkan judul & deskripsi utama (dapat diedit), tombol "Buat Pengaduan" dan "Lacak Tiket", kartu darurat SAPA 129/WhatsApp, ringkasan statistik, layanan, alur pengaduan, berita terbaru | Wajib |
| F-02 | Halaman Tentang: visi, misi, struktur organisasi, dasar hukum (dapat diedit) | Wajib |
| F-03 | Halaman Layanan: daftar layanan dengan ikon & deskripsi (dapat diedit) | Wajib |
| F-04 | Halaman Kontak: hotline, WhatsApp, email, jam layanan, alamat (dapat diedit), peta, wilayah layanan 8 kecamatan | Wajib |
| F-05 | Berita & edukasi: daftar dengan filter kategori (Edukasi, Kegiatan, Regulasi, Sosialisasi), halaman detail | Wajib |
| F-06 | Statistik kasus: total, selesai, tingkat penyelesaian, grafik per kategori, per kecamatan, dan tren tahunan | Wajib |
| F-07 | Pengalih bahasa ID/EN tersimpan di perangkat | Wajib |
| F-08 | Panduan deploy (Emergent & VPS mandiri) | Opsional |

### 6.2 Pengaduan & Pelacakan
| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-10 | Pelapor memilih mode **Anonim** (identitas tidak disimpan sama sekali) atau **Beridentitas** (nama wajib; HP & email opsional) | Wajib |
| F-11 | Isian: kategori (KDRT, Kekerasan Seksual, Perlindungan Anak, Trafficking/TPPO, Penelantaran & Eksploitasi, Diskriminasi, Lainnya), kategori korban, kecamatan, tanggal kejadian, kronologi (20–5000 karakter), tautan bukti (opsional), kebutuhan pendampingan (rumah aman, psikologis, hukum) | Wajib |
| F-12 | Sistem memberi **nomor tiket acak yang sulit ditebak** (format `DPU-<tahun>-XXXXX-XXXXX`) | Wajib |
| F-13 | Halaman Lacak menampilkan status, tahapan progres, riwayat penanganan, dan tanggapan resmi petugas — **tanpa** kronologi dan identitas pelapor | Wajib |
| F-14 | Status: Baru → Diverifikasi → Dalam Proses → Selesai / Ditolak; prioritas Tinggi/Sedang/Rendah | Wajib |

### 6.3 Dashboard Petugas
| ID | Kebutuhan | Peran |
|---|---|---|
| F-20 | **Ringkasan**: total kasus, selesai, tingkat penyelesaian, jumlah "Baru", grafik per kategori, status penanganan, 5 pengaduan terbaru, pilihan tahun | Admin, Superadmin |
| F-21 | **Pengaduan**: daftar dengan filter status/kategori/kecamatan + pencarian; detail lengkap (identitas, kronologi, kebutuhan, riwayat); ubah status, prioritas, tanggapan resmi | Admin, Superadmin |
| F-22 | **Laporan CSV** (lihat 6.4) | Admin, Superadmin |
| F-23 | **Berita**: tambah, ubah, hapus (soft delete); unggah foto JPG/PNG/WEBP ≤ 5 MB; teks Inggris opsional (otomatis memakai teks Indonesia) | Superadmin |
| F-24 | **Konten Halaman**: edit Beranda, Profil (visi, misi, struktur, dasar hukum), Layanan (tambah/hapus, ikon), Kontak; tombol "Kembalikan bawaan" | Superadmin |
| F-25 | **Statistik**: per tahun pilih sumber **Manual** (angka resmi diketik) atau **Otomatis** (dihitung langsung dari pengaduan); tombol "Isi dari data pengaduan"; validasi selesai ≤ total | Superadmin |
| F-26 | **Pengguna**: ubah peran superadmin/admin/petugas; minimal satu superadmin harus tersisa | Superadmin |
| F-27 | **Log Aktivitas**: 300 aktivitas terakhir (waktu, pengguna, peran, aksi, data, keterangan) + unduh CSV | Superadmin |
| F-28 | Akun baru otomatis berperan **Petugas** (tanpa akses data) sampai dinaikkan superadmin | Semua |

### 6.4 Laporan CSV
| ID | Laporan | Isi |
|---|---|---|
| R-01 | **Data Pengaduan** | Per baris pengaduan; filter periode (WITA), status, kategori, kecamatan; **kolom dapat dipilih** (16 kolom: tiket, tanggal lapor/kejadian, kategori, korban, kecamatan, status, prioritas, anonim, nama/HP/email pelapor, kebutuhan, kronologi, tanggapan, terakhir diperbarui) |
| R-02 | **Rekap Jumlah** | Jumlah & persentase per Kategori, Kecamatan, Status + baris TOTAL |
| R-03 | **Statistik per Tahun** | Tahun, sumber (manual/otomatis), total, selesai, tingkat penyelesaian, rincian kategori & kecamatan |
| R-04 | **Log Aktivitas** (superadmin) | Waktu, pengguna, peran, aksi, jenis/ID data, keterangan |

Ketentuan umum: pemisah titik koma (`;`, langsung terbuka di Excel berbahasa Indonesia) atau koma; UTF-8 dengan BOM; **kop laporan opsional** (nama dinas, judul, periode, tanggal cetak); sel berawalan `= + - @` dinetralkan. Struktur kolom disiapkan agar **dapat disesuaikan dengan format laporan resmi dinas** di tahap berikutnya.

## 7. Matriks Peran & Hak Akses

| Kemampuan | Superadmin | Admin | Petugas | Publik |
|---|:-:|:-:|:-:|:-:|
| Kirim & lacak pengaduan | ✓ | ✓ | ✓ | ✓ |
| Ringkasan dashboard | ✓ | ✓ | – | – |
| Lihat & tindak lanjuti pengaduan | ✓ | ✓ | – | – |
| Unduh laporan CSV (R-01–R-03) | ✓ | ✓ | – | – |
| Unduh log aktivitas (R-04) | ✓ | – | – | – |
| Kelola berita & unggah foto | ✓ | – | – | – |
| Kelola konten halaman | ✓ | – | – | – |
| Kelola statistik | ✓ | – | – | – |
| Kelola pengguna & peran | ✓ | – | – | – |
| Lihat log aktivitas | ✓ | – | – | – |

Superadmin pertama ditentukan oleh email pada secret **ADMIN_EMAIL** (default `admin@dompukab.go.id`); orang tersebut cukup mendaftar di `/sign-up`. Tidak ada kata sandi bawaan.

## 8. Alur Utama

1. **Pengaduan**: Warga → Pengaduan → pilih Anonim/Beridentitas → isi detail → Kirim → nomor tiket tampil (salin) → Lacak.
2. **Tindak lanjut**: Admin login → Pengaduan → buka tiket → ubah status/prioritas + tulis tanggapan → Simpan → pelapor melihat pembaruan di Lacak; aksi tercatat di log.
3. **Publikasi berita**: Superadmin → Berita → Tambah → unggah foto → isi judul/ringkasan/isi → Simpan → tampil di /berita.
4. **Pembaruan profil/kontak**: Superadmin → Konten Halaman → ubah → Simpan → langsung tampil di situs.
5. **Statistik tahunan**: Superadmin → Statistik → pilih tahun → Manual (ketik/isi dari data) atau Otomatis → Simpan.
6. **Pelaporan berkala**: Admin → Laporan CSV → atur periode, filter, kolom, pemisah, kop → Unduh CSV → olah di Excel.
7. **Penambahan petugas**: Petugas daftar di /sign-up → Superadmin → Pengguna → naikkan peran.

## 9. Kebutuhan Non-Fungsional

| Aspek | Ketentuan |
|---|---|
| **Kerahasiaan** | Mode anonim tidak menyimpan identitas; halaman lacak tidak menampilkan kronologi/identitas; data pengaduan hanya untuk admin/superadmin |
| **Keamanan** | Login dikelola (Clerk) dengan verifikasi email; otorisasi per izin di server; tiket acak ±10¹⁵ kombinasi; batas laju: lacak 20×/10 menit per IP + pemutus global, kirim pengaduan 10×/jam per IP; validasi panjang input & tautan bukti (http/https saja); deteksi jenis file dari isi file; perlindungan formula CSV; CORS ketat; audit keamanan sudah dilakukan & temuan diperbaiki |
| **Akuntabilitas** | Log aktivitas untuk setiap perubahan dan unduhan laporan (disimpan permanen); berita dihapus secara soft delete; pengaduan tidak dapat dihapus |
| **Ketersediaan** | Halaman publik tetap tampil dengan teks cadangan bila server konten tidak terjangkau |
| **Kinerja** | Halaman publik dimuat cepat; konten di-cache 5 menit di peramban; gambar dicache 1 hari |
| **Aksesibilitas & UX** | Responsif (ponsel/desktop), kontras tinggi, mode gelap, dua bahasa, desain hangat oranye–teal yang sederhana dan profesional |
| **Zona waktu** | Laporan & periode memakai WITA (Asia/Makassar) |

## 10. Model Data (ringkas)

| Koleksi | Isi utama |
|---|---|
| `complaints` | tiket, mode anonim, identitas (opsional), korban, kategori, kecamatan, tanggal, kronologi, tautan bukti, kebutuhan, status, prioritas, tanggapan, riwayat |
| `news` | judul/ringkasan/isi (ID & EN), kategori, foto, penulis, slug, `is_deleted` |
| `case_statistics` | tahun, sumber (manual/otomatis), total, selesai, rincian kategori & kecamatan |
| `site_content` | beranda, profil, layanan, kontak |
| `files` | metadata foto unggahan (path penyimpanan, tipe, ukuran, pengunggah) |
| `users` | ID akun, peran, email |
| `audit_logs` | waktu, pelaku, peran, aksi, target, keterangan |
| `tracking_logs`, `submission_logs` | catatan pembatasan laju (kedaluwarsa otomatis 30 hari) |

## 11. Teknologi & Integrasi

- **Frontend**: React 19 + TypeScript, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query, Recharts.
- **Backend**: FastAPI (Python), MongoDB.
- **Autentikasi**: Emergent-managed Clerk (email + kata sandi, Google).
- **Penyimpanan file**: Emergent Managed Object Storage (foto berita).
- **Hosting**: Emergent (HTTPS otomatis, domain kustom `aptikaba.my.id`); panduan VPS mandiri tersedia di `/panduan-deploy`.

## 12. Status Implementasi & Pengujian

| Lingkup | Status |
|---|---|
| Situs publik, pengaduan, pelacakan, statistik, berita | Selesai & tayang |
| Perbaikan audit keamanan (SEC-001 s.d. SEC-004 + minor) | Selesai, teruji (24 uji backend + 9 cek browser) |
| Dashboard superadmin (3 peran, konten, berita + foto, statistik manual/otomatis, CSV, pengguna, log) | Selesai di preview, teruji 20/20 (44 uji backend + 11 alur browser), **perlu Deploy ulang agar tayang** |

## 13. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Kebocoran data korban | Akses berbasis peran, lacak tanpa kronologi, opsi anonim, kolom sensitif CSV opsional dengan peringatan |
| Penyalahgunaan formulir (spam) | Batas laju per IP; pertimbangkan CAPTCHA bila volume tinggi |
| Akun superadmin hilang akses | Superadmin terakhir tidak dapat diturunkan; ADMIN_EMAIL dapat diganti lewat Secrets |
| Data contoh tertukar dengan data resmi | Ganti berita/statistik/kontak contoh dengan data resmi sebelum promosi publik |
| Format laporan dinas berubah | Kolom CSV dapat dipilih; struktur siap ditambah template laporan resmi |

## 14. Roadmap (usulan)

1. **Notifikasi** email ke petugas saat ada pengaduan baru & ke pelapor saat status berubah.
2. **Template laporan resmi** (PDF/Word dengan kop dan tanda tangan) sesuai format dinas.
3. **Unggah bukti** foto/dokumen oleh pelapor (terenkripsi, hanya petugas).
4. **Tombol keluar cepat** untuk keselamatan korban.
5. Penugasan pengaduan ke petugas tertentu & tenggat tindak lanjut.
6. Integrasi/ekspor ke SIMFONI-PPA.

## 15. Lampiran — Akses

- Situs: https://aptikaba.my.id
- Login/daftar petugas: https://aptikaba.my.id/sign-in · https://aptikaba.my.id/sign-up
- Dashboard: https://aptikaba.my.id/admin
- Superadmin pertama: daftar dengan email pada secret ADMIN_EMAIL (default `admin@dompukab.go.id`), buat kata sandi sendiri.
