import { ChevronLeft, ChevronRight } from "lucide-react";
import type { KalenderTabProps } from "./types";

export default function KalenderTab({monthLabel,setCalendarMonth,calendarLoading,calendarError,calendarCells,officialHolidays,officialHolidayYearAvailable}:KalenderTabProps){
  const holidayByDate=new Map(officialHolidays.map(item=>[item.date,item]));
  const monthItems=officialHolidays.filter(item=>item.date.startsWith(monthLabel.yearMonth));
  return <section className="mt-5 grid gap-3">
    <article className="feature-card calendar-card">
      <div className="flex items-center justify-between gap-3">
        <div><p className="eyebrow-dark">KALENDER</p><h2 className="mt-1 text-lg font-semibold text-[#1b3028]">{monthLabel.label}</h2></div>
        <div className="flex items-center gap-1">
          <button className="modal-secondary !px-2 !py-2" aria-label="Bulan sebelumnya" onClick={()=>setCalendarMonth(v=>new Date(v.getFullYear(),v.getMonth()-1,1))}><ChevronLeft size={17}/></button>
          <button className="modal-secondary !px-2 !py-2" aria-label="Bulan berikutnya" onClick={()=>setCalendarMonth(v=>new Date(v.getFullYear(),v.getMonth()+1,1))}><ChevronRight size={17}/></button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[#929c94]">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(d=><span key={d} className="py-1">{d}</span>)}</div>
      {calendarLoading&&<p className="py-5 text-center text-sm text-[#849087]">Memuat kalender…</p>}
      {calendarError&&<p className="py-5 text-center text-sm text-red-600">{calendarError}</p>}
      {!calendarLoading&&!calendarError&&<div className="grid grid-cols-7 gap-1">
        {calendarCells.map((day,index)=>{
          if(!day)return <div key={"blank-"+index} className="min-h-[42px]"/>;
          const date=day.gregorian.date.split("-").reverse().join("-");
          const holiday=holidayByDate.get(date);
          return <div key={date} title={holiday?.name} className={`calendar-day-cell ${holiday?.type==="Libur nasional"?"holiday":holiday?.type==="Cuti bersama"?"joint-leave":""}`}>
            <span>{Number(day.gregorian.day)}</span><small>{Number(day.hijri.day)}</small>
          </div>;
        })}
      </div>}
      <div className="mt-4 border-t border-[#edf0eb] pt-3">
        <p className="text-sm font-semibold text-[#1b3028]">Keterangan libur dan cuti</p>
        {!officialHolidayYearAvailable?<p className="mt-2 text-xs text-[#849087]">Data resmi libur dan cuti bersama untuk tahun ini belum tersedia.</p>:
          monthItems.length?<ul className="mt-2 grid gap-2 sm:grid-cols-2">{monthItems.map(item=><li key={item.date} className="flex gap-2 text-xs"><span className={item.type==="Libur nasional"?"font-semibold text-red-600":"font-semibold text-amber-700"}>{new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"short"}).format(new Date(item.date+"T12:00:00"))}</span><span className="text-[#526257]">{item.name} <span className="text-[#929c94]">· {item.type}</span></span></li>)}</ul>:
          <p className="mt-2 text-xs text-[#849087]">Tidak ada libur nasional atau cuti bersama resmi pada bulan ini.</p>}
      </div>
    </article>
  </section>;
}
