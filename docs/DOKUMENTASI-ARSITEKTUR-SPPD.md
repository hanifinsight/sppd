# Dokumentasi Struktur Aplikasi SPPD

**Repositori:** `hanifinsight/sppd`  
**Branch yang diperiksa:** `main`  
**Tanggal dokumentasi:** 15 Desember 2026  
**Status dokumen:** Ringkasan arsitektur berdasarkan source code yang tersedia di repositori dan keputusan bisnis yang tercatat selama pengembangan. Bagian yang belum dapat diverifikasi langsung ditandai sebagai catatan.

---

## 1. Gambaran Umum

Aplikasi SPPD digunakan untuk mengelola proses perjalanan dinas perangkat daerah, mulai dari master data, pengajuan perjalanan, pemeriksaan ketersediaan pegawai, validasi anggaran, penerbitan Surat Perintah (SP) dan Surat Perjalanan Dinas (SPPD), sampai pengarsipan dokumen dan pelaporan.

Arsitektur utama:

- **Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS.
- **Backend dan database:** Supabase (PostgreSQL, Auth, Row Level Security/RLS, RPC, Edge Functions, Storage).
- **Hosting frontend:** Vercel (sesuai konfigurasi/proyek pengembangan).
- **Repositori sumber:** GitHub `hanifinsight/sppd`.

> Catatan penting: README pada branch yang diperiksa menyebut frontend sebagai tahap kerangka/integrasi bertahap dan menyatakan angka dashboard masih contoh UI. Karena itu, keberadaan halaman atau komponen di source code tidak otomatis membuktikan seluruh alur sudah aktif di deployment. Status database dan deployment perlu diverifikasi terhadap proyek Supabase/Vercel yang sedang digunakan.

## 2. Struktur Menu dan Modul

### A. Dashboard
Ringkasan aktivitas aplikasi dan pintasan ke modul. Angka yang tampil harus dibedakan antara data live dan data contoh; README repositori menyatakan dashboard pada tahap kerangka masih menggunakan data contoh.

### B. Perjalanan Dinas
Route: `/perjalanan`

Fungsi utama:
- Menampilkan daftar perjalanan dengan pencarian dan filter status.
- Membuat, melihat, dan mengubah draf perjalanan.
- Memilih subkegiatan dan rekening anggaran.
- Menentukan jenis perjalanan: dalam kota atau luar kota.
- Mengisi undangan, tanggal acara, lokasi, maksud perjalanan, tempat berangkat/tujuan, provinsi tujuan, tanggal berangkat/kembali, dan alat angkut.
- Memilih peserta dan pengikut.
- Mengisi komponen biaya seperti BBM, tol, dan penginapan.
- Melakukan validasi dan pratinjau perhitungan biaya sebelum penerbitan.
- Menerbitkan dokumen dan membatalkan perjalanan sesuai hak akses.

Status perjalanan yang digunakan pada antarmuka/data: `draft`, `published`, dan `cancelled`.

Pemeriksaan ketersediaan pegawai dilakukan melalui RPC `sppd_cek_ketersediaan_pegawai`. Sistem memeriksa benturan tanggal dengan perjalanan lain dan mengecualikan perjalanan yang dibatalkan.

### C. Smart SPPD
Route: `/perjalanan/smart`

Tersedia sebagai alur/halaman Smart SPPD. Pemilihan moda/kategori kendaraan dan komponen perjalanan pernah dikembangkan pada pratinjau. **Integrasi penuh kategori kendaraan ke dokumen SP/SPPD belum terkonfirmasi selesai** dalam catatan pengembangan; jangan menganggapnya sebagai fitur produksi sebelum diuji.

### D. Dokumen
Route: `/dokumen`

Fungsi:
- Daftar dokumen SP dan SPPD dari perjalanan yang telah diterbitkan.
- Menampilkan nomor dan tanggal terbit.
- Menampilkan identitas penandatangan/PPK berdasarkan snapshot dokumen.
- Menampilkan peserta dan ringkasan biaya.
- Menampilkan arsip dokumen beserta jenis, format, lokasi file, versi, status, dan waktu unggah.
- Menjadi pintu menuju halaman cetak dokumen.

Route cetak: `/dokumen/cetak/[type]/[documentId]`

