# SIMRS Modul Kamar Jenazah — RSU Famindrea Medika

Aplikasi web **SIMRS Modul Kamar Jenazah & Pendingin (Chiller)** untuk operasional harian **Rumah Sakit Umum Famindrea Medika**.

> **Asal Nama Rumah Sakit — RSU Famindrea Medika:**  
> Gabungan nama tim: **Fa**ila · **Fa**rel · **Mi**rna · I**ndr**a · An**drea** (**Fa-mi-ndr-ea** → **RSU Famindrea Medika**).

---

## Fitur Utama

1. **Laman Login & Keamanan 6 Role (RBAC)**
   - Pilihan 6 peran petugas dengan verifikasi **username & password** terenkripsi **SHA-256** (*salted digest* + *constant-time comparison*).
   - **Proteksi Anti Brute-Force:** Akun login terkunci otomatis selama 30 detik setelah 5 kali percobaan gagal berturut-turut.
   - **Dashboard & Menu Khusus per Role:** Setiap role hanya melihat dashboard, KPI, dan menu operasional sesuai kewenangannya.
2. **Peta Visual 3D Statis (POV Atas) — 10 Bed & 4 Unit Chiller Pendingin**
   - Tampilan 3D dikunci pada sudut pandang atas (*Top-Angled Overview*) tanpa geser/zoom manual agar mudah dan konsisten dibaca petugas.
   - Mencakup **10 Bed Jenazah (`B01`–`B10`)** dan **4 Kompartemen Chiller Pendingin (`CH01`–`CH04`, suhu 1.8°C–2.1°C)** beserta zona Pemulasaraan & Pos Petugas.
   - **Animasi Motion Interaktif saat Diklik:** Fokus kamera otomatis, gelombang *ripple* lantai, ranjang bergeser keluar dengan efek *spring*, serta pintu kompartemen Chiller yang terbuka dengan baki pendingin bergeser keluar sebelum menampilkan pop-up detail.
   - Tersedia toggle ke **Grid Kartu 2D**.
3. **Alur Operasional Lengkap & Kunci Validasi Kasir**
   - Order pemindahan dari Perawat Ruangan (IGD/ICU/Rawat Inap) & penerimaan langsung (termasuk kiriman luar RS).
   - Penanda **Penyakit Menular / Infeksius** & pencatatan barang bawaan.
   - Checklist 5 tindakan pemulasaraan + tarif Chiller otomatis.
   - **Kunci Validasi Kasir:** **Surat Jalan Jenazah** dan **Serah Terima Pulang** terkunci sampai Kasir memvalidasi pembayaran (*Lunas / BPJS-Asuransi / Gratis*).
   - Cetak/PDF A4 rapi untuk **Surat Keterangan Kematian** dan **Berita Acara Serah Terima / Surat Jalan Jenazah** berkop resmi **RSU Famindrea Medika**.

---

## Akun Login Demo (6 Role)

| Role | Nama Petugas | Username | Password | Dashboard & Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Petugas Kamar Jenazah** | Andrea Saputra | `andrea.kmj` | `Kmj#2026` | Peta 3D/2D 10 Bed & 4 Chiller, Penerimaan, Pemulasaraan, Serah Terima |
| **Dokter (DPJP / Forensik)** | dr. Aditya Pratama, Sp.PD | `dr.aditya` | `Dokter#2026` | Dashboard Antrean SKK, Pengisian Diagnosa & Visum, Persetujuan SKK |
| **Admin Kamar Jenazah** | Mirna Safitri, A.Md.RMIK | `mirna.adm` | `Admin#2026` | Dashboard Verifikasi KTP/KK, Jadwal Ambulans, Cetak SKK & Surat Jalan |
| **Kepala Instalasi** | Indra Kusuma, S.KM, M.Kes | `indra.spv` | `Kepala#2026` | Akses Penuh, Monitoring Suhu Chiller, Audit Log, Koreksi Data Input |
| **Perawat Ruangan** | Ns. Faila Lestari, S.Kep | `ns.faila` | `Perawat#2026` | Dashboard Kapasitas Bed & Chiller, Kirim Order Pemindahan, Lacak Status |
| **Kasir (Billing)** | Farel Pratama, S.E | `farel.kasir` | `Kasir#2026` | Dashboard Antrean Billing, Rincian Biaya, Validasi Lunas / BPJS / Gratis |

---

## Flowchart Alur Sistem

### 1. Flowchart Autentikasi Login & Routing Dashboard 6 Role

