import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Clock3, Heart, BookOpen, MoonStar, Settings2, Sun,
  X, LoaderCircle, LocateFixed, Download,
} from "lucide-react";
import {
  getProvinces, getRegencies, getDistricts, getVillages, reverseGeocode,
  loadLocation, saveLocation,
  type Coordinates, type PrayerLocation, type Region,
} from "./services/locationService";
import { addMinutes, formatCountdown, minutesUntil, } from "./services/prayerApi";
import { usePrayerSchedule } from "./hooks/usePrayerSchedule";
import { useThemePreference } from "./hooks/useTheme";
import OfflineBadge from "./components/OfflineBadge";
import DataBackupPanel from "./components/DataBackupPanel";
import ThemeToggle from "./components/ThemeToggle";
import BerandaTab from "./components/tabs/BerandaTab";
import IbadahTab from "./components/tabs/IbadahTab";
import KalenderTab from "./components/tabs/KalenderTab";
import PanduanTab from "./components/tabs/PanduanTab";
import Phase3ContentPanel from "./components/Phase3ContentPanel";
import type {
  BerandaTabProps, IbadahTabProps, KalenderTabProps, PanduanTabProps,
} from "./components/tabs/types";
import { fetchHijriMonth, findNextRamadan, type HijriCalendarDay } from "./services/hijriCalendar";
import { getSunnahFasts } from "./services/sunnahFasting";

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
  const [themePreference, setThemePreference] = useThemePreference();
  const { prayerDay, loading: loadingPrayer, isOffline } = usePrayerSchedule(location, now, setError);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);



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
        new Notification(event.title, { body: event.body, icon: `${import.meta.env.BASE_URL}pwa-192.png`, tag: key });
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
  const sunnahDays = useMemo(() => getSunnahFasts(calendarDays), [calendarDays]);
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


  const berandaTabProps: BerandaTabProps = {
    date, clock, location, locationBusy, detectLocation, openLocationPicker,
    hijri, hijriMonths: HIJRI_MONTHS_ID, loadingPrayer, prayers, nextPrayer,
    formatCountdown, sunrise, duha, timings, remindersEnabled, notificationPermission,
    enableReminders, qiblaBearing, compassLabel,
  };
  const ibadahTabProps: IbadahTabProps = {
    journalWeekPrayerCount, journalMonthPrayerCount, journalMonthCharity, date,
    journalToday, journalPrayers: JOURNAL_PRAYERS, toggleJournalPrayer, charityInput,
    setCharityInput, charityNoteInput, setCharityNoteInput, saveCharityEntry, journalMessage,
    ramadanDaysCompleted, ramadanProgress, setRamadanProgress, quranProgressPercent,
    todayRamadanRecord, updateRamadanToday, quranPagesInput, setQuranPagesInput,
    addQuranPages, remindersEnabled, notificationPermission, ramadanNotice,
    tasbih, setTasbih, tasbihNotice, setTasbihNotice, zikrOptions: ZIKR_OPTIONS,
    resetTasbihSession, incrementTasbih, coordinates: location, calendarDays, now,
    requestNotification: enableReminders,
  };
  const kalenderTabProps: KalenderTabProps = {
    monthLabel, setCalendarMonth, calendarLoading, calendarError,
    calendarCells, localizeHoliday, hijriMonths: HIJRI_MONTHS_ID, ramadanDaysAway,
    nextRamadan, timings, sunnahDays,
  };
  const panduanTabProps: PanduanTabProps = {
    visibleDuas, duaSearch, setDuaSearch, showDuaFavorites, setShowDuaFavorites,
    duaFavorites, duaCategory, setDuaCategory, duaCategories: DUA_CATEGORIES,
    setDuaFavoritesList: setDuaFavorites, copyDua, copiedDua,
  };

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
    <OfflineBadge visible={isOffline && Boolean(location)}/>

    {installMessage && <p className="mt-3 text-center text-xs text-[#68776e]">{installMessage}</p>}
    {error && <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button onClick={()=>setError("")} aria-label="Tutup pesan"><X size={16}/></button></div>}

    {activeTab === "beranda" && <BerandaTab {...berandaTabProps} />}

    {activeTab === "ibadah" && <IbadahTab {...ibadahTabProps} />}

    {activeTab === "kalender" && <KalenderTab {...kalenderTabProps} />}





    {activeTab === "panduan" && <PanduanTab {...panduanTabProps} />}

    <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[#e6e9e4] py-6 text-xs text-[#929c94] sm:flex-row">
      <span>Jadwal Ibadah · Untuk penggunaan pribadi dan keluarga</span>
      <span>Perhitungan AlAdhan · Kemenag Indonesia (Metode 20)</span>
    </footer>
  </div>

  {settingsOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSettingsOpen(false);}}>
    <section className="location-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="flex items-start justify-between gap-4"><div><p className="eyebrow-dark">PREFERENSI APLIKASI</p><h2 id="settings-title" className="mt-1 text-xl font-semibold text-[#182c25]">Pengaturan jadwal</h2><p className="mt-1 text-sm text-[#77847b]">Metode perhitungan mengikuti Kemenag Indonesia.</p></div><button className="modal-close" onClick={()=>setSettingsOpen(false)} aria-label="Tutup"><X size={18}/></button></div>
      <ThemeToggle preference={themePreference} onChange={setThemePreference}/>
      <div className="mt-4"><DataBackupPanel/></div>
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