Jenis dokumen yang menjadi bagian alur cetak/arsip meliputi SP, SPPD, dan dokumen penerimaan/kwitansi sesuai implementasi yang tersedia. Tata letak cetak memiliki CSS khusus dan aksi cetak tersendiri.

### E. Anggaran
Route: `/anggaran`  
Riwayat mutasi: `/anggaran/riwayat`

Fungsi:
- Mengelola subkegiatan/kegiatan dan tahun anggaran.
- Mengelola rekening belanja.
- Menghubungkan subkegiatan dengan rekening anggaran.
- Menetapkan pagu awal.
- Menampilkan pagu setelah mutasi, komitmen aktif, dan pagu tersedia.
- Menampilkan riwayat perubahan pagu agar perubahan dapat ditelusuri.
- Menampilkan/menautkan PPTK terhadap subkegiatan.

Ringkasan anggaran dibaca dari view `v_ringkasan_anggaran`. Perubahan anggaran mengikuti prinsip pencatatan riwayat dan tidak boleh mengubah komitmen perjalanan secara sembarangan.

### F. Master Data
- **Bagian/Unit:** `/master/bagian`
- **Pegawai:** `/pegawai`
- **Master pangkat/golongan:** dibaca dari `master_pangkat_golongan`.
- **Master jabatan:** dibaca dari `master_jabatan`.

Data pegawai memuat antara lain NIP, nama, bagian, status kepegawaian, pangkat/golongan, jabatan, instansi, status aktif, dan nomenklatur jabatan.

### G. Pengguna dan Hak Akses
Route: `/pengguna`

Fungsi:
- Mengelola akun pengguna.
- Menghubungkan akun operator dengan data pegawai.
- Menetapkan peran akun.
- Mengaktifkan/menonaktifkan akun.
- Menetapkan kegiatan/subkegiatan yang boleh dikelola operator.
- Mengatur kewajiban mengganti kata sandi pada login berikutnya.

### H. Pengaturan Pejabat
Route: `/pengaturan`

Digunakan untuk pengelolaan pejabat/pengelola kegiatan dan pejabat penandatangan sesuai kewenangan. Identitas pejabat yang sudah tercantum pada dokumen terbit disimpan sebagai snapshot agar perubahan master pejabat tidak mengubah dokumen historis.

### I. Laporan
Route: `/laporan`

Modul laporan untuk rekap perjalanan dan informasi pendukung administrasi. Rincian jenis laporan dan kesesuaian hasilnya tetap perlu diuji dengan data produksi.

## 3. Peran Pengguna dan Pembatasan Akses

Peran aplikasi yang teridentifikasi:

1. **Admin Global**
   - Mengelola master bagian dan pegawai.
   - Mengelola akun dan penugasan operator.
   - Mengelola kegiatan, rekening, anggaran, dan pejabat pengelola sesuai kewenangannya.
   - Memiliki cakupan administrasi lintas bagian.

2. **Operator**
   - Mengelola proses perjalanan dinas sesuai bagian/kegiatan yang ditugaskan.
   - Mengakses data perjalanan, dokumen, dan fungsi operasional sesuai haknya.
   - Tidak memperoleh kewenangan administrasi global hanya karena dapat mengakses aplikasi.

Otorisasi dilakukan di sisi server dan database. Aplikasi membaca profil dari `user_akun`, memeriksa status aktif, peran, relasi pegawai, serta penugasan kegiatan. RLS menjadi lapisan pembatasan data di PostgreSQL. Jangan mengandalkan penyembunyian menu di frontend sebagai satu-satunya pengamanan.

## 4. Alur Bisnis Perjalanan Dinas

