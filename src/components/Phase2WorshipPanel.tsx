import { useEffect, useMemo, useState } from "react";
import { Compass, Bell, BellOff, RotateCcw } from "lucide-react";
import type { Coordinates } from "../services/locationService";
import type { HijriCalendarDay } from "../services/hijriCalendar";
import { getSunnahFasts } from "../services/sunnahFasting";

type PrayerStatus = "tepat waktu" | "terlambat" | "qadha";
type TrackerData = { days: Record<string, Record<string, PrayerStatus>> };
type Props = {
  coordinates: Coordinates | null;
  calendarDays: HijriCalendarDay[];
  now: Date;
  remindersEnabled: boolean;
  notificationPermission: NotificationPermission;
  requestNotification: () => Promise<void>;
};

const KEY="jadwal-ibadah-prayer-tracker";
const QADHA_KEY="jadwal-ibadah-qadha-fasts";
const PRAYERS=[{key:"Subuh",label:"Subuh"},{key:"Zuhur",label:"Zuhur"},{key:"Asar",label:"Asar"},{key:"Magrib",label:"Magrib"},{key:"Isya",label:"Isya"}];
const STATUSES: PrayerStatus[]=["tepat waktu","terlambat","qadha"];
const todayKey=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
function loadTracker():TrackerData{
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw)return {days:{}};
    const value=JSON.parse(raw) as Partial<TrackerData>;
    if(!value.days||typeof value.days!=="object"||Array.isArray(value.days))return {days:{}};
    const days:TrackerData["days"]={};
    for(const [date,records] of Object.entries(value.days)){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!records||typeof records!=="object")continue;
      const valid:Record<string,PrayerStatus>={};
      for(const prayer of PRAYERS){const status=(records as Record<string,unknown>)[prayer.key];if(STATUSES.includes(status as PrayerStatus))valid[prayer.key]=status as PrayerStatus;}
      if(Object.keys(valid).length)days[date]=valid;
    }
    return {days};
  }catch{return {days:{}};}
}
function loadQadha():number{
  try{const n=Number(localStorage.getItem(QADHA_KEY));return Number.isInteger(n)&&n>=0&&n<=10000?n:0;}catch{return 0;}
}
function qiblaBearing(coords:Coordinates):number{
  const rad=(n:number)=>n*Math.PI/180;
  const lat=rad(coords.latitude),kaabaLat=rad(21.4225),delta=rad(39.8262-coords.longitude);
  const y=Math.sin(delta)*Math.cos(kaabaLat);
  const x=Math.cos(lat)*Math.sin(kaabaLat)-Math.sin(lat)*Math.cos(kaabaLat)*Math.cos(delta);
  return (Math.atan2(y,x)*180/Math.PI+360)%360;
}
function direction(degrees:number):string{
  return ["Utara","Timur Laut","Timur","Tenggara","Selatan","Barat Daya","Barat","Barat Laut"][Math.round(degrees/45)%8];
}
function getStreak(days:TrackerData["days"],today:string):number{
  let streak=0;
  const [y,m,d]=today.split("-").map(Number);
  const cursor=new Date(y,m-1,d);
  while(true){
    const key=todayKey(cursor);
    const record=days[key];
    if(!record||!PRAYERS.every(prayer=>record[prayer.key]))break;
    streak+=1;cursor.setDate(cursor.getDate()-1);
  }
  return streak;
}
function CompassPanel({coordinates}:{coordinates:Coordinates|null}){
  const [heading,setHeading]=useState<number|null>(null);
  const [sensorMessage,setSensorMessage]=useState("");
  const bearing=coordinates?qiblaBearing(coordinates):0;
  const requestSensor=async()=>{
    if(!("DeviceOrientationEvent" in window)){setSensorMessage("Sensor kompas tidak tersedia di perangkat ini.");return;}
    try{
      const Orientation=DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<"granted"|"denied">};
      if(Orientation.requestPermission){
        const permission=await Orientation.requestPermission();
        if(permission!=="granted"){setSensorMessage("Izin sensor ditolak. Gunakan derajat arah kiblat di bawah.");return;}
      }
      setSensorMessage("Arahkan bagian atas perangkat ke utara untuk membaca kompas.");
    }catch{setSensorMessage("Sensor tidak dapat diakses. Gunakan derajat arah kiblat.");}
  };
  useEffect(()=>{
    const handle=(event:DeviceOrientationEvent)=>{
      const webkit=event as DeviceOrientationEvent & {webkitCompassHeading?:number};
      const value=typeof webkit.webkitCompassHeading==="number"?webkit.webkitCompassHeading:
        typeof event.alpha==="number"?(360-event.alpha)%360:null;
      if(value!==null)setHeading((value+360)%360);
    };
    window.addEventListener("deviceorientation",handle,true);
    return()=>window.removeEventListener("deviceorientation",handle,true);
  },[]);
  const relative=bearing!==null&&heading!==null?(bearing-heading+360)%360:null;
  return <section className="phase2-card">
    <div className="flex items-center gap-2"><Compass size={18}/><h3 className="font-semibold">Arah kiblat</h3></div>
    {!coordinates?<p className="mt-2 text-sm text-slate-500">Pilih lokasi untuk menghitung arah kiblat.</p>:<>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="qibla-compass" aria-label={heading===null?"Kompas belum aktif":`Arah kompas ${Math.round(heading)} derajat`}>
          <span className="qibla-compass-n">U</span>
          {relative!==null&&<span className="qibla-compass-needle" style={{transform:`translate(-50%,-50%) rotate(${relative}deg)`}}/>}
          <span className="qibla-compass-center"/>
        </div>
        <div><p className="text-2xl font-semibold tabular-nums">{bearing.toFixed(1)}°</p><p className="text-sm text-slate-500">dari utara · {direction(bearing)}</p>
          {heading!==null&&<p className="mt-1 text-xs text-slate-500">Sensor: {Math.round(heading)}° · Kiblat relatif: {Math.round(relative??0)}°</p>}
          <button className="phase2-secondary mt-3" type="button" onClick={()=>void requestSensor()}>Aktifkan kompas</button>
        </div>
      </div>
      {sensorMessage&&<p className="mt-2 text-xs text-slate-500" role="status">{sensorMessage}</p>}
      <p className="mt-2 text-xs text-slate-500">Jika sensor tidak tersedia atau tidak akurat, ikuti angka derajat dan arah mata angin. Kalibrasi perangkat dapat memengaruhi hasil.</p>
    </>}
  </section>;
}

