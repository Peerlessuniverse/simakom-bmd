export type Item = {
  id: number;
  nama_barang: string;
  kode_barang_108: string;
  nibar: string;
  kode_lokasi: string;
  nama_lokasi: string;
  spesifikasi: string;
  tanggal_perolehan: string;
  tahun_perolehan: number;
  harga_perolehan?: number;
  foto_url: string;
  qr_payload: string;

  // Newly added fields for detailed codification
  kode_status_kepemilikan: string;
  kode_intrakomptabel: 'Intrakomptabel' | 'Ekstrakomptabel';
  kode_provinsi: string;
  kode_kabupaten_kota: string;
  kode_organisasi: string;
  nomor_urut_pendaftaran: string;
  
  // New procurement fields
  nomor_seri?: string;
  nomor_dokumen_pengadaan?: string;
  
  created_at: string;
  updated_at: string;

  // KIBAR fields
  kelompok_aset?: string;
  merk_tipe?: string;
  kondisi?: string;
};

export type RegulationScope = "kode_barang" | "kode_lokasi" | "pembukuan" | "umum";

export type Regulation = {
  id: number;
  title: string;
  fileName?: string;
  fileUrl?: string;
  number?: string;
  type?: "Permendagri" | "Perda" | "Pergub" | "Lainnya";
  year?: number;
  scope?: RegulationScope;
  article?: string;
  excerpt?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
};