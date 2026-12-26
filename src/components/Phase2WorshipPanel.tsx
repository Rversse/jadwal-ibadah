import { useMemo, useState } from "react";
import { Bell, Compass } from "lucide-react";
import type { Coordinates } from "../services/locationService";
import type { HijriCalendarDay } from "../services/hijriCalendar";
import { getSunnahFasts } from "../services/sunnahFasting";

type Props={coordinates:Coordinates|null;calendarDays:HijriCalendarDay[];now:Date;remindersEnabled:boolean;notificationPermission:NotificationPermission;requestNotification:()=>Promise<void>};
const QADHA_KEY="jadwal-ibadah-qadha-fasts";
function bearing(c:Coordinates){const r=(n:number)=>n*Math.PI/180;const a=r(c.latitude),b=r(21.4225),d=r(39.8262-c.longitude);return(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))*180/Math.PI+360)%360;}
export default function Phase2WorshipPanel({coordinates,calendarDays,now,remindersEnabled,notificationPermission,requestNotification}:Props){
  const [qadha,setQadha]=useState(()=>{try{const n=Number(localStorage.getItem(QADHA_KEY));return Number.isInteger(n)&&n>=0?n:0;}catch{return 0;}});
  const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  const sunnah=useMemo(()=>getSunnahFasts(calendarDays),[calendarDays]);
  const todayItems=sunnah.filter(item=>item.date===today);
  const qibla=coordinates?bearing(coordinates):null;
  function changeQadha(value:number){const next=Math.max(0,Math.min(10000,value));setQadha(next);try{localStorage.setItem(QADHA_KEY,String(next));}catch{/* storage optional */}}
  return <div className="grid gap-3">
    <section className="phase2-card">
      <div className="flex items-center gap-2"><Bell size={17}/><h2 className="font-semibold">Puasa sunnah</h2></div>
      {todayItems.length?<ul className="mt-3 space-y-2">{todayItems.map(item=><li key={item.date+item.title} className="phase2-sunnah"><strong>{item.title}</strong><span>{item.reason}</span></li>)}</ul>:<p className="mt-2 text-sm text-slate-500">Tidak ada puasa sunnah khusus yang terdeteksi hari ini.</p>}
      <p className="mt-3 text-xs text-slate-500">Jadwal mengikuti kalender Hijriah yang dimuat dan dapat berbeda dari penetapan rukyat resmi.</p>
    </section>
    <section className="phase2-card">
      <h2 className="font-semibold">Qadha puasa Ramadan</h2><p className="mt-1 text-xs text-slate-500">Catat jumlah hari yang masih perlu diganti.</p>
      <div className="mt-3 flex items-center gap-3"><button className="phase2-secondary" onClick={()=>changeQadha(qadha-1)} aria-label="Kurangi">−</button><strong className="min-w-10 text-center text-2xl tabular-nums">{qadha}</strong><span className="text-sm text-slate-500">hari tersisa</span><button className="phase2-secondary" onClick={()=>changeQadha(qadha+1)} aria-label="Tambah">+</button></div>
    </section>
    <section className="phase2-card">
      <div className="flex items-center gap-2"><Compass size={17}/><h2 className="font-semibold">Arah kiblat</h2></div>
      {qibla===null?<p className="mt-2 text-sm text-slate-500">Pilih lokasi untuk menghitung arah kiblat.</p>:<p className="mt-2 text-2xl font-semibold">{qibla.toFixed(1)}° <span className="text-sm font-normal text-slate-500">dari utara</span></p>}
    </section>
  </div>;
}
