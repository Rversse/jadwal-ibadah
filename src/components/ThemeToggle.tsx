import { useEffect, useState } from "react";
export type ThemePreference = "system" | "light" | "dark";
const THEME_KEY = "jadwal-ibadah-theme";

function readPreference(): ThemePreference {
  const value = localStorage.getItem(THEME_KEY);
  return value === "light" || value === "dark" ? value : "system";
}
function applyTheme(preference: ThemePreference): boolean {
  const dark = preference === "dark" ||
    (preference === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  return dark;
}

export default function ThemeToggle() {
  const [preference, setPreference] = useState<ThemePreference>(() => readPreference());
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);
  useEffect(() => {
    localStorage.setItem(THEME_KEY, preference);
    applyTheme(preference);
  }, [preference, systemDark]);

  const activeTheme = preference === "system" ? (systemDark ? "Gelap" : "Terang") : preference === "dark" ? "Gelap" : "Terang";
  return (
    <section className="theme-panel">
      <div>
        <h3 className="text-sm font-semibold text-[#1b3028]">Tema tampilan</h3>
        <p className="mt-1 text-xs text-[#77847b]">Tema aktif: {activeTheme}{preference === "system" ? " (mengikuti perangkat)" : ""}</p>
      </div>
      <label className="field-label mt-3">Pilihan tema
        <select value={preference} onChange={event => setPreference(event.target.value as ThemePreference)}>
          <option value="system">Ikuti sistem</option>
          <option value="light">Terang</option>
          <option value="dark">Gelap</option>
        </select>
      </label>
    </section>
  );
}
