import { useEffect, useMemo, useState } from 'react'
import {
  Bookmark,
  Search,
  Bell,
  ChevronRight,
  Home,
  Library,
  BookOpen,
  UserRound,
  Clock3,
  Star,
  ArrowLeft,
  X,
  FileDown,
  Trash2,
} from 'lucide-react'
import { openShamelaPage, searchShamela } from './shamela'
import { listOfflinePages, removeOfflinePage, saveOfflinePage } from './offlineStorage'
import './App.css'

const categories = ['Semua', 'Tahsin', 'Fiqih', 'Hadits', 'Sirah', 'Akhlak']

const books = [
  {
    id: 1,
    title: 'Fiqh Usul',
    author: 'Dr. Yusuf Al-Qaradawi',
    category: 'Fiqih',
    pages: 384,
    rating: '4.9',
    cover: 'green',
    arabic: 'الفقه',
  },
  {
    id: 2,
    title: 'Hadits Arbain',
    author: 'Imam Nawawi',
    category: 'Hadits',
    pages: 210,
    rating: '4.8',
    cover: 'blue',
    arabic: 'الأربعين',
  },
  {
    id: 3,
    title: 'Sirah Nabawiyah',
    author: 'Mustafa As-Siba\'i',
    category: 'Sirah',
    pages: 472,
    rating: '4.7',
    cover: 'sand',
    arabic: 'السيرة',
  },
  {
    id: 4,
    title: 'Akhlak Islami',
    author: 'Abdul Fattah Abu Ghuddah',
    category: 'Akhlak',
    pages: 296,
    rating: '4.8',
    cover: 'rose',
    arabic: 'الأخلاق',
  },
]

function extractPageText(page) {
  const candidates = [
    page?.text,
    page?.body,
    page?.content,
    page?.page?.text,
    page?.page?.body,
    page?.page?.content,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
    if (Array.isArray(candidate)) {
      const text = candidate
        .map((item) => (typeof item === 'string' ? item : item?.text || ''))
        .filter(Boolean)
        .join('\n')
      if (text) return text
    }
  }
  return ''
}

