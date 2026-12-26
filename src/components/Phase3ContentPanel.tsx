import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, LoaderCircle, Search, Sparkles } from "lucide-react";

type ApiEnvelope<T> = { code?: number; data?: T; status?: string };
type SurahMeta = { number: number; name: string; englishName: string; englishNameTranslation: string; numberOfAyahs: number; revelationType: string };
type Ayah = { numberInSurah: number; text: string; number: number; audio?: string };
type SurahEdition = { name: string; ayahs: Ayah[] };
type HadithPayload = { name?: string; contents?: { number?: number; arab?: string; id?: string; meaning?: string }; data?: { contents?: { number?: number; arab?: string; id?: string } } };
type DailyContent = { arabic: string; translation: string; reference: string; hadithArabic?: string; hadithTranslation?: string; hadithReference?: string };
type ImsakRow = { tanggal: number; tanggal_masehi: string; hari?: string; imsak: string; subuh: string; terbit: string; dhuha: string; dzuhur: string; ashar: string; maghrib: string; isya: string };
type ImsakData = { provinsi: string; kabkota: string; hijriah?: string; masehi?: string; status?: string; perkiraan?: boolean; keterangan?: string; imsakiyah: ImsakRow[] };
const QURAN_API = "https://api.alquran.cloud/v1";
const EQURAN_API = "https://equran.id/api/v2/imsakiyah";
const DAILY_CACHE = "jadwal-ibadah-daily-content-v1";
const SURAHS_CACHE = "jadwal-ibadah-surah-list-v1";
const SURAH_CONTENT_CACHE = "jadwal-ibadah-surah-content-v1-";
const IMSAK_CACHE = "jadwal-ibadah-imsakiyah-v1-";

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Server data merespons HTTP " + response.status);
  return response.json() as Promise<T>;
}
function dayOfYear(date: Date) { return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(),0,1)) / 86400000); }
function dateKey(date: Date) { return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0"); }

function DailyCard() {
  const [daily, setDaily] = useState<DailyContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const key = DAILY_CACHE + "-" + dateKey(new Date());
    try {
      const saved = localStorage.getItem(key);
      if (saved) { setDaily(JSON.parse(saved) as DailyContent); setLoading(false); return () => { active = false; }; }
    } catch { /* ignore invalid cache */ }
    const index = dayOfYear(new Date()) % 6236 + 1;
    void Promise.allSettled([
      getJson<ApiEnvelope<{ text: string; number: number; surah: { number: number; englishName: string }; numberInSurah: number }>>(QURAN_API + "/ayah/" + index + "/editions/quran-uthmani,id.indonesian"),
      getJson<HadithPayload>("https://api.hadith.gading.dev/books/bukhari/" + (dayOfYear(new Date()) % 100 + 1)),
    ]).then(results => {
      if (!active) return;
      const q = results[0].status === "fulfilled" ? results[0].value as unknown as { data?: Array<{ text: string; numberInSurah: number; surah?: { englishName: string } }> } : null;
      const h = results[1].status === "fulfilled" ? results[1].value : null;
      const firstAyah = q?.data?.[0];
      const arabic = firstAyah?.text ?? "";
      const translation = q?.data?.[1]?.text ?? "";
      if (!arabic || !translation) { setError("Ayat harian belum dapat dimuat. Periksa koneksi lalu coba lagi."); setLoading(false); return; }
      const contents = h?.data?.contents ?? h?.contents;
      const value: DailyContent = { arabic, translation, reference: (firstAyah?.surah?.englishName ?? "Al-Qur'an") + " · ayat " + (firstAyah?.numberInSurah ?? "?") };
      if (contents?.arab) { value.hadithArabic = contents.arab; value.hadithTranslation = contents.id; value.hadithReference = "HR. Bukhari No. " + (contents.number ?? (dayOfYear(new Date()) % 100 + 1)); }
      setDaily(value); setLoading(false);
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* cache is optional */ }
    }).catch(() => { if (active) { setError("Konten harian gagal dimuat."); setLoading(false); } });
    return () => { active = false; };
  }, []);
  return <section className="phase3-content-card mt-5">
    <div className="flex items-center gap-2"><Sparkles size={17}/><div><p className="phase3-content-kicker">KONTEN HARIAN</p><h2 className="text-lg font-semibold">Ayat dan Hadis Harian</h2></div></div>
    {loading ? <p className="mt-4 flex items-center gap-2 text-sm"><LoaderCircle className="animate-spin" size={16}/> Memuat konten harian…</p> : error ? <p className="mt-4 text-sm text-amber-700">{error}</p> : daily && <div className="mt-4 grid gap-4">
      <article><p className="phase3-content-kicker">AYAT AL-QUR'AN · {daily.reference}</p><p className="phase3-content-arabic mt-2" dir="rtl" lang="ar" translate="no">{daily.arabic}</p><p className="mt-3 text-sm leading-7">{daily.translation}</p></article>
      {daily.hadithTranslation && <article className="border-t border-current/10 pt-4"><p className="phase3-content-kicker">HADIS · {daily.hadithReference}</p>{daily.hadithArabic && <p className="phase3-content-arabic mt-2" dir="rtl" lang="ar">{daily.hadithArabic}</p>}<p className="mt-3 text-sm leading-7">{daily.hadithTranslation}</p></article>}
    </div>}
    
  </section>;
}

