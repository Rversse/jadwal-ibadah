import { ChevronLeft, ChevronRight, MoonStar } from "lucide-react";
import type { KalenderTabProps } from "./types";

export default function KalenderTab({
  monthLabel, setCalendarMonth, calendarLoading, calendarError,
  calendarCells, localizeHoliday, hijriMonths, ramadanDaysAway, nextRamadan, timings, sunnahDays,
}: KalenderTabProps) {
  return (
    <>

    <section className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
      <article className="feature-card calendar-card">
        <div className="flex items-center justify-between gap-3">
          <div><p className="eyebrow-dark">KALENDER HIJRIAH</p><h2 className="mt-1 text-lg font-semibold text-[#1b3028]">{monthLabel}</h2></div>
          <div className="flex items-center gap-1">
            <button className="modal-secondary !px-2 !py-2" aria-label="Bulan sebelumnya" onClick={()=>setCalendarMonth(value=>new Date(value.getFullYear(),value.getMonth()-1,1))}><ChevronLeft size={17}/></button>
            <button className="modal-secondary !px-2 !py-2" aria-label="Bulan berikutnya" onClick={()=>setCalendarMonth(value=>new Date(value.getFullYear(),value.getMonth()+1,1))}><ChevronRight size={17}/></button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#929c94]">
          {["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(day=><span key={day} className="py-2">{day}</span>)}
        </div>
        {calendarLoading && <p className="py-6 text-center text-sm text-[#849087]">Memuat kalender…</p>}
        {calendarError && <p className="py-6 text-center text-sm text-red-600">{calendarError}</p>}
        {!calendarLoading && !calendarError && <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((day,index)=>day ? <div key={day.gregorian.date} title={[...(day.hijri.holidays?.map(localizeHoliday)??[]),...sunnahDays.filter(item=>item.date===day.gregorian.date.split("-").reverse().join("-")).map(item=>item.title)].join(", ") || undefined} className={`min-h-[58px] rounded-xl border p-1.5 text-center ${day.hijri.holidays?.length ? "border-red-200 bg-red-50/70" : day.hijri.month.number===9 ? "border-[#d6bd83] bg-[#f8f1df]" : "border-[#edf0eb] bg-white"}`}>
            <p className={`text-sm font-semibold ${day.hijri.holidays?.length ? "text-red-600" : "text-[#1b3028]"}`}>{Number(day.gregorian.day)}</p>
            <p className={`mt-1 text-[10px] ${day.hijri.holidays?.length ? "text-red-500" : day.hijri.month.number===9 ? "font-bold text-[#94783e]" : "text-[#849087]"}`}>{Number(day.hijri.day)} {hijriMonths[(day.hijri.month.number ?? 1) - 1].slice(0,3)}</p>
            {day.hijri.holidays?.length ? <span className="block truncate text-[8px] font-semibold text-red-600">{localizeHoliday(day.hijri.holidays[0])}</span> : null}
            {sunnahDays.filter(item=>item.date===day.gregorian.date.split("-").reverse().join("-")).length>0&&<span className="block truncate text-[8px] font-semibold text-emerald-700">Puasa sunnah</span>}
          </div> : <div key={`blank-${index}`} className="min-h-[58px]"/>)}
        </div>}
        <p className="mt-3 text-[10px] text-[#929c94]">Tanggal Hijriah mengikuti konversi kalender AlAdhan dan dapat berbeda dari penetapan resmi rukyat.</p>
      </article>
      <article className="feature-card ramadan-card">
        <span className="feature-icon"><MoonStar size={19}/></span>
        <p className="eyebrow-dark mt-3">RAMADAN</p>
        {ramadanDaysAway !== null ? <>
          <h2 className="mt-1 text-2xl font-semibold text-[#1b3028]">{ramadanDaysAway === 0 ? "Ramadan tiba" : `${ramadanDaysAway} hari lagi`}</h2>
          <p className="mt-1 text-sm text-[#77847b]">{new Intl.DateTimeFormat("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(nextRamadan!.date)} · Perkiraan 1 Ramadan {nextRamadan!.hijriYear} H</p>
        </> : <p className="mt-2 text-sm text-[#77847b]">Pilih lokasi untuk menghitung awal Ramadan berikutnya.</p>}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#edf0eb] pt-4">
          <div><p className="text-xs text-[#849087]">Imsak hari ini</p><p className="mt-1 font-mono text-xl font-semibold text-[#1b3028]">{timings?.Imsak ?? "--:--"}</p></div>
          <div><p className="text-xs text-[#849087]">Berbuka hari ini</p><p className="mt-1 font-mono text-xl font-semibold text-[#1b3028]">{timings?.Maghrib ?? "--:--"}</p></div>
        </div>
        <p className="mt-3 text-[10px] text-[#929c94]">Jadwal imsak dan berbuka mengikuti lokasi serta metode perhitungan yang dipilih.</p>
      </article>
    </section>


    </>
  );
}
