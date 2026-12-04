// Local search aliases for the Persian street names on the map.
export const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776)
    .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632)
    .replace(/[\u200c\s-]+/g, " ");
const dict = Object.fromEntries(
  `اول:1st دوم:2nd سوم:3rd چهارم:4th ششم:6th هشتم:8th یکم:1st یک:1 شش:6 هشت:8 ده:10 دوازده:12 متری:m شرقی:East غربی:West شمالی:North جنوبی:South
خیابان:St. بزرگراه:Highway بلوار:Blvd. کوچه:Alley بن:Dead بست:End کوی:Kuy میدان:Sq. فلکه:Sq. ورودی:Entrance خروجی:Exit پارکینگ:Parking برج:Tower
ارمغان:Armaghan بهنام:Behnam ماهرخ:Mahrokh نسترن:Nastaran ارغوان:Arghavan سردرودی:Sardrudi برنامه:Barnameh فروغی:Foroughi پزشکی:Pezeshki مولوی:Molavi لاله:Laleh مقدم:Moghaddam فرهنگیان:Farhangian صفا:Safa تعاون:Taavon شهریار:Shahriar صادقیان:Sadeghian همافر:Homafar گلباد:Golbad تجارت:Tejarat جهانی:Jahani شریعتی:Shariati شفیع:Shafi زاده:Zadeh بهارستان:Baharestan سنگ:Sang فرش:Farsh کهنموئی:Kohnamoei صحرا:Sahra دریا:Darya نیلوفر:Niloufar دهخدا:Dehkhoda اردیبهشت:Ordibehesht شهید:Shahid زمانی:Zamani اورژانس:Orzhans هادی:Hadi ویدا:Vida آرش:Arash اسکندری:Eskandari اخوان:Akhavan آیدین:Aydin نازنین:Nazanin ژان:Zhan آیلار:Aylar میخک:Mikhak بوستان:Bustan یاسمن:Yasaman ونک:Vanak هومن:Hooman گلستان:Golestan گلشهر:Golshahr شقایق:Shaghayegh همایون:Homayoun سپید:Sepid نیکو:Niko پامچال:Pamchal یاسین:Yasin شباهنگ:Shabahang سعدی:Saadi سوگل:Sogol توحیدی:Tohidi امیرکبیر:Amirkabir هاکان:Hakan نسرین:Nasrin تیر:Tir فروردین:Farvardin اقبال:Eghbal آذرنیا:Azarnia ریحان:Reyhan جعفری:Jafari بهار:Bahar اورانوس:Oranus گلها:Golha شهرناز:Shahrnaz بابک:Babak بهرنگ:Behrang ساسان:Sasan علامه:Allameh امینی:Amini توانیر:Tavanir سیاح:Sayyah کریمخان:Karim-Khan یوسف:Yousef اعتصامی:Etesami قبادی:Ghobadi قطران:Ghatran مساح:Massah اندیشه:Andisheh صدری:Sadri صدرا:Sadra پرستو:Parastou نسیم:Nasim صدف:Sadaf کوثر:Kowsar رشدیه:Roshdieh اطلس:Atlas اشکان:Ashkan حافظ:Hafez صادقی:Sadeghi نومی:Nowmi تختی:Takhti اوحدی:Owhadi عارف:Aref پروین:Parvin نظامی:Nezami شیخ:Sheikh محمد:Mohammad خیابانی:Khiabani رازی:Razi ولیعصر:Valiasr مخابرات:Mokhaberat قانون:Ghanoun لیدا:Lida پیمان:Peyman کاج:Kaj توحید:Tohid جانفشان:Janefshan هاشمی:Hashemi بنفشه:Banafsheh جامی:Jami شیرین:Shirin پور:Pour گلشن:Golshan شهربانی:Shahrbani رهی:Rahi بیتا:Bita سهند:Sahand مریم:Maryam مهر:Mehr فردوس:Ferdows نرگس:Narges مسعود:Masoud فروغ:Forough سینا:Sina نوبهار:Nowbahar فرهنگ:Farhang کامبیز:Kambiz سعید:Saeed بهشتی:Beheshti نوگل:Nowgol آذر:Azar هدایت:Hedayat آبان:Aban سرو:Sarv کاملیا:Kamelia گلچین:Golchin همام:Homam تبریزی:Tabrizi رودکی:Rudaki معلم:Moallem امیر:Amir کبیر:Kabir استاد:Ostad پارک:Park بیست:Bist و:o نهم:Nohom بهمن:Bahman ملکی:Maleki بسیج:Basij`
    .split(/\s+/)
    .map((pair) => pair.split(":")),
);
export function english(name, en) {
  if (en && /[a-z]/i.test(en)) return en;
  const words = normalize(name)
    .trim()
    .split(" ")
    .map((s) => dict[s] || s);
  if (["St.", "Blvd.", "Alley", "Highway", "Sq."].includes(words[0]))
    words.push(words.shift());
  const result = words.join(" ");
  return /[\u0600-\u06ff]/.test(result) ? name : result;
}
