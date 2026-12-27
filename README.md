# Musik Lo Hari Ini

## Menjalankan aplikasi

Persyaratan: Node.js 20 atau lebih baru.

1. Jalankan `npm install`.
2. Salin `.env.example` menjadi `.env`, lalu isi `GROQ_API_KEY` dengan API key Groq lo. Key hanya dipakai server; jangan taruh di kode frontend atau commit file `.env`.
3. Jalankan `npm run dev`. Vite dan server AI akan berjalan bersamaan.

Untuk mode production, jalankan `npm run build` lalu `npm start`. Server memakai `PORT` dari hosting dan bind ke `0.0.0.0` saat `NODE_ENV=production`; set `HOST` jika platform lo butuh alamat bind lain.

## Memori AI

Groq memakai model aktif `openai/gpt-oss-20b` untuk memahami teks prompt; model ini tersedia untuk penggunaan free-tier dengan kuota dan rate limit. Hanya prompt yang lo ketik dikirim ke Groq. Saat Spotify tersambung, kata kunci pencarian juga dikirim langsung ke Spotify untuk mencari katalog; profil Spotify, riwayat prompt, dan feedback tidak dikirim ke Groq. Rekomendasi menggabungkan hasil pencarian katalog Spotify dengan data profil dan memori lokal. Sampai 12 prompt terakhir dan 40 feedback lagu disimpan lokal, dan feedback dipakai untuk mengurutkan rekomendasi berikutnya. Memori ini bukan pelatihan ulang model.

Pengiriman prompt memerlukan persetujuan di halaman AI. Memori lokal bisa dihapus lewat tombol **Hapus memori belajar**. Server membatasi permintaan AI per alamat IP, dan Groq juga menerapkan kuota/rate limit; coba lagi nanti jika terkena batas. Referensi model dan kuota: [daftar model Groq](https://console.groq.com/docs/models), [batas rate Groq](https://console.groq.com/docs/rate-limits), dan [siklus deprecasi model](https://console.groq.com/docs/deprecations).