1. Admin menyiapkan master bagian, pegawai, pejabat, subkegiatan, rekening, pagu, dan tarif.
2. Operator membuka menu Perjalanan dan membuat pengajuan/draf.
3. Operator memilih subkegiatan dan rekening anggaran yang sesuai.
4. Operator mengisi informasi perjalanan, tanggal acara, tanggal berangkat/kembali, tujuan, moda angkutan, peserta, pengikut, serta biaya.
5. Sistem memeriksa kelengkapan data, kecocokan tahun anggaran, ketersediaan tarif, dan potensi benturan jadwal peserta.
6. Sistem menampilkan pratinjau biaya per peserta dan total biaya. Pratinjau tidak boleh mengurangi pagu atau membuat komitmen anggaran.
7. Setelah data dinyatakan valid, pejabat berwenang menerbitkan SP dan SPPD melalui proses penerbitan yang tervalidasi.
8. Pada penerbitan, sistem menghitung uang harian dan biaya terkait, membuat dokumen, menyimpan snapshot identitas pejabat/peserta, serta mencatat komitmen anggaran secara atomik.
9. Dokumen dapat dicetak dan arsip file dapat dikelola.
10. Jika perjalanan dibatalkan melalui prosedur yang sah, status perjalanan berubah dan komitmen anggaran dilepas sesuai mekanisme pembatalan.

## 5. Aturan Bisnis yang Telah Disepakati

### 5.1 Tahun anggaran
- Tahun anggaran perjalanan harus konsisten dengan tahun subkegiatan/rekening yang digunakan.
- Perjalanan tahun 2027 tidak boleh membebani alokasi tahun 2026.
- Pemilihan tanggal tidak boleh diam-diam mengosongkan pilihan subkegiatan. Ketidaksesuaian tahun harus ditampilkan sebagai validasi yang jelas.

### 5.2 Pemilihan peserta
Urutan peserta pada SP/SPPD:
1. Pangkat/golongan tertinggi.
2. Jika setara, TMT PNS paling awal.
3. Jika masih setara, usia paling tua.

Sistem juga memeriksa ketersediaan peserta terhadap rentang tanggal perjalanan lain. Peserta yang sedang memiliki perjalanan aktif pada rentang yang bertabrakan tidak boleh dipilih tanpa penyelesaian konflik.

### 5.3 Penandatangan SP
- Untuk SP yang bukan ditandatangani Sekda, format jabatan menggunakan **“a.n. Sekretaris Daerah”** sesuai ketentuan yang disepakati.
- Pejabat Eselon II mengikuti format khusus: nama ditampilkan tebal dan baris gelar/jabatan/NIP/pangkat mengikuti aturan tampilan yang telah disepakati (tanpa menampilkan rincian yang memang dikecualikan).
- Pejabat yang menjadi peserta pada perjalanan yang sama tidak dipilih sebagai penandatangan, kecuali pengecualian aturan untuk pejabat Eselon II yang sudah disepakati dan tetap harus diuji pada penerbitan.

### 5.4 Tanggal dokumen
- Tanggal SP, SPPD, dan penerimaan diatur pada proses penerbitan.
- Ketiga tanggal tersebut dapat diatur secara independen.
- Tanggal dokumen tetap dapat diperbaiki setelah kegiatan melalui fungsi database yang memeriksa izin; jangan melakukan update langsung yang melewati aturan akses.

### 5.5 Uang harian dan biaya
- Tarif uang harian mengikuti kelompok pegawai dan kategori perjalanan/lokasi.
- Untuk perjalanan dalam kota digunakan tarif domestik/dalam kota yang sesuai, bukan tarif luar kota.
- Tarif yang dipakai pada transaksi disimpan sebagai snapshot agar perubahan tarif master tidak mengubah transaksi historis.
- Komponen biaya lain mencakup BBM, tol, dan penginapan; biaya tersebut harus masuk ke pratinjau dan total biaya.
- Kategori provinsi tujuan harus berkaitan dengan kategori tarif UH yang berlaku.

### 5.6 Anggaran dan pembatalan
- Pratinjau biaya tidak membuat komitmen.
- Penerbitan SP/SPPD dan pencatatan komitmen anggaran harus berlangsung secara atomik.
- Pembatalan harus melalui fungsi yang memvalidasi hak akses dan melepaskan komitmen terkait.
- Mutasi pagu memiliki jejak riwayat; pengelolaan mutasi dibatasi untuk Admin.
- Penulisan transaksi anggaran langsung dari klien dibatasi; gunakan fungsi database yang disediakan.

## 6. Struktur Data dan Relasi Konseptual

Nama tabel berikut terkonfirmasi dipakai oleh source code atau catatan implementasi. Daftar ini **bukan pengganti skema lengkap PostgreSQL**; beberapa tabel pendukung dan kolom detail perlu dicocokkan dengan database aktif.

