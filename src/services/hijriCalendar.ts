import type { Coordinates } from "./locationService";

export type HijriCalendarDay = {
  gregorian: { date: string; day: string; month: { number: number; en: string }; year: string; weekday: { en: string } };
  hijri: { date: string; day: string; month: { number: number; en: string; ar: string }; year: string; holidays?: string[] };
  timings: { Fajr: string; Maghrib: string; Imsak: string };
};

const indonesiaHolidayCache = new Map<number, Map<string, string[]>>();

async function fetchIndonesiaHolidays(year: number): Promise<Map<string, string[]>> {
  const cached = indonesiaHolidayCache.get(year);
  if (cached) return cached;
  try {
    const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`);
    if (!response.ok) return new Map();
    const holidays = await response.json() as Array<{ date: string; localName?: string; name?: string }>;
    const result = new Map<string, string[]>();
    for (const holiday of holidays) {
      const label = holiday.localName?.trim() || holiday.name?.trim();
      if (!label) continue;
      const current = result.get(holiday.date) ?? [];
      current.push(label);
      result.set(holiday.date, current);
    }
    indonesiaHolidayCache.set(year, result);
    return result;
  } catch {
    return new Map();
  }
}

function cleanTime(value: string): string {
  return value?.match(/\d{2}:\d{2}/)?.[0] ?? "--:--";
}

export async function fetchHijriMonth(coords: Coordinates, year: number, month: number): Promise<HijriCalendarDay[]> {
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    method: "20",
    school: "0",
  });
  const response = await fetch(`https://api.aladhan.com/v1/calendar/${year}/${month}?${params.toString()}`);
  if (!response.ok) throw new Error("Kalender Hijriah tidak dapat dimuat.");
  const payload = await response.json() as { code: number; data?: Array<{
    date: HijriCalendarDay["gregorian"] extends never ? never : {
      gregorian: HijriCalendarDay["gregorian"];
      hijri: HijriCalendarDay["hijri"];
    };
    timings: HijriCalendarDay["timings"];
  }> };
  if (payload.code !== 200 || !Array.isArray(payload.data)) throw new Error("Data kalender Hijriah tidak valid.");
  const nationalHolidays = await fetchIndonesiaHolidays(year);
  return payload.data.map(item => {
    const [day, monthNumber, gregorianYear] = item.date.gregorian.date.split("-");
    const nationalLabels = nationalHolidays.get(`${gregorianYear}-${monthNumber}-${day}`) ?? [];
    const islamicLabels = item.date.hijri.holidays ?? [];
    return {
    gregorian: item.date.gregorian,
    hijri: { ...item.date.hijri, holidays: [...islamicLabels, ...nationalLabels] },
    timings: {
      Fajr: cleanTime(item.timings.Fajr),
      Maghrib: cleanTime(item.timings.Maghrib),
      Imsak: cleanTime(item.timings.Imsak),
    },
  }; });
}

export async function findNextRamadan(coords: Coordinates, from = new Date()): Promise<{ date: Date; hijriYear: string } | null> {
  for (let offset = 0; offset <= 4; offset++) {
    const monthDate = new Date(from.getFullYear(), from.getMonth() + offset, 1);
    const days = await fetchHijriMonth(coords, monthDate.getFullYear(), monthDate.getMonth() + 1);
    const start = days.find(day => {
      const [dd, mm, yyyy] = day.gregorian.date.split("-").map(Number);
      const date = new Date(yyyy, mm - 1, dd);
      return day.hijri.month.number === 9 && Number(day.hijri.day) === 1 && date >= new Date(from.getFullYear(), from.getMonth(), from.getDate());
    });
    if (start) {
      const [dd, mm, yyyy] = start.gregorian.date.split("-").map(Number);
      return { date: new Date(yyyy, mm - 1, dd), hijriYear: start.hijri.year };
    }
  }
  return null;
}
