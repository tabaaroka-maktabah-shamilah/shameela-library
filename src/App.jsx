import React, { useMemo, useState } from 'react'
import {
  Search, BookOpen, Bookmark, History, Home, Library,
  ChevronRight, Menu, ExternalLink, X
} from 'lucide-react'

const categories = [
  ['Tafsir & Ulumul Qur’an', 'Penafsiran, asbabun nuzul, qira’at'],
  ['Hadis & Ulumul Hadis', 'Kutub hadis, syarah, musthalah'],
  ['Fiqih', 'Ibadah, muamalah, munakahat, jinayat'],
  ['Ushul Fiqih', 'Dalil, istinbath, metode hukum'],
  ['Qawaid Fiqhiyyah', 'Kaidah dan dhawabith fiqih'],
  ['Aqidah & Ilmu Kalam', 'Tauhid, firqah, dan pemikiran'],
  ['Nahwu', 'I’rab dan struktur bahasa Arab'],
  ['Sharaf', 'Bentuk kata dan tashrif'],
  ['Balaghah', 'Ma’ani, bayan, dan badi’'],
  ['Tasawuf & Akhlak', 'Tazkiyatun nafs dan adab'],
  ['Tarikh & Sirah', 'Sejarah Islam dan biografi'],
  ['Faraidh', 'Ilmu waris dan pembagiannya'],
  ['Bahasa Arab', 'Leksikon, sastra, dan pembelajaran'],
  ['Perbandingan Mazhab', 'Kajian lintas mazhab']
]

const samples = [
  'Al-Umm — Imam al-Syafi’i',
  'Al-Majmu’ Syarh al-Muhadzdzab — Imam an-Nawawi',
  'Tafsir Ibn Kathir — Ibn Kathir',
  'Fath al-Bari — Ibn Hajar al-‘Asqalani'
]

function getSources(data) {
  if (!data) return []

  if (Array.isArray(data)) {
    return data.filter(item => item && typeof item === 'object')
  }

  const possibleSources = [
    data?.evidence?.sources,
    data?.result?.evidence?.sources,
    data?.structuredContent?.evidence?.sources,
    data?.sources,
    data?.result?.sources
  ]

  for (const sources of possibleSources) {
    if (Array.isArray(sources)) return sources
  }

  return []
}

function getCitationUrl(source) {
  const markdown = source?.citation?.markdown || ''
  const match = markdown.match(/\]\((https?:\/\/[^)]+)\)/)
  return match ? match[1] : ''
}

function getBookTitle(source) {
  const markdown = source?.citation?.markdown || ''
  const match = markdown.match(/\[([^\]]+)\]/)

  return (
    source?.book_title ||
    source?.title ||
    source?.book?.title ||
    source?.book_name ||
    (match ? match[1].replace(/\s*\([^)]*\)\s*$/, '') : '') ||
    `Kitab ID ${source?.book_id || '-'}`
  )
}

function getPageLabel(source) {
  const markdown = source?.citation?.markdown || ''
  const match = markdown.match(/\(([^)]*)\)/)

  if (match) return match[1]

  return source?.page_id ? `Halaman ${source.page_id}` : 'Halaman tidak diketahui'
}

function getSnippet(source) {
  const value =
    source?.text ||
    source?.content ||
    source?.excerpt ||
    source?.snippet ||
    ''

  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value.map(item => typeof item === 'string' ? item : '').join(' ')
  }

  return ''
}

function SearchResultCard({ source }) {
  const title = getBookTitle(source)
  const snippet = getSnippet(source)
  const url = getCitationUrl(source)
  const page = getPageLabel(source)

  return (
    <article className="searchResultCard">
      <div className="resultTop">
        <div className="bookIcon">
          <BookOpen size={21} />
        </div>
        <div className="resultTitle">
          <b>{title}</b>
          <small>{page}</small>
        </div>
      </div>

      {source?.author && (
        <div className="resultAuthor">
          Pengarang: {source.author}
        </div>
      )}

      {snippet && (
        <p className="resultSnippet" dir="auto">
          {snippet.length > 700
            ? `${snippet.slice(0, 700)}…`
            : snippet}
        </p>
      )}

      <div className="resultBottom">
        <span className="sourceLabel">
          Maktabah Shamela
        </span>

        {url ? (
          <a
            className="readButton"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <BookOpen size={16} />
            Buka Kitab
            <ExternalLink size={14} />
          </a>
        ) : (
          <span className="pageLabel">
            ID halaman: {source?.page_id || '-'}
          </span>
        )}
      </div>
    </article>
  )
}

