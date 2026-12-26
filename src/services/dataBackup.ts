const BACKUP_FORMAT = "jadwal-ibadah-backup";
const BACKUP_VERSION = 1;
const STORAGE_PREFIX = "jadwal-ibadah-";
const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export type BackupPayload = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: Record<string, string>;
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function validateKnownEntry(key: string, raw: string): boolean {
  if (key === "jadwal-ibadah-reminders" || key.startsWith("jadwal-ibadah-notified-")) {
    return raw === "true" || raw === "false";
  }
  if (key === "jadwal-ibadah-theme") return raw === "system" || raw === "light" || raw === "dark";
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return false; }

  if (key === "jadwal-ibadah-location") {
    return isRecord(value) &&
      finiteNumber(value.latitude) && value.latitude >= -90 && value.latitude <= 90 &&
      finiteNumber(value.longitude) && value.longitude >= -180 && value.longitude <= 180 &&
      typeof value.label === "string" && (value.source === "gps" || value.source === "manual");
  }
  if (key === "jadwal-ibadah-settings") {
    return isRecord(value) && isRecord(value.offsets) &&
      Object.values(value.offsets).every(finiteNumber) && finiteNumber(value.reminderMinutes);
  }
  if (key === "jadwal-ibadah-tasbih") {
    return isRecord(value) && finiteNumber(value.count) && finiteNumber(value.today) &&
      finiteNumber(value.total) && finiteNumber(value.target) &&
      typeof value.date === "string" && typeof value.zikr === "string";
  }
  if (key === "jadwal-ibadah-doa-favorites") {
    return Array.isArray(value) && value.every(item => typeof item === "string");
  }
  if (key === "jadwal-ibadah-family-journal") {
    if (!isRecord(value) || !isRecord(value.days)) return false;
    return Object.entries(value.days).every(([date, day]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) && isRecord(day) &&
      isRecord(day.prayers) && Object.values(day.prayers).every(item => typeof item === "boolean") &&
      finiteNumber(day.charityAmount) && day.charityAmount >= 0 &&
      typeof day.charityNote === "string"
    );
  }
  if (key === "jadwal-ibadah-ramadan-progress") {
    if (!isRecord(value) || !isRecord(value.days) ||
        !finiteNumber(value.totalPages) || value.totalPages < 0 ||
        !finiteNumber(value.pageTarget) || value.pageTarget <= 0 ||
        typeof value.sahurReminder !== "boolean" || typeof value.iftarReminder !== "boolean") return false;
    return Object.entries(value.days).every(([date, day]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) && isRecord(day) &&
      typeof day.fasting === "boolean" && finiteNumber(day.quranPages) && day.quranPages >= 0
    );
  }
  if (key === "jadwal-ibadah-prayer-cache") {
    if (!isRecord(value) || value.version !== 1 || !isRecord(value.locations)) return false;
    const timingKeys = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha", "Imsak", "Firstthird", "Lastthird", "Midnight"];
    return Object.values(value.locations).every(location =>
      isRecord(location) && Object.entries(location).every(([date, entry]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isRecord(entry) || !finiteNumber(entry.savedAt)) return false;
        const data = entry.data;
        if (!isRecord(data) || !isRecord(data.timings) || !isRecord(data.hijri) ||
            typeof data.readable !== "string" ||
            typeof data.hijri.day !== "string" ||
            typeof data.hijri.year !== "string" ||
            !isRecord(data.hijri.month) ||
            !finiteNumber(data.hijri.month.number)) return false;
        const timings = data.timings;
        return timingKeys.every(name => typeof timings[name] === "string");
      })
    );
  }
  // Unknown application keys stay forward-compatible: localStorage values are strings,
  // while recognized keys above receive strict schema validation.
  return true;
}

export function createBackupPayload(): BackupPayload {
  const data: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith(STORAGE_PREFIX)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
}

export function validateBackupFile(input: unknown): BackupPayload {
  if (!isRecord(input) || input.format !== BACKUP_FORMAT || input.version !== BACKUP_VERSION ||
      typeof input.exportedAt !== "string" || !isRecord(input.data)) {
    throw new Error("Format backup tidak dikenal atau versinya tidak didukung.");
  }
  const entries = Object.entries(input.data);
  if (entries.length > 500) throw new Error("Backup berisi terlalu banyak item.");
  const data: Record<string, string> = {};
  let bytes = 0;
  for (const [key, value] of entries) {
    if (!key.startsWith(STORAGE_PREFIX) || key.length > 180 || typeof value !== "string") {
      throw new Error("Backup berisi key atau nilai yang tidak valid.");
    }
    bytes += new Blob([value]).size;
    if (bytes > MAX_BACKUP_BYTES) throw new Error("Ukuran backup melebihi batas 10 MB.");
    if (!validateKnownEntry(key, value)) throw new Error(`Data pada key "${key}" tidak sesuai skema.`);
    data[key] = value;
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: input.exportedAt, data };
}

export function restoreBackupPayload(payload: BackupPayload): number {
  const previous = new Map<string, string | null>();
  try {
    for (const [key, value] of Object.entries(payload.data)) {
      previous.set(key, localStorage.getItem(key));
      localStorage.setItem(key, value);
    }
  } catch (error) {
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch { /* Best-effort rollback if storage becomes unavailable. */ }
    }
    throw error instanceof Error ? error : new Error("Gagal menyimpan data backup.");
  }
  return Object.keys(payload.data).length;
}
