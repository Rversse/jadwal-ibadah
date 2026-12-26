import type { HijriCalendarDay } from "./hijriCalendar";

export type SunnahFast = {
  date: string;
  title: string;
  reason: string;
  hijriDay: number;
  hijriMonth: number;
  reminderDate: string;
};

const HIJRI_MONTHS: Record<number,string> = {
  1:"Muharam",2:"Safar",3:"Rabiulawal",4:"Rabiulakhir",5:"Jumadilawal",6:"Jumadilakhir",
  7:"Rajab",8:"Syakban",9:"Ramadan",10:"Syawal",11:"Zulkaidah",12:"Zulhijah",
};
function gregorianKey(value: string): string {
  const [day,month,year]=value.split("-");
  return `${year}-${month.padStart(2,"0")}-${day.padStart(2,"0")}`;
}
function previousDate(key: string): string {
  const [year,month,day]=key.split("-").map(Number);
  const date=new Date(year,month-1,day);
  date.setDate(date.getDate()-1);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

export function getSunnahFasts(days: HijriCalendarDay[]): SunnahFast[] {
  const results: SunnahFast[]=[];
  for(const item of days){
    const date=gregorianKey(item.gregorian.date);
    const day=Number(item.hijri.day);
    const month=item.hijri.month.number;
    const weekday=new Date(`${date}T12:00:00`).getDay();
    const add=(title:string,reason:string)=>{
      results.push({date,title,reason,hijriDay:day,hijriMonth:month,reminderDate:previousDate(date)});
    };
    if(weekday===1||weekday===4) add(weekday===1?"Puasa Senin":"Puasa Kamis","Puasa sunnah mingguan");
    if(day>=13&&day<=15&&month!==9&&!(month===12&&day<=13)) add("Ayyamul Bidh",`Tanggal ${day} ${HIJRI_MONTHS[month]??"Hijriah"}`);
    if(month===1&&day===9) add("Puasa Tasua","9 Muharam");
    if(month===1&&day===10) add("Puasa Asyura","10 Muharam");
    if(month===12&&day===9) add("Puasa Arafah","9 Zulhijah");
    if(month===10&&day>=2&&day<=30) add("Enam hari Syawal","Salah satu dari enam hari puasa Syawal");
  }
  return results.sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
}
