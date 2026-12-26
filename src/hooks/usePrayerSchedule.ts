import { useEffect, useState } from "react";
import type { PrayerLocation } from "../services/locationService";
import { fetchPrayerTimes, type PrayerDay } from "../services/prayerApi";

const PRAYER_CACHE_KEY = "jadwal-ibadah-prayer-cache";
const CACHE_VERSION = 1;
const CACHE_MAX_AGE = 12 * 60 * 60 * 1000;
const DAYS_TO_CACHE = 8;

type CachedEntry = { savedAt: number; data: PrayerDay };
type PrayerCache = { version: number; locations: Record<string, Record<string, CachedEntry>> };

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function upcomingDateKeys(start: Date): string[] {
  return Array.from({ length: DAYS_TO_CACHE }, (_, index) =>
    localDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  );
}
function parseCache(raw: string | null): PrayerCache {
  if (!raw) return { version: CACHE_VERSION, locations: {} };
  try {
    const value = JSON.parse(raw) as Partial<PrayerCache>;
    if (value.version !== CACHE_VERSION || !value.locations || typeof value.locations !== "object") {
      return { version: CACHE_VERSION, locations: {} };
    }
    return value as PrayerCache;
  } catch {
    return { version: CACHE_VERSION, locations: {} };
  }
}
function readCache(): PrayerCache {
  try { return parseCache(localStorage.getItem(PRAYER_CACHE_KEY)); }
  catch { return { version: CACHE_VERSION, locations: {} }; }
}
function locationKey(location: PrayerLocation): string {
  return `${location.latitude.toFixed(5)},${location.longitude.toFixed(5)}`;
}
function validPrayerDay(value: unknown): value is PrayerDay {
  if (!value || typeof value !== "object") return false;
  const day = value as Partial<PrayerDay>;
  return Boolean(day.timings &&
    typeof day.timings.Fajr === "string" &&
    typeof day.timings.Dhuhr === "string" &&
    typeof day.timings.Asr === "string" &&
    typeof day.timings.Maghrib === "string" &&
    typeof day.timings.Isha === "string" &&
    day.hijri && typeof day.hijri.day === "string" &&
    typeof day.readable === "string");
}
function readLocationEntries(location: PrayerLocation): Record<string, CachedEntry> {
  const entries = readCache().locations[locationKey(location)] ?? {};
  return Object.fromEntries(Object.entries(entries).filter(([, entry]) =>
    entry && typeof entry.savedAt === "number" && validPrayerDay(entry.data)
  )) as Record<string, CachedEntry>;
}
function writeLocationEntries(location: PrayerLocation, updates: Record<string, CachedEntry>) {
  try {
    const cache = readCache();
    const key = locationKey(location);
    const merged = { ...(cache.locations[key] ?? {}), ...updates };
    const keepDates = Object.keys(merged).sort().slice(-16);
    cache.locations[key] = Object.fromEntries(keepDates.map(date => [date, merged[date]]));
    localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage quota must not block the live prayer schedule.
  }
}

export function usePrayerSchedule(location: PrayerLocation | null, today: Date, onError: (message: string) => void) {
  const [prayerDay, setPrayerDay] = useState<PrayerDay | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);
  const todayKey = localDateKey(today);

  useEffect(() => {
    if (!location) {
      setPrayerDay(null);
      setLoading(false);
      setIsOffline(!navigator.onLine);
      return;
    }

    let active = true;
    let refreshTimer = 0;
    const dates = upcomingDateKeys(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
    const initialEntries = readLocationEntries(location);
    if (initialEntries[todayKey]) {
      setPrayerDay(initialEntries[todayKey].data);
      setLoading(false);
    } else {
      setPrayerDay(null);
      setLoading(true);
    }

    const refresh = async () => {
      if (!navigator.onLine) {
        if (active) {
          setIsOffline(true);
          setLoading(false);
          if (!readLocationEntries(location)[todayKey]) onError("Cache jadwal hari ini belum ada. Sambungkan internet untuk memuat jadwal.");
        }
        return;
      }

      const cached = readLocationEntries(location);
      const timestamp = Date.now();
      const staleDates = dates.filter(date => !cached[date] || timestamp - cached[date].savedAt > CACHE_MAX_AGE);
      if (staleDates.length === 0) {
        if (active) {
          setIsOffline(false);
          setLoading(false);
          if (cached[todayKey]) setPrayerDay(cached[todayKey].data);
        }
        return;
      }

      if (active && !cached[todayKey]) setLoading(true);
      const results = await Promise.allSettled(staleDates.map(async date => {
        const [year, month, day] = date.split("-").map(Number);
        const data = await fetchPrayerTimes(location, new Date(year, month - 1, day, 12));
        return [date, { savedAt: Date.now(), data }] as const;
      }));
      if (!active) return;

      const updates = Object.fromEntries(results
        .filter((result): result is PromiseFulfilledResult<readonly [string, CachedEntry]> => result.status === "fulfilled")
        .map(result => result.value));
      if (Object.keys(updates).length) writeLocationEntries(location, updates);

      const todayEntry = { ...cached, ...updates }[todayKey];
      if (todayEntry) {
        setPrayerDay(todayEntry.data);
        setIsOffline(!updates[todayKey] && results.some(result => result.status === "rejected"));
        onError("");
      } else {
        setIsOffline(true);
        onError("Jadwal hari ini belum tersedia. Periksa koneksi internet atau pilih lokasi lain.");
      }
      setLoading(false);
    };

    void refresh();
    refreshTimer = window.setInterval(() => void refresh(), 30 * 60 * 1000);
    const handleOffline = () => {
      const cached = readLocationEntries(location)[todayKey]?.data;
      if (cached) setPrayerDay(cached);
      setIsOffline(true);
      setLoading(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      void refresh();
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [location?.latitude, location?.longitude, todayKey]);

  return { prayerDay, loading, isOffline };
}