function QuranReader() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [selected, setSelected] = useState(1);
  const [arabic, setArabic] = useState<SurahEdition | null>(null);
  const [translation, setTranslation] = useState<SurahEdition | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [bookmarks, setBookmarks] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("jadwal-ibadah-quran-bookmarks") ?? "[]") as string[]; } catch { return []; } });
  const [target, setTarget] = useState(() => localStorage.getItem("jadwal-ibadah-quran-target") ?? "10");
  const [arabicSize,setArabicSize]=useState(32);
  const [readToday, setReadToday] = useState(() => localStorage.getItem("jadwal-ibadah-quran-last-read") === dateKey(new Date()));
  useEffect(() => {
    let active = true;
    try { const cached = localStorage.getItem(SURAHS_CACHE); if (cached) setSurahs(JSON.parse(cached) as SurahMeta[]); } catch { /* fetch below */ }
    if (!surahs.length) void getJson<ApiEnvelope<SurahMeta[]>>(QURAN_API + "/surah").then(r => { if (active && r.data) { setSurahs(r.data); try { localStorage.setItem(SURAHS_CACHE, JSON.stringify(r.data)); } catch { /* optional cache */ } } }).catch(() => { if (active) setError("Daftar surah gagal dimuat."); });
    return () => { active = false; };
  }, [surahs.length]);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setArabic(null); setTranslation(null);
    const cacheKey = SURAH_CONTENT_CACHE + selected;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { arabic?: SurahEdition; translation?: SurahEdition };
        if (parsed.arabic?.ayahs?.length && parsed.translation?.ayahs?.length) {
          setArabic(parsed.arabic); setTranslation(parsed.translation); setLoading(false);
        }
      }
    } catch { /* discard malformed cache and fetch fresh data */ }
    void getJson<{ code: number; data: SurahEdition[] }>(QURAN_API + "/surah/" + selected + "/editions/quran-uthmani,id.indonesian")
      .then(r => {
        if (r.code !== 200 || !r.data?.[0] || !r.data?.[1]) throw new Error("Format data surah tidak sesuai.");
        if (!active) return;
        setArabic(r.data[0]); setTranslation(r.data[1]); setError("");
        try { localStorage.setItem(cacheKey, JSON.stringify({ arabic: r.data[0], translation: r.data[1] })); } catch { /* cache is optional */ }
      })
      .catch(e => {
        if (!active) return;
        try {
          const cached = localStorage.getItem(cacheKey);
          const parsed = cached ? JSON.parse(cached) as { arabic?: SurahEdition; translation?: SurahEdition } : null;
          if (parsed?.arabic?.ayahs?.length && parsed.translation?.ayahs?.length) {
            setArabic(parsed.arabic); setTranslation(parsed.translation);
            setError("Koneksi tidak tersedia. Menampilkan surah dari cache perangkat.");
          } else setError(e instanceof Error ? e.message : "Surah gagal dimuat.");
        } catch { setError("Surah gagal dimuat dan cache tidak dapat dibaca."); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selected]);
  const current = surahs.find(s => s.number === selected);
  const filtered = useMemo(() => surahs.filter(s => (s.englishName + " " + s.englishNameTranslation).toLowerCase().includes(query.toLowerCase())), [surahs, query]);
  function toggleBookmark(ayah: number) { const key = selected + ":" + ayah; const next = bookmarks.includes(key) ? bookmarks.filter(v => v !== key) : [...bookmarks, key]; setBookmarks(next); localStorage.setItem("jadwal-ibadah-quran-bookmarks", JSON.stringify(next)); }
  function markRead() { localStorage.setItem("jadwal-ibadah-quran-last-read", dateKey(new Date())); setReadToday(true); }
  return <section className="phase3-content-card">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="phase3-content-kicker">AL-QUR'AN</p><h2 className="text-xl font-semibold">Baca Al-Qur'an</h2><p className="mt-1 text-xs opacity-70">Teks Arab, terjemahan Indonesia, bookmark ayat, target harian, dan cache offline untuk surah yang pernah dibuka.</p></div><span className="phase3-content-pill">{bookmarks.length} bookmark</span></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.5fr]">
      <label className="phase3-content-label"><span>Cari surah</span><div className="flex items-center gap-2"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nama surah"/></div></label>
      <label className="phase3-content-label"><span>Pilih surah</span><select value={selected} onChange={e=>setSelected(Number(e.target.value))}>{filtered.map(s=><option key={s.number} value={s.number}>{s.number}. {s.englishName} — {s.englishNameTranslation}</option>)}</select></label>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{current?.englishName ?? "Surah " + selected}</p><p className="text-xs opacity-70">{current?.numberOfAyahs ?? "…"} ayat · {current?.revelationType === "Meccan" ? "Makkiyah" : current?.revelationType === "Medinan" ? "Madaniyah" : ""}</p></div><div className="flex gap-2"><button className="phase3-content-button" onClick={()=>setSelected(v=>Math.max(1,v-1))} disabled={selected===1}><ChevronLeft size={15}/> Sebelumnya</button><button className="phase3-content-button" onClick={()=>setSelected(v=>Math.min(114,v+1))} disabled={selected===114}>Berikutnya <ChevronRight size={15}/></button></div></div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><label className="phase3-content-label flex-1"><span>Target tilawah harian (ayat)</span><input type="number" min="1" max="286" value={target} onChange={e=>{setTarget(e.target.value);localStorage.setItem("jadwal-ibadah-quran-target",e.target.value);}}/></label><label className="phase3-content-label">Ukuran Arab<select value={arabicSize} onChange={e=>setArabicSize(Number(e.target.value))}><option value={28}>Normal</option><option value={32}>Besar</option><option value={38}>Ekstra besar</option></select></label></div>
    {loading ? <p className="mt-5 flex items-center gap-2 text-sm"><LoaderCircle size={16} className="animate-spin"/> Memuat surah…</p> : error ? <p className="mt-4 text-sm text-amber-700">{error}</p> : arabic && translation && <div className="mt-4 grid gap-3">{arabic.ayahs.map((ayah,i)=>{const translated=translation.ayahs[i];const saved=bookmarks.includes(selected+":"+ayah.numberInSurah);return <article className="phase3-content-ayah" key={ayah.number}><div className="flex items-center justify-between gap-3"><span className="phase3-content-pill">{ayah.numberInSurah}</span><button className={"phase3-content-button "+(saved?"active":"")} onClick={()=>toggleBookmark(ayah.numberInSurah)}>{saved?"Tersimpan":"Bookmark ayat"}</button></div><p className="phase3-content-arabic mt-3" dir="rtl" lang="ar" translate="no" style={{fontSize:arabicSize+"px"}}>{ayah.text}</p><p className="mt-3 text-sm leading-7">{translated?.text ?? "Terjemahan belum tersedia."}</p>{ayah.audio && <audio className="mt-2 w-full" controls preload="none" src={ayah.audio}>Audio tidak didukung browser.</audio>}</article>;})}</div>}
    <button className="phase3-content-primary mt-4" onClick={markRead}>{readToday ? "Tilawah hari ini sudah ditandai" : "Tandai tilawah hari ini selesai"}</button>
    <p className="mt-2 text-[11px] opacity-70">Penanda terakhir dibaca dan bookmark disimpan di perangkat ini. Audio mengikuti ketersediaan data API.</p>
  </section>;
}

