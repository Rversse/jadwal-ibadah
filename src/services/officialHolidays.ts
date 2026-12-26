export type OfficialHoliday = { date: string; name: string; type: "Libur nasional" | "Cuti bersama" };

// Daftar 2026 berdasarkan SKB 3 Menteri yang diumumkan Sekretariat Negara.
const HOLIDAYS_2026: OfficialHoliday[] = [
  {date:"2026-01-01",name:"Tahun Baru 2026 Masehi",type:"Libur nasional"},
  {date:"2026-01-16",name:"Isra Mikraj Nabi Muhammad SAW",type:"Libur nasional"},
  {date:"2026-02-16",name:"Cuti bersama Tahun Baru Imlek",type:"Cuti bersama"},
  {date:"2026-02-17",name:"Tahun Baru Imlek 2577 Kongzili",type:"Libur nasional"},
  {date:"2026-03-18",name:"Cuti bersama Hari Suci Nyepi",type:"Cuti bersama"},
  {date:"2026-03-19",name:"Hari Suci Nyepi (Tahun Baru Saka 1948)",type:"Libur nasional"},
  {date:"2026-03-20",name:"Cuti bersama Idulfitri",type:"Cuti bersama"},
  {date:"2026-03-21",name:"Idulfitri 1447 H",type:"Libur nasional"},
  {date:"2026-03-22",name:"Idulfitri 1447 H",type:"Libur nasional"},
  {date:"2026-03-23",name:"Cuti bersama Idulfitri",type:"Cuti bersama"},
  {date:"2026-03-24",name:"Cuti bersama Idulfitri",type:"Cuti bersama"},
  {date:"2026-04-03",name:"Wafat Yesus Kristus",type:"Libur nasional"},
  {date:"2026-04-05",name:"Kebangkitan Yesus Kristus (Paskah)",type:"Libur nasional"},
  {date:"2026-05-01",name:"Hari Buruh Internasional",type:"Libur nasional"},
  {date:"2026-05-14",name:"Kenaikan Yesus Kristus",type:"Libur nasional"},
  {date:"2026-05-15",name:"Cuti bersama Kenaikan Yesus Kristus",type:"Cuti bersama"},
  {date:"2026-05-27",name:"Iduladha 1447 H",type:"Libur nasional"},
  {date:"2026-05-28",name:"Cuti bersama Iduladha",type:"Cuti bersama"},
  {date:"2026-05-31",name:"Hari Raya Waisak 2570 BE",type:"Libur nasional"},
  {date:"2026-06-01",name:"Hari Lahir Pancasila",type:"Libur nasional"},
  {date:"2026-06-16",name:"1 Muharam Tahun Baru Islam 1448 H",type:"Libur nasional"},
  {date:"2026-08-17",name:"Proklamasi Kemerdekaan RI",type:"Libur nasional"},
  {date:"2026-08-25",name:"Maulid Nabi Muhammad SAW",type:"Libur nasional"},
  {date:"2026-12-24",name:"Cuti bersama Kelahiran Yesus Kristus",type:"Cuti bersama"},
  {date:"2026-12-25",name:"Kelahiran Yesus Kristus",type:"Libur nasional"},
];
export function getOfficialHolidays(year:number): OfficialHoliday[] | null {
  if(year!==2026) return null;
  return HOLIDAYS_2026;
}
