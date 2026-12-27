# Rekap Penjualan per Menu

Web app statis untuk menjumlahkan penjualan beberapa menu dari **Laporan Item Sales** kasir. Semua pemrosesan terjadi di browser, file tidak diunggah ke server.

## Cara pakai

1. Buka situs, pilih file laporan Item Sales (.xls, .xlsx, atau .html).
2. Isi nama grup dan daftar nama menu, satu per baris. Nama harus sama dengan kolom "Nama" di laporan (huruf besar/kecil tidak dibedakan).
3. Centang atau hapus centang "Ikutkan item Open Food".
4. Tekan Hitung. Hasilnya bisa diunduh sebagai CSV.

## Deploy ke Vercel

1. Buat repo baru di GitHub, unggah isi folder ini.
2. Di Vercel, pilih "Add New Project", impor repo tersebut.
3. Framework Preset: Other. Build Command dan Output Directory kosongkan, Output Directory isi `public`.
4. Deploy. Tidak ada server atau environment variable yang perlu disiapkan.

## Catatan

- Laporan per nota (Sales Report dengan kolom "Pisah Bill", "Kode" nota) tidak memuat nama menu dan tidak bisa dipakai.
- Library SheetJS dimuat dari CDN jsDelivr (xlsx 0.18.5).
- Nama menu yang tidak ditemukan di laporan ditampilkan di bawah hasil.
