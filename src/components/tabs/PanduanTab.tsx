import { BookOpen, Copy, Heart, Search, ChevronDown } from "lucide-react";
import type { PanduanTabProps } from "./types";
import Phase3ContentPanel from "../Phase3ContentPanel";

export default function PanduanTab({visibleDuas,duaSearch,setDuaSearch,showDuaFavorites,setShowDuaFavorites,duaFavorites,duaCategory,setDuaCategory,duaCategories,setDuaFavoritesList,copyDua,copiedDua}:PanduanTabProps){
  return <div className="mt-5 grid gap-4">
    <Phase3ContentPanel mode="utilities"/>
    <section className="dua-panel">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow-dark">REFERENSI IBADAH</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Doa & Dzikir Harian</h2></div><span className="dua-offline"><BookOpen size={14}/> Tersedia offline</span></div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="dua-search"><Search size={16}/><input value={duaSearch} onChange={e=>setDuaSearch(e.target.value)} placeholder="Cari bacaan…" aria-label="Cari bacaan"/></label>
        <button className={`dua-filter-button ${showDuaFavorites?"active":""}`} onClick={()=>setShowDuaFavorites(v=>!v)}><Heart size={15}/> Favorit ({duaFavorites.length})</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{duaCategories.map(category=><button key={category} className={`dua-category ${duaCategory===category?"active":""}`} onClick={()=>setDuaCategory(category)}>{category}</button>)}</div>
      <div className="mt-3 grid gap-2">
        {visibleDuas.map(item=><details className="dua-accordion" key={item.id}>
          <summary><span><small>{item.category}</small><strong>{item.title}</strong></span><ChevronDown size={17}/></summary>
          <div className="dua-accordion-content">
            <p className="dua-arabic" lang="ar" dir="rtl">{item.arabic}</p>
            <p className="mt-3 text-sm leading-6 text-[#34483c]">{item.latin}</p>
            <p className="mt-2 text-sm leading-6 text-[#68776e]">{item.meaning}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0eb] pt-3"><span className="text-xs text-[#849087]">Sumber: {item.source}</span><div className="flex gap-2"><button className={`dua-favorite ${duaFavorites.includes(item.id)?"active":""}`} onClick={()=>setDuaFavoritesList(v=>v.includes(item.id)?v.filter(id=>id!==item.id):[...v,item.id])} aria-label="Favorit"><Heart size={16}/></button><button className="dua-copy" onClick={()=>void copyDua(item)}><Copy size={14}/>{copiedDua===item.id?"Tersalin":"Salin"}</button></div></div>
          </div>
        </details>)}
        {visibleDuas.length===0&&<p className="py-6 text-center text-sm text-[#849087]">Bacaan tidak ditemukan.</p>}
      </div>
      <p className="mt-3 text-xs text-[#849087]">Bacaan yang sudah tersedia tersimpan sebagai koleksi lokal sehingga tetap dapat dibuka tanpa internet. Rujukan hadis dicantumkan pada setiap bacaan.</p>
    </section>
  </div>;
}
