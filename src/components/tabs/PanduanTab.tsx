import { BookOpen, Copy, Heart, Search } from "lucide-react";
import type { PanduanTabProps } from "./types";
import Phase3ContentPanel from "../Phase3ContentPanel";

export default function PanduanTab({
  visibleDuas, duaSearch, setDuaSearch, showDuaFavorites, setShowDuaFavorites,
  duaFavorites, duaCategory, setDuaCategory, duaCategories, setDuaFavoritesList,
  copyDua, copiedDua,
}: PanduanTabProps) {
  return (
    <>

    <Phase3ContentPanel mode="library" />

    <section className="mt-5">
      <article className="dua-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">PANDUAN IBADAH</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Doa & dzikir harian</h2><p className="mt-1 text-sm text-[#77847b]">Kumpulan bacaan Arab, latin, arti, dan sumber rujukan.</p></div>
          <span className="dua-offline"><BookOpen size={14}/> Bisa dibuka offline</span>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="dua-search"><Search size={16}/><input value={duaSearch} onChange={event=>setDuaSearch(event.target.value)} placeholder="Cari doa atau kata kunci…" aria-label="Cari doa"/></label>
          <button className={`dua-filter-button ${showDuaFavorites ? "active" : ""}`} onClick={()=>setShowDuaFavorites(value=>!value)}><Heart size={15} fill={showDuaFavorites ? "currentColor" : "none"}/> Favorit ({duaFavorites.length})</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {duaCategories.map(category=><button key={category} className={`dua-category ${duaCategory===category ? "active" : ""}`} onClick={()=>setDuaCategory(category)}>{category}</button>)}
        </div>
        <div className="mt-4 grid gap-3">
          {visibleDuas.map(item=><article className="dua-item" key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <div><span className="dua-tag">{item.category}</span><h3 className="mt-2 text-base font-semibold text-[#1b3028]">{item.title}</h3></div>
              <button className={`dua-favorite ${duaFavorites.includes(item.id) ? "active" : ""}`} onClick={()=>setDuaFavoritesList(value=>value.includes(item.id) ? value.filter(id=>id!==item.id) : [...value,item.id])} aria-label={duaFavorites.includes(item.id) ? "Hapus dari favorit" : "Tambah ke favorit"}><Heart size={17} fill={duaFavorites.includes(item.id) ? "currentColor" : "none"}/></button>
            </div>
            <p className="dua-arabic mt-4" lang="ar" dir="rtl">{item.arabic}</p>
            <div className="mt-4"><p className="text-[10px] font-bold tracking-[.15em] text-[#9a865a]">LATIN</p><p className="mt-1 text-sm leading-7 text-[#34483c]">{item.latin}</p></div>
            <div className="mt-3"><p className="text-[10px] font-bold tracking-[.15em] text-[#9a865a]">ARTI</p><p className="mt-1 text-sm leading-6 text-[#77847b]">{item.meaning}</p></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0eb] pt-3"><span className="text-xs text-[#849087]">Sumber: {item.source}</span><button className="dua-copy" onClick={()=>void copyDua(item)}><Copy size={14}/>{copiedDua===item.id ? "Tersalin" : "Salin doa"}</button></div>
          </article>)}
          {visibleDuas.length===0 && <div className="rounded-xl border border-dashed border-[#dfe5dc] px-4 py-8 text-center text-sm text-[#849087]">Doa tidak ditemukan. Coba kata kunci atau kategori lain.</div>}
        </div>
        <p className="mt-4 text-[11px] leading-5 text-[#929c94]">Konten awal disusun dari ayat Al-Qur'an dan hadis yang dicantumkan pada tiap bacaan. Ejaan latin dapat memiliki variasi transliterasi.</p>
      </article>
    </section>


    </>
  );
}
