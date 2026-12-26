import type { Dispatch, SetStateAction } from "react";
import type { LucideIcon } from "lucide-react";
import type { Coordinates, PrayerLocation } from "../../services/locationService";
import type { PrayerDay, PrayerTimings } from "../../services/prayerApi";
import type { HijriCalendarDay } from "../../services/hijriCalendar";

export type PrayerCardItem = { name: string; time: string; icon: LucideIcon; key: string };
export type NextPrayerCardItem = PrayerCardItem & { seconds: number };
export type JournalDayView = { prayers: Record<string, boolean>; charityAmount: number; charityNote: string };
export type RamadanDayView = { fasting: boolean; quranPages: number };
export type RamadanProgressView = {
  days: Record<string, RamadanDayView>;
  totalPages: number;
  pageTarget: number;
  sahurReminder: boolean;
  iftarReminder: boolean;
};
export type TasbihView = { count: number; today: number; total: number; date: string; zikr: string; target: number };
export type DuaCategoryView = "Semua" | "Setelah salat" | "Setelah azan" | "Harian";
export type DuaItemView = {
  id: string;
  title: string;
  category: Exclude<DuaCategoryView, "Semua">;
  arabic: string;
  latin: string;
  meaning: string;
  source: string;
  note?: string;
};

export type BerandaTabProps = {
  date: string;
  clock: string;
  location: PrayerLocation | null;
  locationBusy: boolean;
  detectLocation: () => void;
  openLocationPicker: () => void;
  hijri: PrayerDay["hijri"] | undefined;
  hijriMonths: string[];
  loadingPrayer: boolean;
  prayers: PrayerCardItem[];
  nextPrayer: NextPrayerCardItem | null;
  formatCountdown: (seconds: number) => string;
  sunrise: string;
  duha: string;
  timings: PrayerTimings | undefined;
  remindersEnabled: boolean;
  notificationPermission: NotificationPermission;
  enableReminders: () => Promise<void>;
  qiblaBearing: (coords: Coordinates) => number;
  compassLabel: (degrees: number) => string;
};

export type IbadahTabProps = {
  journalWeekPrayerCount: number;
  journalMonthPrayerCount: number;
  journalMonthCharity: number;
  date: string;
  journalToday: JournalDayView;
  journalPrayers: string[];
  toggleJournalPrayer: (name: string, checked: boolean) => void;
  charityInput: string;
  setCharityInput: Dispatch<SetStateAction<string>>;
  charityNoteInput: string;
  setCharityNoteInput: Dispatch<SetStateAction<string>>;
  saveCharityEntry: () => void;
  journalMessage: string;
  ramadanDaysCompleted: number;
  ramadanProgress: RamadanProgressView;
  setRamadanProgress: Dispatch<SetStateAction<RamadanProgressView>>;
  quranProgressPercent: number;
  todayRamadanRecord: RamadanDayView;
  updateRamadanToday: (patch: Partial<RamadanDayView>) => void;
  quranPagesInput: string;
  setQuranPagesInput: Dispatch<SetStateAction<string>>;
  addQuranPages: () => void;
  remindersEnabled: boolean;
  notificationPermission: NotificationPermission;
  ramadanNotice: string;
  tasbih: TasbihView;
  setTasbih: Dispatch<SetStateAction<TasbihView>>;
  tasbihNotice: string;
  setTasbihNotice: Dispatch<SetStateAction<string>>;
  zikrOptions: Array<{ value: string; meaning: string }>;
  resetTasbihSession: () => void;
  incrementTasbih: () => void;
};

export type KalenderTabProps = {
  monthLabel: string;
  calendarMonth: Date;
  setCalendarMonth: Dispatch<SetStateAction<Date>>;
  calendarLoading: boolean;
  calendarError: string;
  calendarCells: Array<HijriCalendarDay | null>;
  localizeHoliday: (name: string) => string;
  hijriMonths: string[];
  ramadanDaysAway: number | null;
  nextRamadan: { date: Date; hijriYear: string } | null;
  timings: PrayerTimings | undefined;
};

export type PanduanTabProps = {
  visibleDuas: DuaItemView[];
  duaSearch: string;
  setDuaSearch: Dispatch<SetStateAction<string>>;
  showDuaFavorites: boolean;
  setShowDuaFavorites: Dispatch<SetStateAction<boolean>>;
  duaFavorites: string[];
  duaCategory: DuaCategoryView;
  setDuaCategory: Dispatch<SetStateAction<DuaCategoryView>>;
  duaCategories: DuaCategoryView[];
  setDuaFavoritesList: Dispatch<SetStateAction<string[]>>;
  copyDua: (item: DuaItemView) => Promise<void>;
  copiedDua: string;
};
