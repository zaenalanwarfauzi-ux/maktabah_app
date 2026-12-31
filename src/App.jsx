import { useMemo, useState } from 'react'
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
} from 'lucide-react'
import { openShamelaPage, searchShamela } from './shamela'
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
      setSelectedBook({
        title: result.title,
        author: result.author,
        arabic: 'الشاملة',
        cover: 'green',
        shamelaUrl: result.url,
        pageText: page?.text || page?.body || page?.content || '',
      })
    } catch (error) {
      setShamelaError(error instanceof Error ? error.message : 'Halaman Syamilah gagal dibuka.')
    } finally {
      setOpeningPage(false)
    }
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
            {shamelaState === 'loading' ? 'Mencari…' : 'Cari Syamilah'}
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
          { label: 'Pustaka', icon: BookOpen },
          { label: 'Profil', icon: UserRound },
        ].map(({ label, icon: Icon }) => (
          <button
            type="button"
            className={activeNav === label ? 'nav-item active' : 'nav-item'}
            onClick={() => setActiveNav(label)}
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
              <a className="read-button" href={selectedBook.shamelaUrl} target="_blank" rel="noreferrer">
                Buka teks asli di Syamilah
              </a>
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
