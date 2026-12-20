import React, { useMemo, useState } from 'react'
import {
  Search, BookOpen, Bookmark, History, Home, Library,
  ChevronRight, Menu, ExternalLink, X, MessageCircle,
  Sparkles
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

  if (Array.isArray(data)) return data

  return (
    data?.sources ||
    data?.evidence?.sources ||
    data?.result?.evidence?.sources ||
    []
  )
}

function getCitationUrl(source) {
  const markdown = source?.citation?.markdown || ''
  const match = markdown.match(/\]\((https?:\/\/[^)]+)\)/)

  return match ? match[1] : ''
}

function getCitationLabel(source) {
  const markdown = source?.citation?.markdown || ''
  const match = markdown.match(/\[([^\]]+)\]/)

  return match ? match[1].trim() : ''
}

function splitCitationLabel(label) {
  const text = String(label || '').trim()

  // Format: Nama Kitab (٣٤/ ٥٨)
  const parentheses = text.match(
    /^(.*?)\s*\(([٠-٩0-9]+)\s*\/\s*([٠-٩0-9]+)\)$/
  )

  if (parentheses) {
    return {
      title: parentheses[1].trim(),
      volume: parentheses[2],
      page: parentheses[3]
    }
  }

  // Format: Nama Kitab٣٤/ ٥٨
  const suffix = text.match(
    /^(.*?)\s*([٠-٩0-9]+)\s*\/\s*([٠-٩0-9]+)$/
  )

  if (suffix) {
    return {
      title: suffix[1].trim(),
      volume: suffix[2],
      page: suffix[3]
    }
  }

  return {
    title: text,
    volume: '',
    page: ''
  }
}

function getBookTitle(source) {
  const citation = splitCitationLabel(getCitationLabel(source))

  return (
    source?.book_title ||
    citation.title ||
    source?.book_name ||
    source?.title ||
    `Kitab ID ${source?.book_id || '-'}`
  )
}

function getPageLabel(source) {
  const citation = splitCitationLabel(getCitationLabel(source))

  if (citation.volume && citation.page) {
    return `Jilid ${citation.volume} · Halaman ${citation.page}`
  }

  if (source?.page_id) {
    return `Halaman ${source.page_id}`
  }

  return 'Halaman tidak diketahui'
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
    return value
      .map(item => typeof item === 'string' ? item : '')
      .join(' ')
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
          <b dir="auto">{title}</b>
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

        {url && (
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
        )}
      </div>
    </article>
  )
}

