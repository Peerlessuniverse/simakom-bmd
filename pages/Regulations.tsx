
import React, { useState } from 'react';
import type { Regulation } from '../types';
import Card from '../components/Card';
import { extractTitleFromDocument } from '../services/geminiService';

interface RegulationsProps {
  regulations: Regulation[];
  onAddRegulation: (regulation: Omit<Regulation, 'id' | 'created_at' | 'updated_at'>) => void;
  onDeleteRegulation: (id: number) => void;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });

const Regulations: React.FC<RegulationsProps> = ({ regulations, onAddRegulation, onDeleteRegulation }) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRegulation, setSelectedRegulation] = useState<Regulation | null>(null);

  const resetForm = () => {
      setTitle('');
      setFile(null);
      setIsDetecting(false);
      setError(null);
      const fileInput = document.getElementById('file-upload-reg') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setTitle('');
      setError(null);
      setFile(selectedFile);
      setIsDetecting(true);
      try {
        const base64 = await fileToBase64(selectedFile);
        const result = await extractTitleFromDocument(base64, selectedFile.type);
        setTitle(result.title);
      } catch (err) {
        console.error("Title detection failed:", err);
        setError("Gagal mendeteksi judul dari dokumen. Silakan coba lagi.");
        setFile(null);
      } finally {
        setIsDetecting(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !file) {
      alert("Judul dan file dokumen harus ada.");
      return;
    }
    
    const newRegulation: Omit<Regulation, 'id' | 'created_at' | 'updated_at'> = {
      title,
      fileName: file.name,
      fileUrl: URL.createObjectURL(file), // Temporary URL for demo
      number: 'N/A',
      type: 'Lainnya',
      year: new Date().getFullYear(),
      scope: 'umum',
      article: 'N/A',
      excerpt: `Dokumen "${file.name}" telah diunggah.`,
      notes: 'Data ini akan diproses oleh AI untuk dijadikan basis pengetahuan.',
    };
    
    onAddRegulation(newRegulation);
    resetForm();
  };
  
  const handleDelete = (id: number) => {
      if (window.confirm('Apakah Anda yakin ingin menghapus regulasi ini? Tindakan ini akan menghapusnya dari basis pengetahuan AI dan tidak dapat diurungkan.')) {
          onDeleteRegulation(id);
      }
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-slate-900">Basis Regulasi</h2>
        <p className="mt-2 text-slate-600 max-w-2xl mx-auto">
          Unggah dan kelola dokumen peraturan yang menjadi dasar pengetahuan AI untuk penatausahaan BMD.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-1">
          <Card>
            <form onSubmit={handleSubmit}>
              <div className="p-6">
                <h3 className="text-xl font-bold text-slate-900 mb-4">Unggah Dokumen Regulasi</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Sistem akan secara otomatis mendeteksi judul dari file yang Anda unggah.
                </p>
                <div className="space-y-4">
                   <div>
                    <label htmlFor="file-upload-reg" className="block text-sm font-medium text-slate-700">1. Pilih File Dokumen</label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-md">
                      <div className="space-y-1 text-center">
                        <svg className="mx-auto h-12 w-12 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                        <div className="flex text-sm text-slate-600">
                          <label htmlFor="file-upload-reg" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                            <span>Unggah file</span>
                            <input id="file-upload-reg" name="file-upload-reg" type="file" className="sr-only" onChange={handleFileChange} accept=".pdf,.doc,.docx" disabled={isDetecting} />
                          </label>
                          <p className="pl-1">atau jatuhkan di sini</p>
                        </div>
                        <p className="text-xs text-slate-500">{file ? file.name : 'PDF, DOC, DOCX'}</p>
                      </div>
                    </div>
                  </div>
                  
                  {isDetecting && (
                      <div className="text-center p-4 bg-blue-50 text-blue-800 rounded-md">
                          Mendeteksi judul dari dokumen...
                      </div>
                  )}
                  {error && (
                      <div className="text-center p-4 bg-red-50 text-red-700 rounded-md">
                          {error}
                      </div>
                  )}

                  {title && !isDetecting && (
                      <div>
                          <label className="block text-sm font-medium text-slate-700">2. Judul Terdeteksi</label>
                          <div className="mt-1 p-3 bg-green-50 border border-green-200 text-green-900 rounded-md">
                              {title}
                          </div>
                      </div>
                  )}
                </div>
              </div>
              <div className="bg-slate-50 px-6 py-3 text-right rounded-b-xl">
                <button type="submit" disabled={!file || !title || isDetecting} className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed">
                  Simpan Regulasi
                </button>
              </div>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <div className="p-6">
              <h3 className="text-xl font-bold text-slate-900">Daftar Dokumen Regulasi</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-500">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50">
                  <tr>
                    <th scope="col" className="px-6 py-3">Judul</th>
                    <th scope="col" className="px-6 py-3">Dokumen</th>
                    <th scope="col" className="px-6 py-3">Jenis</th>
                    <th scope="col" className="px-6 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {regulations.map(reg => (
                    <tr key={reg.id} className="bg-white border-b hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-slate-900">{reg.title}</td>
                      <td className="px-6 py-4 font-mono text-slate-600">{reg.fileName || 'N/A'}</td>
                      <td className="px-6 py-4">{reg.type}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setSelectedRegulation(reg)} className="font-medium text-blue-600 hover:underline">Lihat</button>
                        <button onClick={() => handleDelete(reg.id)} className="font-medium text-red-600 hover:underline ml-4">Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
      
      {selectedRegulation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setSelectedRegulation(null)}>
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b">
              <h3 className="text-lg font-bold">{selectedRegulation.title}</h3>
              <p className="text-sm text-slate-600">{selectedRegulation.type} No. {selectedRegulation.number} Tahun {selectedRegulation.year}</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h4 className="font-semibold text-sm text-slate-800">Dokumen Terlampir</h4>
                 {selectedRegulation.fileUrl ? (
                    <a href={selectedRegulation.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
                        <span>{selectedRegulation.fileName}</span>
                    </a>
                ) : <p className="text-slate-700">{selectedRegulation.fileName || 'Tidak ada file.'}</p> }
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-800">Catatan Sistem</h4>
                <p className="text-slate-700 bg-yellow-50 p-3 rounded-md">{selectedRegulation.notes}</p>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-3 text-right rounded-b-lg">
              <button onClick={() => setSelectedRegulation(null)} className="bg-slate-200 text-slate-800 font-semibold px-4 py-2 rounded-lg hover:bg-slate-300 transition-colors">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Regulations;