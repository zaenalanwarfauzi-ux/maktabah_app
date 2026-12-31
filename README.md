# Maktabah

Aplikasi perpustakaan digital responsif untuk menjelajahi, mencari, dan menyimpan buku.

Pencarian Syamilah menggunakan endpoint resmi read-only MCP `https://mcp.shamela.ws/` dan tidak membutuhkan API key. Browser pengguna perlu dapat mengakses endpoint tersebut.

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

## GitHub Pages

Deployment berjalan otomatis ke GitHub Pages setiap ada push ke branch `main`.
Workflow build mengatur base path untuk repository `maktabah_app`.
