Buatkan aplikasi web **SIMRS Modul Kamar Jenazah** yang praktis, rapi, dan fokus pada fitur-fitur inti yang wajib ada di operasional rumah sakit sehari-hari. Gunakan bahasa Indonesia yang umum, jelas, dan mudah dipahami petugas rumah sakit (hindari istilah teknis yang terlalu rumit).

### 1. Desain Sistem, Tipografi, Color Palette & UI/UX
- **Tipografi:** Gunakan font **Poppins** di seluruh tampilan aplikasi (judul, menu, tabel, status, dan dokumen).
- **Color Palette (Skema Warna Indigo/Violet):**
  Gunakan palet warna berikut (menggantikan warna hijau pada referensi tata letak):
  - **Primary Dark (`#17172B`):** Teks utama dan sidebar/header gelap.
  - **Secondary Dark (`#34346A`):** Tombol aksi utama (*primary button*) dan header tabel.
  - **Medium Indigo (`#6565A8`):** Tombol sekunder, ikon aktif, dan *hover state*.
  - **Soft Periwinkle (`#A5A5DF`):** Garis tepi (*border*) kartu dan aksen ringan.
  - **Pale Lavender (`#D7D5FF`):** Latar belakang label status (*badge*) dan sorotan kartu.
  - **Background (`#F5F2FF`) & Card (`#FFFFFF`):** `#F5F2FF` untuk latar belakang halaman dan `#FFFFFF` untuk setiap kartu konten.
- **Gaya Tampilan UI/UX:**
  - Mengikuti gaya referensi UI medis yang bersih, modern, lapang, dengan kartu bersudut membulat (*rounded-2xl*), tombol berbentuk kapsul (*pill button*), dan kartu ringkasan angka di bagian atas (*Dashboard*).
- **Pindah Role Cepat (1-Klik):** Sediakan tombol pilihan role di bagian atas layar agar mudah menguji tampilan masing-masing petugas.

---

### 2. Fitur Utama & Keterbaruan (Wajib Ada, Tidak Berlebihan)

#### A. Fitur Keterbaruan: Peta Visual 10 Bed / Loker Jenazah Interaktif
- Tampilkan visualisasi **10 Bed / Loker Penyimpanan Jenazah** (Bed 01 sampai Bed 10) dalam bentuk kartu grid yang jelas.
- Setiap kotak bed langsung menampilkan tulisan statusnya: **"Terisi"** (beserta nama jenazah & jam masuk) atau **"Kosong / Tersedia"**.
- **Interaktif saat diklik:** Jika salah satu bed yang terisi diklik/dipencet, akan muncul tampilan detail/pop-up berisi data lengkap jenazah di bed tersebut (Nama, No. RM, Umur, Asal Ruangan, Jam Meninggal, Status Infeksius/Non-Infeksius, Tindakan yang sudah dilakukan, serta tombol aksi cepat seperti *Pindah Bed* atau *Serah Terima Pulang*). Jika bed kosong diklik, muncul opsi untuk langsung memasukkan jenazah baru ke bed tersebut.

#### B. Fitur Pokok Operasional Kamar Jenazah
1. **Penerimaan Jenazah (Dari Ruangan / Luar RS):**
   - Form singkat untuk menerima jenazah dari IGD, Rawat Inap, ICU, atau kiriman luar, lengkap dengan penanda status **Penyakit Menular / Non-Menular** dan pencatatan barang bawaan.
2. **Tindakan Pemulasaraan & Biaya:**
   - Checklist tindakan dasar (memandikan, mengkafani/merias, pengawetan/formalin, penyediaan peti mati, dan ambulans) yang otomatis menghitung total biaya.
3. **Dokumen Wajib (Surat Kematian & Surat Jalan):**
   - Pembuatan dan cetak rapi (format siap print/PDF) untuk **Surat Keterangan Kematian** dan **Berita Acara Serah Terima / Surat Jalan Jenazah**.
4. **Validasi Pembayaran Kasir:**
   - Kunci sederhana: **Surat Jalan Jenazah baru bisa dicetak setelah Kasir menekan tombol "Validasi Lunas / Jaminan"**.
5. **Laporan Ringkas:**
   - Rekap jumlah jenazah masuk, keluar, dan sisa bed yang tersedia hari ini.

---

### 3. Pembagian 6 Role (Sederhana & Sesuai Tugas Pokok)
1. **Petugas Kamar Jenazah:** Menerima jenazah masuk, menempatkan ke salah satu dari **10 Bed**, mencentang tindakan pemulasaraan, dan mencatat serah terima pulang.
2. **Dokter (DPJP / Forensik):** Melihat data pasien meninggal dan mengisi/menyetujui **Surat Keterangan Kematian** (serta catatan pemeriksaan luar/visum jika diperlukan).
3. **Admin Kamar Jenazah:** Memverifikasi KTP/KK keluarga pengambil, mengatur jadwal ambulans, dan mencetak **Surat Keterangan Kematian** serta **Surat Jalan Jenazah** (setelah divalidasi kasir).
4. **Kepala Instalasi (Supervisor):** Melihat ringkasan dashboard harian, memantau okupansi 10 bed, dan mengoreksi data jika ada salah input petugas.
5. **Perawat Ruangan (IGD / Rawat Inap / ICU):** Mengirim permintaan (*order*) pemindahan pasien meninggal ke kamar jenazah dan memantau apakah jenazah sudah masuk ke bed.
6. **Kasir (Billing):** Melihat rincian biaya pemulasaraan & peti/ambulans, lalu klik tombol validasi pembayaran (*Lunas / BPJS-Asuransi / Gratis*) agar Surat Jalan bisa dicetak.

---

### 4. Data Contoh (Dummy Data)
Isi otomatis **4 dari 10 bed** dengan data jenazah contoh (misalnya: Bed 01 dan Bed 02 terisi pasien dari ICU & IGD, Bed 04 terisi kasus penyakit menular, dan Bed 07 siap pulang menunggu validasi kasir), sementara **6 bed lainnya berstatus Kosong** agar fitur klik bed dan alur kerjanya langsung bisa dicoba.