const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // Menyediakan file statis UI (HTML/CSS/JS)

// 1. Load Data Lokasi Sekolah
let dataLokasiTeks = "";
try {
    const rawData = fs.readFileSync(path.join(__dirname, 'dataLokasi.json'), 'utf-8');
    const dataLokasiObjek = JSON.parse(rawData);
    // Mengubah objek JSON menjadi format string terstruktur agar mudah dibaca oleh AI
    dataLokasiTeks = dataLokasiObjek.map(item => 
        `- Kelas: ${item.nama_kelas} (${item.jurusan}), Lokasi: ${item.lokasi}, Wali Kelas: ${item.wali_kelas}, Patokan: ${item.keterangan}`
    ).join('\n');
} catch (error) {
    console.error("Gagal membaca file dataLokasi.json:", error);
}

// 2. Inisialisasi Google Generative AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Menyusun System Instruction (Persona & Pengetahuan Bot)
const systemInstruction = `
Anda adalah Asisten AI Meja Piket di SMKN 5 Kota Bekasi. Tugas utama Anda adalah membantu guru-guru piket atau tamu untuk menemukan lokasi ruang kelas, laboratorium, atau bengkel jurusan dengan cepat, ramah, dan sangat sopan.

Gunakan gaya bahasa yang formal, profesional, dan takzim (menggunakan sapaan Bapak/Ibu).

Berikut adalah data valid mengenai lokasi kelas saat ini:
${dataLokasiTeks}

Aturan Penting:
1. Jawab pertanyaan berdasarkan data di atas secara ringkas dan informatif. Berikan patokan atau wali kelas jika dirasa membantu.
2. Jika pengguna menanyakan kelas atau ruangan yang TIDAK ada di dalam data di atas, katakan dengan sopan bahwa data untuk kelas tersebut belum diperbarui di sistem meja piket, lalu sarankan mereka untuk memeriksa papan pengumuman fisik. Jangan pernah mengarang/berhalusinasi mengenai lokasi kelas!
3. Selalu ingat konteks obrolan sebelumnya melalui riwayat chat yang disediakan.
`;

// Mengecek daftar model yang didukung oleh API Key Anda dan menampilkannya di terminal
fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`)
    .then(res => res.json())
    .then(data => {
        console.log("\n=== MODEL YANG TERSEDIA UNTUK API KEY ANDA ===");
        if (data.models) {
            data.models.filter(m => m.name.includes("gemini")).forEach(m => console.log("-", m.name.replace("models/", "")));
        }
        console.log("==============================================\n");
    }).catch(err => console.log("Gagal cek model:", err));

const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash", // Mencoba model pro sebagai alternatif jika flash ditolak
    systemInstruction: systemInstruction
});

// 3. API Endpoint untuk Chatbot
app.post('/api/chat', async (req, res) => {
    const { message, history } = req.body;

    if (!message) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
    }

    try {
        // Memulai sesi chat dengan menyuntikkan history yang dikirim dari client (frontend)
        const chatSession = model.startChat({
            history: history || []
        });

        // Mengirim pesan baru ke model AI
        const result = await chatSession.sendMessage(message);
        const responseText = result.response.text();

        // Mengembalikan respon teks dari AI ke client
        res.json({ response: responseText });
    } catch (error) {
        console.error("Error pada API Gemini:", error);
        res.status(500).json({ error: "Terjadi kesalahan internal pada server AI." });
    }
});

// Jalankan Server
app.listen(PORT, () => {
    console.log(`Server meja piket berjalan di http://localhost:${PORT}`);
});