import { useEffect, useMemo, useState } from "react";
import {
  Bell, BellRing, CalendarDays, Clock3, Compass, MapPin, MoonStar, Settings2, Sun,
  X, LoaderCircle, LocateFixed, Download, ChevronLeft, ChevronRight, Plus, RotateCcw, Check, Search, Heart, Copy, BookOpen,
} from "lucide-react";
import {
  getProvinces, getRegencies, getDistricts, getVillages, reverseGeocode,
  loadLocation, saveLocation,
  type Coordinates, type PrayerLocation, type Region,
} from "./services/locationService";
import { addMinutes, fetchPrayerTimes, formatCountdown, minutesUntil, type PrayerDay } from "./services/prayerApi";
import { fetchHijriMonth, findNextRamadan, type HijriCalendarDay } from "./services/hijriCalendar";

type AppTab = "beranda" | "ibadah" | "kalender" | "panduan";
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type PrayerItem = { name: string; time: string; icon: typeof Sun; key: string };
type PrayerSettings = { offsets: Record<string, number>; reminderMinutes: number };
type TasbihData = { count: number; today: number; total: number; date: string; zikr: string; target: number };
type JournalDay = { prayers: Record<string, boolean>; charityAmount: number; charityNote: string };
type JournalData = { days: Record<string, JournalDay> };
const JOURNAL_KEY = "jadwal-ibadah-family-journal";
const JOURNAL_PRAYERS = ["Subuh", "Zuhur", "Asar", "Magrib", "Isya"];
function loadJournal(): JournalData {
  try { const raw = localStorage.getItem(JOURNAL_KEY); return raw ? JSON.parse(raw) as JournalData : { days: {} }; }
  catch { return { days: {} }; }
}
function journalDateKey(date: Date): string {
  const y = date.getFullYear(), m = String(date.getMonth()+1).padStart(2,"0"), d = String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function emptyJournalDay(): JournalDay {
  return { prayers: {}, charityAmount: 0, charityNote: "" };
}

type RamadanDayRecord = { fasting: boolean; quranPages: number };
type RamadanProgress = { days: Record<string, RamadanDayRecord>; totalPages: number; pageTarget: number; sahurReminder: boolean; iftarReminder: boolean };
const RAMADAN_KEY = "jadwal-ibadah-ramadan-progress";
function loadRamadanProgress(): RamadanProgress {
  try {
    const raw = localStorage.getItem(RAMADAN_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<RamadanProgress>;
      return { days: saved.days ?? {}, totalPages: saved.totalPages ?? 0, pageTarget: saved.pageTarget ?? 604, sahurReminder: saved.sahurReminder ?? true, iftarReminder: saved.iftarReminder ?? true };
    }
  } catch { /* reset malformed local data */ }
  return { days: {}, totalPages: 0, pageTarget: 604, sahurReminder: true, iftarReminder: true };
}

type DuaCategory = "Semua" | "Setelah salat" | "Setelah azan" | "Harian";
type DuaItem = { id: string; title: string; category: Exclude<DuaCategory, "Semua">; arabic: string; latin: string; meaning: string; source: string; note?: string };
const DUA_ITEMS: DuaItem[] = [
  { id: "after-prayer", title: "Istigfar dan doa setelah salat", category: "Setelah salat", arabic: "أَسْتَغْفِرُ اللَّهَ (ثَلَاثًا) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", latin: "Astaghfirullah (3 kali). Allahumma antas-salaam wa minkas-salaam, tabaarakta yaa dzal-jalaali wal-ikraam.", meaning: "Aku memohon ampun kepada Allah (3 kali). Ya Allah, Engkaulah sumber keselamatan dan dari-Mu keselamatan. Mahaberkah Engkau, wahai Pemilik keagungan dan kemuliaan.", source: "Sahih Muslim 591", note: "Istigfar dibaca tiga kali, kemudian dilanjutkan doa." },
  { id: "adhan", title: "Doa setelah mendengar azan", category: "Setelah azan", arabic: "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ", latin: "Allahumma rabba haadzihid-da'watit-taammah, wash-shalaatil-qaa'imah, aati Muhammadanil-wasiilata wal-fadhiilah, wab'atshu maqaamam mahmuudanil-ladzii wa'adtah.", meaning: "Ya Allah, Tuhan pemilik seruan yang sempurna ini dan salat yang didirikan, berilah Nabi Muhammad wasilah dan keutamaan, serta tempatkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan.", source: "Sahih al-Bukhari 614" },
  { id: "sleep", title: "Doa sebelum tidur", category: "Harian", arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", latin: "Bismika Allahumma amuutu wa ahyaa.", meaning: "Dengan nama-Mu, ya Allah, aku mati dan aku hidup.", source: "Sahih al-Bukhari 6324" },
  { id: "wake", title: "Doa bangun tidur", category: "Harian", arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", latin: "Alhamdu lillaahil-ladzii ahyaanaa ba'da maa amaatanaa wa ilaihin-nusyuur.", meaning: "Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kami dibangkitkan.", source: "Sahih al-Bukhari 6324" },
  { id: "rabbana", title: "Doa kebaikan dunia dan akhirat", category: "Harian", arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", latin: "Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa 'adzaaban-naar.", meaning: "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.", source: "Al-Qur'an, Al-Baqarah 2:201" },
  { id: "knowledge", title: "Doa memohon tambahan ilmu", category: "Harian", arabic: "رَبِّ زِدْنِي عِلْمًا", latin: "Rabbi zidnii 'ilmaa.", meaning: "Ya Tuhanku, tambahkanlah ilmu kepadaku.", source: "Al-Qur'an, Taha 20:114" },
  { id: "yunus", title: "Doa Nabi Yunus", category: "Harian", arabic: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", latin: "Laa ilaaha illaa anta subhaanaka innii kuntu minazh-zhaalimiin.", meaning: "Tidak ada Tuhan selain Engkau. Mahasuci Engkau. Sungguh, aku termasuk orang-orang yang zalim.", source: "Al-Qur'an, Al-Anbiya 21:87" },
];
const DUA_CATEGORIES: DuaCategory[] = ["Semua", "Setelah salat", "Setelah azan", "Harian"];
const DUA_FAVORITES_KEY = "jadwal-ibadah-doa-favorites";
function loadDuaFavorites(): string[] {
  try { const saved = localStorage.getItem(DUA_FAVORITES_KEY); return saved ? JSON.parse(saved) as string[] : []; }
  catch { return []; }
}

const TASBIH_KEY = "jadwal-ibadah-tasbih";
const ZIKR_OPTIONS = [
  { value: "Subhanallah", meaning: "Mahasuci Allah" },
  { value: "Alhamdulillah", meaning: "Segala puji bagi Allah" },
  { value: "Allahu Akbar", meaning: "Allah Mahabesar" },
  { value: "Astaghfirullah", meaning: "Aku memohon ampun kepada Allah" },
  { value: "La ilaha illallah", meaning: "Tiada Tuhan selain Allah" },
  { value: "Shalawat Nabi", meaning: "Allahumma sholli 'ala Muhammad" },
];
function loadTasbih(): TasbihData {
  const today = new Date().toLocaleDateString("en-CA");
  try {
    const saved = localStorage.getItem(TASBIH_KEY);
    if (saved) {
      const data = JSON.parse(saved) as TasbihData;
      return { ...data, today: data.date === today ? data.today : 0, date: today };
    }
  } catch { /* use defaults if stored data is invalid */ }
  return { count: 0, today: 0, total: 0, date: today, zikr: "Subhanallah", target: 33 };
}

const HIJRI_MONTHS_ID = ["Muharam","Safar","Rabiulawal","Rabiulakhir","Jumadilawal","Jumadilakhir","Rajab","Syakban","Ramadan","Syawal","Zulkaidah","Zulhijah"];
const HOLIDAY_LABELS_ID: Record<string, string> = {
  "beginning of the three holy months": "Awal bulan-bulan mulia",
  "beginning of the holy months": "Awal bulan-bulan mulia",
  "lailat al-raghaib": "Malam Raghaib",
  "lailat al-miraj": "Isra Mikraj",
  "lailat al-baraat": "Nisfu Syakban",
  "ramadan": "Awal Ramadan",
  "laylat al-qadr": "Lailatulqadar",
  "eid al-fitr": "Idulfitri",
  "eid al-adha": "Iduladha",
  "islamic new year": "Tahun Baru Islam",
  "day of ashura": "Hari Asyura",
  "mawlid al-nabi": "Maulid Nabi Muhammad",
  "mawlid an-nabi": "Maulid Nabi Muhammad",
  "hajj": "Musim Haji",
  "day of arafah": "Hari Arafah",
};
function localizeHoliday(name: string): string {
  const normalized = name.trim().toLowerCase();
  return HOLIDAY_LABELS_ID[normalized] ?? (normalized.includes("ashura") ? "Hari Asyura" : normalized.includes("mawlid") ? "Maulid Nabi Muhammad" : normalized.includes("eid") && normalized.includes("fitr") ? "Idulfitri" : normalized.includes("eid") && normalized.includes("adha") ? "Iduladha" : /hari|tahun|kemerdekaan|buruh|natal|waisak|nyepi|imlek|pancasila|isra|mikraj|idul|maulid|asyura|ramadan|fitri|adha|kebangkitan|kenaikan|kelahiran|cuti bersama|yesus/i.test(name) ? name : "Hari besar Islam");
}
function qiblaBearing(coords: Coordinates): number {
  const toRadians = (value: number) => value * Math.PI / 180;
  const lat1 = toRadians(coords.latitude);
  const lat2 = toRadians(21.4225);
  const deltaLon = toRadians(39.8262 - coords.longitude);
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
function compassLabel(degrees: number): string {
  return ["Utara","Timur Laut","Timur","Tenggara","Selatan","Barat Daya","Barat","Barat Laut"][Math.round(degrees / 45) % 8];
}

const DEFAULT_SETTINGS: PrayerSettings = { offsets: { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 }, reminderMinutes: 10 };

export default function App() {
  const [now, setNow] = useState(() => new Date());
  const [activeTab, setActiveTab] = useState<AppTab>("beranda");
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
  const [installMessage, setInstallMessage] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [calendarDays, setCalendarDays] = useState<HijriCalendarDay[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState("");
  const [nextRamadan, setNextRamadan] = useState<{ date: Date; hijriYear: string } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tasbih, setTasbih] = useState<TasbihData>(() => loadTasbih());
  const [tasbihNotice, setTasbihNotice] = useState("");
  const [duaCategory, setDuaCategory] = useState<DuaCategory>("Semua");
  const [duaSearch, setDuaSearch] = useState("");
  const [duaFavorites, setDuaFavorites] = useState<string[]>(() => loadDuaFavorites());
  const [showDuaFavorites, setShowDuaFavorites] = useState(false);
  const [copiedDua, setCopiedDua] = useState("");
  const [journal, setJournal] = useState<JournalData>(() => loadJournal());
  const [charityInput, setCharityInput] = useState("");
  const [charityNoteInput, setCharityNoteInput] = useState("");
  const [journalMessage, setJournalMessage] = useState("");

  const [ramadanProgress, setRamadanProgress] = useState<RamadanProgress>(() => loadRamadanProgress());
  const [quranPagesInput, setQuranPagesInput] = useState("1");
  const [ramadanNotice, setRamadanNotice] = useState("");


  const [settings, setSettings] = useState<PrayerSettings>(() => {
    try { const saved = localStorage.getItem("jadwal-ibadah-settings"); return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; }
  });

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
    if (!location) { setCalendarDays([]); setNextRamadan(null); return; }
    let active = true;
    setCalendarLoading(true);
    setCalendarError("");
    void fetchHijriMonth(location, calendarMonth.getFullYear(), calendarMonth.getMonth() + 1)
      .then(days => { if (active) setCalendarDays(days); })
      .catch(err => { if (active) setCalendarError(err instanceof Error ? err.message : "Kalender gagal dimuat."); })
      .finally(() => { if (active) setCalendarLoading(false); });
    void findNextRamadan(location)
      .then(date => { if (active) setNextRamadan(date); })
      .catch(() => { if (active) setNextRamadan(null); });
    return () => { active = false; };
  }, [location?.latitude, location?.longitude, calendarMonth.getFullYear(), calendarMonth.getMonth()]);

  useEffect(() => {
    localStorage.setItem(RAMADAN_KEY, JSON.stringify(ramadanProgress));
  }, [ramadanProgress]);

  useEffect(() => {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
  }, [journal]);

  useEffect(() => {
    localStorage.setItem(DUA_FAVORITES_KEY, JSON.stringify(duaFavorites));
  }, [duaFavorites]);

  useEffect(() => {
    localStorage.setItem(TASBIH_KEY, JSON.stringify(tasbih));
  }, [tasbih]);

  useEffect(() => {
    const today = new Date().toLocaleDateString("en-CA");
    if (tasbih.date !== today) setTasbih(value => ({ ...value, today: 0, date: today }));
  }, [now, tasbih.date]);

  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event as BeforeInstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => { setInstallPrompt(null); setInstallMessage("Aplikasi berhasil dipasang."); });
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const timings = useMemo(() => {
    if (!prayerDay?.timings) return undefined;
    const adjusted = { ...prayerDay.timings };
    (["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const).forEach(key => { adjusted[key] = addMinutes(adjusted[key], settings.offsets[key] ?? 0); });
    return adjusted;
  }, [prayerDay, settings.offsets]);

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
      if (ramadanProgress.sahurReminder && timings.Imsak) events.push({ at: timings.Imsak, suffix: "sahur", title: "Waktu imsak", body: "Waktu imsak telah tiba. Persiapkan diri untuk memulai puasa." });
      if (ramadanProgress.iftarReminder) events.push({ at: timings.Maghrib, suffix: "iftar", title: "Waktu berbuka", body: "Waktu berbuka puasa telah tiba." });
      for (const event of events) {
        if (event.at !== current) continue;
        const key = `jadwal-ibadah-notified-${now.toLocaleDateString("en-CA")}-${name}-${event.suffix}`;
        if (localStorage.getItem(key)) continue;
        new Notification(event.title, { body: event.body, icon: `${import.meta.env.BASE_URL}pwa-192.svg`, tag: key });
        localStorage.setItem(key, "true");
      }
    }
  }, [now, remindersEnabled, notificationPermission, timings, settings.reminderMinutes, ramadanProgress.sahurReminder, ramadanProgress.iftarReminder]);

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
  const calendarLeadingDays = (new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay() + 6) % 7;
  const calendarCells = [...Array(calendarLeadingDays).fill(null), ...calendarDays];
  const ramadanDaysAway = nextRamadan
    ? Math.max(0, Math.ceil((new Date(nextRamadan.date.getFullYear(), nextRamadan.date.getMonth(), nextRamadan.date.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000))
    : null;
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(calendarMonth);
  const journalTodayKey = journalDateKey(now);
  const journalToday = journal.days[journalTodayKey] ?? emptyJournalDay();
  const journalWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()-6);
  const journalWeekKeys = Array.from({length:7},(_,i)=>journalDateKey(new Date(journalWeekStart.getFullYear(),journalWeekStart.getMonth(),journalWeekStart.getDate()+i)));
  const journalMonthPrefix = journalTodayKey.slice(0,7);
  const journalWeekPrayerCount = journalWeekKeys.reduce((sum,key)=>sum+JOURNAL_PRAYERS.filter(name=>journal.days[key]?.prayers[name]).length,0);
  const journalMonthPrayerCount = Object.entries(journal.days).filter(([key])=>key.startsWith(journalMonthPrefix)).reduce((sum,[,day])=>sum+JOURNAL_PRAYERS.filter(name=>day.prayers[name]).length,0);
  const journalMonthCharity = Object.entries(journal.days).filter(([key])=>key.startsWith(journalMonthPrefix)).reduce((sum,[,day])=>sum+(day.charityAmount||0),0);

  const ramadanDateKey = now.toLocaleDateString("en-CA");
  const todayRamadanRecord = ramadanProgress.days[ramadanDateKey] ?? { fasting: false, quranPages: 0 };
  const ramadanDaysCompleted = Object.values(ramadanProgress.days).filter(day => day.fasting).length;
  const quranProgressPercent = Math.min(100, ramadanProgress.totalPages / Math.max(1, ramadanProgress.pageTarget) * 100);


  const visibleDuas = DUA_ITEMS.filter(item => {
    const matchesCategory = duaCategory === "Semua" || item.category === duaCategory;
    const matchesSearch = `${item.title} ${item.latin} ${item.meaning}`.toLowerCase().includes(duaSearch.toLowerCase().trim());
    const matchesFavorite = !showDuaFavorites || duaFavorites.includes(item.id);
    return matchesCategory && matchesSearch && matchesFavorite;
  });

  async function copyDua(item: DuaItem) {
    const text = `${item.title}\n\n${item.arabic}\n\n${item.latin}\n\n${item.meaning}\n\nSumber: ${item.source}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDua(item.id);
      window.setTimeout(() => setCopiedDua(current => current === item.id ? "" : current), 1800);
    } catch {
      setError("Browser tidak mengizinkan penyalinan otomatis. Salin teks doa secara manual.");
    }
  }

  function updateRamadanToday(patch: Partial<RamadanDayRecord>) {
    setRamadanProgress(value => ({
      ...value,
      days: { ...value.days, [ramadanDateKey]: { ...(value.days[ramadanDateKey] ?? { fasting: false, quranPages: 0 }), ...patch } },
    }));
  }
  function addQuranPages() {
    const pages = Number(quranPagesInput);
    if (!Number.isInteger(pages) || pages < 1 || pages > 604) { setRamadanNotice("Masukkan jumlah halaman antara 1 sampai 604."); return; }
    setRamadanProgress(value => ({
      ...value,
      totalPages: value.totalPages + pages,
      days: { ...value.days, [ramadanDateKey]: { ...(value.days[ramadanDateKey] ?? { fasting: false, quranPages: 0 }), quranPages: (value.days[ramadanDateKey]?.quranPages ?? 0) + pages } },
    }));
    setQuranPagesInput("1");
    setRamadanNotice(`${pages} halaman ditambahkan ke progres tilawah.`);
  }

  function updateJournalToday(patch: Partial<JournalDay>) {
    setJournal(value => ({
      ...value,
      days: { ...value.days, [journalTodayKey]: { ...(value.days[journalTodayKey] ?? emptyJournalDay()), ...patch } },
    }));
  }
  function toggleJournalPrayer(name: string, checked: boolean) {
    updateJournalToday({ prayers: { ...journalToday.prayers, [name]: checked } });
  }
  function saveCharityEntry() {
    const amount = Number(charityInput || 0);
    if (!Number.isFinite(amount) || amount < 0 || amount > 999999999) { setJournalMessage("Nominal sedekah tidak valid."); return; }
    updateJournalToday({ charityAmount: (journalToday.charityAmount || 0) + amount, charityNote: charityNoteInput.trim() });
    setCharityInput("");
    setCharityNoteInput("");
    setJournalMessage(amount > 0 ? "Catatan sedekah tersimpan." : "Catatan diperbarui.");
  }

  function incrementTasbih() {
    const today = new Date().toLocaleDateString("en-CA");
    const nextCount = tasbih.count + 1;
    const reached = nextCount >= tasbih.target;
    setTasbih(value => ({
      ...value,
      count: reached ? 0 : nextCount,
      today: (value.date === today ? value.today : 0) + 1,
      total: value.total + 1,
      date: today,
    }));
    if (reached) {
      setTasbihNotice(`Target ${tasbih.target} kali tercapai.`);
      if ("vibrate" in navigator) navigator.vibrate?.([80, 50, 120]);
    } else if ("vibrate" in navigator) navigator.vibrate?.(15);
  }
  function resetTasbihSession() {
    setTasbih(value => ({ ...value, count: 0 }));
    setTasbihNotice("Hitungan sesi direset.");
  }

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

  return <main className="min-h-screen px-4 py-6 pb-28 sm:px-8 sm:pb-8"><div className="mx-auto max-w-6xl">
    <header className="app-header flex items-center justify-between gap-4">
      <a className="flex items-center gap-3" href="./" aria-label="Beranda">
        <div className="brand-mark"><MoonStar size={21}/></div>
        <div><p className="text-sm font-semibold tracking-wide text-[#17382d]">JADWAL IBADAH</p><p className="text-xs text-[#718077]">Ruang ibadah keluarga</p></div>
      </a>
      <div className="flex items-center gap-2">{installPrompt && <button className="install-button" onClick={()=>void installApp()}><Download size={15}/> Pasang</button>}<button className="icon-button" aria-label="Pengaturan" onClick={()=>setSettingsOpen(true)}><Settings2 size={19}/></button></div>
    </header>

    <nav className="app-nav" aria-label="Menu utama" role="tablist">
      {([
        { id: "beranda", label: "Jadwal", Icon: Clock3 },
        { id: "ibadah", label: "Ibadah", Icon: Heart },
        { id: "kalender", label: "Kalender", Icon: CalendarDays },
        { id: "panduan", label: "Doa", Icon: BookOpen },
      ] as const).map(({ id, label, Icon }) => (
        <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={`app-nav-item ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>
          <Icon size={18} strokeWidth={activeTab === id ? 2.3 : 1.9}/>
          <span>{label}</span>
        </button>
      ))}
    </nav>

    {installMessage && <p className="mt-3 text-center text-xs text-[#68776e]">{installMessage}</p>}
    {error && <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button onClick={()=>setError("")} aria-label="Tutup pesan"><X size={16}/></button></div>}

    {activeTab === "beranda" && <>
    <section className="hero-panel mt-5 overflow-hidden rounded-[2rem] p-5 sm:mt-8 sm:p-8 lg:p-10">
      <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow"><CalendarDays size={14}/> {date}</p>
          <h1 className="mt-4 max-w-xl text-3xl font-semibold leading-tight text-white sm:mt-5 sm:text-5xl">Waktu terbaik untuk <span className="text-[#d6bd83]">berhenti</span> sejenak.</h1>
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
          <p className="mt-3 font-mono text-4xl font-medium tracking-tight text-white sm:text-6xl">{clock}</p>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm"><span className="text-white/55">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span><span className="text-[#d6bd83]">Waktu lokal</span></div>
        </div>
      </div>
      <div className="hero-orb hero-orb-one"/><div className="hero-orb hero-orb-two"/>
    </section>

    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow-dark">JADWAL HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#182c25]">Waktu salat</h2>
          {hijri && <p className="mt-1 text-xs text-[#849087]">{hijri.day} {HIJRI_MONTHS_ID[(hijri.month.number ?? 1) - 1]} {hijri.year} H · Metode Kemenag Indonesia</p>}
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



    </>}

    {activeTab === "ibadah" && <>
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
            {JOURNAL_PRAYERS.map(name=><label key={name} className={`journal-prayer ${journalToday.prayers[name] ? "checked" : ""}`}><input type="checkbox" className="accent-[#1b3a2e]" checked={Boolean(journalToday.prayers[name])} onChange={event=>toggleJournalPrayer(name,event.target.checked)}/><span>{name}</span></label>)}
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

    </>}

    {activeTab === "kalender" && <>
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
          {calendarCells.map((day,index)=>day ? <div key={day.gregorian.date} title={day.hijri.holidays?.map(localizeHoliday).join(", ") || undefined} className={`min-h-[58px] rounded-xl border p-1.5 text-center ${day.hijri.holidays?.length ? "border-red-200 bg-red-50/70" : day.hijri.month.number===9 ? "border-[#d6bd83] bg-[#f8f1df]" : "border-[#edf0eb] bg-white"}`}>
            <p className={`text-sm font-semibold ${day.hijri.holidays?.length ? "text-red-600" : "text-[#1b3028]"}`}>{Number(day.gregorian.day)}</p>
            <p className={`mt-1 text-[10px] ${day.hijri.holidays?.length ? "text-red-500" : day.hijri.month.number===9 ? "font-bold text-[#94783e]" : "text-[#849087]"}`}>{Number(day.hijri.day)} {HIJRI_MONTHS_ID[(day.hijri.month.number ?? 1) - 1].slice(0,3)}</p>
            {day.hijri.holidays?.length ? <span className="block truncate text-[8px] font-semibold text-red-600">{localizeHoliday(day.hijri.holidays[0])}</span> : null}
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

    </>}

    {activeTab === "beranda" && <>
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

    </>}

    {activeTab === "ibadah" && <>
    <section className="mt-5">
      <article className="tasbih-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">IBADAH HARIAN</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Tasbih digital</h2><p className="mt-1 text-sm text-[#77847b]">Hitung zikir dan jaga rutinitas harian.</p></div>
          <span className="tasbih-saved"><Check size={13}/> Tersimpan di perangkat</span>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-[#e8ece5] bg-[#fafbf8] p-4 sm:p-6">
            <label className="field-label">Pilih zikir<select value={tasbih.zikr} onChange={event=>{setTasbih(value=>({...value,zikr:event.target.value,count:0}));setTasbihNotice("");}}>{ZIKR_OPTIONS.map(item=><option key={item.value} value={item.value}>{item.value}</option>)}</select></label>
            <p className="mt-2 text-xs text-[#849087]">{ZIKR_OPTIONS.find(item=>item.value===tasbih.zikr)?.meaning}</p>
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


    </>}

    {activeTab === "panduan" && <>
    <section className="mt-5">
      <article className="dua-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="eyebrow-dark">PANDUAN IBADAH</p><h2 className="mt-1 text-xl font-semibold text-[#1b3028]">Doa & dzikir harian</h2><p className="mt-1 text-sm text-[#77847b]">Kumpulan bacaan Arab, latin, arti, dan sumber rujukan.</p></div>
          <span className="dua-offline"><BookOpen size={14}/> Bisa dibuka offline</span>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="dua-search"><Search size={16}/><input value={duaSearch} onChange={event=>setDuaSearch(event.target.value)} placeholder="Cari doa atau kata kunci…" aria-label="Cari doa"/></label>
          <button className={`dua-filter-button ${showDuaFavorites ? "active" : ""}`} onClick={()=>setShowDuaFavorites(value=>!value)}><Heart size={15} fill={showDuaFavorites ? "currentColor" : "none"}/> Favorit ({duaFavorites.length})</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {DUA_CATEGORIES.map(category=><button key={category} className={`dua-category ${duaCategory===category ? "active" : ""}`} onClick={()=>setDuaCategory(category)}>{category}</button>)}
        </div>
        <div className="mt-4 grid gap-3">
          {visibleDuas.map(item=><article className="dua-item" key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <div><span className="dua-tag">{item.category}</span><h3 className="mt-2 text-base font-semibold text-[#1b3028]">{item.title}</h3></div>
              <button className={`dua-favorite ${duaFavorites.includes(item.id) ? "active" : ""}`} onClick={()=>setDuaFavorites(value=>value.includes(item.id) ? value.filter(id=>id!==item.id) : [...value,item.id])} aria-label={duaFavorites.includes(item.id) ? "Hapus dari favorit" : "Tambah ke favorit"}><Heart size={17} fill={duaFavorites.includes(item.id) ? "currentColor" : "none"}/></button>
            </div>
            <p className="dua-arabic mt-4" lang="ar" dir="rtl">{item.arabic}</p>
            <div className="mt-4"><p className="text-[10px] font-bold tracking-[.15em] text-[#9a865a]">LATIN</p><p className="mt-1 text-sm leading-7 text-[#34483c]">{item.latin}</p></div>
            <div className="mt-3"><p className="text-[10px] font-bold tracking-[.15em] text-[#9a865a]">ARTI</p><p className="mt-1 text-sm leading-6 text-[#77847b]">{item.meaning}</p></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0eb] pt-3"><span className="text-xs text-[#849087]">Sumber: {item.source}</span><button className="dua-copy" onClick={()=>void copyDua(item)}><Copy size={14}/>{copiedDua===item.id ? "Tersalin" : "Salin doa"}</button></div>
          </article>)}
          {visibleDuas.length===0 && <div className="rounded-xl border border-dashed border-[#dfe5dc] px-4 py-8 text-center text-sm text-[#849087]">Doa tidak ditemukan. Coba kata kunci atau kategori lain.</div>}
        </div>
        <p className="mt-4 text-[11px] leading-5 text-[#929c94]">Konten awal disusun dari ayat Al-Qur'an dan hadis yang dicantumkan pada tiap bacaan. Ejaan latin dapat memiliki variasi transliterasi.</p>
      </article>
    </section>

    </>}

    <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[#e6e9e4] py-6 text-xs text-[#929c94] sm:flex-row">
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
