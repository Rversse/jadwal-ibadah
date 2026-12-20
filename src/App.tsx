import { useEffect, useState } from "react";
import { Bell, CalendarDays, ChevronDown, Clock3, Compass, MapPin, MoonStar, Settings2, Sun } from "lucide-react";

const prayers = [
  {name:"Subuh",time:"--:--",icon:MoonStar},
  {name:"Zuhur",time:"--:--",icon:Sun},
  {name:"Asar",time:"--:--",icon:Sun},
  {name:"Magrib",time:"--:--",icon:Sun},
  {name:"Isya",time:"--:--",icon:MoonStar},
];

export default function App() {
  const [now,setNow]=useState(()=>new Date());
  const [location,setLocation]=useState("Lokasi belum dipilih");
  useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
  const clock=new Intl.DateTimeFormat("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now);
  const date=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  function detectLocation(){
    if(!navigator.geolocation){setLocation("GPS tidak didukung browser");return;}
    setLocation("Meminta izin lokasi…");
    navigator.geolocation.getCurrentPosition(({coords})=>setLocation(`${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`),()=>setLocation("Lokasi tidak diizinkan — pilih manual nanti"),{enableHighAccuracy:true,timeout:12000});
  }
  return <main className="min-h-screen px-4 py-6 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between gap-4">
      <a className="flex items-center gap-3" href="./" aria-label="Beranda"><div className="brand-mark"><MoonStar size={21}/></div><div><p className="text-sm font-semibold tracking-wide text-white">JADWAL IBADAH</p><p className="text-xs text-white/50">Ruang ibadah keluarga</p></div></a>
      <button className="icon-button" aria-label="Pengaturan"><Settings2 size={19}/></button>
    </header>
    <section className="hero-panel mt-8 overflow-hidden rounded-[2rem] p-6 sm:p-10"><div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
      <div><p className="eyebrow"><CalendarDays size={14}/> {date}</p><h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl">Waktu terbaik untuk <span className="text-[#d6bd83]">berhenti</span> sejenak.</h1>
      <p className="mt-4 max-w-lg text-sm leading-7 text-white/65">Temukan waktu ibadah hari ini dan jaga rutinitas baik bersama keluarga.</p>
      <div className="mt-7 flex flex-wrap gap-3"><button className="primary-button" onClick={detectLocation}><Compass size={17}/> Gunakan lokasi GPS</button><button className="secondary-button" onClick={()=>setLocation("Pilih lokasi manual (segera tersedia)")}><MapPin size={17}/> Pilih lokasi</button></div>
      <p className="mt-4 flex items-center gap-2 text-xs text-white/55"><MapPin size={13}/> {location}</p></div>
      <div className="clock-card"><div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/50"><Clock3 size={14}/> Waktu sekarang</div><p className="mt-3 font-mono text-5xl font-medium tracking-tight text-white sm:text-6xl">{clock}</p><div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm"><span className="text-white/55">Waktu Indonesia Barat</span><span className="text-[#d6bd83]">WIB · UTC+7</span></div></div>
    </div><div className="hero-orb hero-orb-one"/><div className="hero-orb hero-orb-two"/></section>
    <section className="mt-8"><div className="mb-4 flex items-end justify-between gap-3"><div><p className="eyebrow-dark">JADWAL HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#182c25]">Waktu salat</h2></div><button className="text-sm font-medium text-[#64766b] hover:text-[#182c25]">Hari ini <ChevronDown size={15} className="ml-1 inline"/></button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{prayers.map(({name,time,icon:Icon})=><article key={name} className="prayer-card"><div className="flex items-center justify-between"><span className="prayer-icon"><Icon size={18}/></span><span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa69e]">Jadwal</span></div><p className="mt-5 text-sm font-medium text-[#68776e]">{name}</p><p className="mt-1 font-mono text-3xl font-semibold text-[#1b3028]">{time}</p></article>)}</div>
      <p className="mt-3 text-xs text-[#849087]">Jadwal akan muncul setelah lokasi dan sumber perhitungan dikonfigurasi.</p>
    </section>
    <section className="mt-8 grid gap-3 sm:grid-cols-2"><article className="feature-card"><span className="feature-icon"><Sun size={19}/></span><div><p className="font-semibold text-[#1b3028]">Duha & Syuruq</p><p className="mt-1 text-sm text-[#77847b]">Waktu matahari terbit dan perkiraan waktu Duha.</p></div></article><article className="feature-card"><span className="feature-icon"><Bell size={19}/></span><div><p className="font-semibold text-[#1b3028]">Pengingat ibadah</p><p className="mt-1 text-sm text-[#77847b]">Pengaturan pengingat akan ditambahkan pada tahap berikutnya.</p></div></article></section>
    <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-[#e6e9e4] py-6 text-xs text-[#929c94] sm:flex-row"><span>Jadwal Ibadah · Untuk penggunaan pribadi dan keluarga</span><span className="flex items-center gap-1"><MoonStar size={13}/> Semoga hari lebih terarah.</span></footer>
  </div></main>;
}