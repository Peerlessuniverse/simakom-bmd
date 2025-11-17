import { GoogleGenAI, Type } from "@google/genai";
import { Item } from "../types";

// This function simulates identifying an item from a photo using Gemini.
// In a real application, the API key would be handled securely on a backend server.
// For this frontend-only demo, we assume `process.env.API_KEY` is available.
export const identifyItemFromImage = async (
  base64Image: string,
  mimeType: string
  // FIX: Omit `foto_url` from the return type. This function cannot determine the photo's URL.
  // The caller is responsible for adding `foto_url` to the result.
): Promise<Omit<Item, 'id' | 'created_at' | 'updated_at' | 'foto_url'>> => {
  // If no API key is set, return mock data to allow UI testing.
  if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using mock data.");
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network delay

    const year = new Date().getFullYear();
    const shortYear = String(year).slice(-2);
    const registerNum = String(Date.now()).slice(-4);
    const orgCode = "21.01";
    const newNibar = `11.10.00.${orgCode}.${shortYear}.${registerNum}`;
    const locationCode = "11.10.00.21.01.08";
    
    return {
      nama_barang: "Kursi Kantor Putar (Mock)",
      kode_barang_108: "1.3.2.05.01.01.001",
      nibar: newNibar,
      kode_lokasi: locationCode,
      nama_lokasi: "Sekretariat Diskominfo – Subbag Umum",
      spesifikasi: "Sandaran tinggi, armrest, hidrolik, roda 5, warna hitam.",
      tanggal_perolehan: new Date().toISOString().split('T')[0],
      tahun_perolehan: year,
      qr_payload: `${newNibar}|1.3.2.05.01.01.001|${locationCode}|${year}|${registerNum}`,
      // new fields
      kode_status_kepemilikan: "11",
      kode_intrakomptabel: "Intrakomptabel",
      kode_provinsi: "10",
      kode_kabupaten_kota: "00",
      kode_organisasi: orgCode,
      nomor_urut_pendaftaran: registerNum,
      nomor_seri: `SN-MOCK-${Date.now().toString().slice(-6)}`,
      nomor_dokumen_pengadaan: undefined, // AI cannot guess this
      // KIBAR fields
      kelompok_aset: "Peralatan dan Mesin",
      merk_tipe: "Kursi Kantor Ergonomis",
      kondisi: "Baik",
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const currentYear = new Date().getFullYear();
  const currentYearShort = String(currentYear).slice(-2);
  const randomRegister = String(Math.floor(1000 + Math.random() * 9000));
  const orgCode = "21.01"; // Diskominfo - Sekretariat
  const locationCode = "11.10.00.21.01.08"; // Sekretariat Diskominfo – Subbag Umum

  const promptText = `Analyze the provided image of an asset. Based on the visual information, identify the item and provide its details in JSON format. You are an expert in Indonesian government asset management, specifically following Permendagri 108/2016 and 47/2021 for West Java Provincial Government (Diskominfo Jabar).
                
  Generate the following fields:
  - nama_barang: A descriptive name for the item.
  - spesifikasi: A brief, one-sentence technical specification.
  - kode_barang_108: A plausible 7-level Permendagri 108/2016 code. For office furniture like a chair, use a code starting with '1.3.2.05.01.01.xxx'. For electronics like a laptop, use '1.3.2.19.01.01.xxx'.
  - kode_intrakomptabel: Determine if the item is "Intrakomptabel" (capital asset, e.g., furniture, electronics) or "Ekstrakomptabel" (low-value consumable). Default to "Intrakomptabel" for items that look like assets.
  - kelompok_aset: Classify the asset into one of the following official categories based on visual inspection and its type: "Tanah", "Peralatan dan Mesin", "Gedung dan Bangunan", "Jalan, Irigasi dan Jaringan", "Aset Tetap Lainnya", "Konstruksi Dalam Pengerjaan", "Aset Lainnya". Default to "Peralatan dan Mesin" for common office items.
  - merk_tipe: Identify the brand and model if visible (e.g., "Lenovo Thinkpad T480"). If not visible, provide a generic but descriptive type (e.g., "Kursi Kantor Ergonomis").
  - kondisi: Assess the item's condition. Choose one of: "Baik", "Rusak Ringan", "Rusak Berat". If the condition is not clear from the photo, return null for this field.
  - nomor_seri: If a serial number is clearly visible on the asset, extract it. Otherwise, return null.
  - nomor_dokumen_pengadaan: This field cannot be determined from an image. You must return null for this value.

  Use these fixed values for the other fields, which are components for the NIBAR (Nomor Induk Barang):
  - kode_status_kepemilikan: "11" (Milik Pemerintah Provinsi)
  - kode_provinsi: "10" (Kode internal untuk Jawa Barat)
  - kode_kabupaten_kota: "00" (Aset tingkat provinsi)
  - kode_organisasi: "${orgCode}" (Diskominfo - Sekretariat)
  - tahun_perolehan: ${currentYear}
  - nomor_urut_pendaftaran: "${randomRegister}"
  - tanggal_perolehan: Today's date in YYYY-MM-DD format.

  Construct the final NIBAR and QR Payload:
  - nibar: Combine the codes in this format: {kode_status_kepemilikan}.{kode_provinsi}.{kode_kabupaten_kota}.{kode_organisasi}.${currentYearShort}.{nomor_urut_pendaftaran}. (e.g., 11.10.00.21.01.${currentYearShort}.${randomRegister})
  - qr_payload: A concatenation of NIBAR, Kode Barang, Kode Lokasi, Tahun Perolehan, and Nomor Urut Pendaftaran, separated by '|'. Use "${locationCode}" for the Kode Lokasi part.
  
  And use these for location:
  - kode_lokasi: "${locationCode}"
  - nama_lokasi: "Sekretariat Diskominfo – Subbag Umum"
  `;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
        parts: [
            {
                inlineData: {
                    mimeType: mimeType,
                    data: base64Image,
                },
            },
            { text: promptText },
        ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          nama_barang: { type: Type.STRING },
          kode_barang_108: { type: Type.STRING },
          nibar: { type: Type.STRING },
          kode_lokasi: { type: Type.STRING },
          nama_lokasi: { type: Type.STRING },
          spesifikasi: { type: Type.STRING },
          tanggal_perolehan: { type: Type.STRING },
          tahun_perolehan: { type: Type.INTEGER },
          qr_payload: { type: Type.STRING },
          kode_status_kepemilikan: { type: Type.STRING },
          kode_intrakomptabel: { type: Type.STRING, enum: ["Intrakomptabel", "Ekstrakomptabel"] },
          kode_provinsi: { type: Type.STRING },
          kode_kabupaten_kota: { type: Type.STRING },
          kode_organisasi: { type: Type.STRING },
          nomor_urut_pendaftaran: { type: Type.STRING },
          nomor_seri: { type: Type.STRING, nullable: true },
          nomor_dokumen_pengadaan: { type: Type.STRING, nullable: true },
          kelompok_aset: { type: Type.STRING, nullable: true, enum: ["Tanah", "Peralatan dan Mesin", "Gedung dan Bangunan", "Jalan, Irigasi dan Jaringan", "Aset Tetap Lainnya", "Konstruksi Dalam Pengerjaan", "Aset Lainnya"] },
          merk_tipe: { type: Type.STRING, nullable: true },
          kondisi: { type: Type.STRING, nullable: true, enum: ["Baik", "Rusak Ringan", "Rusak Berat"] },
        },
      },
    },
  });

  const parsedJson = JSON.parse(response.text);
  return parsedJson;
};


