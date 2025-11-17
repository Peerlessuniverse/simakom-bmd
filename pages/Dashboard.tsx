import React, { useState, useCallback, ChangeEvent } from 'react';
import type { Item, Regulation } from '../types';
import Card from '../components/Card';
import QrCode from '../components/QrCode';
import { identifyItemFromImage, findNibarFromImage } from '../services/geminiService';

declare var jsQR: any;

interface DashboardProps {
  items: Item[];
  regulations: Regulation[];
  onAddItem: (item: Omit<Item, 'id' | 'created_at' | 'updated_at'>) => void;
  onUpdateItem: (item: Item) => void;
  onFindItemByQr: (payload: string) => Item | undefined;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });
  
const generateQrPayload = (item: Pick<Item, 'nibar' | 'kode_barang_108' | 'kode_lokasi' | 'tahun_perolehan' | 'nomor_urut_pendaftaran'>): string => {
    return [
        item.nibar,
        item.kode_barang_108,
        item.kode_lokasi,
        item.tahun_perolehan,
        item.nomor_urut_pendaftaran
    ].join('|');
};

const mapKelompokAsetFromKode = (kodeBarang108?: string | null): string | undefined => {
  if (!kodeBarang108) return undefined;
  const parts = kodeBarang108.split(".");
  if (parts.length < 3) return undefined;
  const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`;

  switch (prefix) {
    case "1.3.1":
      return "Tanah";
    case "1.3.2":
      return "Peralatan dan Mesin";
    case "1.3.3":
      return "Gedung dan Bangunan";
    case "1.3.4":
      return "Jalan, Irigasi dan Jaringan";
    case "1.3.5":
      return "Aset Tetap Lainnya";
    case "1.3.6":
      return "Konstruksi Dalam Pengerjaan";
    case "1.5.2":
    case "1.5.3":
    case "1.5.4":
      return "Aset Lainnya";
    default:
      return undefined;
  }
}

const InfoField: React.FC<{ label: string; value: string | number | undefined; isCode?: boolean }> = ({ label, value, isCode = false }) => (
    <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className={isCode ? 'font-mono text-sm text-slate-900 bg-slate-100 px-2 py-1 rounded' : 'text-slate-900'}>{value || '-'}</p>
    </div>
);

type EditableItem = Omit<Item, 'id' | 'created_at' | 'updated_at'>;

const EditForm: React.FC<{ item: EditableItem, onSave: (updatedItem: EditableItem) => void, onCancel: () => void }> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState(item);

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const inputClass = "w-full border border-slate-300 rounded p-1.5 mt-1 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

    return (
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Edit Hasil Identifikasi</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                 <div className="lg:col-span-2">
                    <label className="text-xs text-slate-500 font-medium">Nama Barang</label>
                    <input type="text" name="nama_barang" value={formData.nama_barang} onChange={handleChange} className={inputClass} />
                </div>
                 <div>
                    <label className="text-xs text-slate-500 font-medium">Status Aset</label>
                     <select name="kode_intrakomptabel" value={formData.kode_intrakomptabel} onChange={handleChange} className={inputClass}>
                        <option>Intrakomptabel</option>
                        <option>Ekstrakomptabel</option>
                    </select>
                </div>

                <div>
                    <label className="text-xs text-slate-500 font-medium">Kode Status Kepemilikan</label>
                    <input type="text" name="kode_status_kepemilikan" value={formData.kode_status_kepemilikan} onChange={handleChange} className={`${inputClass} font-mono`} />
                </div>
                <div>
                    <label className="text-xs text-slate-500 font-medium">Kode Provinsi</label>
                    <input type="text" name="kode_provinsi" value={formData.kode_provinsi} onChange={handleChange} className={`${inputClass} font-mono`} />
                </div>
                 <div>
                    <label className="text-xs text-slate-500 font-medium">Kode Kabupaten/Kota</label>
                    <input type="text" name="kode_kabupaten_kota" value={formData.kode_kabupaten_kota} onChange={handleChange} className={`${inputClass} font-mono`} />
                </div>

                <div className="lg:col-span-3">
                    <label className="text-xs text-slate-500 font-medium">NIBAR</label>
                    <input type="text" name="nibar" value={formData.nibar} onChange={handleChange} className={`${inputClass} font-mono`} />
                </div>
                 <div className="lg:col-span-3">
                    <label className="text-xs text-slate-500 font-medium">Kode Barang (Permendagri 108)</label>
                    <input type="text" name="kode_barang_108" value={formData.kode_barang_108} onChange={handleChange} className={`${inputClass} font-mono`} />
                </div>
                <div className="lg:col-span-3">
                    <label className="text-xs text-slate-500 font-medium">Spesifikasi</label>
                    <textarea name="spesifikasi" value={formData.spesifikasi} onChange={handleChange} rows={2} className={inputClass}></textarea>
                </div>
                <div className="lg:col-span-2">
                    <label className="text-xs text-slate-500 font-medium">Nomor Dokumen Pengadaan</label>
                    <input type="text" name="nomor_dokumen_pengadaan" value={formData.nomor_dokumen_pengadaan || ''} onChange={handleChange} className={inputClass} placeholder="e.g., SPK/123/KOMINFO/2023"/>
                </div>
                <div>
                    <label className="text-xs text-slate-500 font-medium">Nomor Seri</label>
                    <input type="text" name="nomor_seri" value={formData.nomor_seri || ''} onChange={handleChange} className={`${inputClass} font-mono`} placeholder="e.g., SN-ABC12345"/>
                </div>
                 <div className="lg:col-span-1">
                    <label className="text-xs text-slate-500 font-medium">Tanggal Perolehan</label>
                    <input type="date" name="tanggal_perolehan" value={formData.tanggal_perolehan} onChange={handleChange} className={inputClass} />
                </div>
                 <div className="lg:col-span-2">
                    <label className="text-xs text-slate-500 font-medium">Tahun Perolehan</label>
                    <input type="number" name="tahun_perolehan" value={formData.tahun_perolehan} onChange={e => setFormData(prev => ({...prev, tahun_perolehan: parseInt(e.target.value, 10)}))} className={inputClass} />
                </div>
            </div>
             <div className="mt-6 flex justify-end space-x-3">
                <button type="button" onClick={onCancel} className="bg-slate-200 text-slate-800 font-semibold px-4 py-2 rounded-lg hover:bg-slate-300 transition-colors">
                    Batal
                </button>
                <button type="submit" className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors">
                    Simpan Perubahan
                </button>
            </div>
        </form>
    );
};

const ResultDisplay: React.FC<{ 
    item: Item | EditableItem, 
    title: string, 
    onSave?: () => void, 
    onEdit?: () => void,
    isNewItem?: boolean,
}> = ({ item, title, onSave, onEdit, isNewItem = false }) => (
    <div className="mt-4 p-4 border-t border-slate-200">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">{title}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 flex flex-col items-center">
                <img src={item.foto_url} alt={item.nama_barang} className="w-full h-48 object-cover rounded-lg shadow-md" />
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2"><InfoField label="Nama Barang" value={item.nama_barang} /></div>
    
                <InfoField label="NIBAR" value={item.nibar} isCode />
                <InfoField label="Status Aset" value={item.kode_intrakomptabel} />

                <InfoField label="Kode Kepemilikan" value={item.kode_status_kepemilikan} isCode />
                <InfoField label="Kode Provinsi" value={item.kode_provinsi} isCode />
                <InfoField label="Kode Kab./Kota" value={item.kode_kabupaten_kota} isCode />
                <InfoField label="Kode Organisasi" value={item.kode_organisasi} isCode />

                <InfoField label="Kode Barang (Permendagri 108/2016)" value={item.kode_barang_108} isCode />
                <InfoField label="Nomor Urut Pendaftaran" value={item.nomor_urut_pendaftaran} isCode />
                
                <InfoField label="Kode Lokasi" value={item.kode_lokasi} isCode />
                <InfoField label="Nama Lokasi" value={item.nama_lokasi} />

                <InfoField label="Tanggal Perolehan" value={item.tanggal_perolehan} />
                <InfoField label="Tahun Perolehan" value={item.tahun_perolehan} />
                
                <div className="sm:col-span-2">
                    <InfoField label="Spesifikasi" value={item.spesifikasi} />
                </div>

                <InfoField label="Nomor Seri" value={item.nomor_seri} isCode />
                <InfoField label="Nomor Dok. Pengadaan" value={item.nomor_dokumen_pengadaan} isCode />

                <InfoField label="Kelompok Aset" value={item.kelompok_aset} />
                <InfoField label="Merk/Tipe" value={item.merk_tipe} />
                <InfoField label="Kondisi" value={item.kondisi} />

                <div className="sm:col-span-2">
                    <InfoField label="Payload QR" value={item.qr_payload} isCode />
                </div>
            </div>
        </div>
        {isNewItem && (
             <div className="mt-6 flex justify-end space-x-3">
                <button onClick={onEdit} className="bg-slate-200 text-slate-800 font-semibold px-6 py-2 rounded-lg hover:bg-slate-300 transition-colors flex items-center space-x-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="16 3 21 8 8 21 3 21 3 16 16 3"></polygon></svg>
                    <span>Edit</span>
                </button>
                <button onClick={onSave} className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors duration-200 flex items-center space-x-2">
                     <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13H7v8"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                     <span>Simpan ke Database</span>
                </button>
            </div>
        )}
    </div>
);


const ItemEditModal: React.FC<{
  item: Item;
  onSave: (updatedItemData: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'foto_url'>) => void;
  onCancel: () => void;
}> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
        nama_barang: item.nama_barang,
        kode_barang_108: item.kode_barang_108,
        nibar: item.nibar,
        kode_lokasi: item.kode_lokasi,
        nama_lokasi: item.nama_lokasi,
        spesifikasi: item.spesifikasi,
        tanggal_perolehan: item.tanggal_perolehan,
        tahun_perolehan: item.tahun_perolehan,
        kode_status_kepemilikan: item.kode_status_kepemilikan,
        kode_intrakomptabel: item.kode_intrakomptabel,
        kode_provinsi: item.kode_provinsi,
        kode_kabupaten_kota: item.kode_kabupaten_kota,
        kode_organisasi: item.kode_organisasi,
        nomor_urut_pendaftaran: item.nomor_urut_pendaftaran,
        nomor_seri: item.nomor_seri || '',
        nomor_dokumen_pengadaan: item.nomor_dokumen_pengadaan || '',
        kelompok_aset: item.kelompok_aset || '',
        merk_tipe: item.merk_tipe || '',
        kondisi: item.kondisi || 'Baik',
        // qr_payload and foto_url are handled separately
    });

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            ...formData,
            tahun_perolehan: Number(formData.tahun_perolehan),
            // Re-generate payload and add foto_url in the parent handler
            qr_payload: '',
            // FIX: The type for onSave explicitly omits `foto_url`. This property should not be here.
        });
    };
    
    const inputClass = "w-full border border-slate-300 rounded p-1.5 mt-1 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b">
                        <h3 className="text-xl font-bold">Edit Detail Barang</h3>
                    </div>
                    <div className="p-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2">
                                <label className="text-xs text-slate-500 font-medium">Nama Barang</label>
                                <input type="text" name="nama_barang" value={formData.nama_barang} onChange={handleChange} className={inputClass} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Status Aset</label>
                                <select name="kode_intrakomptabel" value={formData.kode_intrakomptabel} onChange={handleChange} className={inputClass}>
                                    <option>Intrakomptabel</option>
                                    <option>Ekstrakomptabel</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs text-slate-500 font-medium">Kode Status Kepemilikan</label>
                                <input type="text" name="kode_status_kepemilikan" value={formData.kode_status_kepemilikan} onChange={handleChange} className={`${inputClass} font-mono`} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Kode Provinsi</label>
                                <input type="text" name="kode_provinsi" value={formData.kode_provinsi} onChange={handleChange} className={`${inputClass} font-mono`} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Kode Kabupaten/Kota</label>
                                <input type="text" name="kode_kabupaten_kota" value={formData.kode_kabupaten_kota} onChange={handleChange} className={`${inputClass} font-mono`} />
                            </div>

                            <div className="lg:col-span-3">
                                <label className="text-xs text-slate-500 font-medium">NIBAR</label>
                                <input type="text" name="nibar" value={formData.nibar} onChange={handleChange} className={`${inputClass} font-mono`} />
                            </div>
                            <div className="lg:col-span-3">
                                <label className="text-xs text-slate-500 font-medium">Kode Barang (Permendagri 108)</label>
                                <input type="text" name="kode_barang_108" value={formData.kode_barang_108} onChange={handleChange} className={`${inputClass} font-mono`} />
                            </div>
                            <div className="lg:col-span-3">
                                <label className="text-xs text-slate-500 font-medium">Spesifikasi</label>
                                <textarea name="spesifikasi" value={formData.spesifikasi} onChange={handleChange} rows={2} className={inputClass}></textarea>
                            </div>

                             <div className="lg:col-span-2">
                                <label className="text-xs text-slate-500 font-medium">Nomor Dokumen Pengadaan</label>
                                <input type="text" name="nomor_dokumen_pengadaan" value={formData.nomor_dokumen_pengadaan} onChange={handleChange} className={inputClass} placeholder="e.g., SPK/123/KOMINFO/2023"/>
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Nomor Seri</label>
                                <input type="text" name="nomor_seri" value={formData.nomor_seri} onChange={handleChange} className={`${inputClass} font-mono`} placeholder="e.g., SN-ABC12345"/>
                            </div>
                            
                             <div>
                                <label className="text-xs text-slate-500 font-medium">Kelompok Aset</label>
                                <input type="text" name="kelompok_aset" value={formData.kelompok_aset} onChange={handleChange} className={inputClass} placeholder="Peralatan dan Mesin"/>
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Merk / Tipe</label>
                                <input type="text" name="merk_tipe" value={formData.merk_tipe} onChange={handleChange} className={inputClass} placeholder="Lenovo Thinkpad T480"/>
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-medium">Kondisi</label>
                                <select name="kondisi" value={formData.kondisi} onChange={handleChange} className={inputClass}>
                                    <option value="Baik">Baik</option>
                                    <option value="Rusak Ringan">Rusak Ringan</option>
                                    <option value="Rusak Berat">Rusak Berat</option>
                                </select>
                            </div>

                            <div className="lg:col-span-1">
                                <label className="text-xs text-slate-500 font-medium">Tanggal Perolehan</label>
                                <input type="date" name="tanggal_perolehan" value={formData.tanggal_perolehan} onChange={handleChange} className={inputClass} />
                            </div>
                            <div className="lg:col-span-2">
                                <label className="text-xs text-slate-500 font-medium">Tahun Perolehan</label>
                                <input type="number" name="tahun_perolehan" value={formData.tahun_perolehan} onChange={e => setFormData(prev => ({...prev, tahun_perolehan: parseInt(e.target.value, 10)}))} className={inputClass} />
                            </div>
                        </div>
                    </div>
                    <div className="bg-slate-50 px-6 py-3 text-right rounded-b-lg flex justify-end space-x-3">
                        <button type="button" onClick={onCancel} className="bg-slate-200 text-slate-800 font-semibold px-4 py-2 rounded-lg hover:bg-slate-300 transition-colors">
                            Batal
                        </button>
                        <button type="submit" className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors">
                            Simpan & Perbarui QR
                        </button>
                    </div>
                </form>
          </div>
        </div>
    );
};


const Dashboard: React.FC<DashboardProps> = ({ items, regulations, onAddItem, onUpdateItem, onFindItemByQr }) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [result, setResult] = useState<Item | EditableItem | null>(null);
    const [resultType, setResultType] = useState<'found' | 'new' | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editingItem, setEditingItem] = useState<Item | null>(null);


    const resetState = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setIsLoading(false);
        setStatusMessage(null);
        setError(null);
        setResult(null);
        setResultType(null);
        setIsEditing(false);
    };

    const handleProcessImage = useCallback(async (file: File) => {
        setIsLoading(true);
        setResult(null);
        setResultType(null);
        setError(null);
        setIsEditing(false);

        const imageUrl = URL.createObjectURL(file);
        setPreviewUrl(imageUrl);
        setSelectedFile(file);

        // --- Step 1: Try to decode QR from image ---
        setStatusMessage('Mencari QR Code pada gambar...');
        const image = new Image();
        image.src = imageUrl;
        await new Promise(resolve => { image.onload = resolve });

        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            setError("Gagal memproses gambar.");
            setIsLoading(false);
            return;
        }
        ctx.drawImage(image, 0, 0, image.width, image.height);
        const imageData = ctx.getImageData(0, 0, image.width, image.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
            setStatusMessage('QR Code ditemukan. Mencari barang di database...');
            const item = onFindItemByQr(code.data);
            if (item) {
                setResult(item);
                setResultType('found');
            } else {
                setError(`Barang dengan QR payload "${code.data.substring(0, 20)}..." tidak ditemukan.`);
            }
            setIsLoading(false);
            setStatusMessage(null);
            return;
        }

        // --- Step 2: If no QR, try AI OCR for NIBAR ---
        setStatusMessage('QR Code tidak ditemukan. Mencoba membaca kode aset dengan AI...');
        try {
            const base64Image = await fileToBase64(file);
            const ocrResult = await findNibarFromImage(base64Image, file.type);
            if (ocrResult.nibar) {
                setStatusMessage(`AI mendeteksi NIBAR: ${ocrResult.nibar}. Mencari...`);
                const item = onFindItemByQr(ocrResult.nibar); // NIBAR is the first part of payload
                if (item) {
                    setResult(item);
                    setResultType('found');
                } else {
                    // if found via OCR but not in DB, it could be a new item, so proceed.
                    setStatusMessage(`NIBAR ${ocrResult.nibar} terdeteksi tapi tidak ada di DB. Lanjut identifikasi...`);
                }
            }
        } catch (err) {
            console.error("AI NIBAR detection failed:", err);
            // Don't stop, proceed to next step
        }

        // --- Step 3: If still no result, treat as new item identification ---
        setStatusMessage('Tidak ada kode yang terdeteksi. Ini dianggap barang baru, memulai identifikasi AI...');
        try {
            const base64Image = await fileToBase64(file);
            const identificationResult = await identifyItemFromImage(base64Image, file.type);
            
            const kelompokAsetOtomatis =
              mapKelompokAsetFromKode(identificationResult.kode_barang_108) ||
              identificationResult.kelompok_aset ||
              undefined;

            const merkTipeOtomatis =
              identificationResult.merk_tipe ||
              (identificationResult.spesifikasi ? identificationResult.spesifikasi.split(",")[0] : undefined);

            const kondisiOtomatis = identificationResult.kondisi || "Baik";
            
            const newItemData = {
              ...identificationResult,
              foto_url: imageUrl,
              kelompok_aset: kelompokAsetOtomatis,
              merk_tipe: merkTipeOtomatis,
              kondisi: kondisiOtomatis,
            };

            setResult(newItemData);
            setResultType('new');
        } catch (err) {
            console.error("Identification failed:", err);
            setError("Gagal mengidentifikasi barang baru dengan AI.");
        } finally {
            setIsLoading(false);
            setStatusMessage(null);
        }
    }, [onFindItemByQr]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            handleProcessImage(file);
        }
    };
    
    const handleSaveItem = () => {
        if (result && resultType === 'new') {
            onAddItem(result as EditableItem);
            resetState();
        }
    };
    
    const handleUpdateEditedItem = (updatedItem: EditableItem) => {
        setResult(updatedItem);
        setIsEditing(false);
    };

    // FIX: The `formData` parameter type from `ItemEditModal`'s onSave does not include `foto_url`.
    const handleUpdateItem = (formData: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'foto_url'>) => {
      if (!editingItem) return;

      const newQrPayload = generateQrPayload(formData);
      const updatedItem: Item = {
        ...editingItem,
        ...formData,
        qr_payload: newQrPayload,
        updated_at: new Date().toISOString(),
      };
      onUpdateItem(updatedItem);
      setEditingItem(null);
    };

    const handleExportAll = () => {
        if (items.length === 0) {
            alert("Tidak ada data untuk diekspor.");
            return;
        }

        const headers = [
            "ID", "Nama Barang", "Kode Barang 108", "NIBAR", "Kode Lokasi",
            "Nama Lokasi", "Spesifikasi", "Tanggal Perolehan", "Tahun Perolehan",
            "Harga Perolehan", "URL Foto", "Payload QR", "Kode Status Kepemilikan",
            "Intrakomptabel/Ekstrakomptabel", "Kode Provinsi", "Kode Kabupaten/Kota",
            "Kode Organisasi", "No Urut Pendaftaran", "Kelompok Aset", "Merk/Tipe", "Kondisi",
            "Nomor Seri", "Nomor Dokumen Pengadaan"
        ];

        const escapeCsvCell = (cellData: any): string => {
            if (cellData === null || cellData === undefined) {
                return '';
            }
            const stringData = String(cellData);
            if (stringData.includes(',') || stringData.includes('"') || stringData.includes('\n')) {
                return `"${stringData.replace(/"/g, '""')}"`;
            }
            return stringData;
        };

        const csvRows = [headers.join(',')];

        items.forEach(item => {
            const row = [
                item.id,
                item.nama_barang,
                item.kode_barang_108,
                item.nibar,
                item.kode_lokasi,
                item.nama_lokasi,
                item.spesifikasi,
                item.tanggal_perolehan,
                item.tahun_perolehan,
                item.harga_perolehan || '',
                item.foto_url,
                item.qr_payload,
                item.kode_status_kepemilikan,
                item.kode_intrakomptabel,
                item.kode_provinsi,
                item.kode_kabupaten_kota,
                item.kode_organisasi,
                item.nomor_urut_pendaftaran,
                item.kelompok_aset || '',
                item.merk_tipe || '',
                item.kondisi || '',
                item.nomor_seri || '',
                item.nomor_dokumen_pengadaan || ''
            ].map(escapeCsvCell);
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'daftar_barang_bmd.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };


    return (
    <div className="space-y-8">
      <div className="text-center">
        <img 
          src="https://diskominfo.jabarprov.go.id/images/banner-diskominfo.png" 
          alt="Logo Diskominfo Jabar" 
          className="mx-auto h-20 mb-6" 
        />
        <h2 className="text-3xl font-bold text-slate-900">Dashboard Inventaris BMD</h2>
        <p className="mt-2 text-slate-600 max-w-2xl mx-auto">
            Unggah foto aset untuk mencari data yang ada atau mengidentifikasi barang baru.
        </p>
      </div>

      <Card>
          <div className="p-6">
              <h3 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.2 15c.7-1.2 1-2.5.7-3.9-.6-2.4-2.2-4.5-4.4-5.8-.9-.5-1.9-.8-2.9-1.1-1.3-.4-2.6-.5-4-.2-2.3.5-4.4 1.8-6.2 3.6-1.3 1.3-2.3 2.8-2.9 4.5-.8 2.3-.3 4.9 1.3 6.9.5.5 1.1 1 1.7 1.3 1.5.8 3.2 1.2 5 1.2 1.5 0 3-.3 4.5-1 .6-.2 1.2-.5 1.7-.8 1.3-1 2.3-2.3 3-3.8.5-1 .8-2.1.8-3.2Z"></path><path d="M12 12h.01"></path></svg>
                  <span>Smart Scanner</span>
              </h3>
              <p className="text-slate-600 mt-1">Sistem akan otomatis mendeteksi QR, kode aset, atau barang baru.</p>
              
              <div className="mt-4">
                  <label htmlFor="file-upload" className={`w-full cursor-pointer bg-slate-100 border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:bg-slate-200 transition-colors ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      {previewUrl ? 
                          <img src={previewUrl} alt="Preview" className="h-24 w-24 object-cover rounded-md" /> :
                          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500 mb-2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" x2="12" y1="3" y2="15"></line></svg>
                      }
                      <span className="mt-2 text-sm text-slate-600 font-semibold">{selectedFile ? selectedFile.name : 'Pilih atau jatuhkan file foto'}</span>
                      <span className="text-xs text-slate-500">PNG, JPG, WEBP</span>
                  </label>
                  <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" disabled={isLoading} />
              </div>

               {(selectedFile && !result && !error) && (
                <button onClick={resetState} className="mt-4 w-full bg-slate-500 text-white font-semibold py-2.5 rounded-lg shadow-md hover:bg-slate-600 transition-colors duration-200">
                    Batal / Unggah Ulang
                </button>
               )}
          </div>
          
          {(isLoading || statusMessage) && <div className="p-4 text-center text-sm text-blue-800 bg-blue-50 border-t">{statusMessage || 'Memproses...'}</div>}
          {error && <div className="p-4 text-center text-red-600 bg-red-50 border-t">{error}</div>}

          {result && resultType === 'new' && (
              isEditing ? (
                  <EditForm item={result as EditableItem} onSave={handleUpdateEditedItem} onCancel={() => setIsEditing(false)} />
              ) : (
                  <ResultDisplay 
                    item={result} 
                    title="Hasil Identifikasi Barang Baru" 
                    onSave={handleSaveItem}
                    onEdit={() => setIsEditing(true)}
                    isNewItem={true}
                  />
              )
          )}
          
          {result && resultType === 'found' && (
               <>
                  <ResultDisplay item={result as Item} title="Detail Barang Ditemukan" />
                  <div className="p-6 bg-slate-50 rounded-b-xl border-t">
                      <h4 className="font-semibold text-slate-800">Dasar Regulasi Terkait</h4>
                      <ul className="mt-2 space-y-2 text-sm">
                          {regulations.filter(r => r.scope !== 'umum').map(reg => (
                              <li key={reg.id} className="flex items-start space-x-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500 flex-shrink-0 mt-0.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                                  <div>
                                      <span className="font-semibold">{reg.type} {reg.number}</span>
                                      <span className="text-slate-600"> – {reg.title}</span>
                                  </div>
                              </li>
                          ))}
                      </ul>
                  </div>
                </>
          )}

      </Card>
      
      {/* Daftar Barang */}
      <Card>
        <div className="p-6 flex justify-between items-center">
           <h3 className="text-xl font-bold text-slate-900">Daftar Barang Terdata</h3>
           <button 
             onClick={handleExportAll} 
             disabled={items.length === 0}
             className="bg-green-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-green-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed flex items-center space-x-2"
           >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" x2="12" y1="15" y2="3"></line></svg>
              <span>Ekspor ke CSV</span>
           </button>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-500">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50">
                    <tr>
                        <th scope="col" className="px-6 py-3">Foto</th>
                        <th scope="col" className="px-6 py-3">Nama Barang</th>
                        <th scope="col" className="px-6 py-3">Kode Barang (Permendagri 108)</th>
                        <th scope="col" className="px-6 py-3">NIBAR</th>
                        <th scope="col" className="px-6 py-3">Kode Lokasi</th>
                        <th scope="col" className="px-6 py-3">Nama Lokasi</th>
                        <th scope="col" className="px-6 py-3">Tahun Perolehan</th>
                        <th scope="col" className="px-6 py-3">Kelompok Aset</th>
                        <th scope="col" className="px-6 py-3">Merk/Tipe</th>
                        <th scope="col" className="px-6 py-3">Kondisi</th>
                        <th scope="col" className="px-6 py-3">Nomor Seri</th>
                        <th scope="col" className="px-6 py-3">No. Dok. Pengadaan</th>
                        <th scope="col" className="px-6 py-3">QR Code</th>
                        <th scope="col" className="px-6 py-3">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={14} className="px-6 py-4 text-center text-slate-500">
                          Belum ada data aset yang tersimpan.
                        </td>
                      </tr>
                    ) : (items.map(item => (
                        <tr key={item.id} className="bg-white border-b hover:bg-slate-50">
                            <td className="px-6 py-4">
                                <img src={item.foto_url} alt={item.nama_barang} className="w-16 h-16 object-cover rounded-md" />
                            </td>
                            <td className="px-6 py-4 font-semibold text-slate-900">{item.nama_barang}</td>
                            <td className="px-6 py-4 font-mono">{item.kode_barang_108}</td>
                            <td className="px-6 py-4 font-mono">{item.nibar}</td>
                            <td className="px-6 py-4 font-mono">{item.kode_lokasi}</td>
                            <td className="px-6 py-4">{item.nama_lokasi}</td>
                            <td className="px-6 py-4">{item.tahun_perolehan}</td>
                            <td className="px-6 py-4">{item.kelompok_aset || '-'}</td>
                            <td className="px-6 py-4">{item.merk_tipe || '-'}</td>
                            <td className="px-6 py-4">{item.kondisi || '-'}</td>
                            <td className="px-6 py-4 font-mono">{item.nomor_seri || '-'}</td>
                            <td className="px-6 py-4 font-mono">{item.nomor_dokumen_pengadaan || '-'}</td>
                            <td className="px-6 py-4">
                                <QrCode value={item.qr_payload} size={80} />
                            </td>
                            <td className="px-6 py-4">
                                <button onClick={() => setEditingItem(item)} className="font-medium text-blue-600 hover:underline">Edit</button>
                            </td>
                        </tr>
                    )))}
                </tbody>
            </table>
        </div>
      </Card>

      {editingItem && (
        <ItemEditModal 
            item={editingItem}
            onSave={handleUpdateItem}
            onCancel={() => setEditingItem(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;