function App() {
  const [category, setCategory] = useState('Semua')
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState([2])
  const [activeNav, setActiveNav] = useState('Beranda')
  const [selectedBook, setSelectedBook] = useState(null)
  const [shamelaQuery, setShamelaQuery] = useState('')
  const [shamelaResults, setShamelaResults] = useState([])
  const [shamelaState, setShamelaState] = useState('idle')
  const [shamelaError, setShamelaError] = useState('')
  const [openingPage, setOpeningPage] = useState(false)
  const [offlinePages, setOfflinePages] = useState([])
  const [offlineError, setOfflineError] = useState('')
  const [offlineReady, setOfflineReady] = useState(false)

  useEffect(() => {
    listOfflinePages()
      .then(setOfflinePages)
      .catch((error) => setOfflineError(error.message))
      .finally(() => setOfflineReady(true))

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
        .catch(() => setOfflineError('Aplikasi offline tidak dapat disiapkan di browser ini.'))
    }
  }, [])
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      const matchesCategory = category === 'Semua' || book.category === category
      const matchesQuery =
        !query ||
        book.title.toLowerCase().includes(query.toLowerCase()) ||
        book.author.toLowerCase().includes(query.toLowerCase())
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  const toggleSaved = (id) => {
    setSaved((items) =>
      items.includes(id) ? items.filter((item) => item !== id) : [...items, id],
    )
  }

  const handleShamelaSearch = async (event) => {
    event.preventDefault()
    if (!shamelaQuery.trim() || shamelaState === 'loading') return

    setShamelaState('loading')
    setShamelaError('')
    setShamelaResults([])
    try {
      const results = await searchShamela(shamelaQuery)
      setShamelaResults(results)
      setShamelaState('success')
    } catch (error) {
      setShamelaError(error instanceof Error ? error.message : 'Pencarian Syamilah gagal.')
      setShamelaState('error')
    }
  }

  const handleOpenShamela = async (result) => {
    setOpeningPage(true)
    setShamelaError('')
    try {
      const page = await openShamelaPage(result.bookId, result.pageId)
      const pageText = extractPageText(page)
      if (!pageText) {
        throw new Error('Syamilah tidak mengembalikan teks halaman yang dapat disimpan.')
      }
      const offlinePage = {
        key: `${result.bookId}:${result.pageId}`,
        bookId: result.bookId,
        pageId: result.pageId,
        title: result.title,
        author: result.author,
        text: pageText,
        url: result.url,
        savedAt: Date.now(),
      }
      try {
        await saveOfflinePage(offlinePage)
        setOfflinePages((current) => [
          offlinePage,
          ...current.filter((item) => item.key !== offlinePage.key),
        ])
        setOfflineError('')
      } catch (error) {
        setOfflineError(error.message)
      }
      setSelectedBook({
        title: result.title,
        author: result.author,
        arabic: 'الشاملة',
        cover: 'green',
        shamelaUrl: result.url,
        bookId: result.bookId,
        pageId: result.pageId,
        pageText,
        offlineKey: offlinePage.key,
      })
    } catch (error) {
      setShamelaError(error instanceof Error ? error.message : 'Halaman Syamilah gagal dibuka.')
    } finally {
      setOpeningPage(false)
    }
  }

  const handleOpenOfflinePage = (page) => {
    setSelectedBook({
      title: page.title,
      author: page.author,
      arabic: 'الشاملة',
      cover: 'green',
      shamelaUrl: page.url,
      bookId: page.bookId,
      pageId: page.pageId,
      pageText: page.text,
      offlineKey: page.key,
    })
  }

  const handleRemoveOfflinePage = async (key) => {
    setOfflineError('')
    try {
      await removeOfflinePage(key)
      setOfflinePages((current) => current.filter((page) => page.key !== key))
    } catch (error) {
      setOfflineError(error.message)
    }
  }

  const handleDownloadPage = (page) => {
    if (!page?.text) return
    const file = new Blob([page.text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `syamilah-${page.bookId}-${page.pageId}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handlePustaka = () => {
    setActiveNav('Pustaka')
    document.getElementById('pustaka-offline')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span>Maktabah</span>
        </div>
        <div className="header-actions">
          <button className="icon-button" aria-label="Pemberitahuan">
            <Bell size={20} strokeWidth={1.8} />
            <span className="notification-dot" />
          </button>
          <button className="avatar" aria-label="Profil pengguna">A</button>
        </div>
      </header>

      <section className="content">
        <form className="shamela-search" onSubmit={handleShamelaSearch}>
          <label className="search-box">
            <Search size={20} strokeWidth={1.8} />
            <input
              value={shamelaQuery}
              onChange={(event) => setShamelaQuery(event.target.value)}
              placeholder="Cari teks dalam Maktabah Syamilah"
              aria-label="Cari teks dalam Maktabah Syamilah"
            />
            {shamelaQuery && (
              <button type="button" aria-label="Hapus pencarian Syamilah" onClick={() => setShamelaQuery('')}>
                <X size={16} />
              </button>
            )}
          </label>
          <button className="shamela-submit" type="submit" disabled={!shamelaQuery.trim() || shamelaState === 'loading'}>
            {shamelaState === 'loading' ? 'Mencari…' : shamelaState === 'error' ? 'Coba lagi' : 'Cari Syamilah'}
          </button>
        </form>

        {(shamelaState !== 'idle' || shamelaError) && (
          <section className="shamela-results" aria-live="polite">
            <div className="section-heading">
              <h1>Hasil Maktabah Syamilah</h1>
              {shamelaState === 'success' && <span>{shamelaResults.length} sumber</span>}
            </div>
            {shamelaState === 'loading' && <p className="shamela-message">Menghubungkan ke sumber Syamilah…</p>}
            {shamelaError && <p className="shamela-message error">{shamelaError}</p>}
            {shamelaState === 'success' && shamelaResults.length === 0 && (
              <p className="shamela-message">Tidak ditemukan hasil untuk pencarian ini.</p>
            )}
            {shamelaState === 'success' && shamelaResults.length > 0 && (
              <div className="shamela-list">
                {shamelaResults.map((result) => (
                  <article className="shamela-result" key={`${result.bookId}:${result.pageId}`}>
                    <div className="shamela-result-copy">
                      <h2>{result.title}</h2>
                      {result.author && <p className="shamela-author">{result.author}</p>}
                      {result.excerpt && <p className="shamela-excerpt">{result.excerpt}</p>}
                      {result.citation && <p className="shamela-citation">{result.citation}</p>}
                      <a href={result.url} target="_blank" rel="noreferrer">Buka sumber di shamela.ws</a>
                      {offlinePages.some((page) => page.key === `${result.bookId}:${result.pageId}`) && (
                        <span className="offline-badge">Tersimpan offline</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="shamela-open"
                      onClick={() => handleOpenShamela(result)}
                      disabled={openingPage}
                    >
                      {openingPage ? 'Memuat…' : 'Baca'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="offline-library" id="pustaka-offline">
          <div className="section-heading">
            <h1>Halaman Offline</h1>
            <span>{offlinePages.length} halaman tersimpan</span>
          </div>
          <p className="offline-description">
            Halaman yang sudah dibuka disimpan di perangkat ini. File kitab lengkap tidak disediakan oleh API Syamilah.
          </p>
          {offlineError && <p className="shamela-message error">{offlineError}</p>}
          {!offlineReady && <p className="shamela-message">Memeriksa halaman tersimpan…</p>}
          {offlineReady && offlinePages.length === 0 && (
            <p className="shamela-message">Belum ada halaman tersimpan. Buka hasil pencarian Syamilah saat online untuk menyimpannya.</p>
          )}
          {offlinePages.length > 0 && (
            <div className="offline-list">
              {offlinePages.map((page) => (
                <article className="offline-item" key={page.key}>
                  <button type="button" className="offline-open" onClick={() => handleOpenOfflinePage(page)}>
                    <BookOpen size={18} />
                    <span>
                      <strong>{page.title}</strong>
                      <small>Halaman {page.pageId}{page.author ? ` · ${page.author}` : ''}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="offline-action"
                    aria-label={`Unduh halaman ${page.pageId} sebagai teks`}
                    onClick={() => handleDownloadPage(page)}
                  >
                    <FileDown size={17} />
                  </button>
                  <button
                    type="button"
                    className="offline-action remove"
                    aria-label={`Hapus halaman ${page.pageId} dari offline`}
                    onClick={() => handleRemoveOfflinePage(page.key)}
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="search-row">
          <label className="search-box">
            <Search size={20} strokeWidth={1.8} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul atau penulis"
            />
            {query && (
              <button type="button" aria-label="Hapus pencarian" onClick={() => setQuery('')}>
                <X size={16} />
              </button>
            )}
          </label>
        </div>

        <div className="section-heading">
          <h1>Kategori</h1>
          <button type="button" onClick={() => setCategory('Semua')}>
            Lihat semua <ChevronRight size={16} />
          </button>
        </div>

        <div className="category-list" role="tablist" aria-label="Kategori buku">
          {categories.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={category === item}
              className={category === item ? 'category active' : 'category'}
              onClick={() => setCategory(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="section-heading featured-heading">
          <h1>Rekomendasi</h1>
          <button type="button">
            Lihat semua <ChevronRight size={16} />
          </button>
        </div>

        {filteredBooks.length > 0 ? (
          <div className="book-grid">
            {filteredBooks.map((book) => (
              <article className="book-card" key={book.id}>
                <button
                  className={`book-cover ${book.cover}`}
                  type="button"
                  onClick={() => setSelectedBook(book)}
                  aria-label={`Buka ${book.title}`}
                >
                  <div className="cover-orbit" />
                  <span className="cover-arabic">{book.arabic}</span>
                  <span className="cover-title">{book.title}</span>
                  <span className="cover-author">{book.author}</span>
                </button>
                <div className="book-info">
                  <div>
                    <h2>{book.title}</h2>
                    <p>{book.author}</p>
                  </div>
                  <button
                    type="button"
                    className={saved.includes(book.id) ? 'bookmark saved' : 'bookmark'}
                    onClick={() => toggleSaved(book.id)}
                    aria-label={saved.includes(book.id) ? 'Hapus dari tersimpan' : 'Simpan buku'}
                  >
                    <Bookmark size={18} fill={saved.includes(book.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="book-meta">
                  <span><Star size={13} fill="currentColor" /> {book.rating}</span>
                  <span>{book.pages} halaman</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <BookOpen size={30} />
            <p>Tidak ada buku yang cocok.</p>
          </div>
        )}

        <div className="section-heading continue-heading">
          <h1>Lanjut Membaca</h1>
          <button type="button">
            Riwayat <ChevronRight size={16} />
          </button>
        </div>

        <button className="continue-card" type="button" onClick={() => setSelectedBook(books[1])}>
          <div className="mini-cover blue">
            <span>الأربعين</span>
          </div>
          <div className="continue-info">
            <h2>Hadits Arbain</h2>
            <p><Clock3 size={13} /> Terakhir dibaca kemarin</p>
            <div className="progress-track">
              <span style={{ width: '68%' }} />
            </div>
          </div>
          <span className="progress-label">68%</span>
        </button>
      </section>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        {[
          { label: 'Beranda', icon: Home },
          { label: 'Kategori', icon: Library },
          { label: 'Pustaka', icon: BookOpen, action: handlePustaka },
          { label: 'Profil', icon: UserRound },
        ].map(({ label, icon: Icon, action }) => (
          <button
            type="button"
            className={activeNav === label ? 'nav-item active' : 'nav-item'}
            onClick={action || (() => setActiveNav(label))}
            key={label}
          >
            <Icon size={21} strokeWidth={1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {selectedBook && (
        <div className="reader-overlay" role="dialog" aria-modal="true">
          <button className="reader-back" type="button" onClick={() => setSelectedBook(null)}>
            <ArrowLeft size={20} /> Kembali
          </button>
          <div className="reader">
            <div className={`reader-cover ${selectedBook.cover}`}>
              <span>{selectedBook.arabic}</span>
            </div>
            <h2>{selectedBook.title}</h2>
            <p>{selectedBook.author}</p>
            {selectedBook.pageText ? (
              <div className="reader-text" dir="auto">{selectedBook.pageText}</div>
            ) : selectedBook.shamelaUrl ? (
              <p className="reader-empty">Halaman ini tidak mengembalikan teks untuk ditampilkan.</p>
            ) : null}
            {selectedBook.shamelaUrl ? (
              <>
                {selectedBook.offlineKey && (
                  <button type="button" className="read-button secondary" onClick={() => handleDownloadPage({
                    text: selectedBook.pageText,
                    bookId: selectedBook.bookId,
                    pageId: selectedBook.pageId,
                  })}>
                    <FileDown size={17} /> Unduh halaman .txt
                  </button>
                )}
                <a className="read-button" href={selectedBook.shamelaUrl} target="_blank" rel="noreferrer">
                  Buka teks asli di Syamilah
                </a>
              </>
            ) : (
              <button type="button" className="read-button">Mulai Membaca</button>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

export default App