| Area | Tabel/view yang teridentifikasi | Kegunaan |
|---|---|---|
| Akun | `user_akun` | Profil akun, role, status aktif, relasi pegawai |
| Organisasi | `bagian` | Master bagian/unit |
| Pegawai | `pegawai` | Identitas dan data kepegawaian |
| Referensi pegawai | `master_pangkat_golongan`, `master_jabatan` | Referensi pangkat/golongan dan jabatan |
| Kegiatan | `kegiatan` | Subkegiatan dan tahun anggaran |
| Rekening | `rekening_belanja` | Kode dan nama rekening belanja |
| Anggaran | `anggaran`, `v_ringkasan_anggaran` | Pagu, mutasi, komitmen, pagu tersedia |
| Penugasan akun | `operator_kegiatan` | Relasi operator dengan kegiatan |
| Pejabat | `pejabat_pengelola`, `pejabat_pengelola_kegiatan` | Penugasan pejabat/pengelola kegiatan |
| Perjalanan | `perjalanan_dinas` | Data pokok pengajuan/perjalanan |
| Peserta | `perjalanan_peserta` | Peserta dan snapshot identitas |
| Biaya peserta | `perjalanan_biaya_peserta` | Hari, tarif snapshot, total UH |
| Biaya lain | `perjalanan_biaya_lain` | BBM, tol, penginapan, dan biaya lainnya |
| Dokumen | `dokumen_sp`, `dokumen_sppd` | Nomor, tanggal terbit, snapshot pejabat |
| Arsip | `arsip_dokumen` | Metadata file, versi, format, status |

Catatan implementasi terdahulu menyebut rancangan database sebanyak 21 tabel, tarif UH 2026 sebanyak 102 entri, serta penerapan RLS pada 20 tabel dengan 37 policy. Angka tersebut adalah catatan hasil implementasi sebelumnya dan perlu diverifikasi kembali pada database aktif sebelum dijadikan inventaris skema final.

### Relasi konseptual utama

- `bagian` → `pegawai`
- `bagian` → `kegiatan`
- `kegiatan` → `anggaran` → `rekening_belanja`
- `user_akun` → `pegawai` (untuk akun operator)
- `user_akun` → `operator_kegiatan` → `kegiatan`
- `perjalanan_dinas` → `perjalanan_peserta`
- `perjalanan_peserta` → `perjalanan_biaya_peserta`
- `perjalanan_dinas` → `perjalanan_biaya_lain`
- `perjalanan_dinas` → `dokumen_sp` dan `dokumen_sppd`
- `perjalanan_dinas` → `arsip_dokumen`

## 7. Fungsi Database dan Integrasi

Fungsi/RPC yang teridentifikasi:
- `sppd_cek_ketersediaan_pegawai`: memeriksa benturan jadwal pegawai.
- Fungsi validasi/pratinjau draf dan perhitungan biaya: memvalidasi data dan menghitung UH serta komponen biaya tanpa komitmen anggaran.
- Fungsi penerbitan SP/SPPD: memvalidasi dan memproses penerbitan serta komitmen anggaran dalam satu transaksi.
- Fungsi pembatalan perjalanan: membatalkan perjalanan dan melepas komitmen anggaran secara terkendali.
- Fungsi perubahan tanggal dokumen: mengubah tanggal melalui pemeriksaan izin.
- Edge Function `username-login`: bagian dari alur login berbasis username yang telah ditetapkan pada rancangan autentikasi.
- Edge Function `admin-operator-management`: pengelolaan administrasi akun operator.

Nama fungsi validasi/penerbitan lain perlu diambil dari skema Supabase aktif; nama tidak ditebak dalam dokumen ini.

## 8. Keamanan dan Arsip

- Supabase Auth mengelola sesi autentikasi.
- Pemeriksaan profil/role dilakukan di server.
- RLS membatasi akses baca/tulis berdasarkan peran dan penugasan.
- Service-role key tidak boleh ditempatkan pada kode browser atau variabel publik.
- Penulisan transaksi kritis dilakukan melalui RPC/fungsi database, bukan update tabel bebas dari browser.
- Catatan implementasi sebelumnya menyebut bucket Storage privat `sppd-arsip`, untuk PDF/DOCX dengan batas file 20 MB dan akses berdasarkan hak atas perjalanan.
- Metadata arsip menyimpan jenis dokumen, format, path file, nomor, tanggal, versi, dan status.
- Snapshot identitas pejabat/peserta menjaga konsistensi dokumen historis.

