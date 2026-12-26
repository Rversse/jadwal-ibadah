import { Check, Plus, RotateCcw } from "lucide-react";
import type { IbadahTabProps } from "./types";
import Phase2WorshipPanel from "../Phase2WorshipPanel";

export default function IbadahTab({
  journalWeekPrayerCount, journalMonthPrayerCount, journalMonthCharity, date,
  journalToday, journalPrayers, toggleJournalPrayer, charityInput, setCharityInput,
  charityNoteInput, setCharityNoteInput, saveCharityEntry, journalMessage,
  ramadanDaysCompleted, ramadanProgress, setRamadanProgress, quranProgressPercent,
  todayRamadanRecord, updateRamadanToday, quranPagesInput, setQuranPagesInput,
  addQuranPages, remindersEnabled, notificationPermission, ramadanNotice,
  tasbih, setTasbih, tasbihNotice, setTasbihNotice, zikrOptions,
  resetTasbihSession, incrementTasbih, coordinates, calendarDays, now, requestNotification,
}: IbadahTabProps) {
  return (
    <>
      <Phase2WorshipPanel coordinates={coordinates} calendarDays={calendarDays} now={now} remindersEnabled={remindersEnabled} notificationPermission={notificationPermission} requestNotification={requestNotification}/>

    <section className="mt-5">
      <article className="journal-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">JURNAL IBADAH</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Catatan ibadah harian</h2><p className="mt-1 text-sm text-[#77847b]">Pantau salat dan catat sedekah secara pribadi.</p></div>
          <span className="journal-local"><Check size={13}/> Tersimpan di perangkat</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="journal-stat"><p className="text-xs text-[#849087]">Salat tercatat · 7 hari</p><p className="mt-2 font-mono text-3xl font-semibold text-[#1b3028]">{journalWeekPrayerCount}<span className="ml-1 text-sm font-normal text-[#849087]">/ 35</span></p></div>
          <div className="journal-stat"><p className="text-xs text-[#849087]">Salat tercatat · bulan ini</p><p className="mt-2 font-mono text-3xl font-semibold text-[#1b3028]">{journalMonthPrayerCount}</p></div>
          <div className="journal-stat"><p className="text-xs text-[#849087]">Sedekah · bulan ini</p><p className="mt-2 font-mono text-2xl font-semibold text-[#1b3028]">{journalMonthCharity.toLocaleString("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0})}</p></div>
        </div>
        <div className="mt-5 rounded-xl border border-[#e8ece5] bg-[#fafbf8] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-[#1b3028]">Checklist salat hari ini</h3><span className="text-xs text-[#849087]">{date}</span></div>
          <div className="mt-3 grid gap-2 sm:grid-cols-5">
            {journalPrayers.map(name=><label key={name} className={`journal-prayer ${journalToday.prayers[name] ? "checked" : ""}`}><input type="checkbox" className="accent-[#1b3a2e]" checked={Boolean(journalToday.prayers[name])} onChange={event=>toggleJournalPrayer(name,event.target.checked)}/><span>{name}</span></label>)}
          </div>
          <p className="mt-3 text-[10px] leading-5 text-[#929c94]">Checklist ini hanya catatan pribadi, bukan penilaian atau pengingat bahwa ibadah seseorang sah atau tidak.</p>
        </div>
        <div className="mt-4 rounded-xl border border-[#e8ece5] p-4">
          <h3 className="text-sm font-semibold text-[#1b3028]">Catatan sedekah</h3>
          <p className="mt-1 text-xs text-[#849087]">Total tercatat hari ini: {journalToday.charityAmount.toLocaleString("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0})}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
            <input className="journal-input" type="number" min="0" max="999999999" value={charityInput} onChange={event=>setCharityInput(event.target.value)} placeholder="Nominal (Rp)" aria-label="Nominal sedekah"/>
            <input className="journal-input" value={charityNoteInput} onChange={event=>setCharityNoteInput(event.target.value)} placeholder="Catatan (opsional)" aria-label="Catatan sedekah"/>
            <button className="journal-save" onClick={saveCharityEntry}><Plus size={15}/> Simpan</button>
          </div>
          {journalToday.charityNote && <p className="mt-2 text-xs text-[#77847b]">Catatan terakhir: {journalToday.charityNote}</p>}
        </div>
        {journalMessage && <p className="mt-3 text-xs text-[#806d40]" role="status">{journalMessage}</p>}
      </article>
    </section>

    <section className="mt-5">
      <article className="ramadan-progress-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">MODE RAMADAN</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Persiapan dan progres ibadah</h2><p className="mt-1 text-sm text-[#77847b]">Catat puasa dan tilawah harian. Data tersimpan di perangkat ini.</p></div>
          <span className="ramadan-local"><Check size={13}/> Tersimpan lokal</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="ramadan-stat"><p className="text-xs text-[#849087]">Hari berpuasa tercatat</p><p className="mt-2 font-mono text-3xl font-semibold text-[#1b3028]">{ramadanDaysCompleted}</p><p className="mt-1 text-[10px] text-[#929c94]">Hari yang ditandai selesai</p></div>
          <div className="ramadan-stat"><p className="text-xs text-[#849087]">Total tilawah</p><p className="mt-2 font-mono text-3xl font-semibold text-[#1b3028]">{ramadanProgress.totalPages.toLocaleString("id-ID")}</p><p className="mt-1 text-[10px] text-[#929c94]">dari {ramadanProgress.pageTarget.toLocaleString("id-ID")} halaman</p></div>
          <div className="ramadan-stat"><p className="text-xs text-[#849087]">Target khatam</p><p className="mt-2 font-mono text-3xl font-semibold text-[#1b3028]">{Math.round(quranProgressPercent)}%</p><p className="mt-1 text-[10px] text-[#929c94]">Progres menuju target</p></div>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#e8ece5] bg-[#fafbf8] p-4">
            <h3 className="text-sm font-semibold text-[#1b3028]">Checklist puasa hari ini</h3>
            <p className="mt-1 text-xs text-[#849087]">{date}</p>
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-[#e2e8df] bg-white p-3 text-sm text-[#34483c]"><input type="checkbox" className="h-4 w-4 accent-[#1b3a2e]" checked={todayRamadanRecord.fasting} onChange={event=>updateRamadanToday({fasting:event.target.checked})}/> Saya telah menyelesaikan puasa hari ini</label>
            <p className="mt-2 text-[10px] leading-5 text-[#929c94]">Checklist ini adalah catatan pribadi, bukan penentu sah atau tidaknya puasa.</p>
          </div>
          <div className="rounded-xl border border-[#e8ece5] bg-[#fafbf8] p-4">
            <h3 className="text-sm font-semibold text-[#1b3028]">Catat tilawah Al-Qur'an</h3>
            <p className="mt-1 text-xs text-[#849087]">Halaman yang dibaca hari ini: {todayRamadanRecord.quranPages}</p>
            <div className="mt-3 flex gap-2"><input className="ramadan-pages-input" type="number" min="1" max="604" step="1" value={quranPagesInput} onChange={event=>setQuranPagesInput(event.target.value)} aria-label="Jumlah halaman Al-Qur'an"/><button className="ramadan-add-button" onClick={addQuranPages}><Plus size={15}/> Tambah</button></div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e9eee6]"><div className="h-full rounded-full bg-[#b49a60] transition-all" style={{width:`${quranProgressPercent}%`}}/></div>
            <label className="mt-3 flex items-center justify-between gap-3 text-xs text-[#77847b]">Target halaman<select className="ramadan-target" value={ramadanProgress.pageTarget} onChange={event=>setRamadanProgress(value=>({...value,pageTarget:Number(event.target.value)}))}><option value={604}>604 halaman (1 kali khatam)</option><option value={302}>302 halaman</option><option value={150}>150 halaman</option></select></label>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-[#e8ece5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-[#1b3028]">Pengingat sahur dan berbuka</h3><p className="mt-1 text-xs text-[#849087]">Menggunakan jadwal imsak dan Magrib sesuai lokasi terpilih.</p></div><span className="text-xs text-[#929c94]">{remindersEnabled && notificationPermission==="granted" ? "Notifikasi tersedia" : "Aktifkan notifikasi waktu salat di atas"}</span></div>
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-[#526257]"><input type="checkbox" className="accent-[#1b3a2e]" checked={ramadanProgress.sahurReminder} onChange={event=>setRamadanProgress(value=>({...value,sahurReminder:event.target.checked}))}/> Pengingat imsak</label>
            <label className="flex items-center gap-2 text-sm text-[#526257]"><input type="checkbox" className="accent-[#1b3a2e]" checked={ramadanProgress.iftarReminder} onChange={event=>setRamadanProgress(value=>({...value,iftarReminder:event.target.checked}))}/> Pengingat berbuka</label>
          </div>
          <p className="mt-2 text-[10px] text-[#929c94]">Notifikasi berjalan saat aplikasi terbuka dan izin browser diberikan.</p>
        </div>
        {ramadanNotice && <p className="mt-3 text-xs text-[#806d40]" role="status">{ramadanNotice}</p>}
      </article>
    </section>



    <section className="mt-5">
      <article className="tasbih-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">IBADAH HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Tasbih digital</h2><p className="mt-1 text-sm text-[#77847b]">Hitung zikir dan jaga rutinitas harian.</p></div>
          <span className="tasbih-saved"><Check size={13}/> Tersimpan di perangkat</span>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-[#e8ece5] bg-[#fafbf8] p-4 sm:p-6">
            <label className="field-label">Pilih zikir<select value={tasbih.zikr} onChange={event=>{setTasbih(value=>({...value,zikr:event.target.value,count:0}));setTasbihNotice("");}}>{zikrOptions.map(item=><option key={item.value} value={item.value}>{item.value}</option>)}</select></label>
            <p className="mt-2 text-xs text-[#849087]">{zikrOptions.find(item=>item.value===tasbih.zikr)?.meaning}</p>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div><p className="eyebrow-dark">HITUNGAN SESI</p><p className="mt-1 font-mono text-5xl font-semibold tracking-tight text-[#1b3028] tabular-nums">{tasbih.count}</p></div>
              <div className="text-right"><p className="text-xs text-[#849087]">Target</p><select aria-label="Target zikir" className="mt-1 rounded-lg border border-[#dfe5dc] bg-white px-3 py-2 text-sm font-semibold text-[#1b3028]" value={tasbih.target} onChange={event=>setTasbih(value=>({...value,target:Number(event.target.value)}))}><option value={33}>33 kali</option><option value={100}>100 kali</option><option value={1000}>1.000 kali</option></select></div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e9eee6]"><div className="h-full rounded-full bg-[#b49a60] transition-all" style={{width:`${Math.min(100,tasbih.count/tasbih.target*100)}%`}}/></div>
            <div className="mt-5 flex items-center gap-3">
              <button className="tasbih-reset" onClick={resetTasbihSession} aria-label="Reset hitungan"><RotateCcw size={17}/></button>
              <button className="tasbih-count-button" onClick={incrementTasbih} aria-label="Tambah satu hitungan zikir"><Plus size={24}/><span>Hitung</span></button>
            </div>
            <p className="mt-3 min-h-5 text-center text-xs text-[#8a968d]" aria-live="polite">{tasbihNotice || `${Math.max(0,tasbih.target-tasbih.count)} hitungan lagi menuju target.`}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 content-start">
            <div className="tasbih-stat"><p className="text-xs text-[#849087]">Hari ini</p><p className="mt-2 font-mono text-2xl font-semibold text-[#1b3028]">{tasbih.today.toLocaleString("id-ID")}</p><p className="mt-1 text-[10px] text-[#929c94]">zikir</p></div>
            <div className="tasbih-stat"><p className="text-xs text-[#849087]">Total tersimpan</p><p className="mt-2 font-mono text-2xl font-semibold text-[#1b3028]">{tasbih.total.toLocaleString("id-ID")}</p><p className="mt-1 text-[10px] text-[#929c94]">zikir</p></div>
            <div className="col-span-2 rounded-xl border border-[#e8ece5] bg-white p-4"><p className="text-sm font-semibold text-[#1b3028]">Catatan penggunaan</p><ul className="mt-2 space-y-2 text-xs leading-5 text-[#77847b]"><li>• Hitungan otomatis tersimpan di browser ini.</li><li>• Saat target tercapai, hitungan sesi kembali ke nol dan total tetap bertambah.</li><li>• Getaran bergantung pada dukungan perangkat.</li></ul></div>
          </div>
        </div>
      </article>
    </section>



    </>
  );
}
