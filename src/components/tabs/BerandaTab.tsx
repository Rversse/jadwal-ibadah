import { Bell, BellRing, CalendarDays, Clock3, Compass, MapPin, MoonStar, Sun, LoaderCircle } from "lucide-react";
import type { BerandaTabProps } from "./types";
import Phase3ContentPanel from "../Phase3ContentPanel";
import KalenderTab from "./KalenderTab";

export default function BerandaTab({date,clock,location,locationBusy,detectLocation,openLocationPicker,hijri,hijriMonths,loadingPrayer,prayers,nextPrayer,formatCountdown,sunrise,duha,timings,remindersEnabled,notificationPermission,enableReminders,qiblaBearing,compassLabel,kalender}:BerandaTabProps){
  return <>
    <section className="hero-panel mt-4 overflow-hidden rounded-[1.5rem] p-4 sm:p-6">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div><p className="eyebrow"><CalendarDays size={14}/>{date}</p><p className="mt-2 text-2xl font-semibold text-white">Assalamu'alaikum</p><p className="mt-1 text-xs text-white/65">{location?.label??"Lokasi belum dipilih"}</p></div>
        <div className="clock-card !min-w-0 !p-3"><div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/55"><Clock3 size={13}/> Waktu lokal</div><p className="mt-1 font-mono text-2xl font-semibold text-white">{clock}</p></div>
      </div>
      <div className="relative z-10 mt-4 flex flex-wrap gap-2">
        <button className="primary-button" onClick={detectLocation} disabled={locationBusy}>{locationBusy?<LoaderCircle className="animate-spin" size={16}/>:<Compass size={16}/>} GPS</button>
        <button className="secondary-button" onClick={openLocationPicker}><MapPin size={16}/> Pilih lokasi</button>
      </div>
      <div className="hero-orb hero-orb-one"/><div className="hero-orb hero-orb-two"/>
    </section>
    <section className="mt-5">
      <div className="mb-3 flex items-end justify-between gap-3"><div><p className="eyebrow-dark">JADWAL HARIAN</p><h2 className="mt-1 text-lg font-semibold text-[#182c25]">Waktu salat</h2>{hijri&&<p className="mt-1 text-[11px] text-[#849087]">{hijri.day} {hijriMonths[(hijri.month.number??1)-1]} {hijri.year} H · Kemenag Indonesia</p>}</div>{loadingPrayer&&<span className="flex items-center gap-1 text-[11px] text-[#849087]"><LoaderCircle size={13} className="animate-spin"/> Memuat</span>}</div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">{prayers.map(({name,time,icon:Icon})=><article key={name} className={`prayer-card prayer-card-compact ${nextPrayer?.name===name?"prayer-card-active":""}`}><div className="flex min-w-0 items-center gap-3"><span className="prayer-icon"><Icon size={17}/></span><span className="text-sm font-medium text-[#68776e]">{name}</span></div><div className="flex items-center gap-2"><span className="font-mono text-xl font-semibold text-[#1b3028]">{time}</span>{nextPrayer?.name===name&&<span className="text-[9px] font-semibold uppercase text-[#9a865a]">Next</span>}</div></article>)}</div>
      {!location&&<p className="mt-3 text-xs text-[#849087]">Pilih lokasi untuk menampilkan jadwal salat.</p>}
    </section>
    <details className="compact-disclosure mt-4"><summary>Ayat dan Hadis Harian</summary><Phase3ContentPanel mode="daily"/></details>
    <details className="compact-disclosure mt-3"><summary>Informasi waktu tambahan</summary><div className="mt-3 grid gap-2 sm:grid-cols-2">
      <article className="next-card"><p className="text-[10px] font-bold uppercase tracking-wider text-[#9a865a]">SALAT BERIKUTNYA</p><div className="mt-2 flex items-end justify-between gap-3"><div><p className="text-lg font-semibold text-[#1b3028]">{nextPrayer?.name??"Pilih lokasi"}</p><p className="text-sm text-[#77847b]">{nextPrayer?.time??"Jadwal belum tersedia"}</p></div><p className="font-mono text-xl font-semibold text-[#1b3028]">{nextPrayer?formatCountdown(nextPrayer.seconds):"--:--:--"}</p></div></article>
      <article className="feature-card"><span className="feature-icon"><Sun size={18}/></span><div className="grid flex-1 grid-cols-2 gap-3"><div><p className="text-sm font-semibold text-[#1b3028]">Syuruq</p><p className="font-mono text-lg">{sunrise}</p></div><div><p className="text-sm font-semibold text-[#1b3028]">Duha</p><p className="font-mono text-lg">{duha}</p></div></div></article>
      <article className="feature-card"><span className="feature-icon"><MoonStar size={18}/></span><div className="grid flex-1 grid-cols-2 gap-3"><div><p className="text-xs text-[#77847b]">Sepertiga awal</p><p className="font-mono text-lg">{timings?.Firstthird??"--:--"}</p></div><div><p className="text-xs text-[#77847b]">Sepertiga akhir</p><p className="font-mono text-lg">{timings?.Lastthird??"--:--"}</p></div></div></article>
      <article className="feature-card"><span className="feature-icon"><Bell size={18}/></span><div><p className="text-sm font-semibold text-[#1b3028]">Imsak</p><p className="font-mono text-lg">{timings?.Imsak??"--:--"}</p></div></article>
    </div></details>
    <details className="compact-disclosure mt-3"><summary>Pengingat waktu salat</summary><section className="reminder-panel mt-3"><div className="flex items-start gap-3"><span className="feature-icon"><BellRing size={18}/></span><div className="min-w-0 flex-1"><p className="font-semibold text-[#1b3028]">Pengingat waktu salat</p><p className="mt-1 text-sm text-[#77847b]">{remindersEnabled&&notificationPermission==="granted"?"Pengingat aktif saat aplikasi terbuka.":"Aktifkan notifikasi agar browser mengingatkan saat masuk waktu salat."}</p><button className="reminder-toggle mt-3" onClick={()=>void enableReminders()}>{remindersEnabled&&notificationPermission==="granted"?"Perbarui izin notifikasi":"Aktifkan pengingat"}</button></div></div></section></details>
    <div className="mt-4"><KalenderTab {...kalender}/></div>
    <details className="compact-disclosure mt-3"><summary>Arah kiblat</summary><section className="mt-3"><article className="feature-card qibla-card"><span className="feature-icon"><Compass size={18}/></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-[#1b3028]">Arah kiblat</p>{location?<p className="mt-1 text-lg font-semibold text-[#1b3028]">{qiblaBearing(location).toFixed(1)}° · {compassLabel(qiblaBearing(location))}</p>:<p className="text-sm text-[#77847b]">Pilih lokasi untuk menghitung arah kiblat.</p>}</div><div className="qibla-dial"><span className="qibla-north">U</span><span className="qibla-needle" style={{transform:"rotate("+(location?qiblaBearing(location):0)+"deg)"}}><span/></span></div></article></section></details>
  </>;
}