## 9. Struktur Source Code yang Terlihat

```text
src/
  app/
    dashboard/
    perjalanan/
      baru/
      smart/
    dokumen/
      cetak/[type]/[documentId]/
    anggaran/
      riwayat/
    master/bagian/
    pegawai/
    pengguna/
    pengaturan/
    laporan/
    login/
    auth/signout/
  components/
    admin-shell.tsx
    perjalanan-shell.tsx
  lib/supabase/
    client.ts
    server.ts
supabase/
  functions/
    admin-operator-management/
  migrations/
migrations/
```

Root juga memuat konfigurasi Next.js, TypeScript, Tailwind, middleware autentikasi, dan workflow build GitHub Actions.

## 10. Riwayat Perubahan Penting yang Tercatat

Migration yang tampak pada repositori mencakup:
- Nomor SP/SPPD opsional.
- Penugasan multi-kegiatan untuk Staf Admin.
- Kategori rekening belanja.
- Pencegahan perjalanan pegawai yang bertabrakan.
- Lookup ketersediaan pegawai.
- Perubahan biaya penginapan pada perjalanan terbit dan penambahan penginapan ke pratinjau.
- Aturan penandatangan SP dan validasi self-sign.
- Tanggal penerimaan dan pemisahan tanggal SP/SPPD/penerimaan.
- Perubahan tanggal dokumen terbit melalui RPC.
- Tarif domestik untuk perjalanan dalam kota.
- Penggunaan rekening anggaran sebagai dasar tarif perjalanan.
- Sinkronisasi jenis perjalanan dari rekening anggaran.
- Validasi tahun fiskal perjalanan.
- Direktori peserta lintas bagian untuk SPPD.
- Pengelolaan biaya penginapan pada draf.

Migration pembatalan perjalanan juga tercatat pada folder `migrations/`.

## 11. Hal yang Perlu Diverifikasi Sebelum Menyebut Aplikasi 100% Siap Produksi

1. Pastikan branch dan deployment Vercel yang aktif benar-benar menggunakan source code terbaru.
2. Cocokkan seluruh migration yang telah dijalankan dengan migration yang tersimpan di repository.
3. Audit 21 tabel, seluruh foreign key, trigger, view, RPC, dan RLS policy pada Supabase aktif.
4. Pastikan hardening fungsi `SECURITY DEFINER` sudah selesai. Catatan terdahulu menyebut migration hardening nomor 014 masih pending pada saat itu.
5. Uji login Admin Global dan Operator menggunakan akun nyata.
6. Uji hak akses lintas bagian dan lintas subkegiatan.
7. Uji draf → validasi → pratinjau → penerbitan → cetak → arsip → pembatalan.
8. Uji komitmen dan pelepasan anggaran, termasuk pagu tidak cukup dan pembatalan.
9. Uji tahun anggaran 2026/2027 dan perubahan tanggal dokumen setelah kegiatan.
10. Uji urutan peserta, aturan penandatangan, serta tata letak cetak SP, SPPD, dan dokumen penerimaan.
11. Uji Smart SPPD dan pastikan fitur kendaraan benar-benar tersambung ke data/dokumen jika akan dinyatakan aktif.
12. Pastikan angka dashboard berasal dari database, bukan data contoh.

## 12. Kesimpulan

SPPD dirancang sebagai sistem administrasi perjalanan dinas yang menghubungkan data kepegawaian, struktur organisasi, subkegiatan, rekening dan pagu, pengajuan perjalanan, tarif uang harian, penerbitan dokumen, serta arsip. Pengamanan utama ditempatkan pada server dan database melalui autentikasi, RLS, serta fungsi transaksi.

Dokumen ini menjadi peta awal untuk pemeliharaan dan pengembangan. Untuk menjadi dokumentasi teknis final, inventaris skema Supabase aktif dan pengujian end-to-end harus disandingkan dengan source code deployment yang benar-benar berjalan.