export default function Phase2WorshipPanel({coordinates,calendarDays,now,remindersEnabled,notificationPermission,requestNotification}:Props){
  const [tracker,setTracker]=useState<TrackerData>(()=>loadTracker());
  const [qadha,setQadha]=useState(()=>loadQadha());
  const [zikrCount,setZikrCount]=useState<Record<string,number>>(()=>{try{const v=JSON.parse(localStorage.getItem("jadwal-ibadah-dzikir-count")??"{}") as unknown;return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,number>:{};}catch{return {};}});
  const today=todayKey(now);
  const sunnah=useMemo(()=>getSunnahFasts(calendarDays),[calendarDays]);
  const todaySunnah=sunnah.filter(item=>item.date===today);
  const reminders=sunnah.filter(item=>item.reminderDate===today);
  const todayRecord=tracker.days[today]??{};
  const weekCount=useMemo(()=>{
    let count=0;for(let i=0;i<7;i++){const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);const record=tracker.days[todayKey(date)]??{};count+=Object.keys(record).length;}return count;
  },[tracker,now]);
  const monthCount=useMemo(()=>Object.entries(tracker.days).filter(([date])=>date.startsWith(today.slice(0,7))).reduce((sum,[,record])=>sum+Object.keys(record).length,0),[tracker,today]);
  const streak=getStreak(tracker.days,today);

  const monthlyEntries=Object.entries(tracker.days).filter(([date])=>date.startsWith(today.slice(0,7)));
  const monthlyStatusCounts=monthlyEntries.reduce((counts,[,record])=>{Object.values(record).forEach(status=>{counts[status]=(counts[status]??0)+1;});return counts;},{ } as Record<PrayerStatus,number>);
  const weeklyDays=Array.from({length:7},(_,index)=>{const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+index);const key=todayKey(date);const record=tracker.days[key]??{};return {key,label:new Intl.DateTimeFormat("id-ID",{weekday:"short"}).format(date),count:Object.keys(record).length,ontime:Object.values(record).filter(status=>status==="tepat waktu").length};});
  const weeklyTotal=weeklyDays.reduce((sum,day)=>sum+day.count,0);
  const weeklyOnTime=weeklyDays.reduce((sum,day)=>sum+day.ontime,0);
  const monthlyTotal=monthlyEntries.reduce((sum,[,record])=>sum+Object.keys(record).length,0);
  const monthlyOnTime=monthlyStatusCounts["tepat waktu"]??0;
  const monthlyLate=monthlyStatusCounts["terlambat"]??0;
  const monthlyQadha=monthlyStatusCounts.qadha??0;
  const journalDays=(()=>{try{const raw=localStorage.getItem("jadwal-ibadah-family-journal");const parsed=raw?JSON.parse(raw) as {days?:Record<string,{prayers?:Record<string,boolean>}>}:{};return parsed.days??{};}catch{return {};}})();
  const journalMonthCount=Object.entries(journalDays).filter(([date])=>date.startsWith(today.slice(0,7))).reduce((sum,[,day])=>sum+Object.values(day.prayers??{}).filter(Boolean).length,0);
  const ramadanDays=(()=>{try{const raw=localStorage.getItem("jadwal-ibadah-ramadan-progress");const parsed=raw?JSON.parse(raw) as {days?:Record<string,{fasting?:boolean}>}:{};return Object.entries(parsed.days??{}).filter(([date,day])=>date.startsWith(today.slice(0,7))&&day.fasting).length;}catch{return 0;}})();
  const dzikirTotal=Object.values(zikrCount).reduce((sum,value)=>sum+(Number.isFinite(value)?Math.max(0,value):0),0);
  const recentActivity=Array.from({length:7},(_,index)=>{const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()-index);const key=todayKey(date);return {key,label:new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"short"}).format(date),record:tracker.days[key]??{}};});

  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(tracker));}catch{/* keep session state if storage is unavailable */}},[tracker]);
  useEffect(()=>{try{localStorage.setItem(QADHA_KEY,String(qadha));}catch{/* keep session state */}},[qadha]);
  useEffect(()=>{try{localStorage.setItem("jadwal-ibadah-dzikir-count",JSON.stringify(zikrCount));}catch{/* keep session state */}},[zikrCount]);

  useEffect(()=>{
    if(!remindersEnabled||notificationPermission!=="granted"||!reminders.length)return;
    const notifiedKey=`jadwal-ibadah-sunnah-reminded-${today}`;
    if(localStorage.getItem(notifiedKey))return;
    if(now.getHours()===8&&now.getMinutes()===0&&now.getSeconds()<20){
      new Notification("Pengingat puasa sunnah besok",{body:`Besok: ${reminders.map(item=>item.title).join(", ")}.`,tag:notifiedKey});
      localStorage.setItem(notifiedKey,"true");
    }
  },[reminders,now,remindersEnabled,notificationPermission,today]);

  const setPrayerStatus=(prayer:string,status:PrayerStatus)=>{
    setTracker(current=>({days:{...current.days,[today]:(()=>{const day={...(current.days[today]??{})};if(day[prayer]===status)delete day[prayer];else day[prayer]=status;return day;})()}}));
  };
  const completed=PRAYERS.filter(prayer=>todayRecord[prayer.key]).length;
  const zikrList=[
    {id:"morning-bismillah",category:"Pagi & petang",arabic:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",latin:"Bismillahil-ladzi la yadurru ma'asmihi syai'un fil-ardhi wa la fis-sama'i wa huwas-sami'ul-'alim.",meaning:"Dengan nama Allah, yang bersama nama-Nya tidak ada sesuatu pun di bumi dan di langit dapat membahayakan. Dia Maha Mendengar lagi Maha Mengetahui.",target:3,source:"Sunan Abi Dawud 5088; Jami' at-Tirmidzi 3388"},
    {id:"morning-raditu",category:"Pagi & petang",arabic:"رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ نَبِيًّا",latin:"Raditu billahi rabba, wa bil-islami dina, wa bi Muhammadin nabiyya.",meaning:"Aku rida Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad sebagai nabiku.",target:3,source:"Sunan Abi Dawud 5072; Jami' at-Tirmidzi 3389"},
    {id:"morning-subhanallah",category:"Pagi & petang",arabic:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",latin:"Subhanallahi wa bihamdihi.",meaning:"Mahasuci Allah dan segala puji bagi-Nya.",target:100,source:"Sahih Muslim 2692"},
    {id:"after-istighfar",category:"Setelah salat",arabic:"أَسْتَغْفِرُ اللَّهَ",latin:"Astaghfirullah.",meaning:"Aku memohon ampun kepada Allah.",target:3,source:"Sahih Muslim 591"},
    {id:"after-subhanallah",category:"Setelah salat",arabic:"سُبْحَانَ اللَّهِ",latin:"Subhanallah.",meaning:"Mahasuci Allah.",target:33,source:"Sahih Muslim 597"},
    {id:"after-alhamdulillah",category:"Setelah salat",arabic:"الْحَمْدُ لِلَّهِ",latin:"Alhamdulillah.",meaning:"Segala puji bagi Allah.",target:33,source:"Sahih Muslim 597"},
    {id:"after-allahu-akbar",category:"Setelah salat",arabic:"اللَّهُ أَكْبَرُ",latin:"Allahu Akbar.",meaning:"Allah Mahabesar.",target:34,source:"Sahih Muslim 597"},
  ];
  const [zikrCategory,setZikrCategory]=useState("Pagi & petang");
  const visibleZikr=zikrList.filter(item=>item.category===zikrCategory);
  const [activeZikr,setActiveZikr]=useState("morning-bismillah");
  const selectedZikr=zikrList.find(item=>item.id===activeZikr)??visibleZikr[0]??zikrList[0];
  const count=zikrCount[activeZikr]??0;
  const incrementZikr=()=>{setZikrCount(value=>({...value,[activeZikr]:Math.min(1000000,(value[activeZikr]??0)+1)}));if(typeof navigator!=="undefined"&&"vibrate" in navigator)navigator.vibrate?.(20);};

  return <div className="phase2-stack">
    <section className="phase2-card">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="phase2-eyebrow">TRACKER SALAT</p><h2 className="text-lg font-semibold">Catatan salat lima waktu</h2><p className="text-xs text-slate-500">Tandai status setiap salat. Data hanya tersimpan di perangkat ini.</p></div><span className="phase2-counter">{completed}/5 selesai</span></div>
      <div className="phase2-stats">
        <div><span>Streak lengkap</span><strong>{streak} hari</strong></div>
        <div><span>7 hari terakhir</span><strong>{weekCount}/35</strong></div>
        <div><span>Bulan ini</span><strong>{monthCount}</strong></div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {PRAYERS.map(prayer=><div key={prayer.key} className="phase2-prayer">
          <strong>{prayer.label}</strong>
          <select aria-label={`Status salat ${prayer.label}`} value={todayRecord[prayer.key]??""} onChange={event=>{const value=event.target.value as PrayerStatus|"";if(value)setPrayerStatus(prayer.key,value);else setTracker(current=>{const day={...(current.days[today]??{})};delete day[prayer.key];return {days:{...current.days,[today]:day}};});}}>
            <option value="">Belum ditandai</option><option value="tepat waktu">Tepat waktu</option><option value="terlambat">Terlambat</option><option value="qadha">Qadha</option>
          </select>
        </div>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">Streak dihitung dari hari berurutan ketika kelima salat sudah memiliki status, termasuk qadha.</p>
    </section>

    <section className="phase2-card">
      <div className="flex items-center gap-2"><Bell size={18}/><h2 className="font-semibold">Puasa sunnah dari kalender Hijriah</h2></div>
      {todaySunnah.length?<ul className="mt-3 space-y-2">{todaySunnah.map(item=><li key={item.date+item.title} className="phase2-sunnah"><strong>{item.title}</strong><span>{item.reason}</span></li>)}</ul>:<p className="mt-3 text-sm text-slate-500">Tidak ada puasa sunnah khusus yang terdeteksi hari ini pada kalender yang dimuat.</p>}
      {reminders.length>0&&<div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><strong>Pengingat H-1</strong><p className="mt-1">{reminders.map(item=>item.title).join(", ")} besok.</p></div>}
      <p className="mt-3 text-xs text-slate-500">Termasuk Senin-Kamis, Ayyamul Bidh, Arafah, Tasua, Asyura, dan enam hari Syawal. Penetapan tanggal mengikuti kalender Hijriah AlAdhan dan dapat berbeda dari rukyat resmi.</p>
      {!remindersEnabled||notificationPermission!=="granted"?<button className="phase2-secondary mt-3" onClick={()=>void requestNotification()}><BellOff size={14}/> Aktifkan izin pengingat</button>:<p className="mt-3 text-xs text-slate-500">Pengingat lokal diperiksa saat aplikasi terbuka; PWA yang ditutup tidak dapat menjamin notifikasi tepat waktu.</p>}
    </section>

    <section className="phase2-card">
      <h2 className="font-semibold">Tracker utang puasa Ramadan</h2>
      <p className="mt-1 text-xs text-slate-500">Catat jumlah hari qadha yang masih perlu diselesaikan.</p>
      <div className="mt-3 flex items-center gap-3"><button className="phase2-secondary" onClick={()=>setQadha(value=>Math.max(0,value-1))} aria-label="Kurangi utang puasa">−</button><strong className="min-w-12 text-center text-2xl tabular-nums">{qadha}</strong><span className="text-sm text-slate-500">hari tersisa</span><button className="phase2-secondary" onClick={()=>setQadha(value=>Math.min(365,value+1))} aria-label="Tambah utang puasa">+</button></div>
      <p className="mt-2 text-xs text-slate-500">Angka ini adalah catatan pribadi; perbarui setelah menyelesaikan qadha.</p>
    </section>

    <section className="phase2-card">
      <h2 className="font-semibold">Dzikir harian dan setelah salat</h2>
      <p className="mt-1 text-xs text-slate-500">Hitungan dzikir tersimpan lokal di perangkat ini.</p>
      <label className="phase2-label mt-3">Waktu dzikir<select value={zikrCategory} onChange={event=>{const category=event.target.value;setZikrCategory(category);const first=zikrList.find(item=>item.category===category);if(first)setActiveZikr(first.id);}}><option>Pagi & petang</option><option>Setelah salat</option></select></label>
      <label className="phase2-label mt-3">Pilih bacaan<select value={activeZikr} onChange={event=>setActiveZikr(event.target.value)}>{visibleZikr.map(item=><option key={item.id} value={item.id}>{item.latin}</option>)}</select></label>
      <div className="mt-4 rounded-xl bg-slate-50 p-4 text-center">
        <p className="phase2-arabic" lang="ar" dir="rtl">{selectedZikr.arabic}</p><p className="mt-2 font-semibold">{selectedZikr.latin}</p><p className="mt-1 text-sm text-slate-500">{selectedZikr.meaning}</p><p className="mt-2 text-[11px] text-slate-500">Sumber: {selectedZikr.source}</p>
        <p className="mt-3 font-mono text-4xl font-semibold tabular-nums">{count}<span className="text-base text-slate-400"> / {selectedZikr.target}</span></p>
        <div className="mt-3 flex justify-center gap-2"><button className="phase2-secondary" onClick={()=>setZikrCount(value=>({...value,[activeZikr]:0}))}><RotateCcw size={14}/> Reset</button><button className="phase2-primary" onClick={incrementZikr}>Tambah hitungan</button></div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Dzikir yang ditampilkan merupakan bacaan umum; untuk susunan lengkap pagi, petang, dan sesudah salat, rujuk sumber hadis yang tepercaya.</p>
    </section>


    <section className="phase2-card">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="phase2-eyebrow">FASE 3</p><h2 className="text-lg font-semibold">Statistik dan evaluasi ibadah</h2><p className="text-xs text-slate-500">Ringkasan otomatis dari catatan yang tersimpan di perangkat ini.</p></div><span className="phase2-counter">{streak} hari streak</span></div>
      <div className="phase2-stats">
        <div><span>Salat tercatat · 7 hari</span><strong>{weeklyTotal}/35</strong></div>
        <div><span>Tepat waktu · 7 hari</span><strong>{weeklyOnTime}</strong></div>
        <div><span>Salat bulan ini</span><strong>{monthlyTotal}</strong></div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="phase3-chart">
          <div className="flex items-center justify-between gap-2"><strong className="text-sm">Konsistensi 7 hari</strong><span className="text-xs text-slate-500">{Math.round(weeklyTotal/35*100)}%</span></div>
          <div className="phase3-bars" role="img" aria-label="Jumlah salat tercatat selama tujuh hari terakhir">
            {weeklyDays.map(day=><div className="phase3-bar-column" key={day.key}><div className="phase3-bar-track"><span style={{height:`${day.count/5*100}%`}}/></div><small>{day.label}</small><b>{day.count}</b></div>)}
          </div>
        </div>
        <div className="phase3-chart">
          <strong className="text-sm">Evaluasi bulan berjalan</strong>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div><b className="block text-xl">{monthlyOnTime}</b><small>Tepat waktu</small></div>
            <div><b className="block text-xl">{monthlyLate}</b><small>Terlambat</small></div>
            <div><b className="block text-xl">{monthlyQadha}</b><small>Qadha</small></div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Jurnal salat: {journalMonthCount} catatan · Puasa Ramadan: {ramadanDays} hari · Hitungan dzikir tersimpan: {dzikirTotal.toLocaleString("id-ID")}</p>
        </div>
      </div>
      <div className="mt-4"><strong className="text-sm">Riwayat salat · 7 hari terakhir</strong><div className="mt-2 grid gap-2 sm:grid-cols-2">
        {recentActivity.map(day=><div className="phase3-activity" key={day.key}><span className="text-xs font-semibold">{day.label}</span><span className="text-xs text-slate-500">{PRAYERS.filter(prayer=>day.record[prayer.key]).length}/5 tercatat</span><div className="flex flex-wrap gap-1">{PRAYERS.map(prayer=><span key={prayer.key} className={`phase3-dot ${day.record[prayer.key]??"empty"}`} title={`${prayer.label}: ${day.record[prayer.key]??"Belum ditandai"}`}>{prayer.label.slice(0,1)}</span>)}</div></div>)}
      </div></div>
      <p className="mt-3 text-[11px] text-slate-500">Statistik menggunakan data tracker fase 2. Data jurnal dan Ramadan ditampilkan sebagai ringkasan terpisah; catatan yang belum pernah diisi tidak dihitung. Persentase adalah proporsi salat yang ditandai dari 35 kesempatan dalam tujuh hari.</p>
    </section>
    <CompassPanel coordinates={coordinates}/>
  </div>;
}