```mermaid
flowchart TD
    A["Buka Aplikasi SIMRS Kamar Jenazah"] --> B{"Sesi Login Aktif?"}
    B -- "Tidak" --> C["Tampil Laman Login RSU Famindrea Medika"]
    C --> D["Pilih 1 dari 6 Role & Input Username + Password"]
    D --> E{"Verifikasi SHA-256 Valid?"}
    E -- "Gagal" --> F{"Gagal >= 5 Kali?"}
    F -- "Ya" --> G["Kunci Akses 30 Detik (Proteksi Brute-Force)"]
    G --> C
    F -- "Belum" --> H["Tampilkan Pesan Error & Sisa Percobaan"]
    H --> C
    E -- "Berhasil" --> I["Buat Sesi Aman & Catat Log Login"]
    B -- "Ya" --> I
    I --> J{"Arahkan Berdasarkan Role"}
    J -- "Petugas KMJ" --> R1["Dashboard Operasional 10 Bed & 4 Chiller"]
    J -- "Dokter DPJP" --> R2["Dashboard Medis & Antrean Persetujuan SKK"]
    J -- "Admin KMJ" --> R3["Dashboard Verifikasi KTP/KK, Ambulans & Cetak"]
    J -- "Kepala Instalasi" --> R4["Dashboard Supervisi, Monitoring Suhu & Koreksi Data"]
    J -- "Perawat Ruangan" --> R5["Dashboard Order Pemindahan & Pantau Kapasitas"]
    J -- "Kasir Billing" --> R6["Dashboard Antrean Tagihan & Validasi Pembayaran"]
```

---

### 2. Flowchart Alur Operasional End-to-End Kamar Jenazah (Bed & Chiller)

```mermaid
flowchart TD
    S1["Pasien Meninggal di IGD / ICU / Rawat Inap"] --> S2["Perawat Ruangan Kirim Order Pemindahan"]
    S1B["Jenazah Kiriman Luar RS / Titipan"] --> S3
    S2 --> S3["Petugas KMJ Terima Jenazah + Catat Barang Bawaan & Status Infeksius"]

    S3 --> S4{"Pilih Unit Penyimpanan"}
    S4 -- "Pemulasaraan / Segera Pulang" --> S5["Tempatkan di Bed Kosong (B01 - B10)"]
    S4 -- "Tunggu Keluarga / Pengawetan Dingin" --> S6["Tempatkan di Chiller Pendingin (CH01 - CH04, 2°C)"]

    S5 --> S7["Peta 3D POV Atas & Grid 2D Terupdate Otomatis"]
    S6 --> S7

    S7 --> P1["Petugas KMJ: Checklist Tindakan Pemulasaraan (Hitung Biaya Otomatis)"]
    S7 --> P2["Dokter DPJP/Forensik: Isi Penyebab Kematian, Visum & Setujui SKK"]
    S7 --> P3["Admin KMJ: Verifikasi KTP/KK Keluarga & Atur Jadwal Ambulans"]

    P1 --> K1["Kasir Menerima Total Rincian Biaya Pemulasaraan & Chiller"]
    P2 --> DOC1["Cetak / PDF Surat Keterangan Kematian (SKK)"]
    P3 --> GATE

    K1 --> K2{"Kasir Klik Validasi (Lunas / BPJS / Gratis)?"}
    K2 -- "Belum Validasi" --> LOCK["Surat Jalan & Serah Terima TERKUNCI"]
    LOCK --> K2
    K2 -- "Sudah Divalidasi" --> GATE["Kunci Terbuka: Cetak Berita Acara & Surat Jalan Jenazah"]

    GATE --> END1["Petugas KMJ Catat Serah Terima Pulang ke Keluarga"]
    END1 --> END2["Bed / Chiller Kembali Berstatus Kosong & Tercatat di Laporan Ringkas"]
```

---

### 3. Sequence Diagram Koordinasi Antar 6 Role

```mermaid
sequenceDiagram
    actor Perawat as Perawat Ruangan
    actor Petugas as Petugas KMJ
    actor Dokter as Dokter DPJP
    actor Admin as Admin KMJ
    actor Kasir as Kasir Billing
    actor Kepala as Kepala Instalasi

    Perawat->>Petugas: Kirim Order Pemindahan (IGD/ICU/RI + Infeksius + Barang)
    Petugas->>Petugas: Terima & Tempatkan ke Bed (B01-B10) atau Chiller (CH01-CH04)
    Petugas-->>Perawat: Status Order terupdate (Sudah Masuk Unit)
    Petugas->>Petugas: Checklist Tindakan Pemulasaraan (Total Biaya Otomatis)
    Dokter->>Admin: Isi Penyebab Kematian, Visum & Setujui Surat Keterangan Kematian
    Admin->>Admin: Verifikasi KTP/KK Keluarga & Atur Jadwal Ambulans
    Note over Admin,Kasir: Surat Jalan masih TERKUNCI sebelum Validasi Kasir
    Kasir->>Admin: Klik Validasi Lunas / Jaminan BPJS / Gratis
    Admin->>Petugas: Cetak Surat Keterangan Kematian & Surat Jalan Jenazah (A4/PDF)
    Petugas->>Petugas: Selesaikan Serah Terima Pulang (Unit Kembali Kosong)
    Kepala-->>Petugas: Pantau Okupansi 3D, Suhu Chiller, Audit Log & Koreksi Data
```

---

## Cara Menjalankan Aplikasi

```bash
# 1. Install dependensi
npm install

# 2. Jalankan server pengembangan (akses di http://localhost:5173)
npm run dev

# 3. Build produksi & cek TypeScript
npm run build
```

---

## Teknologi yang Digunakan

- **React 18 + TypeScript + Vite**
- **Tailwind CSS v4** dengan skema warna Indigo/Violet & font **Poppins** (`@fontsource/poppins`)
- **Three.js** untuk visualisasi 3D statis POV atas (10 Bed + 4 Chiller + animasi klik interaktif)
- **Lucide React** untuk ikon medis & operasional
