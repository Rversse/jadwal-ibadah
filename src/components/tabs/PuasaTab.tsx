import Phase2WorshipPanel from "../Phase2WorshipPanel";
import type { HijriCalendarDay } from "../../services/hijriCalendar";

export default function PuasaTab({calendarDays,now}:{calendarDays:HijriCalendarDay[];now:Date}){
  return <section className="mt-5 grid gap-3">
    <header className="px-1"><p className="eyebrow-dark">IBADAH PUASA</p><h2 className="mt-1 text-xl font-semibold text-[#e6eee8]">Puasa</h2><p className="mt-1 text-sm text-[#aebeb2]">Pengingat puasa sunnah dan catatan qadha Ramadan.</p></header>
    <Phase2WorshipPanel calendarDays={calendarDays} now={now}/>
  </section>;
}