export default function App() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('search')
  const [tab, setTab] = useState('Beranda')
  const [selected, setSelected] = useState(null)

  const [results, setResults] = useState(null)
  const [answer, setAnswer] = useState('')
  const [sources, setSources] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const filtered = useMemo(
    () => categories.filter(c =>
      c[0].toLowerCase().includes(query.toLowerCase()) ||
      c[1].toLowerCase().includes(query.toLowerCase())
    ),
    [query]
  )

  async function searchBooks() {
    if (!query.trim()) return

    setLoading(true)
    setResults(null)
    setAnswer('')
    setSources([])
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
        throw new Error(data.error || 'Pencarian gagal.')
      }

      const result = data.result ?? data

      setResults(result)
      setSources(getSources(result))

    } catch (err) {
      setError(err.message || 'Terjadi kesalahan.')
    } finally {
      setLoading(false)
    }
  }

  async function askQuestion() {
    if (!query.trim()) return

    setLoading(true)
    setAnswer('')
    setSources([])
    setResults(null)
    setError('')

    try {
      const response = await fetch('/api/shamela/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question: query.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Gagal memproses pertanyaan.'
        )
      }

      setAnswer(data.answer || 'Belum ada jawaban.')
      setSources(data.sources || [])

    } catch (err) {
      setError(err.message || 'Terjadi kesalahan.')
    } finally {
      setLoading(false)
    }
  }

  function submitQuestion() {
    if (mode === 'ask') {
      askQuestion()
    } else {
      searchBooks()
    }
  }

  function openCategory(category) {
    setSelected(category)
  }

  function changeMode(newMode) {
    setMode(newMode)
    setResults(null)
    setAnswer('')
    setSources([])
    setError('')
  }

  return (
    <div className="app">

      <style>{`
        .modeSelector {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 20px;
        }

        .modeButton {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 13px 8px;
          border-radius: 12px;
          border: 1px solid var(--border, #ddd);
          background: var(--card, white);
          color: inherit;
          font-weight: 600;
          cursor: pointer;
        }

        .modeButton.active {
          background: #102b43;
          color: white;
          border-color: #102b43;
        }

        .askIntro {
          padding: 16px;
          border-radius: 14px;
          background: var(--card, #f5f5f5);
          margin-top: 18px;
        }

        .askIntro h3 {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 8px;
        }

        .askIntro p {
          margin: 0;
          line-height: 1.6;
          opacity: .75;
        }

        .answerCard {
          padding: 18px;
          border-radius: 14px;
          background: var(--card, white);
          border: 1px solid var(--border, #ddd);
          line-height: 1.8;
          margin-top: 15px;
        }

        .answerText {
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .answerHeading {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 15px;
          font-weight: 700;
        }

        .sourceHeading {
          margin: 25px 0 12px;
        }

        .questionExamples {
          display: grid;
          gap: 9px;
          margin-top: 15px;
        }

        .exampleButton {
          text-align: left;
          padding: 12px;
          border: 1px solid var(--border, #ddd);
          border-radius: 10px;
          background: var(--card, white);
          color: inherit;
          cursor: pointer;
        }

        .exampleButton:hover {
          border-color: #547c9b;
        }

        .loadingBox, .errorBox {
          padding: 20px;
          border-radius: 12px;
          background: var(--card, #f5f5f5);
          margin-top: 15px;
        }

        .errorBox {
          color: #b42318;
        }

        .resultsList {
          display: grid;
          gap: 13px;
        }

        .resultTitle {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .resultTitle b {
          overflow-wrap: anywhere;
          line-height: 1.6;
        }

        .resultTitle small {
          opacity: .7;
          font-size: 12px;
        }

        .resultSnippet {
          line-height: 1.9;
          overflow-wrap: anywhere;
          text-align: right;
          font-size: 15px;
        }

        .resultAuthor {
          font-size: 13px;
          opacity: .7;
          margin-top: 10px;
        }

        .resultBottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 15px;
        }

        .sourceLabel {
          font-size: 12px;
          opacity: .65;
        }

        .readButton {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 12px;
          border-radius: 9px;
          background: #102b43;
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 600;
        }

        .readButton:hover {
          opacity: .85;
        }
      `}</style>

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

          <div className="modeSelector">
            <button
              className={`modeButton ${mode === 'search' ? 'active' : ''}`}
              onClick={() => changeMode('search')}
            >
              <BookOpen size={18} />
              Cari Kitab
            </button>

            <button
              className={`modeButton ${mode === 'ask' ? 'active' : ''}`}
              onClick={() => changeMode('ask')}
            >
              <MessageCircle size={18} />
              Tanya Masalah
            </button>
          </div>

          <div className="search">
            {mode === 'ask'
              ? <MessageCircle size={19} />
              : <Search size={19} />
            }

            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e =>
                e.key === 'Enter' && submitQuestion()
              }
              placeholder={
                mode === 'ask'
                  ? 'Tanyakan masalah fikih atau keislaman…'
                  : 'Cari frasa Arab, judul kitab, atau pengarang…'
              }
            />

            <button
              onClick={submitQuestion}
              disabled={loading}
            >
              {loading
                ? 'Memproses…'
                : mode === 'ask'
                  ? 'Tanya'
                  : 'Cari'
              }
            </button>
          </div>

          {mode === 'ask' && (
            <div className="askIntro">
              <h3>
                <Sparkles size={18} /> Tanya Masalah
              </h3>

              <p>
                Ajukan persoalan menggunakan bahasa sehari-hari.
                AI akan mencari referensi dari kitab-kitab
                Maktabah Shamela sebelum menyusun jawaban.
              </p>

              <div className="questionExamples">
                {[
                  'Apa hukum merokok menurut ulama?',
                  'Bagaimana hukum sogok untuk mendapatkan pekerjaan?',
                  'Bagaimana hukum tayamum di pesawat?',
                  'Apa perbedaan pendapat empat mazhab tentang qunut Subuh?'
                ].map((example, i) => (
                  <button
                    key={i}
                    className="exampleButton"
                    onClick={() => setQuery(example)}
                  >
                    {example}
                    <ChevronRight
                      size={15}
                      style={{ float: 'right' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {mode === 'search' && query && (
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
              <Sparkles size={25} />
              <p>
                {mode === 'ask'
                  ? 'AI sedang menelusuri kitab dan menyusun jawaban…'
                  : 'Sedang mencari dalam Maktabah Shamela…'
                }
              </p>
            </div>
          </section>
        )}

        {error && (
          <section className="section">
            <div className="errorBox">
              <b>Terjadi kesalahan</b>
              <p>{error}</p>
            </div>
          </section>
        )}

        {mode === 'ask' && answer && !loading && (
          <section className="section">
            <div className="sectionHead">
              <div>
                <span className="eyebrow">
                  SHAMEELA AI
                </span>
                <h2>Hasil pembahasan</h2>
              </div>
            </div>

            <article className="answerCard">
              <div className="answerHeading">
                <Sparkles size={20} />
                Jawaban berdasarkan sumber
              </div>

              <div className="answerText">
                {answer}
              </div>
            </article>

            <div className="sourceHeading">
              <span className="eyebrow">
                REFERENSI
              </span>
              <h2>Sumber kitab</h2>
              <p>
                {sources.length} sumber ditemukan.
              </p>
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
              <p className="muted">
                Tidak ada referensi kitab yang dikembalikan.
              </p>
            )}

            <p className="muted" style={{ marginTop: 18 }}>
              Jawaban AI merupakan bahan penelitian awal.
              Periksa kembali teks kitab dan konteks pendapat
              ulama sebelum mengutipnya.
            </p>
          </section>
        )}

        {mode === 'search' && results && !loading && (
          <section className="section">
            <div className="sectionHead">
              <div>
                <span className="eyebrow">
                  MAKTABAH SHAMELA
                </span>
                <h2>Hasil pencarian</h2>
              </div>

              <span>{sources.length} hasil</span>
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
                  Format sumber belum dikenali.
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

        {!query && mode === 'search' && (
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
                  setMode('search')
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
            setMode('search')
            setResults(null)
            setAnswer('')
            setSources([])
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
            setMode('search')
            setResults(null)
            setAnswer('')
            setSources([])
            setError('')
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
