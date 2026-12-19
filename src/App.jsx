import React, {useMemo, useState} from 'react'
import {Search, BookOpen, Bookmark, History, Home, Library, ChevronRight, Menu} from 'lucide-react'

const categories = [
 ['Tafsir & Ulumul Qur’an','Penafsiran, asbabun nuzul, qira’at'],
 ['Hadis & Ulumul Hadis','Kutub hadis, syarah, musthalah'],
 ['Fiqih','Ibadah, muamalah, munakahat, jinayat'],
 ['Ushul Fiqih','Dalil, istinbath, metode hukum'],
 ['Qawaid Fiqhiyyah','Kaidah dan dhawabith fiqih'],
 ['Aqidah & Ilmu Kalam','Tauhid, firqah, dan pemikiran'],
 ['Nahwu','I’rab dan struktur bahasa Arab'],
 ['Sharaf','Bentuk kata dan tashrif'],
 ['Balaghah','Ma’ani, bayan, dan badi’'],
 ['Tasawuf & Akhlak','Tazkiyatun nafs dan adab'],
 ['Tarikh & Sirah','Sejarah Islam dan biografi'],
 ['Faraidh','Ilmu waris dan pembagiannya'],
 ['Bahasa Arab','Leksikon, sastra, dan pembelajaran'],
 ['Perbandingan Mazhab','Kajian lintas mazhab']
]
const samples = ['Al-Umm — Imam al-Syafi’i','Al-Majmu’ Syarh al-Muhadzdzab — Imam an-Nawawi','Tafsir Ibn Kathir — Ibn Kathir','Fath al-Bari — Ibn Hajar al-‘Asqalani']
export default function App(){
 const [query,setQuery]=useState(''), [tab,setTab]=useState('Beranda'), [selected,setSelected]=useState(null), [results,setResults]=useState(null), [loading,setLoading]=useState(false)
 const filtered=useMemo(()=>categories.filter(c=>c[0].toLowerCase().includes(query.toLowerCase())||c[1].toLowerCase().includes(query.toLowerCase())),[query])
 async function search(){
   if(!query.trim()) return
   setLoading(true); setResults(null)
   try {
     const r=await fetch('/api/shamela/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:query})})
     if(!r.ok) throw new Error('API Shamela belum dapat dihubungi')
     const data=await r.json(); setResults(data.result ?? data)
   } catch { setResults([]) }
   finally {setLoading(false)}
 }
 return <div className="app">
  <header><div className="brand"><div className="brandIcon"><BookOpen size={23}/></div><div><b>SHAMEELA</b><small>LIBRARY · PERPUSTAKAAN DIGITAL</small></div></div><button className="iconBtn" aria-label="Menu"><Menu/></button></header>
  <main>
   <section className="hero"><span className="eyebrow">PERPUSTAKAAN KITAB ISLAM</span><h1>Jelajahi khazanah<br/><em>keilmuan Islam.</em></h1><p>Temukan kitab, ulama, dan pembahasan dari berbagai disiplin ilmu.</p>
    <div className="search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&search()} placeholder="Cari frasa Arab, judul kitab, atau pengarang…"/><button onClick={search}>Cari</button></div>
   </section>
   {query && <section className="section"><div className="sectionHead"><h2>Hasil kategori</h2><span>{filtered.length} kategori</span></div><div className="grid">{filtered.map((c,i)=><button className="category" key={i} onClick={()=>setSelected(c)}><span className="catIcon"><BookOpen/></span><span><b>{c[0]}</b><small>{c[1]}</small></span><ChevronRight size={18}/></button>)}</div></section>}
   {results && <section className="section"><div className="sectionHead"><h2>Hasil pencarian Shamela</h2></div><pre className="mcpOutput">{typeof results === 'string' ? results : JSON.stringify(results,null,2)}</pre></section>}
   {!query && <><section className="section"><div className="sectionHead"><div><span className="eyebrow">JELAJAHI</span><h2>Kategori keilmuan</h2></div><span>14 kategori</span></div><div className="grid">{categories.map((c,i)=><button className="category" key={i} onClick={()=>setSelected(c)}><span className="catIcon"><BookOpen/></span><span><b>{c[0]}</b><small>{c[1]}</small></span><ChevronRight size={18}/></button>)}</div></section>
   <section className="section"><div className="sectionHead"><div><span className="eyebrow">MULAI MEMBACA</span><h2>Kitab pilihan</h2></div><span className="muted">Contoh katalog</span></div>{samples.map((s,i)=><div className="book" key={i}><div className="bookIcon"><BookOpen/></div><div><b>{s.split(' — ')[0]}</b><small>{s.split(' — ')[1]}</small></div><Bookmark size={18}/></div>)}</section></>}
   {selected && <div className="modalBackdrop" onClick={()=>setSelected(null)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setSelected(null)}>✕</button><span className="eyebrow">KATEGORI</span><h2>{selected[0]}</h2><p>{selected[1]}</p><div className="notice">Katalog kitab untuk kategori ini akan diisi melalui kurasi kategori dan hasil pencarian database Shamela.</div><button className="primary" onClick={()=>{setQuery(selected[0]);setSelected(null)}}>Cari dalam kategori</button></div></div>}
  </main>
  <nav><button className={tab==='Beranda'?'active':''} onClick={()=>{setTab('Beranda');setQuery('');setResults(null)}}><Home/><small>Beranda</small></button><button onClick={()=>{setTab('Kategori');setQuery('')}}><Library/><small>Kategori</small></button><button onClick={()=>setTab('Favorit')}><Bookmark/><small>Favorit</small></button><button onClick={()=>setTab('Riwayat')}><History/><small>Riwayat</small></button></nav>
  <footer>SHAMEELA LIBRARY <span>•</span> Versi awal / prototype</footer>
 </div>
}
