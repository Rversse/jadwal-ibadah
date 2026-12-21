import { useEffect, useMemo, useState } from "react";
import {
  Bell, BellRing, CalendarDays, Clock3, Compass, MapPin, MoonStar, Settings2, Sun,
  X, LoaderCircle, LocateFixed, Download,
} from "lucide-react";
import {
  getProvinces, getRegencies, getDistricts, getVillages, reverseGeocode,
  loadLocation, saveLocation,
  type Coordinates, type PrayerLocation, type Region,
} from "./services/locationService";
import { addMinutes, fetchPrayerTimes, formatCountdown, minutesUntil, type PrayerDay } from "./services/prayerApi";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type PrayerItem = { name: string; time: string; icon: typeof Sun; key: string };\ntype PrayerSettings = { offsets: Record<string, number>; reminderMinutes: number };\nconst DEFAULT_SETTINGS: PrayerSettings = { offsets: { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 }, reminderMinutes: 10 };

export default function App() {
  const [now, setNow] = useState(() => new Date());
  const [location, setLocation] = useState<PrayerLocation | null>(() => loadLocation());
  const [prayerDay, setPrayerDay] = useState<PrayerDay | null>(null);
  const [loadingPrayer, setLoadingPrayer] = useState(false);
  const [error, setError] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationModal, setLocationModal] = useState(false);
  const [provinces, setProvinces] = useState<Region[]>([]);
  const [regencies, setRegencies] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<Region[]>([]);
  const [villages, setVillages] = useState<Region[]>([]);
  const [provinceCode, setProvinceCode] = useState("");
  const [regencyCode, setRegencyCode] = useState("");
  const [districtCode, setDistrictCode] = useState("");
  const [villageCode, setVillageCode] = useState("");
  const [regionLoading, setRegionLoading] = useState(false);
  const [regionError, setRegionError] = useState("");
  const [remindersEnabled, setRemindersEnabled] = useState(() => localStorage.getItem("jadwal-ibadah-reminders") === "true");
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(() => "Notification" in window ? Notification.permission : "denied");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState("");\n  const [settingsOpen, setSettingsOpen] = useState(false);\n  const [settings, setSettings] = useState<PrayerSettings>(() => {\n    try { const saved = localStorage.getItem("jadwal-ibadah-settings"); return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; }\n  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!location) { setPrayerDay(null); return; }
    let active = true;
    const load = async () => {
      setLoadingPrayer(true);
      setError("");
      try {
        const data = await fetchPrayerTimes(location);
        if (active) setPrayerDay(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Gagal mengambil jadwal salat.");
      } finally {
        if (active) setLoadingPrayer(false);
      }
    };
    void load();
    const refresh = window.setInterval(load, 30 * 60 * 1000);
    return () => { active = false; window.clearInterval(refresh); };
  }, [location?.latitude, location?.longitude]);

  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event as BeforeInstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => { setInstallPrompt(null); setInstallMessage("Aplikasi berhasil dipasang."); });
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const timings = useMemo(() => {\n    if (!prayerDay?.timings) return undefined;\n    const adjusted = { ...prayerDay.timings };\n    (["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const).forEach(key => { adjusted[key] = addMinutes(adjusted[key], settings.offsets[key] ?? 0); });\n    return adjusted;\n  }, [prayerDay, settings.offsets]);

  useEffect(() => {
    if (!remindersEnabled || notificationPermission !== "granted" || !timings) return;
    const upcoming = [
      ["Subuh", timings.Fajr], ["Zuhur", timings.Dhuhr], ["Asar", timings.Asr],
      ["Magrib", timings.Maghrib], ["Isya", timings.Isha],
    ];
    const current = now.toTimeString().slice(0, 5);
    if (now.getSeconds() > 20) return;
    for (const [name, time] of upcoming) {
      const events = [
        { at: addMinutes(time, -settings.reminderMinutes), suffix: "before", title: `${name} ${settings.reminderMinutes} menit lagi`, body: `Persiapan untuk salat ${name}.` },
        { at: time, suffix: "at", title: `Waktu salat ${name}`, body: `Sudah masuk waktu salat ${name}.` },
      ];
      for (const event of events) {
        if (event.at !== current) continue;
        const key = `jadwal-ibadah-notified-${now.toLocaleDateString("en-CA")}-${name}-${event.suffix}`;
        if (localStorage.getItem(key)) continue;
        new Notification(event.title, { body: event.body, icon: `${import.meta.env.BASE_URL}pwa-192.svg`, tag: key });
        localStorage.setItem(key, "true");
      }
    }
  }, [now, remindersEnabled, notificationPermission, timings, settings.reminderMinutes]);

  const clock = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(now);
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(now);
  const prayers: PrayerItem[] = [
    { name: "Subuh", time: timings?.Fajr ?? "--:--", icon: MoonStar, key: "Fajr" },
    { name: "Zuhur", time: timings?.Dhuhr ?? "--:--", icon: Sun, key: "Dhuhr" },
    { name: "Asar", time: timings?.Asr ?? "--:--", icon: Sun, key: "Asr" },
    { name: "Magrib", time: timings?.Maghrib ?? "--:--", icon: Sun, key: "Maghrib" },
    { name: "Isya", time: timings?.Isha ?? "--:--", icon: MoonStar, key: "Isha" },
  ];
  const nextPrayer = useMemo(() => {
    if (!timings) return null;
    return prayers
      .map(item => ({ ...item, seconds: minutesUntil(item.time, now) }))
      .sort((a, b) => a.seconds - b.seconds)[0] ?? null;
  }, [prayerDay, now]);
  const sunrise = timings?.Sunrise ?? "--:--";
  const duha = timings ? addMinutes(timings.Sunrise, 15) : "--:--";
  const hijri = prayerDay?.hijri;

  async function enableReminders() {
    if (!("Notification" in window)) { setError("Browser ini tidak mendukung notifikasi."); return; }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    const enabled = permission === "granted";
    setRemindersEnabled(enabled);
    localStorage.setItem("jadwal-ibadah-reminders", String(enabled));
    if (!enabled) setError("Izin notifikasi belum diberikan. Periksa pengaturan browser.");
  }
  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallMessage(choice.outcome === "accepted" ? "Aplikasi sedang dipasang." : "Pemasangan dibatalkan.");
    setInstallPrompt(null);
  }

  async function detectLocation() {
    if (!navigator.geolocation) { setError("GPS tidak didukung browser ini."); return; }
    setLocationBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const point: Coordinates = { latitude: coords.latitude, longitude: coords.longitude };
        let label = "Lokasi GPS";
        try { label = await reverseGeocode(point); } catch { /* coordinates remain usable */ }
        const next: PrayerLocation = { ...point, label, source: "gps" };
        saveLocation(next);
        setLocation(next);
      } catch {
        setError("Lokasi berhasil didapat, tetapi gagal disimpan.");
      } finally { setLocationBusy(false); }
    }, (geoError) => {
      setError(geoError.code === geoError.PERMISSION_DENIED
        ? "Izin lokasi ditolak. Aktifkan izin GPS atau pilih lokasi manual."
        : "Lokasi GPS tidak berhasil didapat. Coba lagi atau pilih manual.");
      setLocationBusy(false);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 });
  }

  async function loadProvinceOptions() {
    setRegionLoading(true);
    setRegionError("");
    try {
      const data = await getProvinces();
      if (!data.length) throw new Error("Server mengirim daftar provinsi kosong.");
      setProvinces(data);
    } catch (err) {
      setProvinces([]);
      setRegionError(err instanceof Error ? err.message : "Data provinsi gagal dimuat. Periksa koneksi internet lalu coba lagi.");
    } finally { setRegionLoading(false); }
  }
  async function openLocationPicker() {
    setLocationModal(true);
    if (provinces.length) return;
    await loadProvinceOptions();
  }
  async function changeProvince(code: string) {
    setRegionError("");
    setProvinceCode(code); setRegencyCode(""); setDistrictCode(""); setVillageCode("");
    setRegencies([]); setDistricts([]); setVillages([]);
    if (!code) return;
    setRegionLoading(true);
    try { setRegencies(await getRegencies(code)); }
    catch (err) { setRegionError(err instanceof Error ? err.message : "Gagal memuat kabupaten/kota. Coba pilih ulang provinsi."); }
    finally { setRegionLoading(false); }
  }
  async function changeRegency(code: string) {
    setRegencyCode(code); setDistrictCode(""); setVillageCode("");
    setDistricts([]); setVillages([]);
    if (!code) return;
    setRegionLoading(true);
    try { setDistricts(await getDistricts(code)); }
    catch (err) { setRegionError(err instanceof Error ? err.message : "Gagal memuat kecamatan. Coba pilih ulang kabupaten/kota."); }
    finally { setRegionLoading(false); }
  }
  async function changeDistrict(code: string) {
    setDistrictCode(code); setVillageCode(""); setVillages([]);
    if (!code) return;
    setRegionLoading(true);
    try { setVillages(await getVillages(code)); }
    catch (err) { setRegionError(err instanceof Error ? err.message : "Daftar desa tidak tersedia. Kecamatan tetap bisa dipilih."); }
    finally { setRegionLoading(false); }
  }
  async function applyManualLocation() {
    const province = provinces.find(item => item.code === provinceCode);
    const regency = regencies.find(item => item.code === regencyCode);
    const district = districts.find(item => item.code === districtCode);
    const village = villages.find(item => item.code === villageCode);
    if (!province || !regency || !district) {
      setError("Pilih minimal provinsi, kabupaten/kota, dan kecamatan.");
      return;
    }
    const label = [village?.name, district.name, regency.name, province.name].filter(Boolean).join(", ");
    const selectedRegion = village?.latitude != null && village.longitude != null
      ? village
      : district;
    if (selectedRegion.latitude == null || selectedRegion.longitude == null) {
      setError("Koordinat wilayah belum tersedia. Coba pilih desa lain atau gunakan kecamatan.");
      return;
    }
    setLocationBusy(true); setError("");
    try {
      const point: Coordinates = {
        latitude: selectedRegion.latitude,
        longitude: selectedRegion.longitude,
      };
      const next: PrayerLocation = { ...point, label, source: "manual" };
      saveLocation(next); setLocation(next); setLocationModal(false);
    } catch {
      setError("Gagal menyimpan lokasi pilihan.");
    } finally { setLocationBusy(false); }
  }

  return <main className="min-h-screen px-4 py-6 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between gap-4">
      <a className="flex items-center gap-3" href="./" aria-label="Beranda">
        <div className="brand-mark"><MoonStar size={21}/></div>
        <div><p className="text-sm font-semibold tracking-wide text-white">JADWAL IBADAH</p><p className="text-xs text-white/50">Ruang ibadah keluarga</p></div>
      </a>
      <div className="flex items-center gap-2">{installPrompt && <button className="install-button" onClick={()=>void installApp()}><Download size={15}/> Pasang</button>}<button className="icon-button" aria-label="Pengaturan" onClick={()=>setSettingsOpen(true)}><Settings2 size={19}/></button></div>
    </header>

    <section className="hero-panel mt-8 overflow-hidden rounded-[2rem] p-6 sm:p-10">
      <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow"><CalendarDays size={14}/> {date}</p>
          <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl">Waktu terbaik untuk <span className="text-[#d6bd83]">berhenti</span> sejenak.</h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-white/65">Temukan waktu ibadah hari ini dan jaga rutinitas baik bersama keluarga.</p>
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
          <p className="mt-3 font-mono text-5xl font-medium tracking-tight text-white sm:text-6xl">{clock}</p>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm"><span className="text-white/55">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span><span className="text-[#d6bd83]">Waktu lokal</span></div>
        </div>
      </div>
      <div className="hero-orb hero-orb-one"/><div className="hero-orb hero-orb-two"/>
    </section>

    {installMessage && <p className="mt-3 text-xs text-[#68776e]">{installMessage}</p>}
    {error && <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button onClick={()=>setError("")} aria-label="Tutup pesan"><X size={16}/></button></div>}

    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow-dark">JADWAL HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#182c25]">Waktu salat</h2>
          {hijri && <p className="mt-1 text-xs text-[#849087]">{hijri.day} {hijri.month.en} {hijri.year} H · Metode Kemenag Indonesia</p>}
        </div>
        {loadingPrayer && <span className="flex items-center gap-2 text-xs text-[#849087]"><LoaderCircle size={14} className="animate-spin"/> Memuat jadwal</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {prayers.map(({name,time,icon:Icon})=><article key={name} className={`prayer-card ${nextPrayer?.name === name ? "prayer-card-active" : ""}`}>
          <div className="flex items-center justify-between"><span className="prayer-icon"><Icon size={18}/></span><span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa69e]">{nextPrayer?.name === name ? "Berikutnya" : "Jadwal"}</span></div>
          <p className="mt-5 text-sm font-medium text-[#68776e]">{name}</p><p className="mt-1 font-mono text-3xl font-semibold text-[#1b3028]">{time}</p>
        </article>)}
      </div>
      {!location && <p className="mt-3 text-xs text-[#849087]">Aktifkan GPS atau pilih lokasi untuk menampilkan jadwal salat.</p>}
    </section>

    <section className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr]">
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

    <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-[#e6e9e4] py-6 text-xs text-[#929c94] sm:flex-row">
      <span>Jadwal Ibadah · Untuk penggunaan pribadi dan keluarga</span>
      <span>Perhitungan AlAdhan · Kemenag Indonesia (Metode 20)</span>
    </footer>
  </div>

  {settingsOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSettingsOpen(false);}}>
    <section className="location-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="flex items-start justify-between gap-4"><div><p className="eyebrow-dark">PREFERENSI APLIKASI</p><h2 id="settings-title" className="mt-1 text-xl font-semibold text-[#182c25]">Pengaturan jadwal</h2><p className="mt-1 text-sm text-[#77847b]">Metode perhitungan mengikuti Kemenag Indonesia.</p></div><button className="modal-close" onClick={()=>setSettingsOpen(false)} aria-label="Tutup"><X size={18}/></button></div>
      <div className="mt-5 rounded-xl border border-[#e6e9e4] bg-[#f8f9f5] p-3"><p className="text-sm font-semibold text-[#1b3028]">Metode perhitungan</p><p className="mt-1 text-sm text-[#77847b]">Kemenag Indonesia · AlAdhan Method 20</p><p className="mt-1 text-xs text-[#929c94]">Zona waktu mengikuti pengaturan perangkat secara otomatis.</p></div>
      <div className="mt-5"><p className="text-sm font-semibold text-[#1b3028]">Koreksi waktu salat</p><p className="mt-1 text-xs text-[#849087]">Penyesuaian menit diterapkan pada jadwal dan countdown.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {([{key:"Fajr",name:"Subuh"},{key:"Dhuhr",name:"Zuhur"},{key:"Asr",name:"Asar"},{key:"Maghrib",name:"Magrib"},{key:"Isha",name:"Isya"}] as const).map(item=><label className="field-label" key={item.key}>{item.name}<select value={settings.offsets[item.key] ?? 0} onChange={event=>setSettings(old=>({...old,offsets:{...old.offsets,[item.key]:Number(event.target.value)}}))}>{Array.from({length:25},(_,i)=>i-12).map(value=><option key={value} value={value}>{value>0?"+":""}{value} menit</option>)}</select></label>)}
        </div>
      </div>
      <div className="mt-5"><label className="field-label">Pengingat sebelum salat<select value={settings.reminderMinutes} onChange={event=>setSettings(old=>({...old,reminderMinutes:Number(event.target.value)}))}><option value={5}>5 menit sebelumnya</option><option value={10}>10 menit sebelumnya</option><option value={15}>15 menit sebelumnya</option></select></label></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><button className="modal-secondary" onClick={()=>void enableReminders()}>{remindersEnabled && notificationPermission==="granted" ? "Izin notifikasi aktif" : "Aktifkan notifikasi"}</button><button className="modal-primary" onClick={()=>{localStorage.setItem("jadwal-ibadah-settings",JSON.stringify(settings));setSettingsOpen(false);}}>Simpan pengaturan</button></div>
    </section>
  </div>}
  {locationModal && <div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setLocationModal(false);}}>
    <section className="location-modal" role="dialog" aria-modal="true" aria-labelledby="location-title">
      <div className="flex items-start justify-between gap-4"><div><p className="eyebrow-dark">PENGATURAN LOKASI</p><h2 id="location-title" className="mt-1 text-xl font-semibold text-[#182c25]">Pilih lokasi manual</h2><p className="mt-1 text-sm text-[#77847b]">Pilih minimal sampai kecamatan. Desa/kelurahan bersifat opsional.</p></div><button className="modal-close" onClick={()=>setLocationModal(false)} aria-label="Tutup"><X size={18}/></button></div>
      {regionLoading && <p className="mt-4 flex items-center gap-2 text-sm text-[#77847b]"><LoaderCircle size={15} className="animate-spin"/> Memuat data wilayah…</p>}
      {regionError && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700"><p>{regionError}</p><button className="mt-2 font-semibold underline" onClick={()=>void loadProvinceOptions()}>Coba muat ulang provinsi</button></div>}
      {!regionLoading && !regionError && provinces.length === 0 && <p className="mt-3 text-xs text-[#9a654d]">Daftar provinsi belum tersedia. Tekan muat ulang jika koneksi sudah normal.</p>}
      <div className="mt-5 grid gap-3">
        <label className="field-label">Provinsi<select value={provinceCode} onChange={event=>void changeProvince(event.target.value)}><option value="">Pilih provinsi</option>{provinces.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label className="field-label">Kabupaten / Kota<select value={regencyCode} onChange={event=>void changeRegency(event.target.value)} disabled={!provinceCode}><option value="">Pilih kabupaten/kota</option>{regencies.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label className="field-label">Kecamatan<select value={districtCode} onChange={event=>void changeDistrict(event.target.value)} disabled={!regencyCode}><option value="">Pilih kecamatan</option>{districts.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label className="field-label">Desa / Kelurahan <span className="font-normal text-[#929c94]">(opsional)</span><select value={villageCode} onChange={event=>setVillageCode(event.target.value)} disabled={!districtCode}><option value="">Gunakan titik tengah kecamatan</option>{villages.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
      </div>
      <p className="mt-3 text-xs text-[#849087]">Koordinat lokasi akan dicari berdasarkan wilayah terpilih. Jika desa tidak tersedia, gunakan titik kecamatan.</p>
      <div className="mt-5 flex justify-end gap-2"><button className="modal-secondary" onClick={()=>setLocationModal(false)}>Batal</button><button className="modal-primary" onClick={applyManualLocation} disabled={locationBusy || regionLoading || !districtCode}>{locationBusy ? <LoaderCircle size={15} className="animate-spin"/> : <LocateFixed size={15}/>} Gunakan lokasi ini</button></div>
    </section>
  </div>}
  </main>;
}

// PWA install and prayer reminder interactions.
