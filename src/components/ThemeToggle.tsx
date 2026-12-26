import type { Dispatch, SetStateAction } from "react";
import type { ThemePreference } from "../hooks/useTheme";

type ThemeToggleProps = {
  preference: ThemePreference;
  onChange: Dispatch<SetStateAction<ThemePreference>>;
};

export default function ThemeToggle({ preference, onChange }: ThemeToggleProps) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const activeTheme = preference === "system" ? (systemDark ? "Gelap" : "Terang") : preference === "dark" ? "Gelap" : "Terang";
  return (
    <section className="theme-panel">
      <div>
        <h3 className="text-sm font-semibold text-[#1b3028]">Tema tampilan</h3>
        <p className="mt-1 text-xs text-[#77847b]">Tema aktif: {activeTheme}{preference === "system" ? " (mengikuti perangkat)" : ""}</p>
      </div>
      <label className="field-label mt-3">Pilihan tema
        <select value={preference} onChange={event => onChange(event.target.value as ThemePreference)}>
          <option value="system">Ikuti sistem</option>
          <option value="light">Terang</option>
          <option value="dark">Gelap</option>
        </select>
      </label>
    </section>
  );
}
