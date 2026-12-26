import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { IbadahTabProps } from "./types";
import Phase2WorshipPanel from "../Phase2WorshipPanel";

export default function IbadahTab(props:IbadahTabProps){
  const {tasbih,setTasbih,tasbihNotice,setTasbihNotice,zikrOptions,resetTasbihSession,incrementTasbih,coordinates,calendarDays,now,remindersEnabled,notificationPermission,requestNotification}=props;
  const [showOther,setShowOther]=useState(false);
  const selected=zikrOptions.find(item=>item.value===tasbih.zikr)??zikrOptions[0];
  return <div className="mt-5 grid gap-4">
    <section className="tasbih-panel">
      <div className="flex items-center justify-between gap-3"><div><p className="eyebrow-dark">DZIKIR HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Tasbih digital</h2></div><button className="modal-secondary" onClick={()=>{resetTasbihSession();setTasbihNotice("");}}><RotateCcw size={14}/> Reset</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,.8fr)] sm:items-center">
        <div className="flex justify-center">
          <button type="button" className="tasbih-orb" onClick={incrementTasbih} aria-label="Tambah hitungan dzikir">
            <span className="tasbih-orb-label">HITUNGAN</span><strong>{tasbih.count}</strong><small>dari {tasbih.target}</small><span className="tasbih-orb-hint">Ketuk untuk menghitung</span>
          </button>
        </div>
        <div className="min-w-0">
          <label className="field-label">Bacaan dzikir<select value={tasbih.zikr} onChange={event=>{setTasbih(v=>({...v,zikr:event.target.value,count:0}));setTasbihNotice("");}}>{zikrOptions.map(item=><option key={item.value} value={item.value}>{item.value}</option>)}</select></label>
          <p className="mt-2 text-sm text-[#68776e]">{selected?.meaning}</p>
          <label className="field-label mt-4">Target<select value={tasbih.target} onChange={event=>setTasbih(v=>({...v,target:Number(event.target.value),count:0}))}><option value={33}>33 kali</option><option value={34}>34 kali</option><option value={100}>100 kali</option><option value={1}>Bebas</option></select></label>
          <div className="mt-4 flex gap-2"><button className="modal-secondary" onClick={resetTasbihSession}>Ulangi</button><button className="modal-primary" onClick={incrementTasbih}>Tambah</button></div>
          {tasbihNotice&&<p className="mt-3 text-xs text-[#476b50]" role="status">{tasbihNotice}</p>}
        </div>
      </div>
    </section>
    <Phase2WorshipPanel coordinates={coordinates} calendarDays={calendarDays} now={now} remindersEnabled={remindersEnabled} notificationPermission={notificationPermission} requestNotification={requestNotification}/>
  </div>;
}
