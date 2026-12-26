import { useEffect, useMemo, useState } from "react";
import { BookOpen, Copy, Heart, Search, ChevronDown, Wifi, WifiOff } from "lucide-react";
import type { PanduanTabProps } from "./types";
import Phase3ContentPanel from "../Phase3ContentPanel";

type DuaItem={id:string;title:string;category:"Setelah salat"|"Setelah azan"|"Harian";arabic:string;latin:string;meaning:string;source:string};
type DuaApiItem={id:number;nama?:string;ar?:string;tr?:string;idn?:string;grup?:string;tag?:string[];tentang?:string};
const CACHE_KEY="jadwal-ibadah-doa-api-cache-v1";
function mapDua(item:DuaApiItem):DuaItem{
  const group=(item.grup??"").toLowerCase();
  const category: DuaItem["category"]=group.includes("salat")||group.includes("shalat")?"Setelah salat":group.includes("azan")?"Setelah azan":"Harian";
  return {id:"equran-"+item.id,title:item.nama??"Doa dan dzikir",category,arabic:item.ar??"",latin:item.tr??"",meaning:item.idn??"",source:item.tentang??("EQuran.id · "+(item.grup??"Doa & Dzikir"))};
}
export default function PanduanTab({visibleDuas,duaSearch,setDuaSearch,showDuaFavorites,setShowDuaFavorites,duaFavorites,duaCategory,setDuaCategory,duaCategories,setDuaFavoritesList,copyDua,copiedDua}:PanduanTabProps){
  const [remoteDuas,setRemoteDuas]=useState<DuaItem[]>([]);
  const [online,setOnline]=useState(()=>navigator.onLine);
  const [loading,setLoading]=useState(false);
  const [sourceMessage,setSourceMessage]=useState("");
  useEffect(()=>{
    const onOnline=()=>setOnline(true),onOffline=()=>setOnline(false);
    window.addEventListener("online",onOnline);window.addEventListener("offline",onOffline);
    return()=>{window.removeEventListener("online",onOnline);window.removeEventListener("offline",onOffline);};
  },[]);
  useEffect(()=>{
    let active=true;
    try{const raw=localStorage.getItem(CACHE_KEY);if(raw){const cached=JSON.parse(raw) as DuaItem[];if(Array.isArray(cached)&&cached.length)setRemoteDuas(cached);}}catch{/* ignore broken cache */}
    if(!navigator.onLine)return()=>{active=false;};
    setLoading(true);
    void fetch("https://equran.id/api/doa",{headers:{Accept:"application/json"}})
      .then(async response=>{if(!response.ok)throw new Error("HTTP "+response.status);return await response.json() as {status?:string;data?:DuaApiItem[]};})
      .then(payload=>{
        if(!active)return;
        if(payload.status!=="success"||!Array.isArray(payload.data))throw new Error("Format data doa tidak sesuai.");
        const mapped=payload.data.filter(item=>item.ar&&item.idn).map(mapDua);
        if(!mapped.length)throw new Error("Koleksi doa dari server kosong.");
        setRemoteDuas(mapped);setSourceMessage("Koleksi daring EQuran.id berhasil diperbarui.");
        try{localStorage.setItem(CACHE_KEY,JSON.stringify(mapped));}catch{/* cache is optional */}
      })
      .catch(()=>{if(active)setSourceMessage("Menampilkan koleksi tersimpan/offline. Sambungkan internet untuk memperbarui.");})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);
  const items=remoteDuas.length?remoteDuas:visibleDuas;
  const filtered=useMemo(()=>items.filter(item=>{
    const q=duaSearch.toLowerCase().trim();
    return (duaCategory==="Semua"||item.category===duaCategory)&&(!showDuaFavorites||duaFavorites.includes(item.id))&&(!q||(item.title+" "+item.latin+" "+item.meaning+" "+item.source).toLowerCase().includes(q));
  }),[items,duaSearch,duaCategory,showDuaFavorites,duaFavorites]);
  return <div className="mt-5 grid gap-4">
    <Phase3ContentPanel mode="utilities"/>
    <section className="dua-panel">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow-dark">REFERENSI IBADAH</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Doa & Dzikir Harian</h2></div><span className="dua-offline">{online?<Wifi size={14}/>:<WifiOff size={14}/>} {online?"Online":"Offline"}</span></div>
      <p className="mt-2 text-xs text-[#849087]">{loading?"Memperbarui koleksi doa…":sourceMessage||"Koleksi dapat dibuka offline dari cache perangkat."} Sumber daring: EQuran.id.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row"><label className="dua-search"><Search size={16}/><input value={duaSearch} onChange={e=>setDuaSearch(e.target.value)} placeholder="Cari bacaan…" aria-label="Cari bacaan"/></label><button className={`dua-filter-button ${showDuaFavorites?"active":""}`} onClick={()=>setShowDuaFavorites(v=>!v)}><Heart size={15}/> Favorit ({duaFavorites.length})</button></div>
      <div className="mt-3 flex flex-wrap gap-2">{duaCategories.map(category=><button key={category} className={`dua-category ${duaCategory===category?"active":""}`} onClick={()=>setDuaCategory(category)}>{category}</button>)}</div>
      <div className="mt-3 grid gap-2">{filtered.map(item=><details className="dua-accordion" key={item.id}>
        <summary><span><small>{item.category}</small><strong>{item.title}</strong></span><ChevronDown size={17}/></summary>
        <div className="dua-accordion-content"><p className="dua-arabic" lang="ar" dir="rtl">{item.arabic}</p><p className="mt-3 text-sm leading-6 text-[#34483c]">{item.latin}</p><p className="mt-2 text-sm leading-6 text-[#68776e]">{item.meaning}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0eb] pt-3"><span className="text-xs text-[#849087]">Sumber: {item.source}</span><div className="flex gap-2"><button className={`dua-favorite ${duaFavorites.includes(item.id)?"active":""}`} onClick={()=>setDuaFavoritesList(v=>v.includes(item.id)?v.filter(id=>id!==item.id):[...v,item.id])} aria-label="Favorit"><Heart size={16}/></button><button className="dua-copy" onClick={()=>void copyDua(item)}><Copy size={14}/>{copiedDua===item.id?"Tersalin":"Salin"}</button></div></div>
        </div>
      </details>)}{filtered.length===0&&<p className="py-6 text-center text-sm text-[#849087]">Bacaan tidak ditemukan.</p>}</div>
    </section>
  </div>;
}