export default function App() {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('Beranda')
  const [selected, setSelected] = useState(null)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const filtered = useMemo(
    () => categories.filter(c =>
      c[0].toLowerCase().includes(query.toLowerCase()) ||
      c[1].toLowerCase().includes(query.toLowerCase())
    ),
    [query]
  )

  const sources = useMemo(() => getSources(results), [results])

  async function search() {
    if (!query.trim()) return

    setLoading(true)
    setResults(null)
    setError('')

    try {
      const response = await fetch('/api/shamela/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ q: query.trim() })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data?.error || 'Pencarian Shamela gagal.'
        )
      }

      setResults(data.result ?? data)

    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat mencari kitab.')
    } finally {
      setLoading(false)
    }
  }

  function openCategory(category) {
    setSelected(category)
  }

  return (
    <div className="app">

      <header>
        <div className="brand">
          <div className="brandIcon">
            <BookOpen size={23} />
          </div>
          <div>
            <b>SHAMEELA</b>
            <small>LIBRARY · PERPUSTAKAAN DIGITAL</small>
          </div>
        </div>

        <button className="iconBtn" aria-label="Menu">
          <Menu />
        </button>
      </header>

      <main>

        <section className="hero">
          <span className="eyebrow">
            PERPUSTAKAAN KITAB ISLAM
          </span>

          <h1>
            Jelajahi khazanah<br />
            <em>keilmuan Islam.</em>
          </h1>

          <p>
            Temukan kitab, ulama, dan pembahasan
            dari berbagai disiplin ilmu.
          </p>

          <div className="search">
            <Search size={19} />

            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && search()}
              placeholder="Cari frasa Arab, judul kitab, atau pengarang…"
            />

            <button onClick={search} disabled={loading}>
              {loading ? 'Mencari…' : 'Cari'}
            </button>
          </div>
        </section>

        {query && (
          <section className="section">
            <div className="sectionHead">
              <h2>Hasil kategori</h2>
              <span>{filtered.length} kategori</span>
            </div>

            {filtered.length > 0 ? (
              <div className="grid">
                {filtered.map((c, i) => (
                  <button
                    className="category"
                    key={i}
                    onClick={() => openCategory(c)}
                  >
                    <span className="catIcon">
                      <BookOpen />
                    </span>

                    <span>
                      <b>{c[0]}</b>
                      <small>{c[1]}</small>
                    </span>

                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted">
                Tidak ada kategori yang cocok.
              </p>
            )}
          </section>
        )}

        {loading && (
          <section className="section">
            <div className="loadingBox">
              <BookOpen size={25} />
              <p>Sedang mencari dalam Maktabah Shamela…</p>
            </div>
          </section>
        )}

        {error && (
          <section className="section">
            <div className="errorBox">
              <b>Pencarian gagal</b>
              <p>{error}</p>
            </div>
          </section>
        )}

        {results && !loading && (
          <section className="section">
            <div className="sectionHead">
              <div>
                <span className="eyebrow">
                  MAKTABAH SHAMELA
                </span>
                <h2>Hasil pencarian</h2>
              </div>

              <span>
                {sources.length} hasil
              </span>
            </div>

            {sources.length > 0 ? (
              <div className="resultsList">
                {sources.map((source, index) => (
                  <SearchResultCard
                    key={`${source.book_id || 'book'}-${source.page_id || index}-${index}`}
                    source={source}
                  />
                ))}
              </div>
            ) : (
              <div className="emptyBox">
                <BookOpen size={30} />
                <b>Hasil belum dapat ditampilkan</b>
                <p>
                  Data pencarian diterima, tetapi format
                  sumber kitab belum dikenali.
                </p>
                <details>
                  <summary>Lihat data teknis</summary>
                  <pre className="mcpOutput">
                    {JSON.stringify(results, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </section>
        )}

        {!query && (
          <>
            <section className="section">
              <div className="sectionHead">
                <div>
                  <span className="eyebrow">JELAJAHI</span>
                  <h2>Kategori keilmuan</h2>
                </div>
                <span>14 kategori</span>
              </div>

              <div className="grid">
                {categories.map((c, i) => (
                  <button
                    className="category"
                    key={i}
                    onClick={() => openCategory(c)}
                  >
                    <span className="catIcon">
                      <BookOpen />
                    </span>

                    <span>
                      <b>{c[0]}</b>
                      <small>{c[1]}</small>
                    </span>

                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </section>

            <section className="section">
              <div className="sectionHead">
                <div>
                  <span className="eyebrow">MULAI MEMBACA</span>
                  <h2>Kitab pilihan</h2>
                </div>
                <span className="muted">Contoh katalog</span>
              </div>

              {samples.map((s, i) => (
                <div className="book" key={i}>
                  <div className="bookIcon">
                    <BookOpen />
                  </div>

                  <div>
                    <b>{s.split(' — ')[0]}</b>
                    <small>{s.split(' — ')[1]}</small>
                  </div>

                  <Bookmark size={18} />
                </div>
              ))}
            </section>
          </>
        )}

        {selected && (
          <div
            className="modalBackdrop"
            onClick={() => setSelected(null)}
          >
            <div
              className="modal"
              onClick={e => e.stopPropagation()}
            >
              <button
                className="close"
                onClick={() => setSelected(null)}
              >
                <X />
              </button>

              <span className="eyebrow">KATEGORI</span>
              <h2>{selected[0]}</h2>
              <p>{selected[1]}</p>

              <div className="notice">
                Cari kitab dan pembahasan dalam kategori ini
                melalui database Maktabah Shamela.
              </div>

              <button
                className="primary"
                onClick={() => {
                  setQuery(selected[0])
                  setSelected(null)
                }}
              >
                Cari dalam kategori
              </button>
            </div>
          </div>
        )}

      </main>

      <nav>
        <button
          className={tab === 'Beranda' ? 'active' : ''}
          onClick={() => {
            setTab('Beranda')
            setQuery('')
            setResults(null)
            setError('')
          }}
        >
          <Home />
          <small>Beranda</small>
        </button>

        <button
          className={tab === 'Kategori' ? 'active' : ''}
          onClick={() => {
            setTab('Kategori')
            setQuery('')
            setResults(null)
          }}
        >
          <Library />
          <small>Kategori</small>
        </button>

        <button
          className={tab === 'Favorit' ? 'active' : ''}
          onClick={() => setTab('Favorit')}
        >
          <Bookmark />
          <small>Favorit</small>
        </button>

        <button
          className={tab === 'Riwayat' ? 'active' : ''}
          onClick={() => setTab('Riwayat')}
        >
          <History />
          <small>Riwayat</small>
        </button>
      </nav>

      <footer>
        SHAMEELA LIBRARY <span>•</span> Versi pengembangan
      </footer>

    </div>
  )
}
