import type { Item, Regulation } from './types';

export const initialItems: Item[] = [
  {
    id: 1,
    nama_barang: "Laptop Kantor",
    kode_barang_108: "1.3.2.19.01.01.001",
    nibar: "11.10.00.21.01.23.0002",
    kode_lokasi: "11.10.00.21.01.08",
    nama_lokasi: "Sekretariat Diskominfo – Subbag Umum",
    spesifikasi: "Laptop 14 inch, Core i5, 16GB RAM, 512GB SSD.",
    tanggal_perolehan: "2023-05-20",
    tahun_perolehan: 2023,
    foto_url: "https://picsum.photos/seed/laptop/400/300",
    qr_payload: "11.10.00.21.01.23.0002|1.3.2.19.01.01.001|11.10.00.21.01.08|2023|0002",
    
    // Detailed codification fields derived from NIBAR
    kode_status_kepemilikan: "11",
    kode_intrakomptabel: "Intrakomptabel",
    kode_provinsi: "10",
    kode_kabupaten_kota: "00",
    kode_organisasi: "21.01",
    nomor_urut_pendaftaran: "0002",
    
    // New procurement fields
    nomor_seri: "SN-JABAR-2023-987654",
    nomor_dokumen_pengadaan: "SPK/001/KOMINFO/V/2023",

    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),

    // KIBAR fields
    kelompok_aset: "Peralatan dan Mesin",
    merk_tipe: "Laptop 14 inch",
    kondisi: "Baik",
  },
];

export const initialRegulations: Regulation[] = [
  {
    id: 1,
    title: "Kodefikasi, dan Pelaporan Barang Milik Daerah",
    fileName: "Permendagri_108_2016.pdf",
    number: "108/2016",
    type: "Permendagri",
    year: 2016,
    scope: "kode_barang",
    article: "Lampiran",
    excerpt: "Menetapkan sistem kodefikasi barang milik daerah yang terdiri dari 7 level untuk memastikan keseragaman dalam pengelolaan aset.",
    notes: "Dipakai sebagai dasar struktur kode barang 7 level.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    title: "Pembukuan, Inventarisasi, dan Pelaporan BMD",
    fileName: "Permendagri_47_2021.pdf",
    number: "47/2021",
    type: "Permendagri",
    year: 2021,
    scope: "pembukuan",
    article: "Pasal 10",
    excerpt: "Setiap barang milik daerah wajib diberikan Nomor Induk Barang (NIBAR) sebagai identitas unik.",
    notes: "Dasar penggunaan NIBAR dan Kode Lokasi.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    title: "Penatausahaan Barang Milik Daerah di Provinsi Jawa Barat",
    fileName: "Pergub_Jabar_106_2022.pdf",
    number: "106/2022",
    type: "Pergub",
    year: 2022,
    scope: "umum",
    article: "Seluruh",
    excerpt: "Mengatur secara teknis proses penatausahaan BMD di lingkungan Pemerintah Provinsi Jawa Barat.",
    notes: "Regulasi turunan spesifik untuk Pemprov Jabar.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];