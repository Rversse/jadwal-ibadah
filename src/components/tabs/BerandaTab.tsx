import {
  Bell, BellRing, CalendarDays, Clock3, Compass, MapPin, MoonStar, Sun, LoaderCircle,
} from "lucide-react";
import type { BerandaTabProps } from "./types";
import Phase3ContentPanel from "../Phase3ContentPanel";

export default function BerandaTab({
  date, clock, location, locationBusy, detectLocation, openLocationPicker,
  hijri, hijriMonths, loadingPrayer, prayers, nextPrayer, formatCountdown,
  sunrise, duha, timings, remindersEnabled, notificationPermission, enableReminders,
  qiblaBearing, compassLabel,
}: BerandaTabProps) {
  return (
    <>

    <section className="hero-panel mt-5 overflow-hidden rounded-[2rem] p-5 sm:mt-8 sm:p-8 lg:p-10">
      <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow"><CalendarDays size={14}/> {date}</p>
          <h1 className="mt-4 max-w-xl text-3xl font-semibold leading-tight text-white sm:mt-5 sm:text-5xl">Waktu terbaik untuk <span className="text-[#d6bd83]">berhenti</span> sejenak.</h1>
          
          <div className="mt-7 flex flex-wrap gap-3">
            <button className="primary-button" onClick={detectLocation} disabled={locationBusy}>
              {locationBusy ? <LoaderCircle className="animate-spin" size={17}/> : <Compass size={17}/>} Gunakan lokasi GPS
            </button>
            <button className="secondary-button" onClick={openLocationPicker}><MapPin size={17}/> Pilih lokasi</button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-white/65"><MapPin size={13}/> {location?.label ?? "Lokasi belum dipilih"}</p>
        </div>
        <div className="clock-card">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/50"><Clock3 size={14}/> Waktu sekarang</div>
          <p className="mt-3 font-mono text-4xl font-medium tracking-tight text-white sm:text-6xl">{clock}</p>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm"><span className="text-white/55">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span><span className="text-[#d6bd83]">Waktu lokal</span></div>
        </div>
      </div>
      <div className="hero-orb hero-orb-one"/><div className="hero-orb hero-orb-two"/>
    </section>

    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow-dark">JADWAL HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#182c25]">Waktu salat</h2>
          {hijri && <p className="mt-1 text-xs text-[#849087]">{hijri.day} {hijriMonths[(hijri.month.number ?? 1) - 1]} {hijri.year} H · Metode Kemenag Indonesia</p>}
        </div>
        {loadingPrayer && <span className="flex items-center gap-2 text-xs text-[#849087]"><LoaderCircle size={14} className="animate-spin"/> Memuat jadwal</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {prayers.map(({name,time,icon:Icon})=><article key={name} className={`prayer-card ${nextPrayer?.name === name ? "prayer-card-active" : ""}`}>
          <div className="flex items-center justify-between"><span className="prayer-icon"><Icon size={18}/></span><span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa69e]">{nextPrayer?.name === name ? "Berikutnya" : "Jadwal"}</span></div>
          <p className="mt-5 text-sm font-medium text-[#68776e]">{name}</p><p className="mt-1 font-mono text-3xl font-semibold text-[#1b3028]">{time}</p>
        </article>)}
      </div>
      {!location && <p className="mt-3 text-xs text-[#849087]">Aktifkan GPS atau pilih lokasi untuk menampilkan jadwal salat.</p>}
    </section>

    <details className="compact-disclosure mt-4"><summary>Ayat dan Hadis Harian</summary><Phase3ContentPanel mode="daily" /></details>

    <details className="compact-disclosure mt-4"><summary>Informasi waktu tambahan</summary><section className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr]">
      <article className="next-card">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9a865a]">SALAT BERIKUTNYA</p>
        <div className="mt-2 flex items-end justify-between gap-4">
          <div><p className="text-xl font-semibold text-[#1b3028]">{nextPrayer?.name ?? "Pilih lokasi"}</p><p className="mt-1 text-sm text-[#77847b]">{nextPrayer?.time ?? "Jadwal belum tersedia"}</p></div>
          <p className="font-mono text-2xl font-semibold text-[#1b3028]">{nextPrayer ? formatCountdown(nextPrayer.seconds) : "--:--:--"}</p>
        </div>
      </article>
      <article className="feature-card">
        <span className="feature-icon"><Sun size={19}/></span>
        <div className="grid flex-1 grid-cols-2 gap-4">
          <div><p className="font-semibold text-[#1b3028]">Syuruq</p><p className="mt-1 font-mono text-xl text-[#1b3028]">{sunrise}</p></div>
          <div><p className="font-semibold text-[#1b3028]">Duha</p><p className="mt-1 font-mono text-xl text-[#1b3028]">{duha}</p><p className="text-[10px] text-[#849087]">15 menit setelah Syuruq</p></div>
        </div>
      </article>
      <article className="feature-card">
        <span className="feature-icon"><MoonStar size={19}/></span>
        <div className="grid flex-1 grid-cols-2 gap-4">
          <div><p className="font-semibold text-[#1b3028]">Sepertiga malam pertama</p><p className="mt-1 font-mono text-xl text-[#1b3028]">{timings?.Firstthird ?? "--:--"}</p></div>
          <div><p className="font-semibold text-[#1b3028]">Sepertiga malam terakhir</p><p className="mt-1 font-mono text-xl text-[#1b3028]">{timings?.Lastthird ?? "--:--"}</p></div>
        </div>
      </article>
      <article className="feature-card">
        <span className="feature-icon"><Bell size={19}/></span>
        <div><p className="font-semibold text-[#1b3028]">Imsak</p><p className="mt-1 font-mono text-xl text-[#1b3028]">{timings?.Imsak ?? "--:--"}</p><p className="mt-1 text-xs text-[#77847b]">Informasi tambahan, terutama saat Ramadan.</p></div>
      </article>
    </section>

    <section className="reminder-panel mt-5">
      <div className="flex items-start gap-3"><span className="feature-icon"><BellRing size={19}/></span><div className="min-w-0 flex-1"><p className="font-semibold text-[#1b3028]">Pengingat waktu salat</p><p className="mt-1 text-sm text-[#77847b]">{remindersEnabled && notificationPermission === "granted" ? "Pengingat aktif saat aplikasi terbuka." : "Aktifkan notifikasi agar browser mengingatkan saat masuk waktu salat. Aplikasi harus tetap terbuka."}</p><button className="reminder-toggle mt-3" onClick={()=>void enableReminders()}>{remindersEnabled && notificationPermission === "granted" ? "Perbarui izin notifikasi" : "Aktifkan pengingat"}</button></div></div>
    </section>





    <section className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr]">
      <article className="feature-card qibla-card">
        <span className="feature-icon"><Compass size={19}/></span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow-dark">ARAH KIBLAT</p>
          {location ? <><p className="mt-1 text-xl font-semibold text-[#1b3028]">{qiblaBearing(location).toFixed(1)}° · {compassLabel(qiblaBearing(location))}</p><p className="mt-1 text-xs text-[#77847b]">Arah dari utara sejati berdasarkan lokasi terpilih.</p></> : <p className="mt-1 text-sm text-[#77847b]">Pilih lokasi untuk menghitung arah kiblat.</p>}
          <p className="mt-2 text-[10px] text-[#929c94]">Gunakan kompas perangkat untuk menyelaraskan arah utara. Panah menunjukkan arah kiblat relatif terhadap utara.</p>
        </div>
        <div className="qibla-dial" aria-label={location ? `Arah kiblat ${qiblaBearing(location).toFixed(1)} derajat dari utara` : "Arah kiblat belum tersedia"}><span className="qibla-north">U</span><span className="qibla-needle" style={{ transform: `rotate(${location ? qiblaBearing(location) : 0}deg)` }}><span/></span></div>
      </article>
    </section>


    </>
  );
}
