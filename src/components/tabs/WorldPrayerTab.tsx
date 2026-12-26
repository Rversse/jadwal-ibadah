import { useEffect, useState } from "react";
import { Globe2, Search, Clock3 } from "lucide-react";

type PrayerResponse={code:number;data?:{timings:Record<string,string>;date:{readable:string};meta?:{timezone?:string}}};
type WorldPrayer={city:string;country:string;timezone:string;readable:string;timings:Record<string,string>};
function apiDate(date:Date){return String(date.getDate()).padStart(2,"0")+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+date.getFullYear();}
function localClock(timeZone:string,now:Date){try{return new Intl.DateTimeFormat("id-ID",{timeZone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now);}catch{return "--:--:--";}}
export default function WorldPrayerTab(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
  const [city,setCity]=useState("");
  const [country,setCountry]=useState("");
  const [result,setResult]=useState<WorldPrayer|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  async function search(){
    if(!city.trim()||!country.trim()){setError("Isi nama kota dan negara.");return;}
    setLoading(true);setError("");
    try{
      const date=apiDate(new Date());
      const params=new URLSearchParams({city:city.trim(),country:country.trim(),method:"3"});
      const response=await fetch("https://api.aladhan.com/v1/timingsByCity/"+date+"?"+params.toString());
      if(!response.ok)throw new Error("Server jadwal salat tidak merespons.");
      const payload=await response.json() as PrayerResponse;
      if(payload.code!==200||!payload.data?.timings)throw new Error("Kota tidak ditemukan atau jadwal belum tersedia.");
      const value={city:city.trim(),country:country.trim(),timezone:payload.data.meta?.timezone??"UTC",readable:payload.data.date.readable,timings:payload.data.timings};
      setResult(value);
    }catch(e){setError(e instanceof Error?e.message:"Jadwal gagal dimuat.");}
    finally{setLoading(false);}
  }
  const rows=[["Subuh","Fajr"],["Terbit","Sunrise"],["Zuhur","Dhuhr"],["Asar","Asr"],["Magrib","Maghrib"],["Isya","Isha"]];
  return <section className="mt-5 grid gap-4">
    <article className="feature-card">
      <div className="flex items-center gap-2"><Globe2 size={19}/><div><p className="eyebrow-dark">WAKTU SALAT INTERNASIONAL</p><h2 className="text-xl font-semibold text-[#1b3028]">Waktu Salat Dunia</h2></div></div>
      <p className="mt-2 text-sm text-[#77847b]">Cari kota dan negara untuk melihat jadwal salat lokal beserta jam setempat.</p>
      <div className="world-search-grid mt-4">
        <label className="field-label world-search-field">Kota<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Contoh: Tokyo"/></label>
        <label className="field-label world-search-field">Negara<input value={country} onChange={e=>setCountry(e.target.value)} placeholder="Contoh: Japan"/></label>
      </div>
      <button className="modal-primary world-search-button" onClick={()=>void search()} disabled={loading}><Search size={15}/>{loading?"Memuat jadwal…":"Cari jadwal"}</button>
      {error&&<p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
    </article>
    {result&&<article className="feature-card">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-semibold text-[#1b3028]">{result.city}, {result.country}</h3><p className="mt-1 text-xs text-[#77847b]">{result.readable} · {result.timezone}</p></div><div className="rounded-xl bg-[#edf3eb] px-3 py-2"><Clock3 size={14} className="inline mr-1"/><strong className="font-mono">{localClock(result.timezone,now)}</strong></div></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{rows.map(([label,key])=><div className="world-prayer-row" key={key}><span>{label}</span><strong>{result.timings[key]?.match(/\d{2}:\d{2}/)?.[0]??"--:--"}</strong></div>)}</div>
      <p className="mt-3 text-[11px] text-[#849087]">Metode perhitungan: Muslim World League (AlAdhan). Waktu dapat berbeda dari otoritas atau masjid setempat.</p>
    </article>}
  </section>;
}
