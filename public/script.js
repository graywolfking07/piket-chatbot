const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

// Array untuk menyimpan memori percakapan pengguna dan bot
let chatHistory = []; 

// Fungsi untuk mengirim pesan ketika tombol "Enter" ditekan
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// Fungsi untuk menambahkan balon chat ke layar (UI)
function appendMessage(sender, text) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    // Jika sender adalah 'user', pakai class user-message, jika bukan, pakai bot-message
    messageDiv.classList.add(sender === 'user' ? 'user-message' : 'bot-message');
    
    const textElement = document.createElement('p');
    textElement.textContent = text;
    
    messageDiv.appendChild(textElement);
    chatBox.appendChild(messageDiv);
    
    // Auto-scroll ke pesan paling bawah setiap ada pesan baru
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Fungsi utama untuk menghubungi Backend API
async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return; // Jangan kirim jika input kosong

    // 1. Tampilkan pesan user ke layar
    appendMessage('user', message);
    userInput.value = ''; // Kosongkan kolom input
    sendBtn.disabled = true; // Matikan tombol kirim sementara

    // Tampilkan tulisan "Mengetik..."
    const loadingDiv = document.createElement('div');
    loadingDiv.classList.add('message', 'bot-message');
    loadingDiv.id = 'loading-indicator';
    loadingDiv.textContent = 'Mencari data ruangan...';
    chatBox.appendChild(loadingDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        // 2. Kirim data ke backend Node.js kamu
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // Kirim pesan saat ini dan juga riwayat obrolan sebelumnya
            body: JSON.stringify({ message: message, history: chatHistory })
        });

        const data = await response.json();

        // Hapus tulisan "Mengetik..."
        document.getElementById('loading-indicator').remove();

        if (data.error) {
            appendMessage('bot', 'Maaf, terjadi kesalahan: ' + data.error);
        } else {
            // 3. Tampilkan balasan dari AI ke layar
            appendMessage('bot', data.response);

            // 4. Update Memory! Simpan obrolan ini ke history untuk pertanyaan selanjutnya
            chatHistory.push({ role: 'user', parts: [{ text: message }] });
            chatHistory.push({ role: 'model', parts: [{ text: data.response }] });
        }
    } catch (error) {
        console.error('Error Fetch API:', error);
        document.getElementById('loading-indicator').remove();
        appendMessage('bot', 'Maaf, server sedang bermasalah. Pastikan backend sudah berjalan.');
    } finally {
        // Nyalakan kembali tombol kirim
        sendBtn.disabled = false; 
        userInput.focus();
    }
}