// New function to find NIBAR from an image using OCR.
export const findNibarFromImage = async (
  base64Image: string,
  mimeType: string
): Promise<{ nibar: string | null }> => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY not set. Using mock for NIBAR find.");
    await new Promise(resolve => setTimeout(resolve, 1000));
    // Return a known NIBAR from initialItems for testing
    return { nibar: "11.10.00.21.01.23.0002" }; 
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const promptText = `Analyze the image, which likely contains an old asset label from the Indonesian government.
  Perform OCR to read any text. Your primary goal is to find a NIBAR (Nomor Induk Barang).
  A NIBAR has a very specific format, like "11.10.00.21.01.23.0002".
  It is composed of several dot-separated numeric parts.
  Extract the most likely NIBAR string from the text.
  If you cannot find a string that confidently matches the NIBAR format, return null for the nibar value.
  Respond in JSON format.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
      parts: [
        { inlineData: { mimeType, data: base64Image } },
        { text: promptText },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          nibar: { type: Type.STRING, nullable: true },
        },
      },
    },
  });

  const parsedJson = JSON.parse(response.text);
  return parsedJson;
};

// New function to extract the title from a regulation document.
export const extractTitleFromDocument = async (
  base64Doc: string,
  mimeType: string
): Promise<{ title: string }> => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY not set. Using mock for title extraction.");
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { title: "[Mock] Peraturan Pemerintah Pengganti Undang-Undang Tentang Aset Daerah" };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const promptText = `Analyze the provided document. This is an official Indonesian government regulation document (e.g., Permendagri, Pergub).
  Your task is to identify and extract the complete, official title of the regulation.
  The title is usually found at the beginning of the document and often includes words like "PERATURAN MENTERI DALAM NEGERI REPUBLIK INDONESIA", the regulation number, year, and a "TENTANG" clause.
  Extract the full title precisely as it is written.
  Respond only with a JSON object containing the extracted title.`;

  // Note: This is a conceptual implementation. `generateContent` with `inlineData` is primarily for media types.
  // A more robust solution for PDFs/DOCs would involve a multi-modal model or a text-extraction pre-processing step.
  // This prompt assumes the model can perform text extraction from the document.
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash", 
    contents: {
      parts: [
        { inlineData: { mimeType: mimeType, data: base64Doc } },
        { text: promptText },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "The full, official title of the regulation document." },
        },
        required: ["title"],
      },
    },
  });

  const parsedJson = JSON.parse(response.text);
  return parsedJson;
};