# Maktabah

Aplikasi perpustakaan digital responsif untuk menjelajahi, mencari, dan menyimpan buku.

Pencarian Syamilah menggunakan endpoint resmi read-only MCP `https://mcp.shamela.ws/` dan tidak membutuhkan API key. Browser pengguna perlu dapat mengakses endpoint tersebut.

Halaman yang dibuka dari Syamilah disimpan lokal di browser (IndexedDB) dan bisa dibaca atau diekspor sebagai file `.txt` per halaman saat offline. API MCP yang tersedia tidak menyediakan file kitab lengkap, jadi aplikasi tidak mengunduh atau mengklaim menyimpan kitab utuh. Service worker menyimpan shell aplikasi agar Pustaka offline tetap bisa dibuka setelah situs pernah dimuat.

## Proxy Syamilah untuk GitHub Pages

GitHub Pages bersifat statis, jadi browser tidak dapat mengatasi pembatasan DNS/CORS dari endpoint MCP. Proxy opsional tersedia di `worker/`; proxy hanya meneruskan `initialize` dan tool baca Syamilah yang diizinkan, membatasi origin aplikasi, dan memberi batas permintaan per IP.

1. Masuk ke Cloudflare, lalu jalankan `npx wrangler login` dari folder proyek.
2. Deploy proxy: `npx wrangler deploy --config worker/wrangler.toml`.
3. Salin URL `workers.dev` yang ditampilkan Wrangler.
4. Di GitHub, buka **Settings → Secrets and variables → Actions → Variables**, buat variable `VITE_SHAMELA_PROXY_URL` dengan URL Worker tersebut.
5. Jalankan ulang workflow **Deploy to GitHub Pages** di tab **Actions**.

Setelah variable disetel dan deploy selesai, frontend menggunakan Worker tersebut; jika variable belum disetel, frontend tetap mencoba koneksi langsung ke MCP.

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

## GitHub Pages

Deployment berjalan otomatis ke GitHub Pages setiap ada push ke branch `main`.
Workflow build mengatur base path untuk repository `maktabah_app`.
