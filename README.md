# Maktabah

Aplikasi perpustakaan digital responsif untuk menjelajahi, mencari, dan menyimpan buku.

Pencarian Syamilah menggunakan endpoint resmi read-only MCP `https://mcp.shamela.ws/` dan tidak membutuhkan API key. Browser pengguna perlu dapat mengakses endpoint tersebut.

Halaman yang dibuka dari Syamilah disimpan lokal di browser (IndexedDB) dan bisa dibaca atau diekspor sebagai file `.txt` per halaman saat offline. API MCP yang tersedia tidak menyediakan file kitab lengkap, jadi aplikasi tidak mengunduh atau mengklaim menyimpan kitab utuh. Service worker menyimpan shell aplikasi agar Pustaka offline tetap bisa dibuka setelah situs pernah dimuat.

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

## GitHub Pages

Deployment berjalan otomatis ke GitHub Pages setiap ada push ke branch `main`.
Workflow build mengatur base path untuk repository `maktabah_app`.