function Imsakiyah() {
  const [provinces,setProvinces]=useState<string[]>([]);
  const [cities,setCities]=useState<string[]>([]);
  const [province,setProvince]=useState("");
  const [city,setCity]=useState("");
  const [data,setData]=useState<ImsakData|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;void getJson<ApiEnvelope<string[]>>(EQURAN_API+"/provinsi").then(r=>{if(active&&r.data){setProvinces(r.data);}}).catch(()=>{if(active)setError("Daftar provinsi imsakiyah tidak tersedia. Coba lagi nanti.");});return()=>{active=false;};},[]);
  useEffect(()=>{if(!province){setCities([]);setCity("");return;}let active=true;setCity("");setData(null);void getJson<ApiEnvelope<string[]>>(EQURAN_API+"/kabkota?provinsi="+encodeURIComponent(province)).then(r=>{if(active&&r.data)setCities(r.data);}).catch(()=>{if(active)setError("Daftar kabupaten/kota gagal dimuat.");});return()=>{active=false;};},[province]);
  async function loadSchedule(){
    if(!province||!city)return;
    setLoading(true);setError("");
    const cacheKey=IMSAK_CACHE+encodeURIComponent(province)+"-"+encodeURIComponent(city);
    try{
      const r=await getJson<ApiEnvelope<ImsakData>>(EQURAN_API+"?provinsi="+encodeURIComponent(province)+"&kabkota="+encodeURIComponent(city));
      if(!r.data?.imsakiyah?.length)throw new Error("Jadwal 30 hari belum tersedia dari server.");
      setData(r.data);
      try{localStorage.setItem(cacheKey,JSON.stringify(r.data));}catch{/* cache is optional */}
    }catch(e){
      try{
        const cached=localStorage.getItem(cacheKey);
        const parsed=cached?JSON.parse(cached) as ImsakData:null;
        if(parsed?.imsakiyah?.length){setData(parsed);setError("Koneksi tidak tersedia. Menampilkan jadwal terakhir yang tersimpan; periksa tanggal dan status perkiraannya.");}
        else setError(e instanceof Error?e.message:"Jadwal imsakiyah gagal dimuat.");
      }catch{setError("Jadwal gagal dimuat dan cache tidak dapat dibaca.");}
    }finally{setLoading(false);}
  }
  function downloadCsv(){if(!data)return;const rows=[["Tanggal","Hari","Imsak","Subuh","Terbit","Duha","Zuhur","Asar","Magrib","Isya"],...data.imsakiyah.map(r=>[r.tanggal_masehi,r.hari??"",r.imsak,r.subuh,r.terbit,r.dhuha,r.dzuhur,r.ashar,r.maghrib,r.isya])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="imsakiyah-"+(data.kabkota||"ramadan").toLowerCase().replaceAll(" ","-")+".csv";a.click();URL.revokeObjectURL(url);}
  return <section className="phase3-content-card">
    <p className="phase3-content-kicker">RAMADAN</p><h2 className="text-xl font-semibold">Jadwal Imsak</h2><p className="mt-1 text-xs opacity-70">Pilih provinsi dan kabupaten/kota. Jadwal terbaru yang berhasil dimuat disimpan di perangkat untuk akses offline.</p>
    <div className="imsak-no-print"><div className="mt-4 grid gap-2 sm:grid-cols-2"><label className="phase3-content-label"><span>Provinsi</span><select value={province} onChange={e=>setProvince(e.target.value)}><option value="">Pilih provinsi</option>{provinces.map(v=><option key={v}>{v}</option>)}</select></label><label className="phase3-content-label"><span>Kabupaten/kota</span><select value={city} onChange={e=>setCity(e.target.value)} disabled={!province}><option value="">Pilih kabupaten/kota</option>{cities.map(v=><option key={v}>{v}</option>)}</select></label></div>
    <button className="phase3-content-primary mt-3" onClick={()=>void loadSchedule()} disabled={!province||!city||loading}>{loading?<LoaderCircle size={15} className="animate-spin"/>:"Muat jadwal imsak"}</button></div>
    {error&&<p className="mt-3 text-sm text-amber-700">{error}</p>}
    {data&&<><div className="imsak-print-heading mt-4"><p className="font-semibold">{data.kabkota}, {data.provinsi}</p><p className="text-xs opacity-70">Ramadan {data.hijriah??""} · {data.masehi??""} {data.perkiraan?"· Tanggal perkiraan":""}</p></div><div className="imsak-no-print mt-2 flex gap-2"><button className="phase3-content-button" onClick={()=>window.print()}>Cetak</button><button className="phase3-content-button" onClick={downloadCsv}><Download size={14}/> Ekspor CSV</button></div>{data.keterangan&&<p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{data.keterangan}</p>}<div className="mt-3 overflow-x-auto"><table className="phase3-content-table"><thead><tr>{["Tgl","Imsak","Subuh","Terbit","Duha","Zuhur","Asar","Magrib","Isya"].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{data.imsakiyah.map(row=><tr key={row.tanggal_masehi}><td>{row.tanggal}<small>{row.hari??""}</small></td>{[row.imsak,row.subuh,row.terbit,row.dhuha,row.dzuhur,row.ashar,row.maghrib,row.isya].map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div></>}
  </section>;
}

function ZakatCalculator() {
  const [goldPrice,setGoldPrice]=useState("1500000");
  const [cash,setCash]=useState("0");
  const [savings,setSavings]=useState("0");
  const [gold,setGold]=useState("0");
  const [trade,setTrade]=useState("0");
  const [receivables,setReceivables]=useState("0");
  const [debts,setDebts]=useState("0");
  const [haul,setHaul]=useState(false);
  const [edited,setEdited]=useState(false);
  const n=(v:string)=>Math.max(0,Number(v)||0);
  const nisab=85*n(goldPrice);
  const total=n(cash)+n(savings)+n(gold)*n(goldPrice)+n(trade)+n(receivables);
  const net=Math.max(0,total-n(debts));
  const eligible=net>=nisab&&haul;
  const amount=eligible?net*.025:0;
  const rupiah=(v:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(v);
  const fields=[["Uang tunai",cash,setCash],["Tabungan/deposito",savings,setSavings],["Emas (gram)",gold,setGold],["Nilai aset perdagangan",trade,setTrade],["Piutang yang dapat ditagih",receivables,setReceivables],["Utang jatuh tempo",debts,setDebts]] as const;
  return <section className="phase3-content-card">
    <p className="phase3-content-kicker">ZAKAT</p><h2 className="text-xl font-semibold">Kalkulator zakat maal</h2><p className="mt-1 text-xs opacity-70">Estimasi zakat 2,5% dengan nisab setara 85 gram emas. Harga emas dapat diubah sesuai harga yang Anda gunakan.</p>
    <label className="phase3-content-label mt-4"><span>Harga emas per gram (Rp)</span><input inputMode="numeric" type="number" min="0" value={goldPrice} onChange={e=>{setGoldPrice(e.target.value);setEdited(true);}}/></label>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">{fields.map(([label,value,set])=><label className="phase3-content-label" key={label}><span>{label}{label==="Emas (gram)"?"":" (Rp)"}</span><input type="number" min="0" inputMode="decimal" value={value} onChange={e=>set(e.target.value)}/></label>)}</div>
    <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={haul} onChange={e=>setHaul(e.target.checked)}/> Harta telah dimiliki selama satu haul (1 tahun Hijriah).</label>
    <div className="phase3-content-result mt-4"><div className="grid grid-cols-2 gap-3"><div><p className="text-xs opacity-70">Nisab 85 gram</p><strong>{rupiah(nisab)}</strong></div><div><p className="text-xs opacity-70">Harta bersih</p><strong>{rupiah(net)}</strong></div></div><div className="mt-4 border-t border-current/15 pt-3"><p className="text-xs opacity-70">Estimasi zakat maal</p><p className="mt-1 text-2xl font-bold">{rupiah(amount)}</p><p className="mt-1 text-xs">{!haul?"Belum memenuhi haul yang dipilih.":net<nisab?"Belum mencapai nisab.":"Memenuhi nisab dan haul berdasarkan input."}</p></div></div>
    <p className="mt-3 text-[11px] opacity-70">{edited?"Harga emas menggunakan angka yang Anda masukkan.":"Harga emas awal hanya nilai contoh dan perlu diperbarui."} Perhitungan ini estimasi umum; ketentuan harta, pengurang, dan haul dapat berbeda menurut jenis zakat serta pendapat fikih. Konfirmasikan kepada amil/lembaga zakat.</p>
  </section>;
}

export default function Phase3ContentPanel({ mode }: { mode: "daily" | "quran" | "utilities" }) {
  if (mode === "daily") return <DailyCard/>;
  if (mode === "quran") return <div className="mt-5"><QuranReader/></div>;
  return <div className="grid gap-4"><Imsakiyah/><ZakatCalculator/></div>;
}
