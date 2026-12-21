export type Coordinates = { latitude: number; longitude: number };
export type PrayerLocation = Coordinates & { label: string; source: "gps" | "manual" };

export type Region = {
  code: string;
  name: string;
  latitude?: number;
  longitude?: number;
};

const REGION_API = "https://www.emsifa.com/api-wilayah-indonesia/v2";
const NOMINATIM = "https://nominatim.openstreetmap.org";

async function readRegions(path: string): Promise<Region[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${REGION_API}/${path}.json`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Server data wilayah merespons HTTP ${response.status}. Coba lagi beberapa saat.`);
    }
    const payload = await response.json() as {
      data?: Array<{ id: string; name: string; lat?: number; lng?: number }>;
    };
    if (!Array.isArray(payload.data)) {
      throw new Error("Format data wilayah tidak sesuai. Coba muat ulang.");
    }
    return payload.data.map(item => ({
      code: item.id,
      name: item.name,
      latitude: typeof item.lat === "number" ? item.lat : undefined,
      longitude: typeof item.lng === "number" ? item.lng : undefined,
    })).sort((a, b) => a.name.localeCompare(b.name, "id-ID", { sensitivity: "base" }));
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Permintaan data wilayah terlalu lama. Periksa koneksi lalu coba lagi.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak bisa menghubungi server data wilayah alternatif. Periksa koneksi atau pemblokir jaringan.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export const getProvinces = () => readRegions("provinces");
export const getRegencies = (code: string) => readRegions(`regencies/${code}`);
export const getDistricts = (code: string) => readRegions(`districts/${code}`);
export const getVillages = (code: string) => readRegions(`villages/${code}`);

export async function reverseGeocode(coords: Coordinates): Promise<string> {
  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(coords.latitude),
    lon: String(coords.longitude),
    zoom: "14",
    "accept-language": "id",
  });
  const response = await fetch(`${NOMINATIM}/reverse?${params.toString()}`);
  if (!response.ok) throw new Error("Nama lokasi GPS tidak dapat ditemukan.");
  const data = await response.json() as { display_name?: string; address?: Record<string, string> };
  const address = data.address ?? {};
  const parts = [
    address.village ?? address.suburb ?? address.neighbourhood,
    address.town ?? address.city_district ?? address.city ?? address.county,
    address.state,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : data.display_name ?? "Lokasi GPS";
}

export function saveLocation(location: PrayerLocation) {
  localStorage.setItem("jadwal-ibadah-location", JSON.stringify(location));
}
export function loadLocation(): PrayerLocation | null {
  try {
    const value = localStorage.getItem("jadwal-ibadah-location");
    return value ? JSON.parse(value) as PrayerLocation : null;
  } catch {
    return null;
  }
}
