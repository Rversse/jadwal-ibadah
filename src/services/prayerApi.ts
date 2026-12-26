import type { Coordinates } from "./locationService";

export type PrayerTimings = {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
  Firstthird: string;
  Lastthird: string;
  Midnight: string;
};
export type PrayerDay = {
  timings: PrayerTimings;
  hijri: { day: string; month: { number: number; en: string; ar: string }; year: string };
  readable: string;
};

function cleanTime(value: string): string {
  return value?.match(/\d{2}:\d{2}/)?.[0] ?? "--:--";
}
export async function fetchPrayerTimes(coords: Coordinates, date = new Date()): Promise<PrayerDay> {
  const datePath = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }).format(date).replaceAll("/", "-");
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    method: "20",
    school: "0",
  });
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  let response: Response;
  try {
    response = await fetch(`https://api.aladhan.com/v1/timings/${datePath}?${params.toString()}`, { signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Permintaan jadwal salat terlalu lama. Coba lagi saat koneksi tersedia.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak bisa menghubungi server jadwal salat. Periksa koneksi internet.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
  if (!response.ok) throw new Error(`Server jadwal salat merespons HTTP ${response.status}.`);
  const payload = await response.json() as {
    code: number;
    data?: {
      timings: PrayerTimings;
      date: { readable: string; hijri: PrayerDay["hijri"] };
    };
  };
  if (payload.code !== 200 || !payload.data) throw new Error("Data jadwal salat tidak valid.");
  const timings = payload.data.timings;
  return {
    timings: {
      Fajr: cleanTime(timings.Fajr),
      Sunrise: cleanTime(timings.Sunrise),
      Dhuhr: cleanTime(timings.Dhuhr),
      Asr: cleanTime(timings.Asr),
      Maghrib: cleanTime(timings.Maghrib),
      Isha: cleanTime(timings.Isha),
      Imsak: cleanTime(timings.Imsak),
      Firstthird: cleanTime(timings.Firstthird),
      Lastthird: cleanTime(timings.Lastthird),
      Midnight: cleanTime(timings.Midnight),
    },
    hijri: payload.data.date.hijri,
    readable: payload.data.date.readable,
  };
}
export function addMinutes(time: string, minutes: number): string {
  const [hour, minute] = time.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "--:--";
  const total = (hour * 60 + minute + minutes + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
export function minutesUntil(time: string, now = new Date()): number {
  const [hour, minute] = time.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return Number.POSITIVE_INFINITY;
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return Math.floor((target.getTime() - now.getTime()) / 1000);
}
export function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds)) return "--:--:--";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map(value => String(value).padStart(2, "0")).join(":");
}
