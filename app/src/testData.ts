// Paired EN ⇄ AR test-data engine.
//
// Core rule: every localized entity is ONE record with both forms, picked
// once and rendered in both languages. Picking the English and Arabic sides
// independently is what produces mismatches like "Ahmad" / "مايكل", so it is
// structurally impossible here: generatePerson() returns { en, ar } from the
// same row, generateLocation() returns country+city from the same row, and
// generateProfile() derives e-mail/phone/username from that same identity.

export type Paired = { en: string; ar: string };
export type Gender = "m" | "f";
export type LocaleMode = "en" | "ar" | "pair";

export interface PersonName extends Paired {
  gender: Gender;
}
export interface FamilyName extends Paired {}

export interface City extends Paired {
  /** Approximate city-centre coordinates (good enough for map/autocomplete tests). */
  lat: number;
  lng: number;
}
export interface Country extends Paired {
  code: string; // ISO-2
  alpha3: string; // ISO-3
  phone: string; // +966
  currency: string; // SAR
  timezone: string; // Asia/Riyadh
  /** Demonym matching the person's grammatical gender: سعودي / سعودية. */
  natM: Paired;
  natF: Paired;
  cities: City[];
}

export interface JobTitle extends Paired {}
export interface Company extends Paired {}
export interface Street extends Paired {}

// ---------------------------------------------------------------- helpers

// Swappable RNG so the panel can offer reproducible output: lock a seed and
// every regenerate returns the exact same dataset. Unlocked = Math.random().
let _rand: (() => number) | null = null;
function R(): number {
  return _rand ? _rand() : Math.random();
}
/** Public alias for UI-level randomness (keeps the seed contract end-to-end). */
export function rand(): number {
  return R();
}
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Pass a number to lock reproducible output, null to go back to random. */
export function setSeed(seed: number | null): void {
  _rand = seed == null || !Number.isFinite(seed) ? null : mulberry32(Math.floor(seed));
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(R() * arr.length)];
}

export function pickMany<T>(arr: readonly T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(0, Math.min(n, copy.length)));
}

export function int(min: number, max: number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return lo + Math.floor(R() * (hi - lo + 1));
}

function latin(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".");
}

export function renderPair(p: Paired, mode: LocaleMode): string {
  if (mode === "en") return p.en;
  if (mode === "ar") return p.ar;
  return `${p.en} / ${p.ar}`;
}

// ------------------------------------------------------------ first names
// Each row is one human: en and ar are the SAME person.

const MALE_FIRST: PersonName[] = [
  { en: "Ahmad", ar: "أحمد", gender: "m" },
  { en: "Mohammed", ar: "محمد", gender: "m" },
  { en: "Ali", ar: "علي", gender: "m" },
  { en: "Omar", ar: "عمر", gender: "m" },
  { en: "Khalid", ar: "خالد", gender: "m" },
  { en: "Abdullah", ar: "عبدالله", gender: "m" },
  { en: "Faisal", ar: "فيصل", gender: "m" },
  { en: "Fahad", ar: "فهد", gender: "m" },
  { en: "Saad", ar: "سعد", gender: "m" },
  { en: "Tariq", ar: "طارق", gender: "m" },
  { en: "Hassan", ar: "حسن", gender: "m" },
  { en: "Hussein", ar: "حسين", gender: "m" },
  { en: "Karim", ar: "كريم", gender: "m" },
  { en: "Youssef", ar: "يوسف", gender: "m" },
  { en: "Ibrahim", ar: "إبراهيم", gender: "m" },
  { en: "Mostafa", ar: "مصطفى", gender: "m" },
  { en: "Mahmoud", ar: "محمود", gender: "m" },
  { en: "Adel", ar: "عادل", gender: "m" },
  { en: "Samir", ar: "سمير", gender: "m" },
  { en: "Nasser", ar: "ناصر", gender: "m" },
  { en: "Rashid", ar: "راشد", gender: "m" },
  { en: "Majed", ar: "ماجد", gender: "m" },
  { en: "Sultan", ar: "سلطان", gender: "m" },
  { en: "Bandar", ar: "بندر", gender: "m" },
  { en: "Turki", ar: "تركي", gender: "m" },
  { en: "Hatem", ar: "حاتم", gender: "m" },
  { en: "Bilal", ar: "بلال", gender: "m" },
  { en: "Osama", ar: "أسامة", gender: "m" },
  { en: "Anas", ar: "أنس", gender: "m" },
  { en: "Hamza", ar: "حمزة", gender: "m" },
  { en: "Zaid", ar: "زيد", gender: "m" },
  { en: "Rayan", ar: "ريان", gender: "m" },
  { en: "Salem", ar: "سالم", gender: "m" },
  { en: "Nader", ar: "نادر", gender: "m" },
  { en: "Fadi", ar: "فادي", gender: "m" },
  { en: "Rami", ar: "رامي", gender: "m" },
  { en: "Nabil", ar: "نبيل", gender: "m" },
  { en: "Hisham", ar: "هشام", gender: "m" },
  { en: "Tamer", ar: "تامر", gender: "m" },
  { en: "Sherif", ar: "شريف", gender: "m" },
  { en: "Walid", ar: "وليد", gender: "m" },
  { en: "Rakan", ar: "راكان", gender: "m" },
  { en: "Ziyad", ar: "زياد", gender: "m" },
  { en: "Feras", ar: "فراس", gender: "m" },
  { en: "Nawaf", ar: "نواف", gender: "m" },
  { en: "Thamer", ar: "ثامر", gender: "m" },
  { en: "Marwan", ar: "مروان", gender: "m" },
  { en: "Eyad", ar: "إياد", gender: "m" },
  { en: "Jawad", ar: "جواد", gender: "m" },
  { en: "Qusai", ar: "قصي", gender: "m" },
  { en: "Aws", ar: "أوس", gender: "m" },
  { en: "Humam", ar: "همام", gender: "m" },
  { en: "Safwan", ar: "صفوان", gender: "m" },
  { en: "Udai", ar: "عدي", gender: "m" },
  { en: "Ghassan", ar: "غسان", gender: "m" },
  { en: "Mazen", ar: "مازن", gender: "m" },
  { en: "Abdulrahman", ar: "عبدالرحمن", gender: "m" },
  { en: "Saud", ar: "سعود", gender: "m" },
  { en: "Talal", ar: "طلال", gender: "m" },
  { en: "Badr", ar: "بدر", gender: "m" },
  { en: "Hossam", ar: "حسام", gender: "m" },
  { en: "Ehab", ar: "إيهاب", gender: "m" },
  { en: "Othman", ar: "عثمان", gender: "m" },
  { en: "Saleh", ar: "صالح", gender: "m" },
  { en: "Jamal", ar: "جمال", gender: "m" },
  { en: "Faris", ar: "فارس", gender: "m" },
  { en: "Hani", ar: "هاني", gender: "m" },
  { en: "Fawaz", ar: "فواز", gender: "m" },
  { en: "Majdi", ar: "مجدي", gender: "m" },
  { en: "Rashad", ar: "رشاد", gender: "m" },
  { en: "Sami", ar: "سامي", gender: "m" },
];

const FEMALE_FIRST: PersonName[] = [
  { en: "Fatima", ar: "فاطمة", gender: "f" },
  { en: "Aisha", ar: "عائشة", gender: "f" },
  { en: "Mariam", ar: "مريم", gender: "f" },
  { en: "Noura", ar: "نورة", gender: "f" },
  { en: "Sara", ar: "سارة", gender: "f" },
  { en: "Layla", ar: "ليلى", gender: "f" },
  { en: "Huda", ar: "هدى", gender: "f" },
  { en: "Rania", ar: "رانيا", gender: "f" },
  { en: "Salma", ar: "سلمى", gender: "f" },
  { en: "Dina", ar: "دينا", gender: "f" },
  { en: "Mona", ar: "منى", gender: "f" },
  { en: "Heba", ar: "هبة", gender: "f" },
  { en: "Yasmin", ar: "ياسمين", gender: "f" },
  { en: "Reem", ar: "ريم", gender: "f" },
  { en: "Lama", ar: "لمى", gender: "f" },
  { en: "Dana", ar: "دانا", gender: "f" },
  { en: "Joud", ar: "جود", gender: "f" },
  { en: "Lina", ar: "لينا", gender: "f" },
  { en: "Rana", ar: "رنا", gender: "f" },
  { en: "Nada", ar: "ندى", gender: "f" },
  { en: "Sahar", ar: "سحر", gender: "f" },
  { en: "Iman", ar: "إيمان", gender: "f" },
  { en: "Amal", ar: "أمل", gender: "f" },
  { en: "Khadija", ar: "خديجة", gender: "f" },
  { en: "Zainab", ar: "زينب", gender: "f" },
  { en: "Hala", ar: "هالة", gender: "f" },
  { en: "Rasha", ar: "رشا", gender: "f" },
  { en: "Walaa", ar: "ولاء", gender: "f" },
  { en: "Hana", ar: "هناء", gender: "f" },
  { en: "Amani", ar: "أماني", gender: "f" },
  { en: "Bushra", ar: "بشرى", gender: "f" },
  { en: "Dalal", ar: "دلال", gender: "f" },
  { en: "Farah", ar: "فرح", gender: "f" },
  { en: "Ghada", ar: "غادة", gender: "f" },
  { en: "Jawaher", ar: "جواهر", gender: "f" },
  { en: "Kholoud", ar: "خلود", gender: "f" },
  { en: "Maha", ar: "مها", gender: "f" },
  { en: "Najla", ar: "نجلاء", gender: "f" },
  { en: "Randa", ar: "رندة", gender: "f" },
  { en: "Saja", ar: "سجى", gender: "f" },
  { en: "Tahani", ar: "تهاني", gender: "f" },
  { en: "Wafa", ar: "وفاء", gender: "f" },
  { en: "Rawan", ar: "روان", gender: "f" },
  { en: "Raneem", ar: "رنيم", gender: "f" },
  { en: "Seba", ar: "سبأ", gender: "f" },
  { en: "Jory", ar: "جوري", gender: "f" },
  { en: "Tala", ar: "تالا", gender: "f" },
  { en: "Sidra", ar: "سدرة", gender: "f" },
  { en: "Aya", ar: "آية", gender: "f" },
  { en: "Salwa", ar: "سلوى", gender: "f" },
  { en: "Marwa", ar: "مروة", gender: "f" },
  { en: "Hanan", ar: "حنان", gender: "f" },
  { en: "Ola", ar: "علا", gender: "f" },
  { en: "Nisreen", ar: "نسرين", gender: "f" },
  { en: "Asma", ar: "أسماء", gender: "f" },
  { en: "Kawthar", ar: "كوثر", gender: "f" },
  { en: "Mounira", ar: "منيرة", gender: "f" },
  { en: "Jamila", ar: "جميلة", gender: "f" },
  { en: "Samira", ar: "سميرة", gender: "f" },
  { en: "Latifa", ar: "لطيفة", gender: "f" },
  { en: "Najwa", ar: "نجوى", gender: "f" },
];

const LAST_NAMES: FamilyName[] = [
  { en: "Al-Otaibi", ar: "العتيبي" },
  { en: "Al-Qahtani", ar: "القحطاني" },
  { en: "Al-Dossari", ar: "الدوسري" },
  { en: "Al-Harbi", ar: "الحربي" },
  { en: "Al-Ghamdi", ar: "الغامدي" },
  { en: "Al-Shammari", ar: "الشمري" },
  { en: "Al-Mutairi", ar: "المطيري" },
  { en: "Al-Rashid", ar: "الرشيد" },
  { en: "Al-Anzi", ar: "العنزي" },
  { en: "Al-Subaie", ar: "السبيعي" },
  { en: "Hassan", ar: "حسن" },
  { en: "Ibrahim", ar: "إبراهيم" },
  { en: "El-Sayed", ar: "السيد" },
  { en: "Mansour", ar: "منصور" },
  { en: "Farouk", ar: "فاروق" },
  { en: "Abdelaziz", ar: "عبدالعزيز" },
  { en: "Haddad", ar: "حداد" },
  { en: "Khoury", ar: "خوري" },
  { en: "Aziz", ar: "عزيز" },
  { en: "Salem", ar: "سالم" },
  { en: "Khalil", ar: "خليل" },
  { en: "Nasser", ar: "ناصر" },
  { en: "Mahfouz", ar: "محفوظ" },
  { en: "Barakat", ar: "بركات" },
  { en: "Al-Zahrani", ar: "الزهراني" },
  { en: "Al-Shahri", ar: "الشهري" },
  { en: "Al-Amri", ar: "العمري" },
  { en: "Al-Malki", ar: "المالكي" },
  { en: "El-Masry", ar: "المصري" },
  { en: "El-Naggar", ar: "النجار" },
  { en: "Abouzeid", ar: "أبوزيد" },
  { en: "Al-Farsi", ar: "الفارسي" },
  { en: "Al-Balushi", ar: "البلوشي" },
  { en: "Al-Kuwari", ar: "الكواري" },
  { en: "Al-Attiyah", ar: "العطية" },
  { en: "Al-Harazi", ar: "الحرازي" },
  { en: "Al-Tamimi", ar: "التميمي" },
  { en: "Al-Ansari", ar: "الأنصاري" },
  { en: "El-Shorbagy", ar: "الشوربجي" },
  { en: "Benali", ar: "بن علي" },
  { en: "Trabelsi", ar: "الطرابلسي" },
  { en: "Al-Ajmi", ar: "العجمي" },
  { en: "Al-Rashidi", ar: "الرشيدي" },
  { en: "Al-Sharari", ar: "الشراري" },
  { en: "Al-Bakr", ar: "البكر" },
  { en: "Al-Fahad", ar: "الفهد" },
  { en: "Al-Khatib", ar: "الخطيب" },
  { en: "Al-Shenawy", ar: "الشناوي" },
  { en: "Khan", ar: "خان" },
  { en: "Patel", ar: "باتيل" },
  { en: "Diallo", ar: "ديالو" },
  { en: "Al-Amoudi", ar: "العمودي" },
];

// ------------------------------------------------------------- countries
// City rows always belong to their parent country row.

export const COUNTRIES: Country[] = [
  {
    en: "Saudi Arabia", ar: "المملكة العربية السعودية", code: "SA", alpha3: "SAU", phone: "+966", currency: "SAR", timezone: "Asia/Riyadh",
    natM: { en: "Saudi", ar: "سعودي" }, natF: { en: "Saudi", ar: "سعودية" },
    cities: [
      { en: "Riyadh", ar: "الرياض", lat: 24.7136, lng: 46.6753 },
      { en: "Jeddah", ar: "جدة", lat: 21.4858, lng: 39.1925 },
      { en: "Dammam", ar: "الدمام", lat: 26.4207, lng: 50.0888 },
      { en: "Mecca", ar: "مكة المكرمة", lat: 21.3891, lng: 39.8579 },
      { en: "Medina", ar: "المدينة المنورة", lat: 24.5247, lng: 39.5692 },
      { en: "Khobar", ar: "الخبر", lat: 26.2172, lng: 50.1971 },
      { en: "Abha", ar: "أبها", lat: 18.2465, lng: 42.5117 },
      { en: "Tabuk", ar: "تبوك", lat: 28.3838, lng: 36.555 },
      { en: "Jubail", ar: "الجبيل", lat: 27.0, lng: 49.65 },
      { en: "Yanbu", ar: "ينبع", lat: 24.09, lng: 38.06 },
    ],
  },
  {
    en: "Egypt", ar: "مصر", code: "EG", alpha3: "EGY", phone: "+20", currency: "EGP", timezone: "Africa/Cairo",
    natM: { en: "Egyptian", ar: "مصري" }, natF: { en: "Egyptian", ar: "مصرية" },
    cities: [
      { en: "Cairo", ar: "القاهرة", lat: 30.0444, lng: 31.2357 },
      { en: "Alexandria", ar: "الإسكندرية", lat: 31.2001, lng: 29.9187 },
      { en: "Giza", ar: "الجيزة", lat: 30.0131, lng: 31.2089 },
      { en: "Luxor", ar: "الأقصر", lat: 25.6872, lng: 32.6396 },
      { en: "Aswan", ar: "أسوان", lat: 24.0889, lng: 32.8998 },
      { en: "Port Said", ar: "بورسعيد", lat: 31.2653, lng: 32.3019 },
      { en: "Tanta", ar: "طنطا", lat: 30.7865, lng: 31.0004 },
      { en: "Mansoura", ar: "المنصورة", lat: 31.0379, lng: 31.3815 },
      { en: "Assiut", ar: "أسيوط", lat: 27.18, lng: 31.18 },
      { en: "Suez", ar: "السويس", lat: 29.97, lng: 32.55 },
    ],
  },
  {
    en: "United Arab Emirates", ar: "الإمارات العربية المتحدة", code: "AE", alpha3: "ARE", phone: "+971", currency: "AED", timezone: "Asia/Dubai",
    natM: { en: "Emirati", ar: "إماراتي" }, natF: { en: "Emirati", ar: "إماراتية" },
    cities: [
      { en: "Dubai", ar: "دبي", lat: 25.2048, lng: 55.2708 },
      { en: "Abu Dhabi", ar: "أبوظبي", lat: 24.4539, lng: 54.3773 },
      { en: "Sharjah", ar: "الشارقة", lat: 25.3463, lng: 55.4209 },
      { en: "Ajman", ar: "عجمان", lat: 25.4052, lng: 55.5136 },
      { en: "Fujairah", ar: "الفجيرة", lat: 25.12, lng: 56.34 },
      { en: "Ras Al Khaimah", ar: "رأس الخيمة", lat: 25.67, lng: 55.97 },
    ],
  },
  {
    en: "Jordan", ar: "الأردن", code: "JO", alpha3: "JOR", phone: "+962", currency: "JOD", timezone: "Asia/Amman",
    natM: { en: "Jordanian", ar: "أردني" }, natF: { en: "Jordanian", ar: "أردنية" },
    cities: [
      { en: "Amman", ar: "عمّان", lat: 31.9539, lng: 35.9106 },
      { en: "Zarqa", ar: "الزرقاء", lat: 32.0892, lng: 36.0942 },
      { en: "Irbid", ar: "إربد", lat: 32.5556, lng: 35.85 },
      { en: "Aqaba", ar: "العقبة", lat: 29.5321, lng: 35.0063 },
      { en: "Madaba", ar: "مادبا", lat: 31.72, lng: 35.79 },
    ],
  },
  {
    en: "Morocco", ar: "المغرب", code: "MA", alpha3: "MAR", phone: "+212", currency: "MAD", timezone: "Africa/Casablanca",
    natM: { en: "Moroccan", ar: "مغربي" }, natF: { en: "Moroccan", ar: "مغربية" },
    cities: [
      { en: "Casablanca", ar: "الدار البيضاء", lat: 33.5731, lng: -7.5898 },
      { en: "Rabat", ar: "الرباط", lat: 34.0209, lng: -6.8416 },
      { en: "Marrakech", ar: "مراكش", lat: 31.6295, lng: -7.9811 },
      { en: "Fes", ar: "فاس", lat: 34.0181, lng: -5.0078 },
      { en: "Tangier", ar: "طنجة", lat: 35.78, lng: -5.81 },
      { en: "Agadir", ar: "أكادير", lat: 30.43, lng: -9.6 },
    ],
  },
  {
    en: "Kuwait", ar: "الكويت", code: "KW", alpha3: "KWT", phone: "+965", currency: "KWD", timezone: "Asia/Kuwait",
    natM: { en: "Kuwaiti", ar: "كويتي" }, natF: { en: "Kuwaiti", ar: "كويتية" },
    cities: [
      { en: "Kuwait City", ar: "مدينة الكويت", lat: 29.3759, lng: 47.9774 },
      { en: "Hawalli", ar: "حولي", lat: 29.3219, lng: 48.0279 },
      { en: "Ahmadi", ar: "الأحمدي", lat: 29.0769, lng: 48.0839 },
      { en: "Farwaniya", ar: "الفروانية", lat: 29.28, lng: 47.95 },
    ],
  },
  {
    en: "Qatar", ar: "قطر", code: "QA", alpha3: "QAT", phone: "+974", currency: "QAR", timezone: "Asia/Qatar",
    natM: { en: "Qatari", ar: "قطري" }, natF: { en: "Qatari", ar: "قطرية" },
    cities: [
      { en: "Doha", ar: "الدوحة", lat: 25.2854, lng: 51.531 },
      { en: "Al Rayyan", ar: "الريان", lat: 25.2528, lng: 51.434 },
      { en: "Al Wakrah", ar: "الوكرة", lat: 25.1718, lng: 51.614 },
      { en: "Al Khor", ar: "الخور", lat: 25.68, lng: 51.5 },
    ],
  },
  {
    en: "Bahrain", ar: "البحرين", code: "BH", alpha3: "BHR", phone: "+973", currency: "BHD", timezone: "Asia/Bahrain",
    natM: { en: "Bahraini", ar: "بحريني" }, natF: { en: "Bahraini", ar: "بحرينية" },
    cities: [
      { en: "Manama", ar: "المنامة", lat: 26.2235, lng: 50.5876 },
      { en: "Riffa", ar: "الرفاع", lat: 26.13, lng: 50.555 },
      { en: "Muharraq", ar: "المحرق", lat: 26.25, lng: 50.6167 },
      { en: "Isa Town", ar: "مدينة عيسى", lat: 26.17, lng: 50.55 },
    ],
  },
  {
    en: "Oman", ar: "عُمان", code: "OM", alpha3: "OMN", phone: "+968", currency: "OMR", timezone: "Asia/Muscat",
    natM: { en: "Omani", ar: "عُماني" }, natF: { en: "Omani", ar: "عُمانية" },
    cities: [
      { en: "Muscat", ar: "مسقط", lat: 23.588, lng: 58.3829 },
      { en: "Salalah", ar: "صلالة", lat: 17.0151, lng: 54.0924 },
      { en: "Sohar", ar: "صحار", lat: 24.3464, lng: 56.7071 },
      { en: "Nizwa", ar: "نزوى", lat: 22.93, lng: 57.53 },
    ],
  },
  {
    en: "Tunisia", ar: "تونس", code: "TN", alpha3: "TUN", phone: "+216", currency: "TND", timezone: "Africa/Tunis",
    natM: { en: "Tunisian", ar: "تونسي" }, natF: { en: "Tunisian", ar: "تونسية" },
    cities: [
      { en: "Tunis", ar: "تونس", lat: 36.8065, lng: 10.1815 },
      { en: "Sfax", ar: "صفاقس", lat: 34.7478, lng: 10.766 },
      { en: "Sousse", ar: "سوسة", lat: 35.8256, lng: 10.6412 },
      { en: "Gabes", ar: "قابس", lat: 33.88, lng: 10.1 },
    ],
  },
  {
    en: "Algeria", ar: "الجزائر", code: "DZ", alpha3: "DZA", phone: "+213", currency: "DZD", timezone: "Africa/Algiers",
    natM: { en: "Algerian", ar: "جزائري" }, natF: { en: "Algerian", ar: "جزائرية" },
    cities: [
      { en: "Algiers", ar: "الجزائر", lat: 36.7538, lng: 3.0588 },
      { en: "Oran", ar: "وهران", lat: 35.6969, lng: -0.6331 },
      { en: "Constantine", ar: "قسنطينة", lat: 36.365, lng: 6.6147 },
      { en: "Annaba", ar: "عنابة", lat: 36.9, lng: 7.77 },
    ],
  },
  {
    en: "Lebanon", ar: "لبنان", code: "LB", alpha3: "LBN", phone: "+961", currency: "LBP", timezone: "Asia/Beirut",
    natM: { en: "Lebanese", ar: "لبناني" }, natF: { en: "Lebanese", ar: "لبنانية" },
    cities: [
      { en: "Beirut", ar: "بيروت", lat: 33.8938, lng: 35.5018 },
      { en: "Tripoli", ar: "طرابلس", lat: 34.4346, lng: 35.8362 },
      { en: "Sidon", ar: "صيدا", lat: 33.5615, lng: 35.3758 },
      { en: "Zahle", ar: "زحلة", lat: 33.85, lng: 35.9 },
    ],
  },
  {
    en: "Turkey", ar: "تركيا", code: "TR", alpha3: "TUR", phone: "+90", currency: "TRY", timezone: "Europe/Istanbul",
    natM: { en: "Turkish", ar: "تركي" }, natF: { en: "Turkish", ar: "تركية" },
    cities: [
      { en: "Istanbul", ar: "إسطنبول", lat: 41.0082, lng: 28.9784 },
      { en: "Ankara", ar: "أنقرة", lat: 39.9334, lng: 32.8597 },
      { en: "Izmir", ar: "إزمير", lat: 38.4237, lng: 27.1428 },
      { en: "Antalya", ar: "أنطاليا", lat: 36.8841, lng: 30.7056 },
    ],
  },
  {
    en: "Pakistan", ar: "باكستان", code: "PK", alpha3: "PAK", phone: "+92", currency: "PKR", timezone: "Asia/Karachi",
    natM: { en: "Pakistani", ar: "باكستاني" }, natF: { en: "Pakistani", ar: "باكستانية" },
    cities: [
      { en: "Karachi", ar: "كراتشي", lat: 24.8607, lng: 67.0011 },
      { en: "Lahore", ar: "لاهور", lat: 31.5204, lng: 74.3587 },
      { en: "Islamabad", ar: "إسلام آباد", lat: 33.6844, lng: 73.0479 },
      { en: "Faisalabad", ar: "فيصل آباد", lat: 31.4187, lng: 73.0791 },
    ],
  },
  {
    en: "India", ar: "الهند", code: "IN", alpha3: "IND", phone: "+91", currency: "INR", timezone: "Asia/Kolkata",
    natM: { en: "Indian", ar: "هندي" }, natF: { en: "Indian", ar: "هندية" },
    cities: [
      { en: "Mumbai", ar: "مومباي", lat: 19.076, lng: 72.8777 },
      { en: "Delhi", ar: "دلهي", lat: 28.7041, lng: 77.1025 },
      { en: "Hyderabad", ar: "حيدر آباد", lat: 17.385, lng: 78.4867 },
      { en: "Bengaluru", ar: "بنغالور", lat: 12.9716, lng: 77.5946 },
    ],
  },
  {
    en: "Philippines", ar: "الفلبين", code: "PH", alpha3: "PHL", phone: "+63", currency: "PHP", timezone: "Asia/Manila",
    natM: { en: "Filipino", ar: "فلبيني" }, natF: { en: "Filipino", ar: "فلبينية" },
    cities: [
      { en: "Manila", ar: "مانيلا", lat: 14.5995, lng: 120.9842 },
      { en: "Cebu", ar: "سيبو", lat: 10.3157, lng: 123.8854 },
      { en: "Davao", ar: "دافاو", lat: 7.1907, lng: 125.4553 },
    ],
  },
];

const STREETS: Street[] = [
  { en: "King Fahd Road", ar: "طريق الملك فهد" },
  { en: "Olaya Street", ar: "شارع العليا" },
  { en: "Prince Sultan Street", ar: "شارع الأمير سلطان" },
  { en: "Tahrir Square", ar: "ميدان التحرير" },
  { en: "Corniche Road", ar: "طريق الكورنيش" },
  { en: "University Street", ar: "شارع الجامعة" },
  { en: "Airport Road", ar: "طريق المطار" },
  { en: "Palm Avenue", ar: "جادة النخيل" },
  { en: "King Abdullah Road", ar: "طريق الملك عبدالله" },
  { en: "Prince Mohammed Bin Salman Road", ar: "طريق الأمير محمد بن سلمان" },
  { en: "Nile Corniche", ar: "كورنيش النيل" },
  { en: "Sheikh Zayed Road", ar: "شارع الشيخ زايد" },
  { en: "Gulf Street", ar: "شارع الخليج" },
  { en: "Industrial City Road", ar: "طريق المدينة الصناعية" },
  { en: "Ring Road", ar: "الطريق الدائري" },
  { en: "Palestine Street", ar: "شارع فلسطين" },
  { en: "King Salman Road", ar: "طريق الملك سلمان" },
  { en: "Prince Turki Road", ar: "طريق الأمير تركي" },
  { en: "Makkah Road", ar: "طريق مكة" },
  { en: "Northern Ring", ar: "الدائري الشمالي" },
  { en: "Tahlia Street", ar: "شارع التحلية" },
  { en: "Hira Street", ar: "شارع حراء" },
  { en: "Khobar Corniche", ar: "كورنيش الخبر" },
  { en: "Lusail Street", ar: "شارع لوسيل" },
];

const JOBS: JobTitle[] = [
  { en: "Software Engineer", ar: "مهندس برمجيات" },
  { en: "QA Engineer", ar: "مهندس ضمان الجودة" },
  { en: "Teacher", ar: "معلم" },
  { en: "Doctor", ar: "طبيب" },
  { en: "Nurse", ar: "ممرض" },
  { en: "Accountant", ar: "محاسب" },
  { en: "Sales Representative", ar: "مندوب مبيعات" },
  { en: "Customer Support Agent", ar: "موظف خدمة عملاء" },
  { en: "Driver", ar: "سائق" },
  { en: "Project Manager", ar: "مدير مشروع" },
  { en: "Designer", ar: "مصمم" },
  { en: "Pharmacist", ar: "صيدلي" },
  { en: "Bank Clerk", ar: "موظف بنك" },
  { en: "HR Specialist", ar: "أخصائي موارد بشرية" },
  { en: "Data Analyst", ar: "محلل بيانات" },
  { en: "Dentist", ar: "طبيب أسنان" },
  { en: "Civil Engineer", ar: "مهندس مدني" },
  { en: "Electrician", ar: "كهربائي" },
  { en: "Plumber", ar: "سباك" },
  { en: "Chef", ar: "طباخ" },
  { en: "Waiter", ar: "نادل" },
  { en: "Security Guard", ar: "حارس أمن" },
  { en: "Librarian", ar: "أمين مكتبة" },
  { en: "Journalist", ar: "صحفي" },
  { en: "Pilot", ar: "طيار" },
  { en: "Mechanic", ar: "ميكانيكي" },
  { en: "Tailor", ar: "خياط" },
  { en: "Baker", ar: "خباز" },
  { en: "Barber", ar: "حلاق" },
  { en: "Real Estate Agent", ar: "وسيط عقاري" },
  { en: "DevOps Engineer", ar: "مهندس ديف أوبس" },
  { en: "Mobile Developer", ar: "مطور تطبيقات" },
  { en: "Business Analyst", ar: "محلل أعمال" },
  { en: "Marketing Specialist", ar: "أخصائي تسويق" },
  { en: "Logistics Coordinator", ar: "منسق لوجستيات" },
  { en: "Procurement Officer", ar: "موظف مشتريات" },
  { en: "Receptionist", ar: "موظف استقبال" },
  { en: "Translator", ar: "مترجم" },
  { en: "Video Editor", ar: "محرر فيديو" },
  { en: "Social Media Manager", ar: "مدير تواصل اجتماعي" },
  { en: "Safety Officer", ar: "مسؤول سلامة" },
  { en: "Warehouse Keeper", ar: "أمين مستودع" },
];

const COMPANIES: Company[] = [
  { en: "Al Rajhi Bank", ar: "مصرف الراجحي" },
  { en: "Saudi Telecom (stc)", ar: "الاتصالات السعودية" },
  { en: "SABIC", ar: "سابك" },
  { en: "Aramco", ar: "أرامكو" },
  { en: "Orange Egypt", ar: "أورانج مصر" },
  { en: "Noor Tech Solutions", ar: "حلول نور التقنية" },
  { en: "Delta Trading Co.", ar: "شركة الدلتا للتجارة" },
  { en: "Future Care Hospitals", ar: "مستشفيات المستقبل للرعاية" },
  { en: "Gulf Logistics", ar: "الخليج للخدمات اللوجستية" },
  { en: "Cairo Foods", ar: "القاهرة للأغذية" },
  { en: "Almarai", ar: "المراعي" },
  { en: "Mobily", ar: "موبايلي" },
  { en: "Zain", ar: "زين" },
  { en: "Carrefour", ar: "كارفور" },
  { en: "Panda", ar: "بنده" },
  { en: "Extra", ar: "إكسترا" },
  { en: "Albaik", ar: "البيك" },
  { en: "Jarir", ar: "جرير" },
  { en: "Nahdi", ar: "النهدي" },
  { en: "Al Othaim", ar: "العثيم" },
  { en: "Lulu", ar: "لولو" },
  { en: "Noon", ar: "نون" },
  { en: "STC Pay", ar: "إس تي سي باي" },
  { en: "HungerStation", ar: "هنقرستيشن" },
  { en: "Jahez", ar: "جاهز" },
  { en: "Sary", ar: "ساري" },
  { en: "Tamara", ar: "تمارا" },
  { en: "Tabby", ar: "تابي" },
  { en: "NEOM", ar: "نيوم" },
  { en: "Elm", ar: "عِلم" },
  { en: "Tawuniya", ar: "التعاونية" },
  { en: "Red Sea Global", ar: "البحر الأحمر الدولية" },
];

const LOREM_EN = [
  "The quick brown fox jumps over the lazy dog while the test suite runs in the background.",
  "Every booking flow starts with a clean session, valid credentials and a predictable test dataset.",
  "The dashboard loads the latest reservations, filters them by status and highlights overdue items.",
  "A confirmation email is sent after payment, containing the booking reference and a tracking link.",
  "Search results are paginated, sortable by date and resilient to slow network conditions.",
  "The admin panel exports daily reports and archives attachments older than ninety days.",
  "Validation errors appear next to the field, announce themselves to screen readers and keep focus.",
  "Caching keeps the homepage fast, while personalized blocks always render fresh data.",
  "Two-factor codes expire after five minutes and a new one can be requested anytime.",
  "Refunds return to the original card within five business days of approval.",
  "The driver receives the pickup address only after accepting the trip.",
  "Shift handovers list open tickets, pending deliveries and on-call contacts.",
  "Delivery OTPs expire after ten minutes for security.",
  "Managers approve leave requests within two working days.",
];

const LOREM_AR = [
  "يثب الثعلب البني السريع فوق الكلب الكسول أثناء تشغيل مجموعة الاختبارات في الخلفية.",
  "تبدأ كل رحلة حجز بجلسة نظيفة وبيانات اعتماد صالحة ومجموعة بيانات اختبار متوقعة.",
  "تحمّل لوحة التحكم أحدث الحجوزات وتصفّيها حسب الحالة وتُبرز العناصر المتأخرة.",
  "تُرسل رسالة تأكيد بالبريد بعد الدفع وتتضمن مرجع الحجز ورابط التتبع.",
  "نتائج البحث مقسّمة على صفحات وقابلة للفرز حسب التاريخ وتتحمل بطء الشبكة.",
  "تصدّر لوحة الإدارة تقارير يومية وتؤرشف المرفقات الأقدم من تسعين يومًا.",
  "تظهر أخطاء التحقق بجوار الحقل وتُعلن لقارئات الشاشة وتحافظ على التركيز.",
  "يحافظ التخزين المؤقت على سرعة الصفحة الرئيسية بينما تُعرض الكتل المخصصة ببيانات محدثة.",
  "تنتهي صلاحية رموز التحقق بخطوتين بعد خمس دقائق ويمكن طلب رمز جديد في أي وقت.",
  "تعود الاستردادات للبطاقة الأصلية خلال خمسة أيام عمل من الاعتماد.",
  "يستلم السائق عنوان الاستلام فقط بعد قبول الرحلة.",
  "يتضمن تسليم الورديات التذاكر المفتوحة والتوصيلات المعلقة وجهات المناوبة.",
  "تنتهي صلاحية رموز التسليم بعد عشر دقائق لأسباب أمنية.",
  "يعتمد المديرون طلبات الإجازة خلال يومي عمل.",
];

const EMAIL_DOMAINS = ["example.com", "example.org", "test.mail", "mail.test", "demo.test", "example.net", "mail.example"];

// ------------------------------------------------------------------ models

export interface Person {
  id: string;
  first: PersonName;
  last: FamilyName;
  fullEn: string;
  fullAr: string;
  gender: Gender;
}

export interface Place {
  id: string;
  country: Country;
  city: City;
  street: Street;
  building: string;
  postal: string;
  addressEn: string;
  addressAr: string;
}

export interface Profile {
  id: string;
  person: Person;
  place: Place;
  title: Title;
  job: JobTitle;
  company: Company;
  email: string;
  username: string;
  phone: string;
  birthdate: string; // ISO YYYY-MM-DD (locale-neutral, Robot-safe)
  nationalId: string;
}

let seq = 0;
function nid(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}${seq.toString(36)}${int(100, 999).toString(36)}`;
}

// -------------------------------------------------------------- generators

export function generatePerson(gender: Gender | "any" = "any"): Person {
  const pool = gender === "m" ? MALE_FIRST : gender === "f" ? FEMALE_FIRST : [...MALE_FIRST, ...FEMALE_FIRST];
  const first = pick(pool);
  const last = pick(LAST_NAMES);
  return {
    id: nid("per"),
    first,
    last,
    fullEn: `${first.en} ${last.en}`,
    fullAr: `${first.ar} ${last.ar}`,
    gender: first.gender,
  };
}

export function generatePlace(countryCode?: string): Place {
  const country = countryCode ? COUNTRIES.find((c) => c.code === countryCode) ?? pick(COUNTRIES) : pick(COUNTRIES);
  const city = pick(country.cities);
  const street = pick(STREETS);
  const building = `${int(1, 120)}`;
  const postal = String(int(10000, 99999));
  return {
    id: nid("plc"),
    country,
    city,
    street,
    building,
    postal,
    addressEn: `${building} ${street.en}, ${city.en}, ${country.en} ${postal}`,
    addressAr: `${street.ar} ${building}، ${city.ar}، ${country.ar} ${postal}`,
  };
}

export function generateEmail(firstEn: string, lastEn: string): string {
  const f = latin(firstEn) || "user";
  const l = latin(lastEn) || "test";
  const sep = pick([".", ".", "_", ""]);
  const num = R() < 0.6 ? String(int(1, 999)) : "";
  return `${f}${sep}${l}${num}@${pick(EMAIL_DOMAINS)}`;
}

export function generateUsername(firstEn: string, lastEn: string): string {
  const f = latin(firstEn) || "user";
  const l = latin(lastEn) || "test";
  return `${f}.${l}${R() < 0.5 ? int(1, 99) : ""}`.toLowerCase();
}

/** National-style mobile number that always matches the country's dial code. */
export function generatePhone(country: Country): string {
  switch (country.code) {
    case "SA": return `+966 5${int(0, 9)} ${int(100, 999)} ${int(1000, 9999)}`; // 5x xxx xxxx
    case "EG": return `+20 1${pick(["0", "1", "2", "5"])} ${int(100, 999)} ${int(1000, 9999)}`;
    case "AE": return `+971 5${pick(["0", "2", "5", "6"])} ${int(100, 999)} ${int(1000, 9999)}`;
    case "JO": return `+962 7${pick(["7", "8", "9"])} ${int(100, 999)} ${int(1000, 9999)}`;
    case "KW": return `+965 ${pick(["5", "6", "9"])}${int(10, 99)}${int(100, 999)}${int(0, 9)}`;
    case "TR": return `+90 5${pick(["3", "4", "5"])}${int(10, 99)} ${int(100, 999)} ${int(10, 99)}${int(10, 99)}`;
    case "PK": return `+92 3${pick(["0", "1", "2", "4"])}${int(10, 99)} ${int(1000, 9999)}${int(0, 9)}${int(0, 9)}`;
    case "IN": return `+91 ${pick(["7", "8", "9"])}${int(10, 99)}${int(100, 999)} ${int(100, 999)}${int(0, 9)}`;
    case "PH": return `+63 9${pick(["1", "2", "3", "5"])}${int(10, 99)} ${int(100, 999)} ${int(100, 999)}`;
    default: return `${country.phone} ${int(100, 999)} ${int(100, 999)} ${int(1000, 9999)}`;
  }
}

/** Fixed-line with area flavour where common, else generic. */
export function generateLandline(country: Country): string {
  const area: Record<string, string> = { SA: "011", EG: "02", AE: "04", JO: "06", KW: "02" };
  const a = area[country.code] ?? `0${int(1, 9)}`;
  return `${country.phone} ${a} ${int(100, 999)} ${int(1000, 9999)}`;
}

export function generateNationalId(countryCode?: string): string {
  const code = countryCode ?? pick(COUNTRIES).code;
  if (code === "SA") return `${pick(["1", "2"])}${String(int(0, 999999999)).padStart(9, "0")}`; // 10 digits
  if (code === "EG") {
    // 14 digits: century + YYMMDD + gov(01-35) + serial(4) + check
    const year = int(1960, 2008);
    const yy = String(year).slice(-2);
    const mm = String(int(1, 12)).padStart(2, "0");
    const dd = String(int(1, 28)).padStart(2, "0");
    return `2${yy}${mm}${dd}${String(int(1, 35)).padStart(2, "0")}${String(int(1000, 9999))}${int(0, 9)}`;
  }
  return String(int(1000000000, 2147483647));
}

export function generateIban(countryCode?: string): string {
  const code = countryCode ?? pick(["SA", "EG", "AE", "JO"] as const) as string;
  const digits = (n: number) => Array.from({ length: n }, () => int(0, 9)).join("");
  const check = digits(2);
  const grp = (n: number) => digits(n);
  // Illustrative (not real bank-validated) IBANs with correct country prefix + length flavour.
  if (code === "SA") return `SA${check} 8000 0000 6080 ${grp(4)} ${grp(4)}`; // 24 chars
  if (code === "EG") return `EG${check} 0019 0005 0000 ${grp(4)} ${grp(4)} ${grp(5)}`; // 29 chars
  if (code === "AE") return `AE${check} 0331 ${grp(4)} ${grp(4)} ${grp(4)} ${grp(3)}`; // 23 chars
  return `${code}${check} ${grp(4)} ${grp(4)} ${grp(4)} ${grp(4)}`;
}

export function generateProfile(countryCode?: string, gender: Gender | "any" = "any"): Profile {
  const person = generatePerson(gender);
  const place = generatePlace(countryCode);
  return {
    id: nid("prf"),
    person,
    place,
    title: generateTitle(person.gender),
    job: pick(JOBS),
    company: pick(COMPANIES),
    email: generateEmail(person.first.en, person.last.en),
    username: generateUsername(person.first.en, person.last.en),
    phone: generatePhone(place.country),
    birthdate: randomBirthdateISO(18, 65),
    nationalId: generateNationalId(place.country.code),
  };
}

// ---------------------------------------------------------------- numbers

export function generateInt(min = 0, max = 100, pad = 0): string {
  const v = int(min, max);
  return pad > 0 ? String(v).padStart(pad, "0") : String(v);
}

export function generateDecimal(min = 0, max = 1000, decimals = 2): string {
  const v = min + R() * (max - min);
  return v.toFixed(decimals);
}

export function generatePercent(decimals = 1): string {
  return `${(R() * 100).toFixed(decimals)}%`;
}

export function generateCurrency(amountMax = 10000, country?: Country): { en: string; ar: string } {
  const c = country ?? pick(COUNTRIES);
  const v = R() * amountMax + 1;
  return { en: `${moneyFmt(v)} ${c.currency}`, ar: moneyAr(v, c.currency) };
}

/** Grouped 2-decimal money formatting, identical shape for every value. */
export function moneyFmt(v: number): string {
  return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function moneyAr(v: number, currency: string): string {
  return `${toArabicDigits(moneyFmt(v))} ${arabicCurrency(currency)}`;
}

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
export function toArabicDigits(s: string | number): string {
  return String(s).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}
export function toWesternDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** Arabic currency symbol for display (ر.س, ج.م, …). */
export function arabicCurrency(code: string): string {
  const m: Record<string, string> = {
    SAR: "ر.س", EGP: "ج.م", AED: "د.إ", JOD: "د.أ", MAD: "د.م.",
    KWD: "د.ك", QAR: "ر.ق", BHD: "د.ب", OMR: "ر.ع.", TND: "د.ت", DZD: "د.ج", LBP: "ل.ل",
    TRY: "ل.ت", PKR: "ر.ب", INR: "ر.هـ", PHP: "بيسو",
  };
  return m[code] ?? code;
}

// ---------------------------------------------------------------- strings

const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const HEX = "0123456789abcdef";

export function generateAlphaNumeric(length = 8, prefix = "", suffix = ""): string {
  let s = "";
  for (let i = 0; i < length; i++) s += ALNUM[int(0, ALNUM.length - 1)];
  return `${prefix}${s}${suffix}`;
}

export function generateHex(length = 8): string {
  let s = "";
  for (let i = 0; i < length; i++) s += HEX[int(0, HEX.length - 1)];
  return s;
}

export function generateUuid(): string {
  const h = (n: number) => generateHex(n);
  return `${h(8)}-${h(4)}-4${h(3)}-${pick(["8", "9", "a", "b"])}${h(3)}-${h(12)}`;
}

export function generateOtp(length: 4 | 6 | 8 = 6): string {
  return Array.from({ length }, () => int(0, 9)).join("");
}

export function generatePassword(length = 12, symbols = true): string {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789"];
  if (symbols) sets.push("!@#$%^&*-_+=");
  let pw = sets.map((s) => s[int(0, s.length - 1)]).join("");
  const all = sets.join("");
  while (pw.length < length) pw += all[int(0, all.length - 1)];
  return pw.split("").sort(() => R() - 0.5).join("").slice(0, length);
}

export function generateSlug(words = 3): string {
  const dict = ["login", "order", "invoice", "user", "booking", "payment", "report", "session", "audit", "portal", "checkout", "profile"];
  return pickMany(dict, words).join("-") + `-${int(10, 99)}`;
}

export function generateLicensePlate(countryCode?: string): string {
  const code = countryCode ?? pick(COUNTRIES).code;
  if (code === "SA") return `${arabicLetters(3)} ${int(1000, 9999)}`.trim();
  if (code === "EG") return `${int(100, 999)} ${arabicLetters(3)}`.trim();
  return `${generateAlpha(3).toUpperCase()}-${int(1000, 9999)}`;
}

const AR_LETTERS = "أبجدهوزحطكلمنسعفصقرشت";
function arabicLetters(n: number): string {
  return Array.from({ length: n }, () => AR_LETTERS[int(0, AR_LETTERS.length - 1)]).join(" ");
}
function generateAlpha(n: number): string {
  return Array.from({ length: n }, () => "abcdefghijklmnopqrstuvwxyz"[int(0, 25)]).join("");
}

// ------------------------------------------------------------------ dates

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatDate(d: Date, format: "iso" | "dmy" | "mdy" | "robot" | "stamp" = "iso", mode: LocaleMode = "en"): string {
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const hh = pad2(d.getHours());
  const mm = pad2(d.getMinutes());
  const ss = pad2(d.getSeconds());
  let s: string;
  switch (format) {
    case "dmy": s = `${day}/${m}/${y}`; break;
    case "mdy": s = `${m}/${day}/${y}`; break;
    case "robot": s = `${y}-${m}-${day} ${hh}:${mm}:${ss}`; break;
    case "stamp": s = `${y}${m}${day}_${hh}${mm}${ss}`; break;
    default: s = `${y}-${m}-${day}`; break;
  }
  return mode === "ar" ? toArabicDigits(s) : s;
}

export function randomDateBetween(from: Date, to: Date): Date {
  const t = from.getTime() + R() * (to.getTime() - from.getTime());
  return new Date(t);
}

export function randomBirthdateISO(minAge = 18, maxAge = 65): string {
  const now = new Date();
  const from = new Date(now.getFullYear() - maxAge, now.getMonth(), now.getDate());
  const to = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
  return toISO(randomDateBetween(from, to));
}

export function randomPastISO(daysBack = 365): string {
  const now = new Date();
  return toISO(randomDateBetween(new Date(now.getTime() - daysBack * 86400000), now));
}

export function randomFutureISO(daysAhead = 365): string {
  const now = new Date();
  return toISO(randomDateBetween(now, new Date(now.getTime() + daysAhead * 86400000)));
}

// ------------------------------------------------------------------- text

export function generateSentence(mode: LocaleMode = "en"): Paired {
  const i = int(0, LOREM_EN.length - 1);
  return { en: LOREM_EN[i], ar: LOREM_AR[i] };
}

export function generateParagraph(sentences = 3, mode: LocaleMode = "en"): Paired {
  void mode;
  const idx = pickMany(LOREM_EN.map((_, i) => i), Math.min(sentences, LOREM_EN.length));
  return { en: idx.map((i) => LOREM_EN[i]).join(" "), ar: idx.map((i) => LOREM_AR[i]).join(" ") };
}

const WORDS_EN = ["booking", "invoice", "payment", "session", "portal", "report", "audit", "order", "profile", "checkout", "refund", "shipment", "ticket", "coupon", "wallet", "subscription", "warranty", "discount", "delivery", "return", "exchange", "support", "dashboard", "notification"];
const WORDS_AR = ["حجز", "فاتورة", "دفع", "جلسة", "بوابة", "تقرير", "تدقيق", "طلب", "ملف", "سداد", "استرداد", "شحنة", "تذكرة", "قسيمة", "محفظة", "اشتراك", "ضمان", "خصم", "توصيل", "إرجاع", "استبدال", "دعم", "لوحة", "إشعار"];

export function generateWords(n = 5): Paired {
  const idx = pickMany(WORDS_EN.map((_, i) => i), Math.min(n, WORDS_EN.length));
  return { en: idx.map((i) => WORDS_EN[i]).join(" "), ar: idx.map((i) => WORDS_AR[i]).join(" ") };
}

// --------------------------------------------------------------- exporting

export type ExportFormat = "plain" | "robot" | "json" | "csv";

export function profileRows(p: Profile): { key: string; en: string; ar: string }[] {
  const nat = p.person.gender === "f" ? p.place.country.natF : p.place.country.natM;
  return [
    { key: "FULL_NAME", en: p.person.fullEn, ar: p.person.fullAr },
    { key: "TITLE", en: p.title.en, ar: p.title.ar },
    { key: "FIRST_NAME", en: p.person.first.en, ar: p.person.first.ar },
    { key: "LAST_NAME", en: p.person.last.en, ar: p.person.last.ar },
    { key: "EMAIL", en: p.email, ar: p.email },
    { key: "USERNAME", en: p.username, ar: p.username },
    { key: "PHONE", en: p.phone, ar: p.phone },
    { key: "BIRTHDATE", en: p.birthdate, ar: toArabicDigits(p.birthdate) },
    { key: "NATIONAL_ID", en: p.nationalId, ar: toArabicDigits(p.nationalId) },
    { key: "NATIONALITY", en: nat.en, ar: nat.ar },
    { key: "COUNTRY", en: p.place.country.en, ar: p.place.country.ar },
    { key: "CITY", en: p.place.city.en, ar: p.place.city.ar },
    { key: "ADDRESS", en: p.place.addressEn, ar: p.place.addressAr },
    { key: "JOB", en: p.job.en, ar: p.job.ar },
    { key: "COMPANY", en: p.company.en, ar: p.company.ar },
  ];
}

export type RobotVarKind = "$" | "@" | "&";

export function sanitizeRobotName(key: string): string {
  let v = String(key ?? "").trim().replace(/[^A-Za-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase();
  if (!v) v = "FIELD";
  if (/^[0-9]/.test(v)) v = `FIELD_${v}`;
  return v.slice(0, 64) || "FIELD";
}

export function toRobotVar(key: string, en: string, ar: string, mode: LocaleMode, sep = " / ", kind: RobotVarKind = "$"): string {
  const name = sanitizeRobotName(key);
  const flat = (s: string): string => String(s ?? "").replace(/\s*\n+\s*/g, " ").trim();
  const enV = flat(en);
  const arV = flat(ar);
  if (kind === "@") {
    if (mode === "pair" && enV !== arV) return `@{${name}}    ${enV}    ${arV}`;
    const v = mode === "ar" ? arV : mode === "pair" ? (enV === arV ? enV : `${enV}${sep}${arV}`) : enV;
    return `@{${name}}    ${v}`;
  }
  if (kind === "&") {
    if (mode === "pair" && enV !== arV) return `&{${name}}    en=${enV}    ar=${arV}`;
    const v = mode === "ar" ? arV : enV;
    return `&{${name}}    value=${v}`;
  }
  const v = mode === "ar" ? arV : mode === "pair" ? (enV === arV ? enV : `${enV}${sep}${arV}`) : enV;
  return `\${${name}}    ${v}`;
}

export function toRobotVars(rows: { key: string; en: string; ar: string }[], mode: LocaleMode, sep = " / ", kind: RobotVarKind = "$"): string {
  return rows
    .map((r) => toRobotVar(r.key, r.en, r.ar, mode, sep, kind))
    .join("\n");
}

export interface ExportRow { field: string; en: string; ar: string; value: string }

/** Same record set as the JSON export, rendered as an importable Python literal. */
export function toPythonDict(rows: ExportRow[]): string {
  if (!rows.length) return "DATA = []";
  const esc = (s: string): string =>
    s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
  const body = rows
    .map((r) => `    {"field": "${esc(r.field)}", "en": "${esc(r.en)}", "ar": "${esc(r.ar)}", "value": "${esc(r.value)}"}`)
    .join(",\n");
  return `DATA = [\n${body}\n]`;
}

// ============================================================ wave 2: more
// Every addition keeps the core rule: one paired record, never two
// independent draws for EN and AR.

// ------------------------------------------------- titles & identity

export interface Title extends Paired {
  g: Gender | "any";
}

const TITLES: Title[] = [
  { en: "Mr.", ar: "السيد", g: "m" },
  { en: "Mrs.", ar: "السيدة", g: "f" },
  { en: "Ms.", ar: "الآنسة", g: "f" },
  { en: "Dr.", ar: "الدكتور", g: "m" },
  { en: "Dr.", ar: "الدكتورة", g: "f" },
  { en: "Eng.", ar: "المهندس", g: "m" },
  { en: "Eng.", ar: "المهندسة", g: "f" },
];

export function generateTitle(gender: Gender | "any" = "any"): Title {
  const pool = TITLES.filter((t) => gender === "any" || t.g === "any" || t.g === gender);
  return pick(pool.length ? pool : TITLES);
}

export function generateInitials(firstEn: string, lastEn: string, firstAr: string, lastAr: string): Paired {
  const en = `${(firstEn[0] ?? "X").toUpperCase()}.${(lastEn[0] ?? "Y").toUpperCase()}.`;
  const ar = `${firstAr[0] ?? "س"}.${lastAr[0] ?? "ص"}.`;
  return { en, ar };
}

export function generateNameWithTitle(title: Title, fullEn: string, fullAr: string): Paired {
  return { en: `${title.en} ${fullEn}`, ar: `${title.ar} ${fullAr}` };
}

export function generateNationality(country: Country, gender: Gender): Paired {
  return gender === "f" ? country.natF : country.natM;
}

// ------------------------------------------------------------ geo extras

export function generateCoordinates(city: City, jitter = true): { lat: string; lng: string } {
  const j = jitter ? 0.05 : 0;
  const lat = city.lat + (R() - 0.5) * 2 * j;
  const lng = city.lng + (R() - 0.5) * 2 * j;
  return { lat: lat.toFixed(6), lng: lng.toFixed(6) };
}

export function generateMapsLink(lat: string, lng: string): string {
  return `https://maps.google.com/?q=${lat},${lng}`;
}

// -------------------------------------------------------------- internet

const DOMAIN_TLDS = ["com", "com.sa", "sa", "eg", "com.eg", "ae", "qa", "bh", "om", "ma", "net", "io", "test"];

export function generateDomain(companyEn?: string): string {
  const base = companyEn
    ? latin(companyEn.split(" ")[0]).replace(/[^a-z]/g, "") || "company"
    : pick(["noor", "delta", "future", "gulf", "cairo", "tech", "portal", "amana", "yasmin", "rowad"]);
  return `${base}${R() < 0.3 ? int(1, 99) : ""}.${pick(DOMAIN_TLDS)}`;
}

export function generateWebsite(companyEn?: string): string {
  const d = generateDomain(companyEn);
  const path = R() < 0.5 ? "" : `/${pick(["about", "contact", "services", "ar/offers", "blog", "login"])}`;
  return `https://www.${d}${path}`;
}

export function generateLinkedIn(username: string): string {
  return `https://linkedin.com/in/${username.toLowerCase()}`;
}

export function generatePoBox(city: City): Paired {
  const n = String(int(10000, 99999));
  return {
    en: `P.O. Box ${n}, ${city.en}`,
    ar: `ص.ب ${toArabicDigits(n)}، ${city.ar}`,
  };
}

export function generateIpv4(): string {
  const o = () => int(1, 254);
  return `${o()}.${o()}.${o()}.${o()}`;
}

export function generateIpv6(): string {
  return Array.from({ length: 8 }, () => generateHex(4)).join(":");
}

export function generateMac(sep = ":"): string {
  return Array.from({ length: 6 }, () => generateHex(2).toUpperCase()).join(sep);
}

export function generateApiKey(prefix = "sk_live"): string {
  return `${prefix}_${generateAlphaNumeric(24)}`;
}

/** Looks like a JWT (three base64url parts) but carries no real claims. */
const B64U = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function b64u(n: number): string {
  return Array.from({ length: n }, () => B64U[int(0, B64U.length - 1)]).join("");
}
export function generateToken(): string {
  return `${b64u(24)}.${b64u(36)}.${b64u(24)}`;
}

export function generateBase64Token(bytes = 32): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let s = Array.from({ length: bytes }, () => chars[int(0, chars.length - 1)]).join("");
  const pad = (3 - (bytes % 3)) % 3;
  return s.slice(0, bytes - pad) + "=".repeat(pad);
}

// ------------------------------------------------------ finance & cards

export interface CardBrand extends Paired {
  id: string;
  prefixes: string[];
  length: number;
  cvvLen: number;
}

export const CARD_BRANDS: CardBrand[] = [
  { id: "visa", en: "Visa", ar: "فيزا", prefixes: ["4"], length: 16, cvvLen: 3 },
  { id: "mastercard", en: "Mastercard", ar: "ماستركارد", prefixes: ["51", "52", "53", "54", "55", "2221"], length: 16, cvvLen: 3 },
  { id: "amex", en: "American Express", ar: "أمريكان إكسبريس", prefixes: ["34", "37"], length: 15, cvvLen: 4 },
  { id: "mada", en: "Mada", ar: "مدى", prefixes: ["5888", "6061"], length: 16, cvvLen: 3 },
];

export function luhnCheckDigit(partial: string): string {
  let sum = 0;
  let dbl = true;
  for (let i = partial.length - 1; i >= 0; i--) {
    let d = Number(partial[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return String((10 - (sum % 10)) % 10);
}

export function luhnValid(full: string): boolean {
  const body = full.replace(/\D/g, "");
  if (body.length < 13) return false;
  return luhnCheckDigit(body.slice(0, -1)) === body.slice(-1);
}

export function generateCardNumber(brandId?: string): { brand: CardBrand; number: string; spaced: string } {
  const brand = brandId ? CARD_BRANDS.find((b) => b.id === brandId) ?? pick(CARD_BRANDS) : pick(CARD_BRANDS);
  const prefix = pick(brand.prefixes);
  let body = prefix;
  while (body.length < brand.length - 1) body += int(0, 9);
  const number = body + luhnCheckDigit(body);
  return { brand, number, spaced: number.replace(/(\d{4})(?=\d)/g, "$1 ") };
}

export function generateCardExpiry(yearsAhead = 5): string {
  const mm = String(int(1, 12)).padStart(2, "0");
  const yy = String(new Date().getFullYear() + int(1, yearsAhead)).slice(-2);
  return `${mm}/${yy}`;
}

export function generateCvv(brand?: CardBrand): string {
  const len = brand?.cvvLen ?? 3;
  return Array.from({ length: len }, () => int(0, 9)).join("");
}

// ------------------------------------------------------ documents & IDs

export function generatePassport(countryCode?: string): string {
  const code = countryCode ?? pick(COUNTRIES).code;
  const letters = () => String.fromCharCode(65 + int(0, 25)) + (R() < 0.5 ? String.fromCharCode(65 + int(0, 25)) : "");
  if (code === "SA") return `${letters()}${String(int(10000000, 99999999))}`;
  return `${letters()}${String(int(1000000, 9999999))}`;
}

export function generateDrivingLicense(countryCode?: string): string {
  const code = countryCode ?? pick(COUNTRIES).code;
  return `${code}-${String(int(10000000, 99999999))}`;
}

/** 17-char VIN — see the ISO 3779 check-digit version below. */

function eanCheckDigit(d12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 === 0 ? 1 : 3);
  return String((10 - (sum % 10)) % 10);
}

export function generateEan13(): string {
  const body = Array.from({ length: 12 }, () => int(0, 9)).join("");
  return body + eanCheckDigit(body);
}

export function eanValid(ean: string): boolean {
  const d = ean.replace(/\D/g, "");
  return d.length === 13 && eanCheckDigit(d.slice(0, 12)) === d.slice(-1);
}

export function generateIsbn13(): string {
  const body = "978" + Array.from({ length: 9 }, () => int(0, 9)).join("");
  return body + eanCheckDigit(body);
}

export function generateVatNumber(countryCode?: string): string {
  const code = countryCode ?? pick(COUNTRIES).code;
  if (code === "SA") return `3${Array.from({ length: 13 }, () => int(0, 9)).join("")}3`; // 15 digits, 3…3
  if (code === "EG") return `${int(100, 999)}-${int(100, 999)}-${int(100, 999)}`;
  return `VAT${Array.from({ length: 9 }, () => int(0, 9)).join("")}`;
}

export function generateCommercialReg(): string {
  return `1${Array.from({ length: 9 }, () => int(0, 9)).join("")}`; // 10 digits
}

export function generateSwift(countryCode?: string): string {
  const up = () => String.fromCharCode(65 + int(0, 25));
  const code = countryCode ?? pick(COUNTRIES).code;
  return `${up()}${up()}${up()}${up()}${code}${up()}${up()}${R() < 0.5 ? `${int(0, 9)}${int(0, 9)}${int(0, 9)}` : "XXX"}`;
}

// ------------------------------------------------- business documents

export function generateEmployeeId(): string {
  return `EMP-${String(int(1, 9999)).padStart(4, "0")}`;
}

export function generateInvoiceNo(): string {
  const y = new Date().getFullYear();
  return `INV-${y}-${String(int(1, 9999)).padStart(4, "0")}`;
}

export function generateOrderNo(): string {
  return `ORD-${toISO(new Date()).replace(/-/g, "")}-${String(int(100, 999))}`;
}

const DEPARTMENTS: JobTitle[] = [
  { en: "Human Resources", ar: "الموارد البشرية" },
  { en: "Information Technology", ar: "تقنية المعلومات" },
  { en: "Finance", ar: "المالية" },
  { en: "Sales", ar: "المبيعات" },
  { en: "Marketing", ar: "التسويق" },
  { en: "Operations", ar: "العمليات" },
  { en: "Customer Support", ar: "دعم العملاء" },
  { en: "Logistics", ar: "اللوجستيات" },
  { en: "Procurement", ar: "المشتريات" },
  { en: "Legal", ar: "الشؤون القانونية" },
  { en: "Research", ar: "البحث والتطوير" },
  { en: "Quality Assurance", ar: "ضمان الجودة" },
  { en: "Maintenance", ar: "الصيانة" },
];
export function generateDepartment(): JobTitle {
  return pick(DEPARTMENTS);
}

export interface Bank extends Paired {
  swift: string;
}
const BANKS: Bank[] = [
  { en: "Al Rajhi Bank", ar: "مصرف الراجحي", swift: "RJHISARI" },
  { en: "Saudi National Bank", ar: "البنك الأهلي السعودي", swift: "NCBKSAJE" },
  { en: "Riyad Bank", ar: "بنك الرياض", swift: "RIBLSARI" },
  { en: "Alinma Bank", ar: "مصرف الإنماء", swift: "INMASARI" },
  { en: "Arab National Bank", ar: "البنك العربي الوطني", swift: "AANISARI" },
  { en: "Banque Saudi Fransi", ar: "البنك السعودي الفرنسي", swift: "BSFRSARI" },
  { en: "SAB Bank", ar: "بنك ساب", swift: "SABBSARI" },
  { en: "Emirates NBD", ar: "الإمارات دبي الوطني", swift: "EBILAEAD" },
  { en: "National Bank of Egypt", ar: "البنك الأهلي المصري", swift: "NBEGEGCX" },
  { en: "QNB", ar: "بنك قطر الوطني", swift: "QNBAQAQA" },
  { en: "AlJazira Bank", ar: "بنك الجزيرة", swift: "BJAZSAJE" },
  { en: "Gulf Bank", ar: "بنك الخليج", swift: "GULBKWKW" },
];
export function generateBank(): Bank {
  return pick(BANKS);
}

const PAYMENT_METHODS: Paired[] = [
  { en: "Cash", ar: "نقداً" },
  { en: "Credit Card", ar: "بطاقة ائتمانية" },
  { en: "Debit Card", ar: "بطاقة مدى" },
  { en: "Bank Transfer", ar: "تحويل بنكي" },
  { en: "Apple Pay", ar: "آبل باي" },
  { en: "STC Pay", ar: "إس تي سي باي" },
  { en: "Tabby", ar: "تابي" },
  { en: "Tamara", ar: "تمارا" },
  { en: "Sadad", ar: "سداد" },
];
export function generatePaymentMethod(): Paired {
  return pick(PAYMENT_METHODS);
}

export interface Product {
  name: Paired;
  skuPrefix: string;
  min: number;
  max: number;
  currency: string;
}
const PRODUCTS: Product[] = [
  { name: { en: "Wireless Mouse", ar: "فأرة لاسلكية" }, skuPrefix: "EL", min: 45, max: 180, currency: "SAR" },
  { name: { en: "Cotton T-Shirt", ar: "تيشيرت قطني" }, skuPrefix: "AP", min: 35, max: 120, currency: "SAR" },
  { name: { en: "Arabic Coffee Pot", ar: "دلة قهوة عربية" }, skuPrefix: "KT", min: 120, max: 600, currency: "SAR" },
  { name: { en: "Smart Watch", ar: "ساعة ذكية" }, skuPrefix: "EL", min: 300, max: 1500, currency: "SAR" },
  { name: { en: "Office Chair", ar: "كرسي مكتب" }, skuPrefix: "FN", min: 400, max: 1800, currency: "SAR" },
  { name: { en: "Olive Oil 1L", ar: "زيت زيتون 1 لتر" }, skuPrefix: "GR", min: 25, max: 90, currency: "EGP" },
  { name: { en: "Backpack", ar: "حقيبة ظهر" }, skuPrefix: "BG", min: 80, max: 350, currency: "SAR" },
  { name: { en: "Bluetooth Speaker", ar: "مكبر صوت بلوتوث" }, skuPrefix: "EL", min: 90, max: 450, currency: "AED" },
  { name: { en: "Perfume Oud", ar: "عطر عود" }, skuPrefix: "BT", min: 150, max: 900, currency: "SAR" },
  { name: { en: "Dates Box 1kg", ar: "علبة تمر 1 كغ" }, skuPrefix: "FD", min: 30, max: 140, currency: "SAR" },
  { name: { en: "Labneh 400g", ar: "لبنة ٤٠٠غ" }, skuPrefix: "FD", min: 12, max: 35, currency: "SAR" },
  { name: { en: "Honey 500g", ar: "عسل ٥٠٠غ" }, skuPrefix: "FD", min: 60, max: 250, currency: "SAR" },
  { name: { en: "Basmati Rice 5kg", ar: "أرز بسمتي ٥كغ" }, skuPrefix: "GR", min: 40, max: 120, currency: "SAR" },
  { name: { en: "Green Tea 100 bags", ar: "شاي أخضر ١٠٠ كيس" }, skuPrefix: "GR", min: 20, max: 60, currency: "SAR" },
  { name: { en: "Baby Diapers 64pcs", ar: "حفاضات أطفال ٦٤ قطعة" }, skuPrefix: "BT", min: 50, max: 130, currency: "SAR" },
  { name: { en: "Sugar 5kg", ar: "سكر ٥كغ" }, skuPrefix: "GR", min: 25, max: 70, currency: "SAR" },
  { name: { en: "Shampoo 400ml", ar: "شامبو ٤٠٠مل" }, skuPrefix: "BT", min: 20, max: 65, currency: "SAR" },
  { name: { en: "Tissues 5 boxes", ar: "مناديل ٥ علب" }, skuPrefix: "BT", min: 25, max: 60, currency: "SAR" },
  { name: { en: "Detergent 2kg", ar: "منظف ٢كغ" }, skuPrefix: "BT", min: 30, max: 80, currency: "SAR" },
  { name: { en: "Oats 750g", ar: "شوفان ٧٥٠غ" }, skuPrefix: "GR", min: 18, max: 50, currency: "SAR" },
  { name: { en: "Chips Family Pack", ar: "شيبس عائلي" }, skuPrefix: "FD", min: 15, max: 45, currency: "SAR" },
  { name: { en: "Air Fryer 5L", ar: "قلاية هوائية ٥ لتر" }, skuPrefix: "EL", min: 350, max: 900, currency: "SAR" },
  { name: { en: "Electric Scooter", ar: "سكوتر كهربائي" }, skuPrefix: "EL", min: 900, max: 2500, currency: "SAR" },
  { name: { en: "Baby Lotion 500ml", ar: "لوشن أطفال ٥٠٠مل" }, skuPrefix: "BT", min: 25, max: 70, currency: "SAR" },
  { name: { en: "Protein Powder 1kg", ar: "بروتين ١كغ" }, skuPrefix: "HL", min: 120, max: 350, currency: "SAR" },
  { name: { en: "Yoga Mat", ar: "سجادة يوغا" }, skuPrefix: "SP", min: 60, max: 220, currency: "SAR" },
  { name: { en: "Car Vacuum", ar: "مكنسة سيارة" }, skuPrefix: "AU", min: 80, max: 300, currency: "SAR" },
  { name: { en: "LED Desk Lamp", ar: "مصباح مكتب LED" }, skuPrefix: "EL", min: 70, max: 260, currency: "SAR" },
  { name: { en: "Turkish Coffee 250g", ar: "قهوة تركية ٢٥٠غ" }, skuPrefix: "FD", min: 20, max: 55, currency: "TRY" },
  { name: { en: "Biryani Masala 100g", ar: "بهارات برياني ١٠٠غ" }, skuPrefix: "FD", min: 8, max: 25, currency: "PKR" },
  { name: { en: "Mango Pulp 850g", ar: "لب مانجو ٨٥٠غ" }, skuPrefix: "FD", min: 15, max: 40, currency: "INR" },
  { name: { en: "Dried Mango 200g", ar: "مانجو مجفف ٢٠٠غ" }, skuPrefix: "FD", min: 25, max: 60, currency: "PHP" },
];
export interface PricedProduct {
  name: Paired;
  sku: string;
  price: string;
  priceAr: string;
}
export function generateProduct(country?: Country): PricedProduct {
  const p = pick(PRODUCTS);
  const cur = country?.currency ?? p.currency;
  const price = R() * (p.max - p.min) + p.min;
  return {
    name: p.name,
    sku: `${p.skuPrefix}-${int(1000, 9999)}`,
    price: `${moneyFmt(price)} ${cur}`,
    priceAr: moneyAr(price, cur),
  };
}

export function generateSalary(country?: Country): { en: string; ar: string } {
  const c = country ?? pick(COUNTRIES);
  const high = ["SA", "AE", "QA", "KW", "BH", "OM"].includes(c.code);
  const v = int(high ? 5000 : 3000, high ? 45000 : 25000);
  const grouped = v.toLocaleString("en-US");
  return { en: `${grouped} ${c.currency} / month`, ar: `${toArabicDigits(grouped)} ${arabicCurrency(c.currency)} / شهرياً` };
}

// ------------------------------------------------------ numbers, wave 2

export function generatePin(length = 4): string {
  return Array.from({ length }, () => int(0, 9)).join("");
}

export function generatePort(): string {
  return String(pick([80, 443, 8080, 3000, 5432, 3306, 6379, 27017, int(1024, 65535)]));
}

const ORDINALS: Paired[] = [
  { en: "1st", ar: "الأول" }, { en: "2nd", ar: "الثاني" }, { en: "3rd", ar: "الثالث" },
  { en: "4th", ar: "الرابع" }, { en: "5th", ar: "الخامس" }, { en: "6th", ar: "السادس" },
  { en: "7th", ar: "السابع" }, { en: "8th", ar: "الثامن" }, { en: "9th", ar: "التاسع" },
  { en: "10th", ar: "العاشر" }, { en: "11th", ar: "الحادي عشر" }, { en: "12th", ar: "الثاني عشر" },
  { en: "13th", ar: "الثالث عشر" }, { en: "14th", ar: "الرابع عشر" }, { en: "15th", ar: "الخامس عشر" },
  { en: "16th", ar: "السادس عشر" }, { en: "17th", ar: "السابع عشر" }, { en: "18th", ar: "الثامن عشر" },
  { en: "19th", ar: "التاسع عشر" }, { en: "20th", ar: "العشرون" },
];
export function generateOrdinal(max = 20): Paired {
  if (max <= 20) return pick(ORDINALS.slice(0, Math.max(1, Math.min(20, max))));
  const n = int(1, max);
  const suffix = n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th";
  return n <= 20 ? ORDINALS[n - 1] : { en: `${n}${suffix}`, ar: `رقم ${toArabicDigits(String(n))}` };
}

export function generateRating(): Paired {
  const v = (int(10, 50) / 10).toFixed(1);
  return { en: `${v} / 5`, ar: `${toArabicDigits(v)} / ٥` };
}

export function generateNegativeInt(min = -5000, max = -1): string {
  return String(int(Math.min(min, max), Math.max(min, max)));
}

// -------------------------------------------------------- dates, wave 2

const WEEKDAYS: Paired[] = [
  { en: "Sunday", ar: "الأحد" }, { en: "Monday", ar: "الاثنين" }, { en: "Tuesday", ar: "الثلاثاء" },
  { en: "Wednesday", ar: "الأربعاء" }, { en: "Thursday", ar: "الخميس" }, { en: "Friday", ar: "الجمعة" },
  { en: "Saturday", ar: "السبت" },
];
const MONTHS: Paired[] = [
  { en: "January", ar: "يناير" }, { en: "February", ar: "فبراير" }, { en: "March", ar: "مارس" },
  { en: "April", ar: "أبريل" }, { en: "May", ar: "مايو" }, { en: "June", ar: "يونيو" },
  { en: "July", ar: "يوليو" }, { en: "August", ar: "أغسطس" }, { en: "September", ar: "سبتمبر" },
  { en: "October", ar: "أكتوبر" }, { en: "November", ar: "نوفمبر" }, { en: "December", ar: "ديسمبر" },
];

/** Weekday/month derived from ONE date — EN and AR can never disagree. */
export function generateWeekday(from?: Date, to?: Date): { date: string; day: Paired } {
  const d = from && to ? randomDateBetween(from, to) : randomDateBetween(new Date(2020, 0, 1), new Date(2030, 11, 31));
  return { date: toISO(d), day: WEEKDAYS[d.getDay()] };
}
export function generateMonth(from?: Date, to?: Date): { date: string; month: Paired } {
  const d = from && to ? randomDateBetween(from, to) : randomDateBetween(new Date(2020, 0, 1), new Date(2030, 11, 31));
  return { date: toISO(d), month: MONTHS[d.getMonth()] };
}

export function generateTime24(): string {
  return `${String(int(0, 23)).padStart(2, "0")}:${String(int(0, 59)).padStart(2, "0")}`;
}

export function generateTime12(): Paired {
  const h = int(1, 12);
  const m = String(int(0, 59)).padStart(2, "0");
  const pm = R() < 0.5;
  return { en: `${h}:${m} ${pm ? "PM" : "AM"}`, ar: `${toArabicDigits(`${h}:${m}`)} ${pm ? "م" : "ص"}` };
}

export function generateTimestamp(): string {
  return String(Math.floor(randomDateBetween(new Date(2020, 0, 1), new Date()).getTime() / 1000));
}

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toISO(d);
}

/** Whole years between a birthdate ISO and today. */
export function generateAge(birthISO: string): string {
  const b = new Date(`${birthISO}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) age--;
  return String(Math.max(0, age));
}

/** Ordered range: end is always after start. */
export function generateDateRange(maxSpanDays = 90): { start: string; end: string } {
  const start = randomDateBetween(new Date(2023, 0, 1), new Date());
  const end = new Date(start.getTime() + int(1, maxSpanDays) * 86400000);
  return { start: toISO(start), end: toISO(end) };
}

/** Hijri (Umm al-Qura) rendering of the same Gregorian instant. */
export function formatHijri(d: Date, locale: "en" | "ar"): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-SA-u-ca-islamic-umalqura", {
      day: "numeric", month: "long", year: "numeric",
    }).format(d);
  } catch {
    return toISO(d);
  }
}

// ---------------------------------------------------------- text, wave 2

const STATUSES: Paired[] = [
  { en: "Active", ar: "نشط" }, { en: "Inactive", ar: "غير نشط" }, { en: "Pending", ar: "قيد الانتظار" },
  { en: "Approved", ar: "معتمد" }, { en: "Rejected", ar: "مرفوض" }, { en: "Cancelled", ar: "ملغي" },
  { en: "Delivered", ar: "تم التوصيل" }, { en: "Paid", ar: "مدفوع" }, { en: "Refunded", ar: "مسترد" },
  { en: "In Progress", ar: "قيد التنفيذ" },
  { en: "Shipped", ar: "تم الشحن" },
  { en: "Out for Delivery", ar: "خارج للتوصيل" },
  { en: "Resolved", ar: "تم الحل" },
  { en: "On Hold", ar: "معلّق" },
];
export function generateStatus(): Paired {
  return pick(STATUSES);
}

const ERRORS: Paired[] = [
  { en: "Invalid username or password.", ar: "اسم المستخدم أو كلمة المرور غير صحيحة." },
  { en: "This field is required.", ar: "هذا الحقل مطلوب." },
  { en: "Session expired, please log in again.", ar: "انتهت الجلسة، يرجى تسجيل الدخول مجددًا." },
  { en: "No results found for your search.", ar: "لا توجد نتائج مطابقة لبحثك." },
  { en: "Payment failed, please try another card.", ar: "فشلت عملية الدفع، يرجى تجربة بطاقة أخرى." },
  { en: "File size exceeds the 5 MB limit.", ar: "حجم الملف يتجاوز الحد الأقصى 5 م.ب." },
  { en: "Phone number is already registered.", ar: "رقم الجوال مسجل مسبقًا." },
  { en: "Something went wrong, please try again later.", ar: "حدث خطأ ما، يرجى المحاولة لاحقًا." },
  { en: "This code has expired, request a new one.", ar: "انتهت صلاحية هذا الرمز، اطلب رمزًا جديدًا." },
  { en: "Card declined by the bank.", ar: "رفض البنك البطاقة." },
  { en: "You have reached the daily limit.", ar: "بلغت الحد اليومي." },
  { en: "This slot is already booked.", ar: "هذا الموعد محجوز مسبقًا." },
];
export function generateError(): Paired {
  return pick(ERRORS);
}

const REVIEWS: Paired[] = [
  { en: "Fast delivery and great quality, highly recommended.", ar: "توصيل سريع وجودة ممتازة، أنصح به بشدة." },
  { en: "The product matches the description, good value for money.", ar: "المنتج مطابق للوصف وقيمة جيدة مقابل السعر." },
  { en: "Average experience, packaging could be better.", ar: "تجربة متوسطة، التغليف يحتاج إلى تحسين." },
  { en: "Excellent customer service, issue resolved within an hour.", ar: "خدمة عملاء ممتازة، تم حل المشكلة خلال ساعة." },
  { en: "Not satisfied, the item arrived damaged.", ar: "غير راضٍ، وصلت القطعة متضررة." },
  { en: "Five stars, will definitely order again.", ar: "خمس نجوم، سأطلب مجددًا بالتأكيد." },
  { en: "Good value, delivery took two days.", ar: "قيمة جيدة، والتوصيل استغرق يومين." },
  { en: "Authentic product with warranty card.", ar: "منتج أصلي مع بطاقة ضمان." },
  { en: "Driver was polite and on time.", ar: "السائق كان مهذبًا وفي الموعد." },
  { en: "Packaging was eco-friendly.", ar: "التغليف كان صديقًا للبيئة." },
];
export function generateReview(): Paired {
  return pick(REVIEWS);
}

export function generateGreeting(firstEn: string, firstAr: string): Paired {
  return { en: `Hello ${firstEn}, welcome back!`, ar: `مرحباً ${firstAr}، أهلاً بعودتك!` };
}

const COLORS: { name: Paired; hex: string }[] = [
  { name: { en: "Red", ar: "أحمر" }, hex: "#E53935" },
  { name: { en: "Green", ar: "أخضر" }, hex: "#43A047" },
  { name: { en: "Blue", ar: "أزرق" }, hex: "#1E88E5" },
  { name: { en: "Yellow", ar: "أصفر" }, hex: "#FDD835" },
  { name: { en: "Black", ar: "أسود" }, hex: "#212121" },
  { name: { en: "White", ar: "أبيض" }, hex: "#FAFAFA" },
  { name: { en: "Orange", ar: "برتقالي" }, hex: "#FB8C00" },
  { name: { en: "Purple", ar: "بنفسجي" }, hex: "#8E24AA" },
  { name: { en: "Teal", ar: "تركوازي" }, hex: "#00897B" },
  { name: { en: "Pink", ar: "وردي" }, hex: "#EC407A" },
  { name: { en: "Gray", ar: "رمادي" }, hex: "#9E9E9E" },
  { name: { en: "Beige", ar: "بيج" }, hex: "#F5F5DC" },
  { name: { en: "Navy", ar: "كحلي" }, hex: "#1F3557" },
  { name: { en: "Olive", ar: "زيتي" }, hex: "#808000" },
];
export function generateColor(): { name: Paired; hex: string } {
  return pick(COLORS);
}

const FILE_EXTS = ["pdf", "png", "jpg", "xlsx", "csv", "docx", "zip", "txt", "mp4", "mp3", "pptx", "json"];
export function generateFileName(): string {
  const stamp = toISO(new Date()).replace(/-/g, "");
  return `${generateSlug(2)}_${stamp}_${int(10, 99)}.${pick(FILE_EXTS)}`;
}

// ============================================================ wave 3: more
// Kunya, districts, messaging handles, number words, travel documents,
// Hijri months, durations, templated SMS, receipts + ZATCA QR, stores.

// ------------------------------------------------- person extras

export function generateKunya(firstEn: string, firstAr: string, gender: Gender): Paired {
  return gender === "f"
    ? { en: `Um ${firstEn}`, ar: `أم ${firstAr}` }
    : { en: `Abu ${firstEn}`, ar: `أبو ${firstAr}` };
}

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export function generateBlood(): string {
  return pick(BLOOD);
}

const MARITAL: { en: string; m: string; f: string }[] = [
  { en: "Single", m: "أعزب", f: "عزباء" },
  { en: "Married", m: "متزوج", f: "متزوجة" },
  { en: "Divorced", m: "مطلق", f: "مطلقة" },
  { en: "Widowed", m: "أرمل", f: "أرملة" },
];
export function generateMarital(gender: Gender): Paired {
  const s = pick(MARITAL);
  return { en: s.en, ar: gender === "f" ? s.f : s.m };
}

export function generateHeight(gender: Gender): string {
  return String(int(gender === "f" ? 150 : 165, gender === "f" ? 180 : 195));
}

export function generateWeight(gender: Gender): string {
  return String(int(gender === "f" ? 45 : 60, gender === "f" ? 90 : 110));
}

// ------------------------------------------------ location extras

const DISTRICTS: Paired[] = [
  { en: "Al Olaya", ar: "العليا" },
  { en: "Al Malaz", ar: "الملز" },
  { en: "Al Hamra", ar: "الحمراء" },
  { en: "Al Nakheel", ar: "النخيل" },
  { en: "Heliopolis", ar: "مصر الجديدة" },
  { en: "Nasr City", ar: "مدينة نصر" },
  { en: "Zamalek", ar: "الزمالك" },
  { en: "Dubai Marina", ar: "دبي مارينا" },
  { en: "West Bay", ar: "الخليج الغربي" },
  { en: "Al Yasmin", ar: "الياسمين" },
  { en: "Al Rawdah", ar: "الروضة" },
  { en: "Al Naseem", ar: "النسيم" },
  { en: "Maadi", ar: "المعادي" },
  { en: "Jumeirah", ar: "جميرا" },
  { en: "Khalda", ar: "خلدا" },
  { en: "Salmiya", ar: "السالمية" },
  { en: "Al Wurud", ar: "الورود" },
  { en: "New Cairo", ar: "القاهرة الجديدة" },
];
export function generateDistrict(): Paired {
  return pick(DISTRICTS);
}

export function generateFloor(): string {
  return R() < 0.25 ? "Ground" : String(int(1, 40));
}
export function generateFloorAr(floorEn: string): string {
  return floorEn === "Ground" ? "الأرضي" : toArabicDigits(floorEn);
}
export function generateApartment(): string {
  return String(int(1, 60)).padStart(2, "0");
}

// ------------------------------------------------- contact extras

export function generateFax(country: Country): string {
  return generateLandline(country);
}

export function generateWhatsApp(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

export function generateTelegram(username: string): string {
  return `https://t.me/${username.toLowerCase()}`;
}

export function generateWorkEmail(firstEn: string, lastEn: string, companyEn: string): string {
  const domain = generateDomain(companyEn).split("/")[0];
  return `${latin(firstEn)}.${latin(lastEn)}@${domain}`.toLowerCase();
}

/** Saudi-style unified number 920xxxxxx (also used region-wide in tests). */
export function generateUnified(): string {
  return `920 ${int(100, 999)} ${int(1000, 9999)}`;
}

/** Toll-free 800 number. */
export function generateTollFree(): string {
  return `800 ${int(100, 999)} ${int(1000, 9999)}`;
}

// -------------------------------------------------- numbers extras

const NUM_WORDS: Paired[] = [
  { en: "zero", ar: "صفر" }, { en: "one", ar: "واحد" }, { en: "two", ar: "اثنان" },
  { en: "three", ar: "ثلاثة" }, { en: "four", ar: "أربعة" }, { en: "five", ar: "خمسة" },
  { en: "six", ar: "ستة" }, { en: "seven", ar: "سبعة" }, { en: "eight", ar: "ثمانية" },
  { en: "nine", ar: "تسعة" }, { en: "ten", ar: "عشرة" }, { en: "eleven", ar: "أحد عشر" },
  { en: "twelve", ar: "اثنا عشر" }, { en: "thirteen", ar: "ثلاثة عشر" }, { en: "fourteen", ar: "أربعة عشر" },
  { en: "fifteen", ar: "خمسة عشر" }, { en: "sixteen", ar: "ستة عشر" }, { en: "seventeen", ar: "سبعة عشر" },
  { en: "eighteen", ar: "ثمانية عشر" }, { en: "nineteen", ar: "تسعة عشر" }, { en: "twenty", ar: "عشرون" },
];
export function generateNumberWord(max = 20): { n: string; word: Paired } {
  const n = int(0, Math.max(0, Math.min(20, max)));
  return { n: String(n), word: NUM_WORDS[n] };
}

export function generateBool(): Paired {
  return R() < 0.5 ? { en: "True", ar: "صحيح" } : { en: "False", ar: "خطأ" };
}

export function generateEven(min = 0, max = 100): string {
  const lo = Math.ceil(Math.min(min, max) / 2);
  const hi = Math.floor(Math.max(min, max) / 2);
  return String((int(lo, Math.max(lo, hi)) * 2));
}

export function generateOdd(min = 1, max = 99): string {
  const lo = Math.ceil((Math.min(min, max) - 1) / 2);
  const hi = Math.floor((Math.max(min, max) - 1) / 2);
  return String(int(lo, Math.max(lo, hi)) * 2 + 1);
}

export function generateMultipleOf(base = 7, count = 20): string {
  const b = Math.max(1, Math.abs(Math.trunc(base) || 1));
  return String(b * int(1, Math.max(1, count)));
}

// ---------------------------------------------------- travel documents

export interface Airline extends Paired {
  code: string;
}
const AIRLINES: Airline[] = [
  { en: "Saudia", ar: "السعودية", code: "SV" },
  { en: "EgyptAir", ar: "مصر للطيران", code: "MS" },
  { en: "Emirates", ar: "طيران الإمارات", code: "EK" },
  { en: "Qatar Airways", ar: "القطرية", code: "QR" },
  { en: "flynas", ar: "طيران ناس", code: "XY" },
  { en: "Etihad", ar: "الاتحاد", code: "EY" },
  { en: "Royal Jordanian", ar: "الملكية الأردنية", code: "RJ" },
];
export function generateAirline(): Airline {
  return pick(AIRLINES);
}

/** 6-char booking reference, no ambiguous 0/O/1/I. */
export function generatePnr(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[int(0, chars.length - 1)]).join("");
}

export interface Flight {
  airline: Airline;
  flightNo: string;
  seat: string;
  gate: string;
  pnr: string;
}
export function generateFlight(): Flight {
  const airline = generateAirline();
  const seats = "ABCDEF";
  return {
    airline,
    flightNo: `${airline.code} ${int(100, 989)}`,
    seat: `${int(1, 60)}${seats[int(0, seats.length - 1)]}`,
    gate: `${"ABCDE"[int(0, 4)]}${int(1, 30)}`,
    pnr: generatePnr(),
  };
}

export function generateTracking(prefix = "TRK"): string {
  return `${prefix}${Array.from({ length: 12 }, () => int(0, 9)).join("")}`;
}

export function generateAwb(): string {
  return `${String(int(100, 999))}-${String(int(10000000, 99999999))}`;
}

export function generateCoupon(): { code: string; percent: string } {
  const pct = pick([5, 10, 15, 20, 25, 30, 50]);
  return { code: `SAVE${pct}-${generateAlphaNumeric(4).toUpperCase()}`, percent: `${pct}%` };
}

// ------------------------------------------------------ dates extras

const HIJRI_MONTHS: Paired[] = [
  { en: "Muharram", ar: "محرم" }, { en: "Safar", ar: "صفر" },
  { en: "Rabi al-Awwal", ar: "ربيع الأول" }, { en: "Rabi al-Thani", ar: "ربيع الآخر" },
  { en: "Jumada al-Ula", ar: "جمادى الأولى" }, { en: "Jumada al-Akhirah", ar: "جمادى الآخرة" },
  { en: "Rajab", ar: "رجب" }, { en: "Sha'ban", ar: "شعبان" },
  { en: "Ramadan", ar: "رمضان" }, { en: "Shawwal", ar: "شوال" },
  { en: "Dhu al-Qa'dah", ar: "ذو القعدة" }, { en: "Dhu al-Hijjah", ar: "ذو الحجة" },
];
export function generateHijriMonth(): Paired {
  return pick(HIJRI_MONTHS);
}

/** ID issue/expiry pair: issue 1–5y ago, expiry exactly 10y after issue. */
export function generateIdValidity(): { issue: string; expiry: string } {
  const issue = new Date();
  issue.setFullYear(issue.getFullYear() - int(1, 5));
  const expiry = new Date(issue.getTime());
  expiry.setFullYear(expiry.getFullYear() + 10);
  return { issue: toISO(issue), expiry: toISO(expiry) };
}

export function generateAgeGroup(birthISO?: string): Paired {
  const iso = birthISO ?? (R() < 0.3 ? randomBirthdateISO(5, 17) : randomBirthdateISO(18, 65));
  return Number(generateAge(iso)) >= 18
    ? { en: `Adult (${iso})`, ar: `بالغ (${toArabicDigits(iso)})` }
    : { en: `Minor (${iso})`, ar: `قاصر (${toArabicDigits(iso)})` };
}

function arCount(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n <= 10) return `${toArabicDigits(String(n))} ${few}`;
  return `${toArabicDigits(String(n))} ${many}`;
}

/** Paired duration, e.g. 2h 35m / ساعتان و35 دقيقة. */
export function generateDuration(maxHours = 8): Paired {
  const h = int(0, Math.max(0, maxHours));
  const m = pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const en = h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
  const parts: string[] = [];
  if (h) parts.push(h <= 2 ? arCount(h, "ساعة", "ساعتان", "ساعات", "ساعة") : arCount(h, "ساعة", "ساعتان", "ساعات", "ساعة"));
  if (m) parts.push(m <= 2 ? arCount(m, "دقيقة", "دقيقتان", "دقائق", "دقيقة") : arCount(m, "دقيقة", "دقيقتان", "دقائق", "دقيقة"));
  return { en, ar: parts.join(" و") || "٠ دقيقة" };
}

/** Same-day shift window, e.g. 09:00–17:00. */
export function generateTimeRange(): Paired {
  const start = int(6, 14);
  const end = start + int(4, 9);
  const f = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return { en: `${f(start)}–${f(end)}`, ar: `${toArabicDigits(f(start))}–${toArabicDigits(f(end))}` };
}

export function generateDateTime(): string {
  return `${todayISO(int(-30, 30))}T${generateTime24()}:00`;
}

// -------------------------------------------------------- text extras

const JOB_DESCS: Record<string, Paired> = {
  "Software Engineer": { en: "Builds and maintains backend services and APIs.", ar: "يبني خدمات الواجهات الخلفية وواجهات API ويصونها." },
  "QA Engineer": { en: "Designs test plans and automates regression suites.", ar: "يصمم خطط الاختبار ويؤتمت مجموعات اختبارات الانحدار." },
  "Teacher": { en: "Prepares lessons and evaluates student progress.", ar: "يُعد الدروس ويقيّم تقدم الطلاب." },
  "Doctor": { en: "Diagnoses patients and prescribes treatment plans.", ar: "يشخّص المرضى ويصف خطط العلاج." },
  "Nurse": { en: "Provides patient care and administers medication.", ar: "يقدم الرعاية للمرضى ويعطي الأدوية." },
  "Accountant": { en: "Manages ledgers, invoices and monthly closing.", ar: "يدير الدفاتر والفواتير والإقفال الشهري." },
  "Driver": { en: "Transports goods safely and on schedule.", ar: "ينقل البضائع بأمان وفي المواعيد." },
  "Designer": { en: "Creates interfaces, mockups and brand assets.", ar: "يصمم الواجهات والنماذج والأصول البصرية." },
  "Dentist": { en: "Treats teeth and gums, performs cleanings and fillings.", ar: "يعالج الأسنان واللثة ويجري التنظيف والحشوات." },
  "Civil Engineer": { en: "Designs structures and supervises site work.", ar: "يصمم المنشآت ويشرف على أعمال الموقع." },
  "Electrician": { en: "Installs and repairs wiring and panels.", ar: "يركب الأسلاك واللوحات ويصلحها." },
  "Chef": { en: "Prepares menus and leads the kitchen.", ar: "يُعد القوائم ويقود المطبخ." },
  "Pilot": { en: "Operates flights under airline procedures.", ar: "يشغّل الرحلات وفق إجراءات الشركة." },
  "Journalist": { en: "Reports news and verifies sources.", ar: "يغطي الأخبار ويتحقق من المصادر." },
  "Plumber": { en: "Installs and repairs water and drainage systems.", ar: "يركب أنظمة المياه والصرف ويصلحها." },
  "Waiter": { en: "Serves guests and handles orders.", ar: "يخدم الضيوف ويتابع الطلبات." },
  "Security Guard": { en: "Guards premises and monitors entry.", ar: "يحرس المنشأة ويراقب الدخول." },
  "Librarian": { en: "Manages collections and helps readers.", ar: "يدير المقتنيات ويساعد القراء." },
  "Mechanic": { en: "Repairs vehicles and runs diagnostics.", ar: "يصلح المركبات ويجري الفحص." },
  "Tailor": { en: "Sews garments and alters fits.", ar: "يخيط الملابس ويعدّل المقاسات." },
  "Baker": { en: "Bakes bread and pastries daily.", ar: "يخبز الخبز والمعجنات يوميًا." },
  "Barber": { en: "Cuts hair and trims beards.", ar: "يقص الشعر ويهذب اللحى." },
  "Real Estate Agent": { en: "Lists properties and closes deals.", ar: "يعرض العقارات ويُتم الصفقات." },
  "Sales Representative": { en: "Visits clients and closes deals against target.", ar: "يزور العملاء ويغلق الصفقات مقابل المستهدف." },
  "Customer Support Agent": { en: "Answers tickets and resolves complaints.", ar: "يرد على التذاكر ويحل الشكاوى." },
  "Project Manager": { en: "Plans sprints and unblocks the team.", ar: "يخطط للسبرنتات ويزيل العوائق عن الفريق." },
  "Pharmacist": { en: "Dispenses prescriptions and counsels patients.", ar: "يصرف الوصفات ويرشد المرضى." },
  "Bank Clerk": { en: "Processes transactions and verifies documents.", ar: "ينفّذ المعاملات ويتحقق من المستندات." },
  "HR Specialist": { en: "Hires talent and runs onboarding.", ar: "يستقطب الكفاءات ويدير التهيئة." },
  "Data Analyst": { en: "Builds dashboards and explains trends.", ar: "يبني لوحات المتابعة ويشرح الاتجاهات." },
};
const GENERIC_JOB_DESC: Paired = { en: "Experienced professional, detail-oriented team player.", ar: "محترف ذو خبرة، دقيق ومنسجم مع الفريق." };
export function generateJobDesc(jobEn: string): Paired {
  return JOB_DESCS[jobEn] ?? GENERIC_JOB_DESC;
}

const PRODUCT_DESCS: Record<string, Paired> = {
  EL: { en: "Original product with one-year warranty.", ar: "منتج أصلي مع ضمان لمدة سنة." },
  AP: { en: "Premium cotton, machine washable.", ar: "قطن فاخر، قابل للغسل في الغسالة." },
  KT: { en: "Handcrafted, authentic Arabian design.", ar: "صناعة يدوية بتصميم عربي أصيل." },
  FN: { en: "Ergonomic design, easy home assembly.", ar: "تصميم مريح، تركيب منزلي سهل." },
  GR: { en: "Cold-pressed, first harvest quality.", ar: "عصر على البارد، جودة الحصاد الأول." },
  BG: { en: "Water-resistant with laptop compartment.", ar: "مقاوم للماء مع جيب للابتوب." },
  BT: { en: "Long-lasting fragrance, sealed packaging.", ar: "عطر ثابت، تغليف محكم." },
  FD: { en: "Fresh harvest, hygienically packed.", ar: "حصاد طازج، تعبئة صحية." },
};
export function generateProductDesc(sku: string): Paired {
  return PRODUCT_DESCS[sku.split("-")[0]] ?? { en: "Quality guaranteed, fast shipping.", ar: "جودة مضمونة وشحن سريع." };
}

const ADDRESS_LABELS: Paired[] = [
  { en: "Home", ar: "المنزل" }, { en: "Work", ar: "العمل" },
  { en: "Office", ar: "المكتب" }, { en: "Other", ar: "أخرى" },
  { en: "Parents' house", ar: "بيت الأهل" }, { en: "Chalet", ar: "شاليه" },
];
export function generateAddressLabel(): Paired {
  return pick(ADDRESS_LABELS);
}

export function generateGenderLabel(gender: Gender): Paired {
  return gender === "f" ? { en: "Female", ar: "أنثى" } : { en: "Male", ar: "ذكر" };
}

export function generateYesNo(): Paired {
  return R() < 0.5 ? { en: "Yes", ar: "نعم" } : { en: "No", ar: "لا" };
}

export function generateAppointmentSms(firstEn: string, firstAr: string, gender: Gender, dateISO: string): Paired {
  const dear = gender === "f" ? "عزيزتي" : "عزيزي";
  return {
    en: `Dear ${firstEn}, your appointment is scheduled on ${dateISO}. Reply 1 to confirm.`,
    ar: `${dear} ${firstAr}، موعدك مجدول بتاريخ ${toArabicDigits(dateISO)}. أجب بـ 1 للتأكيد.`,
  };
}

export function generateOtpSms(otp: string): Paired {
  return {
    en: `Your verification code is ${otp}. Do not share it with anyone.`,
    ar: `رمز التحقق الخاص بك هو ${toArabicDigits(otp)}. لا تشاركه مع أحد.`,
  };
}

export function generateOrderSms(orderNo: string, totalEn: string, totalAr: string): Paired {
  return {
    en: `Order ${orderNo} confirmed. Total: ${totalEn}. Track it in the app.`,
    ar: `تم تأكيد الطلب ${orderNo}. الإجمالي: ${totalAr}. تتبعه من التطبيق.`,
  };
}

// ---------------------------------------------------- business extras

export interface ReceiptLine {
  name: Paired;
  qty: number;
  lineEn: string;
  lineAr: string;
}
export interface Receipt {
  lines: ReceiptLine[];
  subtotal: number;
  vat: number;
  total: number;
  subtotalEn: string;
  subtotalAr: string;
  vatEn: string;
  vatAr: string;
  totalEn: string;
  totalAr: string;
}
export function generateReceipt(country?: Country, vatRate = 0.15): Receipt {
  const c = country ?? pick(COUNTRIES);
  const cur = c.currency;
  const lines: ReceiptLine[] = [];
  let subtotal = 0;
  const count = int(2, 3);
  for (let i = 0; i < count; i++) {
    const p = generateProduct(c);
    const unit = Number(p.price.split(" ")[0].replace(/,/g, ""));
    const qty = int(1, 3);
    const line = Math.round(unit * qty * 100) / 100;
    subtotal = Math.round((subtotal + line) * 100) / 100;
    lines.push({
      name: p.name, qty,
      lineEn: `${p.name.en} × ${qty} = ${moneyFmt(line)} ${cur}`,
      lineAr: `${p.name.ar} × ${toArabicDigits(String(qty))} = ${moneyAr(line, cur)}`,
    });
  }
  const vat = Math.round(subtotal * vatRate * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;
  return {
    lines, subtotal, vat, total,
    subtotalEn: `${moneyFmt(subtotal)} ${cur}`, subtotalAr: moneyAr(subtotal, cur),
    vatEn: `${moneyFmt(vat)} ${cur}`, vatAr: moneyAr(vat, cur),
    totalEn: `${moneyFmt(total)} ${cur}`, totalAr: moneyAr(total, cur),
  };
}

const STORES: Paired[] = [
  { en: "Riyadh Gallery", ar: "الرياض جاليري" },
  { en: "Jeddah Mall", ar: "جدة مول" },
  { en: "Cairo Festival City", ar: "كايرو فيستيفال سيتي" },
  { en: "Dubai Mall", ar: "دبي مول" },
  { en: "City Stars", ar: "سيتي ستارز" },
  { en: "The Avenues", ar: "الأفنيوز" },
  { en: "Seef Mall", ar: "مجمع السيف" },
  { en: "Riyadh Park", ar: "الرياض بارك" },
  { en: "Mall of Egypt", ar: "مول مصر" },
  { en: "Yas Mall", ar: "ياس مول" },
];
export function generateStore(): Paired {
  return pick(STORES);
}

const SHIFTS: Paired[] = [
  { en: "Morning", ar: "صباحية" },
  { en: "Evening", ar: "مسائية" },
  { en: "Night", ar: "ليلية" },
  { en: "Split", ar: "مجزأة" },
];
export function generateShift(): Paired {
  return pick(SHIFTS);
}

export function generateStockQty(): string {
  return String(int(0, 500));
}

export function generateReorderLevel(): string {
  return String(int(10, 50));
}

export function generateQuoteNo(): string {
  return `QUO-${new Date().getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`;
}

export function generateDeliveryNo(): string {
  return `DN-${todayISO(0).replace(/-/g, "")}-${int(100, 999)}`;
}

// ------------------------------------------------ ZATCA e-invoice QR
// Seller name (1), VAT number (2), timestamp (3), total incl. VAT (4),
// VAT amount (5) — each as Tag-Length-Value, base64 of the concatenation.

function utf8bytes(s: string): number[] {
  if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(s));
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const lo = s.charCodeAt(++i);
      const cp = 0x10000 + ((c & 0x3ff) << 10) + (lo & 0x3ff);
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return out;
}

const B64STD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64encode(bytes: number[]): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0, b1 = bytes[i + 1] ?? 0, b2 = bytes[i + 2] ?? 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    s += B64STD[(n >> 18) & 63] + B64STD[(n >> 12) & 63]
      + (i + 1 < bytes.length ? B64STD[(n >> 6) & 63] : "=")
      + (i + 2 < bytes.length ? B64STD[n & 63] : "=");
  }
  return s;
}

function tlv(tag: number, value: string): number[] {
  const v = utf8bytes(value);
  return [tag, v.length, ...v];
}

export interface ZatcaQr {
  sellerEn: string;
  sellerAr: string;
  vatNumber: string;
  timestamp: string;
  totalEn: string;
  totalAr: string;
  payload: string;
}
export function generateZatcaQr(country?: Country, vatRate = 0.15): ZatcaQr {
  const c = country && ["SA", "EG", "AE"].includes(country.code) ? country : COUNTRIES.find((x) => x.code === "SA")!;
  const company = pick(COMPANIES);
  const vatNumber = generateVatNumber(c.code);
  const receipt = generateReceipt(c, vatRate);
  const timestamp = `${todayISO(0)}T${generateTime24()}:00`;
  const bytes = [
    ...tlv(1, company.ar), ...tlv(2, vatNumber), ...tlv(3, timestamp),
    ...tlv(4, receipt.total.toFixed(2)), ...tlv(5, receipt.vat.toFixed(2)),
  ];
  return {
    sellerEn: company.en, sellerAr: company.ar, vatNumber, timestamp,
    totalEn: receipt.totalEn, totalAr: receipt.totalAr,
    payload: base64encode(bytes),
  };
}

// ============================================================ wave 4: more
// Comms preferences, Arabic-Indic decimals, fractions, roman numerals,
// semver/IMEI/serials, GeoJSON, quarters/weeks/seasons, templated confirms,
// gift cards, loyalty, FX rates, subscription plans.

// ------------------------------------------------- person extras 2

const PREF_LANGS: Paired[] = [
  { en: "English", ar: "الإنجليزية" },
  { en: "Arabic", ar: "العربية" },
];
export function generatePreferredLang(): Paired {
  return pick(PREF_LANGS);
}

const CHANNELS: Paired[] = [
  { en: "SMS", ar: "رسالة نصية" },
  { en: "Email", ar: "البريد الإلكتروني" },
  { en: "WhatsApp", ar: "واتساب" },
  { en: "Push notification", ar: "إشعار فوري" },
  { en: "Phone call", ar: "مكالمة هاتفية" },
  { en: "In-app message", ar: "رسالة داخل التطبيق" },
];
export function generateChannel(): Paired {
  return pick(CHANNELS);
}

// ------------------------------------------------ contact extras 2

export function generatePlusEmail(email: string): string {
  const [user, domain] = email.split("@");
  return `${user}+${generateAlphaNumeric(4).toLowerCase()}@${domain}`;
}

export function generatePhoneExt(phone: string): Paired {
  const ext = String(int(100, 999));
  return { en: `${phone} ext. ${ext}`, ar: `${toArabicDigits(phone)} تحويلة ${toArabicDigits(ext)}` };
}

// -------------------------------------------------- numbers extras 2

/** Arabic-Indic decimal: 12,345.67 → ١٢٬٣٤٥٫٦٧ (٬ thousands, ٫ decimal). */
export function generateArDecimal(min = 0, max = 100000, decimals = 2): Paired {
  const v = min + R() * (max - min);
  const en = moneyFmt(v).slice(0, decimals === 0 ? -3 : undefined);
  const ar = en.replace(/,/g, "٬").replace(/\./g, "٫");
  return { en, ar: toArabicDigits(ar) };
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a) || 1;
}
export function generateFraction(maxDen = 12): Paired {
  const d = int(2, Math.max(2, maxDen));
  const n = int(1, d - 1);
  const g = gcd(n, d);
  const nn = n / g, dd = d / g;
  return { en: `${nn}/${dd}`, ar: `${toArabicDigits(String(nn))}/${toArabicDigits(String(dd))}` };
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];
export function toRoman(n: number): string {
  let v = Math.max(1, Math.min(3999, Math.floor(n)));
  let s = "";
  for (const [val, sym] of ROMAN) {
    while (v >= val) { s += sym; v -= val; }
  }
  return s;
}
export function generateRoman(max = 39): Paired {
  const r = toRoman(int(1, Math.max(1, max)));
  return { en: r, ar: r };
}

// -------------------------------------------------- strings extras 2

export function generateSemver(): string {
  const pre = R() < 0.25 ? `-beta.${int(1, 4)}` : "";
  return `${int(0, 5)}.${int(0, 20)}.${int(0, 30)}${pre}`;
}

export function generateBuildNo(): string {
  return String(int(1000, 99999));
}

/** 15-digit IMEI with a valid Luhn check digit. */
export function generateImei(): string {
  let body = "86";
  while (body.length < 14) body += int(0, 9);
  return body + luhnCheckDigit(body);
}

export function generateSerial(prefix = "SN"): string {
  return `${prefix}-${generateAlphaNumeric(4).toUpperCase()}-${int(1000, 9999)}`;
}

export function generatePackageId(companyEn?: string): string {
  const base = companyEn
    ? latin(companyEn.split(" ")[0]).replace(/[^a-z]/g, "") || "company"
    : pick(["noor", "delta", "rowad", "amana", "yasmin"]);
  return `com.${base}.app`.toLowerCase();
}

// ------------------------------------------------ location extras 2

export function generateGeoJson(lat: string, lng: string): string {
  return `{"type":"Point","coordinates":[${lng},${lat}]}`;
}

const TZ_OFFSETS: Record<string, string> = {
  "Asia/Riyadh": "+03:00", "Africa/Cairo": "+02:00", "Asia/Dubai": "+04:00",
  "Asia/Amman": "+02:00", "Africa/Casablanca": "+01:00", "Asia/Kuwait": "+03:00",
  "Asia/Qatar": "+03:00", "Asia/Bahrain": "+03:00", "Asia/Muscat": "+04:00",
  "Africa/Tunis": "+01:00", "Africa/Algiers": "+01:00", "Asia/Beirut": "+02:00",
};
export function generateTzOffset(timezone: string): string {
  return TZ_OFFSETS[timezone] ?? "+03:00";
}

// ---------------------------------------------------- dates extras 2

const QUARTERS: Paired[] = [
  { en: "Q1", ar: "الربع الأول" }, { en: "Q2", ar: "الربع الثاني" },
  { en: "Q3", ar: "الربع الثالث" }, { en: "Q4", ar: "الربع الرابع" },
];
export function generateQuarter(): { date: string; quarter: Paired } {
  const d = randomDateBetween(new Date(2023, 0, 1), new Date());
  return { date: toISO(d), quarter: QUARTERS[Math.floor(d.getMonth() / 3)] };
}

/** ISO week number derived from one date (consistent triple). */
export function generateWeekNumber(): { date: string; week: string; weekAr: string } {
  const d = randomDateBetween(new Date(2023, 0, 1), new Date());
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((t.getTime() - first.getTime()) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  const w = Math.max(1, Math.min(53, Math.floor(week)));
  return { date: toISO(d), week: `Week ${w}, ${d.getFullYear()}`, weekAr: `الأسبوع ${toArabicDigits(String(w))}، ${toArabicDigits(String(d.getFullYear()))}` };
}

const SEASONS: Paired[] = [
  { en: "Winter", ar: "الشتاء" }, { en: "Spring", ar: "الربيع" },
  { en: "Summer", ar: "الصيف" }, { en: "Autumn", ar: "الخريف" },
];
export function generateSeason(): Paired {
  return pick(SEASONS);
}

export function generateBusinessHours(): Paired {
  const open = int(7, 10);
  const close = open + int(8, 11);
  const f = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return { en: `${f(open)} - ${f(close)}`, ar: `${toArabicDigits(f(open))} - ${toArabicDigits(f(close))}` };
}

// ------------------------------------------------------ text extras 2

export function generateDeleteConfirm(itemEn: string, itemAr: string): Paired {
  return {
    en: `Delete "${itemEn}"? This cannot be undone.`,
    ar: `حذف "${itemAr}"؟ لا يمكن التراجع عن هذا الإجراء.`,
  };
}

const EMPTY_STATES: Paired[] = [
  { en: "No results yet.", ar: "لا نتائج بعد." },
  { en: "Your cart is empty.", ar: "سلة التسوق فارغة." },
  { en: "No notifications.", ar: "لا توجد إشعارات." },
  { en: "No orders yet.", ar: "لا توجد طلبات بعد." },
  { en: "No messages yet.", ar: "لا رسائل بعد." },
  { en: "No favorites yet.", ar: "لا مفضلات بعد." },
];
export function generateEmptyState(): Paired {
  return pick(EMPTY_STATES);
}

export function generateMaintenance(dateISO: string, from = "02:00", to = "04:00"): Paired {
  return {
    en: `Scheduled maintenance on ${dateISO} from ${from} to ${to}.`,
    ar: `صيانة مجدولة بتاريخ ${toArabicDigits(dateISO)} من ${toArabicDigits(from)} إلى ${toArabicDigits(to)}.`,
  };
}

// -------------------------------------------------- business extras 2

export interface GiftCard {
  code: string;
  balanceEn: string;
  balanceAr: string;
}
export function generateGiftCard(country?: Country): GiftCard {
  const c = country ?? pick(COUNTRIES);
  const v = pick([50, 100, 200, 500]);
  return {
    code: `GC-${generateAlphaNumeric(4).toUpperCase()}-${generateAlphaNumeric(4).toUpperCase()}`,
    balanceEn: `${moneyFmt(v)} ${c.currency}`,
    balanceAr: moneyAr(v, c.currency),
  };
}

export function generateLoyaltyPoints(): Paired {
  const v = int(0, 20000);
  return { en: `${v.toLocaleString("en-US")} pts`, ar: `${toArabicDigits(v.toLocaleString("en-US"))} نقطة` };
}

const FX_RATES: { pairEn: string; pairAr: string; rate: string }[] = [
  { pairEn: "USD/SAR", pairAr: "دولار/ر.س", rate: "3.75" },
  { pairEn: "EUR/SAR", pairAr: "يورو/ر.س", rate: "4.07" },
  { pairEn: "USD/EGP", pairAr: "دولار/ج.م", rate: "48.50" },
  { pairEn: "USD/AED", pairAr: "دولار/د.إ", rate: "3.6725" },
  { pairEn: "EUR/EGP", pairAr: "يورو/ج.م", rate: "52.30" },
  { pairEn: "USD/QAR", pairAr: "دولار/ر.ق", rate: "3.64" },
  { pairEn: "EUR/AED", pairAr: "يورو/د.إ", rate: "3.98" },
  { pairEn: "USD/OMR", pairAr: "دولار/ر.ع.", rate: "0.3845" },
  { pairEn: "USD/JOD", pairAr: "دولار/د.أ", rate: "0.709" },
];
export function generateExchangeRate(): { en: string; ar: string } {
  const f = pick(FX_RATES);
  const [a, b] = f.pairEn.split("/");
  return { en: `1 ${a} = ${f.rate} ${b}`, ar: `١ ${f.pairAr.split("/")[0]} = ${toArabicDigits(f.rate)} ${f.pairAr.split("/")[1]}` };
}

export function generateRefundId(): string {
  return `RFND-${Array.from({ length: 10 }, () => int(0, 9)).join("")}`;
}

export interface Plan {
  name: Paired;
  priceEn: string;
  priceAr: string;
}
const PLANS: { name: Paired; monthly: number; currency: string }[] = [
  { name: { en: "Starter", ar: "البداية" }, monthly: 9, currency: "SAR" },
  { name: { en: "Basic", ar: "الأساسية" }, monthly: 29, currency: "SAR" },
  { name: { en: "Pro", ar: "الاحترافية" }, monthly: 99, currency: "SAR" },
  { name: { en: "Enterprise", ar: "للمؤسسات" }, monthly: 499, currency: "SAR" },
];
export function generatePlan(country?: Country): Plan {
  const p = pick(PLANS);
  const cur = country?.currency ?? p.currency;
  const rate = cur === "EGP" ? 12 : cur === "AED" || cur === "QAR" ? 1 : cur === "KWD" || cur === "BHD" ? 0.1 : 1;
  const v = Math.round(p.monthly * rate);
  return { name: p.name, priceEn: `${moneyFmt(v)} ${cur}/mo`, priceAr: `${moneyAr(v, cur)}/شهرياً` };
}

// ============================================================ wave 5: more
// Bios, emergency contacts, regions, ABA routing, UPCs, cardholders,
// Hijri birthdates, expiry countdowns, SLA bundles, form labels, POs.

// -------------------------------------------------- person extras 3

/** Templated bio from one identity: name/age/job/city/country stay linked. */
export function generateBio(person: Person, place: Place, job: JobTitle, birthISO: string): Paired {
  const age = generateAge(birthISO);
  const verb = person.gender === "f" ? "تبلغ" : "يبلغ";
  return {
    en: `${person.fullEn} is a ${age}-year-old ${job.en} from ${place.city.en}, ${place.country.en}.`,
    ar: `${person.fullAr} ${job.ar} ${verb} ${toArabicDigits(age)} عامًا من ${place.city.ar}، ${place.country.ar}.`,
  };
}

const RELATIONS: { en: string; ar: string; g: Gender | "any" }[] = [
  { en: "Father", ar: "الأب", g: "m" },
  { en: "Mother", ar: "الأم", g: "f" },
  { en: "Brother", ar: "الأخ", g: "m" },
  { en: "Sister", ar: "الأخت", g: "f" },
  { en: "Spouse", ar: "الزوج", g: "m" },
  { en: "Spouse", ar: "الزوجة", g: "f" },
  { en: "Friend", ar: "صديق", g: "m" },
  { en: "Friend", ar: "صديقة", g: "f" },
];
export interface EmergencyContact {
  name: Paired;
  relation: Paired;
  phone: string;
  phoneAr: string;
}
export function generateEmergencyContact(country?: Country): EmergencyContact {
  const rel = pick(RELATIONS);
  const person = generatePerson(rel.g === "any" ? "any" : rel.g);
  const place = generatePlace(country?.code);
  const phone = generatePhone(place.country);
  return {
    name: { en: person.fullEn, ar: person.fullAr },
    relation: { en: rel.en, ar: rel.ar },
    phone, phoneAr: toArabicDigits(phone),
  };
}

// ------------------------------------------------ location extras 3

const REGIONS: Record<string, Paired[]> = {
  SA: [
    { en: "Riyadh Province", ar: "منطقة الرياض" },
    { en: "Makkah Province", ar: "منطقة مكة المكرمة" },
    { en: "Eastern Province", ar: "المنطقة الشرقية" },
    { en: "Asir", ar: "عسير" },
    { en: "Tabuk", ar: "تبوك" },
  ],
  EG: [
    { en: "Cairo Governorate", ar: "محافظة القاهرة" },
    { en: "Alexandria", ar: "الإسكندرية" },
    { en: "Giza", ar: "الجيزة" },
    { en: "Luxor", ar: "الأقصر" },
  ],
  AE: [
    { en: "Dubai", ar: "دبي" }, { en: "Abu Dhabi", ar: "أبوظبي" }, { en: "Sharjah", ar: "الشارقة" },
  ],
  JO: [
    { en: "Amman", ar: "عمّان" }, { en: "Zarqa", ar: "الزرقاء" }, { en: "Irbid", ar: "إربد" },
  ],
  MA: [
    { en: "Casablanca-Settat", ar: "الدار البيضاء-سطات" },
    { en: "Rabat-Salé", ar: "الرباط-سلا" },
    { en: "Marrakech-Safi", ar: "مراكش-آسفي" },
  ],
  KW: [
    { en: "Al Asimah", ar: "العاصمة" }, { en: "Hawalli", ar: "حولي" }, { en: "Al Ahmadi", ar: "الأحمدي" },
  ],
  QA: [{ en: "Doha", ar: "الدوحة" }, { en: "Al Rayyan", ar: "الريان" }],
  BH: [{ en: "Capital", ar: "العاصمة" }, { en: "Muharraq", ar: "المحرق" }],
  OM: [{ en: "Muscat", ar: "مسقط" }, { en: "Dhofar", ar: "ظفار" }],
  TN: [{ en: "Tunis", ar: "تونس" }, { en: "Sfax", ar: "صفاقس" }],
  DZ: [{ en: "Algiers", ar: "الجزائر" }, { en: "Oran", ar: "وهران" }],
  LB: [{ en: "Beirut", ar: "بيروت" }, { en: "Mount Lebanon", ar: "جبل لبنان" }],
};
export function generateRegion(country?: Country): Paired {
  const list = (country && REGIONS[country.code]) || pick(Object.values(REGIONS));
  return pick(list);
}

export function generateAddressShort(place: Place): Paired {
  return {
    en: `${place.city.en}, ${place.country.en}`,
    ar: `${place.city.ar}، ${place.country.ar}`,
  };
}

export function generateAddressMultiline(place: Place): Paired {
  return {
    en: `${place.building} ${place.street.en}\n${place.city.en} ${place.postal}\n${place.country.en}`,
    ar: `${place.street.ar} ${toArabicDigits(place.building)}\n${place.city.ar} ${toArabicDigits(place.postal)}\n${place.country.ar}`,
  };
}

// ------------------------------------------------- contact extras 3

/** a.alotaibi@… style alias of the same mailbox. */
export function generateEmailAlias(email: string): string {
  const [user, domain] = email.split("@");
  const parts = user.split(".");
  const alias = parts.length > 1 ? `${parts[0][0]}${parts.slice(1).join(".")}` : `${user[0]}${user}`;
  return `${alias}@${domain}`.toLowerCase();
}

// -------------------------------------------------- numbers extras 3

export function generateLocalizedPercent(decimals = 1): Paired {
  const v = (R() * 100).toFixed(Math.max(0, Math.min(3, decimals)));
  return { en: `${v}%`, ar: `${toArabicDigits(v).replace(".", "٫")}٪` };
}

export function generateAccountNo(): string {
  return Array.from({ length: 14 }, () => int(0, 9)).join("");
}

export function generateHeightImperial(heightCm: string): Paired {
  const totalIn = Number(heightCm) / 2.54;
  let ft = Math.floor(totalIn / 12);
  let inch = Math.round(totalIn - ft * 12);
  if (inch === 12) { ft += 1; inch = 0; }
  return { en: `${ft}'${inch}"`, ar: `${toArabicDigits(heightCm)} سم` };
}

export function generateWeightLbs(weightKg: string): Paired {
  const lbs = Math.round(Number(weightKg) * 2.20462);
  return { en: `${lbs} lbs`, ar: `${toArabicDigits(weightKg)} كغ` };
}

// -------------------------------------------------- strings extras 3

function upcCheckDigit(d11: string): string {
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += Number(d11[i]) * (i % 2 === 0 ? 3 : 1);
  return String((10 - (sum % 10)) % 10);
}
/** 12-digit UPC-A with a valid check digit. */
export function generateUpc(): string {
  const body = Array.from({ length: 11 }, () => int(0, 9)).join("");
  return body + upcCheckDigit(body);
}
export function upcValid(upc: string): boolean {
  const d = upc.replace(/\D/g, "");
  return d.length === 12 && upcCheckDigit(d.slice(0, 11)) === d.slice(-1);
}

/** 9-digit ABA routing number with a valid checksum. */
export function generateRouting(): string {
  const d = Array.from({ length: 8 }, (_, i) => (i === 0 ? int(1, 9) : int(0, 9)));
  const s = 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5]);
  return d.join("") + String((10 - (s % 10)) % 10);
}
export function routingValid(rtn: string): boolean {
  const d = rtn.replace(/\D/g, "").split("").map(Number);
  if (d.length !== 9) return false;
  return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
}

export function generateCardholder(firstEn: string, lastEn: string): string {
  return `${firstEn} ${lastEn}`.toUpperCase();
}

// ---------------------------------------------------- dates extras 3

export function generateBirthdateHijri(birthISO: string): Paired {
  return {
    en: formatHijri(new Date(`${birthISO}T00:00:00`), "en"),
    ar: formatHijri(new Date(`${birthISO}T00:00:00`), "ar"),
  };
}

export function generateExpiryCountdown(maxDays = 90): Paired {
  const days = int(0, Math.max(0, maxDays));
  if (days === 0) return { en: "Expires today", ar: "تنتهي اليوم" };
  return {
    en: `Expires in ${days} day${days === 1 ? "" : "s"}`,
    ar: `تنتهي بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")}`,
  };
}

export interface Sla {
  created: string;
  hours: number;
  deadline: string;
}
export function generateSla(): Sla {
  const hours = pick([4, 8, 24, 48]);
  const c = randomDateBetween(new Date(Date.now() - 30 * 864e5), new Date());
  const d = new Date(c.getTime() + hours * 3600e3);
  const f = (x: Date) =>
    `${toISO(x)}T${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}:00`;
  return { created: f(c), hours, deadline: f(d) };
}

// ------------------------------------------------------ text extras 3

const FIELD_LABELS: Paired[] = [
  { en: "First name", ar: "الاسم الأول" },
  { en: "Last name", ar: "اسم العائلة" },
  { en: "Email", ar: "البريد الإلكتروني" },
  { en: "Phone", ar: "رقم الجوال" },
  { en: "Password", ar: "كلمة المرور" },
  { en: "Submit", ar: "إرسال" },
  { en: "Cancel", ar: "إلغاء" },
  { en: "Search", ar: "بحث" },
  { en: "Save", ar: "حفظ" },
  { en: "Update", ar: "تحديث" },
  { en: "Delete", ar: "حذف" },
  { en: "Reset", ar: "إعادة تعيين" },
];
export function generateFieldLabels(count = 3): Paired[] {
  return pickMany(FIELD_LABELS, Math.max(1, Math.min(FIELD_LABELS.length, count)));
}

const PAGE_TITLES: Paired[] = [
  { en: "Login", ar: "تسجيل الدخول" },
  { en: "Dashboard", ar: "لوحة التحكم" },
  { en: "Checkout", ar: "إتمام الطلب" },
  { en: "Profile", ar: "الملف الشخصي" },
  { en: "Settings", ar: "الإعدادات" },
  { en: "Orders", ar: "الطلبات" },
  { en: "Reports", ar: "التقارير" },
  { en: "Users", ar: "المستخدمون" },
  { en: "Payments", ar: "المدفوعات" },
  { en: "Help", ar: "المساعدة" },
];
export function generatePageTitle(): Paired {
  return pick(PAGE_TITLES);
}

const TOASTS: Paired[] = [
  { en: "Saved successfully.", ar: "تم الحفظ بنجاح." },
  { en: "Deleted successfully.", ar: "تم الحذف بنجاح." },
  { en: "Updated successfully.", ar: "تم التحديث بنجاح." },
  { en: "Copied to clipboard.", ar: "تم النسخ إلى الحافظة." },
  { en: "Sent successfully.", ar: "تم الإرسال بنجاح." },
  { en: "Archived successfully.", ar: "تمت الأرشفة بنجاح." },
  { en: "Published successfully.", ar: "تم النشر بنجاح." },
  { en: "Logged out.", ar: "تم تسجيل الخروج." },
];
export function generateToast(): Paired {
  return pick(TOASTS);
}

export function generateConsent(): Paired {
  return pick([
    { en: "I agree to the terms and conditions.", ar: "أوافق على الشروط والأحكام." },
    { en: "I agree to the privacy policy.", ar: "أوافق على سياسة الخصوصية." },
  ]);
}

// -------------------------------------------------- business extras 3

export function generatePurchaseOrder(): string {
  return `PO-${new Date().getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`;
}

export interface Contract {
  no: string;
  start: string;
  end: string;
}
export function generateContract(): Contract {
  const start = randomDateBetween(new Date(Date.now() - 60 * 864e5), new Date(Date.now() + 30 * 864e5));
  const end = new Date(start.getTime());
  end.setFullYear(end.getFullYear() + 1);
  return {
    no: `CNT-${start.getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`,
    start: toISO(start),
    end: toISO(end),
  };
}

const INVOICE_TYPES: Paired[] = [
  { en: "Standard", ar: "ضريبية" },
  { en: "Simplified", ar: "مبسطة" },
];
export function generateInvoiceType(): Paired {
  return pick(INVOICE_TYPES);
}

const SHIPPING_METHODS: Paired[] = [
  { en: "Standard", ar: "عادي" },
  { en: "Express", ar: "سريع" },
  { en: "Same-day", ar: "نفس اليوم" },
  { en: "Overnight", ar: "بين عشية وضحاها" },
];
export function generateShippingMethod(): Paired {
  return pick(SHIPPING_METHODS);
}

const RETURN_REASONS: Paired[] = [
  { en: "Damaged", ar: "تالف" },
  { en: "Wrong item", ar: "الصنف غير صحيح" },
  { en: "Changed mind", ar: "تغيير الرأي" },
  { en: "Late delivery", ar: "تأخر التوصيل" },
  { en: "Missing parts", ar: "قطع ناقصة" },
];
export function generateReturnReason(): Paired {
  return pick(RETURN_REASONS);
}

const LOYALTY_TIERS: Paired[] = [
  { en: "Silver", ar: "فضية" },
  { en: "Gold", ar: "ذهبية" },
  { en: "Platinum", ar: "بلاتينية" },
  { en: "Diamond", ar: "ماسية" },
];
export function generateLoyaltyTier(): Paired {
  return pick(LOYALTY_TIERS);
}

// ============================================================ wave 6: more
// Middle names, signatures, DMS coords, short codes, emergency numbers,
// ratios, base conversions, temps, license keys, masked cards, Emirates ID,
// fiscal years, business days, stars, payslips, payment links, refunds.

// ------------------------------------------------- person extras 4

export function generateMiddleName(gender: Gender): PersonName {
  const pool = gender === "m" ? MALE_FIRST : gender === "f" ? FEMALE_FIRST : [...MALE_FIRST, ...FEMALE_FIRST];
  return pick(pool);
}

export function generateLastFirst(first: Paired, last: Paired): Paired {
  return { en: `${last.en}, ${first.en}`, ar: `${last.ar}، ${first.ar}` };
}

export function generateUsernameAlt(firstEn: string, lastEn: string): string {
  return `${(firstEn[0] ?? "x").toLowerCase()}${latin(lastEn)}${R() < 0.4 ? int(1, 99) : ""}`;
}

export interface EmailSignature {
  en: string;
  ar: string;
}
export function generateEmailSignature(person: Person, title: Title, job: JobTitle, company: Company, phone: string, email: string): EmailSignature {
  return {
    en: `${person.fullEn}\n${title.en} ${job.en} | ${company.en}\n${phone} | ${email}`,
    ar: `${person.fullAr}\n${title.ar} ${job.ar} | ${company.ar}\n${toArabicDigits(phone)} | ${email}`,
  };
}

// ------------------------------------------------ location extras 4

export function generateCoordsDms(lat: string, lng: string): Paired {
  const f = (v: string, pos: string, neg: string) => {
    const n = Math.abs(Number(v));
    const d = Math.floor(n);
    const m = Math.floor((n - d) * 60);
    const s = Math.round(((n - d) * 60 - m) * 60);
    return `${d}°${m}'${s}"${Number(v) >= 0 ? pos : neg}`;
  };
  return { en: `${f(lat, "N", "S")} ${f(lng, "E", "W")}`, ar: `${f(lat, "N", "S")} ${f(lng, "E", "W")}` };
}

// ------------------------------------------------- contact extras 4

export function generateShortCode(): string {
  const len = pick([4, 4, 4, 5]);
  let s = String(int(1, 9));
  while (s.length < len) s += int(0, 9);
  return s;
}

const EMERGENCY_NUMBERS: Record<string, string[]> = {
  SA: ["997", "998", "999", "911"],
  EG: ["122", "123", "180"],
  AE: ["997", "998", "999"],
  JO: ["911", "911", "911"],
  MA: ["15", "19", "177"],
  KW: ["112", "112", "112"],
  QA: ["999", "999", "999"],
  BH: ["999", "999", "999"],
  OM: ["9999", "9999", "9999"],
  TN: ["198", "197", "193"],
  DZ: ["14", "17", "1548"],
  LB: ["140", "125", "112"],
};
export function generateEmergencyNo(country?: Country): string {
  const list = (country && EMERGENCY_NUMBERS[country.code]) || ["911", "999", "112"];
  return pick(list);
}

export function generateTwitter(username: string): string {
  return `@${username.toLowerCase()}${R() < 0.3 ? int(1, 99) : ""}`;
}

// -------------------------------------------------- numbers extras 4

const COMMON_RATIOS = ["1:1", "4:3", "16:9", "21:9", "3:2"];
export function generateRatio(): string {
  return R() < 0.7 ? pick(COMMON_RATIOS) : `${int(1, 21)}:${int(1, 21)}`;
}

export interface NumberBases {
  dec: string;
  hex: string;
  bin: string;
}
export function generateNumberBases(max = 65535): NumberBases {
  const n = int(0, Math.max(1, max));
  return { dec: String(n), hex: n.toString(16).toUpperCase(), bin: n.toString(2) };
}

export function generateTemperature(): { en: string; ar: string } {
  const c = int(-10, 50);
  const f = Math.round((c * 9) / 5 + 32);
  return { en: `${c}°C / ${f}°F`, ar: `${toArabicDigits(String(c))}°م / ${toArabicDigits(String(f))}°ف` };
}

export function generateDistanceKmMiles(maxKm = 100): { en: string; ar: string } {
  const km = Math.round(R() * maxKm * 10) / 10;
  const mi = Math.round(km * 0.621371 * 10) / 10;
  return { en: `${km} km (${mi} mi)`, ar: `${toArabicDigits(String(km))} كم (${toArabicDigits(String(mi))} ميل)` };
}

// ---------------------------------------------------- strings extras 4

export function generateLicenseKey(): string {
  const g = () => generateAlphaNumeric(4).toUpperCase();
  return `${g()}-${g()}-${g()}-${g()}`;
}

export function generateMaskedCard(spaced: string): string {
  const digits = spaced.replace(/\D/g, "");
  return `**** **** **** ${digits.slice(-4)}`;
}

/** UAE Emirates ID: 784-YYYY-XXXXXXX-C. */
export function generateEmiratesId(): string {
  const year = int(1960, 2008);
  return `784-${year}-${String(int(1000000, 9999999))}-${int(0, 9)}`;
}

// ------------------------------------------------------ dates extras 4

export function generateFiscalYear(): Paired {
  const y = new Date().getFullYear() + (R() < 0.3 ? 1 : 0);
  return { en: `FY${String(y).slice(-2)}`, ar: `السنة المالية ${toArabicDigits(String(y))}` };
}

export function generateDaysUntil(maxDays = 180): { date: string; text: Paired } {
  const target = todayISO(int(1, Math.max(1, maxDays)));
  const days = Math.round((new Date(`${target}T00:00:00`).getTime() - new Date(todayISO(0)).getTime()) / 864e5);
  return {
    date: target,
    text: {
      en: `in ${days} day${days === 1 ? "" : "s"} (${target})`,
      ar: `بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")} (${toArabicDigits(target)})`,
    },
  };
}

function isWeekday(d: Date): boolean {
  const g = d.getDay();
  return g !== 5 && g !== 6; // Sun–Thu work week
}

/** Inclusive start/end with the count of Sun–Thu working days. */
export function generateBusinessDays(maxSpan = 30): { start: string; end: string; count: number } {
  const start = randomDateBetween(new Date(Date.now() - 60 * 864e5), new Date());
  const end = new Date(start.getTime() + int(0, Math.max(0, maxSpan)) * 864e5);
  let count = 0;
  for (let t = new Date(start.getTime()); t <= end; t.setDate(t.getDate() + 1)) {
    if (isWeekday(t)) count++;
  }
  return { start: toISO(start), end: toISO(end), count };
}

export function generateMonthBounds(): { first: string; last: string } {
  const d = randomDateBetween(new Date(2023, 0, 1), new Date());
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { first: toISO(first), last: toISO(last) };
}

// -------------------------------------------------------- text extras 4

export function generatePasswordRules(): Paired {
  return {
    en: "Password must be 8+ characters with a number and a symbol.",
    ar: "يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل وتتضمن رقمًا ورمزًا.",
  };
}

export function generateStars(): { rating: number; stars: string } {
  const r = int(1, 5);
  return { rating: r, stars: "★".repeat(r) + "☆".repeat(5 - r) };
}

export function generateStepOf(total = 5): Paired {
  const s = int(1, Math.max(1, total));
  return { en: `Step ${s} of ${total}`, ar: `الخطوة ${toArabicDigits(String(s))} من ${toArabicDigits(String(total))}` };
}

const SEARCH_PLACEHOLDERS: Paired[] = [
  { en: "Search products…", ar: "ابحث عن المنتجات…" },
  { en: "Search orders…", ar: "ابحث عن الطلبات…" },
  { en: "Type to search…", ar: "اكتب للبحث…" },
  { en: "Search by phone…", ar: "ابحث برقم الجوال…" },
  { en: "Search invoice no…", ar: "ابحث برقم الفاتورة…" },
];
export function generateSearchPlaceholder(): Paired {
  return pick(SEARCH_PLACEHOLDERS);
}

const CONFIRM_ACTIONS: Paired[] = [
  { en: "log out", ar: "تسجيل الخروج" },
  { en: "delete your account", ar: "حذف حسابك" },
  { en: "cancel this order", ar: "إلغاء هذا الطلب" },
  { en: "reset your password", ar: "إعادة تعيين كلمة المرور" },
  { en: "archive this project", ar: "أرشفة هذا المشروع" },
  { en: "export this report", ar: "تصدير هذا التقرير" },
];
export function generateConfirm(): Paired {
  const a = pick(CONFIRM_ACTIONS);
  return {
    en: `Are you sure you want to ${a.en}?`,
    ar: `هل أنت متأكد أنك تريد ${a.ar}؟`,
  };
}

// ---------------------------------------------------- business extras 4

export interface Payslip {
  basicEn: string; basicAr: string;
  allowancesEn: string; allowancesAr: string;
  deductionsEn: string; deductionsAr: string;
  netEn: string; netAr: string;
}
export function generatePayslip(country?: Country): Payslip {
  const c = country ?? pick(COUNTRIES);
  const basic = int(5000, 30000);
  const housing = Math.round(basic * 0.25);
  const transport = Math.round(basic * 0.1);
  const gosi = Math.round(basic * 0.09);
  const net = basic + housing + transport - gosi;
  return {
    basicEn: `${moneyFmt(basic)} ${c.currency}`, basicAr: moneyAr(basic, c.currency),
    allowancesEn: `${moneyFmt(housing + transport)} ${c.currency}`, allowancesAr: moneyAr(housing + transport, c.currency),
    deductionsEn: `${moneyFmt(gosi)} ${c.currency}`, deductionsAr: moneyAr(gosi, c.currency),
    netEn: `${moneyFmt(net)} ${c.currency}`, netAr: moneyAr(net, c.currency),
  };
}

export interface DeliveryEta {
  order: string;
  eta: string;
  etaAr: string;
}
export function generateDeliveryEta(): DeliveryEta {
  const order = todayISO(-int(0, 10));
  const eta = todayISO(int(2, 7));
  return { order, eta, etaAr: toArabicDigits(eta) };
}

export function generatePaymentLink(invoiceNo: string, companyEn?: string): string {
  const domain = generateDomain(companyEn).split("/")[0];
  return `https://pay.${domain}/${invoiceNo}`;
}

export interface Refund {
  id: string;
  order: string;
  amountEn: string;
  amountAr: string;
}
export function generateRefund(orderNo: string, totalEn: string, totalAr: string): Refund {
  return { id: generateRefundId(), order: orderNo, amountEn: totalEn, amountAr: totalAr };
}

// ============================================================ wave 7: more
// ULIDs, check-digit VINs, secondary numbers, day-of-year, week/quarter
// bounds, time-ago, form hints, pagination, file sizes, bank statements,
// amortized loans, vCards.

// --------------------------------------------------- numbers extras 4

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
}
export function generatePrime(min = 2, max = 1000): string {
  const lo = Math.max(2, Math.min(min, max));
  const hi = Math.max(lo, Math.max(min, max));
  for (let tries = 0; tries < 200; tries++) {
    const n = int(lo, hi);
    if (isPrime(n)) return String(n);
  }
  return "2";
}

// --------------------------------------------------- strings extras 4

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let _ulidLastMs = -1;
let _ulidLastRand: number[] | null = null;
/** 26-char time-ordered ULID (monotonic within the same millisecond). */
export function generateUlid(): string {
  let ms = Date.now();
  let rand: number[];
  if (ms === _ulidLastMs && _ulidLastRand) {
    rand = [..._ulidLastRand];
    for (let i = rand.length - 1; i >= 0; i--) {
      rand[i] = (rand[i] + 1) % 32;
      if (rand[i] !== 0) break;
    }
  } else {
    rand = Array.from({ length: 16 }, () => int(0, 31));
  }
  _ulidLastMs = ms;
  _ulidLastRand = [...rand];
  let t = BigInt(ms);
  let time = "";
  for (let i = 0; i < 10; i++) { time = CROCKFORD[Number(t % 32n)] + time; t = t / 32n; }
  return time + rand.map((n) => CROCKFORD[n]).join("");
}
export function ulidValid(u: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/.test(u);
}

export function generateFilePath(): string {
  const y = new Date().getFullYear();
  const m = String(int(1, 12)).padStart(2, "0");
  return `uploads/${y}/${m}/${generateFileName()}`;
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  zip: "application/zip", txt: "text/plain",
};
export function generateMimeType(fileName: string): string {
  return MIME_BY_EXT[fileName.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
}

const VIN_MAP: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4,
  N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
};
const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
function vinCheckDigit(body17: string): string {
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const ch = body17[i];
    const v = ch >= "0" && ch <= "9" ? Number(ch) : (VIN_MAP[ch] ?? 0);
    sum += v * VIN_WEIGHTS[i];
  }
  const r = sum % 11;
  return r === 10 ? "X" : String(r);
}
/** 17-char VIN with a valid ISO 3779 check digit (no I/O/Q). */
export function generateVin(): string {
  const chars = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
  const arr = Array.from({ length: 17 }, () => chars[int(0, chars.length - 1)]);
  arr[8] = "0";
  arr[8] = vinCheckDigit(arr.join(""));
  return arr.join("");
}
export function vinValid(vin: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) && vinCheckDigit(vin) === vin[8];
}

// ------------------------------------------------ location extras 4

/** Saudi national-address secondary number (4 digits). */
export function generateSecondaryNo(): string {
  return String(int(0, 9999)).padStart(4, "0");
}

// ---------------------------------------------------- dates extras 4

export function generateDayOfYear(): { date: string; day: string } {
  const d = randomDateBetween(new Date(2023, 0, 1), new Date());
  const start = new Date(d.getFullYear(), 0, 1);
  const doy = Math.floor((d.getTime() - start.getTime()) / 864e5) + 1;
  return { date: toISO(d), day: String(doy) };
}

/** Sunday–Saturday week containing a random date. */
export function generateWeekBounds(): { start: string; end: string } {
  const d = randomDateBetween(new Date(2023, 0, 1), new Date());
  const start = new Date(d.getTime());
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 6);
  return { start: toISO(start), end: toISO(end) };
}

export function generateQuarterBounds(year?: number): { quarter: Paired; start: string; end: string } {
  const y = year ?? int(2023, new Date().getFullYear());
  const qi = int(0, 3);
  const m1 = qi * 3;
  const lastDay = new Date(y, m1 + 3, 0).getDate();
  const f = (m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return { quarter: QUARTERS[qi], start: f(m1 + 1, 1), end: f(m1 + 3, lastDay) };
}

export function generateTimeAgo(maxHours = 72): Paired {
  const mins = int(0, Math.max(1, maxHours) * 60);
  if (mins < 1) return { en: "just now", ar: "الآن" };
  if (mins < 60) return { en: `${mins} minute${mins === 1 ? "" : "s"} ago`, ar: `منذ ${arCount(mins, "دقيقة", "دقيقتان", "دقائق", "دقيقة")}` };
  const h = Math.floor(mins / 60);
  if (h < 24) return { en: `${h} hour${h === 1 ? "" : "s"} ago`, ar: `منذ ${arCount(h, "ساعة", "ساعتان", "ساعات", "ساعة")}` };
  const d = Math.floor(h / 24);
  if (d < 7) return { en: `${d} day${d === 1 ? "" : "s"} ago`, ar: `منذ ${arCount(d, "يوم", "يومان", "أيام", "يوماً")}` };
  const w = Math.floor(d / 7);
  if (w < 5) return { en: `${w} week${w === 1 ? "" : "s"} ago`, ar: `منذ ${arCount(w, "أسبوع", "أسبوعان", "أسابيع", "أسبوعاً")}` };
  const mo = Math.floor(d / 30);
  return { en: `${mo} month${mo === 1 ? "" : "s"} ago`, ar: `منذ ${arCount(mo, "شهر", "شهران", "شهور", "شهراً")}` };
}

// ------------------------------------------------------ text extras 4

const FIELD_HINTS: Paired[] = [
  { en: "e.g. Ahmad", ar: "مثال: أحمد" },
  { en: "name@example.com", ar: "name@example.com" },
  { en: "+966 5X XXX XXXX", ar: "+٩٦٦ ٥X XXX XXXX" },
  { en: "Min. 8 characters", ar: "٨ أحرف على الأقل" },
  { en: "6-digit code", ar: "رمز من ٦ أرقام" },
  { en: "Card expiry MM/YY", ar: "انتهاء البطاقة شهر/سنة" },
  { en: "Try: STC, Mobily, Zain", ar: "جرّب: STC، موبايلي، زين" },
];
export function generateFieldHint(): Paired {
  return pick(FIELD_HINTS);
}

export function generatePagination(total = 10): Paired {
  const p = int(1, Math.max(1, total));
  return { en: `Page ${p} of ${total}`, ar: `صفحة ${toArabicDigits(String(p))} من ${toArabicDigits(String(total))}` };
}

export function generateResultsCount(): Paired {
  const shown = int(5, 20);
  const total = shown + int(0, 5000);
  return {
    en: `1–${shown} of ${total.toLocaleString("en-US")} results`,
    ar: `١–${toArabicDigits(String(shown))} من ${toArabicDigits(total.toLocaleString("en-US"))} نتيجة`,
  };
}

const STRENGTHS: Paired[] = [
  { en: "Weak", ar: "ضعيفة" },
  { en: "Medium", ar: "متوسطة" },
  { en: "Strong", ar: "قوية" },
];
export function generatePasswordStrength(): Paired {
  return pick(STRENGTHS);
}

export function generateFileSize(maxBytes = 5_000_000_000): Paired {
  const b = int(100, Math.max(101, maxBytes));
  const units: [number, string, string][] = [
    [1e9, "GB", "ج.ب"], [1e6, "MB", "م.ب"], [1e3, "KB", "ك.ب"], [1, "B", "ب"],
  ];
  const [div, enU, arU] = units.find(([d]) => b >= d) ?? units[3];
  const v = div === 1 ? String(b) : (b / div).toFixed(1);
  return { en: `${v} ${enU}`, ar: `${toArabicDigits(v).replace(".", "٫")} ${arU}` };
}

// -------------------------------------------------- business extras 4

export interface StatementLine {
  date: string;
  descEn: string;
  descAr: string;
  amountEn: string;
  amountAr: string;
}
const STMT_DESCS: { en: string; ar: string; lo: number; hi: number }[] = [
  { en: "Salary deposit", ar: "إيداع راتب", lo: 5000, hi: 20000 },
  { en: "ATM withdrawal", ar: "سحب صراف", lo: -2000, hi: -200 },
  { en: "Bank transfer", ar: "تحويل بنكي", lo: -5000, hi: -100 },
  { en: "Card purchase", ar: "مشتريات بطاقة", lo: -800, hi: -20 },
  { en: "Refund", ar: "استرداد", lo: 50, hi: 500 },
  { en: "Service fee", ar: "رسوم خدمة", lo: -150, hi: -10 },
  { en: "Salary advance", ar: "سلفة راتب", lo: 500, hi: 2000 },
  { en: "Mobile top-up", ar: "شحن جوال", lo: -100, hi: -10 },
];
export interface BankStatement {
  lines: StatementLine[];
  balanceEn: string;
  balanceAr: string;
}
export function generateBankStatement(country?: Country): BankStatement {
  const c = country ?? pick(COUNTRIES);
  let bal = int(1000, 20000);
  const lines: StatementLine[] = [];
  for (let i = 0; i < 3; i++) {
    const t = pick(STMT_DESCS);
    const amt = int(Math.min(t.lo, t.hi), Math.max(t.lo, t.hi));
    bal = Math.round((bal + amt) * 100) / 100;
    const d = todayISO(-int(0, 30));
    lines.push({
      date: d,
      descEn: t.en, descAr: t.ar,
      amountEn: `${moneyFmt(amt)} ${c.currency}`,
      amountAr: `${moneyAr(amt, c.currency)}`,
    });
  }
  return {
    lines,
    balanceEn: `${moneyFmt(bal)} ${c.currency}`,
    balanceAr: moneyAr(bal, c.currency),
  };
}

export interface Loan {
  amountEn: string; amountAr: string;
  months: string;
  rate: string;
  monthlyEn: string; monthlyAr: string;
}
export function generateLoan(country?: Country): Loan {
  const c = country ?? pick(COUNTRIES);
  const amount = Math.round(int(10000, 500000) / 100) * 100;
  const months = pick([12, 24, 36, 48, 60]);
  const annual = pick([3.5, 4, 4.5, 5, 6]);
  const r = annual / 12 / 100;
  const pmt = Math.round((amount * r) / (1 - Math.pow(1 + r, -months)) * 100) / 100;
  return {
    amountEn: `${moneyFmt(amount)} ${c.currency}`, amountAr: moneyAr(amount, c.currency),
    months: String(months),
    rate: `${annual}%`,
    monthlyEn: `${moneyFmt(pmt)} ${c.currency}/mo`, monthlyAr: `${moneyAr(pmt, c.currency)}/شهرياً`,
  };
}

export function generateVCard(person: Person, title: Title, job: JobTitle, company: Company, phone: string, email: string): string {
  const clean = (s: string) => s.replace(/[\n;]/g, " ").trim();
  return [
    "BEGIN:VCARD", "VERSION:3.0",
    `FN:${clean(person.fullEn)}`,
    `TITLE:${clean(title.en)} ${clean(job.en)}`,
    `ORG:${clean(company.en)}`,
    `TEL;TYPE=CELL:${phone.replace(/\s/g, "")}`,
    `EMAIL:${email}`,
    "END:VCARD",
  ].join("\n");
}

// ============================================================ wave 8: more
// Flag emoji, locale tags, SIP/social handles, role inboxes, BMI, apparel
// sizes, BIC containers, bills of lading, Arabic slugs, paydays, holidays,
// pluralized counts, discounted bundles, budgets, KPIs, leave, overtime.

// ------------------------------------------------- person extras 5

const APPAREL_SIZES: Paired[] = [
  { en: "XS", ar: "صغير جدًا" },
  { en: "S", ar: "صغير" }, { en: "M", ar: "متوسط" }, { en: "L", ar: "كبير" },
  { en: "XL", ar: "كبير جدًا" }, { en: "XXL", ar: "كبير جدًا جدًا" },
];
export function generateClothingSize(): Paired {
  return pick(APPAREL_SIZES);
}

/** BMI from metric height/weight + WHO category, paired. */
export function generateBmi(heightCm: string, weightKg: string): { bmi: Paired; category: Paired } {
  const bmi = Number(weightKg) / Math.pow(Number(heightCm) / 100, 2);
  const v = (Math.round(bmi * 10) / 10).toFixed(1);
  const cat: Paired =
    bmi < 18.5 ? { en: "Underweight", ar: "نقص الوزن" } :
    bmi < 25 ? { en: "Normal", ar: "طبيعي" } :
    bmi < 30 ? { en: "Overweight", ar: "زيادة الوزن" } :
    { en: "Obese", ar: "سمنة" };
  return { bmi: { en: v, ar: toArabicDigits(v) }, category: cat };
}

// ------------------------------------------------ location extras 5

export function generateFlagEmoji(countryCode: string): string {
  return String.fromCodePoint(...countryCode.toUpperCase().split("").map((c) => 127462 + c.charCodeAt(0) - 65));
}

export function generateLocaleTag(countryCode: string): string {
  return `${R() < 0.8 ? "ar" : "en"}-${countryCode.toUpperCase()}`;
}

// ------------------------------------------------- contact extras 4

export function generateSipUri(username: string, domain: string): string {
  return `sip:${username.toLowerCase()}@${domain}`;
}

export function generateInstagram(firstEn: string, lastEn: string): string {
  return `https://instagram.com/${latin(firstEn)}.${latin(lastEn)}`.toLowerCase();
}

export function generateFacebook(firstEn: string, lastEn: string): string {
  return `https://facebook.com/${latin(firstEn)}${latin(lastEn)}`.toLowerCase();
}

export function generateRoleEmail(role: "support" | "info" | "sales", domain: string): string {
  return `${role}@${domain}`.toLowerCase();
}

// -------------------------------------------------- strings extras 5

const BIC_VALUES: Record<string, number> = {
  A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19, J: 20, K: 21,
  L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29, S: 30, T: 31, U: 32, V: 34,
  W: 35, X: 36, Y: 37, Z: 38,
};
function bicCheckDigit(code10: string): string {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = code10[i];
    const v = ch >= "0" && ch <= "9" ? Number(ch) : (BIC_VALUES[ch] ?? 0);
    sum += v * Math.pow(2, i);
  }
  return String((sum % 11) % 10);
}
/** ISO 6346 container number: owner(3) + category + serial(6) + check. */
export function generateContainerNo(): string {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O/Q (ambiguous in print)
  const pick3 = () => `${L[int(0, L.length - 1)]}${L[int(0, L.length - 1)]}${L[int(0, L.length - 1)]}`;
  const body = `${pick3()}${pick(["U", "J", "Z"])}${Array.from({ length: 6 }, () => int(0, 9)).join("")}`;
  return body + bicCheckDigit(body);
}
export function containerValid(no: string): boolean {
  const d = no.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  return d.length === 11 && bicCheckDigit(d.slice(0, 10)) === d.slice(-1);
}

/** Bill of lading number: 3-letter carrier prefix + 7 digits (no I/O/Q). */
export function generateBlNumber(): string {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return `${L[int(0, L.length - 1)]}${L[int(0, L.length - 1)]}${L[int(0, L.length - 1)]}${String(int(1000000, 9999999))}`;
}

/** URL-friendly slug that keeps Arabic script: "أحمد العتيبي" → "أحمد-العتيبي". */
export function generateArabicSlug(textAr: string): string {
  return textAr.trim().replace(/\s+/g, "-").replace(/[^؀-ۿ0-9A-Za-z\-_]+/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "") || "رابط";
}

// ---------------------------------------------------- dates extras 5

/** Monthly salary-transfer day (27th): this month if still ahead, else next. */
export function generatePayday(): string {
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 27);
  const d = now.getDate() <= 27 ? thisMonth : new Date(now.getFullYear(), now.getMonth() + 1, 27);
  return toISO(d);
}

/** Next Friday or Saturday (weekend in SA/Gulf). */
export function generateWeekendDay(): { date: string; day: Paired } {
  const fri = R() < 0.6;
  const d = new Date();
  const delta = (fri ? 5 : 6) - d.getDay();
  d.setDate(d.getDate() + (delta <= 0 ? delta + 7 : delta));
  return {
    date: toISO(d),
    day: fri ? { en: "Friday", ar: "الجمعة" } : { en: "Saturday", ar: "السبت" },
  };
}

// ------------------------------------------------------ text extras 5

export function generateCookieNotice(): Paired {
  return {
    en: "We use cookies to improve your experience.",
    ar: "نستخدم ملفات تعريف الارتباط لتحسين تجربتك.",
  };
}

export function generateNotFound(): Paired {
  return { en: "404 — Page not found.", ar: "٤٠٤ — الصفحة غير موجودة." };
}

export function generateLoadingText(): Paired {
  return { en: "Loading…", ar: "جارٍ التحميل…" };
}

export function generateCartCount(max = 50): Paired {
  const n = int(0, Math.max(0, max));
  const en = n === 1 ? "1 item in cart" : `${n} items in cart`;
  return { en, ar: `${arCount(n, "عنصر", "عنصران", "عناصر", "عنصرًا")} في السلة` };
}

export function generateNotifCount(max = 20): Paired {
  const n = int(1, Math.max(1, max));
  const en = `You have ${n} new message${n === 1 ? "" : "s"}`;
  const ar = n === 1 ? "لديك رسالة جديدة" : n === 2 ? "لديك رسالتان جديدتان" : `لديك ${toArabicDigits(String(n))} رسائل جديدة`;
  return { en, ar };
}

// -------------------------------------------------- business extras 5

export interface DiscountedPrice {
  originalEn: string; originalAr: string;
  pct: string;
  finalEn: string; finalAr: string;
  saveEn: string; saveAr: string;
}
export function generateDiscountedPrice(country?: Country): DiscountedPrice {
  const c = country ?? pick(COUNTRIES);
  const original = Math.round(R() * 900 * 100) / 100 + 100;
  const pct = pick([10, 15, 20, 25, 30, 50]);
  const fin = Math.round(original * (1 - pct / 100) * 100) / 100;
  const save = Math.round((original - fin) * 100) / 100;
  return {
    originalEn: `${moneyFmt(original)} ${c.currency}`, originalAr: moneyAr(original, c.currency),
    pct: `${pct}%`,
    finalEn: `${moneyFmt(fin)} ${c.currency}`, finalAr: moneyAr(fin, c.currency),
    saveEn: `${moneyFmt(save)} ${c.currency}`, saveAr: moneyAr(save, c.currency),
  };
}

export interface Budget {
  allocatedEn: string; allocatedAr: string;
  spentEn: string; spentAr: string;
  remainingEn: string; remainingAr: string;
}
export function generateBudget(country?: Country): Budget {
  const c = country ?? pick(COUNTRIES);
  const allocated = Math.round(int(50, 500) * 1000);
  const spent = Math.round(allocated * (0.3 + R() * 0.65));
  const remaining = allocated - spent;
  return {
    allocatedEn: `${moneyFmt(allocated)} ${c.currency}`, allocatedAr: moneyAr(allocated, c.currency),
    spentEn: `${moneyFmt(spent)} ${c.currency}`, spentAr: moneyAr(spent, c.currency),
    remainingEn: `${moneyFmt(remaining)} ${c.currency}`, remainingAr: moneyAr(remaining, c.currency),
  };
}

export interface SalesTarget {
  targetEn: string; targetAr: string;
  actualEn: string; actualAr: string;
  pctEn: string; pctAr: string;
}
export function generateSalesTarget(country?: Country): SalesTarget {
  const c = country ?? pick(COUNTRIES);
  const target = Math.round(int(100, 1000) * 1000);
  const actual = Math.round(target * (0.4 + R() * 0.8));
  const pct = (actual / target * 100).toFixed(1);
  return {
    targetEn: `${moneyFmt(target)} ${c.currency}`, targetAr: moneyAr(target, c.currency),
    actualEn: `${moneyFmt(actual)} ${c.currency}`, actualAr: moneyAr(actual, c.currency),
    pctEn: `${pct}% achieved`, pctAr: `تم تحقيق ${toArabicDigits(pct)}٪`,
  };
}

export interface LeaveBalance {
  total: string;
  used: string;
  remaining: string;
}
export function generateLeaveBalance(totalDays = 30): LeaveBalance {
  const total = Math.max(1, totalDays);
  const used = int(0, Math.min(20, total));
  return {
    total: `${total} days`,
    used: `${used} days`,
    remaining: `${total - used} days`,
  };
}
export function localizeDays(en: string): string {
  const n = Number(en.split(" ")[0]);
  if (!Number.isFinite(n)) return toArabicDigits(en);
  return `${toArabicDigits(String(n))} ${n === 1 ? "يوم" : n === 2 ? "يومان" : n <= 10 ? "أيام" : "يوماً"}`;
}

export interface Overtime {
  hours: string;
  rateEn: string; rateAr: string;
  totalEn: string; totalAr: string;
}
export function generateOvertime(country?: Country): Overtime {
  const c = country ?? pick(COUNTRIES);
  const hours = int(1, 40);
  const rate = pick([50, 75, 100, 125, 150]);
  const total = hours * rate;
  return {
    hours: `${hours}h`,
    rateEn: `${moneyFmt(rate)} ${c.currency}/h`, rateAr: `${moneyAr(rate, c.currency)}/ساعة`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
  };
}

// ============================================================ wave 9: more
// Spoken languages, landmarks, bounding boxes, cron, FNV hashes, deep and
// promo links, anniversaries, pluralized notifications, breadcrumbs, chat
// messages, commissions.

// ------------------------------------------------- person extras 6

const SPOKEN_LANGS: Paired[] = [
  { en: "Arabic", ar: "العربية" },
  { en: "English", ar: "الإنجليزية" },
  { en: "Urdu", ar: "الأردية" },
  { en: "Hindi", ar: "الهندية" },
  { en: "Tagalog", ar: "التاغالوغية" },
  { en: "French", ar: "الفرنسية" },
  { en: "Bengali", ar: "البنغالية" },
  { en: "Turkish", ar: "التركية" },
];
export function generateSpokenLanguages(): Paired {
  const langs = pickMany(SPOKEN_LANGS, int(1, 3));
  return {
    en: langs.map((l) => l.en).join(", "),
    ar: langs.map((l) => l.ar).join("، "),
  };
}

// ------------------------------------------------ location extras 6

const LANDMARKS: Paired[] = [
  { en: "Kingdom Centre", ar: "برج المملكة" },
  { en: "Al Faisaliah Tower", ar: "برج الفيصلية" },
  { en: "Pyramids of Giza", ar: "أهرامات الجيزة" },
  { en: "Cairo Tower", ar: "برج القاهرة" },
  { en: "Burj Khalifa", ar: "برج خليفة" },
  { en: "Dubai Mall", ar: "دبي مول" },
  { en: "Amman Citadel", ar: "قلعة عمّان" },
  { en: "King Fahd Causeway", ar: "جسر الملك فهد" },
  { en: "Al Masmak Fort", ar: "قصر المصمك" },
  { en: "Jeddah Corniche", ar: "كورنيش جدة" },
  { en: "Qaitbay Citadel", ar: "قلعة قايتباي" },
  { en: "Sheikh Zayed Mosque", ar: "جامع الشيخ زايد" },
];
export function generateLandmark(): { name: Paired; distanceEn: string; distanceAr: string } {
  const name = pick(LANDMARKS);
  const km = (Math.round(R() * 200) / 10 + 0.2).toFixed(1);
  return {
    name,
    distanceEn: `${km} km away`,
    distanceAr: `على بعد ${toArabicDigits(km)} كم`,
  };
}

export interface BBox {
  swLat: string; swLng: string;
  neLat: string; neLng: string;
}
export function generateBbox(city: City, halfSpan = 0.05): BBox {
  const f = (v: number) => v.toFixed(6);
  return {
    swLat: f(city.lat - halfSpan), swLng: f(city.lng - halfSpan),
    neLat: f(city.lat + halfSpan), neLng: f(city.lng + halfSpan),
  };
}

export function generateDeliveryRadius(): Paired {
  const km = int(1, 15);
  return { en: `${km} km`, ar: `${toArabicDigits(String(km))} كم` };
}

// ------------------------------------------------- contact extras 6

export function generateAltPhone(country: Country): string {
  return generatePhone(country);
}

const CONTACT_TIMES: Paired[] = [
  { en: "Morning", ar: "صباحًا" },
  { en: "Afternoon", ar: "ظهرًا" },
  { en: "Evening", ar: "مساءً" },
];
export function generatePreferredContactTime(): Paired {
  return pick(CONTACT_TIMES);
}

export function generateSnapchat(username: string): string {
  return `https://snapchat.com/add/${username.toLowerCase()}`;
}

export function generateTiktok(username: string): string {
  return `https://tiktok.com/@${username.toLowerCase()}`;
}

// -------------------------------------------------- numbers extras 6

export function generateQueueTicket(): string {
  return `${"ABCDE"[int(0, 4)]}-${int(100, 999)}`;
}

export function generateBatchNo(): string {
  return `LOT-${new Date().getFullYear()}-${String(int(100, 999))}`;
}

export function generateSpeed(): { en: string; ar: string } {
  const kmh = int(10, 220);
  const mph = Math.round(kmh * 0.621371);
  return { en: `${kmh} km/h (${mph} mph)`, ar: `${toArabicDigits(String(kmh))} كم/س (${toArabicDigits(String(mph))} ميل/س)` };
}

// ---------------------------------------------------- strings extras 6

/** 32-bit FNV-1a hash (sync) — cache keys, partitions, smoke checks. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
export function generateFnv(input?: string): { input: string; hash: string } {
  const text = input ?? generateSlug(R() < 0.5 ? 2 : 3);
  return { input: text, hash: fnv1a(text) };
}

const CRONS: { expr: string; desc: Paired }[] = [
  { expr: "0 9 * * 1-5", desc: { en: "Weekdays at 09:00", ar: "أيام العمل الساعة ٩ صباحًا" } },
  { expr: "*/15 * * * *", desc: { en: "Every 15 minutes", ar: "كل ١٥ دقيقة" } },
  { expr: "0 0 1 * *", desc: { en: "Monthly on the 1st", ar: "شهريًا في الأول" } },
  { expr: "30 2 * * 0", desc: { en: "Sundays at 02:30", ar: "الأحد الساعة ٢:٣٠ صباحًا" } },
  { expr: "0 */6 * * *", desc: { en: "Every 6 hours", ar: "كل ٦ ساعات" } },
];
export function generateCron(): { expr: string; desc: Paired } {
  return pick(CRONS);
}

export function generatePromoLink(couponCode: string, domain: string): string {
  return `https://${domain}/sale?code=${couponCode}`;
}

export function generateDeepLink(sku: string): string {
  return `app://product/${sku}`;
}

// ------------------------------------------------------ dates extras 6

export interface Anniversary {
  hireDate: string;
  years: string;
  probationEnd: string;
}
export function generateAnniversary(maxYears = 20): Anniversary {
  const hire = randomDateBetween(new Date(Date.now() - Math.max(1, maxYears) * 365.25 * 864e5), new Date(Date.now() - 100 * 864e5));
  const now = new Date();
  let years = now.getFullYear() - hire.getFullYear();
  if (now.getMonth() < hire.getMonth() || (now.getMonth() === hire.getMonth() && now.getDate() < hire.getDate())) years--;
  const prob = new Date(hire.getTime());
  prob.setDate(prob.getDate() + 90);
  return { hireDate: toISO(hire), years: String(Math.max(0, years)), probationEnd: toISO(prob) };
}

// -------------------------------------------------------- text extras 6

export function generateNoResults(queryEn: string, queryAr: string): Paired {
  return {
    en: `No results for "${queryEn}"`,
    ar: `لا توجد نتائج عن "${queryAr}"`,
  };
}

const SORT_OPTIONS: Paired[] = [
  { en: "Newest", ar: "الأحدث" },
  { en: "Price: Low to High", ar: "السعر: من الأقل للأعلى" },
  { en: "Price: High to Low", ar: "السعر: من الأعلى للأقل" },
  { en: "Most popular", ar: "الأكثر شعبية" },
  { en: "Top rated", ar: "الأعلى تقييمًا" },
  { en: "Discount first", ar: "الخصومات أولًا" },
  { en: "Nearest first", ar: "الأقرب أولًا" },
  { en: "Oldest", ar: "الأقدم" },
];
export function generateSortOption(): Paired {
  return pick(SORT_OPTIONS);
}

const CRUMB_SEGMENTS: Paired[] = [
  { en: "Home", ar: "الرئيسية" },
  { en: "Products", ar: "المنتجات" },
  { en: "Cart", ar: "السلة" },
  { en: "Checkout", ar: "إتمام الطلب" },
  { en: "Profile", ar: "الملف الشخصي" },
  { en: "Settings", ar: "الإعدادات" },
  { en: "Orders", ar: "الطلبات" },
  { en: "Support", ar: "الدعم" },
  { en: "Reports", ar: "التقارير" },
  { en: "Help", ar: "المساعدة" },
];
export function generateBreadcrumb(): Paired {
  const segs = pickMany(CRUMB_SEGMENTS, int(2, 4));
  return { en: segs.map((s) => s.en).join(" / "), ar: segs.map((s) => s.ar).join(" / ") };
}

export function generateNotifItem(): { title: Paired; time: Paired } {
  return { title: generateToast(), time: generateTimeAgo(72) };
}

export interface ChatMessage {
  fromEn: string; fromAr: string;
  textEn: string; textAr: string;
  time: string;
}
export function generateChatMessage(person: Person): ChatMessage {
  const s = generateSentence();
  return {
    fromEn: person.fullEn, fromAr: person.fullAr,
    textEn: s.en, textAr: s.ar,
    time: generateTime24(),
  };
}

// ---------------------------------------------------- business extras 6

export interface Commission {
  dealEn: string; dealAr: string;
  rate: string;
  commissionEn: string; commissionAr: string;
}
export function generateCommission(country?: Country): Commission {
  const c = country ?? pick(COUNTRIES);
  const deal = Math.round(int(10000, 500000) / 100) * 100;
  const rate = pick([2, 3, 5, 10]);
  const amount = Math.round(deal * rate / 100);
  return {
    dealEn: `${moneyFmt(deal)} ${c.currency}`, dealAr: moneyAr(deal, c.currency),
    rate: `${rate}%`,
    commissionEn: `${moneyFmt(amount)} ${c.currency}`, commissionAr: moneyAr(amount, c.currency),
  };
}

// ============================================================ wave 10: more
// Appearance, elevations, haversine, GPA, tips, device specs, referrals,
// webhooks, leap days, warranties, trials, shipment bundles, thresholds.

// ------------------------------------------------- person extras 7

const HAIR_COLORS: Paired[] = [
  { en: "Black", ar: "أسود" }, { en: "Dark brown", ar: "بني داكن" },
  { en: "Brown", ar: "بني" }, { en: "Auburn", ar: "كستنائي" },
  { en: "Gray", ar: "رمادي" },
];
export function generateHairColor(): Paired {
  return pick(HAIR_COLORS);
}

const EYE_COLORS: Paired[] = [
  { en: "Brown", ar: "بني" }, { en: "Dark brown", ar: "بني داكن" },
  { en: "Black", ar: "أسود" }, { en: "Hazel", ar: "عسلي" },
  { en: "Green", ar: "أخضر" },
];
export function generateEyeColor(): Paired {
  return pick(EYE_COLORS);
}

/** EU size + US equivalent (EU − 33, rounded). */
export function generateShoeSize(): { eu: string; us: string } {
  const eu = int(36, 48);
  return { eu: `EU ${eu}`, us: `US ${eu - 33}` };
}

// ------------------------------------------------ location extras 7

export function generateElevation(): Paired {
  const m = int(0, 3000);
  return { en: `${m.toLocaleString("en-US")} m`, ar: `${toArabicDigits(m.toLocaleString("en-US"))} م` };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r((lat2 - lat1) / 2)) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r((lng2 - lng1) / 2)) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface CityDistance {
  fromEn: string; fromAr: string;
  toEn: string; toAr: string;
  kmEn: string; kmAr: string;
}
export function generateCityDistance(country?: Country): CityDistance {
  const c = country ?? pick(COUNTRIES);
  const a = pick(c.cities);
  let b = pick(c.cities);
  for (let i = 0; i < 6 && b.en === a.en; i++) b = pick(c.cities);
  const km = Math.round(haversineKm(a.lat, a.lng, b.lat, b.lng) * 10) / 10;
  return {
    fromEn: a.en, fromAr: a.ar, toEn: b.en, toAr: b.ar,
    kmEn: `${moneyFmt(km)} km`, kmAr: `${toArabicDigits(moneyFmt(km))} كم`,
  };
}

const TZ_ABBR: Record<string, string> = {
  "Asia/Riyadh": "AST", "Africa/Cairo": "EET", "Asia/Dubai": "GST",
  "Asia/Amman": "EET", "Africa/Casablanca": "+01", "Asia/Kuwait": "AST",
  "Asia/Qatar": "AST", "Asia/Bahrain": "AST", "Asia/Muscat": "GST",
  "Africa/Tunis": "CET", "Africa/Algiers": "CET", "Asia/Beirut": "EET",
};
export function generateTzAbbr(timezone: string): string {
  return TZ_ABBR[timezone] ?? "UTC+3";
}

const CONTINENTS: Record<string, Paired> = {
  SA: { en: "Asia", ar: "آسيا" }, EG: { en: "Africa", ar: "أفريقيا" },
  AE: { en: "Asia", ar: "آسيا" }, JO: { en: "Asia", ar: "آسيا" },
  MA: { en: "Africa", ar: "أفريقيا" }, KW: { en: "Asia", ar: "آسيا" },
  QA: { en: "Asia", ar: "آسيا" }, BH: { en: "Asia", ar: "آسيا" },
  OM: { en: "Asia", ar: "آسيا" }, TN: { en: "Africa", ar: "أفريقيا" },
  DZ: { en: "Africa", ar: "أفريقيا" }, LB: { en: "Asia", ar: "آسيا" },
};
export function generateContinent(countryCode: string): Paired {
  return CONTINENTS[countryCode] ?? { en: "Asia", ar: "آسيا" };
}

// ------------------------------------------------- contact extras 7

export function generateSmsSender(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const len = int(3, 11);
  let s = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[int(0, 25)];
  while (s.length < len) s += chars[int(0, chars.length - 1)];
  return s;
}

/** MMI/USSD service code, e.g. *144# (balance inquiry style). */
export function generateUssd(): string {
  return `*${int(100, 199)}#`;
}

// -------------------------------------------------- numbers extras 7

const GRADES: { min: number; en: string; ar: string }[] = [
  { min: 4.5, en: "A+", ar: "ممتاز مرتفع" },
  { min: 4.0, en: "A", ar: "ممتاز" },
  { min: 3.5, en: "B+", ar: "جيد جدًا مرتفع" },
  { min: 3.0, en: "B", ar: "جيد جدًا" },
  { min: 2.5, en: "C+", ar: "جيد مرتفع" },
  { min: 2.0, en: "C", ar: "جيد" },
  { min: 0, en: "F", ar: "راسب" },
];
export interface Gpa {
  valueEn: string; valueAr: string;
  gradeEn: string; gradeAr: string;
}
/** Saudi 5.0-scale GPA + letter grade. */
export function generateGpa(): Gpa {
  const v = Math.round(R() * 500) / 100;
  const g = GRADES.find((x) => v >= x.min) ?? GRADES[GRADES.length - 1];
  return {
    valueEn: `${v.toFixed(2)} / 5.00`, valueAr: `${toArabicDigits(v.toFixed(2))} / ٥٫٠٠`,
    gradeEn: g.en, gradeAr: g.ar,
  };
}

export interface TipCalc {
  billEn: string; billAr: string;
  pct: string;
  tipEn: string; tipAr: string;
  totalEn: string; totalAr: string;
  splitEn: string; splitAr: string;
}
export function generateTip(peopleMax = 4): TipCalc {
  const bill = Math.round((R() * 490 + 10) * 100) / 100;
  const pct = pick([0, 10, 12, 15]);
  const tip = Math.round(bill * (pct / 100) * 100) / 100;
  const total = Math.round((bill + tip) * 100) / 100;
  const n = int(1, Math.max(1, peopleMax));
  const per = Math.round((total / n) * 100) / 100;
  return {
    billEn: `${moneyFmt(bill)} SAR`, billAr: moneyAr(bill, "SAR"),
    pct: `${pct}%`,
    tipEn: `${moneyFmt(tip)} SAR`, tipAr: moneyAr(tip, "SAR"),
    totalEn: `${moneyFmt(total)} SAR`, totalAr: moneyAr(total, "SAR"),
    splitEn: n === 1 ? "1 person" : `${moneyFmt(per)} each × ${n}`,
    splitAr: n === 1 ? "شخص واحد" : `${moneyAr(per, "SAR")} لكل شخص × ${toArabicDigits(String(n))}`,
  };
}

export function generateMileage(maxKm = 300000): Paired {
  const v = int(0, Math.max(0, maxKm));
  return { en: `${v.toLocaleString("en-US")} km`, ar: `${toArabicDigits(v.toLocaleString("en-US"))} كم` };
}

export function generateStorage(): Paired {
  return pick([
    { en: "128 GB", ar: "١٢٨ جيجابايت" }, { en: "256 GB", ar: "٢٥٦ جيجابايت" },
    { en: "512 GB", ar: "٥١٢ جيجابايت" }, { en: "1 TB", ar: "١ تيرابايت" },
  ]);
}

export function generateRam(): Paired {
  return pick([
    { en: "4 GB", ar: "٤ جيجابايت" }, { en: "6 GB", ar: "٦ جيجابايت" },
    { en: "8 GB", ar: "٨ جيجابايت" }, { en: "12 GB", ar: "١٢ جيجابايت" },
    { en: "16 GB", ar: "١٦ جيجابايت" },
  ]);
}

export function generateScreenSize(): Paired {
  const v = pick(["5.4", "6.1", "6.7", "6.9", "10.9", "11.0", "13.0"]);
  return { en: `${v}"`, ar: `${toArabicDigits(v)} بوصة` };
}

// -------------------------------------------------- strings extras 7

export function generateReferralCode(): string {
  return `REF-${generateAlphaNumeric(6).toUpperCase()}`;
}

export function generateReferralLink(code: string, domain: string): string {
  return `https://${domain}/r/${code}`;
}

export function generateShortUrl(): string {
  return `https://sho.rt/${generateAlphaNumeric(6)}`;
}

export interface Utm {
  full: string;
  source: string;
}
const UTM_SOURCES = ["google", "twitter", "snapchat", "tiktok", "instagram", "email", "sms"];
export function generateUtm(campaign?: string): Utm {
  const source = pick(UTM_SOURCES);
  const medium = source === "email" ? "email" : source === "sms" ? "sms" : pick(["cpc", "social"]);
  const camp = campaign ?? generateSlug(2);
  return { full: `?utm_source=${source}&utm_medium=${medium}&utm_campaign=${camp}`, source };
}

const WEBHOOKS: { en: string; ar: string }[] = [
  { en: "order.created", ar: "تم إنشاء الطلب" },
  { en: "order.shipped", ar: "تم شحن الطلب" },
  { en: "payment.succeeded", ar: "نجح الدفع" },
  { en: "payment.failed", ar: "فشل الدفع" },
  { en: "refund.issued", ar: "تم إصدار الاسترداد" },
];
export function generateWebhook(): { event: string; desc: Paired } {
  const w = pick(WEBHOOKS);
  return { event: w.en, desc: { en: w.en, ar: w.ar } };
}

const API_RESOURCES = ["users", "orders", "products", "payments", "sessions", "reports"];
export interface ApiEndpoint {
  method: string;
  path: string;
  status: number;
}
export function generateApiEndpoint(versionMax = 3): ApiEndpoint {
  const v = int(1, Math.max(1, versionMax));
  const r = pick(API_RESOURCES);
  const read = R() < 0.6;
  if (read) return { method: pick(["GET", "GET", "GET", "DELETE"]), path: `/api/v${v}/${r}/{id}`, status: 200 };
  return { method: "POST", path: `/api/v${v}/${r}`, status: 201 };
}

// ------------------------------------------------------ dates extras 7

export function generateLeapDay(): string {
  const years = [2000, 2004, 2008, 2012, 2016, 2020, 2024, 2028];
  return `${pick(years)}-02-29`;
}

export interface Warranty {
  purchase: string;
  years: string;
  expiry: string;
}
export function generateWarranty(yearsMax = 5): Warranty {
  const purchase = todayISO(-int(0, 730));
  const d = new Date(`${purchase}T00:00:00`);
  const years = int(1, Math.max(1, yearsMax));
  d.setFullYear(d.getFullYear() + years);
  return { purchase, years: `${years}`, expiry: toISO(d) };
}

// -------------------------------------------------------- text extras 7

export function generateShareText(productEn: string, productAr: string, url: string): Paired {
  return {
    en: `Check out ${productEn}! ${url}`,
    ar: `شاهد ${productAr}! ${url}`,
  };
}

export function generateOfflineNotice(): Paired {
  return { en: "You're offline. Reconnect to continue.", ar: "أنت غير متصل. أعد الاتصال للمتابعة." };
}

export function generateUpdateNotice(version: string): Paired {
  return {
    en: `Version ${version} is available. Update now?`,
    ar: `يتوفر الإصدار ${toArabicDigits(version)} الآن. هل تريد التحديث؟`,
  };
}

export function generateLoginGreeting(firstEn: string, firstAr: string, lastLoginISO: string): Paired {
  return {
    en: `Welcome back, ${firstEn}! Last login: ${lastLoginISO}`,
    ar: `مرحبًا بعودتك، ${firstAr}! آخر تسجيل دخول: ${toArabicDigits(lastLoginISO)}`,
  };
}

export function generateTrialDays(maxDays = 14): Paired {
  const n = int(1, Math.max(1, maxDays));
  return {
    en: n === 1 ? "1 day left in your trial" : `${n} days left in your trial`,
    ar: n === 1 ? "بقي يوم واحد على تجربتك" : n === 2 ? "بقي يومان على تجربتك" : `بقي ${toArabicDigits(String(n))} أيام على تجربتك`,
  };
}

export function generateShipmentStatus(tracking: string, pastISO: string): Paired {
  const st = pick([
    { en: "Shipped", ar: "تم الشحن" },
    { en: "Out for delivery", ar: "خارج للتوصيل" },
    { en: "Delivered", ar: "تم التوصيل" },
  ]);
  return {
    en: `${tracking}: ${st.en} (updated ${pastISO})`,
    ar: `${tracking}: ${st.ar} (آخر تحديث ${toArabicDigits(pastISO)})`,
  };
}

// ---------------------------------------------------- business extras 7

export interface DeliveryFee {
  cartEn: string; cartAr: string;
  thresholdEn: string; thresholdAr: string;
  feeEn: string; feeAr: string;
  free: boolean;
}
/** Delivery fee rule: free at/above threshold, flat fee below. */
export function generateDeliveryFee(threshold = 100, fee = 25): DeliveryFee {
  const cart = Math.round((R() * 300 + 10) * 100) / 100;
  const cur = "SAR";
  const free = cart >= threshold;
  return {
    cartEn: `${moneyFmt(cart)} ${cur}`, cartAr: moneyAr(cart, cur),
    thresholdEn: `${moneyFmt(threshold)} ${cur}`, thresholdAr: moneyAr(threshold, cur),
    feeEn: free ? "Free" : `${moneyFmt(fee)} ${cur}`,
    feeAr: free ? "مجاني" : moneyAr(fee, cur),
    free,
  };
}

// ============================================================ wave 10: more
// Vehicle/property/job/hotel/flight bundles, training domain (courses,
// exams, certificates), meetings, birthdays, anniversaries, alerts.

// ------------------------------------------------- person extras 7

export function generateMaidenName(gender: Gender, currentLastEn: string, currentLastAr: string): Paired {
  if (gender !== "f") return { en: currentLastEn, ar: currentLastAr };
  let alt = pick(LAST_NAMES);
  for (let i = 0; i < 6 && (alt.en === currentLastEn || alt.ar === currentLastAr); i++) alt = pick(LAST_NAMES);
  return alt;
}

// ------------------------------------------------ location extras 7

const AIRPORTS: { code: string; city: Paired }[] = [
  { code: "RUH", city: { en: "Riyadh", ar: "الرياض" } },
  { code: "JED", city: { en: "Jeddah", ar: "جدة" } },
  { code: "DMM", city: { en: "Dammam", ar: "الدمام" } },
  { code: "CAI", city: { en: "Cairo", ar: "القاهرة" } },
  { code: "HBE", city: { en: "Alexandria", ar: "الإسكندرية" } },
  { code: "DXB", city: { en: "Dubai", ar: "دبي" } },
  { code: "AUH", city: { en: "Abu Dhabi", ar: "أبوظبي" } },
  { code: "AMM", city: { en: "Amman", ar: "عمّان" } },
  { code: "CMN", city: { en: "Casablanca", ar: "الدار البيضاء" } },
  { code: "KWI", city: { en: "Kuwait City", ar: "مدينة الكويت" } },
  { code: "DOH", city: { en: "Doha", ar: "الدوحة" } },
  { code: "BAH", city: { en: "Manama", ar: "المنامة" } },
  { code: "MCT", city: { en: "Muscat", ar: "مسقط" } },
  { code: "TUN", city: { en: "Tunis", ar: "تونس" } },
  { code: "ALG", city: { en: "Algiers", ar: "الجزائر" } },
  { code: "BEY", city: { en: "Beirut", ar: "بيروت" } },
  { code: "MED", city: { en: "Medina", ar: "المدينة المنورة" } },
  { code: "TIF", city: { en: "Taif", ar: "الطائف" } },
  { code: "SSH", city: { en: "Sharm El Sheikh", ar: "شرم الشيخ" } },
  { code: "LXR", city: { en: "Luxor", ar: "الأقصر" } },
  { code: "YNB", city: { en: "Yanbu", ar: "ينبع" } },
  { code: "AHB", city: { en: "Abha", ar: "أبها" } },
];
export function generateAirport(): { code: string; city: Paired } {
  return pick(AIRPORTS);
}

// -------------------------------------------------- business extras 6

const CAR_MAKES: { en: string; ar: string; models: string[] }[] = [
  { en: "Toyota", ar: "تويوتا", models: ["Camry", "Corolla", "Land Cruiser", "Hilux"] },
  { en: "Hyundai", ar: "هيونداي", models: ["Elantra", "Sonata", "Tucson", "Accent"] },
  { en: "Kia", ar: "كيا", models: ["K5", "Cerato", "Sportage", "Rio"] },
  { en: "Nissan", ar: "نيسان", models: ["Altima", "Patrol", "Sunny", "Maxima"] },
  { en: "Ford", ar: "فورد", models: ["Explorer", "F-150", "Mustang", "Taurus"] },
  { en: "Chevrolet", ar: "شفروليه", models: ["Tahoe", "Malibu", "Cruze", "Suburban"] },
  { en: "Honda", ar: "هوندا", models: ["Civic", "Accord", "CR-V", "City"] },
  { en: "Mazda", ar: "مازدا", models: ["Mazda3", "Mazda6", "CX-5"] },
];
export interface Vehicle {
  makeEn: string; makeAr: string;
  model: string;
  year: string;
  colorEn: string; colorAr: string;
  plate: string;
}
export function generateVehicle(country?: Country): Vehicle {
  const m = pick(CAR_MAKES);
  const col = generateColor();
  return {
    makeEn: m.en, makeAr: m.ar,
    model: pick(m.models),
    year: String(int(2015, new Date().getFullYear())),
    colorEn: col.name.en, colorAr: col.name.ar,
    plate: generateLicensePlate(country?.code),
  };
}

const PROPERTY_KINDS: Paired[] = [
  { en: "Apartment", ar: "شقة" },
  { en: "Villa", ar: "فيلا" },
  { en: "Duplex", ar: "دوبلكس" },
  { en: "Studio", ar: "استوديو" },
  { en: "Townhouse", ar: "تاون هاوس" },
  { en: "Penthouse", ar: "بنتهاوس" },
];
export interface Property {
  kindEn: string; kindAr: string;
  bedrooms: string; bathrooms: string;
  areaEn: string; areaAr: string;
  rentEn: string; rentAr: string;
}
export function generateProperty(country?: Country): Property {
  const c = country ?? pick(COUNTRIES);
  const kind = pick(PROPERTY_KINDS);
  const bed = kind.en === "Studio" ? 1 : int(1, 5);
  const bath = Math.max(1, Math.min(bed, int(1, 4)));
  const area = int(60, 500);
  const rent = Math.round((area * int(90, 220)) / 100) * 100;
  return {
    kindEn: kind.en, kindAr: kind.ar,
    bedrooms: String(bed), bathrooms: String(bath),
    areaEn: `${area} m²`, areaAr: `${toArabicDigits(String(area))} م²`,
    rentEn: `${moneyFmt(rent)} ${c.currency}/yr`, rentAr: `${moneyAr(rent, c.currency)}/سنة`,
  };
}

const JOB_TYPES: Paired[] = [
  { en: "Full-time", ar: "دوام كامل" },
  { en: "Part-time", ar: "دوام جزئي" },
  { en: "Contract", ar: "عقد" },
  { en: "Remote", ar: "عن بُعد" },
  { en: "Freelance", ar: "عمل حر" },
  { en: "Internship", ar: "تدريب" },
];
export interface JobAd {
  titleEn: string; titleAr: string;
  companyEn: string; companyAr: string;
  typeEn: string; typeAr: string;
  cityEn: string; cityAr: string;
  salaryEn: string; salaryAr: string;
}
export function generateJobAd(country?: Country): JobAd {
  const c = country ?? pick(COUNTRIES);
  const job = pick(JOBS);
  const company = pick(COMPANIES);
  const type = pick(JOB_TYPES);
  const city = pick(c.cities);
  const sal = generateSalary(c);
  return {
    titleEn: job.en, titleAr: job.ar,
    companyEn: company.en, companyAr: company.ar,
    typeEn: type.en, typeAr: type.ar,
    cityEn: city.en, cityAr: city.ar,
    salaryEn: sal.en, salaryAr: sal.ar,
  };
}

const CABINS: Paired[] = [
  { en: "Economy", ar: "الاقتصادية" },
  { en: "Business", ar: "الأعمال" },
  { en: "First", ar: "الأولى" },
];
export interface FlightSearch {
  fromCode: string; fromEn: string; fromAr: string;
  toCode: string; toEn: string; toAr: string;
  date: string;
  passengers: string;
  cabinEn: string; cabinAr: string;
}
export function generateFlightSearch(): FlightSearch {
  const a = pick(AIRPORTS);
  let b = pick(AIRPORTS);
  for (let i = 0; i < 8 && b.code === a.code; i++) b = pick(AIRPORTS);
  const cabin = pick(CABINS);
  return {
    fromCode: a.code, fromEn: a.city.en, fromAr: a.city.ar,
    toCode: b.code, toEn: b.city.en, toAr: b.city.ar,
    date: randomFutureISO(180),
    passengers: String(int(1, 6)),
    cabinEn: cabin.en, cabinAr: cabin.ar,
  };
}

export interface HotelSearch {
  cityEn: string; cityAr: string;
  checkin: string; nights: string; checkout: string;
  guests: string; rooms: string;
}
export function generateHotelSearch(country?: Country): HotelSearch {
  const c = country ?? pick(COUNTRIES);
  const city = pick(c.cities);
  const checkin = randomFutureISO(180);
  const nights = int(1, 14);
  const out = new Date(`${checkin}T00:00:00`);
  out.setDate(out.getDate() + nights);
  const guests = int(1, 4);
  return {
    cityEn: city.en, cityAr: city.ar,
    checkin, nights: String(nights), checkout: toISO(out),
    guests: String(guests), rooms: String(Math.min(guests, int(1, 2))),
  };
}

// ---------------------------------------------------- training domain

const COURSE_TITLES: Paired[] = [
  { en: "ISTQB Foundation", ar: "أساسيات ISTQB" },
  { en: "Robot Framework Basics", ar: "أساسيات Robot Framework" },
  { en: "API Testing with Postman", ar: "اختبار الواجهات مع Postman" },
  { en: "Playwright Automation", ar: "الأتمتة مع Playwright" },
  { en: "Agile Essentials", ar: "أساسيات أجايل" },
  { en: "SQL for Testers", ar: "SQL للمختبرين" },
  { en: "DevOps for QA", ar: "ديف أوبس للمختبرين" },
  { en: "Mobile Testing Masterclass", ar: "احتراف اختبار الجوال" },
  { en: "Security Testing Basics", ar: "أساسيات اختبار الأمان" },
  { en: "Performance Testing with JMeter", ar: "اختبار الأداء مع JMeter" },
];
const TRAINING_PROVIDERS: Paired[] = [
  { en: "New Horizons", ar: "نيو هورايزن" },
  { en: "Al Khaleej Training", ar: "الخليج للتدريب" },
  { en: "SCTAE Academy", ar: "أكاديمية SCTAE" },
  { en: "Knowledge Hub", ar: "مركز المعرفة" },
  { en: "SDAcademy", ar: "أكاديمية SDA" },
  { en: "TestCrew Institute", ar: "معهد تيست كرو" },
];
export interface Course {
  titleEn: string; titleAr: string;
  providerEn: string; providerAr: string;
  hours: string;
  priceEn: string; priceAr: string;
}
export function generateCourse(country?: Country): Course {
  const c = country ?? pick(COUNTRIES);
  const t = pick(COURSE_TITLES);
  const p = pick(TRAINING_PROVIDERS);
  const hours = pick([8, 12, 20, 30, 40]);
  const price = hours * int(40, 70);
  return {
    titleEn: t.en, titleAr: t.ar,
    providerEn: p.en, providerAr: p.ar,
    hours: `${hours}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export interface ExamResult {
  courseEn: string; courseAr: string;
  score: string;
  gradeEn: string; gradeAr: string;
  resultEn: string; resultAr: string;
}
export function generateExamResult(): ExamResult {
  const t = pick(COURSE_TITLES);
  const score = int(0, 100);
  const passed = score >= 60;
  const grade = score >= 90 ? { en: "A", ar: "ممتاز" } : score >= 80 ? { en: "B", ar: "جيد جدًا" } : score >= 70 ? { en: "C", ar: "جيد" } : score >= 60 ? { en: "D", ar: "مقبول" } : { en: "F", ar: "راسب" };
  return {
    courseEn: t.en, courseAr: t.ar,
    score: `${score}/100`,
    gradeEn: grade.en, gradeAr: grade.ar,
    resultEn: passed ? "Pass" : "Fail", resultAr: passed ? "ناجح" : "راسب",
  };
}

export interface Certificate {
  titleEn: string; titleAr: string;
  no: string;
  date: string;
}
export function generateCertificate(): Certificate {
  const t = pick(COURSE_TITLES);
  const d = randomPastISO(730);
  return {
    titleEn: t.en, titleAr: t.ar,
    no: `CRT-${d.slice(0, 4)}-${String(int(1000, 9999))}`,
    date: d,
  };
}

// ------------------------------------------------------ dates extras 7

export interface Meeting {
  titleEn: string; titleAr: string;
  start: string;
  durationMin: string;
  end: string;
  link: string;
}
const MEETING_TITLES: Paired[] = [
  { en: "Sprint Planning", ar: "اجتماع تخطيط السبرنت" },
  { en: "Daily Standup", ar: "الاجتماع اليومي" },
  { en: "Sprint Review", ar: "استعراض السبرنت" },
  { en: "Test Strategy Sync", ar: "مزامنة استراتيجية الاختبار" },
  { en: "Release Readiness", ar: "اجتماع الجاهزية للإصدار" },
  { en: "Bug Triage", ar: "فرز العيوب" },
  { en: "Client Demo", ar: "عرض العميل" },
  { en: "Sprint Retro", ar: "مراجعة السبرنت" },
  { en: "One-on-One", ar: "اجتماع فردي" },
];
export function generateMeeting(): Meeting {
  const t = pick(MEETING_TITLES);
  const start = new Date(randomFutureISO(30) + "T00:00:00");
  start.setHours(int(8, 16), pick([0, 15, 30, 45]), 0, 0);
  const dur = pick([15, 30, 45, 60, 90]);
  const end = new Date(start.getTime() + dur * 60000);
  const f = (d: Date) => `${toISO(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const id = `${generateAlphaNumeric(3).toLowerCase()}-${generateAlphaNumeric(4).toLowerCase()}-${generateAlphaNumeric(3).toLowerCase()}`;
  return {
    titleEn: t.en, titleAr: t.ar,
    start: f(start), durationMin: `${dur}`,
    end: f(end), link: `https://meet.example.com/${id}`,
  };
}

const HOLIDAYS: { en: string; ar: string; m: number; d: number; cc: string[] }[] = [
  { en: "Founding Day", ar: "يوم التأسيس", m: 2, d: 22, cc: ["SA"] },
  { en: "National Day", ar: "اليوم الوطني", m: 9, d: 23, cc: ["SA"] },
  { en: "Revolution Day", ar: "عيد الثورة", m: 7, d: 23, cc: ["EG"] },
  { en: "National Day", ar: "اليوم الوطني", m: 12, d: 2, cc: ["AE", "QA"] },
  { en: "Independence Day", ar: "عيد الاستقلال", m: 5, d: 25, cc: ["JO"] },
  { en: "National Day", ar: "العيد الوطني", m: 2, d: 25, cc: ["KW"] },
  { en: "National Day", ar: "اليوم الوطني", m: 11, d: 18, cc: ["OM"] },
  { en: "National Day", ar: "العيد الوطني", m: 12, d: 16, cc: ["BH"] },
  { en: "Independence Day", ar: "عيد الاستقلال", m: 3, d: 20, cc: ["TN"] },
  { en: "Independence Day", ar: "عيد الاستقلال", m: 7, d: 5, cc: ["DZ"] },
  { en: "Independence Day", ar: "عيد الاستقلال", m: 11, d: 22, cc: ["LB"] },
  { en: "Throne Day", ar: "عيد العرش", m: 7, d: 30, cc: ["MA"] },
];
export function generateHoliday(country?: Country): { name: Paired; date: string } {
  const pool = country ? HOLIDAYS.filter((h) => h.cc.includes(country.code)) : HOLIDAYS;
  const h = pick(pool.length ? pool : HOLIDAYS);
  const now = new Date();
  let y = now.getFullYear();
  const thisYear = new Date(y, h.m - 1, h.d);
  if (thisYear.getTime() < now.getTime() - 864e5) y++;
  const mm = String(h.m).padStart(2, "0");
  const dd = String(h.d).padStart(2, "0");
  return { name: { en: h.en, ar: h.ar }, date: `${y}-${mm}-${dd}` };
}

export function generateBirthdayGreeting(firstEn: string, firstAr: string, turningAge: number): Paired {
  return {
    en: `Happy birthday, ${firstEn}! Turning ${turningAge} today!`,
    ar: `عيد ميلاد سعيد، ${firstAr}! تبلغ ${toArabicDigits(String(turningAge))} اليوم!`,
  };
}

export function generateUpcomingBirthday(birthISO: string): { date: string; turning: string } {
  const b = new Date(`${birthISO}T00:00:00`);
  const now = new Date();
  let y = now.getFullYear();
  let next = new Date(y, b.getMonth(), Math.min(b.getDate(), 28));
  if (next.getTime() < now.getTime() - 864e5) next = new Date(y + 1, b.getMonth(), Math.min(b.getDate(), 28));
  return { date: toISO(next), turning: String(next.getFullYear() - b.getFullYear()) };
}

export function generateWorkAnniversary(hireISO: string, companyEn: string, companyAr: string): Paired {
  const h = new Date(`${hireISO}T00:00:00`);
  const now = new Date();
  let years = now.getFullYear() - h.getFullYear();
  if (now.getMonth() < h.getMonth() || (now.getMonth() === h.getMonth() && now.getDate() < h.getDate())) years--;
  years = Math.max(1, years);
  return {
    en: `${years} year${years === 1 ? "" : "s"} at ${companyEn}! Congratulations!`,
    ar: `${toArabicDigits(String(years))} ${years === 1 ? "سنة" : years === 2 ? "سنتان" : "سنوات"} في ${companyAr}! تهانينا!`,
  };
}

// -------------------------------------------------------- text extras 7

export function generatePriceAlert(productEn: string, productAr: string, pct: number): Paired {
  return {
    en: `Price drop: ${productEn} is ${pct}% off today!`,
    ar: `انخفاض السعر: ${productAr} بخصم ${toArabicDigits(String(pct))}% اليوم!`,
  };
}

export function generateBackInStock(productEn: string, productAr: string): Paired {
  return { en: `${productEn} is back in stock!`, ar: `${productAr} عاد إلى المخزون!` };
}

export function generateDeliveryInstructions(): Paired {
  return pick([
    { en: "Leave at the door.", ar: "اتركه عند الباب." },
    { en: "Call on arrival.", ar: "اتصل عند الوصول." },
    { en: "Hand to security.", ar: "سلّمه للأمن." },
    { en: "Leave with neighbor.", ar: "اتركه مع الجار." },
    { en: "Keep refrigerated.", ar: "يُحفظ مبرّدًا." },
  ]);
}

export function generateGiftMessage(): Paired {
  return pick([
    { en: "Happy birthday! Enjoy!", ar: "عيد ميلاد سعيد! استمتع!" },
    { en: "Congratulations!", ar: "مبارك!" },
    { en: "With love.", ar: "مع الحب." },
    { en: "Get well soon.", ar: "بالشفاء العاجل." },
    { en: "Best wishes.", ar: "أطيب التمنيات." },
    { en: "Ramadan Kareem.", ar: "رمضان كريم." },
    { en: "Eid Mubarak.", ar: "عيد مبارك." },
  ]);
}

// ============================================================ wave 11: more
// Hobbies, children, plus-codes, next working day, tips, FX conversion,
// zakat, savings goals, beneficiaries, event tickets, error codes,
// validation summaries, price filters, holiday greetings, traffic fines.

const HOBBIES: Paired[] = [
  { en: "Reading", ar: "القراءة" },
  { en: "Traveling", ar: "السفر" },
  { en: "Football", ar: "كرة القدم" },
  { en: "Gaming", ar: "الألعاب" },
  { en: "Cooking", ar: "الطهي" },
  { en: "Photography", ar: "التصوير" },
  { en: "Swimming", ar: "السباحة" },
  { en: "Calligraphy", ar: "الخط العربي" },
  { en: "Chess", ar: "الشطرنج" },
  { en: "Hiking", ar: "المشي الجبلي" },
  { en: "Fishing", ar: "الصيد" },
  { en: "Gardening", ar: "البستنة" },
];
export function generateHobbies(count = 3): Paired {
  const hs = pickMany(HOBBIES, Math.max(1, Math.min(HOBBIES.length, count)));
  return { en: hs.map((h) => h.en).join(", "), ar: hs.map((h) => h.ar).join("، ") };
}

export function generateChildren(max = 6): { count: string; labelEn: string; labelAr: string } {
  const n = int(0, Math.max(0, max));
  return {
    count: String(n),
    labelEn: n === 1 ? "1 child" : `${n} children`,
    labelAr: n === 1 ? "طفل واحد" : n === 2 ? "طفلان" : `‏${toArabicDigits(String(n))} أطفال`,
  };
}

const OLC_ABC = "23456789CFGHJMPQRVWX";
/** Open Location Code (plus code), precision 10. */
export function generatePlusCode(lat: number, lng: number, len = 10): string {
  let la = Math.max(-90, Math.min(90, lat));
  let lo = lng;
  while (lo < -180) lo += 360;
  while (lo >= 180) lo -= 360;
  if (la >= 90) la = 90 - 1e-9;
  let latN = (la + 90) / 180;
  let lngN = (lo + 180) / 360;
  let code = "";
  const pairs = Math.ceil(Math.max(2, Math.min(10, len)) / 2);
  for (let i = 0; i < pairs; i++) {
    latN *= 20; lngN *= 20;
    const laD = Math.min(19, Math.floor(latN));
    const lnD = Math.min(19, Math.floor(lngN));
    code += OLC_ABC[laD] + OLC_ABC[lnD];
    latN -= laD; lngN -= lnD;
  }
  return code.slice(0, 8) + "+" + code.slice(8, 10);
}
export function plusCodeValid(code: string): boolean {
  return /^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2}$/.test(code);
}

const SUN_THU = [0, 1, 2, 3, 4];
/** Next working day (Sun–Thu) strictly after the given date. */
export function generateNextWorkingDay(fromISO?: string): string {
  const d = fromISO ? new Date(`${fromISO}T00:00:00`) : new Date();
  if (isNaN(d.getTime())) return toISO(new Date());
  do { d.setDate(d.getDate() + 1); } while (!SUN_THU.includes(d.getDay()));
  return toISO(d);
}


export interface Conversion {
  pairEn: string; pairAr: string;
  amountEn: string; amountAr: string;
  rate: string;
  resultEn: string; resultAr: string;
}
export function generateConversion(): Conversion {
  const fx = pick(FX_RATES);
  const [fromC, toC] = fx.pairEn.split("/");
  const amount = Math.round(R() * 9900 * 100) / 100 + 100;
  const converted = Math.round(amount * Number(fx.rate) * 100) / 100;
  return {
    pairEn: fx.pairEn, pairAr: fx.pairAr,
    amountEn: `${moneyFmt(amount)} ${fromC}`, amountAr: `${moneyAr(amount, fromC)}`,
    rate: fx.rate,
    resultEn: `${moneyFmt(converted)} ${toC}`, resultAr: `${moneyAr(converted, toC)}`,
  };
}

export interface Zakat {
  savingsEn: string; savingsAr: string;
  dueEn: string; dueAr: string;
}
export function generateZakat(country?: Country): Zakat {
  const c = country ?? pick(COUNTRIES);
  const savings = Math.round(int(10000, 500000) / 100) * 100;
  const due = Math.round(savings * 0.025 * 100) / 100;
  return {
    savingsEn: `${moneyFmt(savings)} ${c.currency}`, savingsAr: moneyAr(savings, c.currency),
    dueEn: `${moneyFmt(due)} ${c.currency}`, dueAr: moneyAr(due, c.currency),
  };
}

export interface SavingsGoal {
  targetEn: string; targetAr: string;
  currentEn: string; currentAr: string;
  pct: string;
}
export function generateSavingsGoal(country?: Country): SavingsGoal {
  const c = country ?? pick(COUNTRIES);
  const target = Math.round(int(50, 500) * 1000);
  const current = Math.round(target * (0.1 + R() * 0.85));
  const pct = ((current / target) * 100).toFixed(1);
  return {
    targetEn: `${moneyFmt(target)} ${c.currency}`, targetAr: moneyAr(target, c.currency),
    currentEn: `${moneyFmt(current)} ${c.currency}`, currentAr: moneyAr(current, c.currency),
    pct: `${pct}%`,
  };
}

const BENEFICIARIES: Paired[] = [
  { en: "My Savings", ar: "مدخراتي" },
  { en: "Emergency Fund", ar: "صندوق الطوارئ" },
  { en: "Mom", ar: "ماما" },
  { en: "Dad", ar: "بابا" },
  { en: "Brother", ar: "الأخ" },
  { en: "Landlord", ar: "مؤجر العقار" },
  { en: "Driver", ar: "السائق" },
  { en: "Housemaid", ar: "عاملة المنزل" },
];
export interface Beneficiary {
  nicknameEn: string; nicknameAr: string;
  account: string;
}
export function generateBeneficiary(): Beneficiary {
  const b = pick(BENEFICIARIES);
  return {
    nicknameEn: b.en, nicknameAr: b.ar,
    account: Array.from({ length: 14 }, () => int(0, 9)).join(""),
  };
}

const EVENTS: Paired[] = [
  { en: "Concert", ar: "حفل موسيقي" },
  { en: "Football Match", ar: "مباراة كرة قدم" },
  { en: "Conference", ar: "مؤتمر" },
  { en: "Theater Play", ar: "مسرحية" },
  { en: "Comedy Night", ar: "ليلة كوميدية" },
  { en: "Book Fair", ar: "معرض الكتاب" },
  { en: "Food Festival", ar: "مهرجان الطعام" },
  { en: "Tech Expo", ar: "معرض التقنية" },
  { en: "Graduation Ceremony", ar: "حفل التخرج" },
  { en: "Wedding Hall Booking", ar: "حجز قاعة زفاف" },
];
export interface EventTicket {
  code: string;
  eventEn: string; eventAr: string;
}
export function generateEventTicket(): EventTicket {
  const e = pick(EVENTS);
  return {
    code: `EVT-${generateAlphaNumeric(6).toUpperCase()}`,
    eventEn: e.en, eventAr: e.ar,
  };
}

export function generateErrorCode(): { code: string; messageEn: string; messageAr: string } {
  const list: { code: string; en: string; ar: string }[] = [
    { code: "AUTH-401", en: "Invalid credentials.", ar: "بيانات الدخول غير صحيحة." },
    { code: "SESS-440", en: "Session expired, please log in again.", ar: "انتهت الجلسة، يرجى تسجيل الدخول مجددًا." },
    { code: "PAY-502", en: "Payment failed, try another card.", ar: "فشلت عملية الدفع، جرّب بطاقة أخرى." },
    { code: "NOT-404", en: "Resource not found.", ar: "المورد غير موجود." },
    { code: "RATE-429", en: "Too many requests, slow down.", ar: "طلبات كثيرة جدًا، تمهّل قليلًا." },
    { code: "SRV-500", en: "Something went wrong, try again later.", ar: "حدث خطأ ما، يرجى المحاولة لاحقًا." },
  ];
  const e = pick(list);
  return { code: e.code, messageEn: e.en, messageAr: e.ar };
}

export function generateValidationSummary(maxIssues = 5): { count: string; textEn: string; textAr: string } {
  const n = int(1, Math.max(1, maxIssues));
  return {
    count: String(n),
    textEn: `${n} field${n === 1 ? "" : "s"} need${n === 1 ? "s" : ""} attention`,
    textAr: n === 1 ? "حقل واحد يحتاج إلى مراجعة" : n === 2 ? "حقلان يحتاجان إلى مراجعة" : `${toArabicDigits(String(n))} حقول تحتاج إلى مراجعة`,
  };
}

export function generatePriceFilter(): { max: string; textEn: string; textAr: string } {
  const max = pick([50, 100, 200, 500, 1000]);
  return {
    max: String(max),
    textEn: `Under SAR ${max}`,
    textAr: `أقل من ${toArabicDigits(String(max))} ر.س`,
  };
}

const HOLIDAY_GREETINGS: Paired[] = [
  { en: "Eid Mubarak!", ar: "عيد مبارك!" },
  { en: "Ramadan Kareem!", ar: "رمضان كريم!" },
  { en: "Happy National Day!", ar: "يوم وطني سعيد!" },
  { en: "Happy Founding Day!", ar: "يوم تأسيس سعيد!" },
  { en: "Blessed Friday!", ar: "جمعة مباركة!" },
];
export function generateHolidayGreeting(): Paired {
  return pick(HOLIDAY_GREETINGS);
}

const TRAFFIC_FINES: { en: string; ar: string; fine: number }[] = [
  { en: "Speeding", ar: "تجاوز السرعة", fine: 150 },
  { en: "Running a red light", ar: "قطع الإشارة", fine: 3000 },
  { en: "No seatbelt", ar: "عدم ربط حزام الأمان", fine: 150 },
  { en: "Illegal parking", ar: "الوقوف الخاطئ", fine: 100 },
  { en: "Using phone while driving", ar: "استخدام الجوال أثناء القيادة", fine: 500 },
  { en: "Expired registration", ar: "انتهاء الاستمارة", fine: 300 },
  { en: "No insurance", ar: "عدم وجود تأمين", fine: 350 },
  { en: "Drifting", ar: "تفحيط", fine: 2000 },
];
export interface TrafficFine {
  typeEn: string; typeAr: string;
  amountEn: string; amountAr: string;
  ticket: string;
}
export function generateTrafficFine(country?: Country): TrafficFine {
  const c = country ?? pick(COUNTRIES);
  const t = pick(TRAFFIC_FINES);
  return {
    typeEn: t.en, typeAr: t.ar,
    amountEn: `${moneyFmt(t.fine)} ${c.currency}`, amountAr: moneyAr(t.fine, c.currency),
    ticket: String(int(1000000000, 1999999999)),
  };
}

// --------------------------------------- wave ports: verified check-digit identifiers
// TypeScript ports of the Python template generators (EasyRF data-generator
// waves). Every check-digit algorithm is pinned by the same canonical vectors
// as the Python suite (see app/scripts/testdata-vectors.test.mjs).
// Random parts always use int()/pick() so the panel seed contract holds.

/** mod-97 over a digit string (piecewise 7-digit chunks; identical to big-int mod). */
export function mod97(digits: string): number {
  let r = 0;
  for (let i = 0; i < digits.length; i += 7) {
    r = Number(String(r) + digits.slice(i, i + 7)) % 97;
  }
  return r;
}

/** Expand letters to numbers (A=10 .. Z=35) for mod-97 schemes. */
function expandAlpha(s: string): string {
  return s.toUpperCase().split("").map((c) =>
    c >= "A" && c <= "Z" ? String(c.charCodeAt(0) - 55) : c).join("");
}

const CUSIP_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function cusipValue(ch: string): number {
  if (ch >= "0" && ch <= "9") return Number(ch);
  const i = CUSIP_CHARS.indexOf(ch);
  if (i >= 0) return i;
  if (ch === "*") return 36;
  if (ch === "@") return 37;
  if (ch === "#") return 38;
  return -1;
}
/** CUSIP mod-10 check digit (double every second value from the left). Apple 037833100. */
export function cusipCheckDigit(base8: string): string {
  const b = base8.toUpperCase();
  let total = 0;
  for (let i = 0; i < 8; i++) {
    let v = cusipValue(b[i]);
    if (i % 2 === 1) v *= 2;
    total += Math.floor(v / 10) + (v % 10);
  }
  return String((10 - (total % 10)) % 10);
}
/** 9-char CUSIP (format-valid test value, not a registered issue). */
export function generateCusip(): string {
  const body = Array.from({ length: 8 }, () => pick(CUSIP_CHARS.split(""))).join("");
  return body + cusipCheckDigit(body);
}
export function validateCusip(cusip: string): boolean {
  const t = cusip.trim().toUpperCase();
  return t.length === 9 && /^[0-9A-Z*@#]+$/.test(t) && cusipCheckDigit(t.slice(0, 8)) === t[8];
}

const SEDOL_WEIGHTS = [1, 3, 1, 7, 3, 9];
/** SEDOL mod-10 check digit (weights 1-3-1-7-3-9). BAE Systems 0263494. */
export function sedolCheckDigit(base6: string): string {
  let total = 0;
  for (let i = 0; i < 6; i++) total += Number(base6[i]) * SEDOL_WEIGHTS[i];
  return String((10 - (total % 10)) % 10);
}
/** 7-digit SEDOL (format-valid test value, not a registered issue). */
export function generateSedol(): string {
  const body = Array.from({ length: 6 }, () => int(0, 9)).join("");
  return body + sedolCheckDigit(body);
}
export function validateSedol(sedol: string): boolean {
  const t = sedol.trim();
  return /^\d{7}$/.test(t) && sedolCheckDigit(t.slice(0, 6)) === t[6];
}

/** ISO 17442 check digits (98 minus mod-97 of expanded base + "00"). */
export function leiCheckDigits(base18: string): string {
  return String(98 - mod97(expandAlpha(base18) + "00")).padStart(2, "0");
}
/** 20-char LEI (format-valid test value, not a registered entity). */
export function generateLei(): string {
  const body = Array.from({ length: 18 }, () => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split(""))).join("");
  return body + leiCheckDigits(body);
}
export function validateLei(lei: string): boolean {
  const t = lei.trim().toUpperCase();
  return t.length === 20 && /^[0-9A-Z]+$/.test(t) && mod97(expandAlpha(t)) === 1;
}

/** ISSN (ISO 3297) mod-11 check digit, weights 8-2, X for 10. */
export function issnCheckDigit(base7: string): string {
  let total = 0;
  for (let i = 0; i < 7; i++) total += (8 - i) * Number(base7[i]);
  const c = (11 - (total % 11)) % 11;
  return c === 10 ? "X" : String(c);
}
/** Hyphenated ISSN (format-valid test value, not a registered serial). */
export function generateIssn(): string {
  const body = Array.from({ length: 7 }, () => int(0, 9)).join("");
  return `${body.slice(0, 4)}-${body.slice(4)}${issnCheckDigit(body)}`;
}
export function validateIssn(issn: string): boolean {
  const t = issn.trim().replace(/[-\s]/g, "").toUpperCase();
  return t.length === 8 && /^\d{7}[0-9X]$/.test(t) && issnCheckDigit(t.slice(0, 7)) === t[7];
}

/** Expand a 6-digit UPC-E body to its 11-digit UPC-A base (GS1 table). */
export function upceExpand(ns: string, code6: string): string {
  const last = code6[5];
  let body: string;
  if (last === "0" || last === "1" || last === "2") body = code6.slice(0, 2) + last + "0000" + code6.slice(2, 5);
  else if (last === "3") body = code6.slice(0, 3) + "00000" + code6.slice(3, 5);
  else if (last === "4") body = code6.slice(0, 4) + "00000" + code6[4];
  else body = code6.slice(0, 5) + "0000" + last;
  return ns + body;
}
/** GS1 mod-10 check digit over the check-less body (rightmost weight 3). */
export function gs1CheckDigit(body: string): string {
  const r = body.split("").reverse();
  let total = 0;
  for (let i = 0; i < r.length; i++) total += Number(r[i]) * (i % 2 === 0 ? 3 : 1);
  return String((10 - (total % 10)) % 10);
}
/** 8-digit UPC-E (06543217 expands to 065100004327). */
export function generateUpce(ns: 0 | 1 = 0): string {
  const n = String(ns);
  const last = String(int(0, 9));
  const d = (k: number) => Array.from({ length: k }, () => int(0, 9)).join("");
  const code6 = last < "3" ? d(2) + d(3) + last
    : last === "3" ? d(3) + d(2) + last
    : last === "4" ? d(4) + d(1) + last : d(5) + last;
  return n + code6 + gs1CheckDigit("0" + upceExpand(n, code6));
}
export function validateUpce(upce: string): boolean {
  const t = upce.trim();
  return /^[01]\d{7}$/.test(t) && gs1CheckDigit("0" + upceExpand(t[0], t.slice(1, 7))) === t[7];
}
/** Expand an 8-digit UPC-E to its 12-digit UPC-A (throws when invalid). */
export function expandUpce(upce: string): string {
  const t = upce.trim();
  if (!validateUpce(t)) throw new Error(`Invalid UPC-E '${upce}'.`);
  return upceExpand(t[0], t.slice(1, 7)) + t[7];
}

// ------------------------------------------------- wave ports: hash primitives
/** Synchronous SHA-1 over bytes, hex output. Vector: sha1("abc"). */
function sha1hex(bytes: Uint8Array): string {
  const ml = bytes.length;
  const total = Math.ceil((ml + 9) / 64) * 64;
  const msg = new Uint8Array(total);
  msg.set(bytes);
  msg[ml] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(total - 8, Math.floor((ml * 8) / 4294967296));
  view.setUint32(total - 4, (ml * 8) >>> 0);
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 80; i++) {
      const x = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]) >>> 0;
      w[i] = (((x << 1) | (x >>> 31)) >>> 0);
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f: number, k: number;
      if (i < 20) { f = ((b & c) | ((~b) & d)) >>> 0; k = 0x5a827999; }
      else if (i < 40) { f = (b ^ c ^ d) >>> 0; k = 0x6ed9eba1; }
      else if (i < 60) { f = ((b & c) | (b & d) | (c & d)) >>> 0; k = 0x8f1bbcdc; }
      else { f = (b ^ c ^ d) >>> 0; k = 0xca62c1d6; }
      const tmp = ((((a << 5) | (a >>> 27)) >>> 0) + f + e + k + w[i]) >>> 0;
      e = d; d = c; c = (((b << 30) | (b >>> 2)) >>> 0); b = a; a = tmp;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  return [h0, h1, h2, h3, h4].map((h) => h.toString(16).padStart(8, "0")).join("");
}

/** Synchronous MD5 over a string, hex output. Vector: md5("abc"). */
function md5hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const ml = bytes.length;
  const total = Math.ceil((ml + 9) / 64) * 64;
  const msg = new Uint8Array(total);
  msg.set(bytes);
  msg[ml] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(total - 8, (ml * 8) >>> 0, true);
  view.setUint32(total - 4, Math.floor((ml * 8) / 4294967296), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
             5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
             4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
             6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
  const M = new Uint32Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) M[i] = view.getUint32(off + i * 4, true);
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      if (i < 16) { f = ((b & c) | ((~b) & d)) >>> 0; g = i; }
      else if (i < 32) { f = ((d & b) | ((~d) & c)) >>> 0; g = (5 * i + 1) % 16; }
      else if (i < 48) { f = (b ^ c ^ d) >>> 0; g = (3 * i + 5) % 16; }
      else { f = (c ^ (b | (~d))) >>> 0; g = (7 * i) % 16; }
      f = (f + a + K[i] + M[g]) >>> 0;
      a = d; d = c; c = b;
      b = (b + ((((f << S[i]) | (f >>> (32 - S[i]))) >>> 0))) >>> 0;
    }
    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
  }
  const word = (h: number) => [h & 0xff, (h >> 8) & 0xff, (h >> 16) & 0xff, (h >> 24) & 0xff]
    .map((x) => x.toString(16).padStart(2, "0")).join("");
  return word(a0) + word(b0) + word(c0) + word(d0);
}

const UUID_NS: Record<string, string> = {
  dns: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  url: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
  oid: "6ba7b812-9dad-11d1-80b4-00c04fd430c8",
  x500: "6ba7b814-9dad-11d1-80b4-00c04fd430c8",
};
function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/-/g, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
/**
 * Deterministic RFC 4122 version-5 UUID (SHA-1 of namespace + name).
 * python.org on dns gives 886313e1-3b8a-5372-9b90-0c9aee199e5d.
 */
export function generateUuidV5(name: string, namespace = "dns"): string {
  const key = namespace.trim().toLowerCase();
  if (!(key in UUID_NS)) throw new Error("namespace must be dns, url, oid or x500.");
  const ns = hexToBytes(UUID_NS[key]);
  const nb = new TextEncoder().encode(name);
  const data = new Uint8Array(ns.length + nb.length);
  data.set(ns);
  data.set(nb, ns.length);
  const h = sha1hex(data);
  const timeHi = ((parseInt(h.slice(12, 16), 16) & 0x0fff) | 0x5000).toString(16).padStart(4, "0");
  const clockSeq = ((parseInt(h.slice(16, 20), 16) & 0x3fff) | 0x8000).toString(16).padStart(4, "0");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${timeHi}-${clockSeq}-${h.slice(20, 32)}`;
}

export interface DecodedUlid { ulid: string; timestampMs: number; randomnessHex: string }
/** Decode a ULID to its millisecond timestamp and randomness hex. */
export function decodeUlid(u: string): DecodedUlid {
  const t = u.trim().toUpperCase();
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(t)) throw new Error(`Invalid ULID '${u}'.`);
  let ms = 0;
  for (const ch of t.slice(0, 10)) ms = ms * 32 + CROCKFORD.indexOf(ch);
  let rand = 0n;
  for (const ch of t.slice(10)) rand = rand * 32n + BigInt(CROCKFORD.indexOf(ch));
  return { ulid: t, timestampMs: ms, randomnessHex: rand.toString(16).padStart(20, "0") };
}
export function validateUlidValue(u: string): boolean {
  try {
    decodeUlid(u);
    return true;
  } catch {
    return false;
  }
}

const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** otpauth:// TOTP URI for authenticator apps (docs: label issuer:account). */
export function generateTotpUri(account: string, issuer = "EasyRF", secret?: string, digits: 6 | 8 = 6, period = 30): string {
  const name = account.trim();
  const provider = issuer.trim();
  if (!name || !provider) throw new Error("account and issuer must not be empty.");
  const code = (secret ?? Array.from({ length: 32 }, () => pick(B32_ALPHABET.split(""))).join("")).toUpperCase();
  if (!/^[A-Z2-7]+=*$/.test(code)) throw new Error("secret must be Base32.");
  if (digits !== 6 && digits !== 8) throw new Error("digits must be 6 or 8.");
  if (!Number.isInteger(period) || period < 1) throw new Error("period must be >= 1.");
  return `otpauth://totp/${encodeURIComponent(provider)}:${encodeURIComponent(name)}?secret=${code}&issuer=${encodeURIComponent(provider)}&digits=${digits}&period=${period}`;
}

/** Gravatar avatar URL (MD5 of the trimmed lowercased address). */
export function generateGravatarUrl(email: string, size = 80, def = "identicon"): string {
  const addr = email.trim().toLowerCase();
  if (!/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(addr)) throw new Error(`Invalid email '${email}'.`);
  const px = Math.floor(size);
  if (!(px >= 1 && px <= 2048)) throw new Error("size must be 1-2048.");
  const kind = def.trim().toLowerCase();
  if (!["mp", "identicon", "monsterid", "wavatar", "retro", "robohash", "blank", "404"].includes(kind)) {
    throw new Error(`Unknown default image '${def}'.`);
  }
  return `https://www.gravatar.com/avatar/${md5hex(addr)}?s=${px}&d=${kind}`;
}

// ------------------------------------------------- wave ports: bank identifiers
/** Indian IFSC: 4 letters + 0 + 6 alphanumerics (RBI format). */
export function generateIfsc(bankCode?: string): string {
  const bank = (bankCode ?? Array.from({ length: 4 }, () => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""))).join("")).toUpperCase();
  if (!/^[A-Z]{4}$/.test(bank)) throw new Error("bank_code must be 4 letters.");
  return bank + "0" + Array.from({ length: 6 }, () => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split(""))).join("");
}
export function validateIfsc(ifsc: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
}

/** ISO 13616 check digits over country + BBAN (mod-97, same as IBAN/RF). */
export function ibanCheckDigits(country: string, bban: string): string {
  return String(98 - mod97(expandAlpha(bban + country.toUpperCase() + "00"))).padStart(2, "0");
}
/** Qatar IBAN: QA + check + 4-letter bank + 21-digit account (29 chars). */
export function generateQatarIban(bankCode?: string): string {
  const bank = (bankCode ?? Array.from({ length: 4 }, () => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""))).join("")).toUpperCase();
  if (!/^[A-Z]{4}$/.test(bank)) throw new Error("bank_code must be 4 letters.");
  const acct = Array.from({ length: 21 }, () => int(0, 9)).join("");
  return `QA${ibanCheckDigits("QA", bank + acct)}${bank}${acct}`;
}
/** Kuwait IBAN: KW + check + 4-letter bank + 22-digit account (30 chars). */
export function generateKuwaitIban(bankCode?: string): string {
  const bank = (bankCode ?? Array.from({ length: 4 }, () => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""))).join("")).toUpperCase();
  if (!/^[A-Z]{4}$/.test(bank)) throw new Error("bank_code must be 4 letters.");
  const acct = Array.from({ length: 22 }, () => int(0, 9)).join("");
  return `KW${ibanCheckDigits("KW", bank + acct)}${bank}${acct}`;
}
/** Oman IBAN: OM + check + 3-digit bank + 16-digit account (23 chars). */
export function generateOmanIban(bankCode?: string): string {
  const bank = bankCode ?? Array.from({ length: 3 }, () => int(0, 9)).join("");
  if (!/^\d{3}$/.test(bank)) throw new Error("bank_code must be 3 digits.");
  const acct = Array.from({ length: 16 }, () => int(0, 9)).join("");
  return `OM${ibanCheckDigits("OM", bank + acct)}${bank}${acct}`;
}
const IBAN_SPECS: Record<string, { length: number; bankLen: number; bankAlpha: boolean; acctAlpha: boolean }> = {
  SA: { length: 24, bankLen: 2, bankAlpha: false, acctAlpha: false },
  AE: { length: 23, bankLen: 3, bankAlpha: false, acctAlpha: false },
  BH: { length: 22, bankLen: 4, bankAlpha: true, acctAlpha: false },
  QA: { length: 29, bankLen: 4, bankAlpha: true, acctAlpha: true },
  KW: { length: 30, bankLen: 4, bankAlpha: true, acctAlpha: true },
  OM: { length: 23, bankLen: 3, bankAlpha: false, acctAlpha: true },
};
/** Validate a Gulf IBAN (structure + mod-97; any = detect from prefix). */
export function validateIban(iban: string, country = "any"): boolean {
  const text = iban.trim().replace(/\s+/g, "").toUpperCase();
  const detected = text.slice(0, 2);
  const wanted = country.trim().toUpperCase() === "ANY" ? detected : country.trim().toUpperCase();
  if (wanted !== detected || !(wanted in IBAN_SPECS)) return false;
  const spec = IBAN_SPECS[wanted];
  if (text.length !== spec.length) return false;
  const bank = text.slice(4, 4 + spec.bankLen);
  const account = text.slice(4 + spec.bankLen);
  if (spec.bankAlpha ? !/^[0-9A-Z]+$/.test(bank) : !/^\d+$/.test(bank)) return false;
  if (spec.acctAlpha ? !/^[0-9A-Z]+$/.test(account) : !/^\d+$/.test(account)) return false;
  const expected = ibanCheckDigits(wanted, bank + account);
  if (text.slice(2, 4) !== expected) return false;
  return mod97(expandAlpha(text.slice(4) + text.slice(0, 4))) === 1;
}

// ------------------------------------------------- wave ports: text helpers
/** Lowercase alphanumerics joined by single dashes. */
export function validateSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
const EMAIL_RE = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
/** Extract email addresses (deduplicated, order-preserving, validated). */
export function extractEmails(text: string): string[] {
  const found = text.match(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g) ?? [];
  return [...new Set(found)].filter((e) => EMAIL_RE.test(e));
}
/** Mask an email local part (user@example.com -> u***@example.com). */
export function maskEmail(email: string): string {
  const addr = email.trim();
  if (!EMAIL_RE.test(addr)) throw new Error(`Invalid email '${email}'.`);
  const [local, domain] = addr.split("@");
  return `${local.length > 1 ? local[0] + "***" : "***"}@${domain}`;
}
/** Mask a personal name, part by part (Mohammed Ali -> M******d A*i). */
export function maskName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) throw new Error("full_name must not be empty.");
  return parts.map((p) => (p.length <= 2 ? "*".repeat(p.length) : p[0] + "*".repeat(p.length - 2) + p[p.length - 1])).join(" ");
}
/** Remove Arabic diacritics (tashkeel, superscript alef) and tatweel. */
export function stripArabicDiacritics(text: string): string {
  return text.replace(/[ً-ٰٟـ]/g, "");
}
/** Reading time at words-per-minute pace (rounded up, minimum 1). */
export function estimateReadingTime(text: string, wpm = 200): { words: number; wpm: number; minutes: number } {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (!Number.isInteger(wpm) || wpm < 1) throw new Error("wpm must be >= 1.");
  return { words, wpm, minutes: Math.max(Math.ceil(words / wpm), 1) };
}

// ------------------------------------------------- wave ports: calendar math (Fri/Sat weekend)
// Note: isWeekday() (defined above) already encodes the Fri/Sat weekend.
function parseISODate(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) throw new Error(`Use 'YYYY-MM-DD' dates (got '${s}').`);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    throw new Error(`Invalid date '${s}'.`);
  }
  return d;
}
/** Nth weekday of a month (weekday Mon=0..Sun=6; missing dates give found:false). */
export function getNthWeekday(year: number, month: number, weekday: number, occurrence: number): { date: string | null; found: boolean; weekday: number; occurrence: number } {
  const y = Math.floor(year), m = Math.floor(month), wd = Math.floor(weekday), n = Math.floor(occurrence);
  if (!(m >= 1 && m <= 12) || !(wd >= 0 && wd <= 6) || n < 1) throw new Error("month 1-12, weekday 0-6, occurrence >= 1.");
  const firstDowMon0 = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const day = 1 + ((wd - firstDowMon0 + 7) % 7) + (n - 1) * 7;
  const last = new Date(y, m, 0).getDate();
  if (day > last) return { date: null, found: false, weekday: wd, occurrence: n };
  return { date: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`, found: true, weekday: wd, occurrence: n };
}
/** ISO-8601 duration (PT#H#M#S) to seconds. */
export function parseDuration(duration: string): number {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration.trim().toUpperCase());
  if (!m || (!m[1] && !m[2] && !m[3])) throw new Error(`Invalid duration '${duration}'. Use PT#H#M#S form.`);
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}
/** Business days in [start, end], skipping Friday/Saturday. */
export function countBusinessDays(startISO: string, endISO: string): number {
  const start = parseISODate(startISO), end = parseISODate(endISO);
  if (end < start) throw new Error("end_date must not precede start_date.");
  let count = 0;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (isWeekday(d)) count++;
  }
  return count;
}
/** Add N business days, skipping Friday/Saturday (N >= 0). */
export function addBusinessDays(startISO: string, days: number): string {
  const day = parseISODate(startISO);
  let remaining = Math.floor(days);
  if (remaining < 0) throw new Error("days must not be negative.");
  while (remaining > 0) {
    day.setDate(day.getDate() + 1);
    if (isWeekday(day)) remaining--;
  }
  return toISO(day);
}
/** Next business day after a date. */
export function getNextBusinessDay(dateISO: string): string {
  const day = parseISODate(dateISO);
  do {
    day.setDate(day.getDate() + 1);
  } while (!isWeekday(day));
  return toISO(day);
}
/** Last business day of a month. */
export function getLastBusinessDay(year: number, month: number): string {
  const y = Math.floor(year), m = Math.floor(month);
  if (!(m >= 1 && m <= 12)) throw new Error("month must be 1-12.");
  const day = new Date(y, m, 0);
  while (!isWeekday(day)) day.setDate(day.getDate() - 1);
  return toISO(day);
}
/** Add calendar months, clamping to the target month (Jan 31 + 1 -> Feb 28/29). */
export function addMonths(dateISO: string, months: number): string {
  const day = parseISODate(dateISO);
  const total = day.getFullYear() * 12 + day.getMonth() + Math.floor(months);
  const y = Math.floor(total / 12), m = total % 12;
  const last = new Date(y, m + 1, 0).getDate();
  return toISO(new Date(y, m, Math.min(day.getDate(), last)));
}
/** Whole calendar months from start to end (partial months excluded; signed). */
export function diffInMonths(startISO: string, endISO: string): number {
  let start = parseISODate(startISO), end = parseISODate(endISO);
  let sign = 1;
  if (end < start) { const t = start; start = end; end = t; sign = -1; }
  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) months--;
  return sign * months;
}
/** Add calendar years, clamping Feb 29 outside leap years. */
export function addYears(dateISO: string, years: number): string {
  const day = parseISODate(dateISO);
  const y = day.getFullYear() + Math.floor(years);
  const last = new Date(y, day.getMonth() + 1, 0).getDate();
  return toISO(new Date(y, day.getMonth(), Math.min(day.getDate(), last)));
}
/** Whole calendar years from start to end (signed). */
export function diffInYears(startISO: string, endISO: string): number {
  let start = parseISODate(startISO), end = parseISODate(endISO);
  let sign = 1;
  if (end < start) { const t = start; start = end; end = t; sign = -1; }
  let years = end.getFullYear() - start.getFullYear();
  if (end.getMonth() < start.getMonth() || (end.getMonth() === start.getMonth() && end.getDate() < start.getDate())) years--;
  return sign * years;
}
/** Western Easter Sunday (Anonymous Gregorian computus). */
export function getEasterDate(year: number): string {
  const y = Math.floor(year);
  if (y < 1583) throw new Error("year must be a Gregorian year (>= 1583).");
  const a = y % 19;
  const b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toISO(new Date(y, month - 1, day));
}
/** Deterministic relative time (just now / N minutes / hours / days / weeks / months / years). */
export function formatTimeAgo(past: string, now?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(past.trim());
  if (!m) throw new Error("Use 'YYYY-MM-DD HH:MM' datetimes.");
  const before = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  let ref: Date;
  if (now === undefined) ref = new Date();
  else {
    const n = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(now.trim());
    if (!n) throw new Error("Use 'YYYY-MM-DD HH:MM' datetimes.");
    ref = new Date(Number(n[1]), Number(n[2]) - 1, Number(n[3]), Number(n[4]), Number(n[5]));
  }
  const seconds = Math.floor((ref.getTime() - before.getTime()) / 1000);
  if (seconds < 0) throw new Error("past must not be after now.");
  if (seconds < 60) return "just now";
  const plural = (v: number, w: string) => `${v} ${w}${v === 1 ? "" : "s"} ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return plural(days, "day");
  if (days < 30) return plural(Math.floor(days / 7), "week");
  if (days < 365) return plural(Math.floor(days / 30), "month");
  return plural(Math.floor(days / 365), "year");
}
/** Weekend days (Saudi/Gulf: Friday-Saturday, most others: Saturday-Sunday). */
export function getWeekendDays(country = "SA"): string[] {
  const gulf = new Set(["SA", "AE", "KW", "BH", "QA", "OM", "JO", "EG", "SD", "YE"]);
  return gulf.has(country.trim().toUpperCase()) ? ["Friday", "Saturday"] : ["Saturday", "Sunday"];
}
/** Validate a 5-field cron expression (steps, ranges, lists, month/day names). */
export function validateCron(expr: string): boolean {
  const MONTHS: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  const DOW: Record<string, number> = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
  const valueOk = (tok: string, min: number, max: number, names: Record<string, number>): boolean => {
    const t = tok.trim().toUpperCase();
    if (t in names) return true;
    return /^\d+$/.test(t) && Number(t) >= min && Number(t) <= max;
  };
  const numeric = (tok: string, names: Record<string, number>): number => {
    const t = tok.trim().toUpperCase();
    return t in names ? names[t] : Number(t);
  };
  const rangeOk = (tok: string, min: number, max: number, names: Record<string, number>): boolean => {
    if (!tok.includes("-")) return valueOk(tok, min, max, names);
    const [s, e] = tok.split("-", 2);
    return valueOk(s, min, max, names) && valueOk(e, min, max, names) && numeric(s, names) <= numeric(e, names);
  };
  const fieldOk = (field: string, min: number, max: number, names: Record<string, number>): boolean => {
    const text = field.trim();
    if (!text) return false;
    for (const raw of text.split(",")) {
      const part = raw.trim();
      if (!part) return false;
      if (part.includes("/")) {
        const [base, step] = part.split("/", 2);
        if (!/^\d+$/.test((step ?? "").trim())) return false;
        const n = Number(step.trim());
        if (!(n >= 1 && n <= max - min + 1)) return false;
        if (base.trim() !== "*" && !rangeOk(base.trim(), min, max, names)) return false;
      } else if (part !== "*" && !rangeOk(part, min, max, names)) {
        return false;
      }
    }
    return true;
  };
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return false;
  const bounds: [number, number, Record<string, number>][] = [[0, 59, {}], [0, 23, {}], [1, 31, {}], [1, 12, MONTHS], [0, 7, DOW]];
  return fields.every((f, i) => fieldOk(f, bounds[i][0], bounds[i][1], bounds[i][2]));
}
/** Convert YYYY-MM-DD HH:MM between IANA timezones (Intl-based, no DST tables needed). */
export function convertTimeBetweenZones(datetimeStr: string, fromZone: string, toZone: string): { source: string; sourceZone: string; target: string; targetZone: string; utcOffsetHours: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(datetimeStr.trim());
  if (!m) throw new Error("Use 'YYYY-MM-DD HH:MM' for datetime_str.");
  const asUtcGuess = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00Z`);
  const offsetAt = (tz: string, ms: number): number => {
    let fmt: Intl.DateTimeFormat;
    try {
      fmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch {
      throw new Error(`Unknown timezone '${tz}'.`);
    }
    const parts = fmt.formatToParts(new Date(ms));
    const get = (k: string) => parts.find((p) => p.type === k)?.value ?? "";
    return Date.parse(`${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:00Z`) - ms;
  };
  // Two-pass refinement for offsets that shift near the instant.
  let utc = asUtcGuess - offsetAt(fromZone, asUtcGuess);
  utc = asUtcGuess - offsetAt(fromZone, utc);
  const toOff = offsetAt(toZone, utc);
  const target = new Date(utc + toOff);
  const pad = (x: number) => String(x).padStart(2, "0");
  const fmtUtc = (ms: number) => {
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  };
  return { source: fmtUtc(asUtcGuess), sourceZone: fromZone, target: fmtUtc(target.getTime()), targetZone: toZone, utcOffsetHours: toOff / 3600000 };
}
/** Tabular Islamic month length (odd months 30; even 29; Dhu al-Hijjah 30 in leap years). */
export function isHijriLeapYear(year: number): boolean {
  const y = Math.floor(year);
  return ((11 * y + 14) % 30) < 11;
}
export function hijriMonthLength(year: number, month: number): number {
  const m = Math.floor(month);
  if (!(m >= 1 && m <= 12) || !Number.isInteger(month)) throw new Error("month must be 1-12.");
  if (m % 2 === 1) return 30;
  if (m !== 12) return 29;
  return isHijriLeapYear(year) ? 30 : 29;
}

// ------------------------------------------------- wave ports: money math
const CURRENCY_DECIMALS: Record<string, number> = {
  SAR: 2, USD: 2, EUR: 2, GBP: 2, AED: 2, QAR: 2, EGP: 2, PKR: 2, INR: 2, PHP: 2, TRY: 2,
  KWD: 3, BHD: 3, OMR: 3, JOD: 3, JPY: 0,
};
const CURRENCY_NUMERIC: Record<string, number> = {
  SAR: 682, AED: 784, KWD: 414, BHD: 48, QAR: 634, OMR: 512, JOD: 400, EGP: 818,
  USD: 840, EUR: 978, GBP: 826, JPY: 392, INR: 356, PKR: 586, PHP: 608, TRY: 949,
};
/** ISO 4217 minor-unit digits. */
export function getCurrencyDecimals(currency: string): number {
  const code = currency.trim().toUpperCase();
  if (!(code in CURRENCY_DECIMALS)) throw new Error(`Unsupported currency '${currency}'.`);
  return CURRENCY_DECIMALS[code];
}
/** ISO 4217 numeric code. */
export function getCurrencyNumeric(currency: string): number {
  const code = currency.trim().toUpperCase();
  if (!(code in CURRENCY_NUMERIC)) throw new Error(`Unsupported currency '${currency}'.`);
  return CURRENCY_NUMERIC[code];
}
const ONES_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS_WORDS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function wordsUnderThousand(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100), rest = n % 100;
  if (hundreds) parts.push(`${ONES_WORDS[hundreds]} Hundred`);
  if (rest) {
    if (rest < 20) parts.push(ONES_WORDS[rest]);
    else parts.push(TENS_WORDS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES_WORDS[rest % 10]}` : ""));
  }
  return parts.join(" ");
}
function wordsInteger(n: number): string {
  if (n === 0) return "Zero";
  const scales: [number, string][] = [[1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"]];
  const parts: string[] = [];
  let rest = n;
  for (const [value, name] of scales) {
    if (rest >= value) {
      parts.push(`${wordsUnderThousand(Math.floor(rest / value))} ${name}`);
      rest %= value;
    }
  }
  if (rest) parts.push(wordsUnderThousand(rest));
  return parts.join(" ");
}
/** Amount spelled check-style (One Hundred Fifteen and 00/100 SAR). */
export function amountInWords(amount: number, currency = "SAR"): string {
  const value = Math.round(Number(amount) * 100) / 100;
  if (!(value >= 0)) throw new Error("amount must not be negative.");
  const whole = Math.floor(value);
  const cents = Math.round((value - whole) * 100);
  const suffix = currency.trim().toUpperCase();
  const text = `${wordsInteger(whole)} and ${String(cents).padStart(2, "0")}/100`;
  return suffix ? `${text} ${suffix}` : text;
}
/** Add VAT to a net amount (pairs with extractVat). */
export function calculateVat(net: number, rate = 15): { net: number; ratePercent: number; vat: number; gross: number } {
  const base = Math.round(Number(net) * 100) / 100;
  const pct = Number(rate);
  if (!(base >= 0) || !(pct >= 0)) throw new Error("net and rate must not be negative.");
  const tax = Math.round(base * pct / 100 * 100) / 100;
  return { net: base, ratePercent: pct, vat: tax, gross: Math.round((base + tax) * 100) / 100 };
}
/** Back VAT out of a VAT-inclusive total. */
export function extractVat(gross: number, rate = 15): { gross: number; ratePercent: number; net: number; vat: number } {
  const total = Math.round(Number(gross) * 100) / 100;
  const pct = Number(rate);
  if (!(total >= 0) || !(pct >= 0)) throw new Error("gross and rate must not be negative.");
  const net = Math.round((total / (1 + pct / 100)) * 100) / 100;
  return { gross: total, ratePercent: pct, net, vat: Math.round((total - net) * 100) / 100 };
}
/** Compound growth A = P(1 + r/n)^(nt). */
export function compoundInterest(principal: number, annualRatePct: number, years: number, compoundsPerYear = 12): { principal: number; amount: number; interest: number } {
  const p = Math.round(Number(principal) * 100) / 100;
  const r = Number(annualRatePct) / 100, t = Number(years), n = Math.floor(compoundsPerYear);
  if (!(p >= 0) || !(r >= 0) || !(t >= 0) || !(n >= 1)) throw new Error("principal/rate/years must be >= 0 and compounds >= 1.");
  const amount = Math.round(p * (1 + r / n) ** (n * t) * 100) / 100;
  return { principal: p, amount, interest: Math.round((amount - p) * 100) / 100 };
}
/** Net present value (discounted cash flows minus upfront cost). */
export function calculateNpv(initialCost: number, cashFlows: number[] | string, discountRatePct: number): { presentValue: number; npv: number; profitable: boolean } {
  const cost = Math.round(Number(initialCost) * 100) / 100;
  const rate = Number(discountRatePct) / 100;
  const flows = typeof cashFlows === "string" ? cashFlows.split(",").map(Number) : [...cashFlows].map(Number);
  if (!(cost >= 0) || !(rate >= 0) || !flows.length || flows.some((v) => !(v >= 0))) {
    throw new Error("Require cost/rate >= 0 and at least one non-negative cash flow.");
  }
  const present = Math.round(flows.reduce((acc, v, i) => acc + v / (1 + rate) ** (i + 1), 0) * 100) / 100;
  const npv = Math.round((present - cost) * 100) / 100;
  return { presentValue: present, npv, profitable: npv > 0 };
}
/** Break-even units (fixed / unit margin, rounded up). */
export function calculateBreakEven(fixedCosts: number, pricePerUnit: number, variableCostPerUnit: number): { breakEvenUnits: number; breakEvenRevenue: number; unitMargin: number } {
  const fixed = Math.round(Number(fixedCosts) * 100) / 100;
  const price = Math.round(Number(pricePerUnit) * 100) / 100;
  const variable = Math.round(Number(variableCostPerUnit) * 100) / 100;
  if (fixed < 0 || price < 0 || variable < 0) throw new Error("costs and price must not be negative.");
  const margin = Math.round((price - variable) * 100) / 100;
  if (margin <= 0) throw new Error("price must exceed variable cost per unit.");
  const units = Math.ceil(fixed / margin);
  return { breakEvenUnits: units, breakEvenRevenue: Math.round(units * price * 100) / 100, unitMargin: margin };
}
/** Depreciation (straight-line annual charge or double-declining schedule). */
export function calculateDepreciation(cost: number, salvage: number, lifeYears: number, method: "straight-line" | "double-declining" = "straight-line"): { method: string; annual?: number; schedule?: { year: number; depreciation: number; bookValue: number }[] } {
  const asset = Math.round(Number(cost) * 100) / 100;
  const residual = Math.round(Number(salvage) * 100) / 100;
  const life = Math.floor(lifeYears);
  if (!(asset >= 0) || !(residual >= 0) || residual > asset || !(life >= 1)) {
    throw new Error("Require 0 <= salvage <= cost and lifeYears >= 1.");
  }
  if (method === "straight-line") {
    return { method, annual: Math.round(((asset - residual) / life) * 100) / 100 };
  }
  if (method === "double-declining") {
    const rate = 2 / life;
    let book = asset;
    const schedule: { year: number; depreciation: number; bookValue: number }[] = [];
    for (let year = 1; year <= life; year++) {
      let charge = year < life ? book * rate : book - residual;
      charge = Math.round(Math.min(charge, book - residual) * 100) / 100;
      book = Math.round((book - charge) * 100) / 100;
      schedule.push({ year, depreciation: charge, bookValue: book });
    }
    return { method, schedule };
  }
  throw new Error("method must be 'straight-line' or 'double-declining'.");
}
/** Random FICO-range credit score with its band. */
export function generateCreditScore(min = 300, max = 850): { score: number; band: string } {
  const lo = Math.floor(min), hi = Math.floor(max);
  if (!(lo >= 300 && lo <= hi && hi <= 850)) throw new Error("scores must satisfy 300 <= min <= max <= 850.");
  const score = int(lo, hi);
  return { score, band: creditBand(score).band };
}
/** FICO band (Poor <580, Fair 580-669, Good 670-739, Very Good 740-799, Exceptional 800+). */
export function creditBand(score: number): { score: number; band: string } {
  const v = Math.floor(score);
  if (!(v >= 300 && v <= 850)) throw new Error("score must be 300-850.");
  const band = v < 580 ? "Poor" : v < 670 ? "Fair" : v < 740 ? "Good" : v < 800 ? "Very Good" : "Exceptional";
  return { score: v, band };
}
/** Dividend yield ((DPS / price) x 100). */
export function calculateDividendYield(annualDps: number, price: number): number {
  const dividend = Number(annualDps), share = Number(price);
  if (!(dividend >= 0) || !(share > 0)) throw new Error("dividend must be >= 0 and price must be positive.");
  return Math.round((dividend / share) * 10000) / 100;
}
/** Sharpe ratio ((return - risk-free) / volatility). */
export function calculateSharpeRatio(returnPct: number, riskFreePct: number, volatilityPct: number): { excess: number; sharpe: number } {
  const vol = Number(volatilityPct);
  if (!(vol > 0)) throw new Error("volatility must be positive.");
  const excess = Math.round((Number(returnPct) - Number(riskFreePct)) * 10000) / 10000;
  return { excess, sharpe: Math.round((excess / vol) * 10000) / 10000 };
}
/** Bond price (PV of coupons plus redemption; par bond prices at face). */
export function calculateBondPrice(faceValue: number, couponRatePct: number, years: number, yieldPct: number, paymentsPerYear = 1): { price: number; couponPayment: number } {
  const face = Number(faceValue), couponRate = Number(couponRatePct) / 100;
  const term = Math.floor(years), freq = Math.floor(paymentsPerYear);
  const ytm = Number(yieldPct) / 100;
  if (!(face > 0) || !(couponRate >= 0) || !(term >= 1) || !(freq >= 1) || !(ytm >= 0)) {
    throw new Error("Require face > 0, term/frequency >= 1, rates >= 0.");
  }
  const periods = term * freq;
  const payment = Math.round(((face * couponRate) / freq) * 100) / 100;
  const rate = ytm / freq;
  const price = rate === 0
    ? payment * periods + face
    : (payment * (1 - (1 + rate) ** -periods)) / rate + face / (1 + rate) ** periods;
  return { price: Math.round(price * 100) / 100, couponPayment: payment };
}
/** European option payoff at expiry (call max(S-K,0), put max(K-S,0); net of premium). */
export function calculateOptionPayoff(optionType: "call" | "put", strike: number, spot: number, premium: number): { intrinsic: number; net: number } {
  const kind = String(optionType).toLowerCase();
  const k = Number(strike), s = Number(spot), paid = Number(premium);
  if (kind !== "call" && kind !== "put") throw new Error("option_type must be 'call' or 'put'.");
  if (!(k >= 0) || !(s >= 0) || !(paid >= 0)) throw new Error("strike/spot/premium must not be negative.");
  const intrinsic = Math.round((kind === "call" ? Math.max(s - k, 0) : Math.max(k - s, 0)) * 100) / 100;
  return { intrinsic, net: Math.round((intrinsic - paid) * 100) / 100 };
}
/** CIF import value (cost + insurance + freight). */
export function calculateCif(fob: number, freight: number, insurance: number): number {
  const f = Number(fob), fr = Number(freight), ins = Number(insurance);
  if (!(f >= 0) || !(fr >= 0) || !(ins >= 0)) throw new Error("fob/freight/insurance must not be negative.");
  return Math.round((f + fr + ins) * 100) / 100;
}
/** Trip fuel cost (litres = distance/100 x consumption). */
export function calculateFuelCost(distanceKm: number, consumptionPer100km: number, pricePerLiter: number): { litres: number; totalCost: number } {
  const d = Number(distanceKm), c = Number(consumptionPer100km), p = Number(pricePerLiter);
  if (!(d >= 0) || !(c >= 0) || !(p >= 0)) throw new Error("distance/consumption/price must not be negative.");
  const litres = Math.round(((d / 100) * c) * 100) / 100;
  return { litres, totalCost: Math.round(litres * p * 100) / 100 };
}
/** IATA volumetric weight (L x W x H / divisor, divisor 5000 for centimetres). */
export function calculateVolumetricWeight(lengthCm: number, widthCm: number, heightCm: number, divisor = 5000): number {
  const dims = [Number(lengthCm), Number(widthCm), Number(heightCm)];
  const f = Number(divisor);
  if (dims.some((x) => !(x > 0)) || !(f > 0)) throw new Error("dimensions and divisor must be positive.");
  return Math.round(((dims[0] * dims[1] * dims[2]) / f) * 100) / 100;
}
/** Overtime pay (Saudi default 1.5x). */
export function calculateOvertimePay(hourlyRate: number, overtimeHours: number, multiplier = 1.5): number {
  const rate = Math.round(Number(hourlyRate) * 100) / 100;
  const hours = Number(overtimeHours), factor = Number(multiplier);
  if (!(rate >= 0) || !(hours >= 0) || !(factor >= 1)) throw new Error("rate/hours must be >= 0 and multiplier >= 1.");
  return Math.round(rate * hours * factor * 100) / 100;
}
/** Zakat on gold (nisab 85 g; 2.5% of market value when met). */
export function calculateZakatOnGold(grams: number, pricePerGram: number): { nisabMet: boolean; zakatable: number; zakat: number } {
  const w = Number(grams), p = Number(pricePerGram);
  if (!(w >= 0) || !(p >= 0)) throw new Error("grams and price_per_gram must not be negative.");
  if (w < 85) return { nisabMet: false, zakatable: 0, zakat: 0 };
  const zakatable = Math.round(w * p * 100) / 100;
  return { nisabMet: true, zakatable, zakat: Math.round(zakatable * 0.025 * 100) / 100 };
}

// ------------------------------------------------- wave ports: clinical scores
/** 0-10 pain score with standard bands (0 None, 1-3 Mild, 4-6 Moderate, 7-10 Severe). */
export function generatePainScore(score?: number): { score: number; category: string } {
  const s = score === undefined ? int(0, 10) : Math.floor(score);
  if (!(s >= 0 && s <= 10)) throw new Error("score must be 0-10.");
  const category = s === 0 ? "None" : s <= 3 ? "Mild" : s <= 6 ? "Moderate" : "Severe";
  return { score: s, category };
}
/** quick-SOFA (1 point each: RR >= 22, GCS < 15, SBP <= 100; >= 2 high risk). */
export function calculateQsofa(respiratoryRate: number, gcs: number, systolicBp: number): { score: number; risk: string } {
  let points = 0;
  if (Number(respiratoryRate) >= 22) points++;
  if (Math.floor(gcs) < 15) points++;
  if (Number(systolicBp) <= 100) points++;
  return { score: points, risk: points >= 2 ? "High" : "Low" };
}
/** AHA 2017 blood-pressure bands (crisis >180 or >120). */
export function categorizeBloodPressure(systolic: number, diastolic: number): { systolic: number; diastolic: number; category: string } {
  const sys = Number(systolic), dia = Number(diastolic);
  if (!(sys > 0) || !(dia > 0)) throw new Error("pressures must be positive.");
  const category = sys > 180 || dia > 120 ? "Hypertensive Crisis"
    : sys >= 140 || dia >= 90 ? "Hypertension Stage 2"
    : sys >= 130 || dia >= 80 ? "Hypertension Stage 1"
    : sys >= 120 ? "Elevated" : "Normal";
  return { systolic: sys, diastolic: dia, category };
}
/** Body surface area (Mosteller sqrt(h*w/3600), or DuBois). */
export function calculateBsa(heightCm: number, weightKg: number, method: "mosteller" | "dubois" = "mosteller"): { bsaM2: number; method: string } {
  const h = Number(heightCm), w = Number(weightKg);
  if (!(h > 0) || !(w > 0)) throw new Error("height_cm and weight_kg must be positive.");
  const value = method === "dubois" ? 0.007184 * w ** 0.425 * h ** 0.725 : Math.sqrt((h * w) / 3600);
  if (!isFinite(value)) throw new Error("method must be 'mosteller' or 'dubois'.");
  return { bsaM2: Math.round(value * 10000) / 10000, method };
}
/** Ideal body weight (Devine; heights under 5ft return the base weight). */
export function calculateIdealWeight(heightCm: number, sex: "male" | "female" = "male"): { heightCm: number; sex: string; idealWeightKg: number } {
  const heightIn = Number(heightCm) / 2.54;
  if (!(heightIn > 0)) throw new Error("height_cm must be positive.");
  if (sex !== "male" && sex !== "female") throw new Error("sex must be 'male' or 'female'.");
  const base = sex === "male" ? 50 : 45.5;
  return { heightCm: Math.round(Number(heightCm) * 10) / 10, sex, idealWeightKg: Math.round((base + 2.3 * Math.max(heightIn - 60, 0)) * 100) / 100 };
}
/** Basal metabolic rate (Mifflin-St Jeor). */
export function calculateBmr(weightKg: number, heightCm: number, age: number, sex: "male" | "female" = "male"): { bmrKcalPerDay: number } {
  const w = Number(weightKg), h = Number(heightCm), a = Math.floor(age);
  if (!(w > 0) || !(h > 0) || !(a >= 0)) throw new Error("weight/height must be positive and age >= 0.");
  if (sex !== "male" && sex !== "female") throw new Error("sex must be 'male' or 'female'.");
  const value = 10 * w + 6.25 * h - 5 * a + (sex === "male" ? 5 : -161);
  return { bmrKcalPerDay: Math.round(value * 10) / 10 };
}
/** Mean arterial pressure ((S + 2D)/3; <70 low, 70-100 normal, >100 high). */
export function calculateMap(systolic: number, diastolic: number): { systolic: number; diastolic: number; map: number; category: string } {
  const sys = Number(systolic), dia = Number(diastolic);
  if (!(sys > 0) || !(dia > 0) || dia > sys) throw new Error("Require 0 < diastolic <= systolic.");
  const value = Math.round(((sys + 2 * dia) / 3) * 10) / 10;
  return { systolic: sys, diastolic: dia, map: value, category: value < 70 ? "Low" : value <= 100 ? "Normal" : "High" };
}
/** Shock index (HR/SBP; >= 0.9 flags concern). */
export function calculateShockIndex(heartRate: number, systolicBp: number): { shockIndex: number; flag: string } {
  const hr = Number(heartRate), sys = Number(systolicBp);
  if (!(hr > 0) || !(sys > 0)) throw new Error("heart_rate and systolic_bp must be positive.");
  const index = Math.round((hr / sys) * 100) / 100;
  return { shockIndex: index, flag: index >= 0.9 ? "Concern" : "Normal" };
}
/** Fasting glucose, ADA bands (mg/dL). */
export function categorizeFastingGlucose(glucoseMgDl: number): { glucoseMgDl: number; category: string } {
  const v = Number(glucoseMgDl);
  if (!(v > 0)) throw new Error("glucose must be positive.");
  return { glucoseMgDl: v, category: v < 100 ? "Normal" : v <= 125 ? "Prediabetes" : "Diabetes" };
}
/** LDL cholesterol, ATP III bands (mg/dL). */
export function categorizeLdl(ldlMgDl: number): { ldlMgDl: number; category: string } {
  const v = Number(ldlMgDl);
  if (!(v > 0)) throw new Error("LDL must be positive.");
  const category = v < 100 ? "Optimal" : v < 130 ? "Near Optimal" : v < 160 ? "Borderline High" : v < 190 ? "High" : "Very High";
  return { ldlMgDl: v, category };
}
/** Creatinine clearance (Cockcroft-Gault, 0.85x for females). */
export function calculateCreatinineClearance(age: number, weightKg: number, serumCreatinine: number, sex: "male" | "female" = "male"): { clearanceMlMin: number } {
  const years = Math.floor(age), w = Number(weightKg), scr = Number(serumCreatinine);
  if (!(years >= 18) || !(w > 0) || !(scr > 0)) throw new Error("Require age >= 18, weight > 0, creatinine > 0.");
  if (sex !== "male" && sex !== "female") throw new Error("sex must be 'male' or 'female'.");
  let clearance = ((140 - years) * w) / (72 * scr);
  if (sex === "female") clearance *= 0.85;
  return { clearanceMlMin: Math.round(clearance * 10) / 10 };
}
export const RULE_OF_NINES: Record<string, number> = {
  head: 9, anteriorTorso: 18, posteriorTorso: 18, leftArm: 9, rightArm: 9, leftLeg: 18, rightLeg: 18, perineum: 1,
};
/** Burn extent (Wallace rule of nines; sums to 100 for the full body). */
export function calculateBurnArea(areas: string | string[]): { areas: string[]; tbsaPercent: number; severity: string } {
  const list = (Array.isArray(areas) ? areas : String(areas).split(","))
    .map((a) => a.trim())
    .map((a) => a.replace(/\s+/g, ""))
    .map((a) => a.charAt(0).toLowerCase() + a.slice(1))
    .map((a) => ({ anterior_torso: "anteriorTorso", posterior_torso: "posteriorTorso", left_arm: "leftArm", right_arm: "rightArm", left_leg: "leftLeg", right_leg: "rightLeg" }[a] ?? a))
    .filter(Boolean);
  const unknown = list.filter((a) => !(a in RULE_OF_NINES));
  if (!list.length || unknown.length) throw new Error(`Unknown burn region(s): ${unknown.join(", ") || "(none)"}.`);
  const total = Math.round(list.reduce((acc, a) => acc + RULE_OF_NINES[a], 0) * 10) / 10;
  return { areas: list, tbsaPercent: total, severity: total < 10 ? "Minor" : total <= 20 ? "Moderate" : "Major" };
}
/** Newborn APGAR (5 criteria x 0-2; 7-10 normal, 4-6 fairly low, 0-3 critically low). */
export function calculateApgar(appearance: number, pulse: number, grimace: number, activity: number, respiration: number): { score: number; category: string } {
  const scores = [appearance, pulse, grimace, activity, respiration].map(Number);
  if (scores.some((s) => !(s >= 0 && s <= 2))) throw new Error("Each APGAR component must be 0-2.");
  const total = scores.reduce((a, b) => a + b, 0);
  return { score: total, category: total >= 7 ? "Normal" : total >= 4 ? "Fairly Low" : "Critically Low" };
}
/** Glasgow Coma Scale (eye 1-4, verbal 1-5, motor 1-6; 13-15 mild, 9-12 moderate, 3-8 severe). */
export function calculateGcs(eye: number, verbal: number, motor: number): { total: number; severity: string } {
  const e = Math.floor(eye), v = Math.floor(verbal), m = Math.floor(motor);
  if (!(e >= 1 && e <= 4)) throw new Error("eye must be 1-4.");
  if (!(v >= 1 && v <= 5)) throw new Error("verbal must be 1-5.");
  if (!(m >= 1 && m <= 6)) throw new Error("motor must be 1-6.");
  const total = e + v + m;
  return { total, severity: total >= 13 ? "Mild" : total >= 9 ? "Moderate" : "Severe" };
}
/** Remaining drug after exponential decay (half-life kinetics). */
export function calculateDrugRemaining(initialDose: number, halfLifeHours: number, elapsedHours: number): { remainingMg: number; eliminatedPercent: number } {
  const initial = Number(initialDose), half = Number(halfLifeHours), elapsed = Number(elapsedHours);
  if (!(initial >= 0) || !(half > 0) || !(elapsed >= 0)) throw new Error("initial/elapsed must be >= 0 and half-life > 0.");
  const remaining = Math.round(initial * 0.5 ** (elapsed / half) * 10000) / 10000;
  return { remainingMg: remaining, eliminatedPercent: initial ? Math.round((1 - remaining / initial) * 10000) / 100 : 0 };
}
/** Gestational week to trimester (1-13 first, 14-27 second, 28-42 third). */
export function getPregnancyTrimester(week: number): { week: number; trimester: string } {
  const w = Math.floor(week);
  if (!(w >= 1 && w <= 42)) throw new Error("week must be 1-42.");
  return { week: w, trimester: w <= 13 ? "First" : w <= 27 ? "Second" : "Third" };
}
const BLOOD_COMPATIBILITY: Record<string, { donate: string[]; receive: string[] }> = {
  "O-": { donate: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"], receive: ["O-"] },
  "O+": { donate: ["O+", "A+", "B+", "AB+"], receive: ["O-", "O+"] },
  "A-": { donate: ["A-", "A+", "AB-", "AB+"], receive: ["O-", "A-"] },
  "A+": { donate: ["A+", "AB+"], receive: ["O-", "O+", "A-", "A+"] },
  "B-": { donate: ["B-", "B+", "AB-", "AB+"], receive: ["O-", "B-"] },
  "B+": { donate: ["B+", "AB+"], receive: ["O-", "O+", "B-", "B+"] },
  "AB-": { donate: ["AB-", "AB+"], receive: ["O-", "A-", "B-", "AB-"] },
  "AB+": { donate: ["AB+"], receive: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"] },
};
/** Red-cell transfusion compatibility (O- universal donor, AB+ universal recipient). */
export function getBloodCompatibility(bloodGroup: string): { bloodGroup: string; canDonateTo: string[]; canReceiveFrom: string[] } {
  const group = bloodGroup.trim().toUpperCase();
  const entry = BLOOD_COMPATIBILITY[group];
  if (!entry) throw new Error(`Unknown blood group '${bloodGroup}'.`);
  return { bloodGroup: group, canDonateTo: [...entry.donate], canReceiveFrom: [...entry.receive] };
}
/** Karvonen target heart rate + 50/60/70/80/85% zones. */
export function calculateHeartRateZones(age: number, restingHr: number, intensity = 0.7): { hrMax: number; target: number; zones: Record<string, number> } {
  const years = Math.floor(age), rest = Math.floor(restingHr), level = Number(intensity);
  if (!(years >= 1) || !(rest >= 1) || !(level >= 0.1 && level <= 1)) throw new Error("age/resting_hr must be positive, intensity 0.1-1.0.");
  const hrMax = 220 - years, reserve = hrMax - rest;
  if (reserve < 1) throw new Error("resting_hr must be below 220 - age.");
  const zones: Record<string, number> = {};
  for (const pct of [50, 60, 70, 80, 85]) zones[`${pct}%`] = Math.round((reserve * (pct / 100) + rest) * 10) / 10;
  const key = `${Math.round(level * 100)}%`;
  return { hrMax, target: key in zones ? zones[key] : Math.round((reserve * level + rest) * 10) / 10, zones };
}
/** Food energy via Atwater factors (protein 4, carbs 4, fat 9 kcal/g). */
export function calculateMacroCalories(proteinG: number, carbsG: number, fatG: number): { proteinKcal: number; carbsKcal: number; fatKcal: number; totalKcal: number } {
  const p = Number(proteinG), c = Number(carbsG), f = Number(fatG);
  if (!(p >= 0) || !(c >= 0) || !(f >= 0)) throw new Error("macro grams must not be negative.");
  const proteinKcal = p * 4, carbsKcal = c * 4, fatKcal = f * 9;
  return { proteinKcal, carbsKcal, fatKcal, totalKcal: Math.round((proteinKcal + carbsKcal + fatKcal) * 10) / 10 };
}

// ------------------------------------------------- wave ports: misc generators
export interface JobReference { name: string; title: string; company: string; relationship: string; phone: string; email: string }
/** Professional reference (name/title/company/relationship/phone/email). */
export function generateReference(): JobReference {
  const prof = generateProfile();
  const jobs = ["Senior Engineer", "Project Manager", "Team Lead", "HR Manager", "Director", "Accountant", "Analyst"];
  const rels = ["Former Manager", "Colleague", "Client", "Mentor", "Supervisor"];
  return { name: prof.person.fullEn, title: pick(jobs), company: prof.company.en, relationship: pick(rels), phone: prof.phone, email: prof.email };
}
/** Script detection (latin/arabic/mixed/other) + honest Latin->English heuristic. */
export function detectTextScript(text: string): string {
  const s = String(text ?? "");
  const latin = (s.match(/[A-Za-z]/g) || []).length;
  const arabic = (s.match(/[؀-ۿﭐ-﷿]/g) || []).length;
  if (latin > 0 && arabic > 0) return "mixed";
  if (latin > 0) return "latin";
  if (arabic > 0) return "arabic";
  return "other";
}
/** Language guess from script (Latin => en is a documented heuristic). */
export function detectTextLanguage(text: string): { script: string; likelyLanguage: string | null; note: string } {
  const script = detectTextScript(text);
  if (script === "arabic") return { script, likelyLanguage: "ar", note: "Arabic script implies Arabic." };
  if (script === "latin") return { script, likelyLanguage: "en", note: "Heuristic: Latin script assumed English." };
  return { script, likelyLanguage: null, note: "No dominant Latin or Arabic script found." };
}
/** Convert a speed between km/h, knots, mph and m/s (1 knot = 1.852 km/h). */
export function convertSpeed(value: number, fromUnit: "kmh" | "knots" | "mph" | "ms", toUnit: "kmh" | "knots" | "mph" | "ms"): { value: number; from: string; to: string; converted: number } {
  const factors: Record<string, number> = { kmh: 1, knots: 1.852, mph: 1.609344, ms: 3.6 };
  const source = String(fromUnit).toLowerCase(), target = String(toUnit).toLowerCase();
  if (!(source in factors) || !(target in factors)) throw new Error("units must be kmh, knots, mph or ms.");
  return { value: Number(value), from: source, to: target, converted: Math.round((Number(value) * factors[source]) / factors[target] * 10000) / 10000 };
}
/** Blend two HEX colors (ratio 0 gives the first, 1 the second). */
export function mixHexColors(hexFirst: string, hexSecond: string, ratio = 0.5): string {
  const blend = Number(ratio);
  if (!(blend >= 0 && blend <= 1)) throw new Error("ratio must be between 0 and 1.");
  const parse = (h: string): [number, number, number] => {
    const t = h.trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(t)) throw new Error(`Invalid HEX color '${h}'. Use RRGGBB.`);
    return [parseInt(t.slice(0, 2), 16), parseInt(t.slice(2, 4), 16), parseInt(t.slice(4, 6), 16)];
  };
  const [r1, g1, b1] = parse(hexFirst);
  const [r2, g2, b2] = parse(hexSecond);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * blend);
  return `#${[mix(r1, r2), mix(g1, g2), mix(b1, b2)].map((x) => x.toString(16).toUpperCase().padStart(2, "0")).join("")}`;
}
/** Convert to snake_case. */
export function toSnakeCase(text: string): string {
  const words = String(text).match(/[A-Z]?[a-z0-9]+|[A-Z]+(?![a-z])/g) ?? [];
  return words.map((w) => w.toLowerCase()).join("_");
}
/** Convert to camelCase (upperFirst gives PascalCase). */
export function toCamelCase(text: string, upperFirst = false): string {
  const words = String(text).match(/[A-Z]?[a-z0-9]+|[A-Z]+(?![a-z])/g) ?? [];
  if (!words.length) return "";
  const firstWord = words[0] as string | undefined;
  if (firstWord === undefined) return "";
  const head = upperFirst ? firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase() : firstWord.toLowerCase();
  return head + words.slice(1).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join("");
}
/** Convert a GPA between 5.0 and 4.0 scales (proportional). */
export function convertGpa(gpa: number, fromScale: 4.0 | 5.0 = 5.0, toScale: 4.0 | 5.0 = 4.0): { gpa: number; fromScale: number; toScale: number; converted: number; percent: number } {
  if ((fromScale !== 4 && fromScale !== 5) || (toScale !== 4 && toScale !== 5)) throw new Error("scales must be 4.0 or 5.0.");
  const v = Number(gpa);
  if (!(v >= 0 && v <= fromScale)) throw new Error(`gpa must be between 0 and ${fromScale}.`);
  return { gpa: v, fromScale, toScale, converted: Math.round((v / fromScale) * toScale * 100) / 100, percent: Math.round((v / fromScale) * 1000) / 10 };
}
const SAUDI_GRADES: [number, string][] = [[95, "A+"], [90, "A"], [85, "B+"], [80, "B"], [75, "C+"], [70, "C"], [65, "D+"], [60, "D"]];
/** Saudi university letter grade for a percentage (F below 60). */
export function classifySaudiGrade(percent: number): { percent: number; grade: string } {
  const score = Number(percent);
  if (!(score >= 0 && score <= 100)) throw new Error("percent must be 0-100.");
  for (const [bound, grade] of SAUDI_GRADES) {
    if (score >= bound) return { percent: score, grade };
  }
  return { percent: score, grade: "F" };
}

// ------------------------------------------------- wave ports: geohash + earth math
const GEOHASH_ALPHABET = "0123456789bcdefghjkmnpqrstuvwxyz";
/** Geohash (interleaved lon/lat bits in base32); (42.6,-5.6)@5 = ezs42. */
export function encodeGeohash(latitude: number, longitude: number, precision = 9): string {
  const lat = Number(latitude), lon = Number(longitude);
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error("latitude must be -90..90, longitude -180..180.");
  if (!Number.isInteger(precision) || precision < 1 || precision > 12) throw new Error("precision must be 1-12.");
  const latR = [-90, 90], lonR = [-180, 180];
  let bits = 0, code = 0, even = true, out = "";
  while (out.length < precision) {
    if (even) {
      const mid = (lonR[0] + lonR[1]) / 2;
      if (lon >= mid) { code = (code << 1) | 1; lonR[0] = mid; } else { code <<= 1; lonR[1] = mid; }
    } else {
      const mid = (latR[0] + latR[1]) / 2;
      if (lat >= mid) { code = (code << 1) | 1; latR[0] = mid; } else { code <<= 1; latR[1] = mid; }
    }
    even = !even;
    if (++bits === 5) { out += GEOHASH_ALPHABET[code]; bits = 0; code = 0; }
  }
  return out;
}
export interface GeohashCell { latitude: number; longitude: number; latError: number; lonError: number }
/** Decode a geohash to its cell center and error bounds. */
export function decodeGeohash(geohash: string): GeohashCell {
  const t = geohash.trim().toLowerCase();
  if (!t || [...t].some((c) => !GEOHASH_ALPHABET.includes(c))) throw new Error(`Invalid geohash '${geohash}'.`);
  const latR = [-90, 90], lonR = [-180, 180];
  let even = true;
  for (const ch of t) {
    let v = GEOHASH_ALPHABET.indexOf(ch);
    for (const mask of [16, 8, 4, 2, 1]) {
      if (even) {
        const mid = (lonR[0] + lonR[1]) / 2;
        if (v & mask) lonR[0] = mid; else lonR[1] = mid;
      } else {
        const mid = (latR[0] + latR[1]) / 2;
        if (v & mask) latR[0] = mid; else latR[1] = mid;
      }
      even = !even;
    }
  }
  return { latitude: (latR[0] + latR[1]) / 2, longitude: (lonR[0] + lonR[1]) / 2,
    latError: (latR[1] - latR[0]) / 2, lonError: (lonR[1] - lonR[0]) / 2 };
}
/** The 8 neighboring geohash cells. */
export function geohashNeighbors(geohash: string): Record<string, string> {
  const cell = decodeGeohash(geohash);
  const precision = geohash.trim().length;
  const dLat = cell.latError * 2, dLon = cell.lonError * 2;
  const shifts: Record<string, [number, number]> = {
    n: [dLat, 0], s: [-dLat, 0], e: [0, dLon], w: [0, -dLon],
    ne: [dLat, dLon], nw: [dLat, -dLon], se: [-dLat, dLon], sw: [-dLat, -dLon],
  };
  const out: Record<string, string> = {};
  for (const [key, [dla, dlo]] of Object.entries(shifts)) {
    const la = Math.min(Math.max(cell.latitude + dla, -90), 90);
    const lo = ((cell.longitude + dlo + 180) % 360 + 360) % 360 - 180;
    out[key] = encodeGeohash(la, lo, precision);
  }
  return out;
}
const EARTH_KM = 6371.0;
/** Great-circle distance via haversine (mean Earth radius 6371.0 km). */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r1 = (Number(lat1) * Math.PI) / 180, r2 = (Number(lat2) * Math.PI) / 180;
  const dLa = r2 - r1, dLo = ((Number(lon2) - Number(lon1)) * Math.PI) / 180;
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(r1) * Math.cos(r2) * Math.sin(dLo / 2) ** 2;
  return Math.round(2 * EARTH_KM * Math.asin(Math.sqrt(a)) * 10000) / 10000;
}
/** Destination from a start point along a great-circle bearing. */
export function calculateDestinationPoint(latitude: number, longitude: number, bearingDegrees: number, distanceKm: number): { latitude: number; longitude: number } {
  const lat1 = (Number(latitude) * Math.PI) / 180;
  const lon1 = (Number(longitude) * Math.PI) / 180;
  const theta = (Number(bearingDegrees) * Math.PI) / 180;
  const delta = Number(distanceKm) / EARTH_KM;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(delta) + Math.cos(lat1) * Math.sin(delta) * Math.cos(theta));
  const lon2 = lon1 + Math.atan2(Math.sin(theta) * Math.sin(delta) * Math.cos(lat1), Math.cos(delta) - Math.sin(lat1) * Math.sin(lat2));
  return { latitude: Math.round((lat2 * 180) / Math.PI * 1e6) / 1e6,
    longitude: Math.round((((lon2 * 180) / Math.PI + 540) % 360 - 180) * 1e6) / 1e6 };
}
/** Initial great-circle bearing (due north 0.0, due east on equator 90.0). */
export function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): { bearingDegrees: number; compass: string } {
  const r1 = (Number(lat1) * Math.PI) / 180;
  const r2 = (Number(lat2) * Math.PI) / 180;
  const delta = ((Number(lon2) - Number(lon1)) * Math.PI) / 180;
  const angle = Math.atan2(Math.sin(delta) * Math.cos(r2),
    Math.cos(r1) * Math.sin(r2) - Math.sin(r1) * Math.cos(r2) * Math.cos(delta));
  const bearing = Math.round((((angle * 180) / Math.PI + 360) % 360) * 10) / 10;
  return { bearingDegrees: bearing, compass: degreesToCompass(bearing).compass };
}
/** Bearing + 8-wind label for a heading in degrees. */
export function degreesToCompass(degrees: number, points: 8 | 16 = 8): { bearing: number; compass: string } {
  const v = ((Number(degrees) % 360) + 360) % 360;
  if (points === 8) {
    const winds = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return { bearing: Math.round(v * 10) / 10, compass: winds[Math.floor((v + 22.5) / 45) % 8] };
  }
  if (points === 16) {
    const winds = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return { bearing: Math.round(v * 10) / 10, compass: winds[Math.floor((v + 11.25) / 22.5) % 16] };
  }
  throw new Error("points must be 8 or 16.");
}
/** Bearing from a point to the Kaaba (21.4225 N, 39.8262 E). */
export function calculateQibla(latitude: number, longitude: number): { bearingDegrees: number; compass: string } {
  return calculateBearing(latitude, longitude, 21.4225, 39.8262);
}
/** Parse DMS (24°42'49"N) to decimal degrees (parses generateCoordsDms output). */
export function parseDms(dms: string): { decimal: number; hemisphere: string } {
  const m = /^\s*(\d+(?:\.\d+)?)\s*°\s*(\d+(?:\.\d+)?)\s*'\s*(\d+(?:\.\d+)?)\s*"\s*([NSEW])\s*$/.exec(dms);
  if (!m) throw new Error(`Invalid DMS '${dms}'. Use DD°MM'SS.s"H form.`);
  const [, dg, mn, sc, hemi] = m;
  if (!(Number(mn) < 60) || !(Number(sc) < 60)) throw new Error(`Invalid DMS '${dms}' (minutes/seconds < 60).`);
  let dec = Number(dg) + Number(mn) / 60 + Number(sc) / 3600;
  if (hemi === "S" || hemi === "W") dec = -dec;
  return { decimal: Math.round(dec * 1e6) / 1e6, hemisphere: hemi };
}

// ------------------------------------------------- wave ports: NMEA
/** NMEA XOR checksum (bytes between $ and *). */
export function nmeaChecksum(body: string): string {
  let check = 0;
  for (const ch of body) check ^= ch.charCodeAt(0);
  return check.toString(16).toUpperCase().padStart(2, "0");
}
function nmeaDegrees(value: number, lat: boolean): string {
  const mag = Math.abs(Number(value));
  const deg = Math.floor(mag);
  const min = (mag - deg) * 60;
  return `${String(deg).padStart(lat ? 2 : 3, "0")}${min.toFixed(4).padStart(7, "0")}`;
}
/** NMEA GPGGA fix sentence with a valid checksum. */
export function generateNmeaGpgga(latitude: number, longitude: number, utcTime = "120000.00", fixQuality: 0 | 1 | 2 = 1, satellites = 8): string {
  const lat = Number(latitude), lon = Number(longitude);
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error("latitude must be -90..90, longitude -180..180.");
  if (!/^\d{6}(\.\d{1,2})?$/.test(utcTime)) throw new Error("utc_time must be hhmmss.ss.");
  if (![0, 1, 2].includes(fixQuality)) throw new Error("fix_quality must be 0, 1 or 2.");
  if (!Number.isInteger(satellites) || satellites < 0 || satellites > 12) throw new Error("satellites must be 0-12.");
  const body = `GPGGA,${utcTime},${nmeaDegrees(lat, true)},${lat >= 0 ? "N" : "S"},${nmeaDegrees(lon, false)},${lon >= 0 ? "E" : "W"},${fixQuality},${String(satellites).padStart(2, "0")},0.9,545.4,M,46.9,M,,`;
  return `$${body}*${nmeaChecksum(body)}`;
}
function parseNmeaLatLon(fields: string[], latIdx: number): { latitude: number; longitude: number } {
  const lat = parseInt(fields[latIdx].slice(0, 2), 10) + parseFloat(fields[latIdx].slice(2)) / 60;
  const lon = parseInt(fields[latIdx + 2].slice(0, 3), 10) + parseFloat(fields[latIdx + 2].slice(3)) / 60;
  if (!isFinite(lat) || !isFinite(lon)) throw new Error("Invalid NMEA coordinates.");
  if (!["N", "S"].includes(fields[latIdx + 1]) || !["E", "W"].includes(fields[latIdx + 3])) {
    throw new Error("Invalid NMEA hemisphere.");
  }
  return { latitude: Math.round((fields[latIdx + 1] === "S" ? -lat : lat) * 1e6) / 1e6,
    longitude: Math.round((fields[latIdx + 3] === "W" ? -lon : lon) * 1e6) / 1e6 };
}
function splitNmea(sentence: string, talkers: string[], minFields: number): string[] {
  const text = sentence.trim();
  if (!text.startsWith("$") || !text.includes("*")) throw new Error("Not an NMEA sentence (need $BODY*HH).");
  const star = text.lastIndexOf("*");
  const body = text.slice(1, star);
  if (nmeaChecksum(body) !== text.slice(star + 1).trim().toUpperCase()) throw new Error("Invalid NMEA checksum.");
  const fields = body.split(",");
  if (!talkers.includes(fields[0]) || fields.length < minFields) throw new Error(`Not a ${talkers[0].slice(2)} sentence.`);
  return fields;
}
/** Parse an NMEA GPGGA sentence (checksum verified). */
export function parseNmeaGpgga(sentence: string): { utcTime: string; latitude: number; longitude: number; fixQuality: number; satellites: number; hdop: number; altitudeM: number } {
  const f = splitNmea(sentence, ["GPGGA", "GNGGA", "GLGGA"], 15);
  const { latitude, longitude } = parseNmeaLatLon(f, 2);
  return { utcTime: f[1], latitude, longitude, fixQuality: Number(f[6]), satellites: Number(f[7]), hdop: Number(f[8]), altitudeM: Number(f[9]) };
}
/** NMEA RMC (recommended minimum) sentence with a valid checksum. */
export function generateNmeaRmc(latitude: number, longitude: number, speedKnots = 5.5, course = 84.4, dateStr = "230394", utcTime = "123519"): string {
  const lat = Number(latitude), lon = Number(longitude);
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error("latitude must be -90..90, longitude -180..180.");
  if (!/^\d{6}$/.test(dateStr)) throw new Error("date_str must be DDMMYY.");
  if (!/^\d{6}(\.\d{1,2})?$/.test(utcTime)) throw new Error("utc_time must be hhmmss[.ss].");
  if (!(speedKnots >= 0) || !(course >= 0 && course < 360)) throw new Error("speed_knots must be >= 0 and course 0-360.");
  const body = `GPRMC,${utcTime},A,${nmeaDegrees(lat, true)},${lat >= 0 ? "N" : "S"},${nmeaDegrees(lon, false)},${lon >= 0 ? "E" : "W"},${speedKnots.toFixed(1).padStart(5, "0")},${course.toFixed(1).padStart(5, "0")},${dateStr},,,A`;
  return `$${body}*${nmeaChecksum(body)}`;
}
/** Parse an NMEA RMC sentence (checksum verified). */
export function parseNmeaRmc(sentence: string): { utcTime: string; status: string; latitude: number; longitude: number; speedKnots: number; course: number; date: string } {
  const f = splitNmea(sentence, ["GPRMC", "GNRMC", "GLRMC"], 12);
  const { latitude, longitude } = parseNmeaLatLon(f, 3);
  return { utcTime: f[1], status: f[2], latitude, longitude, speedKnots: Number(f[7]), course: Number(f[8]), date: f[9] };
}

// ------------------------------------------------- wave ports: IPv6 + reverse DNS
/** Parse an IPv6 address to a 128-bit bigint (strict, no IPv4-embedded form). */
function parseIpv6(s: string): bigint {
  const text = s.trim().toLowerCase();
  if (!text || text.includes(".") || (text.match(/::/g) || []).length > 1) throw new Error(`Invalid IPv6 address '${s}'.`);
  const halves = text.split("::");
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length > 1 && halves[1] ? halves[1].split(":") : [];
  const all = /^[0-9a-f]{1,4}$/;
  if ([...head, ...tail].some((g) => !all.test(g))) throw new Error(`Invalid IPv6 address '${s}'.`);
  if (halves.length === 1 && head.length !== 8) throw new Error(`Invalid IPv6 address '${s}'.`);
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) throw new Error(`Invalid IPv6 address '${s}'.`);
  const groups = [...head, ...Array(missing).fill("0"), ...tail];
  if (groups.length !== 8) throw new Error(`Invalid IPv6 address '${s}'.`);
  return groups.reduce((acc, g) => (acc << 16n) | BigInt(parseInt(g, 16)), 0n);
}
/** Compress a 128-bit IPv6 value to canonical short form. */
function compressIpv6Int(v: bigint): string {
  const g: number[] = [];
  for (let i = 7; i >= 0; i--) g.push(Number((v >> BigInt(i * 16)) & 0xffffn));
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  for (let i = 0; i <= 8; i++) {
    if (i < 8 && g[i] === 0) {
      if (curStart < 0) { curStart = i; curLen = 1; } else curLen++;
    } else {
      if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
      curStart = -1; curLen = 0;
    }
  }
  if (bestLen < 2) return g.map((x) => x.toString(16)).join(":");
  const out: string[] = [];
  for (let i = 0; i < 8;) {
    if (i === bestStart) { out.push(""); i += bestLen; if (i >= 8) out.push(""); }
    else { out.push(g[i].toString(16)); i++; }
  }
  return out.join(":").replace(/^:/, "::").replace(/:::/, "::");
}
/** Expand any IPv6 form to full 8-group lowercase. */
export function expandIpv6(address: string): string {
  const v = parseIpv6(address);
  const groups: string[] = [];
  for (let i = 7; i >= 0; i--) groups.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16).padStart(4, "0"));
  return groups.join(":");
}
/** Compress any IPv6 form to canonical short form. */
export function compressIpv6(address: string): string {
  return compressIpv6Int(parseIpv6(address));
}
/** RFC 4291 link-local address from a MAC (EUI-64, U/L bit flipped). */
export function generateLinkLocalIpv6(mac?: string): string {
  const src = (mac ?? generateMac(":")).trim();
  const clean = src.replace(/[^0-9A-Fa-f]/g, "");
  if (clean.length !== 12 || /[^0-9A-Fa-f]/.test(clean)) throw new Error(`Invalid MAC address '${mac}'.`);
  const first = (parseInt(clean.slice(0, 2), 16) ^ 0x02).toString(16).padStart(2, "0");
  const eui = BigInt("0x" + first + clean.slice(2, 6) + "fffe" + clean.slice(6));
  return compressIpv6Int((0xfe80n << 112n) | eui);
}
/** Random RFC 4193 ULA /48 prefix (fd + 40 random bits). */
export function generateUlaPrefix(): string {
  let rand = 0n;
  for (let i = 0; i < 40; i++) rand = (rand << 1n) | BigInt(int(0, 1));
  return compressIpv6Int((0xfdn << 120n) | (rand << 80n)) + "/48";
}
/** Reverse-DNS name (in-addr.arpa / full-nibble ip6.arpa). */
export function generatePtrRecord(ip: string): string {
  const v4 = /^\d{1,3}(\.\d{1,3}){3}$/.exec(ip.trim());
  if (v4) {
    const octets = ip.trim().split(".").map(Number);
    if (octets.some((o) => o > 255)) throw new Error(`Invalid IP address '${ip}'.`);
    return [...octets].reverse().join(".") + ".in-addr.arpa";
  }
  const v = parseIpv6(ip);
  const nibbles = v.toString(16).padStart(32, "0").split("").reverse().join(".");
  return nibbles + ".ip6.arpa";
}
/** Validate a reverse-DNS name (4 octets + in-addr.arpa, or 32 nibbles + ip6.arpa). */
export function validatePtrRecord(ptr: string): boolean {
  const t = ptr.trim().replace(/\.$/, "").toLowerCase();
  if (t.endsWith(".in-addr.arpa")) {
    const o = t.slice(0, -".in-addr.arpa".length).split(".");
    return o.length === 4 && o.every((x) => /^\d{1,3}$/.test(x) && Number(x) <= 255 && String(Number(x)) === x);
  }
  if (t.endsWith(".ip6.arpa")) {
    const n = t.slice(0, -".ip6.arpa".length).split(".");
    return n.length === 32 && n.every((x) => /^[0-9a-f]$/.test(x));
  }
  return false;
}
/** RFC 4291 solicited-node multicast address (FF02::1:FFxx:xxxx). */
export function generateSolicitedNode(ipv6: string): string {
  const low24 = parseIpv6(ipv6) & 0xffffffn;
  return compressIpv6Int((0xff02n << 112n) | (0x1n << 32n) | (0xffn << 24n) | low24);
}
function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some((x) => x > 255)) return null;
  return ((o[0] * 256 + o[1]) * 256 + o[2]) * 256 + o[3];
}
/** Classify an IP via documented registry rules (private/loopback/multicast/reserved/global/link-local). */
export function classifyIp(ip: string): { address: string; version: number; isPrivate: boolean; isLoopback: boolean; isMulticast: boolean; isReserved: boolean; isGlobal: boolean; isLinkLocal: boolean } {
  const text = ip.trim();
  const v4 = ipv4ToInt(text);
  if (v4 !== null) {
    const inCidr = (base: string, bits: number) => {
      const b = ipv4ToInt(base)!;
      const mask = bits === 0 ? 0 : (0xffffffff - (2 ** (32 - bits) - 1)) >>> 0;
      return (((v4 & mask) >>> 0) === (((b & mask) >>> 0)) && (v4 >>> 0) >= 0);
    };
    const isPrivate = inCidr("10.0.0.0", 8) || inCidr("172.16.0.0", 12) || inCidr("192.168.0.0", 16) || inCidr("100.64.0.0", 10);
    const isLoopback = inCidr("127.0.0.0", 8);
    const isMulticast = inCidr("224.0.0.0", 4);
    const isReserved = inCidr("240.0.0.0", 4);
    const isLinkLocal = inCidr("169.254.0.0", 16);
    const isGlobal = !(isPrivate || isLoopback || isMulticast || isReserved || isLinkLocal);
    return { address: text, version: 4, isPrivate, isLoopback, isMulticast, isReserved, isGlobal, isLinkLocal };
  }
  const v = parseIpv6(text);
  const inV6 = (hex: string, bits: number) => {
    const b = parseIpv6(hex + "::");
    const shift = 128n - BigInt(bits);
    return (v >> shift) === (b >> shift);
  };
  const isLoopback = v === 1n;
  const isMulticast = inV6("ff00", 8);
  const isLinkLocal = inV6("fe80", 10);
  const isPrivate = inV6("fc00", 7) || isLinkLocal;
  const isReserved = false;
  const isGlobal = !(isPrivate || isLoopback || isMulticast || isReserved || isLinkLocal) && v !== 0n;
  return { address: compressIpv6Int(v), version: 6, isPrivate, isLoopback, isMulticast, isReserved, isGlobal, isLinkLocal };
}
/** RFC 6598 carrier-grade NAT space (100.64.0.0/10). */
export function isCgnatIp(ip: string): boolean {
  const v = ipv4ToInt(ip);
  return v !== null && v >= ipv4ToInt("100.64.0.0")! && v <= ipv4ToInt("100.127.255.255")!;
}
/** RFC 6052 NAT64 address (64:ff9b::/96); 8.8.8.8 -> 64:ff9b::808:808. */
export function generateNat64(ipv4: string): string {
  const v = ipv4ToInt(ipv4);
  if (v === null) throw new Error(`Invalid IPv4 address '${ipv4}'.`);
  return compressIpv6Int((0x0064ff9b00000000n << 64n) | BigInt(v));
}
/** RFC 3056 6to4 address (2002:V4ADDR::/48); 8.8.8.8 -> 2002:808:808::. */
export function generate6to4(ipv4: string): string {
  const v = ipv4ToInt(ipv4);
  if (v === null) throw new Error(`Invalid IPv4 address '${ipv4}'.`);
  return compressIpv6Int((0x2002n << 112n) | (BigInt(v) << 80n));
}
/** MAC with consistent : or - separator. */
export function validateMac(mac: string): boolean {
  return /^[0-9A-Fa-f]{2}([:-])(?:[0-9A-Fa-f]{2}\1){4}[0-9A-Fa-f]{2}$/.test(mac.trim());
}
/** RFC 1035 domain/host validation (ASCII; encode IDNA first). Single labels pass. */
export function validateDomain(domain: string): boolean {
  const text = domain.trim().replace(/\.$/, "").toLowerCase();
  if (!text || text.length > 253 || /[^\x00-\x7f]/.test(text)) return false;
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const parts = text.split(".");
  return parts.every((p) => label.test(p)) && !/^\d+$/.test(parts[parts.length - 1]);
}
/** http/https URL with a valid host (domain, localhost or IP). */
export function validateUrl(url: string, schemes = "http,https"): boolean {
  const text = url.trim();
  if (!text || /\s/.test(text)) return false;
  let parsed: URL;
  try {
    parsed = new URL(text);
  } catch {
    return false;
  }
  const allowed = schemes.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!allowed.includes(parsed.protocol.replace(/:$/, "")) || !parsed.hostname) return false;
  const host = parsed.hostname;
  if (host === "localhost" || ipv4ToInt(host) !== null) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    try {
      parseIpv6(host.slice(1, -1));
      return true;
    } catch {
      return false;
    }
  }
  return validateDomain(host);
}
/** Conservative URL normalization (lowercase scheme/host, drop default ports). */
export function normalizeUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error(`Cannot parse URL '${url}'.`);
  }
  if (!parsed.protocol || !parsed.hostname) throw new Error(`Cannot parse URL '${url}'.`);
  const defaults: Record<string, string> = { "http:": "80", "https:": "443", "ws:": "80", "wss:": "443", "ftp:": "21" };
  let netloc = parsed.hostname.toLowerCase();
  if (parsed.username) netloc = parsed.username + (parsed.password ? `:${parsed.password}` : "") + "@" + netloc;
  if (parsed.port && parsed.port !== defaults[parsed.protocol]) netloc += `:${parsed.port}`;
  let path = parsed.pathname;
  if (path.length > 1 && path.endsWith("/")) path = path.replace(/\/+$/, "");
  return `${parsed.protocol}//${netloc}${path}${parsed.search}${parsed.hash}`;
}
/** Split a URL into its components. */
export function parseUrl(url: string): { scheme: string; host: string; port: number | null; path: string; query: string; fragment: string } {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error(`Cannot parse URL '${url}'.`);
  }
  if (!parsed.protocol || !parsed.hostname) throw new Error(`Cannot parse URL '${url}'.`);
  return { scheme: parsed.protocol.replace(/:$/, "").toLowerCase(), host: parsed.hostname.toLowerCase(),
    port: parsed.port ? Number(parsed.port) : null, path: parsed.pathname,
    query: parsed.search ? parsed.search.slice(1) : "", fragment: parsed.hash ? parsed.hash.slice(1) : "" };
}
/** Extract http(s) URLs from free text (deduped, order-preserving). */
export function extractUrls(text: string, schemes = "http,https"): string[] {
  const allowed = new Set(schemes.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
  const found = text.match(/[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^\s"'<>]+/g) ?? [];
  const cleaned = found.map((u) => u.replace(/[.,;:!?)\]}]+$/, ""));
  const unique = [...new Set(cleaned)];
  return unique.filter((u) => {
    const scheme = u.split("://", 1)[0].toLowerCase();
    return allowed.has(scheme) && validateUrl(u, schemes);
  });
}
/** DNS record with a type-plausible value (TTL 300/3600/86400). */
export function generateDnsRecord(recordType?: string, domain?: string): { name: string; type: string; value: string; ttl: number } {
  const host = (domain ?? generateDomain()).trim().replace(/\.$/, "");
  const name = host.includes(".") ? host : `${host}.${generateDomain()}`;
  const kind = (recordType ?? pick(["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SRV"])).toUpperCase();
  let value: string;
  if (kind === "A") value = `${int(1, 223)}.${int(0, 255)}.${int(0, 255)}.${int(1, 254)}`;
  else if (kind === "AAAA") value = generateIpv6().toLowerCase();
  else if (kind === "CNAME" || kind === "NS") value = generateDomain() + ".";
  else if (kind === "MX") value = `${int(0, 50)} ${generateDomain()}.`;
  else if (kind === "TXT") value = `"v=spf1 include:${generateDomain()} ~all"`;
  else if (kind === "SRV") value = `${int(0, 100)} ${int(0, 100)} ${pick([80, 443, 5060, 5222])} ${generateDomain()}.`;
  else throw new Error(`Unsupported record type '${recordType}'. Use A, AAAA, CNAME, MX, NS, TXT or SRV.`);
  return { name, type: kind, value, ttl: pick([300, 3600, 86400]) };
}

// ------------------------------------------------- wave ports: QR payloads
function escapeWifiField(text: string): string {
  return text.replace(/([;,:\\'"])/g, "\\$1");
}
/** ZXing WiFi QR string (WIFI:T:...;S:...;P:...;H:...;;). */
export function generateWifiQr(ssid: string, password?: string, auth: "WPA" | "WEP" | "nopass" = "WPA", hidden = false): string {
  const name = ssid;
  if (!name) throw new Error("ssid must not be empty.");
  const kind = auth.trim().toUpperCase();
  if (kind !== "WPA" && kind !== "WEP" && kind !== "NOPASS") throw new Error("auth must be WPA, WEP or nopass.");
  if (kind === "NOPASS" && password) throw new Error("nopass networks must not carry a password.");
  if (kind !== "NOPASS" && !password) throw new Error(`${kind} networks need a password.`);
  const parts = [`WIFI:T:${kind === "NOPASS" ? "nopass" : kind}`, `S:${escapeWifiField(name)}`];
  if (password) parts.push(`P:${escapeWifiField(password)}`);
  if (hidden) parts.push("H:true");
  return parts.join(";") + ";;";
}
/** Parse a ZXing WiFi QR string back into its fields. */
export function parseWifiQr(qr: string): { auth: string; ssid: string; password: string | null; hidden: boolean } {
  const text = qr.trim();
  if (!text.startsWith("WIFI:") || !text.endsWith(";;")) throw new Error("Not a WiFi QR string (need WIFI:...;;).");
  const fields: Record<string, string> = {};
  let current = "", escaped = false;
  for (const ch of text.slice("WIFI:".length)) {
    if (escaped) { current += ch; escaped = false; }
    else if (ch === "\\") escaped = true;
    else if (ch === ";") {
      const idx = current.indexOf(":");
      if (idx >= 0 && !(current.slice(0, idx) in fields)) fields[current.slice(0, idx)] = current.slice(idx + 1);
      current = "";
    } else current += ch;
  }
  const auth = fields["T"] ?? "";
  if (auth !== "WPA" && auth !== "WEP" && auth !== "nopass") throw new Error(`Unknown WiFi auth '${auth}'.`);
  if (!("S" in fields) || !fields["S"]) throw new Error("WiFi QR string needs an SSID (S:).");
  return { auth, ssid: fields["S"], password: fields["P"] ?? null, hidden: fields["H"] === "true" };
}
/** European Payments Council QR payload (EPC069-12: BCD/002/1/SCT + ...). */
export function generateEpcQr(beneficiary: string, iban: string, amount: number, opts: { bic?: string; purpose?: string; reference?: string; message?: string } = {}): string {
  const name = beneficiary.trim();
  const cleanIban = iban.replace(/\s+/g, "").toUpperCase();
  const code = (opts.bic ?? "").trim().toUpperCase();
  if (!(name.length >= 1 && name.length <= 70)) throw new Error("beneficiary must be 1-70 characters.");
  if (cleanIban.length < 15 || cleanIban.length > 34 || !/^[0-9A-Z]+$/.test(cleanIban)) {
    throw new Error("iban must be 15-34 alphanumerics (spaces allowed, stripped).");
  }
  if (code && !/^([0-9A-Z]{8}|[0-9A-Z]{11})$/.test(code)) throw new Error("bic must be 8 or 11 alphanumerics when given.");
  const value = Math.round(Number(amount) * 100) / 100;
  if (!(value >= 0.01 && value <= 999999999.99)) throw new Error("amount must be 0.01-999999999.99.");
  const purpose = (opts.purpose ?? "").trim(), reference = (opts.reference ?? "").trim(), message = (opts.message ?? "").trim();
  if (purpose && purpose.length !== 4) throw new Error("purpose must be empty or exactly 4 characters.");
  if (reference.length > 25) throw new Error("reference must be at most 25 characters.");
  if (message.length > 140) throw new Error("message must be at most 140 characters.");
  const lines = ["BCD", "002", "1", "SCT", code, name, cleanIban, `EUR${value.toFixed(2)}`, purpose, reference, message];
  if (lines[9] && lines[10]) throw new Error("reference and message are mutually exclusive (EPC069-12).");
  return lines.join("\n");
}
export interface EpcQr { service: string; version: string; charset: string; bic: string; beneficiary: string; iban: string; currency: string; amount: number; purpose: string; reference: string; message: string }
/** Parse an EPC QR payload (header + EUR amount format checked). */
export function parseEpcQr(payload: string): EpcQr {
  let lines = payload.split("\n");
  if (lines.length === 12 && lines[lines.length - 1] === "") lines = lines.slice(0, -1);
  if (lines.length !== 11 || lines[0] !== "BCD" || lines[1] !== "002" || lines[2] !== "1" || lines[3] !== "SCT") {
    throw new Error("Not an EPC QR payload (need BCD/002/1/SCT header, 11 lines).");
  }
  const amountField = lines[7];
  if (!/^EUR\d+\.\d{2}$/.test(amountField)) throw new Error(`Invalid EPC amount '${amountField}'.`);
  return { service: lines[0], version: lines[1], charset: lines[2], bic: lines[4], beneficiary: lines[5],
    iban: lines[6], currency: "EUR", amount: Number(amountField.slice(3)), purpose: lines[8], reference: lines[9], message: lines[10] };
}

// ------------------------------------------------- wave ports: base58check family
const BTC_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const XRP_ALPHABET = "rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz";

/** Synchronous SHA-256 over bytes. Vector: sha256("abc"). */
function sha256bytes(bytes: Uint8Array): Uint8Array {
  const ml = bytes.length;
  const total = Math.ceil((ml + 9) / 64) * 64;
  const msg = new Uint8Array(total);
  msg.set(bytes);
  msg[ml] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(total - 8, Math.floor((ml * 8) / 4294967296));
  view.setUint32(total - 4, (ml * 8) >>> 0);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = (((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((x, i) => ov.setUint32(i * 4, x));
  return out;
}
function sha256hexBytes(bytes: Uint8Array): string {
  return Array.from(sha256bytes(bytes)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
/** Double-SHA256 checksum (first 4 bytes). */
function checksum4(payload: Uint8Array): Uint8Array {
  return sha256bytes(sha256bytes(payload)).slice(0, 4);
}
/** Base58 encode with an explicit alphabet (leading zeros -> first char). */
function base58Encode(payload: Uint8Array, alphabet: string): string {
  let value = 0n;
  for (const byte of payload) value = value * 256n + BigInt(byte);
  let out = "";
  while (value > 0n) {
    const mod = value % 58n;
    out = alphabet[Number(mod)] + out;
    value = value / 58n;
  }
  let leading = 0;
  while (leading < payload.length && payload[leading] === 0) leading++;
  return alphabet[0].repeat(leading) + out;
}
/** Base58 decode with an explicit alphabet. */
function base58Decode(text: string, alphabet: string): Uint8Array {
  let value = 0n;
  for (const ch of text) {
    const i = alphabet.indexOf(ch);
    if (i < 0) throw new Error(`Invalid Base58 character '${ch}'.`);
    value = value * 58n + BigInt(i);
  }
  const bytes: number[] = [];
  while (value > 0n) {
    bytes.unshift(Number(value % 256n));
    value = value / 256n;
  }
  let leading = 0;
  while (leading < text.length && text[leading] === alphabet[0]) leading++;
  const out = new Uint8Array(leading + bytes.length);
  out.set(bytes, leading);
  return out;
}
function randomBytes20(): Uint8Array {
  return Uint8Array.from({ length: 20 }, () => int(0, 255));
}
/** Build a versioned Base58Check P2PKH payload (version + 20 bytes + checksum). */
function base58checkP2pkh(version: number, alphabet: string = BTC_ALPHABET): string {
  const body = new Uint8Array(21);
  body[0] = version;
  body.set(randomBytes20(), 1);
  const full = new Uint8Array(25);
  full.set(body);
  full.set(checksum4(body), 21);
  return base58Encode(full, alphabet);
}
function validateBase58checkP2pkh(address: unknown, version: number, alphabet: string = BTC_ALPHABET): boolean {
  const text = String(address ?? "").trim();
  if (!text || [...text].some((c) => !alphabet.includes(c))) return false;
  let decoded: Uint8Array;
  try {
    decoded = base58Decode(text, alphabet);
  } catch {
    return false;
  }
  if (decoded.length !== 25 || decoded[0] !== version) return false;
  const check = checksum4(decoded.slice(0, 21));
  return decoded.slice(21).every((b, i) => b === check[i]);
}
/** Wallet Import Format (0x80 + 32 bytes [+ 0x01]; uncompressed starts with 5, compressed K/L). */
export function generateWif(compressed = true): string {
  const key = Uint8Array.from({ length: 32 }, () => int(0, 255));
  const body = new Uint8Array(compressed ? 34 : 33);
  body[0] = 0x80;
  body.set(key, 1);
  if (compressed) body[33] = 0x01;
  const full = new Uint8Array(body.length + 4);
  full.set(body);
  full.set(checksum4(body), body.length);
  return base58Encode(full, BTC_ALPHABET);
}
export function validateWif(wif: unknown): boolean {
  const text = String(wif ?? "").trim();
  if (!text || [...text].some((c) => !BTC_ALPHABET.includes(c))) return false;
  let decoded: Uint8Array;
  try {
    decoded = base58Decode(text, BTC_ALPHABET);
  } catch {
    return false;
  }
  if ((decoded.length !== 37 && decoded.length !== 38) || decoded[0] !== 0x80) return false;
  if (decoded.length === 38 && decoded[decoded.length - 5] !== 0x01) return false;
  const check = checksum4(decoded.slice(0, -4));
  return decoded.slice(-4).every((b, i) => b === check[i]);
}
/** Litecoin P2PKH (0x30, starts with L). */
export function generateLtc(): string {
  return base58checkP2pkh(0x30);
}
export function validateLtc(address: unknown): boolean {
  return validateBase58checkP2pkh(address, 0x30);
}
/** Dogecoin P2PKH (0x1E, starts with D). */
export function generateDoge(): string {
  return base58checkP2pkh(0x1e);
}
export function validateDoge(address: unknown): boolean {
  return validateBase58checkP2pkh(address, 0x1e);
}
/** Ripple XRP (version 0x00, starts with r; XRP alphabet). */
export function generateXrp(): string {
  const body = new Uint8Array(21);
  body.set(randomBytes20(), 1);
  const full = new Uint8Array(25);
  full.set(body);
  full.set(checksum4(body), 21);
  return base58Encode(full, XRP_ALPHABET);
}
export function validateXrp(address: unknown): boolean {
  return validateBase58checkP2pkh(address, 0x00, XRP_ALPHABET);
}
/** Bitcoin testnet P2PKH (0x6F, starts with m or n). */
export function generateBtcTestnet(): string {
  return base58checkP2pkh(0x6f);
}
export function validateBtcTestnet(address: unknown): boolean {
  return validateBase58checkP2pkh(address, 0x6f);
}
/** Bitcoin P2SH (0x05, starts with 3). */
export function generateBtcP2sh(): string {
  return base58checkP2pkh(0x05);
}
export function validateBtcP2sh(address: unknown): boolean {
  return validateBase58checkP2pkh(address, 0x05);
}
/** Rough network guess by shape (documented heuristic, not proof). */
export function detectCryptoNetwork(address: unknown): string {
  const text = String(address ?? "").trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(text)) return "ethereum";
  if (/^(bc1|tb1)/i.test(text)) return "bitcoin";
  if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(text)) return "bitcoin";
  if (/^[LM][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(text)) return "litecoin";
  if (/^D[a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(text)) return "dogecoin";
  if (text.startsWith("r") && text.length >= 25 && text.length <= 35
    && [...text].every((c) => XRP_ALPHABET.includes(c))) return "ripple";
  if (text && [...text].every((c) => BTC_ALPHABET.includes(c)) && (text.length === 43 || text.length === 44)) {
    return "solana";
  }
  return "Unknown";
}

// ------------------------------------------------- wave ports: bech32 segwit (BIP-173)
const BECH32_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
function bech32Polymod(values: number[]): number {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= GEN[i];
  }
  return chk >>> 0;
}
function bech32HrpExpand(hrp: string): number[] {
  return [...hrp].map((c) => c.charCodeAt(0) >> 5).concat([0], [...hrp].map((c) => c.charCodeAt(0) & 31));
}
function bech32CreateChecksum(hrp: string, data: number[]): number[] {
  const poly = bech32Polymod(bech32HrpExpand(hrp).concat(data, [0, 0, 0, 0, 0, 0])) ^ 1;
  return Array.from({ length: 6 }, (_, i) => (poly >> (5 * (5 - i))) & 31);
}
function bech32ConvertBits(data: number[], fromBits: number, toBits: number, pad: boolean): number[] | null {
  let acc = 0, bits = 0;
  const out: number[] = [];
  const maxv = (1 << toBits) - 1;
  for (const v of data) {
    if (v < 0 || v >> fromBits) return null;
    acc = (acc << fromBits) | v;
    bits += fromBits;
    while (bits >= toBits) {
      bits -= toBits;
      out.push((acc >> bits) & maxv);
    }
  }
  if (pad) {
    if (bits) out.push((acc << (toBits - bits)) & maxv);
  } else if (bits >= fromBits || ((acc << (toBits - bits)) & maxv)) {
    return null;
  }
  return out;
}
/** Native SegWit address (BIP-173): random v0 (20B) or v1+ (32B) program. */
export function generateSegwit(hrp: "bc" | "tb" = "bc", witnessVersion = 0): string {
  if (hrp !== "bc" && hrp !== "tb") throw new Error("hrp must be 'bc' or 'tb'.");
  if (!Number.isInteger(witnessVersion) || witnessVersion < 0 || witnessVersion > 16) {
    throw new Error("witness_version must be 0-16.");
  }
  const program = Array.from({ length: witnessVersion === 0 ? 20 : 32 }, () => int(0, 255));
  const data = [witnessVersion, ...bech32ConvertBits(program, 8, 5, true)!];
  const combined = data.concat(bech32CreateChecksum(hrp, data));
  return hrp + "1" + combined.map((d) => BECH32_CHARSET[d]).join("");
}
export interface DecodedSegwit { hrp: string; witnessVersion: number; programHex: string }
/** Decode a Bech32 segwit address (throws on any rule violation). */
export function decodeSegwit(address: string): DecodedSegwit {
  const text = String(address ?? "").trim();
  if (!text || (text.toLowerCase() !== text && text.toUpperCase() !== text)) {
    throw new Error("Bech32 must be all-lowercase or all-uppercase.");
  }
  const lower = text.toLowerCase();
  if (lower.length < 11 || lower.length > 90) throw new Error("Bech32 length must be 11-90.");
  const pos = lower.lastIndexOf("1");
  if (pos < 1 || pos + 7 > lower.length) throw new Error("Missing Bech32 separator/checksum.");
  const hrp = lower.slice(0, pos);
  const payload = lower.slice(pos + 1);
  if (!hrp || [...hrp].some((c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126)) {
    throw new Error("Invalid human-readable part.");
  }
  const data: number[] = [];
  for (const ch of payload) {
    const i = BECH32_CHARSET.indexOf(ch);
    if (i < 0) throw new Error("Invalid Bech32 data character.");
    data.push(i);
  }
  if (bech32Polymod(bech32HrpExpand(hrp).concat(data)) !== 1) throw new Error("Invalid Bech32 checksum.");
  const version = data[0];
  const program = bech32ConvertBits(data.slice(1, -6), 5, 8, false);
  if (version > 16 || !program || program.length < 2 || program.length > 40) {
    throw new Error("Invalid witness program.");
  }
  if (version === 0 && program.length !== 20 && program.length !== 32) {
    throw new Error("Version-0 program must be 20 or 32 bytes.");
  }
  return { hrp, witnessVersion: version, programHex: program.map((b) => b.toString(16).padStart(2, "0")).join("") };
}
/** Validate a native SegWit address (default hrps bc/tb; explicit hrp overrides). */
export function validateSegwit(address: unknown, hrp?: string): boolean {
  try {
    const d = decodeSegwit(String(address ?? ""));
    return hrp !== undefined ? d.hrp === hrp.toLowerCase() : d.hrp === "bc" || d.hrp === "tb";
  } catch {
    return false;
  }
}

// ============================================================ wave 12: panel gaps + new
// Fills the ~30 implemented-but-unwired generators (airport, vehicle,
// property, job ads, flights/hotels, courses, meetings, plus-codes, …)
// and adds the most-requested new ones (nicknames, zodiac, Iqama/visa,
// national address, dice/lottery, passphrase, prayer times, allergies,
// suppliers, student IDs …). Same paired-record rule: EN and AR are one
// draw, and every random draw uses int()/pick()/R() so the seed contract holds.

// ------------------------------------------------- person extras 8 (new)

const NICKNAMES_M: Paired[] = [
  { en: "Hamoudi", ar: "حمودي" },
  { en: "Aboud", ar: "عبود" },
  { en: "Saeed", ar: "سعيدو" },
  { en: "Faisal", ar: "فيصل" },
  { en: "Turki", ar: "تركي" },
  { en: "Abo Fahad", ar: "أبو فهد" },
  { en: "Dahi", ar: "داحي" },
  { en: "Hassoun", ar: "حسون" },
  { en: "Jaad", ar: "جعاد" },
];
const NICKNAMES_F: Paired[] = [
  { en: "Noura", ar: "نورة" },
  { en: "Iman", ar: "إيمانو" },
  { en: "Soso", ar: "سوسو" },
  { en: "Lulu", ar: "لولو" },
  { en: "Reema", ar: "ريما" },
  { en: "Umm Khaled", ar: "أم خالد" },
  { en: "Noof", ar: "نوف" },
  { en: "Shamsa", ar: "شمسة" },
  { en: "Mouza", ar: "موزة" },
];
export function generateNickname(gender: Gender | "any" = "any"): Paired {
  const g = gender === "any" ? (R() < 0.5 ? "m" : "f") : gender;
  return pick(g === "f" ? NICKNAMES_F : NICKNAMES_M);
}

const SUFFIXES: Paired[] = [
  { en: "Jr.", ar: "الابن" },
  { en: "Sr.", ar: "الأب" },
  { en: "II", ar: "الثاني" },
  { en: "III", ar: "الثالث" },
];
export function generateSuffix(): Paired {
  return pick(SUFFIXES);
}

const ZODIAC: { en: string; ar: string; m1: number; d1: number; m2: number; d2: number }[] = [
  { en: "Capricorn", ar: "الجدي", m1: 12, d1: 22, m2: 1, d2: 19 },
  { en: "Aquarius", ar: "الدلو", m1: 1, d1: 20, m2: 2, d2: 18 },
  { en: "Pisces", ar: "الحوت", m1: 2, d1: 19, m2: 3, d2: 20 },
  { en: "Aries", ar: "الحمل", m1: 3, d1: 21, m2: 4, d2: 19 },
  { en: "Taurus", ar: "الثور", m1: 4, d1: 20, m2: 5, d2: 20 },
  { en: "Gemini", ar: "الجوزاء", m1: 5, d1: 21, m2: 6, d2: 20 },
  { en: "Cancer", ar: "السرطان", m1: 6, d1: 21, m2: 7, d2: 22 },
  { en: "Leo", ar: "الأسد", m1: 7, d1: 23, m2: 8, d2: 22 },
  { en: "Virgo", ar: "العذراء", m1: 8, d1: 23, m2: 9, d2: 22 },
  { en: "Libra", ar: "الميزان", m1: 9, d1: 23, m2: 10, d2: 22 },
  { en: "Scorpio", ar: "العقرب", m1: 10, d1: 23, m2: 11, d2: 21 },
  { en: "Sagittarius", ar: "القوس", m1: 11, d1: 22, m2: 12, d2: 21 },
];
/** Western zodiac derived from ONE birthdate (EN/AR can never disagree). */
export function generateZodiac(birthISO: string): Paired {
  const b = new Date(`${birthISO}T00:00:00`);
  const m = b.getMonth() + 1, d = b.getDate();
  for (const z of ZODIAC) {
    if (z.m1 === 12 && (m === 12 ? d >= z.d1 : m === 1 ? d <= z.d2 : false)) return { en: z.en, ar: z.ar };
    if (m === z.m1 ? d >= z.d1 : m === z.m2 ? d <= z.d2 : false) {
      if (!(z.m1 === 12)) return { en: z.en, ar: z.ar };
    }
  }
  return { en: "Capricorn", ar: "الجدي" };
}

// -------------------------------------------------- docs extras (new IDs)

/** Saudi resident (Iqama) ID: 10 digits starting with 2. */
export function generateResidentId(): string {
  return `2${Array.from({ length: 9 }, () => int(0, 9)).join("")}`;
}
/** Visit / work visa number: V + 8 digits. */
export function generateVisaNo(): string {
  return `V${Array.from({ length: 8 }, () => int(0, 9)).join("")}`;
}
/** Border number: 10 digits starting with 4 (entry-point style). */
export function generateBorderNo(): string {
  return `4${Array.from({ length: 9 }, () => int(0, 9)).join("")}`;
}

/** Saudi national-address bundle from one place + district + secondary. */
export function generateNationalAddress(place: Place, district?: Paired, secondaryNo?: string): Paired {
  const d = district ?? generateDistrict();
  const sec = secondaryNo ?? generateSecondaryNo();
  return {
    en: `${place.building} ${place.street.en}, ${d.en}, ${place.city.en} ${place.postal}-${sec}, ${place.country.en}`,
    ar: `${place.street.ar} ${toArabicDigits(place.building)}، حي ${d.ar}، ${place.city.ar} ${toArabicDigits(place.postal)}-${toArabicDigits(sec)}، ${place.country.ar}`,
  };
}

// -------------------------------------------------- numbers extras 8 (play)

/** Single die roll (1–sides). */
export function generateDice(sides = 6): string {
  return String(int(1, Math.max(2, Math.floor(sides))));
}
/** Coin flip, paired. */
export function generateCoinFlip(): Paired {
  return R() < 0.5 ? { en: "Heads", ar: "صورة" } : { en: "Tails", ar: "كتابة" };
}
/** Sorted lottery draw, e.g. 6 numbers from 1–49. */
export function generateLottery(count = 6, max = 49): string {
  const n = Math.max(1, Math.min(10, Math.floor(count)));
  const hi = Math.max(n, Math.floor(max));
  const pool = Array.from({ length: hi }, (_, i) => i + 1);
  return pickMany(pool, n).sort((a, b) => a - b).join("-");
}

// -------------------------------------------------- strings extras 8 (social/text)

/** Memorable 4-word passphrase (paired word lists, same positions). */
export function generatePassphrase(words = 4): Paired {
  const n = Math.max(2, Math.min(6, Math.floor(words)));
  const idx = pickMany(WORDS_EN.map((_, i) => i), Math.min(n, WORDS_EN.length));
  return { en: idx.map((i) => WORDS_EN[i]).join("-"), ar: idx.map((i) => WORDS_AR[i]).join("-") };
}
/** #Hashtag from English text (Robot-safe, no spaces). */
export function generateHashtag(textEn: string): string {
  const tag = latin(textEn).split(".").filter(Boolean).slice(0, 3).join("");
  return `#${tag || "test"}`.slice(0, 64);
}
/** @mention from a username. */
export function generateMention(username: string): string {
  return `@${username.toLowerCase().replace(/[^a-z0-9_.]/g, "")}`;
}
/** Short Wi-Fi style SSID. */
export function generateSsid(): string {
  return `${pick(["Majlis", "Diwan", "Home", "Office", "Fiber", "Noor"])}-${pick(["2G", "5G", " Guest"])}-${int(100, 999)}`;
}

// ---------------------------------------------------- dates extras 8 (Hijri/day)

/** Today rendered in the Hijri calendar (Umm al-Qura), EN + AR. */
export function generateHijriToday(): Paired {
  const now = new Date();
  return { en: formatHijri(now, "en"), ar: formatHijri(now, "ar") };
}

/** Approximate daily prayer times with ±10 min jitter (test data, not fatwa). */
export function generatePrayerTimes(): { fajr: string; sunrise: string; dhuhr: string; asr: string; maghrib: string; isha: string } {
  const j = () => int(-10, 10);
  const f = (h: number, m: number) => {
    const t = h * 60 + m + j();
    const hh = String(Math.floor(t / 60)).padStart(2, "0");
    const mm = String(((t % 60) + 60) % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  };
  return { fajr: f(5, 10), sunrise: f(6, 32), dhuhr: f(12, 15), asr: f(15, 30), maghrib: f(17, 55), isha: f(19, 25) };
}

/** Days until the next Ramadan (fixed Umm-al-Qura table, test-grade). */
export function generateRamadanCountdown(): { date: string; days: number; text: Paired } {
  const starts = ["2026-02-18", "2027-02-08", "2028-01-27", "2029-01-16", "2030-01-05"];
  const today = todayISO(0);
  const next = starts.find((s) => s >= today) ?? starts[starts.length - 1];
  const days = Math.max(0, Math.round((new Date(`${next}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 864e5));
  return {
    date: next, days: days,
    text: days === 0
      ? { en: "Ramadan starts today", ar: "رمضان يبدأ اليوم" }
      : { en: `Ramadan starts in ${days} days (${next})`, ar: `يبدأ رمضان بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")} (${toArabicDigits(next)})` },
  };
}

// -------------------------------------------------------- health extras (new)

const ALLERGIES: Paired[] = [
  { en: "Penicillin", ar: "البنسلين" },
  { en: "Peanuts", ar: "الفول السوداني" },
  { en: "Dust", ar: "الغبار" },
  { en: "Lactose", ar: "اللاكتوز" },
  { en: "None", ar: "لا يوجد" },
  { en: "Sesame", ar: "السمسم" },
  { en: "Shellfish", ar: "المأكولات البحرية" },
];
export function generateAllergy(): Paired {
  return pick(ALLERGIES);
}
const DIAGNOSES: Paired[] = [
  { en: "Common cold", ar: "زكام" },
  { en: "Seasonal flu", ar: "إنفلونزا موسمية" },
  { en: "Hypertension", ar: "ارتفاع ضغط الدم" },
  { en: "Type 2 diabetes", ar: "السكري من النوع الثاني" },
  { en: "Asthma", ar: "الربو" },
  { en: "Migraine", ar: "صداع نصفي" },
  { en: "Anemia", ar: "فقر دم" },
  { en: "Back pain", ar: "ألم ظهر" },
];
export function generateDiagnosis(): Paired {
  return pick(DIAGNOSES);
}
export interface Prescription {
  medicationEn: string; medicationAr: string;
  dosage: string;
  frequencyEn: string; frequencyAr: string;
}
const MEDS: Paired[] = [
  { en: "Paracetamol 500mg", ar: "باراسيتامول ٥٠٠ ملغ" },
  { en: "Amoxicillin 250mg", ar: "أموكسيسيلين ٢٥٠ ملغ" },
  { en: "Loratadine 10mg", ar: "لوراتادين ١٠ ملغ" },
  { en: "Omeprazole 20mg", ar: "أوميبرازول ٢٠ ملغ" },
  { en: "Ibuprofen 400mg", ar: "إيبوبروفين ٤٠٠ ملغ" },
  { en: "Vitamin C 1000mg", ar: "فيتامين سي ١٠٠٠ ملغ" },
  { en: "Cetirizine 10mg", ar: "سيتريزين ١٠ ملغ" },
  { en: "Metformin 500mg", ar: "ميتفورمين ٥٠٠ ملغ" },
];
const FREQS: Paired[] = [
  { en: "Once daily", ar: "مرة يوميًا" },
  { en: "Twice daily", ar: "مرتين يوميًا" },
  { en: "Every 8 hours", ar: "كل ٨ ساعات" },
  { en: "Before sleep", ar: "قبل النوم" },
];
export function generatePrescription(): Prescription {
  const m = pick(MEDS);
  const f = pick(FREQS);
  return {
    medicationEn: m.en, medicationAr: m.ar,
    dosage: `${int(1, 2)} tablet${R() < 0.5 ? "s" : ""}`,
    frequencyEn: f.en, frequencyAr: f.ar,
  };
}

// -------------------------------------------------- business extras 8 (supply)

const SUPPLIERS: Paired[] = [
  { en: "Al Noor Supplies", ar: "النور للتوريدات" },
  { en: "Gulf Paper Co.", ar: "شركة الخليج للورق" },
  { en: "Delta Foods", ar: "الدلتا للأغذية" },
  { en: "Rowad Trading", ar: "رواد للتجارة" },
  { en: "Amana Medical", ar: "أمانة الطبية" },
  { en: "Sahm Stationery", ar: "سهم للقرطاسية" },
  { en: "Rawafed Cleaning", ar: "روافد للتنظيف" },
  { en: "Qimmah Packaging", ar: "قمة للتغليف" },
];
export function generateSupplier(country?: Country): { name: Paired; vat: string; phone: string } {
  const c = country ?? pick(COUNTRIES);
  return { name: pick(SUPPLIERS), vat: generateVatNumber(c.code), phone: generatePhone(c) };
}
export function generateWarehouse(city?: City): { code: string; name: Paired } {
  const c = city ?? pick(pick(COUNTRIES).cities);
  return { code: `WH-${c.en.slice(0, 3).toUpperCase()}-${int(10, 99)}`, name: { en: `${c.en} Depot`, ar: `مستودع ${c.ar}` } };
}
/** Debit note (customer owes us more). */
export function generateDebitNote(): string {
  return `DBN-${new Date().getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`;
}
/** Credit note (we owe the customer). */
export function generateCreditNote(): string {
  return `CRN-${new Date().getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`;
}

// ---------------------------------------------------- education extras (new)

export function generateStudentId(): string {
  return `STU-${new Date().getFullYear()}-${String(int(1000, 9999))}`;
}
export interface Attendance {
  present: string;
  absent: string;
  pctEn: string; pctAr: string;
}
export function generateAttendance(total = 30): Attendance {
  const t = Math.max(1, Math.floor(total));
  const present = int(0, t);
  const pct = ((present / t) * 100).toFixed(1);
  return {
    present: `${present}/${t}`, absent: `${t - present}/${t}`,
    pctEn: `${pct}% attendance`, pctAr: `نسبة الحضور ${toArabicDigits(pct)}٪`,
  };
}

const ROOM_TYPES: Paired[] = [
  { en: "Single", ar: "مفردة" },
  { en: "Double", ar: "مزدوجة" },
  { en: "Twin", ar: "توأم" },
  { en: "Suite", ar: "جناح" },
  { en: "Family", ar: "عائلية" },
];
const BED_TYPES: Paired[] = [
  { en: "King bed", ar: "سرير كينغ" },
  { en: "Queen bed", ar: "سرير كوين" },
  { en: "Two singles", ar: "سريران مفردان" },
  { en: "Bunk beds", ar: "أسرّة طابقية" },
];
const ROOM_VIEWS: Paired[] = [
  { en: "City view", ar: "إطلالة على المدينة" },
  { en: "Sea view", ar: "إطلالة على البحر" },
  { en: "Garden view", ar: "إطلالة على الحديقة" },
  { en: "Pool view", ar: "إطلالة على المسبح" },
];
export interface HotelRoom {
  typeEn: string; typeAr: string;
  bedEn: string; bedAr: string;
  viewEn: string; viewAr: string;
}
export function generateHotelRoom(): HotelRoom {
  const t = pick(ROOM_TYPES), b = pick(BED_TYPES), v = pick(ROOM_VIEWS);
  return { typeEn: t.en, typeAr: t.ar, bedEn: b.en, bedAr: b.ar, viewEn: v.en, viewAr: v.ar };
}

// ============================================================ wave 13: bulk expansion
// ~55 new generators across every panel category. Same rules: one paired
// record per row, all randomness via int()/pick()/R() so seed lock holds.

// ------------------------------------------------- person extras 9

/** he/him vs she/her + Arabic هو/هي. */
export function generatePronouns(gender: Gender): Paired {
  return gender === "f" ? { en: "she/her", ar: "هي" } : { en: "he/him", ar: "هو" };
}
/** Generation cohort from a birthdate year. */
export function generateGeneration(birthISO: string): Paired {
  const y = new Date(`${birthISO}T00:00:00`).getFullYear();
  if (y >= 1997) return { en: "Gen Z", ar: "الجيل زد" };
  if (y >= 1981) return { en: "Millennial", ar: "جيل الألفية" };
  if (y >= 1965) return { en: "Gen X", ar: "الجيل إكس" };
  return { en: "Boomer", ar: "جيل الطفرة" };
}
/** Formal salutation from title + first name + gender. */
export function generateSalutation(title: Title, firstEn: string, firstAr: string, gender: Gender): Paired {
  const dear = gender === "f" ? "عزيزتي" : "عزيزي";
  return { en: `Dear ${title.en} ${firstEn}`, ar: `${dear} ${title.ar} ${firstAr}` };
}
/** Short form: A. Al-Otaibi / أ. العتيبي. */
export function generateShortName(firstEn: string, firstAr: string, lastEn: string, lastAr: string): Paired {
  return { en: `${(firstEn[0] ?? "X").toUpperCase()}. ${lastEn}`, ar: `${firstAr[0] ?? "أ"}. ${lastAr}` };
}

// ------------------------------------------------ location extras 8

/** Standalone street from a random place (reuses place engine). */
export function generateStreetOnly(): Paired {
  const p = generatePlace();
  return { en: p.street.en, ar: p.street.ar };
}
const W3W_EN = ["apple", "banana", "cherry", "desert", "falcon", "garden", "harbor", "island", "jasmine", "karam", "lemon", "mosque", "noor", "olive", "palm", "qamar", "rose", "sahara", "tower", "wadi"];
/** Fake what3words-style triple (test data, not real encoding). */
export function generateWhat3Words(): string {
  return pickMany(W3W_EN, 3).join(".");
}
export function generateUrbanType(): Paired {
  return pick([
    { en: "Urban", ar: "حضري" },
    { en: "Suburban", ar: "ضواحي" },
    { en: "Rural", ar: "ريفي" },
  ]);
}
/** Local HH:MM from an IANA timezone offset (test-grade, no DST tables). */
export function generateLocalTime(timezone: string): string {
  const off = generateTzOffset(timezone);
  const m = /^([+-])(\d{2}):(\d{2})$/.exec(off) ?? ["+", "+", "03", "00"];
  const mins = (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
  const now = new Date(Date.now() + mins * 60000);
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}`;
}

// ------------------------------------------------- contact extras 8

export interface DiscordHandle { handle: string; link: string }
export function generateDiscord(username: string): DiscordHandle {
  const tag = String(int(1000, 9999));
  const clean = username.toLowerCase().replace(/[^a-z0-9_.]/g, "");
  return { handle: `${clean}#${tag}`, link: `https://discord.com/users/${clean}${tag}` };
}
export function generateSkype(username: string): string {
  return `live:${username.toLowerCase().replace(/[^a-z0-9_.]/g, "")}`;
}
export function generateViber(phone: string): string {
  return `viber://chat?number=${phone.replace(/\D/g, "")}`;
}
export function generateContactHours(): Paired {
  return pick([
    { en: "Mon–Fri, 9AM–5PM", ar: "الإثنين–الجمعة، ٩ص–٥م" },
    { en: "Sun–Thu, 8AM–4PM", ar: "الأحد–الخميس، ٨ص–٤م" },
    { en: "24/7", ar: "على مدار الساعة" },
  ]);
}
export function generateCallback(phone: string): Paired {
  return {
    en: `Call me back at ${phone}`,
    ar: `أعيدوا الاتصال بي على ${toArabicDigits(phone)}`,
  };
}

// -------------------------------------------------- numbers extras 8

export function generateAttempts(totalMax = 5): Paired {
  const total = int(3, Math.max(3, totalMax));
  const used = int(1, total);
  return {
    en: `${used} of ${total} attempts used`,
    ar: `استُخدم ${toArabicDigits(String(used))} من ${toArabicDigits(String(total))} محاولات`,
  };
}
export function generateScoreOutOf(max = 100): { score: string; text: Paired } {
  const m = Math.max(10, Math.floor(max));
  const s = int(0, m);
  const pct = (s / m) * 100;
  const grade = pct >= 90 ? "A" : pct >= 80 ? "B" : pct >= 70 ? "C" : pct >= 60 ? "D" : "F";
  return {
    score: `${s}/${m}`,
    text: { en: `${s}/${m} (${grade})`, ar: `${toArabicDigits(String(s))}/${toArabicDigits(String(m))} (${grade})` },
  };
}
export function generateProgress(): Paired {
  const pct = int(0, 100);
  const filled = Math.round(pct / 10);
  return {
    en: `${pct}% ${"█".repeat(filled)}${"░".repeat(10 - filled)}`,
    ar: `${toArabicDigits(String(pct))}٪ ${"█".repeat(filled)}${"░".repeat(10 - filled)}`,
  };
}
export function generateFibonacci(count = 8): string {
  const n = Math.max(2, Math.min(12, Math.floor(count)));
  const out = [0, 1];
  while (out.length < n) out.push(out[out.length - 1] + out[out.length - 2]);
  return out.slice(0, n).join(",");
}
export function generatePowerOfTwo(expMax = 16): string {
  const e = int(1, Math.max(1, expMax));
  return `2^${e} = ${2 ** e}`;
}
export function generateBigInt(digits = 18): string {
  const n = Math.max(10, Math.min(22, Math.floor(digits)));
  let s = String(int(1, 9));
  while (s.length < n) s += int(0, 9);
  return s;
}

// -------------------------------------------------- strings extras 8

const NANO_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
export function generateNanoId(size = 21): string {
  const n = Math.max(8, Math.min(64, Math.floor(size)));
  return Array.from({ length: n }, () => NANO_ALPHABET[int(0, NANO_ALPHABET.length - 1)]).join("");
}
export function generateObjectId(): string {
  return Array.from({ length: 24 }, () => HEX[int(0, HEX.length - 1)]).join("");
}
export function generateCuid(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return `c${Array.from({ length: 24 }, () => chars[int(0, chars.length - 1)]).join("")}`;
}
/** Unsigned JWT shape (header.payload. with empty signature) for parser tests. */
export function generateJwtUnsigned(subject?: string): string {
  const sub = subject ?? generateSlug(2);
  return `${b64u(16)}.${b64u(24)}:${sub}.`;
}
export function generateMd5Of(text: string): string {
  return md5hex(text);
}
export function generateSha256Of(text: string): string {
  return sha256hexBytes(new TextEncoder().encode(text));
}
export function generateBase64Of(text: string): string {
  return base64encode(utf8bytes(text));
}
export function generateBarcode39(text?: string): string {
  const body = (text ?? generateAlphaNumeric(6).toUpperCase()).replace(/[^A-Z0-9\-. $/+%]/gi, "X").toUpperCase().slice(0, 20) || "TEST";
  return `*${body}*`;
}

// ---------------------------------------------------- dates extras 8

export function generateWeekAgo(): string {
  return todayISO(-7);
}
export function generateMonthAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return toISO(d);
}
/** Next occurrence of a weekday (Sun=0..Sat=6) strictly after today. */
export function generateNextWeekdayDate(weekday?: number): { date: string; day: Paired } {
  const wd = weekday === undefined ? int(0, 6) : Math.max(0, Math.min(6, Math.floor(weekday)));
  const names: Paired[] = [
    { en: "Sunday", ar: "الأحد" }, { en: "Monday", ar: "الاثنين" }, { en: "Tuesday", ar: "الثلاثاء" },
    { en: "Wednesday", ar: "الأربعاء" }, { en: "Thursday", ar: "الخميس" }, { en: "Friday", ar: "الجمعة" },
    { en: "Saturday", ar: "السبت" },
  ];
  const d = new Date();
  let delta = (wd - d.getDay() + 7) % 7;
  if (delta === 0) delta = 7;
  d.setDate(d.getDate() + delta);
  return { date: toISO(d), day: names[wd] };
}
export function generateSemester(): Paired {
  const y = new Date().getFullYear();
  return R() < 0.5
    ? { en: `Fall ${y}`, ar: `خريف ${toArabicDigits(String(y))}` }
    : { en: `Spring ${y}`, ar: `ربيع ${toArabicDigits(String(y))}` };
}
export function generateAcademicYear(): Paired {
  const y = new Date().getFullYear();
  return { en: `${y}/${y + 1}`, ar: `${toArabicDigits(String(y))}/${toArabicDigits(String(y + 1))}` };
}
export function generateDeadline(daysMax = 14): { date: string; flag: Paired } {
  const d = todayISO(int(1, Math.max(1, daysMax)));
  const days = Math.round((new Date(`${d}T00:00:00`).getTime() - new Date(`${todayISO(0)}T00:00:00`).getTime()) / 864e5);
  return {
    date: d,
    flag: days <= 3 ? { en: "Urgent", ar: "عاجل" } : { en: "Normal", ar: "عادي" },
  };
}
export function generateElapsed(): Paired {
  return generateTimeAgo(720);
}

// -------------------------------------------------------- text extras 8

const HEADLINES: Paired[] = [
  { en: "Breaking: new high-speed rail announced", ar: "عاجل: الإعلان عن قطار فائق السرعة" },
  { en: "Markets rally on tech earnings", ar: "الأسواق تنتعش بفضل أرباح التقنية" },
  { en: "National team wins qualifier", ar: "المنتخب يفوز في التصفيات" },
  { en: "New metro line opens downtown", ar: "افتتاح خط مترو جديد وسط المدينة" },
  { en: "Fuel prices updated for June", ar: "تحديث أسعار الوقود لشهر يونيو" },
  { en: "New terminal opens at the airport", ar: "افتتاح صالة جديدة في المطار" },
  { en: "Weekend matches schedule released", ar: "إعلان جدول مباريات نهاية الأسبوع" },
];
export function generateHeadline(): Paired {
  return pick(HEADLINES);
}
export function generateCaption(productEn: string, productAr: string): Paired {
  return { en: `Photo: ${productEn} on display`, ar: `صورة: ${productAr} معروض` };
}
export function generateAltText(productEn: string, productAr: string): Paired {
  return { en: `Image of ${productEn}`, ar: `صورة لـ ${productAr}` };
}
const TOOLTIPS: Paired[] = [
  { en: "Click to copy", ar: "انقر للنسخ" },
  { en: "Hover for details", ar: "مرر للتفاصيل" },
  { en: "Drag to reorder", ar: "اسحب لإعادة الترتيب" },
  { en: "Save to continue", ar: "احفظ للمتابعة" },
  { en: "Delete forever", ar: "احذف نهائيًا" },
  { en: "Share with team", ar: "شارك مع الفريق" },
];
export function generateTooltip(): Paired {
  return pick(TOOLTIPS);
}
const FAQS: { qEn: string; qAr: string; aEn: string; aAr: string }[] = [
  { qEn: "How do I reset my password?", qAr: "كيف أعيد تعيين كلمة المرور؟", aEn: "Use Forgot password on the login page.", aAr: "استخدم نسيت كلمة المرور في صفحة الدخول." },
  { qEn: "Where is my order?", qAr: "أين طلبي؟", aEn: "Track it from Orders with your tracking number.", aAr: "تتبعه من الطلبات برقم التتبع." },
  { qEn: "How do refunds work?", qAr: "كيف تعمل الاستردادات؟", aEn: "Refunds return to the original card within 5 days.", aAr: "تعود الاستردادات للبطاقة الأصلية خلال ٥ أيام." },
  { qEn: "How do I cancel my booking?", qAr: "كيف ألغي حجزي؟", aEn: "Open My bookings and tap Cancel.", aAr: "افتح حجوزاتي واضغط إلغاء." },
  { qEn: "How do I change my address?", qAr: "كيف أغير عنواني؟", aEn: "Edit it from Profile, Addresses.", aAr: "عدّله من الملف الشخصي، العناوين." },
  { qEn: "Is cash on delivery available?", qAr: "هل الدفع عند الاستلام متاح؟", aEn: "Yes, on orders under 500.", aAr: "نعم، للطلبات أقل من ٥٠٠." },
  { qEn: "How do I track my shipment?", qAr: "كيف أتتبع شحنتي؟", aEn: "Use the tracking link in your SMS.", aAr: "استخدم رابط التتبع في رسالتك." },
];
export interface FaqItem { qEn: string; qAr: string; aEn: string; aAr: string }
export function generateFaqItem(): FaqItem {
  const f = pick(FAQS);
  return { qEn: f.qEn, qAr: f.qAr, aEn: f.aEn, aAr: f.aAr };
}
export function generateChangelog(): { version: string; text: Paired } {
  const v = generateSemver();
  const t = pick([
    { en: "Fixed login timeout", ar: "إصلاح مهلة تسجيل الدخول" },
    { en: "Improved search speed", ar: "تحسين سرعة البحث" },
    { en: "Added Arabic PDF export", ar: "إضافة تصدير PDF بالعربية" },
  ]);
  return { version: v, text: { en: `v${v} — ${t.en}`, ar: `الإصدار ${toArabicDigits(v)} — ${t.ar}` } };
}
export function generateTermsShort(): Paired {
  return {
    en: "By using this service you agree to the terms and accept the refund policy.",
    ar: "باستخدامك هذه الخدمة فأنت توافق على الشروط وتقبل سياسة الاسترداد.",
  };
}
export function generatePlaceholderLong(): Paired {
  return { en: "Tell us more about the issue…", ar: "حدثنا أكثر عن المشكلة…" };
}

// -------------------------------------------------- business extras 9

export function generateCustomerId(): string {
  return `CUST-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`;
}
export function generateMembership(): { tier: Paired; expiry: string } {
  const tiers: Paired[] = [
    { en: "Silver", ar: "فضية" }, { en: "Gold", ar: "ذهبية" }, { en: "Platinum", ar: "بلاتينية" },
  ];
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return { tier: pick(tiers), expiry: toISO(d) };
}
export function generateProforma(): string {
  return `PI-${new Date().getFullYear()}-${String(int(1, 9999)).padStart(4, "0")}`;
}
export function generateRma(): string {
  return `RMA-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`;
}
export function generateStockAlert(max = 5): { qty: string; text: Paired } {
  const q = int(1, Math.max(1, max));
  return {
    qty: String(q),
    text: q === 1
      ? { en: "Only 1 left in stock!", ar: "لم يتبق سوى قطعة واحدة!" }
      : { en: `Only ${q} left in stock!`, ar: `لم يتبق سوى ${toArabicDigits(String(q))} قطع!` },
  };
}
export function generateInvoiceReminder(invoiceNo: string, maxDays = 60): Paired {
  const d = int(1, Math.max(1, maxDays));
  return {
    en: `Invoice ${invoiceNo} is overdue by ${d} day${d === 1 ? "" : "s"}.`,
    ar: `الفاتورة ${invoiceNo} متأخرة منذ ${arCount(d, "يوم", "يومان", "أيام", "يوماً")}.`,
  };
}
export function generateVendorRating(): { stars: string; text: Paired } {
  const v = (int(30, 50) / 10).toFixed(1);
  const c = int(10, 5000);
  return {
    stars: v,
    text: {
      en: `${v} (${c.toLocaleString("en-US")} ratings)`,
      ar: `${toArabicDigits(v)} (${toArabicDigits(c.toLocaleString("en-US"))} تقييم)`,
    },
  };
}

// ---------------------------------------------------- docs extras 2

export function generateWorkPermit(): { number: string; expiry: string } {
  return {
    number: `WP-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`,
    expiry: randomFutureISO(730),
  };
}
export function generateHealthCardNo(): string {
  return `HC-${Array.from({ length: 10 }, () => int(0, 9)).join("")}`;
}
export function generateFamilyRegistry(): string {
  return `1${Array.from({ length: 9 }, () => int(0, 9)).join("")}`;
}
export function generateBirthCert(): string {
  return `BC-${new Date().getFullYear()}-${String(int(100000, 999999))}`;
}
export function generateExitReentry(): { visa: string; validUntil: string } {
  return {
    visa: `ER-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`,
    validUntil: todayISO(90),
  };
}

// -------------------------------------------------- travel extras 2

export function generateBoardingPass(): { flightNo: string; seat: string; gate: string; boarding: string } {
  const fl = generateFlight();
  return { flightNo: fl.flightNo, seat: fl.seat, gate: fl.gate, boarding: generateTime24() };
}
export function generateItinerary(): Paired {
  const a = generateAirport(), b = generateAirport(), c2 = generateAirport();
  return {
    en: `${a.code} → ${b.code} → ${c2.code}`,
    ar: `${a.code} ← ${b.code} ← ${c2.code}`,
  };
}
export function generateCarRental(country?: Country): { carEn: string; carAr: string; days: string; totalEn: string; totalAr: string } {
  const v = generateVehicle(country);
  const days = int(1, 14);
  const daily = int(100, 400);
  const total = days * daily;
  const cur = country?.currency ?? "SAR";
  return {
    carEn: `${v.makeEn} ${v.model}`, carAr: `${v.makeAr} ${v.model}`,
    days: String(days),
    totalEn: `${moneyFmt(total)} ${cur} (${days}d × ${daily})`,
    totalAr: `${moneyAr(total, cur)} (${toArabicDigits(String(days))}أيام × ${toArabicDigits(String(daily))})`,
  };
}
export function generateTravelInsurance(): { policy: string; coverage: Paired } {
  const cov = pick([50000, 100000, 250000]);
  return {
    policy: `TI-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`,
    coverage: { en: `Coverage up to $${cov.toLocaleString("en-US")}`, ar: `تغطية حتى ${toArabicDigits(cov.toLocaleString("en-US"))} دولار` },
  };
}
export function generateFrequentFlyer(): { number: string; tier: Paired } {
  return {
    number: `FF-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`,
    tier: pick([{ en: "Silver", ar: "فضية" }, { en: "Gold", ar: "ذهبية" }, { en: "Platinum", ar: "بلاتينية" }]),
  };
}

// -------------------------------------------------- health extras 2

export function generateHeartRate(): { bpm: string; category: Paired } {
  const bpm = int(55, 115);
  return {
    bpm: `${bpm} bpm`,
    category: bpm < 100 ? { en: "Normal", ar: "طبيعي" } : { en: "Elevated", ar: "مرتفع" },
  };
}
const VACCINES: Paired[] = [
  { en: "Pfizer-BioNTech", ar: "فايزر-بيونتك" },
  { en: "AstraZeneca", ar: "أسترازينيكا" },
  { en: "Moderna", ar: "موديرنا" },
  { en: "Sinopharm", ar: "سينوفارم" },
  { en: "Flu (Influvac)", ar: "الإنفلونزا" },
  { en: "MMR", ar: "الحصبة والنكاف والحصبة الألمانية" },
];
export function generateVaccination(): { name: Paired; date: string; next: string } {
  const v = pick(VACCINES);
  const d = randomPastISO(730);
  const nx = new Date(`${d}T00:00:00`);
  nx.setDate(nx.getDate() + 180);
  return { name: v, date: d, next: toISO(nx) };
}
const SPECIALTIES: Paired[] = [
  { en: "Cardiology", ar: "قلبية" },
  { en: "Dermatology", ar: "جلدية" },
  { en: "Pediatrics", ar: "أطفال" },
  { en: "Orthopedics", ar: "عظام" },
  { en: "Ophthalmology", ar: "عيون" },
  { en: "ENT", ar: "أنف وأذن وحنجرة" },
  { en: "Neurology", ar: "مخ وأعصاب" },
  { en: "Urology", ar: "مسالك بولية" },
];
export function generateDoctorVisit(countryCode?: string): { doctorEn: string; doctorAr: string; specialtyEn: string; specialtyAr: string; date: string; time: string } {
  const doc = generatePerson("any");
  const sp = pick(SPECIALTIES);
  return {
    doctorEn: `Dr. ${doc.fullEn}`, doctorAr: `د. ${doc.fullAr}`,
    specialtyEn: sp.en, specialtyAr: sp.ar,
    date: randomFutureISO(60), time: generateTime24(),
  };
}
export function generateDosageSchedule(): Paired {
  return pick([
    { en: "1-0-1 (morning and evening)", ar: "حبة صباحًا وحبة مساءً" },
    { en: "1-1-1 (three times daily)", ar: "حبة ثلاث مرات يوميًا" },
    { en: "0-0-1 (at bedtime)", ar: "حبة عند النوم" },
  ]);
}

// ---------------------------------------------------- edu extras 2

export function generateTranscript(country?: Country): { semester: Paired; credits: string; gpaEn: string; gpaAr: string } {
  const sem = generateSemester();
  const credits = String(int(12, 18));
  const g = generateGpa();
  void country;
  return { semester: sem, credits, gpaEn: g.valueEn, gpaAr: g.valueAr };
}
export function generateScholarship(country?: Country): { name: Paired; pct: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const pct = pick([25, 50, 75, 100]);
  const amt = pct * 200;
  return {
    name: pick([{ en: "Merit Scholarship", ar: "منحة التفوق" }, { en: "Need-based Aid", ar: "مساعدة مالية" }]),
    pct: `${pct}%`,
    amountEn: `${moneyFmt(amt)} ${c.currency}/yr`, amountAr: `${moneyAr(amt, c.currency)}/سنة`,
  };
}
export function generateLibraryCard(): { number: string; expiry: string } {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 2);
  return { number: `LIB-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`, expiry: toISO(d) };
}
const THESIS_TITLES: Paired[] = [
  { en: "IoT-Based Attendance System", ar: "نظام الحضور berbasis إنترنت الأشياء" },
  { en: "Arabic Sentiment Analysis", ar: "تحليل المشاعر بالعربية" },
  { en: "E-Invoicing Adoption in SMEs", ar: "تبني الفوترة الإلكترونية في المنشآت الصغيرة" },
  { en: "ML-Based Fraud Detection", ar: "كشف الاحتيال بالتعلم الآلي" },
  { en: "Smart Traffic Routing", ar: "التوجيه الذكي لحركة المرور" },
  { en: "Chatbot for E-Gov Services", ar: "روبوت محادثة للخدمات الحكومية" },
  { en: "Solar Panel Efficiency", ar: "كفاءة الألواح الشمسية" },
];
export function generateThesis(): { title: Paired; supervisor: Paired } {
  const t = pick(THESIS_TITLES);
  const s = generatePerson("any");
  return { title: t, supervisor: { en: s.fullEn, ar: s.fullAr } };
}
export function generateInternship(country?: Country): { company: Paired; months: string; stipendEn: string; stipendAr: string } {
  const c = country ?? pick(COUNTRIES);
  const co = pick(COMPANIES);
  const mo = pick([3, 6, 12]);
  const st = mo * 1500;
  return {
    company: co, months: `${mo}`,
    stipendEn: `${moneyFmt(st)} ${c.currency}/mo`, stipendAr: `${moneyAr(st, c.currency)}/شهرياً`,
  };
}

// ============================================================ wave 14: bulk expansion 2
// ~50 more generators. Same paired-record + seed rules.

// ------------------------------------------------- person extras 10

/** Full name with quoted nickname: Mohammed "Hamoudi" Al-Otaibi. */
export function generateNameWithNickname(person: Person, nick: Paired): Paired {
  return {
    en: `${person.first.en} "${nick.en}" ${person.last.en}`,
    ar: `${person.first.ar} "${nick.ar}" ${person.last.ar}`,
  };
}
/** Age in total months (e.g. 30y → 360 months). */
export function generateAgeInMonths(birthISO: string): Paired {
  const m = Number(generateAge(birthISO)) * 12 + int(0, 11);
  return { en: `${m} months`, ar: `${toArabicDigits(String(m))} شهرًا` };
}
/** Years left until retirement at 60. */
export function generateRetirementCountdown(birthISO: string, retireAt = 60): Paired {
  const age = Number(generateAge(birthISO));
  const left = Math.max(0, retireAt - age);
  return left === 0
    ? { en: "Eligible for retirement", ar: "مستحق للتقاعد" }
    : { en: `${left} year${left === 1 ? "" : "s"} to retirement`, ar: `متبقٍ ${arCount(left, "سنة", "سنتان", "سنوات", "سنة")} على التقاعد` };
}
/** Driving eligibility (18+) from a birthdate. */
export function generateDrivingEligibility(birthISO: string): Paired {
  return Number(generateAge(birthISO)) >= 18
    ? { en: "Eligible to drive", ar: "مؤهل للقيادة" }
    : { en: "Not eligible to drive", ar: "غير مؤهل للقيادة" };
}

// ------------------------------------------------ location extras 9

export function generateFloorCount(): string {
  return String(int(1, 40));
}
const APT_TYPES: Paired[] = [
  { en: "Studio", ar: "استوديو" }, { en: "1BR", ar: "غرفة وصالة" },
  { en: "2BR", ar: "غرفتين وصالة" }, { en: "3BR", ar: "٣ غرف وصالة" },
  { en: "Penthouse", ar: "بنتهاوس" },
];
export function generateApartmentType(): Paired {
  return pick(APT_TYPES);
}
export function generateParkingSpot(): Paired {
  const n = `P${int(1, 300)}`;
  return {
    en: `${pick(["Covered", "Open"])} ${n}`,
    ar: `${pick([{ en: "Covered", ar: "مغطى" }, { en: "Open", ar: "مفتوح" }]).ar} ${toArabicDigits(n.replace("P", ""))}`,
  };
}
export function generateCommute(cityA: City, cityB?: City): Paired {
  const mins = int(10, 90);
  const km = (mins * 0.8).toFixed(1);
  void cityA; void cityB;
  return {
    en: `${mins} min (${km} km)`,
    ar: `${toArabicDigits(String(mins))} دقيقة (${toArabicDigits(km)} كم)`,
  };
}

// ------------------------------------------------- contact extras 9

export function generateBusinessCard(person: Person, title: Title, job: JobTitle, company: Company, phone: string, email: string): Paired {
  return {
    en: `${person.fullEn}\n${title.en} ${job.en} — ${company.en}\n${phone} · ${email}`,
    ar: `${person.fullAr}\n${title.ar} ${job.ar} — ${company.ar}\n${toArabicDigits(phone)} · ${email}`,
  };
}
export function generateIvrMenu(): Paired {
  return {
    en: "Press 1 for Arabic, 2 for sales, 0 for operator.",
    ar: "اضغط ١ للعربية، ٢ للمبيعات، ٠ للموظف.",
  };
}
export function generateAutoReply(daysOut = 3): Paired {
  const back = todayISO(int(1, Math.max(1, daysOut)));
  return {
    en: `Out of office until ${back}. For urgent matters call my mobile.`,
    ar: `خارج المكتب حتى ${toArabicDigits(back)}. للضرورة اتصل بجوالّي.`,
  };
}
export function generateSignatureHtml(person: Person, job: JobTitle, company: Company, phone: string): string {
  const clean = (s: string) => s.replace(/[<>&"]/g, "").trim();
  return `<b>${clean(person.fullEn)}</b><br>${clean(job.en)} · ${clean(company.en)}<br>${clean(phone)}`;
}

// -------------------------------------------------- numbers extras 9

export function generatePiDigits(digits = 5): Paired {
  const n = Math.max(2, Math.min(10, Math.floor(digits)));
  const pi = Math.PI.toFixed(n);
  return { en: pi, ar: toArabicDigits(pi) };
}
export function generatePercentageOf(pctMax = 100, baseMax = 1000): Paired {
  const pct = int(1, Math.max(1, pctMax));
  const base = Math.round(R() * baseMax * 100) / 100 + 10;
  const val = Math.round(base * pct / 100 * 100) / 100;
  return {
    en: `${pct}% of ${moneyFmt(base)} = ${moneyFmt(val)}`,
    ar: `${toArabicDigits(String(pct))}٪ من ${moneyAr(base, "SAR")} = ${moneyAr(val, "SAR")}`,
  };
}
export function generateAverage(count = 3, max = 100): Paired {
  const n = Math.max(2, Math.min(5, Math.floor(count)));
  const vals = Array.from({ length: n }, () => Math.round(R() * max * 10) / 10);
  const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100;
  return {
    en: `avg(${vals.join(", ")}) = ${avg}`,
    ar: `متوسط (${vals.map(toArabicDigits).join("، ")}) = ${toArabicDigits(String(avg))}`,
  };
}
export function generateMedian(count = 5, max = 100): string {
  const n = Math.max(3, Math.min(7, Math.floor(count)));
  const vals = Array.from({ length: n }, () => int(0, Math.max(1, max))).sort((a, b) => a - b);
  return String(vals[Math.floor(vals.length / 2)]);
}
export function generateRangeCountdown(from = 10): Paired {
  const s = Math.max(3, Math.floor(from));
  return { en: `${s}…3…2…1`, ar: `${toArabicDigits(`${s}…٣…٢…١`)}` };
}

// -------------------------------------------------- strings extras 9 (security)

export function generateAesKey(bits: 128 | 256 = 256): string {
  const bytes = bits === 128 ? 16 : 32;
  return Array.from({ length: bytes }, () => int(0, 255).toString(16).padStart(2, "0")).join("");
}
export function generateSshFingerprint(): string {
  return `SHA256:${generateBase64Token(43).replace(/=+$/, "")}`;
}
export function generateBearerToken(): string {
  return `Bearer ${generateToken()}`;
}
export function generateSessionId(): string {
  return `sess_${generateAlphaNumeric(24)}`;
}
export function generateCsrfToken(): string {
  return `csrf_${generateHex(32)}`;
}
export function generateWebhookSecret(): string {
  return `whsec_${generateAlphaNumeric(32)}`;
}

// ---------------------------------------------------- dates extras 9

export function generateUnixMs(): string {
  return String(randomDateBetween(new Date(2020, 0, 1), new Date()).getTime());
}
export function generateIsoWeekDate(): { date: string; iso: string; isoAr: string } {
  const w = generateWeekNumber();
  const iso = w.date.replace(/-/g, "") + "";
  return { date: w.date, iso: `${w.date.slice(0, 4)}-W${w.week.replace("Week ", "").split(",")[0]}`, isoAr: toArabicDigits(`${w.date.slice(0, 4)}-W${w.week.replace("Week ", "").split(",")[0]}`) };
}
const MOON: Paired[] = [
  { en: "New Moon", ar: "محاق" }, { en: "First Quarter", ar: "تربيع أول" },
  { en: "Full Moon", ar: "بدر" }, { en: "Last Quarter", ar: "تربيع أخير" },
];
export function generateMoonPhase(): Paired {
  return pick(MOON);
}
/** Days until next Hajj (test table, 8 Dhu al-Hijjah). */
export function generateHajjCountdown(): { date: string; text: Paired } {
  const starts = ["2026-05-25", "2027-05-15", "2028-05-03", "2029-04-22", "2030-04-11"];
  const today = todayISO(0);
  const next = starts.find((s) => s >= today) ?? starts[starts.length - 1];
  const days = Math.max(0, Math.round((new Date(`${next}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 864e5));
  return {
    date: next,
    text: days === 0
      ? { en: "Hajj starts today", ar: "يبدأ الحج اليوم" }
      : { en: `Hajj in ${days} days (${next})`, ar: `الحج بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")} (${toArabicDigits(next)})` },
  };
}
export function generateWorkWeek(): { sun: string; thu: string } {
  const d = new Date();
  const sun = new Date(d);
  sun.setDate(d.getDate() - ((d.getDay() + 7) % 7));
  const thu = new Date(sun);
  thu.setDate(sun.getDate() + 4);
  return { sun: toISO(sun), thu: toISO(thu) };
}

// -------------------------------------------------------- text extras 9

export function generatePushTitle(): Paired {
  return pick([
    { en: "Sale ends tonight!", ar: "التخفيضات تنتهي الليلة!" },
    { en: "Your order is on its way", ar: "طلبك في الطريق" },
    { en: "20% off this weekend", ar: "خصم ٢٠٪ نهاية الأسبوع" },
  ]);
}
export function generatePushBody(productEn: string, productAr: string): Paired {
  return { en: `${productEn} is back — tap to shop.`, ar: `${productAr} عاد — اضغط للتسوق.` };
}
export function generateSmsPromo(couponCode: string, pct: string): Paired {
  return {
    en: `Extra ${pct} off! Use ${couponCode} before midnight. STOP to opt out.`,
    ar: `خصم إضافي ${toArabicDigits(pct)}! استخدم ${couponCode} قبل منتصف الليل.`,
  };
}
export function generateEmailSubject(orderNo: string): Paired {
  return {
    en: `Your order ${orderNo} has shipped`,
    ar: `طلبك ${orderNo} تم شحنه`,
  };
}
const APP_REVIEWS: Paired[] = [
  { en: "Best app for booking, super fast!", ar: "أفضل تطبيق للحجز، سريع جدًا!" },
  { en: "Needs dark mode but works great.", ar: "يحتاج وضعًا ليليًا لكنه ممتاز." },
  { en: "Support replied in minutes.", ar: "الدعم رد خلال دقائق." },
  { en: "Easy checkout with Tabby.", ar: "دفع سهل مع تابي." },
  { en: "Arabic invoices look perfect.", ar: "الفواتير العربية تبدو مثالية." },
  { en: "Refund arrived in two days.", ar: "وصل الاسترداد خلال يومين." },
  { en: "Live tracking is accurate.", ar: "التتبع المباشر دقيق." },
];
export function generateAppReview(): Paired {
  const r = pick(APP_REVIEWS);
  const s = int(4, 5);
  return { en: `${"★".repeat(s)} ${r.en}`, ar: `${"★".repeat(s)} ${r.ar}` };
}
export function generateSurvey(): Paired {
  return {
    en: "How satisfied are you? (1–5)",
    ar: "ما مدى رضاك؟ (١–٥)",
  };
}

// -------------------------------------------------- business extras 10

export function generateTender(): { no: string; deadline: string } {
  return { no: `TND-${new Date().getFullYear()}-${String(int(100, 999))}`, deadline: randomFutureISO(90) };
}
export function generateAuction(): { startEn: string; startAr: string; currentEn: string; currentAr: string; ends: string } {
  const start = Math.round(int(100, 1000) / 10) * 10;
  const cur = start + int(10, 500);
  return {
    startEn: `${moneyFmt(start)} SAR`, startAr: moneyAr(start, "SAR"),
    currentEn: `${moneyFmt(cur)} SAR`, currentAr: moneyAr(cur, "SAR"),
    ends: randomFutureISO(30),
  };
}
export function generateCashback(rateMax = 10): Paired {
  const pct = int(1, Math.max(1, rateMax));
  const amt = Math.round(int(100, 2000) * pct / 100);
  return {
    en: `${pct}% cashback = ${moneyFmt(amt)} SAR`,
    ar: `استرداد ${toArabicDigits(String(pct))}٪ = ${moneyAr(amt, "SAR")}`,
  };
}
export function generateInstallments(monthsMax = 12): { months: string; monthlyEn: string; monthlyAr: string; totalEn: string; totalAr: string } {
  const total = Math.round(int(1200, 12000) / 100) * 100;
  const mo = pick([3, 6, 12].filter((m) => m <= Math.max(3, monthsMax)));
  const per = Math.round(total / mo * 100) / 100;
  return {
    months: String(mo),
    monthlyEn: `${moneyFmt(per)} SAR/mo`, monthlyAr: `${moneyAr(per, "SAR")}/شهرياً`,
    totalEn: `${moneyFmt(total)} SAR`, totalAr: moneyAr(total, "SAR"),
  };
}
export function generateWarrantyClaim(): { id: string; status: Paired } {
  return {
    id: `WCL-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`,
    status: pick([{ en: "Approved", ar: "مقبول" }, { en: "Under review", ar: "قيد المراجعة" }, { en: "Rejected", ar: "مرفوض" }]),
  };
}

// ---------------------------------------------------- docs extras 3

export function generatePassportValidity(countryCode?: string): { number: string; expiry: string } {
  const num = generatePassport(countryCode);
  const d = new Date();
  d.setFullYear(d.getFullYear() + 5);
  return { number: num, expiry: toISO(d) };
}
export function generateLicenseValidity(countryCode?: string): { number: string; expiry: string } {
  const num = generateDrivingLicense(countryCode);
  const d = new Date();
  d.setFullYear(d.getFullYear() + 10);
  return { number: num, expiry: toISO(d) };
}
export function generateVisaValidity(): { visa: string; entries: Paired; stay: string } {
  return {
    visa: generateVisaNo(),
    entries: R() < 0.5 ? { en: "Single entry", ar: "دخول واحد" } : { en: "Multiple entries", ar: "دخول متعدد" },
    stay: `${pick([30, 90, 180])} days`,
  };
}
export function generateInsuranceCard(): { policy: string; expiry: string } {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return { policy: `INS-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`, expiry: toISO(d) };
}

// -------------------------------------------------- travel extras 3

export function generateGateChange(): Paired {
  const from = `${"ABCDE"[int(0, 4)]}${int(1, 30)}`;
  let to = `${"ABCDE"[int(0, 4)]}${int(1, 30)}`;
  for (let i = 0; i < 5 && to === from; i++) to = `${"ABCDE"[int(0, 4)]}${int(1, 30)}`;
  return { en: `Gate changed ${from} → ${to}`, ar: `تغيرت البوابة ${from} ← ${to}` };
}
export function generateDelay(maxMin = 180): Paired {
  const m = int(15, Math.max(15, maxMin));
  return {
    en: `Delayed ${m} min`,
    ar: `تأخر ${arCount(m, "دقيقة", "دقيقتان", "دقائق", "دقيقة")}`,
  };
}
export function generateBaggage(): { tags: string; text: Paired } {
  const bags = int(1, 3);
  const tag = `BAG${Array.from({ length: 6 }, () => int(0, 9)).join("")}`;
  return {
    tags: tag,
    text: {
      en: `${bags} × 23kg (${tag})`,
      ar: `${toArabicDigits(String(bags))} × ٢٣كغ (${tag})`,
    },
  };
}
export function generateSeatChoice(): Paired {
  const seat = `${int(1, 60)}${"ABCDEF"[int(0, 5)]}`;
  const pref = pick([{ en: "Window", ar: "نافذة" }, { en: "Aisle", ar: "ممر" }, { en: "Extra legroom", ar: "مساحة إضافية" }]);
  return { en: `${seat} (${pref.en})`, ar: `${seat} (${pref.ar})` };
}
export function generateTravelAlert(cityEn: string, cityAr: string): Paired {
  const a = pick([
    { en: "Fog — drive carefully", ar: "ضباب — قد بحذر" },
    { en: "Road works — expect delays", ar: "أعمال طرق — توقع تأخيرًا" },
    { en: "Metro strike — use buses", ar: "إضراب مترو — استخدم الحافلات" },
  ]);
  return { en: `${cityEn}: ${a.en}`, ar: `${cityAr}: ${a.ar}` };
}

// -------------------------------------------------- health extras 3

export function generateLabResult(): { test: Paired; value: string; flag: Paired } {
  const t = pick([
    { en: "HbA1c", ar: "السكر التراكمي", v: `${(int(45, 80) / 10).toFixed(1)}%`, hi: 6.5 },
    { en: "Cholesterol", ar: "الكوليسترول", v: `${int(150, 260)} mg/dL`, hi: 200 },
    { en: "Vitamin D", ar: "فيتامين د", v: `${int(10, 60)} ng/mL`, hi: 100 },
  ]);
  const num = parseFloat(t.v);
  const high = num > (t.hi as number);
  return {
    test: { en: t.en, ar: t.ar },
    value: t.v,
    flag: high ? { en: "High", ar: "مرتفع" } : { en: "Normal", ar: "طبيعي" },
  };
}
export function generateRefill(medicationEn: string, medicationAr: string): Paired {
  const left = int(0, 3);
  return left === 0
    ? { en: `${medicationEn}: no refills left`, ar: `${medicationAr}: لا توجد إعادة صرف` }
    : { en: `${medicationEn}: ${left} refill${left === 1 ? "" : "s"} left`, ar: `${medicationAr}: ${arCount(left, "إعادة صرف", "إعادتا صرف", "إعادات صرف", "إعادة صرف")} متبقية` };
}
export function generateSteps(max = 20000): Paired {
  const s = int(0, Math.max(1000, max));
  return { en: `${s.toLocaleString("en-US")} steps`, ar: `${toArabicDigits(s.toLocaleString("en-US"))} خطوة` };
}
export function generateSleep(): Paired {
  const h = int(4, 10);
  const m = pick([0, 15, 30, 45]);
  return { en: `${h}h ${m}m sleep`, ar: `نوم ${toArabicDigits(String(h))} ساعات و${toArabicDigits(String(m))} دقيقة` };
}

// ---------------------------------------------------- edu extras 3

const DIPLOMAS: Paired[] = [
  { en: "Bachelor of Computer Science", ar: "بكالوريوس علوم الحاسب" },
  { en: "Master of Business Administration", ar: "ماجستير إدارة الأعمال" },
  { en: "Diploma in Nursing", ar: "دبلوم تمريض" },
  { en: "Master of Data Science", ar: "ماجستير علوم البيانات" },
  { en: "Bachelor of Nursing", ar: "بكالوريوس تمريض" },
];
export function generateDiploma(): { degree: Paired; honors: Paired; year: string } {
  return {
    degree: pick(DIPLOMAS),
    honors: R() < 0.4 ? { en: "with Honors", ar: "مع مرتبة الشرف" } : { en: "Pass", ar: "ناجح" },
    year: String(new Date().getFullYear() - int(0, 5)),
  };
}
export function generateGradeReport(): { math: string; science: string; english: string } {
  const g = () => pick(["A", "B+", "B", "C+", "C"]);
  return { math: g(), science: g(), english: g() };
}
export function generateTuition(country?: Country): { amountEn: string; amountAr: string; due: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10, 40) * 1000;
  return {
    amountEn: `${moneyFmt(amt)} ${c.currency}/sem`, amountAr: `${moneyAr(amt, c.currency)}/فصل`,
    due: randomFutureISO(120),
  };
}
export function generateDorm(): { building: string; room: Paired } {
  const b = `B${int(1, 8)}`;
  const r = `${int(100, 499)}-${pick(["A", "B"])}`;
  return { building: b, room: { en: `Room ${r}`, ar: `غرفة ${toArabicDigits(r)}` } };
}
export function generateClub(): { name: Paired; role: Paired } {
  return {
    name: pick([{ en: "Robotics Club", ar: "نادي الروبوت" }, { en: "Debate Club", ar: "نادي المناظرة" }, { en: "Football Team", ar: "فريق كرة القدم" }]),
    role: pick([{ en: "Member", ar: "عضو" }, { en: "President", ar: "رئيس" }]),
  };
}

// ============================================================ wave 15: bulk expansion 3

// Person extras 11
export function generateNameUpper(fullEn: string): string { return fullEn.toUpperCase(); }
export function generateNameLower(fullEn: string): string { return fullEn.toLowerCase(); }
export function generateMonogram(firstEn: string, lastEn: string, middleEn?: string): string {
  const m = middleEn ? middleEn[0] ?? "" : "";
  return `${(firstEn[0] ?? "X").toUpperCase()}${m.toUpperCase()}${(lastEn[0] ?? "Y").toUpperCase()}`;
}
export function generateLifeStage(birthISO: string): Paired {
  const a = Number(generateAge(birthISO));
  if (a < 13) return { en: "Child", ar: "طفل" };
  if (a < 20) return { en: "Teen", ar: "مراهق" };
  if (a < 60) return { en: "Adult", ar: "بالغ" };
  return { en: "Senior", ar: "كبير سن" };
}

// Location extras 10
export function generateBlockNo(): string { return `Block ${int(1, 50)}`; }
export function generateBlockNoAr(blockEn: string): string { return `مربع ${toArabicDigits(blockEn.replace("Block ", ""))}`; }
export function generateVillaNo(): string { return `Villa ${int(1, 120)}`; }
export function generateOfficeNo(): { office: string; floor: string } {
  const f = int(1, 40);
  return { office: `Office ${f}${String(int(1, 20)).padStart(2, "0")}`, floor: `Floor ${f}` };
}

// Contact extras 10
export function generateUnsubscribe(email: string): string {
  return `https://example.com/unsubscribe?email=${encodeURIComponent(email)}`;
}
export function generateEmailFooter(companyEn: string, companyAr: string): Paired {
  return {
    en: `© ${new Date().getFullYear()} ${companyEn}. Unsubscribe anytime.`,
    ar: `© ${toArabicDigits(String(new Date().getFullYear()))} ${companyAr}. يمكنك إلغاء الاشتراك في أي وقت.`,
  };
}
export function generateCallScript(firstEn: string, firstAr: string, companyEn: string, companyAr: string): Paired {
  return {
    en: `Hello ${firstEn}, this is ${companyEn}. Do you have a minute?`,
    ar: `مرحبًا ${firstAr}، معك ${companyAr}. هل لديك دقيقة؟`,
  };
}
export function generateVoicemail(phone: string): Paired {
  return {
    en: `You missed a call from ${phone}. Voicemail (0:42) saved.`,
    ar: `فاتتك مكالمة من ${toArabicDigits(phone)}. تم حفظ بريد صوتي (٠:٤٢).`,
  };
}

// Numbers extras 10
export function generateBinaryString(bits = 8): string {
  const n = Math.max(4, Math.min(16, Math.floor(bits)));
  return Array.from({ length: n }, () => (R() < 0.5 ? "0" : "1")).join("");
}
export function generateOctalString(digits = 6): string {
  const n = Math.max(3, Math.min(10, Math.floor(digits)));
  return Array.from({ length: n }, () => int(0, 7)).join("");
}
export function generateHexNumber(max = 65535): string {
  return `0x${int(0, Math.max(255, max)).toString(16).toUpperCase()}`;
}
export function generateScientific(): string {
  return `${(int(100, 999) / 100).toFixed(2)}e+${int(1, 6)}`;
}

// Strings extras 10 (delivery)
export function generateShortId(): string { return generateAlphaNumeric(7); }
export function generateApiSecret(): string { return `sec_${generateAlphaNumeric(32)}`; }
export function generateJwtRefresh(): string { return `refresh_${generateAlphaNumeric(24)}`; }
export function generateMagicLink(email: string): string {
  return `https://example.com/magic?email=${encodeURIComponent(email)}&token=${generateAlphaNumeric(20)}`;
}

// Dates extras 10
export function generateYearBounds(year?: number): { first: string; last: string } {
  const y = year ?? new Date().getFullYear();
  return { first: `${y}-01-01`, last: `${y}-12-31` };
}
export function generateDecade(): Paired {
  const y = new Date().getFullYear();
  const d = Math.floor(y / 10) * 10;
  return { en: `${d}s`, ar: `عقد ${toArabicDigits(String(d))}` };
}
export function generateFiscalQuarter(): Paired {
  const q = pick([
    { en: "FQ1", ar: "الربع المالي الأول" }, { en: "FQ2", ar: "الربع المالي الثاني" },
    { en: "FQ3", ar: "الربع المالي الثالث" }, { en: "FQ4", ar: "الربع المالي الرابع" },
  ]);
  return { en: `${q.en} ${new Date().getFullYear()}`, ar: `${q.ar} ${toArabicDigits(String(new Date().getFullYear()))}` };
}
export function generatePayPeriod(): Paired {
  return R() < 0.5
    ? { en: `1–15 ${todayISO(0).slice(0, 7)}`, ar: `١–١٥ ${toArabicDigits(todayISO(0).slice(0, 7))}` }
    : { en: `16–30 ${todayISO(0).slice(0, 7)}`, ar: `١٦–٣٠ ${toArabicDigits(todayISO(0).slice(0, 7))}` };
}

// Text extras 10 (service messages)
export function generateWelcome(companyEn: string, companyAr: string): Paired {
  return { en: `Welcome to ${companyEn}!`, ar: `مرحبًا بك في ${companyAr}!` };
}
export function generateGoodbye(): Paired {
  return { en: "Thanks for visiting. See you soon!", ar: "شكرًا لزيارتك. نراك قريبًا!" };
}
export function generateThankYou(orderNo: string): Paired {
  return { en: `Thank you! Order ${orderNo} received.`, ar: `شكرًا لك! تم استلام الطلب ${orderNo}.` };
}
export function generateSorry(): Paired {
  return pick([
    { en: "We're sorry for the inconvenience.", ar: "نعتذر عن الإزعاج." },
    { en: "Sorry, something went wrong on our side.", ar: "عذرًا، حدث خطأ من جهتنا." },
  ]);
}
export function generateCongrats(): Paired {
  return pick([
    { en: "Congratulations! You won a gift.", ar: "مبارك! ربحت هدية." },
    { en: "Congratulations on your graduation!", ar: "مبارك تخرجك!" },
  ]);
}

// Business extras 11
export function generateExpenseClaim(): { id: string; amountEn: string; amountAr: string; status: Paired } {
  const amt = Math.round(int(100, 5000) / 10) * 10;
  return {
    id: `EXP-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`,
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
    status: pick([{ en: "Pending", ar: "قيد الانتظار" }, { en: "Approved", ar: "معتمدة" }, { en: "Paid", ar: "مدفوعة" }]),
  };
}
export function generateAssetTag(): string { return `AST-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`; }
export function generateMaintenanceTicket(): { id: string; status: Paired } {
  return {
    id: `MT-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`,
    status: pick([{ en: "Open", ar: "مفتوحة" }, { en: "In progress", ar: "قيد التنفيذ" }, { en: "Closed", ar: "مغلقة" }]),
  };
}
export function generateShiftSwap(): Paired {
  const a = generatePerson("any"), b = generatePerson("any");
  return {
    en: `${a.fullEn} ↔ ${b.fullEn} swap approved`,
    ar: `تمت الموافقة على بدل ${a.fullAr} ↔ ${b.fullAr}`,
  };
}

// Docs extras 4
export function generateCustomsDec(): { no: string; dutyEn: string; dutyAr: string } {
  const duty = int(50, 2000);
  return {
    no: `CUS-${new Date().getFullYear()}-${String(int(100000, 999999))}`,
    dutyEn: `${moneyFmt(duty)} SAR`, dutyAr: moneyAr(duty, "SAR"),
  };
}
export function generateSecurityClearance(): Paired {
  return pick([{ en: "Cleared", ar: "مصرّح" }, { en: "Pending", ar: "قيد التدقيق" }, { en: "Denied", ar: "مرفوض" }]);
}
export function generateBuildingPermit(): { no: string; expiry: string } {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 2);
  return { no: `BP-${new Date().getFullYear()}-${String(int(1000, 9999))}`, expiry: toISO(d) };
}

// Travel extras 4
export function generateCheckin(flightNo: string): Paired {
  return {
    en: `Online check-in open for ${flightNo}`,
    ar: `تسجيل الوصول متاح لرحلة ${flightNo}`,
  };
}
export function generateUpgrade(): Paired {
  return pick([
    { en: "Upgraded to Business", ar: "تمت الترقية لدرجة الأعمال" },
    { en: "Upgrade waitlisted", ar: "الترقية على قائمة الانتظار" },
  ]);
}
export function generateDutyFree(): Paired {
  return { en: "Duty-free allowance: $500", ar: "حد السوق الحرة: ${toArabicDigits('500')} دولار".replace("${toArabicDigits('500')}", toArabicDigits("500")) };
}
export function generateTransit(): Paired {
  const h = int(1, 8);
  const city = pick([{ en: "Doha", ar: "الدوحة" }, { en: "Dubai", ar: "دبي" }, { en: "Istanbul", ar: "إسطنبول" }]);
  return {
    en: `Transit ${h}h in ${city.en}`,
    ar: `ترانزيت ${arCount(h, "ساعة", "ساعتان", "ساعات", "ساعة")} في ${city.ar}`,
  };
}

// Health extras 4
export function generateBmiPrime(bmiEn: string): string { return (Number(bmiEn) / 25).toFixed(2); }
export function generateBloodDonation(lastDaysAgo = 120): Paired {
  const next = todayISO(Math.max(0, 56 - Math.min(56, lastDaysAgo)));
  return {
    en: `Next donation after ${next}`,
    ar: `التبرع التالي بعد ${toArabicDigits(next)}`,
  };
}
export function generateCheckup(): { due: string; type: Paired } {
  return {
    due: randomFutureISO(180),
    type: pick([{ en: "Annual physical", ar: "فحص سنوي" }, { en: "Dental cleaning", ar: "تنظيف أسنان" }, { en: "Eye exam", ar: "فحص نظر" }]),
  };
}

// Edu extras 4
export function generateExamSchedule(): { subject: Paired; date: string; room: string } {
  const s = pick([{ en: "Math", ar: "رياضيات" }, { en: "Physics", ar: "فيزياء" }, { en: "English", ar: "إنجليزي" }]);
  return { subject: s, date: randomFutureISO(30), room: `R${int(100, 499)}` };
}
export function generateAssignment(): { title: Paired; due: string } {
  return {
    title: pick([{ en: "HW #3: Fractions", ar: "واجب ٣: الكسور" }, { en: "Lab report", ar: "تقرير المختبر" }]),
    due: randomFutureISO(14),
  };
}
export function generateGpaTrend(): Paired {
  const a = (int(25, 40) / 10).toFixed(1);
  const b = (Math.min(50, Number(a) * 10 + int(-5, 8)) / 10).toFixed(1);
  const up = Number(b) >= Number(a);
  return {
    en: `${a} → ${b} ${up ? "improving" : "declining"}`,
    ar: `${toArabicDigits(a)} ← ${toArabicDigits(b)} ${up ? "تحسّن" : "تراجع"}`,
  };
}

// ============================================================ wave 16: bulk expansion 4

// Person extras 12
const PETS: { en: string; ar: string; namesEn: string[]; namesAr: string[] }[] = [
  { en: "Cat", ar: "قطة", namesEn: ["Luna", "Milo", "Simba"], namesAr: ["لونا", "ميلو", "سيمبا"] },
  { en: "Dog", ar: "كلب", namesEn: ["Rex", "Bella", "Max"], namesAr: ["ريكس", "بيلا", "ماكس"] },
  { en: "Bird", ar: "عصفور", namesEn: ["Tweety", "Coco"], namesAr: ["تويتي", "كوكو"] },
];
export function generatePet(): { typeEn: string; typeAr: string; nameEn: string; nameAr: string } {
  const p = pick(PETS);
  const i = int(0, p.namesEn.length - 1);
  return { typeEn: p.en, typeAr: p.ar, nameEn: p.namesEn[i], nameAr: p.namesAr[i] };
}
export function generateFavoriteSport(): Paired {
  return pick([
    { en: "Football", ar: "كرة القدم" }, { en: "Swimming", ar: "السباحة" },
    { en: "Padel", ar: "بادل" }, { en: "Running", ar: "الجري" },
  ]);
}

// Location extras 11
export function generateMapZoom(): string { return String(int(1, 20)); }
export function generateMapTile(zoomMax = 18): string {
  const z = int(1, Math.max(1, zoomMax));
  const n = 2 ** z;
  return `${z}/${int(0, n - 1)}/${int(0, n - 1)}`;
}

// Contact extras 11
export function generateCallDuration(maxMin = 60): Paired {
  const m = int(0, Math.max(1, maxMin));
  const s = String(int(0, 59)).padStart(2, "0");
  return { en: `${m}:${s}`, ar: `${toArabicDigits(`${m}:${s}`)}` };
}
export function generateMissedCalls(max = 9): Paired {
  const n = int(1, Math.max(1, max));
  return {
    en: `${n} missed call${n === 1 ? "" : "s"}`,
    ar: n === 1 ? "مكالمة فائتة واحدة" : n === 2 ? "مكالمتان فائتتان" : `${toArabicDigits(String(n))} مكالمات فائتة`,
  };
}
export function generateInboxCount(max = 99): Paired {
  const n = int(0, Math.max(0, max));
  return {
    en: n === 0 ? "Inbox zero" : `${n} unread`,
    ar: n === 0 ? "لا رسائل غير مقروءة" : `${toArabicDigits(String(n))} غير مقروءة`,
  };
}

// Numbers extras 11
export function generateMinMax(max = 100): { min: string; max: string } {
  const a = int(0, Math.max(1, max));
  const b = int(0, Math.max(1, max));
  return { min: String(Math.min(a, b)), max: String(Math.max(a, b)) };
}
export function generateSum(max = 1000): Paired {
  const a = int(1, Math.max(1, max));
  const b = int(1, Math.max(1, max));
  return { en: `${a} + ${b} = ${a + b}`, ar: `${toArabicDigits(String(a))} + ${toArabicDigits(String(b))} = ${toArabicDigits(String(a + b))}` };
}

// Strings extras 11
export function generatePalette(count = 5): string {
  const n = Math.max(3, Math.min(8, Math.floor(count)));
  return Array.from({ length: n }, () => `#${generateHex(6).toUpperCase()}`).join(" ");
}
export function generateGradient(): string {
  return `linear-gradient(135deg, #${generateHex(6)}, #${generateHex(6)})`;
}
const EMOJIS: { e: string; en: string; ar: string }[] = [
  { e: "😀", en: "grinning face", ar: "وجه مبتسم" },
  { e: "🎉", en: "party popper", ar: "قصاصات احتفال" },
  { e: "🚀", en: "rocket", ar: "صاروخ" },
  { e: "☕", en: "coffee", ar: "قهوة" },
  { e: "🌙", en: "crescent moon", ar: "هلال" },
];
export function generateEmoji(): { emoji: string; nameEn: string; nameAr: string } {
  const x = pick(EMOJIS);
  return { emoji: x.e, nameEn: x.en, nameAr: x.ar };
}

// Dates extras 11
export function generateWeekendCountdown(): Paired {
  const d = new Date();
  const delta = ((5 - d.getDay()) + 7) % 7;
  if (delta === 0) return { en: "Weekend is here", ar: "عطلة نهاية الأسبوع هنا" };
  return {
    en: `${delta} day${delta === 1 ? "" : "s"} to Friday`,
    ar: delta === 1 ? "بقي يوم على الجمعة" : delta === 2 ? "بقي يومان على الجمعة" : `بقي ${toArabicDigits(String(delta))} أيام على الجمعة`,
  };
}

// Text extras 11
export function generateRefundMessage(orderNo: string, amountEn: string, amountAr: string): Paired {
  return {
    en: `Refund for ${orderNo} issued: ${amountEn}.`,
    ar: `تم إصدار استرداد لـ ${orderNo}: ${amountAr}.`,
  };
}
export function generateCancellation(bookingNo: string): Paired {
  return {
    en: `Booking ${bookingNo} cancelled. Refund within 5 days.`,
    ar: `تم إلغاء الحجز ${bookingNo}. الاسترداد خلال ٥ أيام.`,
  };
}
export function generateConfirmation(code: string, dateISO: string): Paired {
  return {
    en: `Confirmed ${code} for ${dateISO}. See you then!`,
    ar: `تم التأكيد ${code} بتاريخ ${toArabicDigits(dateISO)}. نراك قريبًا!`,
  };
}
export function generateReminder(firstEn: string, firstAr: string, dateISO: string): Paired {
  return {
    en: `Reminder ${firstEn}: appointment tomorrow (${dateISO}).`,
    ar: `تذكير ${firstAr}: موعدك غدًا (${toArabicDigits(dateISO)}).`,
  };
}

// Business extras 12
export function generateDamageReport(): { id: string; severity: Paired } {
  return {
    id: `DMG-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`,
    severity: pick([{ en: "Minor", ar: "طفيف" }, { en: "Major", ar: "جسيم" }]),
  };
}
export function generateQualityCheck(): { result: Paired; notes: Paired } {
  const pass = R() < 0.8;
  return {
    result: pass ? { en: "Pass", ar: "ناجح" } : { en: "Fail", ar: "راسب" },
    notes: pass ? { en: "Within tolerance.", ar: "ضمن الحدود." } : { en: "Out of spec, rework needed.", ar: "خارج المواصفات، يلزم إعادة عمل." },
  };
}
export function generateKpi(): Paired {
  const nps = int(20, 90);
  return { en: `NPS ${nps}`, ar: `صافي الترويج ${toArabicDigits(String(nps))}` };
}

// Docs extras 5
export function generateResidencyExpiry(): { id: string; expiry: string } {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return { id: generateResidentId(), expiry: toISO(d) };
}
export function generateSponsorship(): { sponsorEn: string; sponsorAr: string; id: string } {
  const s = generatePerson("any");
  return { sponsorEn: s.fullEn, sponsorAr: s.fullAr, id: `SP-${Array.from({ length: 6 }, () => int(0, 9)).join("")}` };
}
export function generateNoc(): { no: string; purpose: Paired } {
  return {
    no: `NOC-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    purpose: pick([{ en: "Travel", ar: "سفر" }, { en: "New job", ar: "وظيفة جديدة" }, { en: "Driving licence", ar: "رخصة قيادة" }]),
  };
}

// Travel extras 5
export function generateMiles(): { miles: string; text: Paired } {
  const m = int(1000, 100000);
  return {
    miles: m.toLocaleString("en-US"),
    text: { en: `${m.toLocaleString("en-US")} miles`, ar: `${toArabicDigits(m.toLocaleString("en-US"))} ميل` },
  };
}
export function generateCompanion(): Paired {
  const c = generatePerson("any");
  return { en: `Traveling with ${c.fullEn}`, ar: `مسافر مع ${c.fullAr}` };
}
export function generateMeal(): Paired {
  return pick([
    { en: "Halal meal", ar: "وجبة حلال" }, { en: "Vegetarian meal", ar: "وجبة نباتية" },
    { en: "Child meal", ar: "وجبة أطفال" },
  ]);
}

// Health extras 5
export function generateHydration(): Paired {
  const glasses = int(4, 12);
  return {
    en: `${(glasses * 0.25).toFixed(1)}L (${glasses} glasses)`,
    ar: `${toArabicDigits((glasses * 0.25).toFixed(1))} لتر (${toArabicDigits(String(glasses))} أكواب)`,
  };
}
export function generateCalories(): Paired {
  const c = int(1500, 3200);
  return { en: `${c.toLocaleString("en-US")} kcal`, ar: `${toArabicDigits(c.toLocaleString("en-US"))} سعرة` };
}
export function generateMood(): Paired {
  return pick([
    { en: "Happy", ar: "سعيد" }, { en: "Stressed", ar: "متوتر" },
    { en: "Energetic", ar: "نشيط" }, { en: "Tired", ar: "متعب" },
  ]);
}

// Edu extras 5
export function generateHonorRoll(): Paired {
  return pick([
    { en: "Dean's List", ar: "قائمة العميد" }, { en: "Honor Roll", ar: "لوحة الشرف" },
  ]);
}
export function generateParentMeeting(): { parentEn: string; parentAr: string; date: string } {
  const p = generatePerson("any");
  return { parentEn: p.fullEn, parentAr: p.fullAr, date: randomFutureISO(30) };
}

// ============================================================ wave 17: focused additions
// Smaller, high-signal set. The panel already renders ~100 rows per profile
// (sliced at 400), so further blind bulk hurts discoverability more than it
// helps — these fill the last clear gaps.

// Numbers: lucky + table numbers testers actually assert on.
export function generateLuckyNumber(max = 99): Paired {
  const n = int(1, Math.max(1, max));
  return { en: `Lucky ${n}`, ar: `الرقم المحظوظ ${toArabicDigits(String(n))}` };
}
export function generateTableNumber(max = 30): string { return `T${int(1, Math.max(1, max))}`; }

// Strings: UPI + SWIFT gpi reference testers ask for.
export function generateUpiId(username?: string): string {
  const u = (username ?? generateUsername("ahmad", "otaibi")).toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${u}@${pick(["okhdfc", "okicici", "ybl", "paytm"])}`;
}
export function generateGpiUetr(): string { return generateUuid(); }

// Dates: Eid countdowns (test tables, next occurrences).
export function generateEidCountdown(): { date: string; text: Paired } {
  const fits = ["2026-03-20", "2027-03-10", "2028-02-27"];
  const adhas = ["2026-05-27", "2027-05-17", "2028-05-05"];
  const today = todayISO(0);
  const nf = fits.find((s) => s >= today) ?? fits[fits.length - 1];
  const na = adhas.find((s) => s >= today) ?? adhas[adhas.length - 1];
  const useFitr = nf <= na;
  const date = useFitr ? nf : na;
  const days = Math.max(0, Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 864e5));
  return {
    date,
    text: useFitr
      ? { en: `Eid al-Fitr in ${days} days (${date})`, ar: `عيد الفطر بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")} (${toArabicDigits(date)})` }
      : { en: `Eid al-Adha in ${days} days (${date})`, ar: `عيد الأضحى بعد ${arCount(days, "يوم", "يومان", "أيام", "يوماً")} (${toArabicDigits(date)})` },
  };
}

// Text: how-to + release notes (distinct from changelog line).
export function generateHowTo(): { title: Paired; steps: Paired[] } {
  const t = pick([
    { en: "How to reset your password", ar: "كيفية إعادة تعيين كلمة المرور" },
    { en: "How to track your order", ar: "كيفية تتبع طلبك" },
  ]);
  const steps: Paired[] = [
    { en: "1. Open Settings", ar: "١. افتح الإعدادات" },
    { en: "2. Tap Security", ar: "٢. اضغط الأمان" },
    { en: "3. Follow the prompts", ar: "٣. اتبع التعليمات" },
  ];
  return { title: t, steps };
}
export function generateReleaseNotes(): { version: string; notes: Paired } {
  const v = generateSemver();
  return {
    version: v,
    notes: { en: `What's new in v${v}: faster search, Arabic PDF fixes.`, ar: `الجديد في ${toArabicDigits(v)}: بحث أسرع وإصلاحات PDF العربية.` },
  };
}

// Business: approval chain + audit trail.
export function generateApproval(): { byEn: string; byAr: string; date: string; status: Paired } {
  const p = generatePerson("any");
  return {
    byEn: p.fullEn, byAr: p.fullAr, date: todayISO(0),
    status: pick([{ en: "Approved", ar: "معتمدة" }, { en: "Pending", ar: "قيد الانتظار" }]),
  };
}
export function generateAuditTrail(): Paired {
  const a = generatePerson("any"), b = generatePerson("any");
  return {
    en: `Created by ${a.fullEn}, approved by ${b.fullEn}`,
    ar: `أنشأها ${a.fullAr} واعتمدها ${b.fullAr}`,
  };
}

// Docs: golden visa.
export function generateGoldenVisa(): { number: string; years: string; expiry: string } {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 10);
  return { number: `GV-${Array.from({ length: 8 }, () => int(0, 9)).join("")}`, years: "10", expiry: toISO(d) };
}

// Travel: lounge + fast track.
export function generateLounge(): Paired {
  return pick([
    { en: "Al Fursan Lounge, T5", ar: "صالة الفرسان، صالة ٥" },
    { en: "Marhaba Lounge, T1", ar: "صالة مرحبا، صالة ١" },
  ]);
}
export function generateFastTrack(): Paired {
  return R() < 0.7 ? { en: "Fast track included", ar: "المسار السريع مشمول" } : { en: "Fast track not included", ar: "المسار السريع غير مشمول" };
}

// Contact: call log line.
export function generateCallLog(): { dir: Paired; duration: Paired; when: string } {
  return {
    dir: pick([{ en: "Incoming", ar: "واردة" }, { en: "Outgoing", ar: "صادرة" }, { en: "Missed", ar: "فائتة" }]),
    duration: generateCallDuration(30),
    when: `${todayISO(-int(0, 7))} ${generateTime24()}`,
  };
}

// Location: route summary.
export function generateRoute(fromEn: string, fromAr: string, toEn: string, toAr: string): Paired {
  const km = (Math.round(R() * 400 * 10) / 10 + 5).toFixed(1);
  const mins = Math.round(Number(km) * 1.2);
  return {
    en: `${fromEn} → ${toEn}: ${km} km, ~${mins} min`,
    ar: `${fromAr} ← ${toAr}: ${toArabicDigits(km)} كم، ~${toArabicDigits(String(mins))} دقيقة`,
  };
}

// Health: vaccine certificate + fitness goal.
export function generateVaccineCert(name: Paired): Paired {
  const code = `VAC-${generateAlphaNumeric(6).toUpperCase()}`;
  return { en: `${name.en} — ${code}`, ar: `${name.ar} — ${code}` };
}
export function generateFitnessGoal(): Paired {
  const kg = int(2, 15);
  return {
    en: `Lose ${kg} kg in 3 months`,
    ar: `خسارة ${toArabicDigits(String(kg))} كغ خلال ٣ أشهر`,
  };
}

// Edu: study plan.
export function generateStudyPlan(): Paired {
  return {
    en: "Math 2h, Science 1h, English 1h daily",
    ar: "رياضيات ساعتان، علوم ساعة، إنجليزي ساعة يوميًا",
  };
}

// ============================================================ wave 18: QA / Agile pack
// Test-case IDs, sprints, bugs, deployments — the domain EasyRF itself serves.
// Lives mostly in a new "qa" panel category + a few sprinkles elsewhere.

export function generateTestCaseId(): string { return `TC-${Array.from({ length: 4 }, () => int(0, 9)).join("")}`; }
export function generateBugId(): string { return `BUG-${Array.from({ length: 5 }, () => int(0, 9)).join("")}`; }
export function generateRequirementId(): string { return `REQ-${Array.from({ length: 4 }, () => int(0, 9)).join("")}`; }
export function generateSprintNumber(max = 50): string { return `Sprint ${int(1, Math.max(1, max))}`; }
export function generateEpic(): { id: string; title: Paired } {
  return {
    id: `EPIC-${int(100, 999)}`,
    title: pick([
      { en: "Checkout revamp", ar: "تطوير إتمام الطلب" },
      { en: "Arabic PDF parity", ar: "مساواة PDF العربية" },
      { en: "Flaky-test quarantine", ar: "عزل الاختبارات المتقطعة" },
    ]),
  };
}
export function generateStoryPoints(): string { return String(pick([1, 2, 3, 5, 8, 13])); }
const SEVERITIES: Paired[] = [
  { en: "Blocker", ar: "معطّل" }, { en: "Critical", ar: "حرج" },
  { en: "Major", ar: "كبير" }, { en: "Minor", ar: "طفيف" },
];
export function generateSeverity(): Paired { return pick(SEVERITIES); }
export function generatePriority(): { level: string; name: Paired } {
  const lv = pick(["P0", "P1", "P2", "P3", "P4"]);
  const nm: Record<string, Paired> = {
    P0: { en: "Highest", ar: "الأعلى" }, P1: { en: "High", ar: "مرتفعة" },
    P2: { en: "Medium", ar: "متوسطة" }, P3: { en: "Low", ar: "منخفضة" }, P4: { en: "Lowest", ar: "الأدنى" },
  };
  return { level: lv, name: nm[lv] };
}
export function generateCommitHash(): string { return Array.from({ length: 40 }, () => HEX[int(0, HEX.length - 1)]).join(""); }
export function generateBranchName(): string {
  const t = pick(["feature", "bugfix", "hotfix", "chore"]);
  return `${t}/${generateSlug(2)}`;
}
export function generateTagName(): string { return `v${generateSemver()}`; }
export function generateTestSteps(): Paired {
  return {
    en: "Given logged in, When I checkout, Then order is created.",
    ar: "بفرض تسجيل الدخول، عندما أتمم الطلب، إذن يُنشأ الطلب.",
  };
}
export function generateExpectedActual(): { expected: Paired; actual: Paired } {
  return {
    expected: { en: "Order created with 200", ar: "يُنشأ الطلب مع ٢٠٠" },
    actual: { en: "500 Internal Server Error", ar: "خطأ خادم داخلي ٥٠٠" },
  };
}
export function generateBugTitle(): Paired {
  return pick([
    { en: "Login fails with 500 on OTP retry", ar: "فشل الدخول مع ٥٠٠ عند إعادة OTP" },
    { en: "Arabic invoice total misaligned", ar: "إجمالي الفاتورة العربية غير مضبوط" },
    { en: "Search flakes on slow network", ar: "البحث يتقطع مع الشبكة البطيئة" },
  ]);
}
export function generateUserStory(): Paired {
  return {
    en: "As a tester I want seeded data so that runs are reproducible.",
    ar: "بصفتي مختبرًا أريد بيانات مزروعة لتكون التشغيلات قابلة للتكرار.",
  };
}
export function generateIncident(): { id: string; severity: Paired } {
  return { id: `INC-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`, severity: generateSeverity() };
}
export function generateChangeRequest(): { id: string; type: Paired } {
  return {
    id: `CR-${Array.from({ length: 5 }, () => int(0, 9)).join("")}`,
    type: pick([{ en: "Standard", ar: "معتادة" }, { en: "Emergency", ar: "طارئة" }]),
  };
}
export function generateDeployment(): { version: string; env: Paired; status: Paired } {
  return {
    version: `v${generateSemver()}`,
    env: pick([{ en: "staging", ar: "التمهيدي" }, { en: "production", ar: "الإنتاج" }]),
    status: pick([{ en: "Success", ar: "نجاح" }, { en: "Rolled back", ar: "تم التراجع" }]),
  };
}
export function generateTestPlan(): { id: string; version: string } {
  return { id: `TP-${new Date().getFullYear()}-${String(int(100, 999))}`, version: `v${int(1, 9)}.0` };
}
export function generateTestReport(totalMax = 100): { passed: string; total: string; pct: Paired } {
  const total = int(10, Math.max(10, totalMax));
  const passed = int(0, total);
  const pct = ((passed / total) * 100).toFixed(1);
  return {
    passed: String(passed), total: String(total),
    pct: { en: `${pct}% pass`, ar: `نجاح ${toArabicDigits(pct)}٪` },
  };
}
export function generateServingNow(): Paired {
  const t = `${"ABCDE"[int(0, 4)]}-${int(100, 999)}`;
  return { en: `Now serving ${t}`, ar: `يُخدم الآن ${t}` };
}
export function generateCounterNo(max = 12): Paired {
  const n = int(1, Math.max(1, max));
  return { en: `Counter ${n}`, ar: `شباك ${toArabicDigits(String(n))}` };
}
export function generateBranchCode(cityEn?: string): string {
  const c = (cityEn ?? "RUH").slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
  return `BR-${c}-${String(int(1, 20)).padStart(2, "0")}`;
}

// ============================================================ wave 19: compact top-ups

export function generateDependents(): Paired {
  const k = int(0, 4);
  const s = R() < 0.6;
  const partsEn = `${s ? "Spouse" : "Single"} + ${k} ${k === 1 ? "child" : "children"}`;
  const partsAr = `${s ? "زوج/زوجة" : "أعزب"} + ${toArabicDigits(String(k))} ${k === 1 ? "طفل" : k === 2 ? "طفلان" : "أطفال"}`;
  return { en: partsEn, ar: partsAr };
}
export function generateBuildingName(): Paired {
  return pick([
    { en: "Al Noor Tower", ar: "برج النور" },
    { en: "Kingdom Residence", ar: "مساكن المملكة" },
    { en: "Yasmin Plaza", ar: "ياسمين بلازا" },
  ]);
}
export function generateGateNo(max = 40): string { return `Gate ${int(1, Math.max(1, max))}`; }
export function generateAfterHours(phone: string): Paired {
  return {
    en: `After hours emergencies: ${phone}`,
    ar: `لطوارئ بعد الدوام: ${toArabicDigits(phone)}`,
  };
}
export function generateTokenNumber(max = 999): string { return `T-${String(int(1, Math.max(1, max))).padStart(3, "0")}`; }
export function generateDeviceFingerprint(): string { return `fp_${generateHex(16)}`; }
export function generateSprintRange(sprintNo?: number): { start: string; end: string } {
  const n = sprintNo ?? int(1, 50);
  const base = new Date(2026, 0, 5);
  const start = new Date(base.getTime() + (n - 1) * 14 * 864e5);
  const end = new Date(start.getTime() + 13 * 864e5);
  return { start: toISO(start), end: toISO(end) };
}
export function generateAnnouncement(dateISO?: string): Paired {
  const d = dateISO ?? todayISO(7);
  return {
    en: `Downtime ${d} 02:00–04:00 for maintenance.`,
    ar: `توقف ${toArabicDigits(d)} من ٢–٤ فجرًا للصيانة.`,
  };
}
export function generateHandover(): Paired {
  const a = generatePerson("any");
  return {
    en: `Handover: ${a.fullEn} on call tonight.`,
    ar: `التسليم: ${a.fullAr} مناوب الليلة.`,
  };
}
export function generatePoliceClearance(): Paired {
  return R() < 0.9
    ? { en: "No criminal record", ar: "لا سوابق جنائية" }
    : { en: "Record found — review", ar: "يوجد سجل — يلزم المراجعة" };
}
export function generateBoardingGroup(max = 5): string { return `Group ${int(1, Math.max(1, max))}`; }
export function generateAllergyBand(allergyEn: string, allergyAr: string): Paired {
  return { en: `ALLERGY: ${allergyEn}`, ar: `حساسية: ${allergyAr}` };
}
export function generateReadingGoal(max = 24): Paired {
  const g = int(1, Math.max(1, max));
  return {
    en: `${g} books this year`,
    ar: `${toArabicDigits(String(g))} ${g === 1 ? "كتاب" : g === 2 ? "كتابان" : "كتب"} هذا العام`,
  };
}
export function generateCoverage(): Paired {
  const c = (int(500, 990) / 10).toFixed(1);
  return { en: `${c}% coverage`, ar: `تغطية ${toArabicDigits(c)}٪` };
}
export function generateFlakyRate(): Paired {
  const f = (int(0, 200) / 10).toFixed(1);
  return { en: `${f}% flaky`, ar: `تقطع ${toArabicDigits(f)}٪` };
}

// ============================================================ wave 20: compact top-ups 2

export function generateFamilyRole(): Paired {
  return pick([
    { en: "Head of household", ar: "رب الأسرة" },
    { en: "Spouse", ar: "الزوج/الزوجة" },
    { en: "Son", ar: "ابن" },
    { en: "Daughter", ar: "ابنة" },
  ]);
}
export function generateParkingLevel(): string { return `B${int(1, 3)}`; }
export function generateEntrance(): Paired {
  const e = `Entrance ${"ABCDE"[int(0, 4)]}`;
  return { en: e, ar: `مدخل ${toArabicDigits(e.replace("Entrance ", ""))}` };
}
export function generateChatId(): string { return `chat_${generateHex(12)}`; }
export function generateTicketCode(): string { return `TIX-${generateAlphaNumeric(6).toUpperCase()}`; }
export function generateFollowUp(daysMax = 14): { date: string; text: Paired } {
  const d = todayISO(int(1, Math.max(1, daysMax)));
  return { date: d, text: { en: `Follow up on ${d}`, ar: `متابعة بتاريخ ${toArabicDigits(d)}` } };
}
export function generateIntro(firstEn: string, firstAr: string, jobEn: string, jobAr: string): Paired {
  return {
    en: `Let me introduce ${firstEn}, our ${jobEn}.`,
    ar: `أقدم لكم ${firstAr}، ${jobAr} لدينا.`,
  };
}
export function generateCreditLimit(country?: Country): { limitEn: string; limitAr: string } {
  const c = country ?? pick(COUNTRIES);
  const lim = int(10, 200) * 1000;
  return { limitEn: `${moneyFmt(lim)} ${c.currency}`, limitAr: moneyAr(lim, c.currency) };
}
export function generateArchiveId(): string { return `ARC-${new Date().getFullYear()}-${String(int(10000, 99999))}`; }
export function generateCabinBag(): Paired {
  return { en: "7kg cabin bag", ar: "حقيبة مقصورة ٧كغ" };
}
export function generatePulseOx(): Paired {
  const spo2 = int(95, 100);
  return { en: `SpO2 ${spo2}%`, ar: `تشبع الأكسجين ${toArabicDigits(String(spo2))}٪` };
}
export function generateTestCycle(): { id: string; scope: Paired } {
  return {
    id: `CYCLE-${int(1, 99)}`,
    scope: pick([{ en: "Regression", ar: "انحدار" }, { en: "Smoke", ar: "دخان" }, { en: "Sanity", ar: "سلامة" }]),
  };
}

// ============================================================ wave 21: ops IDs + flow notes

export function generateCallsign(): string {
  const ops = ["Alpha", "Bravo", "Charlie", "Delta", "Falcon", "Noor", "Saqr"];
  return `${pick(ops)}-${int(10, 99)}`;
}
export function generateFlightLevel(): string { return `FL${pick([280, 300, 320, 340, 350, 380, 400])}`; }
export function generateRunway(): string { return `${String(int(1, 36)).padStart(2, "0")}${pick(["L", "R", "C", ""])}`; }
export function generateStand(): string { return `${pick(["A", "B", "C", "D"])}${int(1, 40)}`; }
export function generateQueuePosition(max = 50): Paired {
  const n = int(1, Math.max(1, max));
  return { en: `You are #${n} in queue`, ar: `أنت رقم ${toArabicDigits(String(n))} في الطابور` };
}
export function generateAppointmentNo(): string { return `APT-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`; }
export function generateVisitNo(): string { return `VST-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`; }
export function generateLabOrderId(): string { return `LAB-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`; }
export function generatePrescriptionId(): string { return `RX-${Array.from({ length: 6 }, () => int(0, 9)).join("")}`; }
export function generateReferralNote(specEn: string, specAr: string): Paired {
  return {
    en: `Referred to ${specEn}.`,
    ar: `تمت الإحالة إلى ${specAr}.`,
  };
}
export function generateDischargeSummary(): Paired {
  return {
    en: "Discharged in stable condition. Follow up in 2 weeks.",
    ar: "خرج بحالة مستقرة. متابعة بعد أسبوعين.",
  };
}
export function generateAdmissionNote(): Paired {
  return {
    en: "Admitted for observation overnight.",
    ar: "تم التنويم للملاحظة لليلة واحدة.",
  };
}

// ============================================================ wave 22: finance
// Banking / investments / insurance / payments. All paired EN ⇄ AR from one draw.

const STOCK_SYMBOLS = [
  { sym: "1120", en: "Al Rajhi", ar: "الراجحي" },
  { sym: "2010", en: "SABIC", ar: "سابك" },
  { sym: "2222", en: "Aramco", ar: "أرامكو" },
  { sym: "7010", en: "STC", ar: "إس تي سي" },
  { sym: "1180", en: "Alinma", ar: "الإنماء" },
  { sym: "4003", en: "Extra", ar: "إكسترا" },
  { sym: "6007", en: "Tawuniya", ar: "التعاونية" },
  { sym: "7203", en: "Elm", ar: "عِلم" },
];

export function generateStockQuote(): { symbol: string; nameEn: string; nameAr: string; priceEn: string; priceAr: string; change: Paired } {
  const s = pick(STOCK_SYMBOLS);
  const price = 10 + R() * 290;
  const chg = (R() - 0.45) * 6;
  const sign = chg >= 0 ? "+" : "";
  return {
    symbol: s.sym, nameEn: s.en, nameAr: s.ar,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
    change: { en: `${sign}${chg.toFixed(2)}%`, ar: `${sign}${toArabicDigits(chg.toFixed(2))}٪` },
  };
}

export function generateBankAccountFull(country?: Country): { bankEn: string; bankAr: string; account: string; iban: string } {
  const c = country ?? pick(COUNTRIES);
  const bank = pick([
    { en: "Al Rajhi Bank", ar: "مصرف الراجحي" },
    { en: "Saudi National Bank", ar: "البنك الأهلي السعودي" },
    { en: "Riyad Bank", ar: "بنك الرياض" },
    { en: "Emirates NBD", ar: "الإمارات دبي الوطني" },
    { en: "National Bank of Egypt", ar: "البنك الأهلي المصري" },
  ]);
  return { bankEn: bank.en, bankAr: bank.ar, account: generateAccountNo(), iban: generateIban(c.code) };
}

export function generatePortfolioSnap(): Paired {
  const n = int(2, 8);
  const pct = ((R() - 0.3) * 12).toFixed(1);
  const up = Number(pct) >= 0;
  return {
    en: `${n} holdings ${up ? "▲" : "▼"} ${pct}%`,
    ar: `${toArabicDigits(String(n))} أصول ${up ? "▲" : "▼"} ${toArabicDigits(pct)}٪`,
  };
}

export function generateLoanOffer(country?: Country): { amountEn: string; amountAr: string; months: string; rate: string; monthlyEn: string; monthlyAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amount = int(20, 500) * 1000;
  const months = pick([12, 24, 36, 48, 60]);
  const rate = pick(["4.5", "5.25", "6.0", "7.5"]);
  const monthly = amount * (1 + (Number(rate) / 100) * (months / 12)) / months;
  return {
    amountEn: `${moneyFmt(amount)} ${c.currency}`, amountAr: moneyAr(amount, c.currency),
    months: String(months), rate: `${rate}%`,
    monthlyEn: `${moneyFmt(monthly)} ${c.currency}/mo`, monthlyAr: `${moneyAr(monthly, c.currency)}/شهرياً`,
  };
}

const INS_TYPES: Paired[] = [
  { en: "Motor Comprehensive", ar: "شامل للمركبات" },
  { en: "Health Class A", ar: "صحي فئة أ" },
  { en: "Travel Plus", ar: "سفر بلس" },
  { en: "Home Contents", ar: "محتويات المنزل" },
  { en: "Life Takaful", ar: "تكافل حياة" },
];

export function generateInsurancePolicyFull(country?: Country): { policy: string; typeEn: string; typeAr: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const t = pick(INS_TYPES);
  const prem = int(800, 9000);
  return {
    policy: `POL-${new Date().getFullYear()}-${String(int(100000, 999999))}`,
    typeEn: t.en, typeAr: t.ar,
    premiumEn: `${moneyFmt(prem)} ${c.currency}/yr`, premiumAr: `${moneyAr(prem, c.currency)}/سنوياً`,
  };
}

export function generateInsuranceClaimFull(): { id: string; status: Paired; amountEn: string; amountAr: string } {
  const amt = int(500, 60000);
  return {
    id: `CLM-${String(int(100000, 999999))}`,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Under review", ar: "قيد المراجعة" }, { en: "Settled", ar: "تمت التسوية" }]),
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
  };
}

export function generateFxQuote(): { pair: string; bid: string; ask: string } {
  const pair = pick(["SAR/USD", "SAR/EUR", "SAR/AED", "SAR/EGP", "SAR/INR", "SAR/PKR", "USD/INR", "EUR/TRY"]);
  const mid = 0.2 + R() * 4;
  const spread = mid * 0.002;
  return { pair, bid: (mid - spread).toFixed(4), ask: (mid + spread).toFixed(4) };
}

const CRYPTO_COINS = [
  { en: "Bitcoin", ar: "بيتكوين", sym: "BTC" },
  { en: "Ethereum", ar: "إيثيريوم", sym: "ETH" },
  { en: "Solana", ar: "سولانا", sym: "SOL" },
  { en: "Tether", ar: "تيثر", sym: "USDT" },
];

export function generateCryptoPortfolio(): { coinEn: string; coinAr: string; balance: string; valueEn: string; valueAr: string } {
  const c = pick(CRYPTO_COINS);
  const bal = (R() * 5).toFixed(4);
  const val = int(500, 120000);
  return {
    coinEn: `${c.en} (${c.sym})`, coinAr: `${c.ar} (${c.sym})`, balance: bal,
    valueEn: `$${moneyFmt(val)}`, valueAr: `${toArabicDigits(moneyFmt(val))} $`,
  };
}

export function generateBankTransaction(country?: Country): { id: string; type: Paired; amountEn: string; amountAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10, 50000) + R();
  return {
    id: `TXN-${String(int(10000000, 99999999))}`,
    type: pick([{ en: "SADAD bill", ar: "فاتورة سداد" }, { en: "mPOS purchase", ar: "شراء نقاط بيع" }, { en: "Salary credit", ar: "إيداع راتب" }, { en: "ATM withdrawal", ar: "سحب صراف" }]),
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    status: pick([{ en: "Posted", ar: "مقيد" }, { en: "Pending", ar: "معلق" }]),
  };
}

export function generateBonusPayout(country?: Country): Paired {
  const c = country ?? pick(COUNTRIES);
  const amt = int(1000, 30000);
  return { en: `Bonus ${moneyFmt(amt)} ${c.currency}`, ar: `مكافأة ${moneyAr(amt, c.currency)}` };
}

export function generateWireTransfer(country?: Country): { ref: string; amountEn: string; amountAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(1000, 200000);
  return {
    ref: `WT-${String(int(100000, 999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    status: pick([{ en: "Released", ar: "مفرج عنه" }, { en: "On hold (compliance)", ar: "موقوف (امتثال)" }]),
  };
}

export function generateSavingInterest(): Paired {
  const pct = (1 + R() * 4).toFixed(2);
  return { en: `${pct}% p.a. profit`, ar: `ربح سنوي ${toArabicDigits(pct)}٪` };
}

export function generateSpendingLimit(country?: Country): Paired {
  const c = country ?? pick(COUNTRIES);
  const lim = int(5, 100) * 1000;
  return { en: `Daily limit ${moneyFmt(lim)} ${c.currency}`, ar: `حد يومي ${moneyAr(lim, c.currency)}` };
}

export function generateEInvoiceUuid(): { uuid: string; hash: string } {
  return { uuid: generateUuid(), hash: generateHex(32).toUpperCase() };
}

export function generatePosRefund(orderNo: string, totalEn: string, totalAr: string): Paired {
  return {
    en: `Refund ${orderNo} ${totalEn} to original card`,
    ar: `استرداد ${orderNo} ${totalAr} للبطاقة الأصلية`,
  };
}

export function generatePensionQuote(): Paired {
  const y = int(5, 30);
  const amt = int(200, 4000);
  return {
    en: `${y}y plan, ${moneyFmt(amt)} SAR/mo`,
    ar: `خطة ${toArabicDigits(String(y))} سنوات، ${moneyAr(amt, "SAR")}/شهرياً`,
  };
}

export function generateTakafulQuote(): Paired {
  const cover = int(100, 1000) * 1000;
  return {
    en: `Cover ${moneyFmt(cover)} SAR, from ${moneyFmt(cover / 400)}/yr`,
    ar: `تغطية ${moneyAr(cover, "SAR")}، من ${moneyAr(cover / 400, "SAR")}/سنوياً`,
  };
}

export function generateGoldPrice(): { gramEn: string; gramAr: string; ounceEn: string; ounceAr: string } {
  const g = 240 + R() * 60;
  const oz = g * 31.1035;
  return {
    gramEn: `${moneyFmt(g)} SAR/g`, gramAr: `${moneyAr(g, "SAR")}/غ`,
    ounceEn: `${moneyFmt(oz)} SAR/oz`, ounceAr: `${moneyAr(oz, "SAR")}/أونصة`,
  };
}

export function generateSilverPrice(): Paired {
  const g = 3 + R() * 2;
  return { en: `${moneyFmt(g)} SAR/g`, ar: `${moneyAr(g, "SAR")}/غ` };
}

export function generateExchangeHouse(): Paired {
  return pick([
    { en: "Al Rajhi Exchange — best rate", ar: "تحويلات الراجحي — أفضل سعر" },
    { en: "Western Union agent", ar: "وكيل ويسترن يونيون" },
    { en: "MoneyGram counter", ar: "شباك موني جرام" },
  ]);
}

// ============================================================ wave 22: auto
// Vehicles / service / driving. One paired record per row.

const AUTO_MAKES = [
  { en: "Toyota Land Cruiser", ar: "تويوتا لاندكروزر" },
  { en: "Toyota Camry", ar: "تويوتا كامري" },
  { en: "Hyundai Sonata", ar: "هيونداي سوناتا" },
  { en: "Kia K5", ar: "كيا K5" },
  { en: "Nissan Patrol", ar: "نيسان باترول" },
  { en: "Ford Explorer", ar: "فورد إكسبلورر" },
  { en: "Chevrolet Tahoe", ar: "شفروليه تاهو" },
  { en: "Lexus LX", ar: "لكزس LX" },
  { en: "Tesla Model 3", ar: "تسلا موديل 3" },
  { en: "BYD Atto 3", ar: "بي واي دي أتو 3" },
];

export function generateCarMakeModel(): { makeEn: string; makeAr: string; year: string; plate: string } {
  const m = pick(AUTO_MAKES);
  return { makeEn: m.en, makeAr: m.ar, year: String(int(2018, 2026)), plate: generateLicensePlate() };
}

export function generateCarTrimLevel(): Paired {
  return pick([
    { en: "GX", ar: "جي إكس" }, { en: "VX", ar: "في إكس" }, { en: "VXR", ar: "في إكس آر" },
    { en: "Full Option", ar: "فل أوبشن" }, { en: "Standard", ar: "ستاندر" },
  ]);
}

export function generateCarPaint(): Paired {
  return pick([
    { en: "Pearl White", ar: "أبيض لؤلؤي" }, { en: "Onyx Black", ar: "أسود أونيكس" },
    { en: "Silver Metallic", ar: "فضي معدني" }, { en: "Desert Beige", ar: "بيج صحراوي" },
  ]);
}

export function generateCarFeaturePack(): Paired {
  return pick([
    { en: "360 camera + radar", ar: "كاميرا ٣٦٠ + رادار" },
    { en: "Leather + sunroof", ar: "جلد + فتحة سقف" },
    { en: "7 seats + rear AC", ar: "٧ مقاعد + تكييف خلفي" },
  ]);
}

export function generateServiceBooking(): { order: string; serviceEn: string; serviceAr: string; date: string } {
  return {
    order: `SVC-${String(int(10000, 99999))}`,
    serviceEn: pick(["10k service", "Brake pads", "AC gas refill", "Battery check"]) as string,
    serviceAr: pick(["صيانة ١٠ آلاف", "فحمات فرامل", "تعبئة فريون", "فحص بطارية"]) as string,
    date: todayISO(int(1, 30)),
  };
}

export function generateServicePackageFull(): Paired {
  return pick([
    { en: "Minor (oil + filter)", ar: "صغرى (زيت + فلتر)" },
    { en: "Major (60k km)", ar: "كبرى (٦٠ ألف كم)" },
    { en: "AC + detailing", ar: "تكييف + تلميع" },
  ]);
}

export function generateOilSpecFull(): Paired {
  return pick([
    { en: "0W-20 synthetic", ar: "تخليقي 0W-20" },
    { en: "5W-30 synthetic", ar: "تخليقي 5W-30" },
    { en: "10W-40 semi", ar: "نصف تخليقي 10W-40" },
  ]);
}

export function generateTireSpecFull(): Paired {
  return { en: `265/65R17 ${int(110, 120)}T`, ar: `265/65R17 ${toArabicDigits(String(int(110, 120)))}T` };
}

export function generateFuelFillFull(country?: Country): { litres: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const l = int(20, 120);
  const price = c.code === "SA" ? 2.18 : 2.5;
  const amt = l * price;
  return {
    litres: `${l}L ${pick(["91", "95", "Diesel"])}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
  };
}

export function generateTollTicket(): { gateEn: string; gateAr: string; feeEn: string; feeAr: string } {
  const fee = pick([5, 10, 15, 25]);
  return {
    gateEn: pick(["Riyadh–Qassim toll", "Makkah gate", "Dammam causeway"]) as string,
    gateAr: pick(["رسوم الرياض–القصيم", "بوابة مكة", "جسر الدمام"]) as string,
    feeEn: `${moneyFmt(fee)} SAR`, feeAr: moneyAr(fee, "SAR"),
  };
}

export function generateParkingTicketFull(): { zone: string; hours: string; feeEn: string; feeAr: string } {
  const h = int(1, 12);
  const fee = h * 5;
  return {
    zone: `Zone ${"ABCDE"[int(0, 4)]}-${int(1, 40)}`, hours: `${h}h`,
    feeEn: `${moneyFmt(fee)} SAR`, feeAr: moneyAr(fee, "SAR"),
  };
}

export function generateAccidentSummary(): Paired {
  return pick([
    { en: "Rear bumper scratch — no injuries", ar: "خدش صدام خلفي — بلا إصابات" },
    { en: "Side mirror broken — third party at fault", ar: "مرآة جانبية مكسورة — الطرف الثالث مخطئ" },
    { en: "Minor fender bender in parking", ar: "حادث بسيط في المواقف" },
  ]);
}

export function generateDrivingTestSlot(): Paired {
  const d = todayISO(int(3, 60));
  const t = generateTime24();
  return { en: `Road test ${d} ${t}`, ar: `اختبار القيادة ${toArabicDigits(d)} ${toArabicDigits(t)}` };
}

export function generateCarInsuranceQuote(): { policy: string; premiumEn: string; premiumAr: string } {
  const prem = int(1200, 6000);
  return {
    policy: `MOT-${String(int(100000, 999999))}`,
    premiumEn: `${moneyFmt(prem)} SAR/yr`, premiumAr: `${moneyAr(prem, "SAR")}/سنوياً`,
  };
}

export function generateCarLoanQuote(): { downEn: string; downAr: string; monthlyEn: string; monthlyAr: string } {
  const price = int(60000, 250000);
  const down = Math.round(price * 0.15);
  const monthly = Math.round((price - down) / 60);
  return {
    downEn: `Down ${moneyFmt(down)} SAR`, downAr: `دفعة أولى ${moneyAr(down, "SAR")}`,
    monthlyEn: `${moneyFmt(monthly)} SAR × 60`, monthlyAr: `${moneyAr(monthly, "SAR")} × ${toArabicDigits("60")}`,
  };
}

export function generateInspectionResult(): Paired {
  return pick([
    { en: "Pass — valid 1 year", ar: "ناجح — صالح سنة" },
    { en: "Fail — brake imbalance", ar: "راسب — خلل فرامل" },
    { en: "Conditional — retest lights", ar: "مشروط — إعادة فحص الأنوار" },
  ]);
}

export function generateMileageLogFull(): Paired {
  const km = int(10000, 300000);
  return { en: `${km.toLocaleString("en-US")} km`, ar: `${toArabicDigits(km.toLocaleString("en-US"))} كم` };
}

export function generateTripLogFull(cityEn: string, cityAr: string): Paired {
  const km = int(5, 900);
  return {
    en: `${cityEn} round trip ${km} km`,
    ar: `رحلة ${cityAr} ذهاب وعودة ${toArabicDigits(String(km))} كم`,
  };
}

export function generateFleetTag(): { fleetNo: string; plate: string } {
  return { fleetNo: `FLEET-${String(int(100, 999))}`, plate: generateLicensePlate() };
}

export function generateChargingSession(): { kwh: string; amountEn: string; amountAr: string } {
  const kwh = int(20, 90);
  const amt = kwh * 1.1;
  return {
    kwh: `${kwh} kWh`,
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
  };
}

// ============================================================ wave 22: estate
// Real estate / rentals / mortgage. Paired EN ⇄ AR.

const PROPERTY_TYPES: Paired[] = [
  { en: "Apartment", ar: "شقة" },
  { en: "Villa", ar: "فيلا" },
  { en: "Duplex", ar: "دوبلكس" },
  { en: "Penthouse", ar: "بنتهاوس" },
  { en: "Office", ar: "مكتب" },
  { en: "Retail shop", ar: "محل تجاري" },
  { en: "Land plot", ar: "أرض" },
];

export function generatePropertyTypeFull(): Paired { return pick(PROPERTY_TYPES); }

export function generatePropertyListing(country?: Country): { titleEn: string; titleAr: string; beds: string; baths: string; area: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const t = pick(PROPERTY_TYPES);
  const beds = int(1, 6), baths = int(1, 5), area = int(80, 900);
  const price = int(250, 4500) * 1000;
  return {
    titleEn: `${beds}BR ${t.en} — ${area} sqm`, titleAr: `${t.ar} ${toArabicDigits(String(beds))} غرف — ${toArabicDigits(String(area))} م²`,
    beds: String(beds), baths: String(baths), area: `${area} sqm`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateRentalOfferFull(country?: Country): { monthlyEn: string; monthlyAr: string; depositEn: string; depositAr: string; duration: Paired } {
  const c = country ?? pick(COUNTRIES);
  const m = int(1500, 15000);
  return {
    monthlyEn: `${moneyFmt(m)} ${c.currency}/mo`, monthlyAr: `${moneyAr(m, c.currency)}/شهرياً`,
    depositEn: `${moneyFmt(m)} deposit`, depositAr: `تأمين ${moneyAr(m, c.currency)}`,
    duration: pick([{ en: "1 year", ar: "سنة" }, { en: "2 years", ar: "سنتان" }]),
  };
}

export function generateMortgageQuoteFull(): { principalEn: string; principalAr: string; rate: string; years: string; monthlyEn: string; monthlyAr: string } {
  const principal = int(300, 2500) * 1000;
  const years = pick([15, 20, 25, 30]);
  const rate = pick(["4.2", "4.9", "5.5", "6.25"]);
  const r = Number(rate) / 100 / 12, n = years * 12;
  const monthly = (principal * r) / (1 - Math.pow(1 + r, -n));
  return {
    principalEn: `${moneyFmt(principal)} SAR`, principalAr: moneyAr(principal, "SAR"),
    rate: `${rate}%`, years: `${years}y`,
    monthlyEn: `${moneyFmt(monthly)} SAR/mo`, monthlyAr: `${moneyAr(monthly, "SAR")}/شهرياً`,
  };
}

export function generateDownPaymentFull(): Paired {
  const pct = pick([10, 15, 20, 30]);
  return { en: `${pct}% down payment`, ar: `دفعة أولى ${toArabicDigits(String(pct))}٪` };
}

export function generateTitleDeedFull(): { deed: string; districtEn: string; districtAr: string } {
  const d = generateDistrict();
  return { deed: `DEED-${String(int(100000, 999999))}`, districtEn: d.en, districtAr: d.ar };
}

export function generateBrokerFeeFull(): Paired {
  const pct = pick(["2.5", "5"]);
  return { en: `${pct}% brokerage`, ar: `سعي ${toArabicDigits(pct)}٪` };
}

export function generateViewingSlot(): Paired {
  const d = todayISO(int(1, 14));
  const t = generateTime24();
  return { en: `Viewing ${d} ${t}`, ar: `معاينة ${toArabicDigits(d)} ${toArabicDigits(t)}` };
}

export function generateGatedCommunity(): Paired {
  return pick([
    { en: "Al Yasmin Compound", ar: "كمباوند الياسمين" },
    { en: "Al Hamra Residences", ar: "مساكن الحمراء" },
    { en: "Garden Hills", ar: "تلال الحديقة" },
  ]);
}

export function generateEstateFacility(): Paired {
  return pick([
    { en: "Pool + gym + mosque", ar: "مسبح + نادٍ + مسجد" },
    { en: "Kids area + parking", ar: "منطقة أطفال + مواقف" },
    { en: "Security 24/7", ar: "أمن ٢٤/٧" },
  ]);
}

export function generateSnagItem(): Paired {
  return pick([
    { en: "Paint touch-up — bedroom", ar: "رتوش دهان — غرفة النوم" },
    { en: "AC drain leak", ar: "تسريب تصريف المكيف" },
    { en: "Door alignment", ar: "ضبط الباب" },
  ]);
}

export function generateKeysHandover(): Paired {
  return {
    en: `Handover ${todayISO(int(1, 60))} — 2 keys + remote`,
    ar: `تسليم ${toArabicDigits(todayISO(int(1, 60)))} — مفتاحان + ريموت`,
  };
}

export function generateRentIncrease(): Paired {
  const pct = int(2, 10);
  return { en: `Renewal +${pct}%`, ar: `تجديد +${toArabicDigits(String(pct))}٪` };
}

export function generateVacatingNotice(): Paired {
  return {
    en: `Vacate by ${todayISO(60)} — 60 days notice`,
    ar: `إخلاء بحلول ${toArabicDigits(todayISO(60))} — إشعار ٦٠ يومًا`,
  };
}

export function generateValuationFull(): Paired {
  const v = int(400, 5000) * 1000;
  return { en: `Valued ${moneyFmt(v)} SAR`, ar: `التقييم ${moneyAr(v, "SAR")}` };
}

export function generateOffPlanOffer(): Paired {
  return {
    en: `Off-plan — handover Q${int(1, 4)} ${new Date().getFullYear() + 2}`,
    ar: `على الخارطة — تسليم الربع ${toArabicDigits(String(int(1, 4)))} ${toArabicDigits(String(new Date().getFullYear() + 2))}`,
  };
}

export function generatePreApproval(): Paired {
  const amt = int(500, 2500) * 1000;
  return { en: `Pre-approved ${moneyFmt(amt)} SAR`, ar: `موافقة مبدئية ${moneyAr(amt, "SAR")}` };
}

export function generateLandPlotFull(): { area: string; priceEn: string; priceAr: string } {
  const area = int(400, 5000);
  const price = area * int(800, 4000);
  return {
    area: `${area} sqm`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateOfficeUnit(): Paired {
  const area = int(60, 800);
  return {
    en: `Office ${area} sqm, fitted`,
    ar: `مكتب ${toArabicDigits(String(area))} م²، مشطب`,
  };
}

export function generateRetailUnit(): Paired {
  const area = int(40, 500);
  return {
    en: `Shop ${area} sqm, corner + signage`,
    ar: `محل ${toArabicDigits(String(area))} م²، زاوية + واجهة`,
  };
}

// ============================================================ wave 22: hr
// People ops: hiring → onboarding → payroll → growth.

const HR_GRADES: Paired[] = [
  { en: "G7 — Associate", ar: "السابعة — مساعد" },
  { en: "G6 — Specialist", ar: "السادسة — أخصائي" },
  { en: "G5 — Senior", ar: "الخامسة — أول" },
  { en: "G4 — Lead", ar: "الرابعة — قائد" },
];

export function generateEmployeeFile(deptEn?: string, deptAr?: string): { id: string; gradeEn: string; gradeAr: string; deptEn: string; deptAr: string } {
  const g = pick(HR_GRADES);
  const d = deptEn && deptAr ? { en: deptEn, ar: deptAr } : generateDepartment();
  return { id: generateEmployeeId(), gradeEn: g.en, gradeAr: g.ar, deptEn: d.en, deptAr: d.ar };
}

export function generateJobOfferFull(jobEn?: string, jobAr?: string, country?: Country): { titleEn: string; titleAr: string; salaryEn: string; salaryAr: string; joinDate: string } {
  const c = country ?? pick(COUNTRIES);
  const j = jobEn && jobAr ? { en: jobEn, ar: jobAr } : pick([
    { en: "QA Engineer", ar: "مهندس ضمان الجودة" },
    { en: "Driver", ar: "سائق" },
    { en: "Accountant", ar: "محاسب" },
  ]);
  const sal = generateSalary(c);
  return { titleEn: j.en, titleAr: j.ar, salaryEn: sal.en, salaryAr: sal.ar, joinDate: todayISO(int(7, 60)) };
}

export function generateInterviewSlotFull(): Paired {
  const d = todayISO(int(1, 21));
  const t = generateTime24();
  return { en: `Panel interview ${d} ${t}`, ar: `مقابلة لجنة ${toArabicDigits(d)} ${toArabicDigits(t)}` };
}

export function generateOnboardingTask(): Paired {
  return pick([
    { en: "Collect laptop + badge", ar: "استلام لابتوب + بطاقة" },
    { en: "IST onboarding + policies", ar: "تعريف + سياسات" },
    { en: "Buddy intro session", ar: "جلسة تعارف مع المرشد" },
  ]);
}

export function generatePerformanceRating(): Paired {
  return pick([
    { en: "Exceeds (5/5)", ar: "يتجاوز (٥/٥)" },
    { en: "Meets (3/5)", ar: "يحقق (٣/٥)" },
    { en: "Needs improvement (2/5)", ar: "يحتاج تحسين (٢/٥)" },
  ]);
}

export function generatePromotionLetter(): Paired {
  return {
    en: `Promoted to Senior, effective ${todayISO(30)}`,
    ar: `تمت الترقية إلى أول اعتبارًا من ${toArabicDigits(todayISO(30))}`,
  };
}

export function generateTransferOrder(cityEn: string, cityAr: string): Paired {
  return {
    en: `Transfer to ${cityEn} branch`,
    ar: `نقل إلى فرع ${cityAr}`,
  };
}

export function generateHrTraining(): Paired {
  return pick([
    { en: "Safety induction (4h)", ar: "تعريف السلامة (٤س)" },
    { en: "Leadership basics", ar: "أساسيات القيادة" },
    { en: "Excel for HR", ar: "إكسل للموارد البشرية" },
  ]);
}

export function generateTimesheetFull(): { week: string; hours: string } {
  const h = int(32, 55);
  return { week: `W${int(1, 52)}`, hours: `${h}h` };
}

export function generateShiftRosterFull(): Paired {
  const s = generateShift();
  return { en: `${s.en} — ${todayISO(int(0, 14))}`, ar: `${s.ar} — ${toArabicDigits(todayISO(int(0, 14)))}` };
}

export function generateLeaveRequestFull(): { type: Paired; days: string; status: Paired } {
  const days = int(1, 21);
  return {
    type: pick([{ en: "Annual", ar: "سنوية" }, { en: "Sick", ar: "مرضية" }, { en: "Unpaid", ar: "بلا أجر" }]),
    days: `${days}d`,
    status: pick([{ en: "Approved", ar: "معتمدة" }, { en: "Pending manager", ar: "بانتظار المدير" }]),
  };
}

export function generateOvertimeApproval(): Paired {
  const h = int(1, 12);
  return { en: `${h}h approved @150%`, ar: `اعتماد ${toArabicDigits(String(h))}س بـ١٥٠٪` };
}

export function generatePayGradeFull(): Paired {
  const g = pick(HR_GRADES);
  const base = int(6000, 30000);
  return { en: `${g.en} — ${moneyFmt(base)} SAR`, ar: `${g.ar} — ${moneyAr(base, "SAR")}` };
}

export function generateBonusLetter(): Paired {
  const m = int(1, 3);
  return { en: `${m} month salary bonus`, ar: `مكافأة راتب ${toArabicDigits(String(m))} ${m === 1 ? "شهر" : "شهور"}` };
}

export function generateCounselingNote(): Paired {
  return pick([
    { en: "Verbal coaching — attendance", ar: "توجيه شفهي — الحضور" },
    { en: "Written note — conduct", ar: "ملاحظة كتابية — السلوك" },
  ]);
}

export function generateExitClearance(): Paired {
  return { en: "Clearance: IT + custody signed", ar: "إخلاء طرف: التقنية + العهد موقعة" };
}

export function generateReferenceLetterFull(nameEn: string, nameAr: string): Paired {
  return {
    en: `To whom it may concern: ${nameEn} worked with us 2 years.`,
    ar: `لمن يهمه الأمر: عمل معنا ${nameAr} لمدة سنتين.`,
  };
}

export function generateHeadcountSnap(): Paired {
  const total = int(20, 2000);
  const open = int(0, 40);
  return {
    en: `${total} staff, ${open} open roles`,
    ar: `${toArabicDigits(String(total))} موظفًا، ${toArabicDigits(String(open))} شواغر`,
  };
}

export function generateRetentionBonus(): Paired {
  const amt = int(5000, 50000);
  return { en: `Stay bonus ${moneyFmt(amt)} SAR`, ar: `مكافأة استمرار ${moneyAr(amt, "SAR")}` };
}

export function generateLongService(): Paired {
  const y = pick([5, 10, 15, 20]);
  return { en: `${y} years — long service award`, ar: `${toArabicDigits(String(y))} سنوات — جائزة خدمة طويلة` };
}


// ============================================================ wave 23: gov
// Saudi e-government services. Paired EN ⇄ AR from one draw.

const GOV_AGENCIES: Paired[] = [
  { en: "Absher", ar: "أبشر" },
  { en: "Nafath", ar: "نفاذ" },
  { en: "Muqeem", ar: "مقيم" },
  { en: "Najiz", ar: "ناجز" },
  { en: "Tawakkalna", ar: "توكلنا" },
  { en: "Sehaty", ar: "صحتي" },
  { en: "Balady", ar: "بلدي" },
  { en: "Etimad", ar: "اعتماد" },
  { en: "Qiwa", ar: "قوى" },
  { en: "GOSI", ar: "التأمينات الاجتماعية" },
];

export function generateGovAgency(): Paired { return pick(GOV_AGENCIES); }

export function generateGovNafath(): { requestNo: string; code: string } {
  return {
    requestNo: `NF-${String(int(10000, 99999))}`,
    code: String(int(10, 99)),
  };
}

export function generateGovAbsherService(): Paired {
  return pick([
    { en: "Renew Istimara", ar: "تجديد الاستمارة" },
    { en: "Issue exit/re-entry", ar: "إصدار خروج وعودة" },
    { en: "Extend visit visa", ar: "تمديد تأشيرة زيارة" },
    { en: "Report lost ID", ar: "الإبلاغ عن هوية مفقودة" },
  ]);
}

export function generateGovMuqeemVisa(): { visa: string; professionEn: string; professionAr: string; sponsor: string } {
  const prof = pick([
    { en: "Software Engineer", ar: "مهندس برمجيات" },
    { en: "Driver", ar: "سائق" },
    { en: "Accountant", ar: "محاسب" },
  ]);
  return {
    visa: `V-${String(int(1000000, 9999999))}`,
    professionEn: prof.en, professionAr: prof.ar,
    sponsor: `CR-${String(int(1000000000, 1999999999))}`,
  };
}

export function generateGovNajizCase(): { caseNo: string; typeEn: string; typeAr: string; status: Paired } {
  const t = pick([
    { en: "Agency deed", ar: "صك وكالة" },
    { en: "Execution request", ar: "طلب تنفيذ" },
    { en: "Marriage contract", ar: "عقد نكاح" },
  ]);
  return {
    caseNo: `NJ-${new Date().getFullYear()}-${String(int(10000, 99999))}`,
    typeEn: t.en, typeAr: t.ar,
    status: pick([{ en: "Under review", ar: "قيد المراجعة" }, { en: "Issued", ar: "صادر" }]),
  };
}

export function generateGovTawakkalnaPass(): { passId: string; status: Paired } {
  return {
    passId: `TWN-${String(int(100000, 999999))}`,
    status: pick([{ en: "Active", ar: "نشط" }, { en: "Visitor", ar: "زائر" }]),
  };
}

export function generateGovSehatyAppointment(): { clinicEn: string; clinicAr: string; date: string; time: string } {
  const c = pick([
    { en: "Dental", ar: "أسنان" },
    { en: "Family medicine", ar: "طب أسرة" },
    { en: "Vaccination", ar: "تحصين" },
  ]);
  return { clinicEn: c.en, clinicAr: c.ar, date: todayISO(int(1, 60)), time: generateTime24() };
}

export function generateGovBaladyLicense(): { license: string; typeEn: string; typeAr: string; expiry: string } {
  const t = pick([
    { en: "Commercial", ar: "تجارية" },
    { en: "Construction", ar: "إنشائية" },
  ]);
  return {
    license: `BL-${String(int(100000, 999999))}`,
    typeEn: t.en, typeAr: t.ar,
    expiry: todayISO(int(90, 365)),
  };
}

export function generateGovSaberCertificate(): { cert: string; productEn: string; productAr: string; status: Paired } {
  return {
    cert: `SABER-${String(int(10000, 99999))}`,
    productEn: pick(["Air conditioner", "Toys", "Tires"]) as string,
    productAr: pick(["مكيف", "ألعاب", "إطارات"]) as string,
    status: pick([{ en: "Valid", ar: "صالحة" }, { en: "Suspended", ar: "موقوفة" }]),
  };
}

export function generateGovTrafficObjection(): { ticket: string; status: Paired } {
  return {
    ticket: `TR-${String(int(1000000000, 1999999999))}`,
    status: pick([{ en: "Accepted", ar: "مقبولة" }, { en: "Rejected", ar: "مرفوضة" }, { en: "Under study", ar: "تحت الدراسة" }]),
  };
}

export function generateGovHajjPermit(): { permit: string; packageEn: string; packageAr: string; status: Paired } {
  return {
    permit: `HAJJ-${new Date().getFullYear()}-${String(int(10000, 99999))}`,
    packageEn: pick(["Economy", "Premium", "VIP"]) as string,
    packageAr: pick(["اقتصادية", "مميزة", "كبار الشخصيات"]) as string,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Waitlisted", ar: "قائمة انتظار" }]),
  };
}

export function generateGovUmrahSlot(): Paired {
  const d = todayISO(int(1, 90));
  const g = pick(["King Fahd Gate", "Umrah Gate"]);
  const ga = g === "King Fahd Gate" ? "باب الملك فهد" : "باب العمرة";
  return { en: `Umrah ${d} via ${g}`, ar: `عمرة ${toArabicDigits(d)} عبر ${ga}` };
}

export function generateGovZatcaPhase(): Paired {
  return pick([
    { en: "Phase 2 — clearance connected", ar: "المرحلة الثانية — الربط للتحقق" },
    { en: "Phase 1 — reporting only", ar: "المرحلة الأولى — إبلاغ فقط" },
  ]);
}

export function generateGovEtimadTender(): { tenderNo: string; agencyEn: string; agencyAr: string; deadline: string } {
  return {
    tenderNo: `ET-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    agencyEn: pick(["Ministry of Health", "Riyadh Municipality"]) as string,
    agencyAr: pick(["وزارة الصحة", "أمانة الرياض"]) as string,
    deadline: todayISO(int(14, 120)),
  };
}

export function generateGovQiwaContract(): { contractNo: string; status: Paired } {
  return {
    contractNo: `QW-${String(int(100000, 999999))}`,
    status: pick([{ en: "Authenticated", ar: "موثق" }, { en: "Pending employee", ar: "بانتظار الموظف" }]),
  };
}

export function generateGovGosiSalary(): { months: string; amountEn: string; amountAr: string } {
  const m = int(1, 12);
  const amt = int(3000, 20000);
  return {
    months: `${m}mo`,
    amountEn: `${moneyFmt(amt)} SAR/mo`, amountAr: `${moneyAr(amt, "SAR")}/شهرياً`,
  };
}

export function generateGovNitaqat(): Paired {
  const pct = int(10, 60);
  const band = pct >= 40 ? "Platinum" : pct >= 25 ? "Green" : "Red";
  const bandAr = band === "Platinum" ? "بلاتيني" : band === "Green" ? "أخضر" : "أحمر";
  return {
    en: `${band} — ${pct}% Saudization`,
    ar: `${bandAr} — سعودة ${toArabicDigits(String(pct))}٪`,
  };
}

export function generateGovMumaris(): Paired {
  return pick([
    { en: "Grade 3 — contracting", ar: "الدرجة الثالثة — مقاولات" },
    { en: "Grade 5 — operation", ar: "الدرجة الخامسة — تشغيل" },
  ]);
}

export function generateGovSehaSickLeave(): { reportNo: string; days: string; status: Paired } {
  return {
    reportNo: `SEHA-${String(int(100000, 999999))}`,
    days: `${int(1, 14)}d`,
    status: pick([{ en: "Approved", ar: "معتمدة" }, { en: "Rejected", ar: "مرفوضة" }]),
  };
}

export function generateGovClearanceForm(): Paired {
  return {
    en: "Police + traffic clearance attached",
    ar: "مرفق خلو سوابق + مخالفات مرورية",
  };
}

// ============================================================ wave 23: food
// Restaurants / delivery / menus. One paired record per row.

const FOOD_RESTAURANTS = [
  { en: "Albaik", ar: "البيك", cuisineEn: "Broasted", cuisineAr: "بروستد" },
  { en: "Kudu", ar: "كودو", cuisineEn: "Burgers", cuisineAr: "برجر" },
  { en: "Herfy", ar: "هرفي", cuisineEn: "Fast food", cuisineAr: "وجبات سريعة" },
  { en: "Shawarma House", ar: "بيت الشاورما", cuisineEn: "Shawarma", cuisineAr: "شاورما" },
  { en: "Najd Village", ar: "قرية نجد", cuisineEn: "Najdi", cuisineAr: "نجدي" },
  { en: "Romansiah", ar: "الرومانسية", cuisineEn: "Rice & meat", cuisineAr: "أرز ولحوم" },
  { en: "Sushi Yoshi", ar: "سوشي يوشي", cuisineEn: "Japanese", cuisineAr: "ياباني" },
  { en: "Barn's Coffee", ar: "بارنز", cuisineEn: "Coffee", cuisineAr: "قهوة" },
];

export function generateFoodRestaurant(): { nameEn: string; nameAr: string; cuisineEn: string; cuisineAr: string; rating: string } {
  const r = pick(FOOD_RESTAURANTS);
  return { nameEn: r.en, nameAr: r.ar, cuisineEn: r.cuisineEn, cuisineAr: r.cuisineAr, rating: (3 + R() * 2).toFixed(1) };
}

const FOOD_DISHES = [
  { en: "Chicken kabsa", ar: "كبسة دجاج", kcal: 850 },
  { en: "Mutton mandi", ar: "مندي لحم", kcal: 1100 },
  { en: "Shawarma plate", ar: "صحن شاورما", kcal: 700 },
  { en: "Broasted combo", ar: "وجبة بروستد", kcal: 950 },
  { en: "Margherita pizza", ar: "بيتزا مارجريتا", kcal: 800 },
  { en: "Caesar salad", ar: "سلطة سيزر", kcal: 350 },
  { en: "Kunafa", ar: "كنافة", kcal: 600 },
  { en: "Lotus cheesecake", ar: "تشيز كيك لوتس", kcal: 550 },
];

export function generateFoodDish(country?: Country): { dishEn: string; dishAr: string; priceEn: string; priceAr: string; kcal: string } {
  const c = country ?? pick(COUNTRIES);
  const d = pick(FOOD_DISHES);
  const price = int(18, 120);
  return {
    dishEn: d.en, dishAr: d.ar,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    kcal: `${d.kcal} kcal`,
  };
}

export function generateFoodCuisine(): Paired {
  return pick([
    { en: "Najdi", ar: "نجدي" }, { en: "Hijazi", ar: "حجازي" },
    { en: "Yemeni", ar: "يمني" }, { en: "Levantine", ar: "شامي" },
    { en: "Italian", ar: "إيطالي" }, { en: "Japanese", ar: "ياباني" },
  ]);
}

export function generateFoodMenuCombo(): Paired {
  return pick([
    { en: "Meal + fries + Pepsi", ar: "وجبة + بطاطس + بيبسي" },
    { en: "2 shawarma + juice", ar: "٢ شاورما + عصير" },
    { en: "Family bucket + 4 drinks", ar: "سطل عائلي + ٤ مشروبات" },
  ]);
}

export function generateFoodOrder(country?: Country): { orderNo: string; items: string; totalEn: string; totalAr: string; eta: Paired } {
  const c = country ?? pick(COUNTRIES);
  const items = int(1, 6);
  const total = int(30, 400);
  return {
    orderNo: `FO-${String(int(100000, 999999))}`,
    items: `${items} items`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    eta: { en: `${int(15, 60)} min`, ar: `${toArabicDigits(String(int(15, 60)))} دقيقة` },
  };
}

export function generateFoodDriver(): { nameEn: string; nameAr: string; bike: string; etaMin: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    bike: `Bike-${String(int(100, 999))}`,
    etaMin: `${int(5, 40)} min`,
  };
}

export function generateFoodTableBooking(): { table: string; guests: string; slot: string } {
  return {
    table: `T-${int(1, 40)}`,
    guests: `${int(1, 12)} guests`,
    slot: `${todayISO(int(0, 14))} ${generateTime24()}`,
  };
}

export function generateFoodCafeOrder(): Paired {
  return pick([
    { en: "Spanish latte, less sugar", ar: "سبانيش لاتيه، سكر أقل" },
    { en: "V60 + date cake", ar: "في ٦٠ + كيك تمر" },
    { en: "Karak + paratha", ar: "كرك + براتا" },
  ]);
}

export function generateFoodNutrition(): { kcal: string; protein: string; carbs: string } {
  return {
    kcal: `${int(200, 1200)} kcal`,
    protein: `${int(5, 60)}g protein`,
    carbs: `${int(10, 150)}g carbs`,
  };
}

export function generateFoodAllergenTag(): Paired {
  return pick([
    { en: "Contains nuts", ar: "يحتوي على مكسرات" },
    { en: "Gluten-free", ar: "خالٍ من الجلوتين" },
    { en: "Dairy-free option", ar: "خيار بلا ألبان" },
  ]);
}

export function generateFoodVoucher(): { code: string; pct: string } {
  return { code: `MEAL${int(10, 50)}`, pct: `${int(10, 50)}%` };
}

export function generateFoodLoyaltyMeal(): Paired {
  return { en: "Every 6th meal free", ar: "كل وجبة سادسة مجانًا" };
}

export function generateFoodDeliveryFee(country?: Country): { feeEn: string; feeAr: string; freeAboveEn: string; freeAboveAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 5, 8, 12]);
  const freeAbove = 100;
  return {
    feeEn: fee === 0 ? "Free delivery" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "توصيل مجاني" : moneyAr(fee, c.currency),
    freeAboveEn: `Free above ${moneyFmt(freeAbove)}`, freeAboveAr: `مجاني فوق ${moneyAr(freeAbove, c.currency)}`,
  };
}

export function generateFoodPrepTime(): Paired {
  const m = int(5, 45);
  return { en: `Ready in ${m} min`, ar: `يجهز خلال ${toArabicDigits(String(m))} دقيقة` };
}

export function generateFoodRating(): Paired {
  const s = (3 + R() * 2).toFixed(1);
  return { en: `${s} stars — tasty & hot`, ar: `${toArabicDigits(s)} نجوم — لذيذ وساخن` };
}

export function generateFoodInvoice2(country?: Country): { inv: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(25, 500);
  return {
    inv: `FD-${new Date().getFullYear()}-${String(int(10000, 99999))}`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
  };
}

export function generateFoodBranch(cityEn: string, cityAr: string): Paired {
  return {
    en: `${pick(["Olaya", "Tahlia", "Corniche"]) as string} branch — ${cityEn}`,
    ar: `فرع ${pick(["العليا", "التحلية", "الكورنيش"]) as string} — ${cityAr}`,
  };
}

export function generateFoodPromoBanner(): Paired {
  return pick([
    { en: "Weekend deal — 30% off buckets", ar: "عرض نهاية الأسبوع — خصم ٣٠٪ على السطل" },
    { en: "Free delivery over 100", ar: "توصيل مجاني فوق ١٠٠" },
  ]);
}

export function generateFoodClosingShift(): Paired {
  const total = int(2000, 30000);
  return { en: `Z-report ${moneyFmt(total)} SAR`, ar: `تقرير إغلاق ${moneyAr(total, "SAR")}` };
}

export function generateFoodComplaint(): Paired {
  return pick([
    { en: "Late by 20 min — refund delivery fee", ar: "تأخر ٢٠ دقيقة — استرداد رسوم التوصيل" },
    { en: "Missing drink — resend", ar: "مشروب ناقص — إعادة إرسال" },
  ]);
}

// ============================================================ wave 23: shop
// E-commerce / retail ops. Paired EN ⇄ AR.

export function generateShopCart(country?: Country): { items: string; subtotalEn: string; subtotalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const items = int(1, 10);
  const sub = int(50, 3000);
  return {
    items: `${items} items`,
    subtotalEn: `${moneyFmt(sub)} ${c.currency}`, subtotalAr: moneyAr(sub, c.currency),
  };
}

export function generateShopCheckoutStep(): Paired {
  return pick([
    { en: "Cart → address → payment → confirm", ar: "سلة ← عنوان ← دفع ← تأكيد" },
    { en: "Guest checkout — no login", ar: "دفع كزائر — بلا تسجيل" },
  ]);
}

export function generateShopCoupon(): { code: string; pct: string } {
  return { code: `SHOP${int(10, 40)}`, pct: `${int(10, 40)}%` };
}

export function generateShopReturnLabel(): { rma: string; courierEn: string; courierAr: string } {
  return {
    rma: `RMA-${String(int(10000, 99999))}`,
    courierEn: pick(["SMSA", "Aramex", "Zajel"]) as string,
    courierAr: pick(["سمسا", "أرامكس", "زاجل"]) as string,
  };
}

export function generateShopGiftWrap(): Paired {
  return pick([
    { en: "Gift wrap + card 15 SAR", ar: "تغليف هدية + بطاقة ١٥ ر.س" },
    { en: "No wrap", ar: "بلا تغليف" },
  ]);
}

export function generateShopReview(): Paired {
  return pick([
    { en: "5 stars — fast delivery", ar: "٥ نجوم — توصيل سريع" },
    { en: "3 stars — size runs small", ar: "٣ نجوم — المقاس صغير" },
  ]);
}

export function generateShopWishlist(): Paired {
  const n = int(1, 20);
  return { en: `${n} saved items`, ar: `${toArabicDigits(String(n))} عناصر محفوظة` };
}

export function generateShopPriceMatch(): Paired {
  return { en: "Matched lowest price", ar: "طابقنا أقل سعر" };
}

export function generateShopFlashSale(): { endsIn: Paired; discount: string } {
  return {
    endsIn: { en: `Ends in ${int(1, 12)}h`, ar: `ينتهي خلال ${toArabicDigits(String(int(1, 12)))} ساعة` },
    discount: `${int(20, 70)}%`,
  };
}

export function generateShopBundle(): Paired {
  return { en: "Buy 2 get 1 free", ar: "اشترِ ٢ واحصل على ١ مجانًا" };
}

export function generateShopShippingLabel(): { tracking: string; courierEn: string; courierAr: string } {
  return {
    tracking: generateTracking(),
    courierEn: pick(["SMSA", "Aramex"]) as string,
    courierAr: pick(["سمسا", "أرامكس"]) as string,
  };
}

export function generateShopPickupPoint(): Paired {
  return {
    en: `Pickup — ${pick(["Olaya store", "Mall locker"]) as string}`,
    ar: `استلام — ${pick(["فرع العليا", "خزانة المول"]) as string}`,
  };
}

export function generateShopStoreCard(country?: Country): { storeEn: string; storeAr: string; points: string } {
  const s = pick([
    { en: "Extra", ar: "إكسترا" },
    { en: "Panda", ar: "بنده" },
    { en: "Nahdi", ar: "النهدي" },
  ]);
  void country;
  return { storeEn: s.en, storeAr: s.ar, points: `${int(0, 9000)} pts` };
}

export function generateShopMembership(): { tierEn: string; tierAr: string; expiry: string } {
  return {
    tierEn: pick(["Silver", "Gold", "Platinum"]) as string,
    tierAr: pick(["فضي", "ذهبي", "بلاتيني"]) as string,
    expiry: todayISO(int(30, 365)),
  };
}

export function generateShopInvoice(country?: Country): { inv: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(50, 5000);
  return {
    inv: `SH-${new Date().getFullYear()}-${String(int(10000, 99999))}`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
  };
}

export function generateShopRefund(orderNo: string, totalEn: string, totalAr: string): Paired {
  return {
    en: `Refund ${orderNo} ${totalEn} in 3–5 days`,
    ar: `استرداد ${orderNo} ${totalAr} خلال ٣–٥ أيام`,
  };
}

export function generateShopBackorder(): Paired {
  return { en: `Backorder — ships ${todayISO(21)}`, ar: `طلب متأخر — يشحن ${toArabicDigits(todayISO(21))}` };
}

export function generateShopRestock(): Paired {
  const n = int(10, 500);
  return { en: `${n} units restocked`, ar: `أعيد تزويد ${toArabicDigits(String(n))} وحدة` };
}

export function generateShopLiveOffer(): Paired {
  return { en: `Live now — extra ${int(5, 25)}% off`, ar: `بث مباشر — خصم إضافي ${toArabicDigits(String(int(5, 25)))}٪` };
}

export function generateShopSeller(): { shopEn: string; shopAr: string; rating: string } {
  const s = pick([
    { en: "Noon seller", ar: "بائع نون" },
    { en: "Salla store", ar: "متجر سلة" },
    { en: "Zid store", ar: "متجر زد" },
  ]);
  return { shopEn: s.en, shopAr: s.ar, rating: (3 + R() * 2).toFixed(1) };
}

// ============================================================ wave 23: tech
// IT / DevOps / cloud ops. Mostly single-line values.

export function generateTechServer(): { host: string; env: Paired; status: Paired } {
  return {
    host: `srv-${pick(["ruh", "jed", "dxb"])}-${String(int(10, 99))}`,
    env: pick([{ en: "prod", ar: "إنتاج" }, { en: "staging", ar: "تمهيدي" }]),
    status: pick([{ en: "Healthy", ar: "سليم" }, { en: "Degraded", ar: "متدهور" }]),
  };
}

export function generateTechDeploy(): { version: string; env: Paired; status: Paired } {
  return {
    version: `v${int(1, 9)}.${int(0, 20)}.${int(0, 50)}`,
    env: pick([{ en: "prod", ar: "إنتاج" }, { en: "staging", ar: "تمهيدي" }]),
    status: pick([{ en: "Success", ar: "نجاح" }, { en: "Rolled back", ar: "تم التراجع" }]),
  };
}

export function generateTechRepo(): { repo: string; branch: string; commits: string } {
  return {
    repo: `${pick(["easyrf", "checkout", "payments"])}-svc`,
    branch: pick(["main", "release/2.x", "hotfix/otp"]),
    commits: `${int(1, 40)} commits`,
  };
}

export function generateTechServiceToken(): { service: string; token: string } {
  return { service: pick(["payments", "search", "notify"]), token: `tok_${generateHex(16)}` };
}

export function generateTechOpsTicket(): { id: string; severity: Paired; status: Paired } {
  return {
    id: `OPS-${String(int(1000, 9999))}`,
    severity: generateSeverity(),
    status: pick([{ en: "Open", ar: "مفتوح" }, { en: "Mitigated", ar: "تم الاحتواء" }, { en: "Resolved", ar: "محلول" }]),
  };
}

export function generateTechUptime(): Paired {
  const u = (99 + R()).toFixed(2);
  return { en: `${u}% uptime (30d)`, ar: `جاهزية ${toArabicDigits(u)}٪ (٣٠ يومًا)` };
}

export function generateTechBackup(): { job: string; size: string; status: Paired } {
  return {
    job: `BK-${todayISO(0)}`,
    size: `${(1 + R() * 90).toFixed(1)} GB`,
    status: pick([{ en: "Completed", ar: "مكتمل" }, { en: "Failed — retry", ar: "فشل — إعادة" }]),
  };
}

export function generateTechScheduledTask(): { cron: string; taskEn: string; taskAr: string } {
  const c = generateCron();
  return {
    cron: c.expr,
    taskEn: pick(["Nightly report", "Cache purge", "DB vacuum"]) as string,
    taskAr: pick(["تقرير ليلي", "تنظيف كاش", "صيانة قاعدة"]) as string,
  };
}

export function generateTechFeatureFlag(): { flag: string; state: Paired } {
  return {
    flag: `ff_${pick(["new_checkout", "ar_dates", "otp_retry"])}`,
    state: pick([{ en: "ON 50%", ar: "مفعل ٥٠٪" }, { en: "OFF", ar: "معطل" }]),
  };
}

export function generateTechErrorBudget(): Paired {
  const left = (R() * 100).toFixed(0);
  return { en: `${left}% budget left`, ar: `المتبقي ${toArabicDigits(left)}٪ من الميزانية` };
}

export function generateTechOnCall(): { whoEn: string; whoAr: string; shift: string } {
  const p = generatePerson();
  return {
    whoEn: p.fullEn, whoAr: p.fullAr,
    shift: `00:00–08:00`,
  };
}

export function generateTechStatusPage(): Paired {
  return pick([
    { en: "All systems operational", ar: "كل الأنظمة تعمل" },
    { en: "Partial outage — checkout", ar: "عطل جزئي — الدفع" },
  ]);
}

export function generateTechDbCluster(): { cluster: string; role: string; lag: string } {
  return {
    cluster: `pg-${pick(["ruh1", "ruh2"])}`,
    role: pick(["primary", "replica"]),
    lag: `${(R() * 2).toFixed(2)}s lag`,
  };
}

export function generateTechCacheStats(): Paired {
  const hit = (85 + R() * 14).toFixed(1);
  return { en: `Hit ${hit}%`, ar: `إصابة ${toArabicDigits(hit)}٪` };
}

export function generateTechQueueDepth(): Paired {
  const q = int(0, 9000);
  return { en: `${q} msgs queued`, ar: `${toArabicDigits(String(q))} رسائل بالطابور` };
}

export function generateTechLatency(): Paired {
  const p95 = int(80, 2500);
  return { en: `p95 ${p95} ms`, ar: `شريحة ٩٥: ${toArabicDigits(String(p95))} م.ث` };
}

export function generateTechCertExpiry(): { domain: string; days: string } {
  return { domain: generateDomain(), days: `${int(1, 400)}d` };
}

export function generateTechVpnProfile(): { profile: string; protocol: Paired } {
  return {
    profile: `vpn-${pick(["ruh", "jed"])}-${int(1, 9)}`,
    protocol: pick([{ en: "WireGuard", ar: "واير جارد" }, { en: "OpenVPN", ar: "أوبن في بي إن" }]),
  };
}

export function generateTechReleaseTrain(): { train: string; date: string; scope: Paired } {
  return {
    train: `R-${new Date().getFullYear()}.${String(int(1, 24)).padStart(2, "0")}`,
    date: todayISO(int(7, 60)),
    scope: pick([{ en: "Checkout + OTP", ar: "الدفع + OTP" }, { en: "Search + filters", ar: "البحث + الفلاتر" }]),
  };
}

export function generateTechRollback(): Paired {
  return {
    en: `Rolled back to v${int(1, 8)}.0 in ${int(2, 30)} min`,
    ar: `تم التراجع إلى v${toArabicDigits(String(int(1, 8)))}.0 خلال ${toArabicDigits(String(int(2, 30)))} دقيقة`,
  };
}


// ============================================================ wave 24: telecom
// SIM / plans / recharge / roaming / care. Paired EN ⇄ AR.

const TEL_OPS: Paired[] = [
  { en: "STC", ar: "إس تي سي" },
  { en: "Mobily", ar: "موبايلي" },
  { en: "Zain", ar: "زين" },
  { en: "Salam", ar: "سلام" },
  { en: "Red Bull Mobile", ar: "ريد بُل موبايل" },
  { en: "Lebara", ar: "ليبارا" },
];

export function generateTelOperator(): Paired { return pick(TEL_OPS); }

export function generateTelPlan(country?: Country): { nameEn: string; nameAr: string; dataEn: string; dataAr: string; priceEn: string; priceAr: string; validity: Paired } {
  const c = country ?? pick(COUNTRIES);
  const data = pick([15, 50, 100, 300]);
  const price = int(75, 450);
  const name = pick([
    { en: "Postpaid Max", ar: "مفوتر ماكس" },
    { en: "Prepaid Sawa", ar: "سوا مسبق الدفع" },
    { en: "Business Elite", ar: "أعمال النخبة" },
  ]);
  return {
    nameEn: name.en, nameAr: name.ar,
    dataEn: `${data} GB + social`, dataAr: `${toArabicDigits(String(data))} غيغا + تواصل`,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
    validity: { en: "30 days", ar: "٣٠ يومًا" },
  };
}

export function generateTelSim(country?: Country): { iccid: string; imsi: string; msisdn: string } {
  const c = country ?? pick(COUNTRIES);
  return {
    iccid: `89966${Array.from({ length: 13 }, () => int(0, 9)).join("")}`,
    imsi: `4200${Array.from({ length: 11 }, () => int(0, 9)).join("")}`,
    msisdn: generatePhone(c),
  };
}

export function generateTelRecharge(country?: Country): { voucher: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = pick([15, 25, 50, 100, 200]);
  return {
    voucher: `RC-${String(int(100000000000, 199999999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
  };
}

export function generateTelDataUsage(): Paired {
  const used = (5 + R() * 90).toFixed(1);
  const total = pick([50, 100, 300]);
  return {
    en: `Used ${used} / ${total} GB`,
    ar: `المستخدم ${toArabicDigits(used)} / ${toArabicDigits(String(total))} غيغا`,
  };
}

export function generateTelRoaming(): { countryEn: string; countryAr: string; rateEn: string; rateAr: string; status: Paired } {
  const dest = pick([
    { en: "UAE", ar: "الإمارات" },
    { en: "Egypt", ar: "مصر" },
    { en: "Turkey", ar: "تركيا" },
  ]);
  return {
    countryEn: dest.en, countryAr: dest.ar,
    rateEn: `${moneyFmt(2 + R() * 6)} SAR/min`, rateAr: `${moneyAr(2 + R() * 6, "SAR")}/دقيقة`,
    status: pick([{ en: "Active", ar: "نشط" }, { en: "Capped", ar: "بسقف" }]),
  };
}

export function generateTelBill(country?: Country): { account: string; amountEn: string; amountAr: string; due: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(90, 1200);
  return {
    account: `AC-${String(int(10000000, 99999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    due: todayISO(int(3, 30)),
  };
}

export function generateTelSpeedTest(): { down: string; up: string; ping: string } {
  return {
    down: `${int(20, 900)} Mbps`,
    up: `${int(5, 200)} Mbps`,
    ping: `${int(5, 120)} ms`,
  };
}

export function generateTelCoverage(): Paired {
  return pick([
    { en: "5G — excellent", ar: "٥جي — ممتازة" },
    { en: "4G — good", ar: "٤جي — جيدة" },
    { en: "Dead zone reported", ar: "منطقة بلا تغطية مبلغ عنها" },
  ]);
}

export function generateTelEsim(): { eid: string; status: Paired } {
  return {
    eid: `EID${Array.from({ length: 20 }, () => int(0, 9)).join("")}`,
    status: pick([{ en: "Installed", ar: "مثبتة" }, { en: "Pending QR", ar: "بانتظار QR" }]),
  };
}

export function generateTelPorting(): { requestNo: string; status: Paired } {
  return {
    requestNo: `MNP-${String(int(10000, 99999))}`,
    status: pick([{ en: "Approved — 24h", ar: "معتمد — ٢٤ ساعة" }, { en: "Rejected — dues", ar: "مرفوض — مستحقات" }]),
  };
}

export function generateTelFamilyLine(): Paired {
  const n = int(2, 6);
  return {
    en: `${n} lines, shared 200 GB`,
    ar: `${toArabicDigits(String(n))} خطوط، ٢٠٠ غيغا مشتركة`,
  };
}

export function generateTelBusinessBundle(): Paired {
  return {
    en: "50 lines + MDM + SLA",
    ar: "٥٠ خطًا + إدارة أجهزة + اتفاقية خدمة",
  };
}

export function generateTelDeviceInstallment(): { deviceEn: string; deviceAr: string; monthlyEn: string; monthlyAr: string; months: string } {
  const d = pick([
    { en: "iPhone 16 Pro", ar: "آيفون ١٦ برو" },
    { en: "Galaxy S25", ar: "جالكسي S25" },
  ]);
  const monthly = int(120, 350);
  return {
    deviceEn: d.en, deviceAr: d.ar,
    monthlyEn: `${moneyFmt(monthly)} SAR/mo`, monthlyAr: `${moneyAr(monthly, "SAR")}/شهرياً`,
    months: "24mo",
  };
}

export function generateTelPayAsYouGo(): Paired {
  return { en: "0.55 SAR/min PAYG", ar: "٠٫٥٥ ر.س/دقيقة مسبق الدفع" };
}

export function generateTelInternationalCall(): { destEn: string; destAr: string; rateEn: string; rateAr: string } {
  const d = pick([
    { en: "India", ar: "الهند" },
    { en: "Philippines", ar: "الفلبين" },
    { en: "Pakistan", ar: "باكستان" },
  ]);
  const rate = (0.5 + R() * 2).toFixed(2);
  return {
    destEn: d.en, destAr: d.ar,
    rateEn: `${rate} SAR/min`, rateAr: `${toArabicDigits(rate)} ر.س/دقيقة`,
  };
}

export function generateTelSmsPack(): Paired {
  const n = pick([100, 500, 1000]);
  return {
    en: `${n} SMS pack`,
    ar: `باقة ${toArabicDigits(String(n))} رسالة`,
  };
}

export function generateTelCustomerCare(): { ticket: string; status: Paired } {
  return {
    ticket: `CC-${String(int(100000, 999999))}`,
    status: pick([{ en: "Open", ar: "مفتوح" }, { en: "Resolved", ar: "محلول" }]),
  };
}

export function generateTelStoreVisit(): Paired {
  return {
    en: `${pick(["Olaya", "Tahlia", "Khobar"]) as string} store — token ${generateTokenNumber(200)}`,
    ar: `فرع ${pick(["العليا", "التحلية", "الخبر"]) as string} — تذكرة ${generateTokenNumber(200)}`,
  };
}

export function generateTelOutage(): Paired {
  return pick([
    { en: "No outage in area", ar: "لا انقطاع بالمنطقة" },
    { en: "Maintenance 02:00–04:00", ar: "صيانة ٠٢:٠٠–٠٤:٠٠" },
  ]);
}

// ============================================================ wave 24: sports
// SPL / stadiums / tickets / training. Paired EN ⇄ AR.

const SPL_CLUBS = [
  { en: "Al Hilal", ar: "الهلال", cityEn: "Riyadh", cityAr: "الرياض" },
  { en: "Al Nassr", ar: "النصر", cityEn: "Riyadh", cityAr: "الرياض" },
  { en: "Al Ahli", ar: "الأهلي", cityEn: "Jeddah", cityAr: "جدة" },
  { en: "Al Ittihad", ar: "الاتحاد", cityEn: "Jeddah", cityAr: "جدة" },
  { en: "Al Shabab", ar: "الشباب", cityEn: "Riyadh", cityAr: "الرياض" },
  { en: "Al Ettifaq", ar: "الاتفاق", cityEn: "Dammam", cityAr: "الدمام" },
  { en: "Al Taawoun", ar: "التعاون", cityEn: "Buraidah", cityAr: "بريدة" },
  { en: "Al Fateh", ar: "الفتح", cityEn: "Al Ahsa", cityAr: "الأحساء" },
];

export function generateSportClub(): { clubEn: string; clubAr: string; cityEn: string; cityAr: string } {
  const c = pick(SPL_CLUBS);
  return { clubEn: c.en, clubAr: c.ar, cityEn: c.cityEn, cityAr: c.cityAr };
}

export function generateSportLeague(): Paired {
  return pick([
    { en: "Roshn Saudi League", ar: "دوري روشن السعودي" },
    { en: "Yelo League", ar: "دوري يلو" },
    { en: "Saudi Pro Cup", ar: "كأس المحترفين" },
  ]);
}

export function generateSportMatch(): { homeEn: string; homeAr: string; awayEn: string; awayAr: string; date: string; stadiumEn: string; stadiumAr: string } {
  const a = pick(SPL_CLUBS);
  let b = pick(SPL_CLUBS);
  if (b.en === a.en) b = SPL_CLUBS[(SPL_CLUBS.indexOf(a) + 3) % SPL_CLUBS.length];
  const st = pick([
    { en: "Kingdom Arena", ar: "المملكة أرينا" },
    { en: "Al Awwal Park", ar: "الأول بارك" },
    { en: "Al Inma Stadium", ar: "ملعب الإنماء" },
  ]);
  return {
    homeEn: a.en, homeAr: a.ar, awayEn: b.en, awayAr: b.ar,
    date: `${todayISO(int(1, 90))} 21:00`,
    stadiumEn: st.en, stadiumAr: st.ar,
  };
}

export function generateSportStadium(): { nameEn: string; nameAr: string; cityEn: string; cityAr: string; capacity: string } {
  const s = pick([
    { en: "Kingdom Arena", ar: "المملكة أرينا", cityEn: "Riyadh", cityAr: "الرياض", cap: 26000 },
    { en: "Al Jawhara", ar: "الجوهرة", cityEn: "Jeddah", cityAr: "جدة", cap: 62000 },
    { en: "Prince Faisal bin Fahd", ar: "الأمير فيصل بن فهد", cityEn: "Riyadh", cityAr: "الرياض", cap: 22000 },
  ]);
  return {
    nameEn: s.en, nameAr: s.ar, cityEn: s.cityEn, cityAr: s.cityAr,
    capacity: `${s.cap.toLocaleString("en-US")}`,
  };
}

export function generateSportTicket(country?: Country): { match: string; seat: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const m = generateSportMatch();
  const price = pick([50, 120, 300, 800]);
  return {
    match: `${m.homeEn} vs ${m.awayEn}`,
    seat: `Gate ${"ABCDE"[int(0, 4)]} Row ${int(1, 40)} Seat ${int(1, 60)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateSportSeason(): Paired {
  const y = new Date().getFullYear();
  return { en: `${y}/${String(y + 1).slice(2)} season`, ar: `موسم ${toArabicDigits(String(y))}/${toArabicDigits(String(y + 1).slice(2))}` };
}

export function generateSportPlayer(): { nameEn: string; nameAr: string; positionEn: string; positionAr: string; number: string } {
  const p = generatePerson("m");
  const pos = pick([
    { en: "Striker", ar: "مهاجم" },
    { en: "Midfielder", ar: "وسط" },
    { en: "Goalkeeper", ar: "حارس" },
  ]);
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    positionEn: pos.en, positionAr: pos.ar,
    number: String(int(1, 99)),
  };
}

export function generateSportPosition(): Paired {
  return pick([
    { en: "Striker", ar: "مهاجم" },
    { en: "Winger", ar: "جناح" },
    { en: "Goalkeeper", ar: "حارس" },
  ]);
}

export function generateSportScore(): { home: string; away: string; status: Paired } {
  return {
    home: String(int(0, 5)), away: String(int(0, 5)),
    status: pick([{ en: "Full time", ar: "نهاية المباراة" }, { en: "Half time", ar: "نهاية الشوط الأول" }]),
  };
}

export function generateSportTableRank(): { clubEn: string; clubAr: string; pts: string; gd: string } {
  const c = pick(SPL_CLUBS);
  return {
    clubEn: c.en, clubAr: c.ar,
    pts: `${int(10, 75)} pts`,
    gd: `+${int(0, 40)}`,
  };
}

export function generateSportTransfer(country?: Country): { playerEn: string; playerAr: string; fromEn: string; fromAr: string; toEn: string; toAr: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const p = generatePerson("m");
  const a = pick(SPL_CLUBS);
  let b = pick(SPL_CLUBS);
  if (b.en === a.en) b = SPL_CLUBS[(SPL_CLUBS.indexOf(a) + 1) % SPL_CLUBS.length];
  const fee = int(5, 400) * 1000000;
  return {
    playerEn: p.fullEn, playerAr: p.fullAr,
    fromEn: a.en, fromAr: a.ar, toEn: b.en, toAr: b.ar,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateSportInjury(): Paired {
  return pick([
    { en: "Hamstring — out 3 weeks", ar: "عضلة خلفية — غياب ٣ أسابيع" },
    { en: "Fit — available", ar: "جاهز — متاح" },
  ]);
}

export function generateSportTraining(): Paired {
  return {
    en: `Training ${todayISO(int(1, 14))} 17:00 — tactics`,
    ar: `تدريب ${toArabicDigits(todayISO(int(1, 14)))} ١٧:٠٠ — تكتيك`,
  };
}

export function generateSportFanId(): { memberNo: string; tierEn: string; tierAr: string } {
  return {
    memberNo: `FAN-${String(int(100000, 999999))}`,
    tierEn: pick(["Silver", "Gold", "VIP"]) as string,
    tierAr: pick(["فضي", "ذهبي", "كبار الشخصيات"]) as string,
  };
}

export function generateSportGymPlan(country?: Country): { planEn: string; planAr: string; priceEn: string; priceAr: string; duration: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 800);
  return {
    planEn: pick(["Monthly", "Quarterly", "Annual"]) as string,
    planAr: pick(["شهري", "ربع سنوي", "سنوي"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    duration: { en: "Access 05:00–00:00", ar: "دخول ٠٥:٠٠–٠٠:٠٠" },
  };
}

export function generateSportMarathon(): { eventEn: string; eventAr: string; distance: string; date: string } {
  return {
    eventEn: pick(["Riyadh Marathon", "Jeddah Run"]) as string,
    eventAr: pick(["ماراثون الرياض", "جري جدة"]) as string,
    distance: pick(["5K", "10K", "42K"]),
    date: todayISO(int(10, 200)),
  };
}

export function generateSportPadelBooking(): { court: string; slot: string } {
  return { court: `Court ${int(1, 8)}`, slot: `${todayISO(int(0, 7))} ${generateTime24()}` };
}

export function generateSportGolfTee(): { courseEn: string; courseAr: string; slot: string } {
  return {
    courseEn: pick(["Riyadh Golf Club", "Royal Greens"]) as string,
    courseAr: pick(["نادي الرياض للجولف", "رويال جرينز"]) as string,
    slot: `${todayISO(int(1, 30))} 07:${pick(["00", "30"])}`,
  };
}

export function generateSportEquestrian(): Paired {
  return {
    en: "Saudi Cup — King Abdulaziz Racecourse",
    ar: "كأس السعودية — ميدان الملك عبدالعزيز",
  };
}

export function generateSportFantasyTeam(): Paired {
  const pts = int(20, 120);
  return {
    en: `Fantasy XI — ${pts} pts`,
    ar: `التشكيلة الخيالية — ${toArabicDigits(String(pts))} نقطة`,
  };
}

// ============================================================ wave 24: media
// Streaming / cinema / seasons / gaming. Paired EN ⇄ AR.

export function generateMediaChannel(): Paired {
  return pick([
    { en: "MBC 1", ar: "إم بي سي ١" },
    { en: "Al Arabiya", ar: "العربية" },
    { en: "Rotana Khalijiah", ar: "روتانا خليجية" },
    { en: "SBC", ar: "السعودية" },
  ]);
}

export function generateMediaShow(): { titleEn: string; titleAr: string; genreEn: string; genreAr: string; time: string } {
  const g = pick([
    { en: "Drama", ar: "دراما" },
    { en: "Comedy", ar: "كوميديا" },
    { en: "News", ar: "أخبار" },
  ]);
  return {
    titleEn: pick(["Tash Ma Tash", "Al Asouf", "Studio 24"]) as string,
    titleAr: pick(["طاش ما طاش", "العاصوف", "استوديو ٢٤"]) as string,
    genreEn: g.en, genreAr: g.ar,
    time: `20:${pick(["00", "30"])}`,
  };
}

export function generateMediaMovie(): { titleEn: string; titleAr: string; rating: string; duration: string } {
  return {
    titleEn: pick(["Hajjan", "Noura's Dream", "Desert Rose"]) as string,
    titleAr: pick(["هجان", "حلم نورة", "وردة الصحراء"]) as string,
    rating: pick(["PG", "PG-12", "15+"]),
    duration: `${int(90, 180)} min`,
  };
}

export function generateMediaCinema(): { mallEn: string; mallAr: string; screen: string; slot: string } {
  return {
    mallEn: pick(["Riyadh Park", "Red Sea Mall", "Dharian Mall"]) as string,
    mallAr: pick(["الرياض بارك", "رد سي مول", "ظهران مول"]) as string,
    screen: `Screen ${int(1, 18)}`,
    slot: `${todayISO(int(0, 14))} ${generateTime24()}`,
  };
}

export function generateMediaCinemaTicket(country?: Country): { eventEn: string; eventAr: string; seat: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const m = generateMediaMovie();
  const price = pick([45, 65, 95]);
  return {
    eventEn: m.titleEn, eventAr: m.titleAr,
    seat: `Row ${"ABCDEF"[int(0, 5)]} Seat ${int(1, 40)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMediaSeasonEvent(): Paired {
  return pick([
    { en: "Riyadh Season — Boulevard City", ar: "موسم الرياض — بوليفارد سيتي" },
    { en: "Jeddah Season — Yacht Club", ar: "موسم جدة — نادي اليخوت" },
    { en: "Diriyah Season", ar: "موسم الدرعية" },
  ]);
}

export function generateMediaConcert(): { artistEn: string; artistAr: string; venueEn: string; venueAr: string; date: string } {
  return {
    artistEn: pick(["Mohammed Abdu", "Ahlam", "Rabeh Saqer"]) as string,
    artistAr: pick(["محمد عبده", "أحلام", "رابح صقر"]) as string,
    venueEn: pick(["Boulevard City", "AlUla"]) as string,
    venueAr: pick(["بوليفارد سيتي", "العلا"]) as string,
    date: todayISO(int(5, 120)),
  };
}

export function generateMediaPodcast(): { showEn: string; showAr: string; episode: string; duration: string } {
  return {
    showEn: pick(["Sowt Plus", "Finjan"]) as string,
    showAr: pick(["صوت بلس", "فنجان"]) as string,
    episode: `Ep ${int(1, 300)}`,
    duration: `${int(15, 90)} min`,
  };
}

export function generateMediaStreamPlan(country?: Country): { planEn: string; planAr: string; priceEn: string; priceAr: string; screens: string } {
  const c = country ?? pick(COUNTRIES);
  const price = pick([25, 45, 70]);
  return {
    planEn: pick(["Basic", "Standard", "Premium"]) as string,
    planAr: pick(["أساسي", "قياسي", "مميز"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
    screens: `${pick([1, 2, 4])} screens`,
  };
}

export function generateMediaSubscription(): { serviceEn: string; serviceAr: string; renewal: string } {
  return {
    serviceEn: pick(["Shahid VIP", "STC TV", "STARZPLAY"]) as string,
    serviceAr: pick(["شاهد VIP", "إس تي سي تي في", "ستارزبلاي"]) as string,
    renewal: todayISO(int(10, 300)),
  };
}

export function generateMediaAdSlot(country?: Country): { slot: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(5000, 200000);
  return {
    slot: `Prime 20:${pick(["00", "30"])} 30s`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMediaRating(): Paired {
  const r = (6 + R() * 4).toFixed(1);
  return { en: `IMDb ${r}/10`, ar: `تقييم ${toArabicDigits(r)}/١٠` };
}

export function generateMediaSubtitle(): Paired {
  return pick([
    { en: "AR subs — synced", ar: "ترجمة عربية — متزامنة" },
    { en: "EN subs — synced", ar: "ترجمة إنجليزية — متزامنة" },
  ]);
}

export function generateMediaDubbing(): Paired {
  return { en: "Dubbed: Arabic (MSA)", ar: "مدبلج: عربية فصحى" };
}

export function generateMediaPressRelease(): Paired {
  return {
    en: `Press release ${todayISO(0)} — season launch`,
    ar: `بيان صحفي ${toArabicDigits(todayISO(0))} — إطلاق الموسم`,
  };
}

export function generateMediaInterview(): Paired {
  return {
    en: `Interview ${todayISO(int(1, 30))} 19:00 — live`,
    ar: `لقاء ${toArabicDigits(todayISO(int(1, 30)))} ١٩:٠٠ — مباشر`,
  };
}

export function generateMediaFestival(): Paired {
  return pick([
    { en: "Red Sea Film Festival", ar: "مهرجان البحر الأحمر السينمائي" },
    { en: "Riyadh Comedy Festival", ar: "مهرجان الرياض للكوميديا" },
  ]);
}

export function generateMediaBookFair(): Paired {
  return {
    en: `Riyadh Book Fair ${todayISO(int(20, 200))}`,
    ar: `معرض الرياض للكتاب ${toArabicDigits(todayISO(int(20, 200)))}`,
  };
}

export function generateMediaGamingEvent(): Paired {
  return pick([
    { en: "Esports World Cup — Boulevard", ar: "كأس العالم للرياضات الإلكترونية — البوليفارد" },
    { en: "Gamers8 qualifiers", ar: "تصفيات موسم الجيمرز" },
  ]);
}

export function generateMediaFireworks(): Paired {
  return {
    en: `Fireworks ${todayISO(int(1, 60))} 21:30`,
    ar: `ألعاب نارية ${toArabicDigits(todayISO(int(1, 60)))} ٢١:٣٠`,
  };
}

// ============================================================ wave 24: energy
// SEC / water / solar / fuel. Paired EN ⇄ AR.

export function generateEnergyProvider(): Paired {
  return pick([
    { en: "Saudi Electricity (SEC)", ar: "السعودية للكهرباء" },
    { en: "National Water (NWC)", ar: "المياه الوطنية" },
    { en: "Marafiq", ar: "مرافق" },
  ]);
}

export function generateEnergyBill(country?: Country): { account: string; amountEn: string; amountAr: string; due: string; consumption: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(80, 2500);
  return {
    account: `AC-${String(int(10000000, 99999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    due: todayISO(int(5, 40)),
    consumption: `${int(200, 9000)} kWh`,
  };
}

export function generateEnergyMeter(): { meterNo: string; type: Paired; reading: string } {
  return {
    meterNo: `MTR-${String(int(100000, 999999))}`,
    type: pick([{ en: "Smart", ar: "ذكي" }, { en: "Analog", ar: "تناظري" }]),
    reading: `${int(1000, 90000)} kWh`,
  };
}

export function generateEnergyTariff(): Paired {
  return pick([
    { en: "Residential slab 0.18 SAR/kWh", ar: "سكني ٠٫١٨ ر.س/ك.و.س" },
    { en: "Commercial 0.30 SAR/kWh", ar: "تجاري ٠٫٣٠ ر.س/ك.و.س" },
  ]);
}

export function generateEnergyOutage(): Paired {
  return pick([
    { en: "No outage scheduled", ar: "لا انقطاع مجدول" },
    { en: "Planned 09:00–11:00", ar: "مجدول ٠٩:٠٠–١١:٠٠" },
  ]);
}

export function generateEnergySolarQuote(): { kw: string; priceEn: string; priceAr: string; payback: Paired } {
  const kw = pick([5, 10, 20]);
  const price = kw * int(3500, 5000);
  return {
    kw: `${kw} kW rooftop`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
    payback: { en: `Payback ~${int(4, 8)} years`, ar: `الاسترداد ~${toArabicDigits(String(int(4, 8)))} سنوات` },
  };
}

export function generateEnergySavingTip(): Paired {
  return pick([
    { en: "Set AC to 24°C", ar: "اضبط المكيف على ٢٤°" },
    { en: "LED saves 80% lighting", ar: "الـLED يوفر ٨٠٪ من الإنارة" },
  ]);
}

export function generateEnergyEvTariff(): Paired {
  return { en: "EV off-peak 0.15 SAR/kWh", ar: "تعرفة المركبات ٠٫١٥ ر.س/ك.و.س خارج الذروة" };
}

export function generateEnergyFuelStation(): { stationEn: string; stationAr: string; fuel: string; priceEn: string; priceAr: string } {
  return {
    stationEn: pick(["SASCO Olaya", "ENOC Khobar"]) as string,
    stationAr: pick(["ساسكو العليا", "اينوك الخبر"]) as string,
    fuel: pick(["91", "95", "Diesel"]),
    priceEn: `${(2 + R()).toFixed(2)} SAR/L`, priceAr: `${toArabicDigits((2 + R()).toFixed(2))} ر.س/لتر`,
  };
}

export function generateEnergyDieselOrder(country?: Country): { litres: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const l = int(500, 20000);
  const amt = l * 1.8;
  return {
    litres: `${l.toLocaleString("en-US")} L`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
  };
}

export function generateEnergyWaterTanker(country?: Country): { size: string; priceEn: string; priceAr: string; eta: Paired } {
  const c = country ?? pick(COUNTRIES);
  const size = pick([5000, 12000, 18000]);
  const price = size / 100;
  return {
    size: `${size.toLocaleString("en-US")} L`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    eta: { en: `ETA ${int(1, 12)}h`, ar: `الوصول خلال ${toArabicDigits(String(int(1, 12)))} ساعة` },
  };
}

export function generateEnergyDesalPlant(): Paired {
  return { en: "Shuaibah — 1M m³/day", ar: "الشعيبة — مليون م³/يوم" };
}

export function generateEnergyCarbonFootprint(): Paired {
  const t = (2 + R() * 10).toFixed(1);
  return { en: `${t} t CO₂e / year`, ar: `${toArabicDigits(t)} طن مكافئ/سنة` };
}

export function generateEnergyGreenCert(): Paired {
  return { en: "I-REC retired 50 MWh", ar: "شهادة خضراء متقاعدة ٥٠ م.و.س" };
}

export function generateEnergyInspection(): Paired {
  return pick([
    { en: "Wiring pass — valid 2 years", ar: "ناجح تمديدات — صالح سنتين" },
    { en: "Fail — earth leakage", ar: "راسب — تسريب أرضي" },
  ]);
}

export function generateEnergyConnectionFee(country?: Country): { feeEn: string; feeAr: string; days: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(500, 20000);
  return {
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    days: `${int(3, 30)} working days`,
  };
}

export function generateEnergyDisconnection(): Paired {
  return { en: "Disconnect notice — settle in 7 days", ar: "إشعار فصل — سدد خلال ٧ أيام" };
}

export function generateEnergyReconnection(): Paired {
  return { en: `Reconnect ${todayISO(int(1, 7))} after payment`, ar: `إعادة التوصيل ${toArabicDigits(todayISO(int(1, 7)))} بعد السداد` };
}

export function generateEnergyConsumptionAlert(): Paired {
  const pct = int(10, 80);
  return {
    en: `Usage +${pct}% vs last month`,
    ar: `الاستهلاك +${toArabicDigits(String(pct))}٪ عن الشهر الماضي`,
  };
}

export function generateEnergyPeakHour(): Paired {
  return { en: "Peak 12:00–17:00 — shift loads", ar: "الذروة ١٢:٠٠–١٧:٠٠ — انقل الأحمال" };
}


// ============================================================ wave 25: logistics
// Fleet / warehouse / customs / last-mile. Paired EN ⇄ AR.

export function generateLogisticsShipment(): { tracking: string; status: Paired; eta: string } {
  return {
    tracking: generateTracking(),
    status: pick([{ en: "In transit — Riyadh hub", ar: "بالطريق — مركز الرياض" }, { en: "Out for delivery", ar: "خارج للتوصيل" }, { en: "Held at customs", ar: "محجوز بالجمارك" }]),
    eta: todayISO(int(1, 14)),
  };
}

export function generateLogisticsWarehouse(): { code: string; cityEn: string; cityAr: string; capacity: Paired } {
  const pl = generatePlace();
  return {
    code: `WH-${pl.city.en.slice(0, 3).toUpperCase()}-${String(int(10, 99))}`,
    cityEn: pl.city.en, cityAr: pl.city.ar,
    capacity: { en: `${int(60, 98)}% full`, ar: `ممتلئ ${toArabicDigits(String(int(60, 98)))}٪` },
  };
}

export function generateLogisticsFleetTruck(): { plate: string; driverEn: string; driverAr: string; status: Paired } {
  const p = generatePerson("m");
  return {
    plate: generateLicensePlate(),
    driverEn: p.fullEn, driverAr: p.fullAr,
    status: pick([{ en: "En route", ar: "بالطريق" }, { en: "Loading", ar: "تحميل" }, { en: "Rest break", ar: "راحة" }]),
  };
}

export function generateLogisticsColdChain(): Paired {
  const t = (2 + R() * 6).toFixed(1);
  const ok = Number(t) <= 8;
  return {
    en: `${t}°C — ${ok ? "OK" : "BREACH"}`,
    ar: `${toArabicDigits(t)}°م — ${ok ? "سليم" : "تجاوز"}`,
  };
}

export function generateLogisticsCustomsDuty(country?: Country): { amountEn: string; amountAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(200, 50000);
  return {
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    status: pick([{ en: "Paid — released", ar: "مدفوع — مفرج عنه" }, { en: "Pending inspection", ar: "بانتظار الفحص" }]),
  };
}

export function generateLogisticsLastMile(): { stop: string; window: string; proof: Paired } {
  const stop = int(1, 40);
  return {
    stop: `Stop ${stop}/40`,
    window: `${generateTime24()}–${generateTime24()}`,
    proof: pick([{ en: "OTP verified", ar: "تم التحقق بـOTP" }, { en: "Photo on door", ar: "صورة على الباب" }]),
  };
}

export function generateLogisticsPallet(): { id: string; weight: string; location: string } {
  return {
    id: `PLT-${String(int(10000, 99999))}`,
    weight: `${int(100, 1200)} kg`,
    location: `Aisle ${"ABCDEF"[int(0, 5)]}-${int(1, 60)}`,
  };
}

export function generateLogisticsForklift(): Paired {
  return pick([
    { en: "Forklift 3T — available", ar: "رافعة ٣ طن — متاحة" },
    { en: "Reach truck — in use", ar: "رافعة وصول — مستخدمة" },
  ]);
}

export function generateLogisticsRouteStop(): { seq: string; addressEn: string; addressAr: string; eta: string } {
  const pl = generatePlace();
  return {
    seq: `Stop ${int(1, 25)}`,
    addressEn: pl.addressEn, addressAr: pl.addressAr,
    eta: generateTime24(),
  };
}

export function generateLogisticsDelayReason(): Paired {
  return pick([
    { en: "Sandstorm — +2h", ar: "عاصفة رملية — +٢ ساعة" },
    { en: "Port congestion", ar: "ازدحام الميناء" },
    { en: "Customer reschedule", ar: "إعادة جدولة العميل" },
  ]);
}

export function generateLogisticsProofOfDelivery(): { pod: string; signerEn: string; signerAr: string; time: string } {
  const p = generatePerson();
  return {
    pod: `POD-${String(int(100000, 999999))}`,
    signerEn: p.fullEn, signerAr: p.fullAr,
    time: `${todayISO(0)} ${generateTime24()}`,
  };
}

export function generateLogisticsFreightQuote(country?: Country): { lane: string; amountEn: string; amountAr: string; transit: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(1500, 90000);
  return {
    lane: `JED → RUH`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    transit: `${int(1, 7)} days`,
  };
}

export function generateLogisticsContainerSeal(): { container: string; seal: string; status: Paired } {
  return {
    container: generateContainerNo(),
    seal: `SEAL-${String(int(100000, 999999))}`,
    status: pick([{ en: "Intact", ar: "سليم" }, { en: "Tampered — hold", ar: "متلاعب — احتجاز" }]),
  };
}

export function generateLogisticsPortSlot(): Paired {
  return {
    en: `Jeddah Islamic Port — slot ${todayISO(int(1, 21))}`,
    ar: `ميناء جدة الإسلامي — خانة ${toArabicDigits(todayISO(int(1, 21)))}`,
  };
}

export function generateLogisticsDeliveryAttempt(): Paired {
  return pick([
    { en: "Attempt 1 — no answer", ar: "محاولة ١ — بلا رد" },
    { en: "Attempt 2 — delivered", ar: "محاولة ٢ — تم التوصيل" },
  ]);
}

export function generateLogisticsReturnToOrigin(): { rma: string; reason: Paired } {
  return {
    rma: `RTO-${String(int(10000, 99999))}`,
    reason: pick([{ en: "Wrong address", ar: "عنوان خاطئ" }, { en: "Refused", ar: "مرفوض" }]),
  };
}

export function generateLogisticsKpi(): Paired {
  const ot = (85 + R() * 14).toFixed(1);
  return { en: `OTIF ${ot}%`, ar: `التسليم الكامل بوقته ${toArabicDigits(ot)}٪` };
}

export function generateLogisticsDriverShift(): Paired {
  return {
    en: `Shift ${generateTime24()}–${generateTime24()} — ${int(200, 800)} km`,
    ar: `وردية ${toArabicDigits(generateTime24())}–${toArabicDigits(generateTime24())} — ${toArabicDigits(String(int(200, 800)))} كم`,
  };
}

export function generateLogisticsFuelCard(country?: Country): { card: string; balanceEn: string; balanceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const bal = int(500, 20000);
  return {
    card: `FUEL-${String(int(100000, 999999))}`,
    balanceEn: `${moneyFmt(bal)} ${c.currency}`, balanceAr: moneyAr(bal, c.currency),
  };
}

export function generateLogisticsGatePass(): { pass: string; validTill: string; status: Paired } {
  return {
    pass: `GP-${String(int(10000, 99999))}`,
    validTill: todayISO(int(1, 7)),
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Expired", ar: "منتهي" }]),
  };
}

// ============================================================ wave 25: construction
// Giga-project sites / permits / safety / equipment.

export function generateConstructionSite(): { nameEn: string; nameAr: string; cityEn: string; cityAr: string; phase: Paired } {
  const s = pick([
    { en: "NEOM — The Line Zone 3", ar: "نيوم — ذا لاين منطقة ٣" },
    { en: "Red Sea — resort island", ar: "البحر الأحمر — جزيرة منتجع" },
    { en: "Diriyah Gate", ar: "بوابة الدرعية" },
    { en: "Qiddiya Speedway", ar: "القدية للحلبات" },
  ]);
  const pl = generatePlace();
  return {
    nameEn: s.en, nameAr: s.ar, cityEn: pl.city.en, cityAr: pl.city.ar,
    phase: pick([{ en: "Structure", ar: "هيكل" }, { en: "Finishing", ar: "تشطيب" }]),
  };
}

export function generateConstructionPermit(): { permit: string; typeEn: string; typeAr: string; expiry: string } {
  const t = pick([
    { en: "Excavation", ar: "حفر" },
    { en: "Crane erection", ar: "تركيب رافعة" },
    { en: "Night work", ar: "عمل ليلي" },
  ]);
  return {
    permit: `BLD-${String(int(100000, 999999))}`,
    typeEn: t.en, typeAr: t.ar,
    expiry: todayISO(int(30, 365)),
  };
}

export function generateConstructionCrane(): { id: string; height: string; status: Paired } {
  return {
    id: `TC-${String(int(10, 99))}`,
    height: `${int(30, 120)} m`,
    status: pick([{ en: "Operational", ar: "تشغيلية" }, { en: "Maintenance", ar: "صيانة" }]),
  };
}

export function generateConstructionSafety(): Paired {
  return pick([
    { en: "TBT done — PPE 100%", ar: "تم حديث السلامة — مهمات ١٠٠٪" },
    { en: "Near miss reported", ar: "تم الإبلاغ عن شبه حادث" },
  ]);
}

export function generateConstructionConcrete(): { mix: string; slump: string; pourDate: string } {
  return {
    mix: `C${pick([30, 40, 50])}/20`,
    slump: `${int(75, 180)} mm`,
    pourDate: todayISO(int(0, 14)),
  };
}

export function generateConstructionInspection2(): { report: string; result: Paired } {
  return {
    report: `IR-${String(int(10000, 99999))}`,
    result: pick([{ en: "Pass", ar: "ناجح" }, { en: "Fail — rework", ar: "راسب — إعادة عمل" }]),
  };
}

export function generateConstructionManpower(): Paired {
  const total = int(50, 3000);
  return {
    en: `${total} workers on site`,
    ar: `${toArabicDigits(String(total))} عامل بالموقع`,
  };
}

export function generateConstructionEquipment(): { id: string; typeEn: string; typeAr: string; hours: string } {
  const t = pick([
    { en: "Excavator CAT 320", ar: "حفار كات ٣٢٠" },
    { en: "Tower crane", ar: "رافعة برجية" },
    { en: "Concrete pump", ar: "مضخة خرسانة" },
  ]);
  return {
    id: `EQ-${String(int(100, 999))}`,
    typeEn: t.en, typeAr: t.ar,
    hours: `${int(500, 12000)}h`,
  };
}

export function generateConstructionMaterial(): { materialEn: string; materialAr: string; qty: string; batch: string } {
  return {
    materialEn: pick(["Rebar 12mm", "Cement OPC", "Glass panels"]) as string,
    materialAr: pick(["حديد ١٢مم", "أسمنت عادي", "ألواح زجاج"]) as string,
    qty: `${int(10, 900)} tons`,
    batch: `B-${String(int(1000, 9999))}`,
  };
}

export function generateConstructionProgress(): Paired {
  const pct = int(5, 99);
  return {
    en: `${pct}% complete — ${pick(["ahead", "on track", "behind"]) as string}`,
    ar: `الإنجاز ${toArabicDigits(String(pct))}٪ — ${pick(["متقدم", "حسب الخطة", "متأخر"]) as string}`,
  };
}

export function generateConstructionSnag2(): { id: string; trade: Paired; status: Paired } {
  return {
    id: `SNAG-${String(int(1000, 9999))}`,
    trade: pick([{ en: "MEP", ar: "كهروميكانيكا" }, { en: "Civil", ar: "مدني" }]),
    status: pick([{ en: "Open", ar: "مفتوح" }, { en: "Closed", ar: "مغلق" }]),
  };
}

export function generateConstructionHandover2(): Paired {
  return {
    en: `Section handover ${todayISO(int(7, 90))}`,
    ar: `تسليم جزء ${toArabicDigits(todayISO(int(7, 90)))}`,
  };
}

export function generateConstructionToolbox(): Paired {
  return {
    en: `TBT ${todayISO(0)} — heat stress`,
    ar: `حديث السلامة ${toArabicDigits(todayISO(0))} — إجهاد حراري`,
  };
}

export function generateConstructionHeatIndex(): Paired {
  const t = int(38, 52);
  return {
    en: `${t}°C — ${t >= 45 ? "stop outdoor work" : "hydrate + shade"}`,
    ar: `${toArabicDigits(String(t))}°م — ${t >= 45 ? "أوقف العمل الخارجي" : "ترطيب + ظل"}`,
  };
}

export function generateConstructionSurveyPoint(): { point: string; level: string } {
  return {
    point: `BM-${int(1, 200)}`,
    level: `${(100 + R() * 50).toFixed(2)} m`,
  };
}

export function generateConstructionVariation(): { vo: string; amountEn: string; amountAr: string; status: Paired } {
  const amt = int(10000, 900000);
  return {
    vo: `VO-${String(int(10, 99))}`,
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Pending", ar: "معلق" }]),
  };
}

export function generateConstructionDailyReport(): { date: string; workers: string; equipment: string } {
  return {
    date: todayISO(0),
    workers: `${int(50, 2000)} workers`,
    equipment: `${int(5, 120)} machines`,
  };
}

export function generateConstructionScaffoldTag(): Paired {
  return pick([
    { en: "Green tag — inspected", ar: "بطاقة خضراء — مفحوص" },
    { en: "Red tag — do not use", ar: "بطاقة حمراء — ممنوع الاستخدام" },
  ]);
}

export function generateConstructionLiftPlan(): { lift: string; weight: string; crane: string } {
  return {
    lift: `LIFT-${String(int(100, 999))}`,
    weight: `${(1 + R() * 30).toFixed(1)} t`,
    crane: `TC-${int(10, 99)}`,
  };
}

export function generateConstructionShopDrawing(): { drawing: string; rev: string; status: Paired } {
  return {
    drawing: `SD-${pick(["AR", "ST", "MEP"])}-${int(100, 999)}`,
    rev: `R${int(0, 9)}`,
    status: pick([{ en: "Approved for construction", ar: "معتمد للتنفيذ" }, { en: "Revise + resubmit", ar: "عدّل وأعد التقديم" }]),
  };
}

// ============================================================ wave 25: hospitality
// Guest journey: booking → stay → checkout.

export function generateHospitalityBooking(): { confirmation: string; hotelEn: string; hotelAr: string; nights: string } {
  const h = pick([
    { en: "Four Seasons Riyadh", ar: "فورسيزونز الرياض" },
    { en: "St. Regis Red Sea", ar: "سانت ريجيس البحر الأحمر" },
    { en: "Al Faisaliah", ar: "الفيصلية" },
  ]);
  return {
    confirmation: `HTL-${String(int(100000, 999999))}`,
    hotelEn: h.en, hotelAr: h.ar,
    nights: `${int(1, 14)} nights`,
  };
}

export function generateHospitalityCheckin(): Paired {
  return {
    en: `Check-in 15:00 — early ${pick(["approved", "waitlist"]) as string}`,
    ar: `تسجيل الدخول ١٥:٠٠ — مبكر ${pick(["معتمد", "قائمة انتظار"]) as string}`,
  };
}

export function generateHospitalityRoom(): { room: string; typeEn: string; typeAr: string; viewEn: string; viewAr: string } {
  return {
    room: `${int(100, 2500)}`,
    typeEn: pick(["Deluxe King", "Twin", "Suite"]) as string,
    typeAr: pick(["ديلوكس كينغ", "توأم", "جناح"]) as string,
    viewEn: pick(["City view", "Sea view"]) as string,
    viewAr: pick(["إطلالة مدينة", "إطلالة بحر"]) as string,
  };
}

export function generateHospitalityAmenity(): Paired {
  return pick([
    { en: "Pool + spa + gym", ar: "مسبح + سبا + نادٍ" },
    { en: "Kids club + valet", ar: "نادي أطفال + فاليه" },
  ]);
}

export function generateHospitalityRoomService(): { order: string; itemEn: string; itemAr: string; eta: string } {
  return {
    order: `RS-${String(int(1000, 9999))}`,
    itemEn: pick(["Club sandwich", "Kabsa", "Pasta"]) as string,
    itemAr: pick(["كلوب ساندويش", "كبسة", "باستا"]) as string,
    eta: `${int(10, 45)} min`,
  };
}

export function generateHospitalityConcierge(): Paired {
  return pick([
    { en: "Desert tour booked Friday", ar: "تم حجز جولة صحراوية الجمعة" },
    { en: "Airport transfer 06:30", ar: "توصيل المطار ٠٦:٣٠" },
  ]);
}

export function generateHospitalityHousekeeping(): Paired {
  return pick([
    { en: "Room cleaned — inspected", ar: "تم تنظيف الغرفة — مفتشة" },
    { en: "Do not disturb", ar: "عدم الإزعاج" },
  ]);
}

export function generateHospitalityLaundry(): { bag: string; pieces: string; readyBy: string } {
  return {
    bag: `LND-${int(100, 999)}`,
    pieces: `${int(1, 15)} pcs`,
    readyBy: `${todayISO(1)} 18:00`,
  };
}

export function generateHospitalityMinibar(): Paired {
  const amt = int(20, 300);
  return { en: `Minibar ${moneyFmt(amt)} SAR`, ar: `ميني بار ${moneyAr(amt, "SAR")}` };
}

export function generateHospitalityFolio(country?: Country): { folio: string; totalEn: string; totalAr: string; nights: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(800, 30000);
  return {
    folio: `F-${String(int(10000, 99999))}`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    nights: `${int(1, 10)}n`,
  };
}

export function generateHospitalityCheckout(): Paired {
  return {
    en: `Checkout 12:00 — late till ${pick(["13:00", "14:00"]) as string}`,
    ar: `تسجيل خروج ١٢:٠٠ — متأخر حتى ${pick(["١٣:٠٠", "١٤:٠٠"]) as string}`,
  };
}

export function generateHospitalityLoyaltyStay(): Paired {
  return {
    en: `Gold — ${int(1000, 50000)} pts, suite upgrade`,
    ar: `ذهبي — ${toArabicDigits(String(int(1000, 50000)))} نقطة، ترقية لجناح`,
  };
}

export function generateHospitalityEventBooking(): { hallEn: string; hallAr: string; guests: string; date: string } {
  return {
    hallEn: pick(["Al Faisaliah Ballroom", "Boulevard Hall"]) as string,
    hallAr: pick(["قاعة الفيصلية", "قاعة البوليفارد"]) as string,
    guests: `${int(50, 2000)} guests`,
    date: todayISO(int(14, 200)),
  };
}

export function generateHospitalitySpaSlot(): { treatmentEn: string; treatmentAr: string; slot: string } {
  return {
    treatmentEn: pick(["Massage 60m", "Hammam"]) as string,
    treatmentAr: pick(["مساج ٦٠د", "حمام"]) as string,
    slot: `${todayISO(int(0, 14))} ${generateTime24()}`,
  };
}

export function generateHospitalityAirportPickup(): { flight: string; driverEn: string; driverAr: string; signboard: string } {
  const p = generatePerson("m");
  return {
    flight: `SV${int(100, 999)}`,
    driverEn: p.fullEn, driverAr: p.fullAr,
    signboard: p.last.en.toUpperCase(),
  };
}

export function generateHospitalityGuestFeedback(): Paired {
  return pick([
    { en: "10/10 — spotless suite", ar: "١٠/١٠ — جناح نظيف" },
    { en: "8/10 — slow check-in", ar: "٨/١٠ — تسجيل دخول بطيء" },
  ]);
}

export function generateHospitalityLostFound(): { tag: string; itemEn: string; itemAr: string; status: Paired } {
  return {
    tag: `LF-${int(1000, 9999)}`,
    itemEn: pick(["Charger", "Passport pouch", "Watch"]) as string,
    itemAr: pick(["شاحن", "حافظة جواز", "ساعة"]) as string,
    status: pick([{ en: "Claimed", ar: "تم الاستلام" }, { en: "Stored", ar: "محفوظ" }]),
  };
}

export function generateHospitalityWakeUp(): Paired {
  const t = `0${int(4, 8)}:${pick(["00", "30"])}`;
  return { en: `Wake-up call ${t}`, ar: `منبه إيقاظ ${toArabicDigits(t)}` };
}

export function generateHospitalityNoShow(): Paired {
  return { en: "No-show — first night charged", ar: "عدم حضور — احتساب الليلة الأولى" };
}

export function generateHospitalityUpgradeBid(): Paired {
  const amt = int(200, 2000);
  return { en: `Bid ${moneyFmt(amt)} SAR for suite`, ar: `زاود ${moneyAr(amt, "SAR")} للجناح` };
}

// ============================================================ wave 25: agriculture
// Farms / dates / livestock / irrigation. Paired EN ⇄ AR.

export function generateAgriFarm(): { nameEn: string; nameAr: string; regionEn: string; regionAr: string; area: string } {
  return {
    nameEn: pick(["Al Kharj Farms", "Qassim Oasis", "Al Ahsa Palms"]) as string,
    nameAr: pick(["مزارع الخرج", "واحة القصيم", "نخيل الأحساء"]) as string,
    regionEn: pick(["Riyadh", "Qassim", "Eastern"]) as string,
    regionAr: pick(["الرياض", "القصيم", "الشرقية"]) as string,
    area: `${int(10, 2000)} ha`,
  };
}

export function generateAgriDateHarvest(): { varietyEn: string; varietyAr: string; qty: string; grade: Paired } {
  const v = pick([
    { en: "Sukkari", ar: "سكري" },
    { en: "Khalas", ar: "خلاص" },
    { en: "Ajwa", ar: "عجوة" },
    { en: "Safawi", ar: "صفاوي" },
  ]);
  return {
    varietyEn: v.en, varietyAr: v.ar,
    qty: `${int(1, 200)} tons`,
    grade: pick([{ en: "Premium", ar: "فاخر" }, { en: "Commercial", ar: "تجاري" }]),
  };
}

export function generateAgriCrop(): Paired {
  return pick([
    { en: "Wheat — pivot 7", ar: "قمح — محور ٧" },
    { en: "Alfalfa cut 4", ar: "برسيم — الحشة ٤" },
    { en: "Tomatoes greenhouse", ar: "طماطم بيوت محمية" },
  ]);
}

export function generateAgriLivestock(): { head: string; type: Paired; vet: Paired } {
  return {
    head: `${int(20, 5000)} head`,
    type: pick([{ en: "Naimi sheep", ar: "أغنام نعيمي" }, { en: "Holstein cows", ar: "أبقار هولشتاين" }, { en: "Camels", ar: "إبل" }]),
    vet: pick([{ en: "Vaccinated", ar: "محصنة" }, { en: "Quarantine", ar: "حجر" }]),
  };
}

export function generateAgriIrrigation(): Paired {
  return pick([
    { en: "Drip — 6h, EC 1.2", ar: "تنقيط — ٦ ساعات، ملوحة ١٫٢" },
    { en: "Pivot — 12mm", ar: "محوري — ١٢مم" },
  ]);
}

export function generateAgriSoilTest(): { ph: string; ec: string; status: Paired } {
  return {
    ph: (6 + R() * 2.5).toFixed(1),
    ec: (0.5 + R() * 4).toFixed(1),
    status: pick([{ en: "Suitable", ar: "مناسبة" }, { en: "Needs gypsum", ar: "تحتاج جبس" }]),
  };
}

export function generateAgriWeatherStation(): { temp: string; humidity: string; wind: string } {
  return {
    temp: `${int(25, 50)}°C`,
    humidity: `${int(5, 80)}%`,
    wind: `${int(0, 60)} km/h`,
  };
}

export function generateAgriPesticide(): { product: string; dose: string; phi: string } {
  return {
    product: pick(["Abamectin", "Imidacloprid"]) as string,
    dose: `${(0.5 + R() * 2).toFixed(1)} ml/L`,
    phi: `${pick([3, 7, 14])} days PHI`,
  };
}

export function generateAgriFertilizer(): { product: string; rate: string } {
  return {
    product: pick(["NPK 20-20-20", "Urea 46%"]) as string,
    rate: `${int(50, 400)} kg/ha`,
  };
}

export function generateAgriMilkYield(): Paired {
  const l = (15 + R() * 25).toFixed(1);
  return { en: `${l} L/cow/day`, ar: `${toArabicDigits(l)} لتر/بقرة/يوم` };
}

export function generateAgriHoneyBatch(): { typeEn: string; typeAr: string; kg: string; grade: Paired } {
  return {
    typeEn: pick(["Sidr", "Talh", "Acacia"]) as string,
    typeAr: pick(["سدر", "طلح", "أكاسيا"]) as string,
    kg: `${int(20, 800)} kg`,
    grade: pick([{ en: "Monofloral", ar: "أحادي الزهرة" }, { en: "Blend", ar: "مخلوط" }]),
  };
}

export function generateAgriOliveOil(): Paired {
  const l = int(100, 5000);
  return {
    en: `${l} L extra-virgin, acidity 0.${int(1, 8)}`,
    ar: `${toArabicDigits(String(l))} لتر بكر ممتاز، حموضة ٠٫${toArabicDigits(String(int(1, 8)))}`,
  };
}

export function generateAgriGreenhouse(): { house: string; cropEn: string; cropAr: string; temp: string } {
  return {
    house: `GH-${int(1, 40)}`,
    cropEn: pick(["Cucumber", "Tomato", "Lettuce"]) as string,
    cropAr: pick(["خيار", "طماطم", "خس"]) as string,
    temp: `${int(22, 34)}°C`,
  };
}

export function generateAgriAquaculture(): Paired {
  return {
    en: `Sea bass pond — ${int(5, 80)} tons`,
    ar: `حوض قاروص — ${toArabicDigits(String(int(5, 80)))} طن`,
  };
}

export function generateAgriPoultryBatch(): { batch: string; birds: string; mortality: string } {
  return {
    batch: `BR-${String(int(1000, 9999))}`,
    birds: `${int(5000, 100000).toLocaleString("en-US")}`,
    mortality: `${(0.5 + R() * 4).toFixed(1)}%`,
  };
}

export function generateAgriFeedRation(): Paired {
  return {
    en: `14% protein — ${int(5, 20)} kg/head/day`,
    ar: `بروتين ١٤٪ — ${toArabicDigits(String(int(5, 20)))} كغ/رأس/يوم`,
  };
}

export function generateAgriMarketPrice(): { commodityEn: string; commodityAr: string; priceEn: string; priceAr: string } {
  return {
    commodityEn: pick(["Dates Sukkari 1kg", "Milk 1L", "Eggs 30pcs"]) as string,
    commodityAr: pick(["تمر سكري ١كغ", "حليب ١لتر", "بيض ٣٠ حبة"]) as string,
    priceEn: `${moneyFmt(int(8, 90))} SAR`, priceAr: moneyAr(int(8, 90), "SAR"),
  };
}

export function generateAgriSubsidy(): Paired {
  const amt = int(5000, 200000);
  return {
    en: `Rural support ${moneyFmt(amt)} SAR`,
    ar: `دعم ريف ${moneyAr(amt, "SAR")}`,
  };
}

export function generateAgriDroneSpray(): { drone: string; hectares: string; status: Paired } {
  return {
    drone: `DRN-${int(1, 20)}`,
    hectares: `${int(5, 200)} ha`,
    status: pick([{ en: "Completed", ar: "مكتمل" }, { en: "Wind hold", ar: "توقف للرياح" }]),
  };
}

export function generateAgriWellLevel(): Paired {
  const m = int(50, 400);
  return {
    en: `Well ${m}m — ${m > 250 ? "deep, monitor" : "normal"}`,
    ar: `بئر ${toArabicDigits(String(m))}م — ${m > 250 ? "عميقة، راقب" : "طبيعية"}`,
  };
}


// ============================================================ wave 26: legal
// Contracts / courts / POA / compliance. Paired EN ⇄ AR.

export function generateLegalContract(country?: Country): { no: string; typeEn: string; typeAr: string; valueEn: string; valueAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const t = pick([
    { en: "Service agreement", ar: "عقد خدمات" },
    { en: "NDA", ar: "اتفاقية سرية" },
    { en: "Employment", ar: "عمل" },
  ]);
  const val = int(10000, 900000);
  return {
    no: `CTR-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    typeEn: t.en, typeAr: t.ar,
    valueEn: `${moneyFmt(val)} ${c.currency}`, valueAr: moneyAr(val, c.currency),
    status: pick([{ en: "Signed", ar: "موقع" }, { en: "Draft", ar: "مسودة" }]),
  };
}

export function generateLegalPowerOfAttorney(): { no: string; principalEn: string; principalAr: string; agentEn: string; agentAr: string; scope: Paired } {
  const p1 = generatePerson();
  const p2 = generatePerson();
  return {
    no: `POA-${String(int(100000, 999999))}`,
    principalEn: p1.fullEn, principalAr: p1.fullAr,
    agentEn: p2.fullEn, agentAr: p2.fullAr,
    scope: pick([{ en: "General", ar: "عامة" }, { en: "Real estate sale", ar: "بيع عقار" }]),
  };
}

export function generateLegalCourtHearing(): { caseNo: string; courtEn: string; courtAr: string; date: string; status: Paired } {
  return {
    caseNo: `${int(1000, 9999)}/${new Date().getFullYear()}`,
    courtEn: pick(["General Court Riyadh", "Commercial Court Jeddah"]) as string,
    courtAr: pick(["المحكمة العامة بالرياض", "المحكمة التجارية بجدة"]) as string,
    date: `${todayISO(int(7, 180))} 09:00`,
    status: pick([{ en: "Scheduled", ar: "مجدولة" }, { en: "Adjourned", ar: "مؤجلة" }]),
  };
}

export function generateLegalArbitration(): { case: string; centerEn: string; centerAr: string; status: Paired } {
  return {
    case: `ARB-${String(int(100, 999))}`,
    centerEn: "Saudi Center for Commercial Arbitration", centerAr: "المركز السعودي للتحكيم التجاري",
    status: pick([{ en: "Pleadings", ar: "مذكرات" }, { en: "Award issued", ar: "صدر الحكم" }]),
  };
}

export function generateLegalNotarySlot(): Paired {
  return {
    en: `Notary ${todayISO(int(1, 30))} ${generateTime24()}`,
    ar: `كاتب عدل ${toArabicDigits(todayISO(int(1, 30)))} ${toArabicDigits(generateTime24())}`,
  };
}

export function generateLegalWill(): { no: string; witnesses: string; status: Paired } {
  return {
    no: `WILL-${String(int(10000, 99999))}`,
    witnesses: `${int(2, 4)} witnesses`,
    status: pick([{ en: "Registered", ar: "موثقة" }, { en: "Draft", ar: "مسودة" }]),
  };
}

export function generateLegalTrademark(): { mark: string; class: string; status: Paired } {
  return {
    mark: pick(["Noor", "Sahara", "Ward"]) as string,
    class: `Class ${pick([9, 25, 35, 43])}`,
    status: pick([{ en: "Published", ar: "منشورة" }, { en: "Opposed", ar: "معترض عليها" }]),
  };
}

export function generateLegalLeaseDispute(): Paired {
  return pick([
    { en: "Rent arrears 3 months — Ejar case", ar: "متأخرات ٣ أشهر — قضية إيجار" },
    { en: "Deposit refund — settled", ar: "استرداد تأمين — تمت التسوية" },
  ]);
}

export function generateLegalLaborCase(): { caseNo: string; claimEn: string; claimAr: string; status: Paired } {
  return {
    caseNo: `LAB-${String(int(1000, 9999))}`,
    claimEn: pick(["Unpaid wages", "End of service"]) as string,
    claimAr: pick(["أجور متأخرة", "مكافأة نهاية خدمة"]) as string,
    status: pick([{ en: "Friendly settlement", ar: "تسوية ودية" }, { en: "Referred to court", ar: "محالة للمحكمة" }]),
  };
}

export function generateLegalComplianceCheck(): Paired {
  return pick([
    { en: "Compliant — no gaps", ar: "متوافق — بلا فجوات" },
    { en: "2 gaps — remediate in 30d", ar: "فجوتان — عالج خلال ٣٠ يومًا" },
  ]);
}

export function generateLegalFine(country?: Country): { violationEn: string; violationAr: string; amountEn: string; amountAr: string; due: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(100, 20000);
  return {
    violationEn: pick(["Late filing", "Signage breach"]) as string,
    violationAr: pick(["تأخر تقديم", "مخالفة لوحات"]) as string,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    due: todayISO(int(7, 60)),
  };
}

export function generateLegalAppeal(): { appealNo: string; status: Paired } {
  return {
    appealNo: `APL-${String(int(1000, 9999))}`,
    status: pick([{ en: "Admissible", ar: "مقبول شكلًا" }, { en: "Rejected", ar: "مرفوض" }]),
  };
}

export function generateLegalMediation(): Paired {
  return {
    en: `Mediation ${todayISO(int(7, 60))} — Taradhi`,
    ar: `مصالحة ${toArabicDigits(todayISO(int(7, 60)))} — تراضي`,
  };
}

export function generateLegalTranslation(): { docEn: string; docAr: string; pages: string; priceEn: string; priceAr: string } {
  const price = int(80, 600);
  return {
    docEn: pick(["Contract", "Birth certificate"]) as string,
    docAr: pick(["عقد", "شهادة ميلاد"]) as string,
    pages: `${int(1, 60)} pages`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateLegalRetainer(): { firmEn: string; firmAr: string; hours: string; rateEn: string; rateAr: string } {
  return {
    firmEn: pick(["Al Tamimi & Co", "Khoshaim & Associates"]) as string,
    firmAr: pick(["التميمي ومشاركوه", "خشيم ومشاركوه"]) as string,
    hours: `${int(10, 200)}h`,
    rateEn: `${moneyFmt(int(800, 3000))} SAR/h`, rateAr: `${moneyAr(int(800, 3000), "SAR")}/ساعة`,
  };
}

export function generateLegalOpinion(): Paired {
  return {
    en: "Opinion: low litigation risk",
    ar: "الرأي: مخاطر تقاضٍ منخفضة",
  };
}

export function generateLegalDueDiligence(): Paired {
  return pick([
    { en: "Clean — no liens", ar: "سليم — بلا رهون" },
    { en: "Flag — pending case", ar: "ملاحظة — قضية منظورة" },
  ]);
}

export function generateLegalEscrow(country?: Country): { ref: string; amountEn: string; amountAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(50000, 5000000);
  return {
    ref: `ESC-${String(int(100000, 999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    status: pick([{ en: "Held", ar: "محجوز" }, { en: "Released", ar: "مفرج عنه" }]),
  };
}

export function generateLegalLiability(): Paired {
  return pick([
    { en: "Covered up to 5M SAR", ar: "مغطى حتى ٥ ملايين ر.س" },
    { en: "Excluded — gross negligence", ar: "مستثنى — إهمال جسيم" },
  ]);
}

export function generateLegalStartupPack(): Paired {
  return {
    en: "CR + AoA + Qiwa contract",
    ar: "سجل + عقد تأسيس + عقد قوى",
  };
}

// ============================================================ wave 26: weather
// Riyadh-first conditions / alerts / sea / air quality.

export function generateWeatherNow(): { temp: string; humidity: string; wind: string; condition: Paired } {
  return {
    temp: `${int(18, 48)}°C`,
    humidity: `${int(5, 80)}%`,
    wind: `${int(0, 60)} km/h`,
    condition: pick([
      { en: "Sunny + dust haze", ar: "مشمس + غبار عالق" },
      { en: "Clear night", ar: "صحو ليلًا" },
      { en: "Partly cloudy", ar: "غائم جزئيًا" },
    ]),
  };
}

export function generateWeatherForecast(): { day: string; high: string; low: string; condition: Paired } {
  return {
    day: todayISO(int(1, 7)),
    high: `${int(25, 50)}°C`,
    low: `${int(12, 30)}°C`,
    condition: pick([{ en: "Sunny", ar: "مشمس" }, { en: "Dusty", ar: "مغبر" }]),
  };
}

export function generateWeatherDustAlert(): Paired {
  return pick([
    { en: "Dust storm — visibility 500m", ar: "عاصفة ترابية — رؤية ٥٠٠م" },
    { en: "No alert", ar: "لا تنبيه" },
  ]);
}

export function generateWeatherHeatWarning(): Paired {
  const t = int(42, 52);
  return {
    en: t >= 47 ? `${t}°C — avoid noon work` : `${t}°C — hydrate`,
    ar: t >= 47 ? `${toArabicDigits(String(t))}°م — تجنب عمل الظهيرة` : `${toArabicDigits(String(t))}°م — اشرب ماء`,
  };
}

export function generateWeatherRainChance(): Paired {
  const p = pick([0, 5, 10, 30, 70]);
  return {
    en: `${p}% rain`,
    ar: `احتمال المطر ${toArabicDigits(String(p))}٪`,
  };
}

export function generateWeatherHumidity(): Paired {
  const h = int(5, 95);
  return {
    en: `${h}% RH — ${h > 60 ? "humid (coast)" : "dry (inland)"}`,
    ar: `${toArabicDigits(String(h))}٪ رطوبة — ${h > 60 ? "رطب (ساحل)" : "جاف (داخل)"}`,
  };
}

export function generateWeatherWind(): { speed: string; dir: Paired } {
  return {
    speed: `${int(0, 70)} km/h`,
    dir: pick([{ en: "NW (Shamal)", ar: "شمالية غربية (شمال)" }, { en: "SE", ar: "جنوبية شرقية" }]),
  };
}

export function generateWeatherVisibility(): Paired {
  return pick([
    { en: "10 km — clear", ar: "١٠ كم — صافٍ" },
    { en: "2 km — dust", ar: "٢ كم — غبار" },
    { en: "500 m — fog (dawn)", ar: "٥٠٠م — ضباب (فجرًا)" },
  ]);
}

export function generateWeatherAqi(): { index: string; level: Paired } {
  const aqi = int(20, 300);
  const lvl = aqi < 50 ? "Good" : aqi < 100 ? "Moderate" : "Unhealthy";
  const lvlAr = aqi < 50 ? "جيدة" : aqi < 100 ? "متوسطة" : "غير صحية";
  return {
    index: `AQI ${aqi}`,
    level: { en: lvl, ar: lvlAr },
  };
}

export function generateWeatherUvIndex(): Paired {
  const uv = int(1, 12);
  return {
    en: `UV ${uv} — ${uv >= 8 ? "extreme, avoid 12–3" : "moderate"}`,
    ar: `أشعة ${toArabicDigits(String(uv))} — ${uv >= 8 ? "شديدة، تجنب ١٢–٣" : "متوسطة"}`,
  };
}

export function generateWeatherSunriseSunset(): Paired {
  return {
    en: `Sunrise 05:${pick(["30", "45"]) as string} / Sunset 18:${pick(["10", "40"]) as string}`,
    ar: `شروق ٠٥:${toArabicDigits(pick(["30", "45"]) as string)} / غروب ١٨:${toArabicDigits(pick(["10", "40"]) as string)}`,
  };
}

export function generateWeatherSeaState(): Paired {
  return pick([
    { en: "Red Sea calm 0.5m", ar: "البحر الأحمر هادئ ٠٫٥م" },
    { en: "Gulf choppy 1.5m", ar: "الخليج مضطرب ١٫٥م" },
  ]);
}

export function generateWeatherSandstorm(): Paired {
  return {
    en: `Sandstorm wall ${todayISO(int(0, 3))} — stay indoors`,
    ar: `جدار رملي ${toArabicDigits(todayISO(int(0, 3)))} — ابقَ بالداخل`,
  };
}

export function generateWeatherFog(): Paired {
  return {
    en: "Dawn fog on highways — lights on",
    ar: "ضباب فجرًا على الطرق — أشعل الأنوار",
  };
}

export function generateWeatherWeekly(): Paired {
  return {
    en: `Week ${todayISO(0)}→${todayISO(7)}: hot + dusty weekend`,
    ar: `أسبوع ${toArabicDigits(todayISO(0))}←${toArabicDigits(todayISO(7))}: حار + غبار نهاية الأسبوع`,
  };
}

export function generateWeatherHistorical(): Paired {
  return {
    en: `On this day 2020: ${int(30, 46)}°C`,
    ar: `مثل هذا اليوم ٢٠٢٠: ${toArabicDigits(String(int(30, 46)))}°م`,
  };
}

export function generateWeatherAlertLevel(): Paired {
  return pick([
    { en: "Green — normal", ar: "أخضر — طبيعي" },
    { en: "Amber — be alert", ar: "كهرماني — كن حذرًا" },
    { en: "Red — stay home", ar: "أحمر — ابقَ بالمنزل" },
  ]);
}

export function generateWeatherClothing(): Paired {
  return {
    en: "Thobe + sunglasses + water",
    ar: "ثوب + نظارة + ماء",
  };
}

export function generateWeatherCarWash(): Paired {
  return {
    en: "Wash after dust — 2 days shine",
    ar: "اغسل بعد الغبار — لمعان يومين",
  };
}

export function generateWeatherPrayerDust(): Paired {
  return {
    en: "Dust during Asr — masks on",
    ar: "غبار وقت العصر — البس كمامة",
  };
}

// ============================================================ wave 26: emergency
// 911 / ambulance / civil defense / roadside. Paired EN ⇄ AR.

export function generateEmergencyCall(): { number: string; service: Paired; priority: Paired } {
  return {
    number: pick(["911", "997", "998", "993"]),
    service: pick([
      { en: "Ambulance", ar: "إسعاف" },
      { en: "Civil defense", ar: "دفاع مدني" },
      { en: "Traffic", ar: "مرور" },
    ]),
    priority: pick([{ en: "P1 — immediate", ar: "أولى — فوري" }, { en: "P3 — routine", ar: "ثالثة — عادي" }]),
  };
}

export function generateEmergencyDispatch(): { unit: string; eta: string; status: Paired } {
  return {
    unit: `Unit ${"ABCD"[int(0, 3)]}-${int(10, 99)}`,
    eta: `${int(3, 30)} min`,
    status: pick([{ en: "Dispatched", ar: "تم التوجيه" }, { en: "On scene", ar: "بالموقع" }]),
  };
}

export function generateEmergencyAmbulance(): { plate: string; crew: string; eta: string } {
  return {
    plate: generateLicensePlate(),
    crew: `${int(2, 4)} medics`,
    eta: `${int(4, 25)} min`,
  };
}

export function generateEmergencyFireReport(): { station: string; trucks: string; status: Paired } {
  return {
    station: `Station ${int(1, 20)}`,
    trucks: `${int(1, 6)} trucks`,
    status: pick([{ en: "Contained", ar: "تمت السيطرة" }, { en: "Under control", ar: "تحت السيطرة" }]),
  };
}

export function generateEmergencyPoliceReport(): { reportNo: string; districtEn: string; districtAr: string; status: Paired } {
  const d = generateDistrict();
  return {
    reportNo: `PR-${String(int(100000, 999999))}`,
    districtEn: d.en, districtAr: d.ar,
    status: pick([{ en: "Filed", ar: "مقيد" }, { en: "Under investigation", ar: "تحت التحقيق" }]),
  };
}

export function generateEmergencyHospitalBed(): { hospitalEn: string; hospitalAr: string; available: string; total: string } {
  return {
    hospitalEn: pick(["King Fahad Medical City", "King Saud Medical City"]) as string,
    hospitalAr: pick(["مدينة الملك فهد الطبية", "مدينة الملك سعود الطبية"]) as string,
    available: `${int(0, 120)} free`,
    total: `${int(200, 1200)} total`,
  };
}

export function generateEmergencyBloodRequest(): { group: string; units: string; urgency: Paired } {
  return {
    group: pick(["O-", "O+", "A+", "AB+"]),
    units: `${int(1, 12)} units`,
    urgency: pick([{ en: "Urgent", ar: "عاجل" }, { en: "Scheduled", ar: "مجدول" }]),
  };
}

export function generateEmergencyShelter(): { centerEn: string; centerAr: string; capacity: string; occupied: string } {
  return {
    centerEn: pick(["Riyadh shelter 3", "Jeddah shelter 1"]) as string,
    centerAr: pick(["إيواء الرياض ٣", "إيواء جدة ١"]) as string,
    capacity: `${int(200, 2000)}`,
    occupied: `${int(0, 1500)}`,
  };
}

export function generateEmergencyEvacRoute(): Paired {
  return {
    en: "Evacuate via northern ring — avoid valley roads",
    ar: "أخلِ عبر الدائري الشمالي — تجنب طرق الأودية",
  };
}

export function generateEmergencyDrill(): { typeEn: string; typeAr: string; date: string; siteEn: string; siteAr: string } {
  return {
    typeEn: pick(["Fire drill", "Earthquake drill"]) as string,
    typeAr: pick(["تدريب حريق", "تدريب زلزال"]) as string,
    date: todayISO(int(7, 90)),
    siteEn: pick(["School", "Mall", "Tower"]) as string,
    siteAr: pick(["مدرسة", "مول", "برج"]) as string,
  };
}

export function generateEmergencyCard(): { nameEn: string; nameAr: string; relationEn: string; relationAr: string; phone: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    relationEn: pick(["Father", "Spouse", "Brother"]) as string,
    relationAr: pick(["أب", "زوج/زوجة", "أخ"]) as string,
    phone: generatePhone(pick(COUNTRIES)),
  };
}

export function generateEmergencyFirstAid(): Paired {
  return {
    en: "Kit: bandages + CPR card — call 997",
    ar: "الحقيبة: ضمادات + بطاقة إنعاش — اتصل ٩٩٧",
  };
}

export function generateEmergencyPoisonHotline(): Paired {
  return {
    en: "Poison control 800-249-4444",
    ar: "مكافحة التسمم ٨٠٠-٢٤٩-٤٤٤٤",
  };
}

export function generateEmergencyRoadside(): { ticket: string; service: Paired; eta: string } {
  return {
    ticket: `RS-${String(int(10000, 99999))}`,
    service: pick([{ en: "Flat tire change", ar: "تغيير إطار مثقوب" }, { en: "Tow to nearest exit", ar: "سحب لأقرب مخرج" }]),
    eta: `${int(15, 90)} min`,
  };
}

export function generateEmergencyBlackout(): Paired {
  return pick([
    { en: "Block outage — crew assigned", ar: "انقطاع حي — تم تعيين طاقم" },
    { en: "Restored 22:10", ar: "عاد ٢٢:١٠" },
  ]);
}

export function generateEmergencyFloodWatch(): Paired {
  return {
    en: "Jeddah valleys — avoid crossings after rain",
    ar: "أودية جدة — تجنب العبارات بعد المطر",
  };
}

export function generateEmergencyTremor(): Paired {
  return {
    en: "Light tremor 3.1 — no damage",
    ar: "هزة خفيفة ٣٫١ — بلا أضرار",
  };
}

export function generateEmergencyLostChild(): { alertId: string; areaEn: string; areaAr: string; status: Paired } {
  const pl = generatePlace();
  return {
    alertId: `AMBER-${String(int(1000, 9999))}`,
    areaEn: pl.city.en, areaAr: pl.city.ar,
    status: pick([{ en: "Found — reunited", ar: "وُجد — أعيد لأهله" }, { en: "Searching", ar: "جارٍ البحث" }]),
  };
}

export function generateEmergencyPetRescue(): { caseId: string; animal: Paired; status: Paired } {
  return {
    caseId: `PET-${String(int(1000, 9999))}`,
    animal: pick([{ en: "Cat — rooftop", ar: "قطة — سطح" }, { en: "Dog — highway", ar: "كلب — طريق سريع" }]),
    status: pick([{ en: "Rescued", ar: "تم الإنقاذ" }, { en: "Team dispatched", ar: "تم توجيه الفريق" }]),
  };
}

export function generateEmergencyVolunteerShift(): { orgEn: string; orgAr: string; slot: string; role: Paired } {
  return {
    orgEn: pick(["Ehsan", "Red Crescent"]) as string,
    orgAr: pick(["إحسان", "الهلال الأحمر"]) as string,
    slot: `${todayISO(int(1, 30))} 16:00–20:00`,
    role: pick([{ en: "Food packing", ar: "تغليف طعام" }, { en: "Crowd guidance", ar: "تنظيم حشود" }]),
  };
}

// ============================================================ wave 26: transport
// Metro / bus / ride-hail / Haramain / SAPTCO. Paired EN ⇄ AR.

export function generateTransportMetroLine(): { line: string; color: Paired; status: Paired } {
  const l = pick([
    { line: "Blue Line 1", colorEn: "Blue", colorAr: "أزرق" },
    { line: "Red Line 2", colorEn: "Red", colorAr: "أحمر" },
    { line: "Orange Line 3", colorEn: "Orange", colorAr: "برتقالي" },
  ]);
  return {
    line: l.line,
    color: { en: l.colorEn, ar: l.colorAr },
    status: pick([{ en: "Running", ar: "يعمل" }, { en: "Maintenance window", ar: "نافذة صيانة" }]),
  };
}

export function generateTransportMetroStation(): { stationEn: string; stationAr: string; line: string; exit: string } {
  const s = pick([
    { en: "KAFD", ar: "كافد" },
    { en: "Olaya", ar: "العليا" },
    { en: "STC", ar: "إس تي سي" },
    { en: "Airport T5", ar: "المطار صالة ٥" },
  ]);
  return {
    stationEn: s.en, stationAr: s.ar,
    line: `Line ${int(1, 6)}`,
    exit: `Exit ${int(1, 6)}`,
  };
}

export function generateTransportMetroTicket(country?: Country): { fromEn: string; fromAr: string; toEn: string; toAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const a = pick([{ en: "KAFD", ar: "كافد" }, { en: "Olaya", ar: "العليا" }]);
  let b = pick([{ en: "Airport T5", ar: "المطار صالة ٥" }, { en: "STC", ar: "إس تي سي" }]);
  void a;
  const price = pick([4, 6, 12]);
  return {
    fromEn: "KAFD", fromAr: "كافد",
    toEn: b.en, toAr: b.ar,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTransportMetroCard(country?: Country): { cardNo: string; balanceEn: string; balanceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const bal = int(10, 500);
  return {
    cardNo: `DARB-${String(int(10000000, 99999999))}`,
    balanceEn: `${moneyFmt(bal)} ${c.currency}`, balanceAr: moneyAr(bal, c.currency),
  };
}

export function generateTransportBusRoute(): { route: string; fromEn: string; fromAr: string; toEn: string; toAr: string; frequency: string } {
  return {
    route: `BRT-${String(int(100, 999))}`,
    fromEn: "Riyadh", fromAr: "الرياض",
    toEn: pick(["Al Kharj", "Diriyah"]) as string,
    toAr: pick(["الخرج", "الدرعية"]) as string,
    frequency: `Every ${pick([10, 15, 30])} min`,
  };
}

export function generateTransportBusStop(): Paired {
  return {
    en: `Stop ${int(1, 200)} — shelter + screen`,
    ar: `موقف ${toArabicDigits(String(int(1, 200)))} — مظلة + شاشة`,
  };
}

export function generateTransportRidehail(country?: Country): { trip: string; driverEn: string; driverAr: string; car: string; fareEn: string; fareAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const p = generatePerson("m");
  const car = generateCarMakeModel();
  const fare = int(12, 150);
  return {
    trip: pick(["UberX", "Careem Go", "Bolt"]) as string,
    driverEn: p.fullEn, driverAr: p.fullAr,
    car: `${car.makeEn} ${car.plate}`,
    fareEn: `${moneyFmt(fare)} ${c.currency}`, fareAr: moneyAr(fare, c.currency),
    eta: `${int(2, 20)} min`,
  };
}

export function generateTransportTaxiMeter(country?: Country): { flagfallEn: string; flagfallAr: string; perKmEn: string; perKmAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const km = int(2, 60);
  const total = 6 + km * 2.2;
  return {
    flagfallEn: `${moneyFmt(6)} ${c.currency}`, flagfallAr: moneyAr(6, c.currency),
    perKmEn: `${moneyFmt(2.2)} /km`, perKmAr: `${moneyAr(2.2, c.currency)}/كم`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
  };
}

export function generateTransportHaramainTrain(country?: Country): { pnr: string; fromEn: string; fromAr: string; toEn: string; toAr: string; seat: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = pick([80, 150, 250]);
  return {
    pnr: `HRM-${String(int(100000, 999999))}`,
    fromEn: "Makkah", fromAr: "مكة",
    toEn: "Madinah", toAr: "المدينة",
    seat: `Coach ${int(1, 12)} Seat ${int(1, 60)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTransportSaptcoTrip(): { tripNo: string; fromEn: string; fromAr: string; toEn: string; toAr: string; seat: string } {
  return {
    tripNo: `SAPTCO-${int(100, 999)}`,
    fromEn: "Riyadh", fromAr: "الرياض",
    toEn: pick(["Dammam", "Jeddah"]) as string,
    toAr: pick(["الدمام", "جدة"]) as string,
    seat: `${int(1, 50)}`,
  };
}

export function generateTransportCarpool(country?: Country): { seats: string; fromEn: string; fromAr: string; toEn: string; toAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 120);
  return {
    seats: `${int(1, 4)} seats`,
    fromEn: "Riyadh North", fromAr: "شمال الرياض",
    toEn: "Airport", toAr: "المطار",
    priceEn: `${moneyFmt(price)} ${c.currency}/seat`, priceAr: `${moneyAr(price, c.currency)}/مقعد`,
  };
}

export function generateTransportScooterRental(country?: Country): { scooter: string; minutes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const mins = int(5, 120);
  const price = mins * 1.2;
  return {
    scooter: `SCT-${int(1000, 9999)}`,
    minutes: `${mins} min`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTransportParkingApp(country?: Country): { zone: string; hours: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const h = int(1, 12);
  const fee = h * 6;
  return {
    zone: `Mawqif ${"ABCDE"[int(0, 4)]}-${int(1, 40)}`,
    hours: `${h}h`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateTransportCongestion(): Paired {
  return pick([
    { en: "King Fahd Rd — heavy 18:00", ar: "طريق الملك فهد — مزدحم ١٨:٠٠" },
    { en: "Northern Ring — flowing", ar: "الدائري الشمالي — سالك" },
  ]);
}

export function generateTransportDetour(): Paired {
  return {
    en: "Detour via Prince Mohammed bin Salman Rd",
    ar: "تحويلة عبر طريق الأمير محمد بن سلمان",
  };
}

export function generateTransportRestStop(): Paired {
  return {
    en: "Sasaco S/tests — fuel + mosque + coffee",
    ar: "ساسكو — وقود + مسجد + قهوة",
  };
}

export function generateTransportLuggage(): { tag: string; weight: string; status: Paired } {
  return {
    tag: `TAG-${String(int(100000, 999999))}`,
    weight: `${int(10, 35)} kg`,
    status: pick([{ en: "Loaded", ar: "تم التحميل" }, { en: "Delayed — next train", ar: "متأخر — القطار التالي" }]),
  };
}

export function generateTransportLostTicket(): { ticket: string; itemEn: string; itemAr: string; status: Paired } {
  return {
    ticket: `LT-${int(1000, 9999)}`,
    itemEn: pick(["Backpack", "Laptop"]) as string,
    itemAr: pick(["حقيبة ظهر", "لابتوب"]) as string,
    status: pick([{ en: "Found", ar: "وُجد" }, { en: "Searching", ar: "جارٍ البحث" }]),
  };
}

export function generateTransportMonthlyPass(country?: Country): { pass: string; priceEn: string; priceAr: string; zones: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 400);
  return {
    pass: `PASS-${new Date().getFullYear()}-${String(int(100, 999))}`,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
    zones: "All zones",
  };
}

export function generateTransportStudentDiscount(): Paired {
  return { en: "Students 50% off with card", ar: "الطلاب ٥٠٪ ببطاقة" };
}


// ============================================================ wave 27: worship
// Mosques / Ramadan / Hajj practice / family rites. Paired EN ⇄ AR.

export function generateWorshipMosque(): { nameEn: string; nameAr: string; districtEn: string; districtAr: string; distance: string } {
  const m = pick([
    { en: "King Fahd Grand Mosque", ar: "جامع الملك فهد الكبير" },
    { en: "Al Rajhi Mosque", ar: "جامع الراجحي" },
    { en: "Al Othaim Mosque", ar: "جامع العثيم" },
  ]);
  const d = generateDistrict();
  return {
    nameEn: m.en, nameAr: m.ar,
    districtEn: d.en, districtAr: d.ar,
    distance: `${(0.3 + R() * 8).toFixed(1)} km`,
  };
}

export function generateWorshipIqama(): { prayerEn: string; prayerAr: string; athan: string; gapMin: string } {
  const p = pick([
    { en: "Fajr", ar: "الفجر" },
    { en: "Dhuhr", ar: "الظهر" },
    { en: "Asr", ar: "العصر" },
    { en: "Maghrib", ar: "المغرب" },
    { en: "Isha", ar: "العشاء" },
  ]);
  return {
    prayerEn: p.en, prayerAr: p.ar,
    athan: generateTime24(),
    gapMin: `${pick([10, 15, 20, 25])} min`,
  };
}

export function generateWorshipSermon(): { topicEn: string; topicAr: string; sheikhEn: string; sheikhAr: string; duration: string } {
  const p = generatePerson("m");
  return {
    topicEn: pick(["Mercy in dealings", "Honesty in trade"]) as string,
    topicAr: pick(["الرحمة في التعامل", "الأمانة في التجارة"]) as string,
    sheikhEn: p.fullEn, sheikhAr: p.fullAr,
    duration: `${int(20, 45)} min`,
  };
}

export function generateWorshipRamadanFast(): { suhoor: string; iftar: string; fastingHours: string } {
  return {
    suhoor: `04:${pick(["10", "25", "40"])}`,
    iftar: `18:${pick(["05", "20", "35"])}`,
    fastingHours: `${(13 + R() * 2).toFixed(1)}h`,
  };
}

export function generateWorshipTaraweeh(): { mosqueEn: string; mosqueAr: string; rakahs: string; juz: string } {
  return {
    mosqueEn: pick(["Grand Mosque", "Prophet's Mosque"]) as string,
    mosqueAr: pick(["المسجد الحرام", "المسجد النبوي"]) as string,
    rakahs: `${pick([8, 20])} rakahs`,
    juz: `Juz ${int(1, 30)}`,
  };
}

export function generateWorshipEidPrayer(): { eidEn: string; eidAr: string; musallaEn: string; musallaAr: string; time: string } {
  return {
    eidEn: pick(["Eid Al-Fitr", "Eid Al-Adha"]) as string,
    eidAr: pick(["عيد الفطر", "عيد الأضحى"]) as string,
    musallaEn: pick(["Eid musalla", "Grand mosque"]) as string,
    musallaAr: pick(["مصلى العيد", "الجامع الكبير"]) as string,
    time: `06:${pick(["00", "15", "30"])}`,
  };
}

export function generateWorshipZakatFitr(): { perPersonEn: string; perPersonAr: string; family: string; totalEn: string; totalAr: string } {
  const per = 25;
  const fam = int(1, 10);
  return {
    perPersonEn: `${moneyFmt(per)} SAR`, perPersonAr: moneyAr(per, "SAR"),
    family: `${fam} persons`,
    totalEn: `${moneyFmt(per * fam)} SAR`, totalAr: moneyAr(per * fam, "SAR"),
  };
}

export function generateWorshipUmrahPrep(): Paired {
  return {
    en: "Ihram + Talbiyah + Tawaf 7 + Saay 7",
    ar: "إحرام + تلبية + طواف ٧ + سعي ٧",
  };
}

export function generateWorshipHajjRitual(): Paired {
  return pick([
    { en: "Day 8 Tarwiyah — Mina", ar: "يوم ٨ التروية — منى" },
    { en: "Day 9 Arafat — Wuquf", ar: "يوم ٩ عرفة — الوقوف" },
    { en: "Day 10 Jamarat + Tawaf", ar: "يوم ١٠ جمرات + طواف" },
  ]);
}

export function generateWorshipQuranCircle(): { surahEn: string; surahAr: string; verses: string; schedule: Paired } {
  return {
    surahEn: pick(["Al-Baqarah", "Yusuf", "Al-Kahf"]) as string,
    surahAr: pick(["البقرة", "يوسف", "الكهف"]) as string,
    verses: `1–${int(10, 100)}`,
    schedule: { en: `Tue/Thu ${generateTime24()}`, ar: `ثلاثاء/خميس ${toArabicDigits(generateTime24())}` },
  };
}

export function generateWorshipDonationBox(): Paired {
  return {
    en: `Mosque box ${moneyFmt(int(100, 20000))} SAR this week`,
    ar: `صندوق المسجد ${moneyAr(int(100, 20000), "SAR")} هذا الأسبوع`,
  };
}

export function generateWorshipMosqueVolunteer(): Paired {
  return pick([
    { en: "Arrange shoes + carpets Friday", ar: "ترتيب الأحذية + الفرش الجمعة" },
    { en: "Iftar distribution Maghrib", ar: "توزيع إفطار المغرب" },
  ]);
}

export function generateWorshipFuneralPrayer(): Paired {
  return {
    en: `Janazah after ${pick(["Dhuhr", "Asr", "Isha"]) as string} — Al Rajhi mosque`,
    ar: `صلاة جنازة بعد ${pick(["الظهر", "العصر", "العشاء"]) as string} — جامع الراجحي`,
  };
}

export function generateWorshipNikah(): { officiantEn: string; officiantAr: string; mahrEn: string; mahrAr: string; witnesses: string } {
  const mahr = int(10000, 200000);
  return {
    officiantEn: pick(["Licensed maazoon", "Court judge"]) as string,
    officiantAr: pick(["مأذون معتمد", "قاضي المحكمة"]) as string,
    mahrEn: `${moneyFmt(mahr)} SAR`, mahrAr: moneyAr(mahr, "SAR"),
    witnesses: "2 witnesses",
  };
}

export function generateWorshipNewMuslim(): Paired {
  return {
    en: "Shahada + starter pack (Quran + prayer mat)",
    ar: "شهادة + حقيبة مبتدئ (مصحف + سجادة)",
  };
}

export function generateWorshipCharityIftar(): { meals: string; mosqueEn: string; mosqueAr: string; sponsorEn: string; sponsorAr: string } {
  return {
    meals: `${int(100, 5000)} meals`,
    mosqueEn: "Grand mosque courtyard", mosqueAr: "ساحة الجامع الكبير",
    sponsorEn: pick(["Ehsan", "Local donor"]) as string,
    sponsorAr: pick(["إحسان", "متبرع محلي"]) as string,
  };
}

export function generateWorshipItikaf(): Paired {
  return {
    en: "Itikaf last 10 nights — Grand Mosque",
    ar: "اعتكاف العشر الأواخر — المسجد الحرام",
  };
}

export function generateWorshipQiyamSlot(): Paired {
  return {
    en: `Qiyam 01:${pick(["00", "30"])} — 1 hour`,
    ar: `قيام ٠١:${toArabicDigits(pick(["00", "30"]) as string)} — ساعة`,
  };
}

export function generateWorshipZakatEligible(): Paired {
  return {
    en: "8 categories: poor, needy, collectors…",
    ar: "٨ مصارف: الفقراء، المساكين، العاملون…",
  };
}

export function generateWorshipEidGift(): { amountEn: string; amountAr: string; recipients: string } {
  const amt = int(50, 1000);
  return {
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
    recipients: `${int(2, 20)} kids`,
  };
}

// ============================================================ wave 27: pets
// Profiles / vet / grooming / boarding / travel. Paired EN ⇄ AR.

export function generatePetFullProfile(): { nameEn: string; nameAr: string; typeEn: string; typeAr: string; breedEn: string; breedAr: string; age: string; weight: string } {
  const t = pick([
    { en: "Cat", ar: "قطة", breedsEn: ["Arabian Mau", "Persian"], breedsAr: ["ماو عربي", "فارسي"] },
    { en: "Dog", ar: "كلب", breedsEn: ["Saluki", "Golden Retriever"], breedsAr: ["سلوقي", "جولدن ريتريفر"] },
    { en: "Bird", ar: "طير", breedsEn: ["Falcon", "Parrot"], breedsAr: ["صقر", "ببغاء"] },
  ]);
  const bi = int(0, t.breedsEn.length - 1);
  return {
    nameEn: pick(["Luna", "Simba", "Bella", "Rocky"]) as string,
    nameAr: pick(["لونا", "سيمبا", "بيلا", "روكي"]) as string,
    typeEn: t.en, typeAr: t.ar,
    breedEn: t.breedsEn[bi], breedAr: t.breedsAr[bi],
    age: `${(1 + R() * 12).toFixed(1)}y`,
    weight: `${(2 + R() * 30).toFixed(1)} kg`,
  };
}

export function generatePetBreed(): Paired {
  return pick([
    { en: "Saluki — desert hunter", ar: "سلوقي — صياد الصحراء" },
    { en: "Arabian Mau — local", ar: "ماو عربي — محلي" },
    { en: "Persian — long hair", ar: "فارسي — شعر طويل" },
  ]);
}

export function generatePetVetVisit(country?: Country): { clinicEn: string; clinicAr: string; date: string; vaccineEn: string; vaccineAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 600);
  return {
    clinicEn: pick(["Riyadh Vet Clinic", "Jeddah Pet Care"]) as string,
    clinicAr: pick(["عيادة الرياض البيطرية", "رعاية جدة للحيوانات"]) as string,
    date: todayISO(int(1, 60)),
    vaccineEn: pick(["Rabies", "DHPP", "Tricat"]) as string,
    vaccineAr: pick(["سعار", "خماسي الكلاب", "ثلاثي القطط"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePetVaccineCard(): { petEn: string; petAr: string; vaccineEn: string; vaccineAr: string; due: string } {
  return {
    petEn: pick(["Luna", "Simba"]) as string,
    petAr: pick(["لونا", "سيمبا"]) as string,
    vaccineEn: "Rabies", vaccineAr: "سعار",
    due: todayISO(int(30, 365)),
  };
}

export function generatePetGrooming(country?: Country): { serviceEn: string; serviceAr: string; priceEn: string; priceAr: string; duration: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 400);
  return {
    serviceEn: pick(["Full groom", "Bath + nails"]) as string,
    serviceAr: pick(["حلاقة كاملة", "حمام + أظافر"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    duration: `${int(30, 120)} min`,
  };
}

export function generatePetBoarding(country?: Country): { facilityEn: string; facilityAr: string; nights: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const nights = int(1, 30);
  const per = int(50, 200);
  return {
    facilityEn: pick(["Paw Hotel", "Villa boarding"]) as string,
    facilityAr: pick(["فندق المخالب", "استضافة فيلا"]) as string,
    nights: `${nights}n`,
    priceEn: `${moneyFmt(per * nights)} ${c.currency}`, priceAr: moneyAr(per * nights, c.currency),
  };
}

export function generatePetAdoption(country?: Country): { shelterEn: string; shelterAr: string; feeEn: string; feeAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(0, 800);
  return {
    shelterEn: pick(["Riyadh Shelter", "Jeddah Shelter"]) as string,
    shelterAr: pick(["ملجأ الرياض", "ملجأ جدة"]) as string,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجانًا" : moneyAr(fee, c.currency),
    status: pick([{ en: "Vaccinated + chipped", ar: "مطعم + مشريحة" }, { en: "Needs foster", ar: "يحتاج احتضان" }]),
  };
}

export function generatePetMicrochip(): { chipNo: string; status: Paired } {
  return {
    chipNo: `CHIP-${String(int(100000000000000, 999999999999999)).slice(0, 15)}`,
    status: pick([{ en: "Registered", ar: "مسجلة" }, { en: "Unregistered", ar: "غير مسجلة" }]),
  };
}

export function generatePetPolicy(country?: Country): { policy: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const prem = int(300, 2500);
  return {
    policy: `PET-${String(int(100000, 999999))}`,
    premiumEn: `${moneyFmt(prem)} ${c.currency}/yr`, premiumAr: `${moneyAr(prem, c.currency)}/سنوياً`,
  };
}

export function generatePetFood(country?: Country): { brandEn: string; brandAr: string; kg: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const kg = pick([2, 8, 15]);
  const price = kg * int(15, 40);
  return {
    brandEn: pick(["Royal Canin", "Acana"]) as string,
    brandAr: pick(["رويال كانين", "أكانا"]) as string,
    kg: `${kg} kg`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePetToy(): Paired {
  return pick([
    { en: "Feather wand", ar: "عصا ريش" },
    { en: "Chew bone", ar: "عظمة مضغ" },
  ]);
}

export function generatePetTrainingClass(): Paired {
  return {
    en: `Sit/stay — 4 sessions ${todayISO(int(7, 60))}`,
    ar: `اجلس/اثبت — ٤ حصص ${toArabicDigits(todayISO(int(7, 60)))}`,
  };
}

export function generatePetWalker(country?: Country): { walkerEn: string; walkerAr: string; slots: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const p = generatePerson();
  const price = int(30, 120);
  return {
    walkerEn: p.fullEn, walkerAr: p.fullAr,
    slots: "Morning/evening",
    priceEn: `${moneyFmt(price)} ${c.currency}/walk`, priceAr: `${moneyAr(price, c.currency)}/نزهة`,
  };
}

export function generatePetSitter(): Paired {
  return {
    en: `Home visits 2×/day ${todayISO(0)}→${todayISO(7)}`,
    ar: `زيارات منزلية ٢×/يوم ${toArabicDigits(todayISO(0))}←${toArabicDigits(todayISO(7))}`,
  };
}

export function generatePetLostPoster(): { petEn: string; petAr: string; areaEn: string; areaAr: string; rewardEn: string; rewardAr: string } {
  const d = generateDistrict();
  const reward = int(200, 2000);
  return {
    petEn: "Grey cat, green collar", petAr: "قطة رمادية، طوق أخضر",
    areaEn: d.en, areaAr: d.ar,
    rewardEn: `${moneyFmt(reward)} SAR`, rewardAr: moneyAr(reward, "SAR"),
  };
}

export function generatePetFoundReport(): { reportNo: string; shelterEn: string; shelterAr: string; status: Paired } {
  return {
    reportNo: `PF-${String(int(1000, 9999))}`,
    shelterEn: "Riyadh Shelter", shelterAr: "ملجأ الرياض",
    status: pick([{ en: "Reunited", ar: "أعيد لصاحبه" }, { en: "Held 14 days", ar: "محجوز ١٤ يومًا" }]),
  };
}

export function generatePetTravelCrate(): { size: string; airline: Paired; feeEn: string; feeAr: string } {
  return {
    size: pick(["S 55cm", "M 70cm", "L 90cm"]) as string,
    airline: pick([{ en: "SV — in cabin", ar: "السعودية — بالمقصورة" }, { en: "SV — cargo", ar: "السعودية — شحن" }]),
    feeEn: `${moneyFmt(int(150, 800))} SAR`, feeAr: moneyAr(int(150, 800), "SAR"),
  };
}

export function generatePetHealthScore(): Paired {
  const s = int(7, 10);
  return { en: `${s}/10 — fit`, ar: `${toArabicDigits(String(s))}/١٠ — لائق` };
}

export function generatePetBirthday(): Paired {
  const d = todayISO(int(-365 * 12, 0));
  return { en: `Gotcha day ${d}`, ar: `يوم التبني ${toArabicDigits(d)}` };
}

export function generatePetNameTag(): { name: string; qr: string; phone: string } {
  const p = generatePhone(pick(COUNTRIES));
  return {
    name: pick(["Luna", "Simba"]) as string,
    qr: `QR-${generateHex(8).toUpperCase()}`,
    phone: p,
  };
}

// ============================================================ wave 27: beauty
// Salon / barber / spa day / bridal. Paired EN ⇄ AR.

export function generateBeautySalon(): { nameEn: string; nameAr: string; districtEn: string; districtAr: string; rating: string } {
  const s = pick([
    { en: "Womens Secrets", ar: "أسرار المرأة" },
    { en: "Moudi Salon", ar: "صالون مودي" },
    { en: "Abo Khaled Barber", ar: "حلاق أبو خالد" },
  ]);
  const d = generateDistrict();
  return {
    nameEn: s.en, nameAr: s.ar,
    districtEn: d.en, districtAr: d.ar,
    rating: (3 + R() * 2).toFixed(1),
  };
}

export function generateBeautyService(country?: Country): { serviceEn: string; serviceAr: string; priceEn: string; priceAr: string; duration: string } {
  const c = country ?? pick(COUNTRIES);
  const s = pick([
    { en: "Haircut + blow", ar: "قص + سشوار", price: [60, 250] },
    { en: "Gel nails", ar: "أظافر جل", price: [120, 350] },
    { en: "Moroccan bath", ar: "حمام مغربي", price: [150, 400] },
  ]);
  const price = int(s.price[0], s.price[1]);
  return {
    serviceEn: s.en, serviceAr: s.ar,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    duration: `${int(20, 120)} min`,
  };
}

export function generateBeautyStylist(): { nameEn: string; nameAr: string; specialtyEn: string; specialtyAr: string; rating: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    specialtyEn: pick(["Balayage", "Fades"]) as string,
    specialtyAr: pick(["بالياج", "تدريج"]) as string,
    rating: (3 + R() * 2).toFixed(1),
  };
}

export function generateBeautyAppointment(): { serviceEn: string; serviceAr: string; date: string; slot: string; chair: string } {
  const s = generateBeautyService();
  return {
    serviceEn: s.serviceEn, serviceAr: s.serviceAr,
    date: todayISO(int(0, 30)),
    slot: generateTime24(),
    chair: `Chair ${int(1, 12)}`,
  };
}

export function generateBeautyPackage(country?: Country): { sessions: string; priceEn: string; priceAr: string; validity: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 3000);
  return {
    sessions: `${pick([4, 6, 10])} sessions`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    validity: { en: "6 months", ar: "٦ أشهر" },
  };
}

export function generateBeautyCard(): { tierEn: string; tierAr: string; points: string; expiry: string } {
  return {
    tierEn: pick(["Silver", "Gold"]) as string,
    tierAr: pick(["فضي", "ذهبي"]) as string,
    points: `${int(0, 5000)} pts`,
    expiry: todayISO(int(60, 365)),
  };
}

export function generateBeautyProduct(country?: Country): { brandEn: string; brandAr: string; itemEn: string; itemAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 600);
  return {
    brandEn: pick(["L'Oreal", "K18"]) as string,
    brandAr: pick(["لوريال", "كي ١٨"]) as string,
    itemEn: pick(["Shampoo 500ml", "Hair mask"]) as string,
    itemAr: pick(["شامبو ٥٠٠مل", "ماسك شعر"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBeautyShadeMatch(): Paired {
  return {
    en: `Shade ${pick(["W2", "N4", "C6"])} — warm undertone`,
    ar: `درجة ${pick(["W2", "N4", "C6"])} — دافئة`,
  };
}

export function generateBeautyDye(): Paired {
  return pick([
    { en: "Balayage honey", ar: "بالياج عسلي" },
    { en: "Full black", ar: "أسود كامل" },
  ]);
}

export function generateBeautyNails(): Paired {
  return pick([
    { en: "Gel — almond nude", ar: "جل — لوزي نود" },
    { en: "Acrylic — French", ar: "أكريليك — فرنسي" },
  ]);
}

export function generateBeautyLaserSession(country?: Country): { areaEn: string; areaAr: string; shots: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    areaEn: pick(["Full body", "Face"]) as string,
    areaAr: pick(["جسم كامل", "وجه"]) as string,
    shots: `${int(1000, 9000)} shots`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBeautyFacial(): Paired {
  return pick([
    { en: "Hydra glow 60m", ar: "هيدرا نضارة ٦٠د" },
    { en: "Deep cleanse 45m", ar: "تنظيف عميق ٤٥د" },
  ]);
}

export function generateBeautySpaDay(country?: Country): { packageEn: string; packageAr: string; priceEn: string; priceAr: string; duration: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1500);
  return {
    packageEn: "Day retreat + lunch", packageAr: "يوم استجمام + غداء",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    duration: "4h",
  };
}

export function generateBeautyBarberCut(): Paired {
  return pick([
    { en: "Skin fade + lineup", ar: "تدريج جلد + تحديد" },
    { en: "Classic scissor cut", ar: "قص مقص كلاسيك" },
  ]);
}

export function generateBeautyBeardTrim(): Paired {
  return {
    en: "Beard sculpt + hot towel",
    ar: "تهذيب لحية + منشفة ساخنة",
  };
}

export function generateBeautyHenna(): Paired {
  return {
    en: "Eid henna both hands",
    ar: "حناء العيد لليدين",
  };
}

export function generateBeautyBridalTrial(country?: Country): { trialEn: string; trialAr: string; wedding: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 5000);
  return {
    trialEn: "Trial + lashes", trialAr: "بروفة + رموش",
    wedding: todayISO(int(30, 300)),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBeautyFeedback(): Paired {
  return pick([
    { en: "10/10 — gentle + on time", ar: "١٠/١٠ — لطيفة وبالموعد" },
    { en: "7/10 — rushed blow", ar: "٧/١٠ — سشوار مستعجل" },
  ]);
}

export function generateBeautyLoyaltyOffer(): Paired {
  return { en: "Every 5th visit free", ar: "كل زيارة خامسة مجانًا" };
}

export function generateBeautyNoShowPolicy(): Paired {
  return { en: "No-show — 50% fee", ar: "عدم حضور — رسم ٥٠٪" };
}

// ============================================================ wave 27: charity
// Ehsan / food / orphans / medical / waqf. Paired EN ⇄ AR.

export function generateCharityCampaign(country?: Country): { nameEn: string; nameAr: string; orgEn: string; orgAr: string; goalEn: string; goalAr: string; raisedEn: string; raisedAr: string } {
  const c = country ?? pick(COUNTRIES);
  const goal = int(100000, 5000000);
  const raised = int(10000, goal);
  return {
    nameEn: pick(["Winter warmth", "Back to school"]) as string,
    nameAr: pick(["دفء الشتاء", "العودة للمدارس"]) as string,
    orgEn: "Ehsan", orgAr: "إحسان",
    goalEn: `${moneyFmt(goal)} ${c.currency}`, goalAr: moneyAr(goal, c.currency),
    raisedEn: `${moneyFmt(raised)} ${c.currency}`, raisedAr: moneyAr(raised, c.currency),
  };
}

export function generateCharityEhsanProject(): { projectNo: string; typeEn: string; typeAr: string; targetEn: string; targetAr: string } {
  const target = int(10000, 1000000);
  return {
    projectNo: `EH-${String(int(10000, 99999))}`,
    typeEn: pick(["Fatora", "Zakat"]) as string,
    typeAr: pick(["فواتير", "زكاة"]) as string,
    targetEn: `${moneyFmt(target)} SAR`, targetAr: moneyAr(target, "SAR"),
  };
}

export function generateCharityDonation(country?: Country): { receipt: string; amountEn: string; amountAr: string; method: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10, 50000);
  return {
    receipt: `DN-${String(int(100000, 999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    method: pick([{ en: "Mada", ar: "مدى" }, { en: "Apple Pay", ar: "آبل باي" }]),
  };
}

export function generateCharityFoodBasket(country?: Country): { items: string; families: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  return {
    items: `${int(12, 25)} items`,
    families: `${int(1, 6)} families`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCharityIftarMeal(): { meals: string; mosqueEn: string; mosqueAr: string; sponsorEn: string; sponsorAr: string } {
  return {
    meals: `${int(100, 5000)} meals`,
    mosqueEn: "Neighborhood mosque", mosqueAr: "مسجد الحي",
    sponsorEn: pick(["Ehsan", "Donor"]) as string,
    sponsorAr: pick(["إحسان", "متبرع"]) as string,
  };
}

export function generateCharityOrphanSponsor(country?: Country): { orphanNo: string; monthlyEn: string; monthlyAr: string; duration: Paired } {
  const c = country ?? pick(COUNTRIES);
  const m = int(200, 800);
  return {
    orphanNo: `ORF-${String(int(10000, 99999))}`,
    monthlyEn: `${moneyFmt(m)} ${c.currency}/mo`, monthlyAr: `${moneyAr(m, c.currency)}/شهرياً`,
    duration: { en: "1 year", ar: "سنة" },
  };
}

export function generateCharityBloodDrive(): { locationEn: string; locationAr: string; date: string; slots: string } {
  return {
    locationEn: pick(["Riyadh mall atrium", "Jeddah corniche"]) as string,
    locationAr: pick(["بهو مول الرياض", "كورنيش جدة"]) as string,
    date: todayISO(int(3, 90)),
    slots: `${int(20, 300)} slots`,
  };
}

export function generateCharityVolunteerHours(): { hours: string; orgEn: string; orgAr: string; certificate: Paired } {
  return {
    hours: `${int(2, 200)}h`,
    orgEn: "Ehsan", orgAr: "إحسان",
    certificate: { en: "Issued", ar: "مصدرة" },
  };
}

export function generateCharityClothesBank(): { bag: string; pieces: string; branchEn: string; branchAr: string } {
  return {
    bag: `CB-${int(1000, 9999)}`,
    pieces: `${int(5, 60)} pcs`,
    branchEn: pick(["Riyadh", "Dammam"]) as string,
    branchAr: pick(["الرياض", "الدمام"]) as string,
  };
}

export function generateCharityZakatChannel(): Paired {
  return pick([
    { en: "Via Ehsan — auto calc", ar: "عبر إحسان — حاسبة تلقائية" },
    { en: "Via bank standing order", ar: "عبر أمر بنكي مستديم" },
  ]);
}

export function generateCharityWaqf(country?: Country): { assetEn: string; assetAr: string; yieldEn: string; yieldAr: string; purposeEn: string; purposeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const y = int(50000, 900000);
  return {
    assetEn: pick(["Shop endowment", "Building share"]) as string,
    assetAr: pick(["وقف محل", "حصة عمارة"]) as string,
    yieldEn: `${moneyFmt(y)} ${c.currency}/yr`, yieldAr: `${moneyAr(y, c.currency)}/سنوياً`,
    purposeEn: "Orphans education", purposeAr: "تعليم الأيتام",
  };
}

export function generateCharityWaterSawaqia(): { tanks: string; locationEn: string; locationAr: string; sponsorEn: string; sponsorAr: string } {
  return {
    tanks: `${int(1, 20)} tanks`,
    locationEn: "Makkah road", locationAr: "طريق مكة",
    sponsorEn: "Anonymous", sponsorAr: "فاعل خير",
  };
}

export function generateCharitySchoolBag(country?: Country): { bags: string; grade: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 300);
  return {
    bags: `${int(10, 1000)} bags`,
    grade: { en: "Primary", ar: "ابتدائي" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCharityWinterKit(country?: Country): { blankets: string; jackets: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 700);
  return {
    blankets: `${int(1, 6)} blankets`,
    jackets: `${int(1, 6)} jackets`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCharityEidClothing(country?: Country): { kids: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(100, 800);
  return {
    kids: `${int(1, 8)} kids`,
    amountEn: `${moneyFmt(amt)} ${c.currency}/kid`, amountAr: `${moneyAr(amt, c.currency)}/طفل`,
  };
}

export function generateCharityMedicalAid(country?: Country): { caseNo: string; amountEn: string; amountAr: string; hospitalEn: string; hospitalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(5000, 300000);
  return {
    caseNo: `MED-${String(int(10000, 99999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    hospitalEn: "King Fahad Hospital", hospitalAr: "مستشفى الملك فهد",
  };
}

export function generateCharityDebtRelief(country?: Country): { caseNo: string; amountEn: string; amountAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(2000, 150000);
  return {
    caseNo: `FARAJ-${String(int(1000, 9999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    status: pick([{ en: "Funded", ar: "ممولة" }, { en: "45% funded", ar: "ممولة ٤٥٪" }]),
  };
}

export function generateCharityMosqueBuild(country?: Country): { phaseEn: string; phaseAr: string; raisedEn: string; raisedAr: string; targetEn: string; targetAr: string } {
  const c = country ?? pick(COUNTRIES);
  const target = int(1000000, 9000000);
  const raised = int(100000, target);
  return {
    phaseEn: pick(["Structure", "Finishing"]) as string,
    phaseAr: pick(["هيكل", "تشطيب"]) as string,
    raisedEn: `${moneyFmt(raised)} ${c.currency}`, raisedAr: moneyAr(raised, c.currency),
    targetEn: `${moneyFmt(target)} ${c.currency}`, targetAr: moneyAr(target, c.currency),
  };
}

export function generateCharityThankYou(): Paired {
  return {
    en: "Jazakum Allahu khairan — receipt attached",
    ar: "جزاكم الله خيرًا — الإيصال مرفق",
  };
}

export function generateCharityImpactReport(): { families: string; meals: string; waterLitres: string } {
  return {
    families: `${int(100, 50000).toLocaleString("en-US")}`,
    meals: `${int(1000, 500000).toLocaleString("en-US")}`,
    waterLitres: `${int(10000, 9000000).toLocaleString("en-US")} L`,
  };
}


// ============================================================ wave 28: culture
// Saudi heritage / National Day / AlUla / crafts. Paired EN ⇄ AR.

export function generateCultureFestival(): Paired {
  return pick([
    { en: "Founding Day — Feb 22", ar: "يوم التأسيس — ٢٢ فبراير" },
    { en: "National Day 95 — Sep 23", ar: "اليوم الوطني ٩٥ — ٢٣ سبتمبر" },
    { en: "Camel Festival — Rumah", ar: "مهرجان الإبل — رماح" },
    { en: "Falcon Festival — Malham", ar: "مهرجان الصقور — ملهم" },
  ]);
}

export function generateCultureHeritageSite(): { siteEn: string; siteAr: string; cityEn: string; cityAr: string; ticketEn: string; ticketAr: string } {
  const s = pick([
    { en: "AlUla Hegra", ar: "العلا — الحجر", cityEn: "AlUla", cityAr: "العلا", price: 95 },
    { en: "Diriyah At-Turaif", ar: "الدرعية — الطريف", cityEn: "Diriyah", cityAr: "الدرعية", price: 60 },
    { en: "Jeddah Al-Balad", ar: "جدة البلد", cityEn: "Jeddah", cityAr: "جدة", price: 0 },
  ]);
  return {
    siteEn: s.en, siteAr: s.ar, cityEn: s.cityEn, cityAr: s.cityAr,
    ticketEn: s.price === 0 ? "Free entry" : `${moneyFmt(s.price)} SAR`,
    ticketAr: s.price === 0 ? "دخول مجاني" : moneyAr(s.price, "SAR"),
  };
}

export function generateCultureTraditionalDress(): Paired {
  return pick([
    { en: "Thobe + ghutra + agal", ar: "ثوب + غترة + عقال" },
    { en: "Abaya + niqab", ar: "عباية + نقاب" },
    { en: "Mishlah bisht — wedding", ar: "مِشلح بشت — زواج" },
  ]);
}

export function generateCultureCraft(): { craftEn: string; craftAr: string; priceEn: string; priceAr: string; madeIn: Paired } {
  const c = pick([
    { en: "Sadu weaving", ar: "نسج السدو", price: [200, 1500] },
    { en: "Pottery Qatif", ar: "فخار القطيف", price: [60, 400] },
    { en: "Palm frond basket", ar: "سلة خوص", price: [30, 150] },
  ]);
  const price = int(c.price[0], c.price[1]);
  return {
    craftEn: c.en, craftAr: c.ar,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
    madeIn: { en: "Made in KSA — handmade", ar: "صنع في السعودية — يدوي" },
  };
}

export function generateCultureDishHeritage(): Paired {
  return pick([
    { en: "Kabsa Hassawi + dakous", ar: "كبسة حساوية + دقوس" },
    { en: "Margoog + laban", ar: "مرقوق + لبن" },
    { en: "Jareesh + ghee", ar: "جريش + سمن" },
  ]);
}

export function generateCultureDance(): Paired {
  return pick([
    { en: "Ardah — swords + drums", ar: "عرضة — سيوف + طبول" },
    { en: "Mizmar — Hijazi", ar: "مزمار — حجازي" },
  ]);
}

export function generateCultureMuseumSlot(): { museumEn: string; museumAr: string; slot: string; ticketEn: string; ticketAr: string } {
  const price = pick([0, 25, 50]);
  const mus = pick([
    { en: "National Museum Riyadh", ar: "المتحف الوطني بالرياض" },
    { en: "Ithra", ar: "إثراء" },
  ]);
  return {
    museumEn: mus.en, museumAr: mus.ar,
    slot: `${todayISO(int(1, 60))} 10:00`,
    ticketEn: price === 0 ? "Free" : `${moneyFmt(price)} SAR`,
    ticketAr: price === 0 ? "مجاني" : moneyAr(price, "SAR"),
  };
}

export function generateCulturePoetryNight(): { poetEn: string; poetAr: string; venueEn: string; venueAr: string; date: string } {
  const p = generatePerson("m");
  return {
    poetEn: p.fullEn, poetAr: p.fullAr,
    venueEn: "King Fahd Cultural Centre", venueAr: "مركز الملك فهد الثقافي",
    date: todayISO(int(5, 120)),
  };
}

export function generateCultureCalligraphy(): Paired {
  return {
    en: "Diwani style — name plaque",
    ar: "خط ديواني — لوحة اسم",
  };
}

export function generateCultureNationalSong(): Paired {
  return { en: "Aash Al-Malik — anthem", ar: "عاش الملك — النشيد" };
}

export function generateCultureFlagDay(): Paired {
  return {
    en: `Flag Day Mar 11 ${todayISO(0)} — raise at 08:00`,
    ar: `يوم العلم ١١ مارس ${toArabicDigits(todayISO(0))} — رفع ٠٨:٠٠`,
  };
}

export function generateCultureCamelRace(): { camel: string; trackEn: string; trackAr: string; prizeEn: string; prizeAr: string } {
  const prize = int(50000, 2000000);
  return {
    camel: `Hadad ${int(100, 999)}`,
    trackEn: "Rumah track 8km", trackAr: "ميدان رماح ٨كم",
    prizeEn: `${moneyFmt(prize)} SAR`, prizeAr: moneyAr(prize, "SAR"),
  };
}

export function generateCultureFalconAuction(): { falconEn: string; falconAr: string; bidEn: string; bidAr: string } {
  const bid = int(50000, 1500000);
  const f = pick([
    { en: "Shaheen", ar: "شاهين" },
    { en: "Hur", ar: "حر" },
  ]);
  return {
    falconEn: f.en, falconAr: f.ar,
    bidEn: `${moneyFmt(bid)} SAR`, bidAr: moneyAr(bid, "SAR"),
  };
}

export function generateCultureDateSeason(): Paired {
  return {
    en: "Buraidah dates carnival Aug",
    ar: "كرنفال بريدة للتمور أغسطس",
  };
}

export function generateCultureSouq(): { souqEn: string; souqAr: string; haggle: Paired } {
  const s = pick([
    { en: "Souq Al-Zal", ar: "سوق الزل" },
    { en: "Qaisariya", ar: "القيصرية" },
  ]);
  return {
    souqEn: s.en, souqAr: s.ar,
    haggle: { en: "Start at 60% — settle 80%", ar: "ابدأ بـ٦٠٪ — اتفق ٨٠٪" },
  };
}

export function generateCultureHospitalityRitual(): Paired {
  return {
    en: "Qahwa + dates on arrival",
    ar: "قهوة + تمر عند الوصول",
  };
}

export function generateCultureEidCustom(): Paired {
  return pick([
    { en: "Eidiyah cash envelopes", ar: "عيدية مظاريف نقدية" },
    { en: "Eid breakfast — extended family", ar: "فطور العيد — العائلة الممتدة" },
  ]);
}

export function generateCultureWeddingRitual(): { nights: string; venueEn: string; venueAr: string; guests: string } {
  const v = pick([
    { en: "Hotel ballroom", ar: "قاعة فندق" },
    { en: "Istiraha", ar: "استراحة" },
  ]);
  return {
    nights: `${pick([1, 2, 3])} nights`,
    venueEn: v.en, venueAr: v.ar,
    guests: `${int(100, 1500)} guests`,
  };
}

export function generateCultureHennaNight(): Paired {
  return { en: "Laylat Al-Henna — Thursday", ar: "ليلة الحناء — الخميس" };
}

export function generateCultureFolkTale(): Paired {
  return {
    en: "Tale: Juha and the nail",
    ar: "حكاية: جحا والمسمار",
  };
}

// ============================================================ wave 28: environment
// Green Initiative / recycling / water / air. Paired EN ⇄ AR.

export function generateEnvTreePlanting(): { trees: string; siteEn: string; siteAr: string; survival: Paired } {
  return {
    trees: `${int(10, 10000).toLocaleString("en-US")} trees`,
    siteEn: pick(["Riyadh Green belt", "Jeddah corniche"]) as string,
    siteAr: pick(["حزام الرياض الأخضر", "كورنيش جدة"]) as string,
    survival: { en: `${int(70, 98)}% survival`, ar: `بقاء ${toArabicDigits(String(int(70, 98)))}٪` },
  };
}

export function generateEnvRecyclingPickup(): { materialEn: string; materialAr: string; kg: string; slot: string } {
  return {
    materialEn: pick(["Cardboard", "Plastic", "E-waste"]) as string,
    materialAr: pick(["كرتون", "بلاستيك", "نفايات إلكترونية"]) as string,
    kg: `${int(2, 200)} kg`,
    slot: `${todayISO(int(1, 14))} 10:00–14:00`,
  };
}

export function generateEnvWasteSorting(): Paired {
  return {
    en: "Sort: grey general / blue recycle / brown organic",
    ar: "افرز: رمادي عام / أزرق تدوير / بني عضوي",
  };
}

export function generateEnvWaterSaving(): Paired {
  const pct = int(5, 40);
  return {
    en: `Saved ${pct}% vs last month — aerators fitted`,
    ar: `وفرت ${toArabicDigits(String(pct))}٪ عن الشهر الماضي — مرشدات مركبة`,
  };
}

export function generateEnvAirAction(): Paired {
  return pick([
    { en: "AQI 160 — limit outdoor work", ar: "جودة هواء ١٦٠ — قلل العمل الخارجي" },
    { en: "AQI 45 — normal", ar: "جودة هواء ٤٥ — طبيعي" },
  ]);
}

export function generateEnvBeachCleanup(): { beachEn: string; beachAr: string; volunteers: string; kg: string } {
  return {
    beachEn: pick(["Half Moon Bay", "Obhur"]) as string,
    beachAr: pick(["هاف مون", "أبحر"]) as string,
    volunteers: `${int(10, 500)} volunteers`,
    kg: `${int(50, 5000)} kg collected`,
  };
}

export function generateEnvDesertCleanup(): Paired {
  return {
    en: `Thumamah — ${int(20, 800)} bags`,
    ar: `الثمامة — ${toArabicDigits(String(int(20, 800)))} كيس`,
  };
}

export function generateEnvCompostBin(): Paired {
  return { en: "Home compost — 20L", ar: "كومبوست منزلي — ٢٠لتر" };
}

export function generateEnvSolarHomeCheck(): Paired {
  return {
    en: `Roof ${int(50, 400)} sqm — viable`,
    ar: `سطح ${toArabicDigits(String(int(50, 400)))} م² — مجدٍ`,
  };
}

export function generateEnvEvChargerMap(): Paired {
  return {
    en: `Nearest charger ${round1(0.5 + R() * 12)} km — available`,
    ar: `أقرب شاحن ${toArabicDigits(round1(0.5 + R() * 12))} كم — متاح`,
  };
}

export function generateEnvCarbonOffset(): { tons: string; priceEn: string; priceAr: string } {
  const tons = (1 + R() * 20).toFixed(1);
  const price = Number(tons) * 80;
  return {
    tons: `${tons} t`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateEnvGreenCommute(): Paired {
  return {
    en: `Metro + walk — saved ${(1 + R() * 9).toFixed(1)} kg CO₂`,
    ar: `مترو + مشي — وفرت ${toArabicDigits((1 + R() * 9).toFixed(1))} كغ CO₂`,
  };
}

export function generateEnvPaperlessBill(): Paired {
  return { en: "Paperless — SMS + email only", ar: "بلا ورق — رسائل + بريد فقط" };
}

export function generateEnvRainBarrel(): Paired {
  return { en: "200L barrel — garden use", ar: "برميل ٢٠٠لتر — للحديقة" };
}

export function generateEnvNativePlants(): Paired {
  return pick([
    { en: "Sidra + Ghaf — low water", ar: "سدر + غاف — قليلة الماء" },
    { en: "Bougainvillea — hedge", ar: "جهنمية — سياج" },
  ]);
}

export function generateEnvWildlifeSighting(): Paired {
  return pick([
    { en: "Arabian oryx — reserve", ar: "مهاة عربية — محمية" },
    { en: "Houbara bustard — migratory", ar: "حبارى — مهاجرة" },
  ]);
}

export function generateEnvRangerPatrol(): Paired {
  return {
    en: `Patrol ${todayISO(0)} — no violations`,
    ar: `دورية ${toArabicDigits(todayISO(0))} — بلا مخالفات`,
  };
}

export function generateEnvSchoolGarden(): Paired {
  return {
    en: `School garden — ${int(20, 200)} seedlings`,
    ar: `حديقة مدرسية — ${toArabicDigits(String(int(20, 200)))} شتلة`,
  };
}

export function generateEnvMangrovePlanting(): Paired {
  return {
    en: `Mangroves — ${int(100, 10000)} seedlings Jazan`,
    ar: `مانجروف — ${toArabicDigits(String(int(100, 10000)))} شتلة جازان`,
  };
}

export function generateEnvPlasticFree(): Paired {
  return { en: "Plastic-free July — refill station", ar: "يوليو بلا بلاستيك — محطة تعبئة" };
}

function round1(n: number): string { return (Math.round(n * 10) / 10).toFixed(1); }

// ============================================================ wave 28: freelance
// Contracts / milestones / payouts / ratings. Paired EN ⇄ AR.

export function generateFreelanceGig(): { titleEn: string; titleAr: string; budgetEn: string; budgetAr: string; bids: string } {
  const t = pick([
    { en: "Arabic copywriting 10 pages", ar: "كتابة محتوى عربي ١٠ صفحات" },
    { en: "Logo + brand kit", ar: "شعار + هوية" },
    { en: "Landing page React", ar: "صفحة هبوط رياكت" },
  ]);
  const budget = int(500, 20000);
  return {
    titleEn: t.en, titleAr: t.ar,
    budgetEn: `${moneyFmt(budget)} SAR`, budgetAr: moneyAr(budget, "SAR"),
    bids: `${int(3, 80)} bids`,
  };
}

export function generateFreelanceContract(): { contract: string; clientEn: string; clientAr: string; valueEn: string; valueAr: string; status: Paired } {
  const val = int(1000, 100000);
  return {
    contract: `FL-${String(int(1000, 9999))}`,
    clientEn: pick(["Salla store", "Fintech startup"]) as string,
    clientAr: pick(["متجر سلة", "شركة تقنية مالية ناشئة"]) as string,
    valueEn: `${moneyFmt(val)} SAR`, valueAr: moneyAr(val, "SAR"),
    status: pick([{ en: "Active", ar: "نشط" }, { en: "Paused", ar: "موقوف" }]),
  };
}

export function generateFreelanceMilestone(): { milestone: string; due: string; amountEn: string; amountAr: string; status: Paired } {
  const amt = int(500, 30000);
  return {
    milestone: `M${int(1, 5)} — delivery + review`,
    due: todayISO(int(3, 60)),
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
    status: pick([{ en: "Released", ar: "مفرج عنه" }, { en: "In escrow", ar: "بالضمان" }]),
  };
}

export function generateFreelancePayout(country?: Country): { payout: string; amountEn: string; amountAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(500, 80000);
  return {
    payout: `PO-${String(int(100000, 999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    eta: `${int(1, 5)} working days`,
  };
}

export function generateFreelanceRating(): Paired {
  const r = (3 + R() * 2).toFixed(1);
  return { en: `${r} stars — 120 jobs done`, ar: `${toArabicDigits(r)} نجوم — ١٢٠ عملًا منجزًا` };
}

export function generateFreelanceProposal(): Paired {
  return {
    en: `Proposal: 7 days + 2 revisions ${moneyFmt(int(800, 9000))} SAR`,
    ar: `عرض: ٧ أيام + مراجعتان ${moneyAr(int(800, 9000), "SAR")}`,
  };
}

export function generateFreelancePlatformFee(): Paired {
  const fee = pick([10, 15, 20]);
  return { en: `${fee}% platform fee`, ar: `عمولة المنصة ${toArabicDigits(String(fee))}٪` };
}

export function generateFreelanceClientFeedback(): Paired {
  return pick([
    { en: "Excellent — fast + clean Arabic", ar: "ممتاز — سريع + عربية سليمة" },
    { en: "Late once — quality high", ar: "تأخر مرة — الجودة عالية" },
  ]);
}

export function generateFreelanceDispute(): { case: string; reason: Paired; status: Paired } {
  return {
    case: `DSP-${int(1000, 9999)}`,
    reason: pick([{ en: "Scope creep", ar: "توسع النطاق" }, { en: "Late payment", ar: "تأخر الدفع" }]),
    status: pick([{ en: "Mediation", ar: "وساطة" }, { en: "Resolved split 50/50", ar: "حل مناصفة ٥٠/٥٠" }]),
  };
}

export function generateFreelancePortfolioPiece(): Paired {
  return {
    en: "Portfolio: 12 store launches",
    ar: "الأعمال: إطلاق ١٢ متجرًا",
  };
}

export function generateFreelanceSkillTest(): Paired {
  return {
    en: `Arabic QA test — ${int(70, 100)}%`,
    ar: `اختبار ضمان عربية — ${toArabicDigits(String(int(70, 100)))}٪`,
  };
}

export function generateFreelanceAvailability(): Paired {
  return {
    en: `Available ${todayISO(int(1, 21))} — 20h/week`,
    ar: `متاح ${toArabicDigits(todayISO(int(1, 21)))} — ٢٠ ساعة/أسبوع`,
  };
}

export function generateFreelanceRetainerPack(): { hours: string; priceEn: string; priceAr: string; validity: Paired } {
  const price = int(2000, 20000);
  return {
    hours: `${pick([10, 20, 40])}h/mo`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
    validity: { en: "Rolls 1 month", ar: "تُرحل شهرًا" },
  };
}

export function generateFreelanceReferralBonus(country?: Country): { bonusEn: string; bonusAr: string; friend: string } {
  const c = country ?? pick(COUNTRIES);
  const b = int(100, 1000);
  return {
    bonusEn: `${moneyFmt(b)} ${c.currency}`, bonusAr: moneyAr(b, c.currency),
    friend: generateUsername("sara", "ahmed"),
  };
}

export function generateFreelanceTaxInvoice2(country?: Country): { inv: string; vatEn: string; vatAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const net = int(1000, 50000);
  const vat = Math.round(net * 0.15);
  return {
    inv: `FL-INV-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    vatEn: `${moneyFmt(vat)} ${c.currency}`, vatAr: moneyAr(vat, c.currency),
    totalEn: `${moneyFmt(net + vat)} ${c.currency}`, totalAr: moneyAr(net + vat, c.currency),
  };
}

export function generateFreelanceTimeEntry(): { task: string; hours: string; rateEn: string; rateAr: string } {
  return {
    task: pick(["Design", "Testing", "Copy"]) as string,
    hours: `${(1 + R() * 9).toFixed(1)}h`,
    rateEn: `${moneyFmt(int(50, 400))} SAR/h`, rateAr: `${moneyAr(int(50, 400), "SAR")}/ساعة`,
  };
}

export function generateFreelanceNdaPack(): Paired {
  return { en: "NDA signed — E-sign", ar: "سرية موقعة — توقيع إلكتروني" };
}

export function generateFreelanceOnboardingCall(): Paired {
  return {
    en: `Kickoff ${todayISO(int(1, 14))} 17:00 — 30 min`,
    ar: `اجتماع بدء ${toArabicDigits(todayISO(int(1, 14)))} ١٧:٠٠ — ٣٠ دقيقة`,
  };
}

export function generateFreelanceHandoverDoc(): Paired {
  return { en: "Handover: repo + video + creds", ar: "تسليم: مستودع + فيديو + بيانات" };
}

export function generateFreelanceRepeatClient(): Paired {
  return {
    en: `Repeat ×${int(2, 20)} — 10% loyalty off`,
    ar: `عميل متكرر ×${toArabicDigits(String(int(2, 20)))} — خصم ولاء ١٠٪`,
  };
}

// ============================================================ wave 28: insurance
// Motor / health / travel / takaful + claims. Paired EN ⇄ AR.

export function generateInsuranceMotorQuote(country?: Country): { policy: string; premiumEn: string; premiumAr: string; deductibleEn: string; deductibleAr: string } {
  const c = country ?? pick(COUNTRIES);
  const prem = int(900, 6000);
  const ded = pick([1000, 2000, 3000]);
  return {
    policy: `MOT-${String(int(100000, 999999))}`,
    premiumEn: `${moneyFmt(prem)} ${c.currency}/yr`, premiumAr: `${moneyAr(prem, c.currency)}/سنوياً`,
    deductibleEn: `${moneyFmt(ded)} ${c.currency}`, deductibleAr: moneyAr(ded, c.currency),
  };
}

export function generateInsuranceHealthQuote(country?: Country): { planEn: string; planAr: string; premiumEn: string; premiumAr: string; network: Paired } {
  const c = country ?? pick(COUNTRIES);
  const prem = int(2000, 25000);
  return {
    planEn: pick(["Silver", "Gold", "VIP"]) as string,
    planAr: pick(["فضي", "ذهبي", "كبار الشخصيات"]) as string,
    premiumEn: `${moneyFmt(prem)} ${c.currency}/yr`, premiumAr: `${moneyAr(prem, c.currency)}/سنوياً`,
    network: { en: "120+ hospitals", ar: "١٢٠+ مستشفى" },
  };
}

export function generateInsuranceTravelQuote(country?: Country): { tripEn: string; tripAr: string; days: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const prem = int(60, 900);
  return {
    tripEn: "Schengen 90d", tripAr: "شنجن ٩٠ يومًا",
    days: `${pick([15, 30, 90])} days`,
    premiumEn: `${moneyFmt(prem)} ${c.currency}`, premiumAr: moneyAr(prem, c.currency),
  };
}

export function generateInsuranceLifeQuote(country?: Country): { coverEn: string; coverAr: string; premiumEn: string; premiumAr: string; term: string } {
  const c = country ?? pick(COUNTRIES);
  const cover = int(100, 2000) * 1000;
  return {
    coverEn: `${moneyFmt(cover)} ${c.currency}`, coverAr: moneyAr(cover, c.currency),
    premiumEn: `${moneyFmt(int(100, 1200))} ${c.currency}/mo`, premiumAr: `${moneyAr(int(100, 1200), c.currency)}/شهرياً`,
    term: "20 years",
  };
}

export function generateInsuranceClaimStatus(): { claim: string; status: Paired; payoutEn: string; payoutAr: string } {
  const pay = int(500, 90000);
  return {
    claim: `CLM-${String(int(100000, 999999))}`,
    status: pick([{ en: "Surveyor assigned", ar: "تم تعيين مثمن" }, { en: "Paid", ar: "مدفوعة" }]),
    payoutEn: `${moneyFmt(pay)} SAR`, payoutAr: moneyAr(pay, "SAR"),
  };
}

export function generateInsuranceNoClaimBonus(): Paired {
  const d = pick([10, 20, 30]);
  return { en: `${d}% no-claim discount`, ar: `خصم عدم مطالبة ${toArabicDigits(String(d))}٪` };
}

export function generateInsuranceDeductibleWaiver(): Paired {
  return { en: "Zero deductible add-on", ar: "إضافة صفر تحمل" };
}

export function generateInsuranceRoadsideAddOn(): Paired {
  return { en: "Roadside KSA + GCC", ar: "مساعدة طريق السعودية + الخليج" };
}

export function generateInsuranceTakafulCertificate(): { cert: string; fundEn: string; fundAr: string; status: Paired } {
  return {
    cert: `TKF-${String(int(10000, 99999))}`,
    fundEn: "Participants fund", fundAr: "صندوق المشتركين",
    status: pick([{ en: "Sharia-compliant", ar: "متوافق مع الشريعة" }, { en: "Renewed", ar: "مجددة" }]),
  };
}

export function generateInsuranceRenewalReminder(): Paired {
  return {
    en: `Renews ${todayISO(int(1, 90))} — pay early -5%`,
    ar: `يتجدد ${toArabicDigits(todayISO(int(1, 90)))} — ادفع مبكرًا -٥٪`,
  };
}

export function generateInsurancePolicyComparison(): Paired {
  return {
    en: "3 quotes: cheapest vs widest network",
    ar: "٣ عروض: الأرخص مقابل أوسع شبكة",
  };
}

export function generateInsuranceExclusion(): Paired {
  return pick([
    { en: "Excludes: pre-existing 12mo", ar: "يستثني: أمراض سابقة ١٢ شهرًا" },
    { en: "Excludes: off-road", ar: "يستثني: الطرق الوعرة" },
  ]);
}

export function generateInsuranceClaimDocument(): Paired {
  return {
    en: "Need: police report + invoices",
    ar: "المطلوب: تقرير شرطة + فواتير",
  };
}

export function generateInsuranceSurveyorSlot(): Paired {
  return {
    en: `Surveyor ${todayISO(int(1, 14))} ${generateTime24()}`,
    ar: `المثمن ${toArabicDigits(todayISO(int(1, 14)))} ${toArabicDigits(generateTime24())}`,
  };
}

export function generateInsuranceSalvageTitle(): Paired {
  return { en: "Total loss — salvage retained", ar: "هلاك كلي — احتفاظ بالحطام" };
}

export function generateInsurancePremiumFinance(): { downEn: string; downAr: string; emiEn: string; emiAr: string } {
  return {
    downEn: `${moneyFmt(int(500, 3000))} SAR down`, downAr: `دفعة أولى ${moneyAr(int(500, 3000), "SAR")}`,
    emiEn: `${moneyFmt(int(200, 1200))} SAR × 12`, emiAr: `${moneyAr(int(200, 1200), "SAR")} × ١٢`,
  };
}

export function generateInsuranceFamilyAddOn(): Paired {
  return {
    en: `Add spouse +${moneyFmt(int(800, 3000))} SAR/yr`,
    ar: `أضف الزوج/ة +${moneyAr(int(800, 3000), "SAR")}/سنوياً`,
  };
}

export function generateInsurancePetAddOn2(country?: Country): { rider: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  return {
    rider: "Pet rider",
    premiumEn: `${moneyFmt(int(150, 900))} ${c.currency}/yr`, premiumAr: `${moneyAr(int(150, 900), c.currency)}/سنوياً`,
  };
}

export function generateInsuranceTravelCovid(): Paired {
  return { en: "Includes COVID quarantine cover", ar: "يشمل تغطية حجر كورونا" };
}

export function generateInsuranceClaimAppeal(): Paired {
  return {
    en: "Appeal — re-survey requested",
    ar: "اعتراض — طلب إعادة تثمين",
  };
}


// ============================================================ wave 29: space
// Saudi Space Agency / satellites / ISS. Paired EN ⇄ AR.

export function generateSpaceAgency(): Paired {
  return { en: "Saudi Space Agency", ar: "وكالة الفضاء السعودية" };
}

export function generateSpaceAstronaut(): { nameEn: string; nameAr: string; mission: string; status: Paired } {
  const p = pick([
    { en: "Rayyanah Barnawi", ar: "ريانة برناوي" },
    { en: "Ali AlQarni", ar: "علي القرني" },
  ]);
  return {
    nameEn: p.en, nameAr: p.ar,
    mission: `AX-${int(2, 5)}`,
    status: pick([{ en: "Flown — ISS", ar: "طارت — المحطة الدولية" }, { en: "Training", ar: "تدريب" }]),
  };
}

export function generateSpaceMission(): { mission: string; vehicle: Paired; launchDate: string; status: Paired } {
  return {
    mission: `SSA-${String(int(10, 99))}`,
    vehicle: pick([{ en: "Falcon 9", ar: "فالكون ٩" }, { en: "Soyuz", ar: "سويوز" }]),
    launchDate: todayISO(int(30, 700)),
    status: pick([{ en: "Manifested", ar: "مجدولة" }, { en: "Completed", ar: "مكتملة" }]),
  };
}

export function generateSpaceSatellite(): { name: string; orbit: Paired; purpose: Paired } {
  return {
    name: `SaudiSat-${int(5, 9)}${["A", "B", "C"][int(0, 2)]}`,
    orbit: pick([{ en: "SSO 550km", ar: "شمسية متزامنة ٥٥٠كم" }, { en: "GEO 35,786km", ar: "ثابتة ٣٥٬٧٨٦كم" }]),
    purpose: pick([{ en: "Imaging", ar: "تصوير" }, { en: "Comms", ar: "اتصالات" }]),
  };
}

export function generateSpaceLaunch(): { window: string; siteEn: string; siteAr: string; weather: Paired } {
  const site = pick([
    { en: "KSC LC-39A", ar: "كيب كانافيرال ٣٩A" },
    { en: "Baikonur 31/6", ar: "بايكونور ٣١/٦" },
  ]);
  return {
    window: `${todayISO(int(7, 300))} ${generateTime24()} UTC`,
    siteEn: site.en, siteAr: site.ar,
    weather: pick([{ en: "GO", ar: "مضي" }, { en: "HOLD — winds", ar: "توقف — رياح" }]),
  };
}

export function generateSpaceStationPass(): Paired {
  return {
    en: `ISS pass ${todayISO(int(0, 7))} ${generateTime24()} — 6 min, 42°`,
    ar: `عبور المحطة ${toArabicDigits(todayISO(int(0, 7)))} ${toArabicDigits(generateTime24())} — ٦ دقائق، ٤٢°`,
  };
}

export function generateSpaceSuitCheck(): Paired {
  return pick([
    { en: "Suit pressure nominal", ar: "ضغط البدلة طبيعي" },
    { en: "Visor seal — recheck", ar: "إحكام الخوذة — أعد الفحص" },
  ]);
}

export function generateSpaceExperiment(): { id: string; titleEn: string; titleAr: string; status: Paired } {
  const exp = pick([
    { en: "Protein crystallization", ar: "تبلور البروتين" },
    { en: "Plant growth", ar: "نمو النبات" },
  ]);
  return {
    id: `EXP-${String(int(100, 999))}`,
    titleEn: exp.en, titleAr: exp.ar,
    status: pick([{ en: "On orbit", ar: "بالمدار" }, { en: "Returned — analysis", ar: "عادت — تحليل" }]),
  };
}

export function generateSpaceGroundStation(): { stationEn: string; stationAr: string; passMin: string; signal: Paired } {
  return {
    stationEn: "Riyadh ground station", stationAr: "محطة الرياض الأرضية",
    passMin: `${int(4, 12)} min`,
    signal: { en: `-${int(120, 160)} dBm`, ar: `-${toArabicDigits(String(int(120, 160)))} ديسيبل` },
  };
}

export function generateSpaceDebrisAlert(): Paired {
  return pick([
    { en: "Conjunction 1:5000 — monitor", ar: "اقتران ١:٥٠٠٠ — راقب" },
    { en: "Manoeuvre executed", ar: "تم تنفيذ مناورة" },
  ]);
}

export function generateSpaceSolarWeather(): Paired {
  const kp = int(1, 9);
  const storm = R() < 0.2;
  return {
    en: `Kp ${kp} — ${storm ? "storm" : "quiet"}`,
    ar: `كي بي ${toArabicDigits(String(kp))} — ${storm ? "عاصفة" : "هادئ"}`,
  };
}

export function generateSpaceTelemetry(): { downlink: string; battery: string; temp: string } {
  return {
    downlink: `${(1 + R() * 9).toFixed(1)} Mbps`,
    battery: `${int(60, 100)}%`,
    temp: `${int(-20, 45)}°C`,
  };
}

export function generateSpaceCountdown(): Paired {
  const h = int(1, 72);
  const fueling = R() < 0.5;
  const hold = !fueling && R() < 0.3;
  const enPhase = hold ? "hold" : fueling ? "fueling" : "crew ingress";
  const arPhase = hold ? "توقف" : fueling ? "تزويد" : "دخول الطاقم";
  return {
    en: `T-${h}h — ${enPhase}`,
    ar: `متبق ${toArabicDigits(String(h))} ساعة — ${arPhase}`,
  };
}

export function generateSpaceRecoveryZone(): Paired {
  return {
    en: "Red Sea splashdown zone — NOTAM active",
    ar: "منطقة هبوط البحر الأحمر — تنبيه طيران سارٍ",
  };
}

export function generateSpaceCrewRotation(): Paired {
  return {
    en: `Crew-${int(7, 12)} handover ${todayISO(int(30, 400))}`,
    ar: `تسليم الطاقم ${toArabicDigits(String(int(7, 12)))} ${toArabicDigits(todayISO(int(30, 400)))}`,
  };
}

export function generateSpacePayload(): { mass: string; slot: string; status: Paired } {
  return {
    mass: `${(50 + R() * 900).toFixed(0)} kg`,
    slot: `Slot ${"ABCD"[int(0, 3)]}${int(1, 9)}`,
    status: pick([{ en: "Integrated", ar: "مدمجة" }, { en: "Awaiting test", ar: "بانتظار اختبار" }]),
  };
}

export function generateSpaceOrbit(): Paired {
  return pick([
    { en: "SSO 550km — 97.4°", ar: "شمسية ٥٥٠كم — ٩٧٫٤°" },
    { en: "LEO 400km — ISS", ar: "منخفضة ٤٠٠كم — المحطة" },
  ]);
}

export function generateSpaceFrequency(): Paired {
  return {
    en: `Downlink ${(2 + R() * 6).toFixed(2)} GHz`,
    ar: `وصلة نازلة ${toArabicDigits((2 + R() * 6).toFixed(2))} غيغاهرتز`,
  };
}

export function generateSpaceOutreach(): Paired {
  return {
    en: `School link ${todayISO(int(7, 120))} — 20 min Q&A`,
    ar: `اتصال مدرسي ${toArabicDigits(todayISO(int(7, 120)))} — ٢٠ دقيقة أسئلة`,
  };
}

export function generateSpaceAnalogMission(): Paired {
  const crew = int(4, 8);
  const days = int(7, 30);
  return {
    en: `NEOM analog — crew ${crew}, ${days} days`,
    ar: `محاكاة نيوم — طاقم ${toArabicDigits(String(crew))}, ${toArabicDigits(String(days))} يومًا`,
  };
}

// ============================================================ wave 29: oil & gas
// Upstream / refinery / pipeline / export. Paired EN ⇄ AR.

export function generateOilRig(): { rig: string; fieldEn: string; fieldAr: string; status: Paired } {
  const field = pick([
    { en: "Ghawar", ar: "الغوار" },
    { en: "Shaybah", ar: "شيبة" },
    { en: "Khurais", ar: "خريص" },
  ]);
  return {
    rig: `RIG-${int(10, 99)}`,
    fieldEn: field.en, fieldAr: field.ar,
    status: pick([{ en: "Drilling ahead", ar: "حفر متواصل" }, { en: "Tripping", ar: "تنزيل/سحب" }]),
  };
}

export function generateOilWell(): { well: string; depth: string; rate: string } {
  return {
    well: `GH-${int(1000, 9999)}`,
    depth: `${int(6000, 14000)} ft MD`,
    rate: `${int(500, 9000)} bpd`,
  };
}

export function generateOilBarrelPrice(): { benchmark: string; price: string; change: Paired } {
  const price = 70 + R() * 30;
  const chg = (R() - 0.5) * 4;
  return {
    benchmark: pick(["Arab Light", "Brent"]) as string,
    price: `$${price.toFixed(2)}/bbl`,
    change: { en: `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}`, ar: `${chg >= 0 ? "+" : ""}${toArabicDigits(chg.toFixed(2))}` },
  };
}

export function generateOilRefineryRun(): { unit: string; crude: string; utilization: Paired } {
  return {
    unit: `CDU-${int(1, 4)}`,
    crude: `${int(200, 600)} kbd Arab Light`,
    utilization: { en: `${int(85, 102)}%`, ar: `${toArabicDigits(String(int(85, 102)))}٪` },
  };
}

export function generateOilPipeline(): { line: string; flow: string; pressure: string } {
  return {
    line: pick(["East-West 48in", "QG-1"]) as string,
    flow: `${int(800, 5000)} kbd`,
    pressure: `${int(800, 1400)} psig`,
  };
}

export function generateOilTankFarm(): { tank: string; level: string; product: Paired } {
  return {
    tank: `TK-${int(100, 999)}`,
    level: `${int(10, 95)}%`,
    product: pick([{ en: "Arab Light", ar: "عربي خفيف" }, { en: "Diesel", ar: "ديزل" }]),
  };
}

export function generateOilShipment(): { vesselEn: string; vesselAr: string; cargo: string; destination: Paired } {
  const vessel = pick([
    { en: "VLCC Naveen", ar: "ناقلة نوين" },
    { en: "Bahri Yanbu", ar: "بحري ينبع" },
  ]);
  return {
    vesselEn: vessel.en, vesselAr: vessel.ar,
    cargo: `2M bbl`,
    destination: pick([{ en: "Ras Tanura → Ulsan", ar: "رأس تنورة ← أولسان" }, { en: "Yanbu → Rotterdam", ar: "ينبع ← روتردام" }]),
  };
}

export function generateOilFlare(): Paired {
  return pick([
    { en: "Flare normal — smokeless", ar: "شعلة طبيعية — بلا دخان" },
    { en: "Flare high — investigate", ar: "شعلة مرتفعة — حقق" },
  ]);
}

export function generateOilSafetyDrill2(): Paired {
  return {
    en: `H2S drill ${todayISO(int(7, 90))} — muster point B`,
    ar: `تدريب H2S ${toArabicDigits(todayISO(int(7, 90)))} — نقطة التجمع ب`,
  };
}

export function generateOilPermitToWork(): { permit: string; type: Paired; expiry: string } {
  return {
    permit: `PTW-${String(int(10000, 99999))}`,
    type: pick([{ en: "Hot work", ar: "عمل ساخن" }, { en: "Confined space", ar: "مكان مغلق" }]),
    expiry: `${todayISO(1)} 18:00`,
  };
}

export function generateOilLabAssay(): { sample: string; api: string; sulfur: string } {
  return {
    sample: `S-${String(int(1000, 9999))}`,
    api: `${(28 + R() * 10).toFixed(1)}° API`,
    sulfur: `${(0.5 + R() * 2).toFixed(2)} wt%`,
  };
}

export function generateOilExportTerminal(): Paired {
  return pick([
    { en: "Ras Tanura — berth 3 loading", ar: "رأس تنورة — رصيف ٣ تحميل" },
    { en: "Yanbu — maintenance window", ar: "ينبع — نافذة صيانة" },
  ]);
}

export function generateOilOpecNote(): Paired {
  return {
    en: "Quota steady — no change",
    ar: "الحصة ثابتة — بلا تغيير",
  };
}

export function generateOilFuelQuality(): Paired {
  const d = (0.72 + R() * 0.05).toFixed(3);
  return {
    en: `91 octane — density ${d}`,
    ar: `بنزين ٩١ — كثافة ${toArabicDigits(d)}`,
  };
}

export function generateOilH2SReading(): Paired {
  const ppm = int(0, 120);
  return {
    en: `H2S ${ppm} ppm — ${ppm > 10 ? "mask on" : "normal"}`,
    ar: `كبريتيد ${toArabicDigits(String(ppm))} جزء/مليون — ${ppm > 10 ? "البس القناع" : "طبيعي"}`,
  };
}

export function generateOilWorkover(): Paired {
  const well = int(1000, 9999);
  const days = int(3, 21);
  return {
    en: `Workover rig on GH-${well} — ${days} days`,
    ar: `صيانة بئر GH-${toArabicDigits(String(well))} — ${toArabicDigits(String(days))} يومًا`,
  };
}

export function generateOilShutdown(): Paired {
  const q = pick([1, 2, 3, 4]);
  const days = int(20, 45);
  return {
    en: `Turnaround Q${q} — ${days} days`,
    ar: `عمرة ربع ${toArabicDigits(String(q))} — ${toArabicDigits(String(days))} يومًا`,
  };
}

export function generateOilSpillDrill(): Paired {
  return {
    en: "Boom deployment — Half Moon Bay",
    ar: "نشر حواجز — هاف مون",
  };
}

export function generateOilMeterProving(): Paired {
  return {
    en: `Prover ±0.${int(1, 9)}% — pass`,
    ar: `معايرة ±٠٫${toArabicDigits(String(int(1, 9)))}٪ — ناجح`,
  };
}

export function generateOilShiftLog(): Paired {
  return {
    en: `Night shift — ${int(0, 5)} work orders closed`,
    ar: `وردية ليلية — ${toArabicDigits(String(int(0, 5)))} أوامر مغلقة`,
  };
}

// ============================================================ wave 29: cyber
// SOC / phishing / vulns / pentest. Single-line values.

export function generateCyberAlert(): { id: string; severity: Paired; title: Paired; status: Paired } {
  return {
    id: `ALT-${String(int(10000, 99999))}`,
    severity: pick([{ en: "Critical", ar: "حرجة" }, { en: "High", ar: "عالية" }, { en: "Medium", ar: "متوسطة" }]),
    title: pick([
      { en: "Impossible travel login", ar: "دخول مستحيل جغرافيًا" },
      { en: "Mass file encryption", ar: "تشفير جماعي للملفات" },
    ]),
    status: pick([{ en: "Triaging", ar: "فرز" }, { en: "Contained", ar: "تم الاحتواء" }]),
  };
}

export function generateCyberAlertTitle(): Paired {
  return pick([
    { en: "Impossible travel login", ar: "دخول مستحيل جغرافيًا" },
    { en: "Mass file encryption", ar: "تشفير جماعي للملفات" },
  ]);
}

export function generateCyberPhishing(): { subjectEn: string; subjectAr: string; verdict: Paired } {
  return {
    subjectEn: pick(["Q4 bonus sheet", "Invoice mismatch"]) as string,
    subjectAr: pick(["كشف مكافآت الربع", "عدم تطابق فاتورة"]) as string,
    verdict: pick([{ en: "Phish — blocked", ar: "تصيد — محظور" }, { en: "Clean", ar: "سليم" }]),
  };
}

export function generateCyberFirewallRule(): { rule: string; action: Paired; hits: string } {
  return {
    rule: `deny ${generateIpv4()} → 443`,
    action: pick([{ en: "Deny", ar: "منع" }, { en: "Allow", ar: "سماح" }]),
    hits: `${int(0, 90000).toLocaleString("en-US")}`,
  };
}

export function generateCyberVuln(): { cve: string; cvss: string; asset: string; sla: string } {
  return {
    cve: `CVE-${new Date().getFullYear()}-${int(1000, 99999)}`,
    cvss: (4 + R() * 6).toFixed(1),
    asset: `srv-${pick(["ruh", "jed"])}-${int(10, 99)}`,
    sla: `${pick([7, 14, 30])}d`,
  };
}

export function generateCyberPentestFinding(): { id: string; titleEn: string; titleAr: string; risk: Paired } {
  return {
    id: `PT-${String(int(100, 999))}`,
    titleEn: pick(["Stored XSS in search", "IDOR on invoices"]) as string,
    titleAr: pick(["XSS مخزنة بالبحث", "كسر صلاحية بالفواتير"]) as string,
    risk: pick([{ en: "High", ar: "عالية" }, { en: "Medium", ar: "متوسطة" }]),
  };
}

export function generateCyberSocShift(): Paired {
  return {
    en: `Shift B — ${int(0, 40)} alerts, ${int(0, 5)} escalated`,
    ar: `وردية ب — ${toArabicDigits(String(int(0, 40)))} تنبيهًا، ${toArabicDigits(String(int(0, 5)))} صُعد`,
  };
}

export function generateCyberCase(): { id: string; severity: Paired; status: Paired } {
  return {
    id: `CSIRT-${String(int(1000, 9999))}`,
    severity: generateSeverity(),
    status: pick([{ en: "Open", ar: "مفتوح" }, { en: "Eradicated", ar: "تم الاجتثاث" }]),
  };
}

export function generateCyberThreatIntel(): Paired {
  return {
    en: `Actor TA-${int(100, 999)} reuses loader`,
    ar: `الفاعل TA-${toArabicDigits(String(int(100, 999)))} يعيد استخدام المحمل`,
  };
}

export function generateCyberMalwareHash(): { sha: string; family: Paired; verdict: Paired } {
  return {
    sha: generateHex(64).toUpperCase(),
    family: pick([{ en: "Generic loader", ar: "محمل عام" }, { en: "Ransomware", ar: "فدية" }]),
    verdict: { en: "Malicious", ar: "خبيث" },
  };
}

export function generateCyberPasswordAudit(): Paired {
  const weak = int(0, 30);
  return {
    en: `${weak}% weak — force reset`,
    ar: `${toArabicDigits(String(weak))}٪ ضعيفة — فرض إعادة تعيين`,
  };
}

export function generateCyberMfaChallenge(): Paired {
  return {
    en: `Push to ${generatePhone(pick(COUNTRIES))} — approve 42`,
    ar: `ادفع إلى ${toArabicDigits(generatePhone(pick(COUNTRIES)))} — وافق ٤٢`,
  };
}

export function generateCyberVpnLog(): { user: string; ip: string; result: Paired } {
  return {
    user: generateUsername("sara", "ahmed"),
    ip: generateIpv4(),
    result: pick([{ en: "Success", ar: "نجاح" }, { en: "Denied — no MFA", ar: "مرفوض — بلا تحقق" }]),
  };
}

export function generateCyberBackupVerify(): Paired {
  return pick([
    { en: "Restore test pass — RPO 15m", ar: "اختبار استعادة ناجح — RPO ١٥د" },
    { en: "Backup failed — retry", ar: "فشل النسخ — أعد" },
  ]);
}

export function generateCyberPatchWindow(): Paired {
  return {
    en: `Window Fri 01:00–04:00 — ${int(10, 400)} hosts`,
    ar: `نافذة الجمعة ٠١:٠٠–٠٤:٠٠ — ${toArabicDigits(String(int(10, 400)))} مضيفًا`,
  };
}

export function generateCyberTabletop(): Paired {
  return {
    en: `Ransomware tabletop ${todayISO(int(14, 120))}`,
    ar: `تمرين فدية طاولة ${toArabicDigits(todayISO(int(14, 120)))}`,
  };
}

export function generateCyberBounty(): { report: string; severity: Paired; bountyEn: string; bountyAr: string } {
  const b = int(500, 20000);
  return {
    report: `H1-${int(1000000, 1999999)}`,
    severity: generateSeverity(),
    bountyEn: `$${moneyFmt(b)}`, bountyAr: `${toArabicDigits(moneyFmt(b))} $`,
  };
}

export function generateCyberAwarenessQuiz(): Paired {
  return {
    en: `Quiz ${int(70, 100)}% — ${int(50, 2000)} staff trained`,
    ar: `اختبار ${toArabicDigits(String(int(70, 100)))}٪ — ${toArabicDigits(String(int(50, 2000)))} موظفًا مدربًا`,
  };
}

export function generateCyberHoneypot(): Paired {
  return {
    en: `${int(10, 9000)} hits — 3 scanners blocked`,
    ar: `${toArabicDigits(String(int(10, 9000)))} إصابة — حظر ٣ ماسحات`,
  };
}

export function generateCyberDarkWebMention(): Paired {
  return {
    en: "No mentions — monitoring",
    ar: "لا ذكر — مراقبة",
  };
}

export function generateCyberComplianceControl(): Paired {
  return pick([
    { en: "NCA ECC-1: compliant", ar: "NCA ECC-1: متوافق" },
    { en: "SAMA CF gap — MFA", ar: "فجوة SAMA CF — تحقق متعدد" },
  ]);
}

// ============================================================ wave 29: census
// Households / population / housing. Neutral statistical test data.

export function generateCensusHousehold(): { id: string; size: string; headEn: string; headAr: string } {
  const p = generatePerson();
  return {
    id: `HH-${String(int(100000, 999999))}`,
    size: `${int(1, 12)} persons`,
    headEn: p.fullEn, headAr: p.fullAr,
  };
}

export function generateCensusPopulation(): Paired {
  const total = int(500000, 8000000);
  return {
    en: `${total.toLocaleString("en-US")} persons`,
    ar: `${toArabicDigits(total.toLocaleString("en-US"))} نسمة`,
  };
}

export function generateCensusAgePyramid(): Paired {
  return {
    en: "0–14: 30% / 15–64: 66% / 65+: 4%",
    ar: "٠–١٤: ٣٠٪ / ١٥–٦٤: ٦٦٪ / ٦٥+: ٤٪",
  };
}

export function generateCensusDistrictPop(): { districtEn: string; districtAr: string; pop: string } {
  const d = generateDistrict();
  const pop = int(20000, 400000);
  return {
    districtEn: d.en, districtAr: d.ar,
    pop: pop.toLocaleString("en-US"),
  };
}

export function generateCensusLaborForce(): Paired {
  const rate = (50 + R() * 15).toFixed(1);
  return {
    en: `Participation ${rate}%`,
    ar: `المشاركة ${toArabicDigits(rate)}٪`,
  };
}

export function generateCensusHousingUnit(): Paired {
  return pick([
    { en: "Villa 62%", ar: "فيلا ٦٢٪" },
    { en: "Apartment 30%", ar: "شقة ٣٠٪" },
    { en: "Traditional 8%", ar: "شعبي ٨٪" },
  ]);
}

export function generateCensusMigration(): Paired {
  const net = int(-50000, 300000);
  const sign = net >= 0 ? "+" : "";
  return {
    en: `Net ${sign}${net.toLocaleString("en-US")}`,
    ar: `الصافي ${sign}${toArabicDigits(net.toLocaleString("en-US"))}`,
  };
}

export function generateCensusFertility(): Paired {
  const tfr = (1.5 + R() * 1.5).toFixed(1);
  return {
    en: `TFR ${tfr} births/woman`,
    ar: `معدل الخصوبة ${toArabicDigits(tfr)} مولود/امرأة`,
  };
}

export function generateCensusLifeExpectancy(): Paired {
  const le = (74 + R() * 8).toFixed(1);
  return {
    en: `${le} years`,
    ar: `${toArabicDigits(le)} سنة`,
  };
}

export function generateCensusAccessibilityNeed(): Paired {
  return {
    en: `${int(2, 9)}% need step-free access`,
    ar: `${toArabicDigits(String(int(2, 9)))}٪ يحتاجون وصولًا بلا درجات`,
  };
}

export function generateCensusHouseholdSize(): Paired {
  const avg = (3 + R() * 3).toFixed(1);
  return {
    en: `Avg ${avg} persons`,
    ar: `المتوسط ${toArabicDigits(avg)} أشخاص`,
  };
}

export function generateCensusDwellingType(): Paired {
  return pick([
    { en: "Owned 63%", ar: "ملك ٦٣٪" },
    { en: "Rented 37%", ar: "مستأجر ٣٧٪" },
  ]);
}

export function generateCensusTenure(): Paired {
  return {
    en: `Median stay ${int(2, 15)} years`,
    ar: `متوسط الإقامة ${toArabicDigits(String(int(2, 15)))} سنوات`,
  };
}

export function generateCensusIncomeBand(): Paired {
  return pick([
    { en: "<10k: 35%", ar: "أقل من ١٠ آلاف: ٣٥٪" },
    { en: "10–25k: 40%", ar: "١٠–٢٥ ألف: ٤٠٪" },
    { en: ">25k: 25%", ar: "أكثر من ٢٥ ألف: ٢٥٪" },
  ]);
}

export function generateCensusLanguageAtHome(): Paired {
  return pick([
    { en: "Arabic 88%", ar: "عربية ٨٨٪" },
    { en: "Arabic + English 9%", ar: "عربية + إنجليزية ٩٪" },
    { en: "Other 3%", ar: "أخرى ٣٪" },
  ]);
}

export function generateCensusDigitalAccess(): Paired {
  return {
    en: `${int(90, 100)}% have broadband`,
    ar: `${toArabicDigits(String(int(90, 100)))}٪ لديهم نطاق عريض`,
  };
}

export function generateCensusHouseholdHead(): Paired {
  return pick([
    { en: "Head: father 70%", ar: "الرب: أب ٧٠٪" },
    { en: "Head: mother 12%", ar: "الربة: أم ١٢٪" },
  ]);
}

export function generateCensusDependencyRatio(): Paired {
  const r = (40 + R() * 20).toFixed(0);
  return {
    en: `${r} dependents / 100 working-age`,
    ar: `${toArabicDigits(r)} معالًا / ١٠٠ بسن العمل`,
  };
}

export function generateCensusUrbanRural(): Paired {
  return {
    en: "Urban 84% / Rural 16%",
    ar: "حضر ٨٤٪ / ريف ١٦٪",
  };
}

export function generateCensusNightPopulation(): Paired {
  const n = int(500000, 8000000).toLocaleString("en-US");
  return {
    en: `Night ${n} vs day +12%`,
    ar: `ليلًا ${toArabicDigits(n)} مقابل نهار +١٢٪`,
  };
}


// ============================================================ wave 30: parenting
// Baby / daycare / school pickup / milestones. Paired EN ⇄ AR.

export function generateParentBabyProfile(): { nameEn: string; nameAr: string; dob: string; gender: Paired } {
  const p = generatePerson();
  const g = p.gender === "f" ? { en: "Girl", ar: "بنت" } : { en: "Boy", ar: "ولد" };
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    dob: randomBirthdateISO(0, 5),
    gender: g,
  };
}

export function generateParentMilestone(): Paired {
  return pick([
    { en: "First tooth — lower central", ar: "أول سن — سفلية وسطى" },
    { en: "First steps — 11 months", ar: "أول خطوات — ١١ شهرًا" },
    { en: "First word — baba", ar: "أول كلمة — بابا" },
  ]);
}

export function generateParentImmunization(): { vaccineEn: string; vaccineAr: string; due: string; clinicEn: string; clinicAr: string } {
  return {
    vaccineEn: pick(["MMR dose 1", "DTaP booster"]) as string,
    vaccineAr: pick(["الحصبة والنكاف والحصبة الألمانية جرعة ١", "الدفتيريا والكزاز والسعال الديكي معززة"]) as string,
    due: todayISO(int(7, 120)),
    clinicEn: "Primary care center", clinicAr: "مركز الرعاية الأولية",
  };
}

export function generateParentDaycare(country?: Country): { centerEn: string; centerAr: string; hours: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(800, 3500);
  return {
    centerEn: pick(["Little Steps", "Blue Bird"]) as string,
    centerAr: pick(["خطوات صغيرة", "الطائر الأزرق"]) as string,
    hours: "07:00–16:00",
    feeEn: `${moneyFmt(fee)} ${c.currency}/mo`, feeAr: `${moneyAr(fee, c.currency)}/شهرياً`,
  };
}

export function generateParentSchoolPickup(): { childEn: string; childAr: string; guardianEn: string; guardianAr: string; otp: string } {
  const ch = generatePerson();
  const g = generatePerson();
  return {
    childEn: ch.fullEn, childAr: ch.fullAr,
    guardianEn: g.fullEn, guardianAr: g.fullAr,
    otp: String(int(1000, 9999)),
  };
}

export function generateParentSchoolBus(): { route: string; stopEn: string; stopAr: string; eta: string } {
  return {
    route: `BUS-${int(10, 99)}`,
    stopEn: pick(["Gate 2", "North gate"]) as string,
    stopAr: pick(["بوابة ٢", "البوابة الشمالية"]) as string,
    eta: generateTime24(),
  };
}

export function generateParentLunchbox(): Paired {
  return {
    en: "Nut-free: sandwich + apple + milk",
    ar: "بلا مكسرات: ساندويش + تفاح + حليب",
  };
}

export function generateParentBedtime(): Paired {
  return {
    en: "Lights out 20:30 — story 15 min",
    ar: "إطفاء الأنوار ٢٠:٣٠ — قصة ١٥ دقيقة",
  };
}

export function generateParentScreenTime(): Paired {
  return { en: "2h/day max — kids mode", ar: "ساعتان/يوم كحد أقصى — وضع الأطفال" };
}

export function generateParentPlaydate(): { friendEn: string; friendAr: string; date: string; venueEn: string; venueAr: string } {
  const f = generatePerson();
  return {
    friendEn: f.fullEn, friendAr: f.fullAr,
    date: todayISO(int(1, 30)),
    venueEn: pick(["Home", "Park"]) as string,
    venueAr: pick(["المنزل", "حديقة"]) as string,
  };
}

export function generateParentGrowthChart(): { height: string; weight: string; percentile: string } {
  return {
    height: `${(50 + R() * 120).toFixed(0)} cm`,
    weight: `${(3 + R() * 40).toFixed(1)} kg`,
    percentile: `P${pick([25, 50, 75, 90])}`,
  };
}

export function generateParentTeething(): Paired {
  return { en: "Teething gel + cold ring", ar: "جل تسنين + عضاضة باردة" };
}

export function generateParentPottyTraining(): Paired {
  return { en: "Day 3 — sticker chart", ar: "اليوم ٣ — جدول ملصقات" };
}

export function generateParentTeacherNote(): Paired {
  return pick([
    { en: "Great sharing today", ar: "مشاركة رائعة اليوم" },
    { en: "Practice letters ب ت", ar: "تدرب على الحروف ب ت" },
  ]);
}

export function generateParentAllowance(country?: Country): { amountEn: string; amountAr: string; choreEn: string; choreAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10, 200);
  return {
    amountEn: `${moneyFmt(amt)} ${c.currency}/week`, amountAr: `${moneyAr(amt, c.currency)}/أسبوعياً`,
    choreEn: pick(["Tidy room", "Water plants"]) as string,
    choreAr: pick(["ترتيب الغرفة", "سقي النباتات"]) as string,
  };
}

export function generateParentPickupAuth(): { authorizedEn: string; authorizedAr: string; relationEn: string; relationAr: string; idLast4: string } {
  const p = generatePerson();
  return {
    authorizedEn: p.fullEn, authorizedAr: p.fullAr,
    relationEn: pick(["Aunt", "Driver"]) as string,
    relationAr: pick(["عمة", "سائق"]) as string,
    idLast4: String(int(1000, 9999)),
  };
}

export function generateParentAllergyPlan(): { allergenEn: string; allergenAr: string; action: Paired; epiPen: Paired } {
  return {
    allergenEn: "Peanuts", allergenAr: "فول سوداني",
    action: { en: "Call 997 + antihistamine", ar: "اتصل ٩٩٧ + مضاد هستامين" },
    epiPen: { en: "EpiPen in bag", ar: "قلم إبينفرين بالحقيبة" },
  };
}

export function generateParentSleepover(): { hostEn: string; hostAr: string; date: string; pickup: string } {
  const h = generatePerson();
  return {
    hostEn: h.fullEn, hostAr: h.fullAr,
    date: todayISO(int(1, 60)),
    pickup: "10:00",
  };
}

export function generateParentBirthdayParty(): { themeEn: string; themeAr: string; guests: string; venueEn: string; venueAr: string } {
  return {
    themeEn: pick(["Dinosaurs", "Space"]) as string,
    themeAr: pick(["ديناصورات", "فضاء"]) as string,
    guests: `${int(5, 30)} kids`,
    venueEn: pick(["Home yard", "Play hall"]) as string,
    venueAr: pick(["فناء المنزل", "صالة لعب"]) as string,
  };
}

export function generateParentLostTooth(): Paired {
  return {
    en: `Tooth ${int(1, 20)} out — fairy ${moneyFmt(10)} SAR`,
    ar: `السن ${toArabicDigits(String(int(1, 20)))} سقطت — الجنية ${moneyAr(10, "SAR")}`,
  };
}

// ============================================================ wave 30: senior care
// Home nurse / meds / safety / companionship. Paired EN ⇄ AR.

export function generateSeniorProfile(): { nameEn: string; nameAr: string; age: string; conditions: Paired; caregiverEn: string; caregiverAr: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    age: `${int(65, 98)}`,
    conditions: pick([{ en: "Hypertension", ar: "ضغط" }, { en: "Diabetes T2", ar: "سكري نوع ٢" }, { en: "None major", ar: "لا أمراض كبرى" }]),
    caregiverEn: generatePerson().fullEn, caregiverAr: generatePerson().fullAr,
  };
}

export function generateSeniorHomeVisit(): { nurseEn: string; nurseAr: string; date: string; vitals: Paired } {
  const n = generatePerson();
  return {
    nurseEn: n.fullEn, nurseAr: n.fullAr,
    date: `${todayISO(int(1, 30))} 10:00`,
    vitals: { en: `BP ${int(110, 160)}/${int(60, 100)}, sugar ${int(90, 220)}`, ar: `ضغط ${toArabicDigits(`${int(110, 160)}/${int(60, 100)}`)}، سكر ${toArabicDigits(String(int(90, 220)))}` },
  };
}

export function generateSeniorMedication(): { drugEn: string; drugAr: string; dose: string; schedule: Paired } {
  return {
    drugEn: pick(["Amlodipine 5mg", "Metformin 500mg"]) as string,
    drugAr: pick(["أملوديبين ٥ملغ", "ميتفورمين ٥٠٠ملغ"]) as string,
    dose: "1 tab",
    schedule: { en: "Morning + evening", ar: "صباحًا + مساءً" },
  };
}

export function generateSeniorClinicVisit(): { specialtyEn: string; specialtyAr: string; date: string; transport: Paired } {
  return {
    specialtyEn: pick(["Cardiology", "Orthopedics"]) as string,
    specialtyAr: pick(["قلبية", "عظام"]) as string,
    date: todayISO(int(3, 90)),
    transport: { en: "Family car + wheelchair", ar: "سيارة العائلة + كرسي متحرك" },
  };
}

export function generateSeniorPhysio(): { session: string; goal: Paired; progress: Paired } {
  return {
    session: `Session ${int(1, 24)}`,
    goal: { en: "Walk 200m unaided", ar: "المشي ٢٠٠م بلا مساعدة" },
    progress: { en: `${int(10, 100)}%`, ar: `${toArabicDigits(String(int(10, 100)))}٪` },
  };
}

export function generateSeniorMealPlan(): Paired {
  return { en: "Soft diet: soup + mashed + yogurt", ar: "طعام لين: شوربة + مهروس + زبادي" };
}

export function generateSeniorFallRisk(): Paired {
  return pick([
    { en: "Moderate — rails + night light", ar: "متوسط — مقابض + إضاءة ليلية" },
    { en: "Low — rugs removed", ar: "منخفض — أُزيلت السجاجيد" },
  ]);
}

export function generateSeniorWalkerAid(): { aidEn: string; aidAr: string; fitted: string; status: Paired } {
  return {
    aidEn: pick(["4-wheel walker", "Cane"]) as string,
    aidAr: pick(["مشاية ٤ عجلات", "عكاز"]) as string,
    fitted: todayISO(int(-90, 0)),
    status: pick([{ en: "Fitted", ar: "مضبوطة" }, { en: "Needs adjustment", ar: "تحتاج ضبطًا" }]),
  };
}

export function generateSeniorHomeSafety(): Paired {
  return { en: "Grab bars + non-slip + kettle tipper", ar: "مقابض + مانع انزلاق + غلاية آمنة" };
}

export function generateSeniorCompanionVisit(): { volunteerEn: string; volunteerAr: string; hours: string; activity: Paired } {
  const v = generatePerson();
  return {
    volunteerEn: v.fullEn, volunteerAr: v.fullAr,
    hours: `${int(1, 6)}h`,
    activity: pick([{ en: "Quran reading", ar: "قراءة قرآن" }, { en: "Walk in garden", ar: "مشي بالحديقة" }]),
  };
}

export function generateSeniorDayCenter(): { centerEn: string; centerAr: string; slot: string; transport: Paired } {
  return {
    centerEn: "Day care center", centerAr: "مركز رعاية نهارية",
    slot: `${todayISO(int(1, 30))} 08:00–15:00`,
    transport: { en: "Bus pickup 07:30", ar: "باص ٠٧:٣٠" },
  };
}

export function generateSeniorPensionPay(country?: Country): { amountEn: string; amountAr: string; date: string; bankEn: string; bankAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(2000, 12000);
  return {
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    date: `25/${todayISO(0).slice(0, 7)}`,
    bankEn: "Al Rajhi", bankAr: "الراجحي",
  };
}

export function generateSeniorHealthClaim(): { claim: string; status: Paired; amountEn: string; amountAr: string } {
  const amt = int(200, 20000);
  return {
    claim: `CLM-${String(int(100000, 999999))}`,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Needs report", ar: "يحتاج تقريرًا" }]),
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
  };
}

export function generateSeniorTransportRide(country?: Country): { fromEn: string; fromAr: string; toEn: string; toAr: string; escort: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(25, 150);
  return {
    fromEn: "Home", fromAr: "المنزل",
    toEn: "Hospital", toAr: "المستشفى",
    escort: { en: "Nurse rides along", ar: "ممرضة مرافقة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateSeniorGroceryHelp(): { list: string; volunteerEn: string; volunteerAr: string; eta: string } {
  const v = generatePerson();
  return {
    list: `${int(3, 15)} items`,
    volunteerEn: v.fullEn, volunteerAr: v.fullAr,
    eta: `${todayISO(int(0, 7))} 17:00`,
  };
}

export function generateSeniorMedicationReminder(): Paired {
  return { en: "Pill box alarm 08:00 + 20:00", ar: "منبه علبة الدواء ٠٨:٠٠ + ٢٠:٠٠" };
}

export function generateSeniorEmergencyButton(): { device: string; battery: string; test: Paired } {
  return {
    device: `SOS-${String(int(1000, 9999))}`,
    battery: `${int(40, 100)}%`,
    test: { en: "Tested OK", ar: "مفحوص سليم" },
  };
}

export function generateSeniorFamilyVisit(): { visitorEn: string; visitorAr: string; date: string; duration: string } {
  const v = generatePerson();
  return {
    visitorEn: v.fullEn, visitorAr: v.fullAr,
    date: todayISO(int(1, 60)),
    duration: `${int(1, 6)}h`,
  };
}

export function generateSeniorMemoryGame(): Paired {
  return { en: "Pairs cards — 12 pairs, 8 min", ar: "بطاقات متشابهة — ١٢ زوجًا، ٨ دقائق" };
}

export function generateSeniorPrayerHelp(): Paired {
  return { en: "Mosque lift + chair front row", ar: "توصيل للمسجد + كرسي الصف الأول" };
}

// ============================================================ wave 30: accessibility
// A11y QA: screen reader / contrast / keyboard / captions. Neutral strings.

export function generateA11yScreenReader(): Paired {
  return pick([
    { en: 'NVDA announces "Search, edit"', ar: 'NVDA يعلن "بحث، تحرير"' },
    { en: 'VoiceOver reads price "$25"', ar: 'VoiceOver يقرأ السعر "٢٥ $" ' },
  ]);
}

export function generateA11yContrastRatio(): { ratio: string; verdict: Paired } {
  const r = (2 + R() * 15).toFixed(1);
  const ok = Number(r) >= 4.5;
  return {
    ratio: `${r}:1`,
    verdict: { en: ok ? "Pass AA" : "Fail — darken text", ar: ok ? "ناجح AA" : "راسب — غمّق النص" },
  };
}

export function generateA11yKeyboardTrap(): Paired {
  return pick([
    { en: "Tab cycles dialog — Esc closes", ar: "التنقل يدور بالحوار — خروج بزر Esc" },
    { en: "Trap found in date picker", ar: "انحصار بلوحة التاريخ" },
  ]);
}

export function generateA11yFocusOrder(): { elements: string; result: Paired } {
  return {
    elements: "Header → search → results → footer",
    result: pick([{ en: "Logical", ar: "منطقي" }, { en: "Skip link missing", ar: "رابط التخطي مفقود" }]),
  };
}

export function generateA11yAltText(): { image: string; altEn: string; altAr: string; verdict: Paired } {
  return {
    image: `IMG-${int(1000, 9999)}.jpg`,
    altEn: "Smiling family at park",
    altAr: "عائلة مبتسمة بحديقة",
    verdict: { en: "Meaningful", ar: "ذو معنى" },
  };
}

export function generateA11yCaptionCheck(): Paired {
  return pick([
    { en: "CC synced ±0.3s", ar: "ترجمة متزامنة ±٠٫٣ ث" },
    { en: "No captions on ad", ar: "لا ترجمة بالإعلان" },
  ]);
}

export function generateA11yColorBlindSafe(): Paired {
  return pick([
    { en: "Deuteranopia-safe palette", ar: "لوحة آمنة لعمى الأخضر" },
    { en: "Red-only error — add icon", ar: "خطأ أحمر فقط — أضف أيقونة" },
  ]);
}

export function generateA11yFontScale(): Paired {
  return { en: "200% zoom — no h-scroll", ar: "تكبير ٢٠٠٪ — بلا تمرير أفقي" };
}

export function generateA11yTouchTarget(): { size: string; verdict: Paired } {
  const s = int(24, 64);
  return {
    size: `${s}×${s}px`,
    verdict: { en: s >= 44 ? "Pass" : "Too small", ar: s >= 44 ? "ناجح" : "صغير جدًا" },
  };
}

export function generateA11yFormLabel(): Paired {
  return pick([
    { en: 'Label "Mobile" announced', ar: 'يُعلن الملصق "جوال"' },
    { en: "Placeholder-only — fail", ar: "عنصر نائب فقط — راسب" },
  ]);
}

export function generateA11yErrorAnnouncement(): Paired {
  return { en: "aria-live: Invalid OTP, 2 tries left", ar: "بث حي: OTP غير صالح، محاولتان" };
}

export function generateA11ySkipLink(): Paired {
  return { en: "Skip to content — first tab", ar: "تخطَّ إلى المحتوى — أول تنقل" };
}

export function generateA11yLandmarkAudit(): Paired {
  return pick([
    { en: "banner/main/contentinfo present", ar: "المعالم موجودة" },
    { en: "Duplicate nav labels", ar: "تسميات تنقل مكررة" },
  ]);
}

export function generateA11yHeadingOrder(): Paired {
  return pick([
    { en: "h1→h2→h3 — no skips", ar: "h1←h2←h3 — بلا قفز" },
    { en: "h1 then h4 — fix", ar: "h1 ثم h4 — أصلح" },
  ]);
}

export function generateA11yMotionReduce(): Paired {
  return { en: "prefers-reduced-motion disables carousel", ar: "تقليل الحركة يعطل الدوارة" };
}

export function generateA11yTimeoutExtend(): Paired {
  return { en: "Timeout 20:00 + extend button", ar: "انتهاء ٢٠:٠٠ + زر تمديد" };
}

export function generateA11yLanguageTag(): Paired {
  return { en: '<html lang="ar" dir="rtl">', ar: '<html lang="ar" dir="rtl">' };
}

export function generateA11yVideoTranscript(): Paired {
  return { en: "Transcript below player — full", ar: "نص كامل أسفل المشغل" };
}

export function generateA11yPdfTag(): Paired {
  return pick([
    { en: "Tagged PDF — tables scoped", ar: "PDF موسوم — جداول معرفة" },
    { en: "Scanned PDF — needs OCR", ar: "PDF ممسوح — يحتاج OCR" },
  ]);
}

export function generateA11yHapticFeedback(): Paired {
  return { en: "Error buzz 2× short", ar: "اهتزاز خطأ ٢× قصير" };
}

// ============================================================ wave 30: mining
// Ma'aden / gold / phosphate / safety. Paired EN ⇄ AR.

export function generateMineSite(): { nameEn: string; nameAr: string; mineralEn: string; mineralAr: string; regionEn: string; regionAr: string } {
  return {
    nameEn: pick(["Mahd Ad Dhahab", "Jabal Sayid", "Waad Al Shamal"]) as string,
    nameAr: pick(["مهد الذهب", "جبل صايد", "وعد الشمال"]) as string,
    mineralEn: pick(["Gold", "Copper", "Phosphate"]) as string,
    mineralAr: pick(["ذهب", "نحاس", "فوسفات"]) as string,
    regionEn: pick(["Madinah", "Northern Borders"]) as string,
    regionAr: pick(["المدينة", "الحدود الشمالية"]) as string,
  };
}

export function generateMineCommodityPrice(): { mineral: string; price: string; change: Paired } {
  const m = pick([
    { sym: "Gold", unit: "oz", base: 2300 },
    { sym: "Copper", unit: "t", base: 9500 },
    { sym: "Phosphate", unit: "t", base: 150 },
  ]);
  const price = m.base * (0.9 + R() * 0.2);
  const chg = (R() - 0.5) * 4;
  return {
    mineral: m.sym,
    price: `$${price.toFixed(0)}/${m.unit}`,
    change: { en: `${chg >= 0 ? "+" : ""}${chg.toFixed(1)}%`, ar: `${chg >= 0 ? "+" : ""}${toArabicDigits(chg.toFixed(1))}٪` },
  };
}

export function generateMineAssay(): { sample: string; grade: string; labEn: string; labAr: string } {
  return {
    sample: `AS-${String(int(1000, 9999))}`,
    grade: `${(0.5 + R() * 8).toFixed(2)} g/t Au`,
    labEn: "Jeddah lab", labAr: "مختبر جدة",
  };
}

export function generateMineDrillHole(): { hole: string; depth: string; recovery: string } {
  return {
    hole: `DH-${int(100, 999)}`,
    depth: `${int(100, 800)} m`,
    recovery: `${int(85, 100)}%`,
  };
}

export function generateMineBlastPlan(): { blast: string; holes: string; date: string; status: Paired } {
  return {
    blast: `BL-${String(int(1000, 9999))}`,
    holes: `${int(20, 200)} holes`,
    date: todayISO(int(1, 30)),
    status: pick([{ en: "Cleared", ar: "مصرح" }, { en: "Hold — wind", ar: "توقف — رياح" }]),
  };
}

export function generateMineSafetyInduction(): Paired {
  return { en: "Induction + H2S awareness done", ar: "تعريف + توعية H2S تم" };
}

export function generateMinePpeCheck(): Paired {
  return pick([
    { en: "Helmet + boots + glasses OK", ar: "خوذة + حذاء + نظارة سليمة" },
    { en: "Missing gloves — stop", ar: "قفازات ناقصة — توقف" },
  ]);
}

export function generateMineVentilation(): { level: string; airflow: string; gas: Paired } {
  return {
    level: `L${int(1, 9)}`,
    airflow: `${int(20, 200)} m³/s`,
    gas: { en: `CO ${int(0, 25)} ppm — OK`, ar: `CO ${toArabicDigits(String(int(0, 25)))} جزء/مليون — سليم` },
  };
}

export function generateMineDewatering(): { pumps: string; level: string; status: Paired } {
  return {
    pumps: `${int(1, 8)} pumps`,
    level: `-${int(50, 400)} m`,
    status: pick([{ en: "Holding", ar: "مستقر" }, { en: "Rising — add pump", ar: "يرتفع — أضف مضخة" }]),
  };
}

export function generateMineHaulTruck(): { truck: string; load: string; cycle: string } {
  return {
    truck: `HT-${int(10, 99)} (240t)`,
    load: `${int(180, 240)} t`,
    cycle: `${int(15, 45)} min`,
  };
}

export function generateMineCrusherRun(): { throughput: string; setting: string; status: Paired } {
  return {
    throughput: `${int(500, 4000)} tph`,
    setting: `CSS ${int(100, 200)} mm`,
    status: pick([{ en: "Running", ar: "يعمل" }, { en: "Blocked — clear", ar: "مسدود — نظف" }]),
  };
}

export function generateMineTailingsDam(): { level: string; freeboard: string; inspection: Paired } {
  return {
    level: `${int(40, 95)}%`,
    freeboard: `${(1 + R() * 4).toFixed(1)} m`,
    inspection: { en: `Due ${todayISO(int(7, 90))}`, ar: `تستحق ${toArabicDigits(todayISO(int(7, 90)))}` },
  };
}

export function generateMineRehabilitation(): { hectares: string; seedlings: string; status: Paired } {
  return {
    hectares: `${int(10, 900)} ha`,
    seedlings: `${int(1000, 100000).toLocaleString("en-US")}`,
    status: { en: "Year 2 monitoring", ar: "مراقبة السنة ٢" },
  };
}

export function generateMineLicense(): { license: string; mineralEn: string; mineralAr: string; expiry: string } {
  return {
    license: `ML-${String(int(1000, 9999))}`,
    mineralEn: pick(["Gold", "Phosphate"]) as string,
    mineralAr: pick(["ذهب", "فوسفات"]) as string,
    expiry: todayISO(int(365, 3000)),
  };
}

export function generateMineRoyalty(country?: Country): { amountEn: string; amountAr: string; quarter: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(1000000, 90000000);
  return {
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    quarter: `Q${pick([1, 2, 3, 4])}`,
    status: pick([{ en: "Paid", ar: "مدفوع" }, { en: "Accrued", ar: "مستحق" }]),
  };
}

export function generateMineCommunityFund(country?: Country): { villageEn: string; villageAr: string; amountEn: string; amountAr: string; project: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(100000, 5000000);
  return {
    villageEn: "Nearby village", villageAr: "قرية مجاورة",
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    project: { en: "School + clinic", ar: "مدرسة + عيادة" },
  };
}

export function generateMineWaterUse(): { m3: string; recycledPct: string; status: Paired } {
  return {
    m3: `${int(10000, 900000).toLocaleString("en-US")} m³`,
    recycledPct: `${int(20, 90)}% recycled`,
    status: { en: "Within quota", ar: "ضمن الحصة" },
  };
}

export function generateMineEnergyUse(): { mwh: string; intensity: string; status: Paired } {
  return {
    mwh: `${int(1000, 200000).toLocaleString("en-US")} MWh`,
    intensity: `${int(10, 80)} kWh/t`,
    status: { en: "Solar 15%", ar: "شمسية ١٥٪" },
  };
}

export function generateMineIncident(): { type: Paired; lostTime: string; status: Paired } {
  return {
    type: pick([{ en: "Slip — no injury", ar: "انزلاق — بلا إصابة" }, { en: "LTI 0 days YTD", ar: "صفر إصابات معطلة منذ بداية السنة" }]),
    lostTime: "0 LTI",
    status: { en: "Closed", ar: "مغلق" },
  };
}

export function generateMineShiftHandover(): { shift: string; tonnes: string; issues: Paired } {
  return {
    shift: `${pick(["A", "B", "C"])} — ${todayISO(0)}`,
    tonnes: `${int(5000, 80000).toLocaleString("en-US")} t`,
    issues: { en: "None open", ar: "لا مشاكل مفتوحة" },
  };
}


// ============================================================ wave 31: gaming
// Esports / tournaments / cafes. Paired EN ⇄ AR.

export function generateGamePlayer(): { tag: string; level: string; rank: Paired } {
  return {
    tag: `${pick(["Falcon", "Noor", "Saqr"])}_${pick(["TTV", "YT"])}_${int(10, 99)}`,
    level: `Lv ${int(1, 100)}`,
    rank: pick([{ en: "Diamond", ar: "ماسي" }, { en: "Platinum", ar: "بلاتيني" }, { en: "Gold", ar: "ذهبي" }]),
  };
}

export function generateGameTitleFull(): { titleEn: string; titleAr: string; genreEn: string; genreAr: string; rating: string } {
  const g = pick([
    { en: "Battle Royale", ar: "معركة ملكية" },
    { en: "Football Sim", ar: "محاكي كرة" },
    { en: "Racing", ar: "سباقات" },
  ]);
  return {
    titleEn: pick(["Falcon Strike", "Desert League", "Neom Racers"]) as string,
    titleAr: pick(["ضربة الصقر", "دوري الصحراء", "متسابقو نيوم"]) as string,
    genreEn: g.en, genreAr: g.ar,
    rating: `ESRB ${pick(["E", "T", "M"])}`,
  };
}

export function generateGameTournament(country?: Country): { nameEn: string; nameAr: string; game: string; prizeEn: string; prizeAr: string; date: string } {
  const c = country ?? pick(COUNTRIES);
  const prize = int(50000, 3000000);
  return {
    nameEn: pick(["Esports World Cup Qualifier", "Riyadh Major"]) as string,
    nameAr: pick(["تصفيات كأس العالم للرياضات الإلكترونية", "بطولة الرياض الكبرى"]) as string,
    game: "Falcon Strike",
    prizeEn: `${moneyFmt(prize)} ${c.currency}`, prizeAr: moneyAr(prize, c.currency),
    date: todayISO(int(14, 300)),
  };
}

export function generateGameLobby(): { lobbyId: string; players: string; mode: Paired } {
  return {
    lobbyId: `LB-${String(int(100000, 999999))}`,
    players: `${int(2, 100)}/100`,
    mode: pick([{ en: "Ranked", ar: "مصنف" }, { en: "Casual", ar: "ودي" }]),
  };
}

export function generateGameLeaderboard(): { rank: string; player: string; score: string } {
  return {
    rank: `#${int(1, 10000)}`,
    player: generateUsername("sara", "ahmed"),
    score: int(1000, 999999).toLocaleString("en-US"),
  };
}

export function generateGameSkin(country?: Country): { skin: string; rarity: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(5, 200);
  return {
    skin: pick(["Desert Falcon", "Neon Riyadh"]) as string,
    rarity: pick([{ en: "Legendary", ar: "أسطوري" }, { en: "Epic", ar: "ملحمي" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGameBattlePass(country?: Country): { season: string; tier: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 120);
  return {
    season: `S${int(1, 12)}`,
    tier: `Tier ${int(1, 100)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGameClan(): { tag: string; members: string; wins: string } {
  return {
    tag: `[${pick(["FLC", "NSR", "HIL"])}]`,
    members: `${int(5, 100)}`,
    wins: `${int(0, 2000)}`,
  };
}

export function generateGameStream(): { streamer: string; viewers: string; game: string } {
  return {
    streamer: generateUsername("gamer", "sa"),
    viewers: int(10, 200000).toLocaleString("en-US"),
    game: "Falcon Strike",
  };
}

export function generateGamePing(): { ms: string; server: Paired; verdict: Paired } {
  const ms = int(5, 200);
  return {
    ms: `${ms} ms`,
    server: { en: "Bahrain", ar: "البحرين" },
    verdict: { en: ms < 60 ? "Great" : ms < 120 ? "Playable" : "Laggy", ar: ms < 60 ? "ممتاز" : ms < 120 ? "مقبول" : "متقطع" },
  };
}

export function generateGamePatchNotes(): Paired {
  return {
    en: `v${int(1, 9)}.${int(0, 20)} — ${pick(["buff snipers", "fix hitreg"]) as string}`,
    ar: `إصدار ${int(1, 9)}.${int(0, 20)} — ${pick(["تقوية القناصات", "إصلاح التسجيل"]) as string}`,
  };
}

export function generateGameAntiCheat(): Paired {
  return pick([
    { en: "Ban wave — 1,200 accounts", ar: "موجة حظر — ١٢٠٠ حساب" },
    { en: "No detections today", ar: "لا رصد اليوم" },
  ]);
}

export function generateGameQuest(): { quest: string; rewardEn: string; rewardAr: string; expiry: string } {
  return {
    quest: `Win ${int(1, 10)} ranked matches`,
    rewardEn: `${int(100, 5000)} XP + skin`,
    rewardAr: `${toArabicDigits(String(int(100, 5000)))} خبرة + مظهر`,
    expiry: todayISO(int(1, 30)),
  };
}

export function generateGameAchievement(): Paired {
  return pick([
    { en: "First Blood — 10 pts", ar: "الدم الأول — ١٠ نقاط" },
    { en: "Marathon — 42km in-game", ar: "ماراثون — ٤٢كم باللعبة" },
  ]);
}

export function generateGameControllerBattery(): Paired {
  return {
    en: `${int(5, 100)}% — ${int(1, 12)}h left`,
    ar: `${toArabicDigits(String(int(5, 100)))}٪ — ${toArabicDigits(String(int(1, 12)))} ساعة متبقية`,
  };
}

export function generateGameCafeBooking(country?: Country): { cafeEn: string; cafeAr: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const h = int(1, 12);
  const price = h * int(10, 25);
  return {
    cafeEn: pick(["Vox Arena", "Pixel House"]) as string,
    cafeAr: pick(["فوكس أرينا", "بيت البكسل"]) as string,
    hours: `${h}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGameTeamTryout(): { teamEn: string; teamAr: string; role: Paired; date: string } {
  return {
    teamEn: "Falcons Academy", teamAr: "أكاديمية الصقور",
    role: pick([{ en: "IGL", ar: "قائد" }, { en: "AWPer", ar: "قناص" }]),
    date: todayISO(int(3, 90)),
  };
}

export function generateGameCasterDesk(): { casterEn: string; casterAr: string; match: string; language: Paired } {
  const p = generatePerson("m");
  return {
    casterEn: p.fullEn, casterAr: p.fullAr,
    match: `FLC vs NSR`,
    language: pick([{ en: "Arabic", ar: "عربية" }, { en: "English", ar: "إنجليزية" }]),
  };
}

export function generateGamePrizePayout(country?: Country): { place: string; amountEn: string; amountAr: string; tax: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10000, 1000000);
  return {
    place: `Place ${pick([1, 2, 3])}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    tax: { en: "WHT 15% applied", ar: "ضريبة استقطاع ١٥٪ مطبقة" },
  };
}

export function generateGameFanMeetup(): { eventEn: string; eventAr: string; venueEn: string; venueAr: string; date: string } {
  return {
    eventEn: "Meet the Falcons", eventAr: "قابل الصقور",
    venueEn: "Boulevard City", venueAr: "بوليفارد سيتي",
    date: todayISO(int(5, 120)),
  };
}

// ============================================================ wave 31: parks
// Urban parks / picnic / jogging. Paired EN ⇄ AR.

export function generateParkVisit(): { parkEn: string; parkAr: string; gate: string; ticketEn: string; ticketAr: string } {
  const p = pick([
    { en: "King Salman Park", ar: "حديقة الملك سلمان", fee: 0 },
    { en: "Al Suwaidi Park", ar: "حديقة السويدي", fee: 0 },
    { en: "Jasmine Reserve", ar: "محمية الياسمين", fee: 25 },
  ]);
  return {
    parkEn: p.en, parkAr: p.ar,
    gate: `Gate ${int(1, 8)}`,
    ticketEn: p.fee === 0 ? "Free" : `${moneyFmt(p.fee)} SAR`,
    ticketAr: p.fee === 0 ? "مجاني" : moneyAr(p.fee, "SAR"),
  };
}

export function generateParkJoggingTrack(): { parkEn: string; parkAr: string; distance: string; bestTime: string } {
  return {
    parkEn: "King Salman Park", parkAr: "حديقة الملك سلمان",
    distance: `${(2 + R() * 8).toFixed(1)} km loop`,
    bestTime: `${int(10, 60)}:${String(int(10, 59))}`,
  };
}

export function generateParkPicnicPermit(): { permit: string; zoneEn: string; zoneAr: string; date: string } {
  return {
    permit: `PIC-${String(int(10000, 99999))}`,
    zoneEn: pick(["Family zone A", "Lawn C"]) as string,
    zoneAr: pick(["منطقة عائلية أ", "مرج ج"]) as string,
    date: todayISO(int(1, 30)),
  };
}

export function generateParkPlayground(): Paired {
  return pick([
    { en: "Ages 3–6 — swings open", ar: "أعمار ٣–٦ — المراجيح مفتوحة" },
    { en: "Ages 7–12 — climbing wall", ar: "أعمار ٧–١٢ — جدار تسلق" },
  ]);
}

export function generateParkDogArea(): Paired {
  return {
    en: "Off-leash 06:00–09:00 — bags provided",
    ar: "بلا مقود ٠٦:٠٠–٠٩:٠٠ — أكياس متوفرة",
  };
}

export function generateParkBbqSpot(country?: Country): { spot: string; charcoalAllowed: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 30, 50]);
  return {
    spot: `BBQ-${int(1, 60)}`,
    charcoalAllowed: { en: "Gas only", ar: "غاز فقط" },
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateParkBikeRental(country?: Country): { bike: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const h = int(1, 8);
  const price = h * 20;
  return {
    bike: `Bike-${int(100, 999)}`,
    hours: `${h}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateParkLakeBoats(country?: Country): { boat: string; minutes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const mins = pick([15, 30, 60]);
  return {
    boat: `Boat-${int(1, 30)}`,
    minutes: `${mins} min`,
    priceEn: `${moneyFmt(mins * 2)} ${c.currency}`, priceAr: moneyAr(mins * 2, c.currency),
  };
}

export function generateParkMovieNight(): { filmEn: string; filmAr: string; date: string; screen: string } {
  return {
    filmEn: "Desert Rose", filmAr: "وردة الصحراء",
    date: `${todayISO(int(1, 60))} 20:30`,
    screen: "Great lawn screen",
  };
}

export function generateParkFitnessClass(): { classEn: string; classAr: string; trainerEn: string; trainerAr: string; slot: string } {
  const t = generatePerson();
  return {
    classEn: pick(["Sunrise yoga", "HIIT"]) as string,
    classAr: pick(["يوغا الشروق", "تمارين مكثفة"]) as string,
    trainerEn: t.fullEn, trainerAr: t.fullAr,
    slot: `${todayISO(int(1, 14))} 06:00`,
  };
}

export function generateParkVolunteerCleanup(): { orgEn: string; orgAr: string; bags: string; date: string } {
  return {
    orgEn: "Green Riyadh", orgAr: "الرياض الخضراء",
    bags: `${int(10, 500)} bags`,
    date: todayISO(int(1, 60)),
  };
}

export function generateParkInfoKiosk(): Paired {
  return { en: "Map + prayer room → right", ar: "خريطة + مصلى ← يمين" };
}

export function generateParkPrayerArea(): Paired {
  return { en: "Prayer mats shaded — wudu nearby", ar: "سجادات مظللة — وضوء قريب" };
}

export function generateParkFoodTruck(): { truckEn: string; truckAr: string; cuisineEn: string; cuisineAr: string; queue: string } {
  return {
    truckEn: "Truck-7", truckAr: "عربة-٧",
    cuisineEn: pick(["Burgers", "Tacos"]) as string,
    cuisineAr: pick(["برجر", "تاكو"]) as string,
    queue: `${int(0, 60)} min`,
  };
}

export function generateParkNightLighting(): Paired {
  return { en: "Lights till 00:00 — paths lit", ar: "الإنارة حتى ٠٠:٠٠ — الممرات مضاءة" };
}

export function generateParkSafetyPatrol(): Paired {
  return {
    en: `Patrol ${generateTime24()} — all clear`,
    ar: `دورية ${toArabicDigits(generateTime24())} — كل شيء سليم`,
  };
}

export function generateParkSeasonPass(country?: Country): { pass: string; priceEn: string; priceAr: string; zones: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    pass: `PARK-${new Date().getFullYear()}-${String(int(100, 999))}`,
    priceEn: `${moneyFmt(price)} ${c.currency}/yr`, priceAr: `${moneyAr(price, c.currency)}/سنوياً`,
    zones: "All Riyadh parks",
  };
}

export function generateParkPhotographyPermit(country?: Country): { permit: string; droneAllowed: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 100, 300]);
  return {
    permit: `PH-${String(int(10000, 99999))}`,
    droneAllowed: { en: "No drones", ar: "ممنوع الدرون" },
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateParkAccessibilityRoute(): Paired {
  return { en: "Step-free loop 1.2km — benches every 200m", ar: "مسار بلا درجات ١٫٢كم — مقاعد كل ٢٠٠م" };
}

export function generateParkWeatherClosure(): Paired {
  return pick([
    { en: "Open — UV high, bring water", ar: "مفتوح — أشعة عالية، احضر ماء" },
    { en: "Lawns closed — reseeding", ar: "المروج مغلقة — إعادة زراعة" },
  ]);
}

// ============================================================ wave 31: libraries
// Borrowing / rooms / storytime. Paired EN ⇄ AR.

export function generateLibraryBranch(): { branchEn: string; branchAr: string; districtEn: string; districtAr: string; hours: string } {
  const d = generateDistrict();
  return {
    branchEn: pick(["King Fahd Library", "New Murabba Library"]) as string,
    branchAr: pick(["مكتبة الملك فهد", "مكتبة المربع الجديد"]) as string,
    districtEn: d.en, districtAr: d.ar,
    hours: "08:00–22:00",
  };
}

export function generateLibraryMemberCard(): { cardNo: string; tier: string; expiry: string } {
  return {
    cardNo: `LIB-${String(int(100000, 999999))}`,
    tier: pick(["Adult", "Child", "Researcher"]),
    expiry: todayISO(int(100, 700)),
  };
}

export function generateLibraryCheckout(): { titleEn: string; titleAr: string; due: string; renewals: string } {
  return {
    titleEn: pick(["The Prophet's Biography", "Clean Code (AR)"]) as string,
    titleAr: pick(["السيرة النبوية", "كود نظيف (عربي)"]) as string,
    due: todayISO(int(7, 30)),
    renewals: `${int(0, 2)}/2 left`,
  };
}

export function generateLibraryOverdue(country?: Country): { days: string; fineEn: string; fineAr: string } {
  const c = country ?? pick(COUNTRIES);
  const days = int(1, 90);
  return {
    days: `${days}d late`,
    fineEn: `${moneyFmt(days * 1)} ${c.currency}`, fineAr: moneyAr(days * 1, c.currency),
  };
}

export function generateLibraryStudyRoom(): { room: string; slot: string; seats: string } {
  return {
    room: `R-${int(1, 20)}`,
    slot: `${todayISO(int(0, 14))} ${generateTime24()} 2h`,
    seats: `${int(2, 12)} seats`,
  };
}

export function generateLibraryStorytime(): Paired {
  return {
    en: `Ages 4–6 Sat 10:00 — ${pick(["Kalila wa Dimna", "Seashell tales"]) as string}`,
    ar: `أعمار ٤–٦ السبت ١٠:٠٠ — ${pick(["كليلة ودمنة", "حكايات الصدف"]) as string}`,
  };
}

export function generateLibraryBookRequest(): { titleEn: string; titleAr: string; author: string; status: Paired } {
  return {
    titleEn: "Saudi Green Initiative report",
    titleAr: "تقرير السعودية الخضراء",
    author: "Various",
    status: pick([{ en: "On shelf", ar: "على الرف" }, { en: "On loan — hold placed", ar: "معار — تم الحجز" }]),
  };
}

export function generateLibraryEbookLicense(): { title: string; concurrent: string; expiry: string } {
  return {
    title: pick(["Oxford Picture Dictionary", "Tafsir Muyassar"]) as string,
    concurrent: `${pick([1, 3, 10])} users`,
    expiry: todayISO(int(30, 400)),
  };
}

export function generateLibraryArchiveVisit(): { box: string; date: string; purpose: Paired } {
  return {
    box: `ARCH-${int(1000, 9999)}`,
    date: `${todayISO(int(7, 90))} 09:00`,
    purpose: { en: "Thesis — Diriyah", ar: "أطروحة — الدرعية" },
  };
}

export function generateLibraryPrinting(country?: Country): { pages: string; priceEn: string; priceAr: string; printer: string } {
  const c = country ?? pick(COUNTRIES);
  const pages = int(1, 200);
  return {
    pages: `${pages} B/W`,
    priceEn: `${moneyFmt(pages * 0.25)} ${c.currency}`, priceAr: moneyAr(pages * 0.25, c.currency),
    printer: `PRN-${int(1, 12)}`,
  };
}

export function generateLibraryCodingClub(): { level: string; coachEn: string; coachAr: string; slot: string } {
  const co = generatePerson();
  return {
    level: pick(["Scratch Jr", "Python basics"]) as string,
    coachEn: co.fullEn, coachAr: co.fullAr,
    slot: `Thu ${generateTime24()}`,
  };
}

export function generateLibraryExhibition(): { themeEn: string; themeAr: string; hall: string; dates: string } {
  return {
    themeEn: "Manuscripts of Makkah", themeAr: "مخطوطات مكة",
    hall: "Hall B",
    dates: `${todayISO(int(7, 60))}→${todayISO(int(60, 150))}`,
  };
}

export function generateLibraryVolunteerShelf(): { shelf: string; hours: string; orgEn: string; orgAr: string } {
  return {
    shelf: `900s History`,
    hours: `${int(2, 12)}h/week`,
    orgEn: "Friends of Library", orgAr: "أصدقاء المكتبة",
  };
}

export function generateLibraryDonationBox(): { books: string; condition: Paired; receipt: string } {
  return {
    books: `${int(1, 40)} books`,
    condition: { en: "Good — reshelve", ar: "جيدة — إعادة رف" },
    receipt: `DN-${int(10000, 99999)}`,
  };
}

export function generateLibraryLateReturn(): { title: string; daysLate: string; fineEn: string; fineAr: string } {
  const days = int(1, 60);
  return {
    title: "Clean Code (AR)",
    daysLate: `${days}d`,
    fineEn: `${moneyFmt(days * 1)} SAR`, fineAr: moneyAr(days * 1, "SAR"),
  };
}

export function generateLibraryInterloan(): { fromLib: string; toLib: string; eta: string } {
  return {
    fromLib: "KAU Library",
    toLib: "KFUPM Library",
    eta: `${int(3, 14)} working days`,
  };
}

export function generateLibraryDigitalKiosk(): Paired {
  return { en: "Search: title / author / ISBN", ar: "ابحث: عنوان / مؤلف / ردمك" };
}

export function generateLibraryReadingChallenge(): { books: string; badge: Paired; progress: string } {
  return {
    books: `${int(5, 50)} books`,
    badge: { en: "Gold reader", ar: "قارئ ذهبي" },
    progress: `${int(0, 100)}%`,
  };
}

export function generateLibraryAccessibilityDesk(): Paired {
  return { en: "Large print + audio + height desk", ar: "خط كبير + صوتي + مكتب بارتفاع" };
}

export function generateLibraryClosingNotice(): Paired {
  return { en: "Ramadan: 10:00–16:00 only", ar: "رمضان: ١٠:٠٠–١٦:٠٠ فقط" };
}

// ============================================================ wave 31: postal
// SPL / Wasel / EMS / lockers. Paired EN ⇄ AR.

export function generatePostalWaselAddress(): { shortCode: string; qr: string; verified: Paired } {
  return {
    shortCode: `Riyadh ${"ABCD"[int(0, 3)]}${int(1000, 9999)}`,
    qr: `QR-${generateHex(8).toUpperCase()}`,
    verified: pick([{ en: "Verified", ar: "موثق" }, { en: "Pending visit", ar: "بانتظار زيارة" }]),
  };
}

export function generatePostalPoBoxRenewal(country?: Country): { box: string; expiry: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([100, 300, 1000]);
  return {
    box: `P.O. Box ${int(10000, 99999)}`,
    expiry: todayISO(int(30, 365)),
    feeEn: `${moneyFmt(fee)} ${c.currency}/yr`, feeAr: `${moneyAr(fee, c.currency)}/سنوياً`,
  };
}

export function generatePostalParcel(): { tracking: string; weight: string; status: Paired } {
  return {
    tracking: `EE${String(int(100000000, 999999999))}SA`,
    weight: `${(0.2 + R() * 29).toFixed(1)} kg`,
    status: pick([{ en: "At sorting hub", ar: "بمركز الفرز" }, { en: "Out for delivery", ar: "خارج للتوصيل" }]),
  };
}

export function generatePostalEms(country?: Country): { emsNo: string; destEn: string; destAr: string; eta: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 400);
  return {
    emsNo: `EM${String(int(100000000, 999999999))}SA`,
    destEn: pick(["Dubai", "Cairo", "Istanbul"]) as string,
    destAr: pick(["دبي", "القاهرة", "إسطنبول"]) as string,
    eta: `${int(2, 7)} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePostalLocker(): { locker: string; code: string; expiry: string } {
  return {
    locker: `SPL-${pick(["Olaya", "Malaz"])}-${int(1, 60)}`,
    code: String(int(100000, 999999)),
    expiry: `${todayISO(2)} 23:59`,
  };
}

export function generatePostalStamp(): { denomination: string; themeEn: string; themeAr: string } {
  return {
    denomination: `${pick([1, 3, 5, 10])} SAR`,
    themeEn: pick(["Founding Day", "Hajj 1446"]) as string,
    themeAr: pick(["يوم التأسيس", "حج ١٤٤٦"]) as string,
  };
}

export function generatePostalCustomsHold(country?: Country): { parcel: string; reason: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(0, 500);
  return {
    parcel: `EE${String(int(100000000, 999999999))}SA`,
    reason: pick([{ en: "Needs invoice", ar: "يحتاج فاتورة" }, { en: "Restricted item", ar: "صنف مقيد" }]),
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generatePostalRedirection(country?: Country): { fromEn: string; fromAr: string; toEn: string; toAr: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(10, 60);
  return {
    fromEn: "Old address", fromAr: "العنوان القديم",
    toEn: "Wasel new", toAr: "واصل الجديد",
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generatePostalCodCollection(country?: Country): { order: string; amountEn: string; amountAr: string; courierEn: string; courierAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(30, 2000);
  return {
    order: generateOrderNo(),
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    courierEn: pick(["SMSA", "Aramex"]) as string,
    courierAr: pick(["سمسا", "أرامكس"]) as string,
  };
}

export function generatePostalReturnToSender(): { parcel: string; reason: Paired; status: Paired } {
  return {
    parcel: `RR${String(int(100000000, 999999999))}SA`,
    reason: pick([{ en: "Address unknown", ar: "العنوان غير معروف" }, { en: "Unclaimed 30d", ar: "لم يُستلم ٣٠ يومًا" }]),
    status: { en: "Returning", ar: "قيد الإعادة" },
  };
}

export function generatePostalBulkMail(country?: Country): { pieces: string; discount: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const pieces = int(100, 50000);
  const total = pieces * 1.2;
  return {
    pieces: pieces.toLocaleString("en-US"),
    discount: `${pick([10, 20, 30])}%`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
  };
}

export function generatePostalPhilatelyPack(country?: Country): { year: string; stamps: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 400);
  return {
    year: String(new Date().getFullYear()),
    stamps: `${int(4, 24)} stamps`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePostalProofOfPosting(): { receipt: string; date: string; branchEn: string; branchAr: string } {
  return {
    receipt: `RP-${String(int(100000, 999999))}`,
    date: `${todayISO(0)} ${generateTime24()}`,
    branchEn: "Olaya post office", branchAr: "بريد العليا",
  };
}

export function generatePostalInsuranceCover(country?: Country): { parcel: string; coverEn: string; coverAr: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const cover = int(100, 50000);
  return {
    parcel: `EE${String(int(100000000, 999999999))}SA`,
    coverEn: `Up to ${moneyFmt(cover)} ${c.currency}`, coverAr: `حتى ${moneyAr(cover, c.currency)}`,
    premiumEn: `${moneyFmt(cover * 0.02)} ${c.currency}`, premiumAr: moneyAr(cover * 0.02, c.currency),
  };
}

export function generatePostalFragileHandling(): Paired {
  return { en: "Fragile — this side up + double box", ar: "قابل للكسر — هذا الجانب لأعلى + صندوق مضاعف" };
}

export function generatePostalHolidaySurcharge(): Paired {
  return { en: "Eid rush +2 days", ar: "زحمة العيد + يومان" };
}

export function generatePostalLostInquiry(): { claim: string; status: Paired; refundEn: string; refundAr: string } {
  const amt = int(50, 2000);
  return {
    claim: `LI-${String(int(100000, 999999))}`,
    status: pick([{ en: "Searching", ar: "جارٍ البحث" }, { en: "Compensated", ar: "تم التعويض" }]),
    refundEn: `${moneyFmt(amt)} SAR`, refundAr: moneyAr(amt, "SAR"),
  };
}

export function generatePostalDeliveryOtp(): { otp: string; courierEn: string; courierAr: string; stop: string } {
  return {
    otp: String(int(100000, 999999)),
    courierEn: pick(["SPL", "SMSA"]) as string,
    courierAr: pick(["سبل", "سمسا"]) as string,
    stop: `Stop ${int(1, 40)}`,
  };
}

export function generatePostalBranchQueue(): { branchEn: string; branchAr: string; token: string; waitMin: string } {
  return {
    branchEn: "Olaya post office", branchAr: "بريد العليا",
    token: `B-${int(10, 300)}`,
    waitMin: `${int(0, 45)} min`,
  };
}

export function generatePostalSaturdayDelivery(): Paired {
  return { en: "Saturday delivery — Riyadh/Jeddah only", ar: "توصيل السبت — الرياض/جدة فقط" };
}


// ============================================================ wave 32: language
// Courses / IELTS-STEP / tutoring. Paired EN ⇄ AR.

export function generateLangCourse(country?: Country): { lang: Paired; level: string; providerEn: string; providerAr: string; priceEn: string; priceAr: string; duration: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 4000);
  return {
    lang: pick([{ en: "English", ar: "إنجليزية" }, { en: "Arabic for expats", ar: "عربية للوافدين" }]),
    level: `A${pick([1, 2])}→B${pick([1, 2])}`,
    providerEn: pick(["British Council", "EF"]) as string,
    providerAr: pick(["المجلس الثقافي البريطاني", "إي أف"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    duration: `${pick([4, 8, 12])} weeks`,
  };
}

export function generateLangPlacement(): { test: string; level: string; date: string } {
  return {
    test: pick(["Oxford QPT", "STEP mock"]) as string,
    level: `B${pick([1, 2])}`,
    date: todayISO(int(1, 60)),
  };
}

export function generateLangTutorSession(country?: Country): { tutorEn: string; tutorAr: string; lang: Paired; slot: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const t = generatePerson();
  const price = int(60, 300);
  return {
    tutorEn: t.fullEn, tutorAr: t.fullAr,
    lang: { en: "English speaking", ar: "محادثة إنجليزية" },
    slot: `${todayISO(int(1, 30))} ${generateTime24()} 1h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLangVocabSet(): { set: string; words: string; mastered: string } {
  return {
    set: pick(["Travel 100", "Business 200"]) as string,
    words: `${int(50, 500)} words`,
    mastered: `${int(0, 100)}%`,
  };
}

export function generateLangSpeakingClub(): { club: string; day: string; level: string } {
  return {
    club: pick(["Riyadh Toastmasters", "Jeddah English Club"]) as string,
    day: `${pick(["Tue", "Thu"])} 19:00`,
    level: "B1+",
  };
}

export function generateLangIeltsSlot(country?: Country): { module: string; date: string; centerEn: string; centerAr: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([1200, 1400]);
  return {
    module: pick(["Academic", "General"]) as string,
    date: todayISO(int(7, 120)),
    centerEn: "Riyadh test center", centerAr: "مركز الرياض للاختبارات",
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateLangStepExam(): { exam: string; date: string; score: string } {
  return {
    exam: "STEP",
    date: todayISO(int(7, 180)),
    score: `${int(40, 100)}/100`,
  };
}

export function generateLangCertificate(): { cert: string; level: string; expiry: string } {
  return {
    cert: `CERT-${String(int(100000, 999999))}`,
    level: `CEFR ${pick(["B1", "B2", "C1"])}`,
    expiry: todayISO(int(365, 1000)),
  };
}

export function generateLangExchangePartner(): { partnerEn: string; partnerAr: string; langs: string; slot: string } {
  const p = generatePerson();
  return {
    partnerEn: p.fullEn, partnerAr: p.fullAr,
    langs: "AR ⇄ EN",
    slot: `Sat ${generateTime24()} 30 min`,
  };
}

export function generateLangKidsPhonics(): { level: string; book: string; progress: string } {
  return {
    level: `Level ${int(1, 6)}`,
    book: `Oxford Phonics ${int(1, 5)}`,
    progress: `${int(0, 100)}%`,
  };
}

export function generateLangBusinessEnglish(country?: Country): { module: string; meetings: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 5000);
  return {
    module: pick(["Meetings", "Emails", "Presentations"]) as string,
    meetings: `${pick([4, 8, 12])} live sessions`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLangKhatCourse(country?: Country): { script: Paired; weeks: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1500);
  return {
    script: pick([{ en: "Diwani", ar: "ديواني" }, { en: "Naskh", ar: "نسخ" }]),
    weeks: `${pick([4, 8])} weeks`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLangSubtitlePractice(): Paired {
  return { en: "Shadow 1-min clip — record + compare", ar: "ظلل مقطع دقيقة — سجل وقارن" };
}

export function generateLangPronunciationScore(): { word: string; score: string; tip: Paired } {
  return {
    word: pick(["entrepreneur", "through", " Riyadh "] as unknown as string[]) as string,
    score: `${int(50, 100)}/100`,
    tip: { en: "Slow the 'th'", ar: "أبطئ صوت th" },
  };
}

export function generateLangFlashcardDeck(): { deck: string; cards: string; mastered: string } {
  return {
    deck: pick(["Airport 200", "Hospital 150"]) as string,
    cards: `${int(50, 500)} cards`,
    mastered: `${int(0, 100)}%`,
  };
}

export function generateLangMockTest(): { test: string; score: string; band: string } {
  return {
    test: `Mock ${int(1, 9)}`,
    score: `Band ${ (5 + R() * 4).toFixed(1)}`,
    band: `B${pick([1, 2])}→C${pick([1, 2])}`,
  };
}

export function generateLangStudyStreak(): { days: string; xp: string; league: Paired } {
  return {
    days: `${int(1, 365)}-day streak`,
    xp: `${int(100, 50000).toLocaleString("en-US")} XP`,
    league: pick([{ en: "Diamond", ar: "ماسي" }, { en: "Gold", ar: "ذهبي" }]),
  };
}

export function generateLangPenpal(): { countryEn: string; countryAr: string; langs: string; since: string } {
  return {
    countryEn: pick(["UK", "Canada"]) as string,
    countryAr: pick(["بريطانيا", "كندا"]) as string,
    langs: "EN ⇄ AR",
    since: todayISO(int(-700, -7)),
  };
}

export function generateLangExamReminder(): Paired {
  return {
    en: `Bring ID + pencil — doors close ${generateTime24()}`,
    ar: `أحضر الهوية + قلمًا — تُغلق الأبواب ${toArabicDigits(generateTime24())}`,
  };
}

export function generateLangProgressReport(): { levelFrom: string; levelTo: string; hours: string; tutorNote: Paired } {
  return {
    levelFrom: "A2", levelTo: "B1",
    hours: `${int(20, 200)}h`,
    tutorNote: { en: "Great fluency gain", ar: "تحسن كبير بالطلاقة" },
  };
}

// ============================================================ wave 32: wellness
// Neutral wellbeing habits. No diagnosis. Paired EN ⇄ AR.

export function generateWellnessCheckin(): Paired {
  const m = int(1, 5);
  return {
    en: `Mood ${m}/5 — ${m >= 4 ? "keep going" : "be gentle today"}`,
    ar: `المزاج ${toArabicDigits(String(m))}/٥ — ${m >= 4 ? "واصل" : "كن لطيفًا اليوم"}`,
  };
}

export function generateWellnessBreathing(): Paired {
  return { en: "Box 4-4-4-4 × 4 rounds", ar: "تنفس صندوقي ٤-٤-٤-٤ × ٤ جولات" };
}

export function generateWellnessMeditation(): { minutes: string; guide: Paired; streak: string } {
  return {
    minutes: `${pick([5, 10, 20])} min`,
    guide: { en: "Arabic calm voice", ar: "صوت عربي هادئ" },
    streak: `${int(1, 100)} days`,
  };
}

export function generateWellnessSleepHygiene(): Paired {
  return { en: "Wind down 22:30 — dim + no news", ar: "تهدئة ٢٢:٣٠ — إضاءة خافتة + بلا أخبار" };
}

export function generateWellnessGratitude(): Paired {
  return { en: "3 things: health, family, work", ar: "٣ أشياء: الصحة، العائلة، العمل" };
}

export function generateWellnessWalk(): { minutes: string; steps: string; park: Paired } {
  return {
    minutes: `${pick([15, 30, 45])} min`,
    steps: `${int(2000, 12000).toLocaleString("en-US")}`,
    park: { en: "Neighborhood loop", ar: "لفة الحي" },
  };
}

export function generateWellnessJournalPrompt(): Paired {
  return pick([
    { en: "What went well today?", ar: "ما الذي سار جيدًا اليوم؟" },
    { en: "One kind act I did", ar: "فعل لطيف فعلته" },
  ]);
}

export function generateWellnessTherapySession(country?: Country): { type: Paired; date: string; therapistEn: string; therapistAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const t = generatePerson();
  const price = int(150, 600);
  return {
    type: { en: "Counseling 45m", ar: "جلسة إرشادية ٤٥د" },
    date: `${todayISO(int(1, 30))} ${generateTime24()}`,
    therapistEn: t.fullEn, therapistAr: t.fullAr,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateWellnessSupportGroup(): { group: string; day: string; venue: Paired } {
  return {
    group: pick(["New parents", "Caregivers"]) as string,
    day: `${pick(["Mon", "Wed"])} 18:00`,
    venue: { en: "Community center", ar: "مركز مجتمعي" },
  };
}

export function generateWellnessStressScale(): Paired {
  const s = int(0, 40);
  const band = s < 14 ? "Low" : s < 27 ? "Moderate" : "High";
  const bandAr = s < 14 ? "منخفض" : s < 27 ? "متوسط" : "مرتفع";
  return { en: `PSS ${s}/40 — ${band}`, ar: `مقياس ${toArabicDigits(String(s))}/٤٠ — ${bandAr}` };
}

export function generateWellnessBreakReminder(): Paired {
  return { en: "20-20-20 eyes + stand hourly", ar: "٢٠-٢٠-٢٠ للعينين + قف كل ساعة" };
}

export function generateWellnessHydrationNudge(): Paired {
  return {
    en: `${int(4, 12)} cups today — ${int(1, 4)} to go`,
    ar: `${toArabicDigits(String(int(4, 12)))} أكواب اليوم — بقي ${toArabicDigits(String(int(1, 4)))}`,
  };
}

export function generateWellnessDigitalDetox(): Paired {
  return { en: "1h no phone before bed", ar: "ساعة بلا جوال قبل النوم" };
}

export function generateWellnessKindnessAct(): Paired {
  return pick([
    { en: "Buy water for guards", ar: "اشترِ ماء للحراس" },
    { en: "Call your mother", ar: "اتصل بوالدتك" },
  ]);
}

export function generateWellnessSleepScore(): { score: string; debtHrs: string; tip: Paired } {
  return {
    score: `${int(40, 100)}/100`,
    debtHrs: `${(R() * 10).toFixed(1)}h debt`,
    tip: { en: "Fixed wake time", ar: "ثبت وقت الاستيقاظ" },
  };
}

export function generateWellnessFocusTimer(): { technique: string; minutes: string; cycles: string } {
  return {
    technique: "Pomodoro",
    minutes: "25m",
    cycles: `×${int(2, 8)}`,
  };
}

export function generateWellnessSunlight(): Paired {
  return { en: "10 min morning light", ar: "١٠ دقائق ضوء الصباح" };
}

export function generateWellnessCaffeineCutoff(): Paired {
  return { en: "No caffeine after 14:00", ar: "لا كافيين بعد ١٤:٠٠" };
}

export function generateWellnessWeekReview(): { highlights: string; nextIntention: Paired } {
  return {
    highlights: `${int(1, 7)} wins logged`,
    nextIntention: { en: "Earlier bedtime", ar: "نوم أبكر" },
  };
}

export function generateWellnessHelplineCard(): Paired {
  return {
    en: "Family support 937 — 24/7",
    ar: "دعم الأسرة ٩٣٧ — ٢٤/٧",
  };
}

// ============================================================ wave 32: science
// Lab / field / data. Neutral research ops. Paired EN ⇄ AR.

export function generateScienceSample(): { id: string; type: Paired; volume: string; status: Paired } {
  return {
    id: `S-${String(int(10000, 99999))}`,
    type: pick([{ en: "Blood EDTA", ar: "دم EDTA" }, { en: "Soil", ar: "تربة" }, { en: "Water", ar: "ماء" }]),
    volume: `${(0.5 + R() * 9).toFixed(1)} mL`,
    status: pick([{ en: "Logged — cold chain", ar: "مسجلة — سلسلة تبريد" }, { en: "Queued", ar: "بالطابور" }]),
  };
}

export function generateScienceAssayPlate(): { plate: string; wells: string; fill: Paired } {
  return {
    plate: `P-${int(1, 40)} (96-well)`,
    wells: `${int(1, 96)}/96`,
    fill: { en: "Duplicates OK", ar: "التكرار سليم" },
  };
}

export function generateSciencePcrRun(): { cycles: string; ct: string; result: Paired } {
  return {
    cycles: `${pick([30, 35, 40])}×`,
    ct: (18 + R() * 18).toFixed(1),
    result: pick([{ en: "Detected", ar: "مكتشف" }, { en: "Not detected", ar: "غير مكتشف" }]),
  };
}

export function generateScienceSequencingBatch(): { samples: string; coverage: string; eta: string } {
  return {
    samples: `${int(8, 96)} samples`,
    coverage: `${int(30, 100)}×`,
    eta: todayISO(int(3, 21)),
  };
}

export function generateScienceMicroscopeSlide(): { stain: string; magnification: string; finding: Paired } {
  return {
    stain: pick(["Gram", "H&E"]) as string,
    magnification: `${pick([40, 100, 400])}×`,
    finding: pick([{ en: "Normal flora", ar: "فلورا طبيعية" }, { en: "Review by senior", ar: "مراجعة senior" }]),
  };
}

export function generateScienceFieldSurvey(): { siteEn: string; siteAr: string; quadrats: string; species: string } {
  return {
    siteEn: "Thumamah transect 3", siteAr: "مقطع الثمامة ٣",
    quadrats: `${int(5, 40)} quadrats`,
    species: `${int(3, 60)} species`,
  };
}

export function generateScienceWaterSample(): { ph: string; turbidity: string; site: Paired } {
  return {
    ph: (6.5 + R() * 2).toFixed(1),
    turbidity: `${(0.1 + R() * 9).toFixed(1)} NTU`,
    site: { en: "Wadi Hanifah S2", ar: "وادي حنيفة S2" },
  };
}

export function generateScienceSoilCore(): { depth: string; texture: Paired; moisture: string } {
  return {
    depth: `0–${pick([30, 60, 100])} cm`,
    texture: pick([{ en: "Sandy loam", ar: "رملية طميية" }, { en: "Clay", ar: "طينية" }]),
    moisture: `${(2 + R() * 20).toFixed(1)}%`,
  };
}

export function generateScienceWeatherBalloon(): { launch: string; burstAlt: string; payload: string } {
  return {
    launch: `${todayISO(int(1, 30))} 06:00`,
    burstAlt: `${int(20, 38)} km`,
    payload: `${(0.5 + R() * 2).toFixed(1)} kg`,
  };
}

export function generateScienceTelescopeSlot(): { target: string; scope: string; slot: string } {
  return {
    target: pick(["Moon", "Jupiter", "Orion"]) as string,
    scope: "8-inch Dobsonian",
    slot: `${todayISO(int(1, 60))} 21:00 2h`,
  };
}

export function generateScienceCitizenCount(): { speciesEn: string; speciesAr: string; count: string; locationEn: string; locationAr: string } {
  return {
    speciesEn: pick(["Houbara", "Flamingo"]) as string,
    speciesAr: pick(["حبارى", "فلامنجو"]) as string,
    count: `${int(1, 500)}`,
    locationEn: "Red Sea coast", locationAr: "ساحل البحر الأحمر",
  };
}

export function generateScienceLabSafety(): Paired {
  return { en: "Goggles + coat + eyewash checked", ar: "نظارة + معطف + غسيل عين مفحوص" };
}

export function generateScienceChemicalInventory(): { reagent: string; qty: string; expiry: string } {
  return {
    reagent: pick(["Ethanol 99%", "PBS 1×"]) as string,
    qty: `${int(1, 50)} L`,
    expiry: todayISO(int(30, 700)),
  };
}

export function generateScienceCalibrationDue(): { instrument: string; due: string; cert: string } {
  return {
    instrument: pick(["Balance AX-200", "pH meter"]) as string,
    due: todayISO(int(7, 180)),
    cert: `CAL-${int(1000, 9999)}`,
  };
}

export function generateScienceDataBackup(): { dataset: string; size: string; verified: Paired } {
  return {
    dataset: `DS-${todayISO(0)}`,
    size: `${(0.5 + R() * 90).toFixed(1)} GB`,
    verified: { en: "Checksum OK ×2 copies", ar: "بصمة سليمة × نسختان" },
  };
}

export function generateSciencePreprint(): { titleEn: string; titleAr: string; version: string; doi: string } {
  return {
    titleEn: "Dust and asthma in Riyadh", titleAr: "الغبار والربو في الرياض",
    version: `v${int(1, 4)}`,
    doi: `10.5555/easyrf.${int(100000, 999999)}`,
  };
}

export function generateSciencePeerReview(): { manuscript: string; verdict: Paired; rounds: string } {
  return {
    manuscript: `MS-${int(1000, 9999)}`,
    verdict: pick([{ en: "Minor revision", ar: "مراجعة طفيفة" }, { en: "Major revision", ar: "مراجعة كبرى" }]),
    rounds: `R${int(1, 4)}`,
  };
}

export function generateScienceGrantMilestone(): { grant: string; milestone: string; due: string; status: Paired } {
  return {
    grant: `G-${String(int(1000, 9999))}`,
    milestone: `M${int(1, 6)} — interim report`,
    due: todayISO(int(14, 300)),
    status: pick([{ en: "On track", ar: "حسب الخطة" }, { en: "At risk", ar: "معرض للخطر" }]),
  };
}

export function generateScienceEthicsApproval(): { protocol: string; board: Paired; expiry: string } {
  return {
    protocol: `IRB-${String(int(1000, 9999))}`,
    board: { en: "Hospital IRB", ar: "لجنة المستشفى" },
    expiry: todayISO(int(100, 700)),
  };
}

export function generateScienceOutreachTalk(): { schoolEn: string; schoolAr: string; topicEn: string; topicAr: string; date: string } {
  return {
    schoolEn: "Rowad Schools", schoolAr: "مدارس رواد",
    topicEn: "Why the sky is dusty", topicAr: "لماذا السماء مغبرة",
    date: todayISO(int(7, 120)),
  };
}

// ============================================================ wave 32: volunteering
// Opportunities / signup / hours / NGOs. Paired EN ⇄ AR.

export function generateVolunteerOpportunity(): { titleEn: string; titleAr: string; orgEn: string; orgAr: string; hours: string; cityEn: string; cityAr: string } {
  const pl = generatePlace();
  return {
    titleEn: pick(["Food packing", "Beach cleanup", "Tutoring"]) as string,
    titleAr: pick(["تغليف طعام", "تنظيف شاطئ", "تدريس"]) as string,
    orgEn: pick(["Ehsan", "Red Crescent", "Green Riyadh"]) as string,
    orgAr: pick(["إحسان", "الهلال الأحمر", "الرياض الخضراء"]) as string,
    hours: `${int(2, 12)}h`,
    cityEn: pl.city.en, cityAr: pl.city.ar,
  };
}

export function generateVolunteerSignup(): { volunteerEn: string; volunteerAr: string; opp: string; date: string; status: Paired } {
  const v = generatePerson();
  return {
    volunteerEn: v.fullEn, volunteerAr: v.fullAr,
    opp: `OPP-${int(1000, 9999)}`,
    date: todayISO(int(1, 60)),
    status: pick([{ en: "Confirmed", ar: "مؤكد" }, { en: "Waitlist", ar: "قائمة انتظار" }]),
  };
}

export function generateVolunteerNgo(): { nameEn: string; nameAr: string; focus: Paired; license: string } {
  return {
    nameEn: pick(["Ehsan", "Insan", "Ekhaa"]) as string,
    nameAr: pick(["إحسان", "إنسان", "إخاء"]) as string,
    focus: pick([{ en: "Orphans", ar: "أيتام" }, { en: "Environment", ar: "بيئة" }]),
    license: `NGO-${int(100, 999)}`,
  };
}

export function generateVolunteerBackgroundCheck(): { checkId: string; status: Paired; expiry: string } {
  return {
    checkId: `BG-${String(int(10000, 99999))}`,
    status: pick([{ en: "Clear", ar: "سليم" }, { en: "Review", ar: "مراجعة" }]),
    expiry: todayISO(int(200, 700)),
  };
}

export function generateVolunteerTeamLead(): { team: string; leadEn: string; leadAr: string; members: string } {
  const l = generatePerson();
  return {
    team: `Team-${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    leadEn: l.fullEn, leadAr: l.fullAr,
    members: `${int(3, 30)}`,
  };
}

export function generateVolunteerEventDay(): { eventEn: string; eventAr: string; date: string; shift: string } {
  return {
    eventEn: pick(["Food packing day", "Mangrove planting"]) as string,
    eventAr: pick(["يوم تغليف الطعام", "زراعة المانجروف"]) as string,
    date: todayISO(int(1, 90)),
    shift: "08:00–13:00",
  };
}

export function generateVolunteerMealPack(): { meals: string; kitchenEn: string; kitchenAr: string; slot: string } {
  return {
    meals: `${int(100, 5000)}`,
    kitchenEn: "Central kitchen", kitchenAr: "المطبخ المركزي",
    slot: `${todayISO(int(1, 30))} 09:00`,
  };
}

export function generateVolunteerClothesDrive(): { branchEn: string; branchAr: string; bags: string; date: string } {
  return {
    branchEn: pick(["Riyadh", "Dammam"]) as string,
    branchAr: pick(["الرياض", "الدمام"]) as string,
    bags: `${int(10, 500)} bags`,
    date: todayISO(int(1, 60)),
  };
}

export function generateVolunteerParkWatch(): { parkEn: string; parkAr: string; slot: string; task: Paired } {
  return {
    parkEn: "King Salman Park", parkAr: "حديقة الملك سلمان",
    slot: `${todayISO(int(1, 30))} 17:00`,
    task: { en: "Litter + reporting", ar: "نفايات + بلاغات" },
  };
}

export function generateVolunteerStudyBuddy(): { subject: string; grade: string; slot: string } {
  return {
    subject: pick(["Math", "English"]) as string,
    grade: `G${int(1, 12)}`,
    slot: `Sat ${generateTime24()} 1h`,
  };
}

export function generateVolunteerSeniorVisit(): { visits: string; hours: string; centerEn: string; centerAr: string } {
  return {
    visits: `${int(1, 20)}`,
    hours: `${int(2, 40)}h`,
    centerEn: "Day care center", centerAr: "مركز رعاية نهارية",
  };
}

export function generateVolunteerBloodAmbassador(): { driveEn: string; driveAr: string; donors: string; date: string } {
  return {
    driveEn: "Mall blood drive", driveAr: "حملة تبرع بالمول",
    donors: `${int(20, 300)} donors`,
    date: todayISO(int(3, 90)),
  };
}

export function generateVolunteerServiceLetter(): { hours: string; orgEn: string; orgAr: string; rating: Paired } {
  return {
    hours: `${int(5, 500)}h`,
    orgEn: "Ehsan", orgAr: "إحسان",
    rating: { en: "Excellent", ar: "ممتازة" },
  };
}

export function generateVolunteerAppreciation(): Paired {
  return {
    en: `Volunteer day ${todayISO(int(10, 200))} — certificates`,
    ar: `يوم المتطوعين ${toArabicDigits(todayISO(int(10, 200)))} — شهادات`,
  };
}

export function generateVolunteerOnboarding(): { module: string; hours: string; quiz: string } {
  return {
    module: pick(["Safeguarding", "First aid basics"]) as string,
    hours: `${pick([1, 2, 4])}h`,
    quiz: `${int(70, 100)}% to pass`,
  };
}

export function generateVolunteerSafeguarding(): Paired {
  return { en: "Child protection briefing done", ar: "تم إيجاز حماية الطفل" };
}

export function generateVolunteerMileage(country?: Country): { km: string; rateEn: string; rateAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const km = int(10, 900);
  const rate = 0.8;
  return {
    km: `${km} km`,
    rateEn: `${rate} ${c.currency}/km`, rateAr: `${rate} ${c.currency}/كم`,
    totalEn: `${moneyFmt(km * rate)} ${c.currency}`, totalAr: moneyAr(km * rate, c.currency),
  };
}

export function generateVolunteerImpactDashboard(): { hours: string; volunteers: string; meals: string } {
  return {
    hours: `${int(1000, 200000).toLocaleString("en-US")}h`,
    volunteers: int(100, 20000).toLocaleString("en-US"),
    meals: int(10000, 2000000).toLocaleString("en-US"),
  };
}

export function generateVolunteerAlumni(): Paired {
  return {
    en: `Alumnus ×${int(2, 30)} events — mentor now`,
    ar: `خريج ×${toArabicDigits(String(int(2, 30)))} فعالية — مرشد الآن`,
  };
}

export function generateVolunteerRamadanRota(): { tentEn: string; tentAr: string; nights: string; imam: Paired } {
  return {
    tentEn: "Iftar tent 4", tentAr: "خيمة إفطار ٤",
    nights: "30 nights",
    imam: { en: "Sheikh rotation", ar: "تناوب المشايخ" },
  };
}


// ============================================================ wave 33: fashion
// Abaya / thobe tailoring / styling. Paired EN ⇄ AR.

export function generateFashionAbaya(country?: Country): { cutEn: string; cutAr: string; fabricEn: string; fabricAr: string; size: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 2500);
  return {
    cutEn: pick(["Classic", "Butterfly", "Bisht-style"]) as string,
    cutAr: pick(["كلاسيك", "فراشة", "بشت"]) as string,
    fabricEn: pick(["Nida", "Crepe"]) as string,
    fabricAr: pick(["ندى", "كريب"]) as string,
    size: `S-${pick([52, 54, 56, 58, 60])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFashionThobeTailor(country?: Country): { fabricEn: string; fabricAr: string; collar: Paired; cuffs: Paired; priceEn: string; priceAr: string; days: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(180, 900);
  return {
    fabricEn: pick(["Swiss voile", "Japanese cotton"]) as string,
    fabricAr: pick(["فوال سويسري", "قطن ياباني"]) as string,
    collar: pick([{ en: "Chinese", ar: "صيني" }, { en: "Classic", ar: "كلاسيك" }]),
    cuffs: pick([{ en: "Single", ar: "مفرد" }, { en: "French double", ar: "فرنسي مزدوج" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    days: `${pick([3, 7, 14])} days`,
  };
}

export function generateFashionHijab(country?: Country): { styleEn: string; styleAr: string; fabricEn: string; fabricAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 400);
  return {
    styleEn: pick(["Shayla", "Khimar", "Turban"]) as string,
    styleAr: pick(["شيلة", "خمار", "توربان"]) as string,
    fabricEn: pick(["Chiffon", "Silk"]) as string,
    fabricAr: pick(["شيفون", "حرير"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFashionSizeChart(): Paired {
  return {
    en: `M: chest 100 / length 145 — try ${pick(["regular", "slim"]) as string}`,
    ar: `مقاس M: صدر ١٠٠ / طول ١٤٥ — جرّب ${pick(["عادي", "سلم"]) as string}`,
  };
}

export function generateFashionAlteration(country?: Country): { itemEn: string; itemAr: string; fixEn: string; fixAr: string; priceEn: string; priceAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 150);
  return {
    itemEn: "Thobe", itemAr: "ثوب",
    fixEn: pick(["Hem -2cm", "Taper sides"]) as string,
    fixAr: pick(["تقصير ٢سم", "تضييق الجوانب"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    eta: `${pick([1, 2, 3])} days`,
  };
}

export function generateFashionDryClean(country?: Country): { pieces: string; priceEn: string; priceAr: string; ready: string } {
  const c = country ?? pick(COUNTRIES);
  const pieces = int(1, 10);
  return {
    pieces: `${pieces} pcs`,
    priceEn: `${moneyFmt(pieces * 12)} ${c.currency}`, priceAr: moneyAr(pieces * 12, c.currency),
    ready: todayISO(int(1, 4)),
  };
}

export function generateFashionPersonalStylist(country?: Country): { stylistEn: string; stylistAr: string; session: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const s = generatePerson();
  const price = int(200, 1500);
  return {
    stylistEn: s.fullEn, stylistAr: s.fullAr,
    session: "90 min + lookbook",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFashionLookbook(): Paired {
  return {
    en: `Fall ${new Date().getFullYear()} — 24 looks`,
    ar: `خريف ${toArabicDigits(String(new Date().getFullYear()))} — ٢٤ إطلالة`,
  };
}

export function generateFashionRunwayShow(): { showEn: string; showAr: string; venueEn: string; venueAr: string; date: string } {
  return {
    showEn: "Riyadh Modest Week", showAr: "أسبوع الرياض للمحتشم",
    venueEn: "JAX District", venueAr: "حي جاكس",
    date: todayISO(int(10, 200)),
  };
}

export function generateFashionBoutiqueAppt(): { boutiqueEn: string; boutiqueAr: string; slot: string; stylistEn: string; stylistAr: string } {
  const s = generatePerson("f");
  return {
    boutiqueEn: pick(["DCH", "Lamar"]) as string,
    boutiqueAr: pick(["دي سي إتش", "لمار"]) as string,
    slot: `${todayISO(int(1, 30))} ${generateTime24()}`,
    stylistEn: s.fullEn, stylistAr: s.fullAr,
  };
}

export function generateFashionRentalDress(country?: Country): { dress: string; nights: string; priceEn: string; priceAr: string; depositEn: string; depositAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 1500);
  return {
    dress: "Evening gown M",
    nights: `${pick([1, 3, 7])} nights`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    depositEn: `${moneyFmt(price)} deposit`, depositAr: `تأمين ${moneyAr(price, c.currency)}`,
  };
}

export function generateFashionEmbroidery(country?: Country): { motifEn: string; motifAr: string; threads: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 600);
  return {
    motifEn: "Sadu diamond", motifAr: "معين السدو",
    threads: `${pick(["Silk", "Gold-plated"]) as string}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFashionShoeFit(): Paired {
  const eu = pick([40, 41, 42, 43, 44, 45]);
  return {
    en: `EU ${eu} → US ${(eu - 33).toFixed(0)} wide fit`,
    ar: `أوروبي ${toArabicDigits(String(eu))} ← أمريكي ${toArabicDigits(((eu - 33)).toFixed(0))} عريض`,
  };
}

export function generateFashionWatchService(country?: Country): { watch: string; serviceEn: string; serviceAr: string; priceEn: string; priceAr: string; days: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 900);
  return {
    watch: pick(["Rolex DJ", "Cartier Tank"]) as string,
    serviceEn: pick(["Full service", "Polish only"]) as string,
    serviceAr: pick(["صيانة كاملة", "تلميع فقط"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    days: `${pick([7, 14, 30])} days`,
  };
}

export function generateFashionPerfumeLayering(): Paired {
  return pick([
    { en: "Hindi oud + white musk", ar: "عود هندي + مسك أبيض" },
    { en: "Taif rose + amber", ar: "ورد طائفي + عنبر" },
  ]);
}

export function generateFashionGoldSouq(country?: Country): { gramEn: string; gramAr: string; makingEn: string; makingAr: string } {
  const c = country ?? pick(COUNTRIES);
  const g = 240 + R() * 60;
  return {
    gramEn: `${moneyFmt(g)} ${c.currency}/g`, gramAr: `${moneyAr(g, c.currency)}/غ`,
    makingEn: `Making ${moneyFmt(20 + R() * 60)} /g`, makingAr: `مصنعية ${moneyAr(20 + R() * 60, c.currency)}/غ`,
  };
}

export function generateFashionBagRepair(country?: Country): { bag: string; fixEn: string; fixAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 700);
  return {
    bag: "Leather tote",
    fixEn: "Strap restitch", fixAr: "إعادة خياطة الحزام",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFashionLinenPress(): Paired {
  return {
    en: `Monthly press ${int(10, 40)} thobes — pickup Sun`,
    ar: `كي شهري ${toArabicDigits(String(int(10, 40)))} ثوبًا — استلام الأحد`,
  };
}

export function generateFashionSeasonSale(country?: Country): { storeEn: string; storeAr: string; discount: string; till: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    storeEn: "Local boutique", storeAr: "بوتيك محلي",
    discount: `${pick([20, 30, 50, 70])}%`,
    till: todayISO(int(7, 60)),
  };
}

export function generateFashionStoreCredit(country?: Country): { storeEn: string; storeAr: string; amountEn: string; amountAr: string; expiry: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(100, 2000);
  return {
    storeEn: "Noon", storeAr: "نون",
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    expiry: todayISO(int(30, 365)),
  };
}

// ============================================================ wave 33: music
// Lessons / bands / studio. Paired EN ⇄ AR.

export function generateMusicOudLesson(country?: Country): { teacherEn: string; teacherAr: string; level: Paired; slot: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const t = generatePerson("m");
  const price = int(100, 400);
  return {
    teacherEn: t.fullEn, teacherAr: t.fullAr,
    level: pick([{ en: "Beginner maqamat", ar: "مقامات للمبتدئين" }, { en: "Samaai + taqasim", ar: "سماعي + تقاسيم" }]),
    slot: `Sat ${generateTime24()} 1h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicBandBooking(country?: Country): { bandEn: string; bandAr: string; genreEn: string; genreAr: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = pick([2, 3, 4]);
  const price = hours * int(800, 2500);
  return {
    bandEn: "Desert Groove", bandAr: "إيقاع الصحراء",
    genreEn: "Khaleeji fusion", genreAr: "فيوجن خليجي",
    hours: `${hours}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicStudioSlot(country?: Country): { studio: string; engineer: Paired; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = int(1, 12);
  const price = hours * int(150, 400);
  return {
    studio: `Room ${"AB"[int(0, 1)]} — treated`,
    engineer: { en: "Engineer included", ar: "مهندس مشمول" },
    hours: `${hours}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicVocalCoach(): { coachEn: string; coachAr: string; focus: Paired; slot: string } {
  const co = generatePerson();
  return {
    coachEn: co.fullEn, coachAr: co.fullAr,
    focus: { en: "Breath + mawwal", ar: "نفس + موال" },
    slot: `Mon ${generateTime24()} 45m`,
  };
}

export function generateMusicFestivalPass(country?: Country): { festEn: string; festAr: string; tier: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 2000);
  return {
    festEn: "Soundstorm", festAr: "ساوندستورم",
    tier: pick([{ en: "GA", ar: "عام" }, { en: "VIP terrace", ar: "تراس VIP" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicAlbumDrop(): { titleEn: string; titleAr: string; tracks: string; date: string } {
  return {
    titleEn: "Dunes at Dawn", titleAr: "كثبان الفجر",
    tracks: `${int(6, 14)} tracks`,
    date: todayISO(int(10, 300)),
  };
}

export function generateMusicStreamingRoyalties(country?: Country): { streams: string; payoutEn: string; payoutAr: string } {
  const c = country ?? pick(COUNTRIES);
  const streams = int(10000, 5000000);
  const payout = streams * 0.012;
  return {
    streams: streams.toLocaleString("en-US"),
    payoutEn: `${moneyFmt(payout)} ${c.currency}`, payoutAr: moneyAr(payout, c.currency),
  };
}

export function generateMusicBuskingPermit(): { locationEn: string; locationAr: string; date: string; feeEn: string; feeAr: string } {
  const fee = pick([0, 50, 100]);
  return {
    locationEn: "Boulevard City walk", locationAr: "ممشى البوليفارد",
    date: todayISO(int(1, 60)),
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} SAR`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, "SAR"),
  };
}

export function generateMusicInstrumentRental(country?: Country): { instrumentEn: string; instrumentAr: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const days = int(1, 30);
  const price = days * int(20, 80);
  return {
    instrumentEn: pick(["Oud (pro)", "Keyboard 61"]) as string,
    instrumentAr: pick(["عود (احترافي)", "أورج ٦١"]) as string,
    days: `${days}d`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicRepairShop(country?: Country): { instrument: string; fixEn: string; fixAr: string; priceEn: string; priceAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 600);
  return {
    instrument: "Oud",
    fixEn: "Bridge + strings", fixAr: "جسر + أوتار",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    eta: `${pick([2, 5, 10])} days`,
  };
}

export function generateMusicChoirPractice(): { choirEn: string; choirAr: string; day: string; venueEn: string; venueAr: string } {
  return {
    choirEn: "Riyadh Community Choir", choirAr: "كورال الرياض المجتمعي",
    day: "Tue 19:00",
    venueEn: "Music hub", venueAr: "مركز الموسيقى",
  };
}

export function generateMusicOpenMic(): { venueEn: string; venueAr: string; slot: string; signups: string } {
  return {
    venueEn: "Café Note", venueAr: "مقهى نوتة",
    slot: `Thu ${generateTime24()} 5 min`,
    signups: `${int(0, 20)}/15`,
  };
}

export function generateMusicPlaylistPitch(): Paired {
  return { en: "Pitched: Arabic indie — awaiting review", ar: "أُرسل: إندي عربي — بانتظار المراجعة" };
}

export function generateMusicCoverLicense(country?: Country): { song: string; feeEn: string; feeAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(500, 10000);
  return {
    song: "Classic mawwal (60s)",
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    status: pick([{ en: "Approved", ar: "معتمدة" }, { en: "Pending publisher", ar: "بانتظار الناشر" }]),
  };
}

export function generateMusicVideoExtra(country?: Country): { scene: string; callTime: string; payEn: string; payAr: string } {
  const c = country ?? pick(COUNTRIES);
  const pay = int(150, 800);
  return {
    scene: `Crowd ${pick(["A", "B"])}`,
    callTime: `${todayISO(int(1, 30))} 16:00`,
    payEn: `${moneyFmt(pay)} ${c.currency}`, payAr: moneyAr(pay, c.currency),
  };
}

export function generateMusicFanClub(): { club: string; members: string; perks: Paired } {
  return {
    club: "Abadi Army",
    members: `${int(1000, 200000).toLocaleString("en-US")}`,
    perks: { en: "Presale + soundcheck", ar: "بيع مسبق + تجربة صوت" },
  };
}

export function generateMusicMerchDrop(country?: Country): { itemEn: string; itemAr: string; sizes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 350);
  return {
    itemEn: "Tour tee", itemAr: "تيشيرت الجولة",
    sizes: "S–XXL",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMusicSoundcheck(): { venueEn: string; venueAr: string; time: string; duration: string } {
  return {
    venueEn: "Boulevard Hall", venueAr: "قاعة البوليفارد",
    time: generateTime24(),
    duration: "60 min",
  };
}

export function generateMusicEncoreVote(): Paired {
  return {
    en: `Encore? ${pick(["YES 82%", "YES 64%"]) as string}`,
    ar: `إعادة؟ ${pick(["نعم ٨٢٪", "نعم ٦٤٪"]) as string}`,
  };
}

export function generateMusicAfterparty(): { venueEn: string; venueAr: string; djEn: string; djAr: string; entryEn: string; entryAr: string } {
  const fee = pick([0, 100, 250]);
  return {
    venueEn: "White Lounge", venueAr: "الصالة البيضاء",
    djEn: "DJ Noor", djAr: "دي جي نور",
    entryEn: fee === 0 ? "Guest list" : `${moneyFmt(fee)} SAR`,
    entryAr: fee === 0 ? "قائمة ضيوف" : moneyAr(fee, "SAR"),
  };
}

// ============================================================ wave 33: film
// Shoot days / permits / edit. Paired EN ⇄ AR.

export function generateFilmScript(): { titleEn: string; titleAr: string; pages: string; draft: string; status: Paired } {
  return {
    titleEn: "Night of the Dunes", titleAr: "ليلة الكثبان",
    pages: `${int(70, 130)} pp`,
    draft: `D${int(1, 9)}`,
    status: pick([{ en: "Locked", ar: "مغلق" }, { en: "Rewrite", ar: "إعادة كتابة" }]),
  };
}

export function generateFilmShootDay(): { day: string; scenes: string; locationEn: string; locationAr: string; callTime: string } {
  return {
    day: `Day ${int(1, 40)}`,
    scenes: `Sc ${int(1, 120)}–${int(121, 140)}`,
    locationEn: pick(["AlUla canyon", "Jeddah old town"]) as string,
    locationAr: pick(["وادي العلا", "جدة القديمة"]) as string,
    callTime: "05:30",
  };
}

export function generateFilmCallSheet(): { callNo: string; crew: string; locationEn: string; locationAr: string; date: string } {
  return {
    callNo: `CS-${String(int(100, 999))}`,
    crew: `${int(20, 200)} crew`,
    locationEn: "AlUla", locationAr: "العلا",
    date: todayISO(int(1, 60)),
  };
}

export function generateFilmLocationPermit(country?: Country): { locationEn: string; locationAr: string; date: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(0, 20000);
  return {
    locationEn: "Al Balad alley 7", locationAr: "زقاق البلد ٧",
    date: todayISO(int(7, 180)),
    feeEn: fee === 0 ? "Free (heritage support)" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني (دعم تراثي)" : moneyAr(fee, c.currency),
  };
}

export function generateFilmCastingCall(country?: Country): { roleEn: string; roleAr: string; age: string; payEn: string; payAr: string; date: string } {
  const c = country ?? pick(COUNTRIES);
  const pay = int(300, 5000);
  return {
    roleEn: pick(["Bedouin elder", "Young diver"]) as string,
    roleAr: pick(["شيخ بدوي", "غواص شاب"]) as string,
    age: `${int(18, 80)}y`,
    payEn: `${moneyFmt(pay)} ${c.currency}/day`, payAr: `${moneyAr(pay, c.currency)}/يوم`,
    date: todayISO(int(3, 90)),
  };
}

export function generateFilmExtraBooking(country?: Country): { scene: string; count: string; payEn: string; payAr: string } {
  const c = country ?? pick(COUNTRIES);
  const pay = int(150, 600);
  return {
    scene: "Souk crowd",
    count: `${int(10, 300)} extras`,
    payEn: `${moneyFmt(pay)} ${c.currency}/day`, payAr: `${moneyAr(pay, c.currency)}/يوم`,
  };
}

export function generateFilmEquipmentRental(country?: Country): { kit: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const days = int(1, 30);
  const price = days * int(800, 3000);
  return {
    kit: "Alexa + anamorphic",
    days: `${days}d`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFilmAerialUnit(country?: Country): { drone: string; pilot: Paired; permit: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(500, 5000);
  return {
    drone: "Inspire 3",
    pilot: { en: "Licensed GACA", ar: "مرخص من الطيران المدني" },
    permit: `GACA-${String(int(10000, 99999))}`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateFilmEditSuite(): { suite: string; hours: string; editorEn: string; editorAr: string } {
  const ed = generatePerson();
  return {
    suite: `Suite ${"AB"[int(0, 1)]}`,
    hours: `${int(4, 200)}h logged`,
    editorEn: ed.fullEn, editorAr: ed.fullAr,
  };
}

export function generateFilmColorGrade(): Paired {
  return {
    en: `Desert LUT v${int(1, 9)} — ${pick(["approved", "1 note"]) as string}`,
    ar: `لوت صحراوي v${toArabicDigits(String(int(1, 9)))} — ${pick(["معتمد", "ملاحظة واحدة"]) as string}`,
  };
}

export function generateFilmSubtitleOrder(country?: Country): { minutes: string; langs: string; priceEn: string; priceAr: string; due: string } {
  const c = country ?? pick(COUNTRIES);
  const mins = int(30, 180);
  return {
    minutes: `${mins} min`,
    langs: "AR↔EN",
    priceEn: `${moneyFmt(mins * 12)} ${c.currency}`, priceAr: moneyAr(mins * 12, c.currency),
    due: todayISO(int(3, 30)),
  };
}

export function generateFilmDubSession(): { studio: string; hours: string; directorEn: string; directorAr: string } {
  const d = generatePerson();
  return {
    studio: "Dub Room 2",
    hours: `${int(1, 8)}h`,
    directorEn: d.fullEn, directorAr: d.fullAr,
  };
}

export function generateFilmPosterKeyart(): { size: string; designerEn: string; designerAr: string; rounds: string } {
  const d = generatePerson();
  return {
    size: "27×40in",
    designerEn: d.fullEn, designerAr: d.fullAr,
    rounds: `R${int(1, 6)}`,
  };
}

export function generateFilmTrailerCut(): { cutdown: string; duration: string; due: string } {
  return {
    cutdown: `Trailer ${pick([1, 2])}`,
    duration: `${pick([60, 90, 150])}s`,
    due: todayISO(int(3, 45)),
  };
}

export function generateFilmFestivalSubmission(country?: Country): { festivalEn: string; festivalAr: string; feeEn: string; feeAr: string; deadline: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 50, 120]);
  return {
    festivalEn: "Red Sea IFF", festivalAr: "مهرجان البحر الأحمر",
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
    deadline: todayISO(int(10, 200)),
    status: pick([{ en: "Submitted", ar: "مُقدم" }, { en: "Selected", ar: "مُختار" }]),
  };
}

export function generateFilmPremiereInvite(): { filmEn: string; filmAr: string; venueEn: string; venueAr: string; date: string; seat: string } {
  return {
    filmEn: "Night of the Dunes", filmAr: "ليلة الكثبان",
    venueEn: "Vox Red Sea", venueAr: "فوكس البحر الأحمر",
    date: todayISO(int(5, 200)),
    seat: `${"ABC"[int(0, 2)]}${int(1, 30)}`,
  };
}

export function generateFilmPressJunket(): { junket: string; outletEn: string; outletAr: string; slot: string } {
  return {
    junket: `Day ${int(1, 3)}`,
    outletEn: pick(["MBC", "Arab News"]) as string,
    outletAr: pick(["إم بي سي", "عرب نيوز"]) as string,
    slot: `${generateTime24()} 10 min`,
  };
}

export function generateFilmBoxOffice(country?: Country): { weekend: string; admissions: string; grossEn: string; grossAr: string } {
  const c = country ?? pick(COUNTRIES);
  const gross = int(500000, 20000000);
  return {
    weekend: `${todayISO(int(-14, 0))}→${todayISO(0)}`,
    admissions: int(20000, 900000).toLocaleString("en-US"),
    grossEn: `${moneyFmt(gross)} ${c.currency}`, grossAr: moneyAr(gross, c.currency),
  };
}

export function generateFilmStreamingDeal(country?: Country): { platformEn: string; platformAr: string; window: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(200000, 9000000);
  return {
    platformEn: pick(["Shahid", "Netflix MENA"]) as string,
    platformAr: pick(["شاهد", "نتفليكس الشرق"]) as string,
    window: `${pick([6, 12, 24])} months`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateFilmWrapParty(): { venueEn: string; venueAr: string; date: string; guests: string } {
  return {
    venueEn: "Desert camp", venueAr: "مخيم صحراوي",
    date: todayISO(int(3, 120)),
    guests: `${int(50, 400)} guests`,
  };
}

// ============================================================ wave 33: photography
// Sessions / studios / prints. Paired EN ⇄ AR.

export function generatePhotoSession(country?: Country): { typeEn: string; typeAr: string; photographerEn: string; photographerAr: string; duration: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const ph = generatePerson();
  const price = int(300, 3000);
  return {
    typeEn: pick(["Wedding", "Newborn", "Product"]) as string,
    typeAr: pick(["زفاف", "مواليد", "منتجات"]) as string,
    photographerEn: ph.fullEn, photographerAr: ph.fullAr,
    duration: `${pick([1, 2, 4, 8])}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoStudioRental(country?: Country): { studio: string; hours: string; priceEn: string; priceAr: string; backdrop: Paired } {
  const c = country ?? pick(COUNTRIES);
  const hours = int(1, 12);
  return {
    studio: `Studio ${"ABC"[int(0, 2)]} — cyclorama`,
    hours: `${hours}h`,
    priceEn: `${moneyFmt(hours * 120)} ${c.currency}`, priceAr: moneyAr(hours * 120, c.currency),
    backdrop: { en: "White + beige", ar: "أبيض + بيج" },
  };
}

export function generatePhotoPrints(country?: Country): { size: string; qty: string; priceEn: string; priceAr: string; finish: Paired } {
  const c = country ?? pick(COUNTRIES);
  const qty = int(10, 500);
  return {
    size: pick(["4×6in", "A4", "30×40cm"]) as string,
    qty: `${qty}`,
    priceEn: `${moneyFmt(qty * 2)} ${c.currency}`, priceAr: moneyAr(qty * 2, c.currency),
    finish: pick([{ en: "Matte", ar: "مطفي" }, { en: "Glossy", ar: "لامع" }]),
  };
}

export function generatePhotoAlbum(country?: Country): { pages: string; cover: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 2500);
  return {
    pages: `${pick([20, 40, 80])} pages`,
    cover: pick([{ en: "Italian leather", ar: "جلد إيطالي" }, { en: "Linen", ar: "كتان" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoAerialPermit(country?: Country): { areaEn: string; areaAr: string; date: string; feeEn: string; feeAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 200, 500]);
  return {
    areaEn: "AlUla heritage zone", areaAr: "منطقة العلا التراثية",
    date: todayISO(int(7, 120)),
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "No-fly window", ar: "نافذة حظر" }]),
  };
}

export function generatePhotoPassportBooth(country?: Country): { photos: string; priceEn: string; priceAr: string; waitMin: string } {
  const c = country ?? pick(COUNTRIES);
  const price = pick([15, 25, 40]);
  return {
    photos: "6 pcs",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    waitMin: `${int(0, 20)} min`,
  };
}

export function generatePhotoProductShoot(country?: Country): { skus: string; shots: string; priceEn: string; priceAr: string; turnaround: string } {
  const c = country ?? pick(COUNTRIES);
  const skus = int(1, 100);
  return {
    skus: `${skus} SKUs`,
    shots: `${skus * 3} shots`,
    priceEn: `${moneyFmt(skus * 25)} ${c.currency}`, priceAr: moneyAr(skus * 25, c.currency),
    turnaround: `${int(2, 14)} days`,
  };
}

export function generatePhotoFoodShoot(country?: Country): { dishes: string; stylist: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const dishes = int(3, 20);
  return {
    dishes: `${dishes} dishes`,
    stylist: { en: "Included", ar: "مشمول" },
    priceEn: `${moneyFmt(dishes * 150)} ${c.currency}`, priceAr: moneyAr(dishes * 150, c.currency),
  };
}

export function generatePhotoRealEstateShoot(country?: Country): { beds: string; drone: Paired; priceEn: string; priceAr: string; delivery: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 2000);
  return {
    beds: `${pick([1, 2, 3, 4, 5])}BR`,
    drone: { en: "+ drone", ar: "+ درون" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    delivery: "48h",
  };
}

export function generatePhotoCarShoot(country?: Country): { car: string; locationEn: string; locationAr: string; goldenHour: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const car = generateCarMakeModel();
  const price = int(800, 5000);
  return {
    car: `${car.makeEn} ${car.year}`,
    locationEn: "Desert road", locationAr: "طريق صحراوي",
    goldenHour: "17:30–18:30",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoNewbornShoot(country?: Country): { ageDays: string; wraps: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 1800);
  return {
    ageDays: `${int(5, 21)} days old`,
    wraps: `${pick([2, 3, 4])} wraps`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoGraduationShoot(country?: Country): { gown: string; campusEn: string; campusAr: string; priceEn: string; priceAr: string; prints: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 1200);
  return {
    gown: "Black gown + cap",
    campusEn: "KSU", campusAr: "جامعة الملك سعود",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    prints: "10 prints",
  };
}

export function generatePhotoSportsGallery(): { match: string; shots: string; delivery: string } {
  return {
    match: "FLC vs NSR",
    shots: `${int(200, 3000)} shots`,
    delivery: "Same night",
  };
}

export function generatePhotoExhibitionPrint(country?: Country): { print: string; edition: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 5000);
  return {
    print: "Desert minimal 60×90",
    edition: `Ed ${int(1, 50)}/50`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoBackupVault(): { tb: string; copies: string; verified: Paired } {
  return {
    tb: `${(1 + R() * 19).toFixed(0)} TB`,
    copies: "3-2-1",
    verified: { en: "Checksum OK", ar: "البصمة سليمة" },
  };
}

export function generatePhotoCulling(): { shots: string; keepers: string; turnaround: string } {
  const shots = int(500, 8000);
  const keep = Math.round(shots * (0.05 + R() * 0.2));
  return {
    shots: shots.toLocaleString("en-US"),
    keepers: keep.toLocaleString("en-US"),
    turnaround: `${int(1, 7)} days`,
  };
}

export function generatePhotoRetouchPack(country?: Country): { images: string; revisions: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const images = int(5, 100);
  return {
    images: `${images}`,
    revisions: "2 rounds",
    priceEn: `${moneyFmt(images * 15)} ${c.currency}`, priceAr: moneyAr(images * 15, c.currency),
  };
}

export function generatePhotoWorkshopSeat(country?: Country): { topic: string; coachEn: string; coachAr: string; slot: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const co = generatePerson();
  const price = int(150, 900);
  return {
    topic: "Lightroom desert tones",
    coachEn: co.fullEn, coachAr: co.fullAr,
    slot: `Fri ${generateTime24()} 3h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhotoModelRelease(country?: Country): { modelEn: string; modelAr: string; usage: Paired; feeEn: string; feeAr: string; signed: Paired } {
  const c = country ?? pick(COUNTRIES);
  const m = generatePerson();
  const fee = int(200, 2000);
  return {
    modelEn: m.fullEn, modelAr: m.fullAr,
    usage: { en: "Commercial 1y", ar: "تجاري سنة" },
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    signed: { en: "E-signed", ar: "موقع إلكترونيًا" },
  };
}

export function generatePhotoSunsetSlot(): { locationEn: string; locationAr: string; goldenHour: string; crowd: Paired } {
  return {
    locationEn: "Edge of the World", locationAr: "نهاية العالم",
    goldenHour: "17:45–18:30",
    crowd: { en: "Moderate — weekday", ar: "متوسط — أيام الأسبوع" },
  };
}


// ============================================================ wave 34: publishing
// Manuscripts / print / royalties / fairs. Paired EN ⇄ AR.

export function generatePublishManuscript(): { titleEn: string; titleAr: string; authorEn: string; authorAr: string; words: string; status: Paired } {
  const a = generatePerson();
  return {
    titleEn: pick(["Desert Light", "The Date Palm House"]) as string,
    titleAr: pick(["نور الصحراء", "بيت النخلة"]) as string,
    authorEn: a.fullEn, authorAr: a.fullAr,
    words: `${int(20000, 120000).toLocaleString("en-US")} words`,
    status: pick([{ en: "Editing", ar: "تحرير" }, { en: "Layout", ar: "إخراج" }]),
  };
}

export function generatePublishIsbnRequest(): { titleEn: string; titleAr: string; isbn: string; publisherEn: string; publisherAr: string; status: Paired } {
  return {
    titleEn: "Desert Light", titleAr: "نور الصحراء",
    isbn: generateIsbn13(),
    publisherEn: "Obeikan", publisherAr: "العبيكان",
    status: pick([{ en: "Assigned", ar: "مخصص" }, { en: "Pending deposit", ar: "بانتظار الإيداع" }]),
  };
}

export function generatePublishPrintRun(country?: Country): { copies: string; printerEn: string; printerAr: string; costEn: string; costAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const copies = pick([1000, 3000, 5000, 10000]);
  const cost = copies * (4 + R() * 6);
  return {
    copies: copies.toLocaleString("en-US"),
    printerEn: "Riyadh Print House", printerAr: "مطابع الرياض",
    costEn: `${moneyFmt(cost)} ${c.currency}`, costAr: moneyAr(cost, c.currency),
    eta: todayISO(int(14, 90)),
  };
}

export function generatePublishRoyalty(country?: Country): { rate: string; copiesSold: string; payoutEn: string; payoutAr: string } {
  const c = country ?? pick(COUNTRIES);
  const sold = int(500, 50000);
  const payout = sold * (2 + R() * 8);
  return {
    rate: `${pick([8, 10, 12, 15])}%`,
    copiesSold: sold.toLocaleString("en-US"),
    payoutEn: `${moneyFmt(payout)} ${c.currency}`, payoutAr: moneyAr(payout, c.currency),
  };
}

export function generatePublishEditingRound(): { round: string; editorEn: string; editorAr: string; due: string; status: Paired } {
  const ed = generatePerson();
  return {
    round: `R${int(1, 4)}`,
    editorEn: ed.fullEn, editorAr: ed.fullAr,
    due: todayISO(int(7, 90)),
    status: pick([{ en: "In markup", ar: "بالتصحيح" }, { en: "Clean", ar: "نظيفة" }]),
  };
}

export function generatePublishCoverBrief(): { conceptEn: string; conceptAr: string; designerEn: string; designerAr: string; due: string } {
  const d = generatePerson();
  return {
    conceptEn: "Minimal dunes + gold foil", conceptAr: "كثبان بسيطة + ذهبي",
    designerEn: d.fullEn, designerAr: d.fullAr,
    due: todayISO(int(7, 60)),
  };
}

export function generatePublishChapter(): { no: string; titleEn: string; titleAr: string; words: string } {
  return {
    no: `Ch ${int(1, 30)}`,
    titleEn: pick(["The Well", "Harvest Moon"]) as string,
    titleAr: pick(["البئر", "قمر الحصاد"]) as string,
    words: `${int(1500, 9000).toLocaleString("en-US")}`,
  };
}

export function generatePublishTranslationRights(country?: Country): { lang: Paired; publisherEn: string; publisherAr: string; advanceEn: string; advanceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const adv = int(5000, 200000);
  return {
    lang: pick([{ en: "Urdu", ar: "أردية" }, { en: "Malay", ar: "ملايو" }]),
    publisherEn: "Regional house", publisherAr: "دار إقليمية",
    advanceEn: `${moneyFmt(adv)} ${c.currency}`, advanceAr: moneyAr(adv, c.currency),
  };
}

export function generatePublishLaunchEvent(): { venueEn: string; venueAr: string; date: string; guests: string } {
  return {
    venueEn: "King Fahd Library hall", venueAr: "قاعة مكتبة الملك فهد",
    date: `${todayISO(int(10, 200))} 19:00`,
    guests: `${int(50, 800)} guests`,
  };
}

export function generatePublishBestsellerRank(): { list: string; rank: string; weeks: string } {
  return {
    list: pick(["Jarir Top 10", "Noon Books"]) as string,
    rank: `#${int(1, 10)}`,
    weeks: `${int(1, 40)}w`,
  };
}

export function generatePublishReviewQuote(): Paired {
  return pick([
    { en: '"A quiet triumph" — press', ar: "«انتصار هادئ» — الصحافة" },
    { en: '"Reads in one sitting" — blog', ar: "«يُقرأ بجلسة واحدة» — مدونة" },
  ]);
}

export function generatePublishLibraryOrder(): { copies: string; libraryEn: string; libraryAr: string; discount: string } {
  return {
    copies: `${int(10, 500)}`,
    libraryEn: "KFUPM Library", libraryAr: "مكتبة الملك فهد للبترول",
    discount: `${pick([10, 20, 30])}%`,
  };
}

export function generatePublishEbookPrice(country?: Country): { listEn: string; listAr: string; saleEn: string; saleAr: string } {
  const c = country ?? pick(COUNTRIES);
  const list = int(20, 90);
  const sale = Math.round(list * 0.7);
  return {
    listEn: `${moneyFmt(list)} ${c.currency}`, listAr: moneyAr(list, c.currency),
    saleEn: `${moneyFmt(sale)} ${c.currency}`, saleAr: moneyAr(sale, c.currency),
  };
}

export function generatePublishAudiobook(): { narratorEn: string; narratorAr: string; hours: string; studio: string } {
  const n = generatePerson();
  return {
    narratorEn: n.fullEn, narratorAr: n.fullAr,
    hours: `${(3 + R() * 12).toFixed(1)}h`,
    studio: `Studio ${"AB"[int(0, 1)]}`,
  };
}

export function generatePublishReprint(): { edition: string; fixes: string; qty: string } {
  return {
    edition: `Ed ${int(2, 9)}`,
    fixes: `${int(0, 40)} typos fixed`,
    qty: int(1000, 10000).toLocaleString("en-US"),
  };
}

export function generatePublishReturns(country?: Country): { copies: string; reason: Paired; creditEn: string; creditAr: string } {
  const c = country ?? pick(COUNTRIES);
  const copies = int(10, 2000);
  return {
    copies: copies.toLocaleString("en-US"),
    reason: pick([{ en: "Overstock", ar: "فائض مخزون" }, { en: "Damaged", ar: "تالف" }]),
    creditEn: `${moneyFmt(copies * 12)} ${c.currency}`, creditAr: moneyAr(copies * 12, c.currency),
  };
}

export function generatePublishFairSlot(): { fairEn: string; fairAr: string; booth: string; dates: string } {
  return {
    fairEn: "Riyadh Book Fair", fairAr: "معرض الرياض للكتاب",
    booth: `H${int(1, 9)}-${int(10, 99)}`,
    dates: `${todayISO(int(20, 200))}→${todayISO(int(25, 210))}`,
  };
}

export function generatePublishSchoolAdoption(): { title: string; schools: string; copies: string } {
  return {
    title: "Desert Light",
    schools: `${int(5, 200)} schools`,
    copies: int(500, 50000).toLocaleString("en-US"),
  };
}

export function generatePublishPiracyTakedown(): { link: string; host: Paired; status: Paired } {
  return {
    link: `https://dl.example/${generateHex(8)}`,
    host: { en: "File host", ar: "مستضيف ملفات" },
    status: pick([{ en: "Removed", ar: "أُزيل" }, { en: "Disputed", ar: "متنازع عليه" }]),
  };
}

export function generatePublishAuthorTour(): { cities: string; dates: string; escort: Paired } {
  return {
    cities: "Riyadh → Jeddah → Dammam",
    dates: `${todayISO(int(10, 100))}→${todayISO(int(20, 120))}`,
    escort: { en: "Publisher escort", ar: "مرافق من الناشر" },
  };
}

// ============================================================ wave 34: marketing
// Campaigns / SEO / ads / research. Paired EN ⇄ AR.

export function generateMarketingCampaign(country?: Country): { nameEn: string; nameAr: string; channel: Paired; budgetEn: string; budgetAr: string; dates: string } {
  const c = country ?? pick(COUNTRIES);
  const budget = int(10000, 900000);
  return {
    nameEn: pick(["Ramadan push", "Back to school"]) as string,
    nameAr: pick(["دفعة رمضان", "العودة للمدارس"]) as string,
    channel: pick([{ en: "Snap + TikTok", ar: "سناب + تيك توك" }, { en: "Google + X", ar: "جوجل + إكس" }]),
    budgetEn: `${moneyFmt(budget)} ${c.currency}`, budgetAr: moneyAr(budget, c.currency),
    dates: `${todayISO(int(1, 30))}→${todayISO(int(31, 90))}`,
  };
}

export function generateMarketingBrief(): { objective: Paired; audience: string; kpi: Paired } {
  return {
    objective: { en: "+20% checkouts", ar: "+٢٠٪ إتمام طلبات" },
    audience: "18–34, Riyadh/Jeddah",
    kpi: { en: "ROAS ≥ 4", ar: "عائد ≥ ٤" },
  };
}

export function generateMarketingPersona(): { nameEn: string; nameAr: string; age: string; pain: Paired; channel: Paired } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    age: `${int(18, 55)}`,
    pain: { en: "Late delivery", ar: "تأخر التوصيل" },
    channel: { en: "TikTok", ar: "تيك توك" },
  };
}

export function generateMarketingContentCalendar(): { week: string; posts: string; themes: Paired } {
  return {
    week: `W${int(1, 52)}`,
    posts: `${pick([3, 5, 7])}/week`,
    themes: { en: "UGC + offers + BTS", ar: "محتوى عملاء + عروض + كواليس" },
  };
}

export function generateMarketingSeoKeyword(): { keyword: string; volume: string; difficulty: string } {
  return {
    keyword: pick(["عباية سوداء", "thobe tailor Riyadh"]) as string,
    volume: `${int(1000, 200000).toLocaleString("en-US")}/mo`,
    difficulty: `${int(5, 95)}/100`,
  };
}

export function generateMarketingAdGroup(country?: Country): { adgroup: string; cpcEn: string; cpcAr: string; ctr: string } {
  const c = country ?? pick(COUNTRIES);
  const cpc = 0.5 + R() * 8;
  return {
    adgroup: "Brand — exact",
    cpcEn: `${moneyFmt(cpc)} ${c.currency}`, cpcAr: moneyAr(cpc, c.currency),
    ctr: `${(1 + R() * 9).toFixed(1)}%`,
  };
}

export function generateMarketingEmailDrip(): { step: string; subject: Paired; openRate: string } {
  return {
    step: `D+${pick([0, 1, 3, 7])}`,
    subject: pick([
      { en: "Your cart misses you — 10% off", ar: "سلتك تفتقدك — خصم ١٠٪" },
      { en: "New Ramadan hours", ar: "ساعات رمضان الجديدة" },
    ]),
    openRate: `${(15 + R() * 50).toFixed(1)}%`,
  };
}

export function generateMarketingLandingTest(): { variant: string; convRate: string; winner: Paired } {
  return {
    variant: `B — short form`,
    convRate: `${(2 + R() * 10).toFixed(1)}%`,
    winner: { en: "B wins 95% sig.", ar: "B يفوز بدلالة ٩٥٪" },
  };
}

export function generateMarketingInfluencerDeal(country?: Country): { handle: string; followers: string; feeEn: string; feeAr: string; deliverable: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(1000, 100000);
  return {
    handle: `@${generateUsername("lifestyle", "ksa")}`,
    followers: `${int(10, 5000)}K`,
    feeEn: `${moneyFmt(fee)} ${c.currency}/post`, feeAr: `${moneyAr(fee, c.currency)}/منشور`,
    deliverable: { en: "1 Reel + 3 Stories", ar: "ريل ١ + ٣ ستوري" },
  };
}

export function generateMarketingPromoBlast(): { code: string; discount: string; ends: string } {
  return {
    code: `MKT${int(10, 50)}`,
    discount: `${pick([10, 15, 20, 30])}%`,
    ends: todayISO(int(2, 30)),
  };
}

export function generateMarketingWebinar(): { titleEn: string; titleAr: string; date: string; registrants: string } {
  return {
    titleEn: "Checkout teardown live", titleAr: "تشريح الدفع مباشر",
    date: `${todayISO(int(7, 90))} 19:00`,
    registrants: `${int(50, 5000)}`,
  };
}

export function generateMarketingSurveyBlast(): { responses: string; incentive: Paired; closeDate: string } {
  return {
    responses: `${int(100, 20000)}`,
    incentive: { en: "10% coupon", ar: "قسيمة ١٠٪" },
    closeDate: todayISO(int(5, 45)),
  };
}

export function generateMarketingFocusGroup(): { segment: string; venueEn: string; venueAr: string; date: string; incentiveEn: string; incentiveAr: string } {
  const fee = int(150, 600);
  return {
    segment: "Mums 25–40",
    venueEn: "Riyadh hub room B", venueAr: "قاعة الرياض ب",
    date: todayISO(int(5, 60)),
    incentiveEn: `${moneyFmt(fee)} SAR`, incentiveAr: moneyAr(fee, "SAR"),
  };
}

export function generateMarketingBillboard(country?: Country): { locationEn: string; locationAr: string; weeks: string; priceEn: string; priceAr: string; impressions: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(20000, 400000);
  return {
    locationEn: "King Fahd Rd unipole", locationAr: "لوحة طريق الملك فهد",
    weeks: `${pick([2, 4, 8])}w`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    impressions: `${int(500000, 9000000).toLocaleString("en-US")}`,
  };
}

export function generateMarketingRadioSpot(country?: Country): { station: string; secs: string; plays: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const plays = int(10, 300);
  return {
    station: pick(["MBC FM", "Rotana"]) as string,
    secs: `${pick([15, 30, 60])}s`,
    plays: `${plays}`,
    priceEn: `${moneyFmt(plays * 120)} ${c.currency}`, priceAr: moneyAr(plays * 120, c.currency),
  };
}

export function generateMarketingSmsBlast(country?: Country): { segments: string; chars: string; costEn: string; costAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const segs = int(5000, 500000);
  return {
    segments: segs.toLocaleString("en-US"),
    chars: "140",
    costEn: `${moneyFmt(segs * 0.08)} ${c.currency}`, costAr: moneyAr(segs * 0.08, c.currency),
    eta: `${int(1, 12)}h`,
  };
}

export function generateMarketingReferralProgram(country?: Country): { rewardEn: string; rewardAr: string; threshold: string; payout: Paired } {
  const c = country ?? pick(COUNTRIES);
  const reward = int(25, 300);
  return {
    rewardEn: `${moneyFmt(reward)} ${c.currency}`, rewardAr: moneyAr(reward, c.currency),
    threshold: `${pick([1, 3, 5])} paid friends`,
    payout: { en: "Wallet credit", ar: "رصيد محفظة" },
  };
}

export function generateMarketingBrandAudit(): { score: string; gaps: string; priority: Paired } {
  return {
    score: `${int(40, 98)}/100`,
    gaps: `${int(1, 12)} gaps`,
    priority: { en: "Fix checkout copy first", ar: "أصلح نص الدفع أولًا" },
  };
}

export function generateMarketingCompetitorWatch(): { brand: string; move: Paired; impact: Paired } {
  return {
    brand: pick(["Noon", "Extra", "Zid"]) as string,
    move: { en: "Free returns 30d", ar: "إرجاع مجاني ٣٠ يومًا" },
    impact: { en: "Watch conversion", ar: "راقب التحويل" },
  };
}

export function generateMarketingMonthlyReport(country?: Country): { spendEn: string; spendAr: string; leads: string; roas: string } {
  const c = country ?? pick(COUNTRIES);
  const spend = int(20000, 900000);
  return {
    spendEn: `${moneyFmt(spend)} ${c.currency}`, spendAr: moneyAr(spend, c.currency),
    leads: int(500, 100000).toLocaleString("en-US"),
    roas: `${(2 + R() * 6).toFixed(1)}x`,
  };
}

// ============================================================ wave 34: support
// Tickets / SLA / CSAT. Paired EN ⇄ AR.

export function generateSupportTicket(): { id: string; channel: Paired; priority: Paired; status: Paired } {
  return {
    id: `T-${String(int(100000, 999999))}`,
    channel: pick([{ en: "WhatsApp", ar: "واتساب" }, { en: "X DM", ar: "خاص إكس" }, { en: "Phone", ar: "هاتف" }]),
    priority: pick([{ en: "P1", ar: "أولى" }, { en: "P2", ar: "ثانية" }, { en: "P3", ar: "ثالثة" }]),
    status: pick([{ en: "Open", ar: "مفتوح" }, { en: "Pending vendor", ar: "بانتظار المورد" }, { en: "Resolved", ar: "محلول" }]),
  };
}

export function generateSupportSlaClock(): { breachIn: string; policy: string; status: Paired } {
  return {
    breachIn: `${int(1, 72)}h`,
    policy: pick(["P1 4h", "P2 24h", "P3 72h"]) as string,
    status: pick([{ en: "On track", ar: "ضمن المسار" }, { en: "At risk", ar: "معرض للخرق" }]),
  };
}

export function generateSupportCsat(): { score: string; comment: Paired; agentEn: string; agentAr: string } {
  const a = generatePerson();
  return {
    score: `${int(1, 5)}/5`,
    comment: pick([{ en: "Fast + polite", ar: "سريع + مهذب" }, { en: "Asked twice", ar: "سأل مرتين" }]),
    agentEn: a.fullEn, agentAr: a.fullAr,
  };
}

export function generateSupportEscalation(): { ticket: string; from: string; to: string; reason: Paired } {
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    from: "L1",
    to: "L2",
    reason: pick([{ en: "Refund > 5k", ar: "استرداد > ٥ آلاف" }, { en: "Legal threat", ar: "تهديد قانوني" }]),
  };
}

export function generateSupportMacroReply(): Paired {
  return pick([
    { en: "Thanks — checking now, update in 2h", ar: "شكرًا — أتحقق الآن، تحديث خلال ساعتين" },
    { en: "Refund issued 3–5 days", ar: "تم إصدار الاسترداد ٣–٥ أيام" },
  ]);
}

export function generateSupportKnowledgeArticle(): { titleEn: string; titleAr: string; views: string; helpfulPct: string } {
  return {
    titleEn: "Track your order", titleAr: "تتبع طلبك",
    views: int(1000, 200000).toLocaleString("en-US"),
    helpfulPct: `${int(50, 99)}%`,
  };
}

export function generateSupportLiveChat(): { queue: string; waitMin: string; agentEn: string; agentAr: string } {
  const a = generatePerson();
  return {
    queue: `${int(0, 200)} waiting`,
    waitMin: `${int(0, 25)} min`,
    agentEn: a.fullEn, agentAr: a.fullAr,
  };
}

export function generateSupportCallback(): { ticket: string; number: string; slot: string; status: Paired } {
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    number: generatePhone(pick(COUNTRIES)),
    slot: `${todayISO(int(0, 3))} ${generateTime24()}`,
    status: pick([{ en: "Scheduled", ar: "مجدولة" }, { en: "Done", ar: "تمت" }]),
  };
}

export function generateSupportRefundApproval(country?: Country): { ticket: string; amountEn: string; amountAr: string; approverEn: string; approverAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(20, 9000);
  const ap = generatePerson();
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    approverEn: ap.fullEn, approverAr: ap.fullAr,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Needs L2", ar: "يحتاج مستوى ٢" }]),
  };
}

export function generateSupportWarrantyCheck(): { serial: string; validTill: string; coverage: Paired } {
  return {
    serial: `SN${String(int(10000000, 99999999))}`,
    validTill: todayISO(int(30, 700)),
    coverage: pick([{ en: "Parts + labor", ar: "قطع + عمل" }, { en: "Expired", ar: "منتهية" }]),
  };
}

export function generateSupportRmaLabel(): { rma: string; courierEn: string; courierAr: string; eta: string } {
  return {
    rma: `RMA-${String(int(10000, 99999))}`,
    courierEn: pick(["SMSA", "Aramex"]) as string,
    courierAr: pick(["سمسا", "أرامكس"]) as string,
    eta: todayISO(int(2, 14)),
  };
}

export function generateSupportOutageNotice(): Paired {
  return pick([
    { en: "Checkout degraded — retry", ar: "الدفع متدهور — أعد المحاولة" },
    { en: "Resolved 14:20", ar: "تم الحل ١٤:٢٠" },
  ]);
}

export function generateSupportStatusUpdate(): { ticket: string; ageHrs: string; update: Paired } {
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    ageHrs: `${int(1, 120)}h`,
    update: { en: "Waiting on courier scan", ar: "بانتظار مسح الناقل" },
  };
}

export function generateSupportChurnRisk(): { account: string; health: Paired; action: Paired } {
  return {
    account: `ACC-${int(1000, 9999)}`,
    health: { en: "At risk — 2 late tickets", ar: "معرض — تذكرتان متأخرتان" },
    action: { en: "Call + credit 100", ar: "اتصل + رصيد ١٠٠" },
  };
}

export function generateSupportQaReview(): { ticket: string; score: string; feedback: Paired } {
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    score: `${int(60, 100)}/100`,
    feedback: pick([{ en: "Empathy good, no ETA given", ar: "تعاطف جيد، بلا موعد" }, { en: "Perfect", ar: "مثالي" }]),
  };
}

export function generateSupportCoachingTip(): Paired {
  return pick([
    { en: "Always give an ETA", ar: "أعطِ موعدًا دائمًا" },
    { en: "Summarize before closing", ar: "لخص قبل الإغلاق" },
  ]);
}

export function generateSupportAfterHours(): Paired {
  return { en: "After 22:00 — bot + on-call", ar: "بعد ٢٢:٠٠ — بوت + مناوب" };
}

export function generateSupportLanguageLine(): { lang: Paired; waitMin: string; interpreter: string } {
  return {
    lang: pick([{ en: "Urdu", ar: "أردية" }, { en: "Tagalog", ar: "تاجالوج" }]),
    waitMin: `${int(0, 15)} min`,
    interpreter: `IN-${int(100, 999)}`,
  };
}

export function generateSupportVipQueue(): { tier: string; sla: string; agentEn: string; agentAr: string } {
  const a = generatePerson();
  return {
    tier: pick(["Gold", "VIP"]) as string,
    sla: "15 min",
    agentEn: a.fullEn, agentAr: a.fullAr,
  };
}

export function generateSupportClosureSurvey(): { ticket: string; rating: string; comment: Paired } {
  return {
    ticket: `T-${String(int(100000, 999999))}`,
    rating: `${int(1, 5)}/5`,
    comment: { en: "Thanks!", ar: "شكرًا!" },
  };
}

// ============================================================ wave 34: crypto
// Wallets / gas / staking / bridges. Test vectors only, no advice. Paired EN ⇄ AR.

export function generateCryptoWallet(): { address: string; chain: string; balance: string } {
  return {
    address: `0x${generateHex(40)}`,
    chain: pick(["Ethereum", "BSC", "Polygon"]) as string,
    balance: `${(R() * 5).toFixed(4)}`,
  };
}

export function generateCryptoAddressQr(): { address: string; qr: string; chain: string } {
  const a = `0x${generateHex(40)}`;
  return { address: a, qr: `QR-${a.slice(2, 10).toUpperCase()}`, chain: "Ethereum" };
}

export function generateCryptoGasQuote(): { chain: string; gwei: string; feeEn: string; feeAr: string } {
  const gwei = (5 + R() * 120).toFixed(0);
  return {
    chain: "Ethereum",
    gwei: `${gwei} Gwei`,
    feeEn: `$${(Number(gwei) * 0.0004).toFixed(2)}`, feeAr: `${toArabicDigits((Number(gwei) * 0.0004).toFixed(2))} $`,
  };
}

export function generateCryptoSwapQuote(): { pair: string; rate: string; slippage: string; eta: string } {
  return {
    pair: "SAR → USDT",
    rate: `${(3.7 + R() * 0.1).toFixed(3)}`,
    slippage: `${(0.1 + R() * 2).toFixed(1)}%`,
    eta: `${int(1, 10)} min`,
  };
}

export function generateCryptoBridgeTransfer(): { from: string; to: string; amount: string; eta: string; status: Paired } {
  return {
    from: "Ethereum", to: "BSC",
    amount: `${(0.01 + R() * 2).toFixed(3)}`,
    eta: `${int(5, 60)} min`,
    status: pick([{ en: "Relayed", ar: "تم التمرير" }, { en: "Waiting confirmations", ar: "بانتظار التأكيدات" }]),
  };
}

export function generateCryptoStakingPosition(): { asset: string; apy: string; rewardsEn: string; rewardsAr: string; lock: string } {
  return {
    asset: pick(["ETH", "MATIC"]) as string,
    apy: `${(2 + R() * 8).toFixed(1)}%`,
    rewardsEn: `+${(R() * 0.5).toFixed(4)}`, rewardsAr: `+${toArabicDigits((R() * 0.5).toFixed(4))}`,
    lock: `${pick([0, 30, 90])}d`,
  };
}

export function generateCryptoAirdrop(): { token: string; amount: string; eligible: Paired; claimBy: string } {
  return {
    token: `TKN-${generateHex(4).toUpperCase()}`,
    amount: `${int(10, 5000)}`,
    eligible: { en: "Eligible — snapshot taken", ar: "مؤهل — تم أخذ لقطة" },
    claimBy: todayISO(int(7, 120)),
  };
}

export function generateCryptoNftMint(): { collection: string; tokenId: string; priceEn: string; priceAr: string; royalty: string } {
  return {
    collection: pick(["Dune Riders", "Neon Souq"]) as string,
    tokenId: `#${int(1, 10000)}`,
    priceEn: `${(0.01 + R() * 2).toFixed(3)} ETH`, priceAr: `${toArabicDigits((0.01 + R() * 2).toFixed(3))} إيثيريوم`,
    royalty: `${pick([5, 7.5, 10])}%`,
  };
}

export function generateCryptoNftListing(): { marketplace: string; floorEn: string; floorAr: string; lastSaleEn: string; lastSaleAr: string } {
  return {
    marketplace: "OpenSea",
    floorEn: `${(0.01 + R()).toFixed(3)} ETH`, floorAr: `${toArabicDigits((0.01 + R()).toFixed(3))} إيثيريوم`,
    lastSaleEn: `${(0.01 + R() * 3).toFixed(3)} ETH`, lastSaleAr: `${toArabicDigits((0.01 + R() * 3).toFixed(3))} إيثيريوم`,
  };
}

export function generateCryptoKycTier(): { tier: string; limitEn: string; limitAr: string; status: Paired } {
  return {
    tier: `L${pick([1, 2, 3])}`,
    limitEn: `$${int(1000, 1000000).toLocaleString("en-US")}/day`, limitAr: `${toArabicDigits(int(1000, 1000000).toLocaleString("en-US"))} $/يوم`,
    status: pick([{ en: "Verified", ar: "موثق" }, { en: "Pending selfie", ar: "بانتظار سيلفي" }]),
  };
}

export function generateCryptoDepositTag(): { tag: string; memo: string; verified: Paired } {
  return {
    tag: String(int(100000, 999999)),
    memo: `ref-${generateHex(6)}`,
    verified: { en: "Matches — proceed", ar: "مطابق — تابع" },
  };
}

export function generateCryptoWithdrawal(): { txid: string; amount: string; networkFee: string; eta: string; status: Paired } {
  return {
    txid: `0x${generateHex(64)}`,
    amount: `${(0.01 + R() * 3).toFixed(4)}`,
    networkFee: `${(0.0001 + R() * 0.01).toFixed(5)}`,
    eta: `${int(2, 60)} min`,
    status: pick([{ en: "Broadcast", ar: "تم البث" }, { en: "Manual review", ar: "مراجعة يدوية" }]),
  };
}

export function generateCryptoLedgerBackup(): { words: string; verified: Paired; storedAt: Paired } {
  return {
    words: "24 words",
    verified: { en: "Checksum OK", ar: "البصمة سليمة" },
    storedAt: { en: "Steel plate — vault", ar: "لوحة فولاذية — خزنة" },
  };
}

export function generateCryptoHardwareWallet(): { model: string; firmware: string; status: Paired } {
  return {
    model: pick(["Ledger-style", "Trezor-style"]) as string,
    firmware: `v${int(1, 9)}.${int(0, 20)}`,
    status: pick([{ en: "Genuine", ar: "أصلي" }, { en: "Update available", ar: "يتوفر تحديث" }]),
  };
}

export function generateCryptoDappConnection(): { dapp: string; chain: string; permissions: Paired } {
  return {
    dapp: pick(["DEX demo", "Bridge demo"]) as string,
    chain: "Ethereum",
    permissions: { en: "View + spend capped", ar: "عرض + إنفاق بسقف" },
  };
}

export function generateCryptoAllowanceRevoke(): { spender: string; token: string; status: Paired } {
  return {
    spender: `0x${generateHex(40).slice(0, 40)}`,
    token: "USDT",
    status: { en: "Revoked", ar: "تم الإلغاء" },
  };
}

export function generateCryptoTaxLot(country?: Country): { qty: string; costBasisEn: string; costBasisAr: string; proceedsEn: string; proceedsAr: string } {
  const c = country ?? pick(COUNTRIES);
  const qty = (0.01 + R() * 2).toFixed(3);
  const cost = Number(qty) * 60000;
  return {
    qty,
    costBasisEn: `${moneyFmt(cost)} ${c.currency}`, costBasisAr: moneyAr(cost, c.currency),
    proceedsEn: `${moneyFmt(cost * 1.1)} ${c.currency}`, proceedsAr: moneyAr(cost * 1.1, c.currency),
  };
}

export function generateCryptoScamFlag(): Paired {
  return {
    en: "Phishing domain blocked — never share seed",
    ar: "نطاق تصيد محظور — لا تشارك العبارة أبدًا",
  };
}

export function generateCryptoTestnetFaucet(): { chain: string; amount: string; txid: string; cooldown: string } {
  return {
    chain: pick(["Sepolia", "BSC testnet"]) as string,
    amount: "0.1 tETH",
    txid: `0x${generateHex(64).slice(0, 64)}`,
    cooldown: "24h",
  };
}

export function generateCryptoNodeStatus(): { client: string; peers: string; syncPct: string; status: Paired } {
  return {
    client: `geth ${int(1, 9)}.${int(0, 20)}.0`,
    peers: `${int(5, 200)}`,
    syncPct: `${int(90, 100)}%`,
    status: { en: "Synced", ar: "متزامن" },
  };
}


// ============================================================ wave 35: recipes
// Home cooking instructions (distinct from restaurant orders). Paired EN ⇄ AR.

export function generateRecipeCard(): { titleEn: string; titleAr: string; cuisineEn: string; cuisineAr: string; servings: string; timeMin: string } {
  const d = pick([
    { en: "Chicken kabsa", ar: "كبسة دجاج" },
    { en: "Margherita pizza", ar: "بيتزا مارجريتا" },
    { en: "Lentil soup", ar: "شوربة عدس" },
    { en: "Date cake", ar: "كيك تمر" },
  ]);
  return {
    titleEn: d.en, titleAr: d.ar,
    cuisineEn: pick(["Najdi", "Italian", "Levantine"]) as string,
    cuisineAr: pick(["نجدي", "إيطالي", "شامي"]) as string,
    servings: `${pick([2, 4, 6, 8])}`,
    timeMin: `${pick([15, 30, 45, 60, 90])} min`,
  };
}

export function generateRecipeIngredients(): { mainEn: string; mainAr: string; qty: string; unit: string } {
  return {
    mainEn: pick(["Chicken 1kg", "Rice 3 cups", "Tomatoes 500g"]) as string,
    mainAr: pick(["دجاج ١كغ", "أرز ٣ أكواب", "طماطم ٥٠٠غ"]) as string,
    qty: `${(0.5 + R() * 4).toFixed(1)}`,
    unit: pick(["kg", "cups", "tbsp"]) as string,
  };
}

export function generateRecipeStep(): { no: string; textEn: string; textAr: string; timer: string } {
  return {
    no: `Step ${int(1, 12)}`,
    textEn: pick(["Sear chicken 8 min", "Simmer rice 20 min", "Rest 10 min"]) as string,
    textAr: pick(["حمّر الدجاج ٨ دقائق", "اترك الأرز ٢٠ دقيقة", "أرحه ١٠ دقائق"]) as string,
    timer: `${pick([5, 8, 10, 20])} min`,
  };
}

export function generateRecipeServingCalc(): { servings: string; perPerson: string; scaledEn: string; scaledAr: string } {
  const base = pick([2, 4]);
  const target = pick([4, 6, 8, 12]);
  return {
    servings: `${base}→${target}`,
    perPerson: `${int(200, 600)} g`,
    scaledEn: `Multiply ×${(target / base).toFixed(1)}`,
    scaledAr: `اضرب ×${toArabicDigits(((target / base)).toFixed(1))}`,
  };
}

export function generateRecipeNutritionPerServing(): { kcal: string; protein: string; carbs: string } {
  return {
    kcal: `${int(250, 1100)} kcal`,
    protein: `${int(5, 60)}g protein`,
    carbs: `${int(10, 150)}g carbs`,
  };
}

export function generateRecipeSubstitution(): Paired {
  return pick([
    { en: "No ghee? Use butter 1:1", ar: "لا سمن؟ استخدم زبدة ١:١" },
    { en: "No basmati? Use sella", ar: "لا بسمتي؟ استخدم سيلا" },
  ]);
}

export function generateRecipeShoppingList(): { items: string; estEn: string; estAr: string; storeEn: string; storeAr: string } {
  const c = pick(COUNTRIES);
  const total = int(30, 300);
  return {
    items: `${int(4, 15)} items`,
    estEn: `${moneyFmt(total)} ${c.currency}`, estAr: moneyAr(total, c.currency),
    storeEn: pick(["Panda", "Othaim", "Carrefour"]) as string,
    storeAr: pick(["بنده", "العثيم", "كارفور"]) as string,
  };
}

export function generateRecipeEquipment(): Paired {
  return pick([
    { en: "Pressure cooker 8L", ar: "قدر ضغط ٨ لتر" },
    { en: "Cast-iron pot", ar: "قدر حديد زهر" },
  ]);
}

export function generateRecipeSpiceMix(): { mixEn: string; mixAr: string; ratio: string } {
  return {
    mixEn: "Kabsa spice", mixAr: "بهار كبسة",
    ratio: "2:1:1 cardamom/clove/cinnamon",
  };
}

export function generateRecipeLeftoverPlan(): Paired {
  return {
    en: "Fridge 3 days — reheat 75°C",
    ar: "ثلاجة ٣ أيام — أعد التسخين ٧٥°م",
  };
}

export function generateRecipeFreezerLabel(): { dish: string; date: string; useBy: string } {
  return {
    dish: pick(["Kabsa", "Soup"]) as string,
    date: todayISO(0),
    useBy: todayISO(int(30, 180)),
  };
}

export function generateRecipeKidFriendly(): Paired {
  return pick([
    { en: "Mild — no chili", ar: "خفيف — بلا فلفل" },
    { en: "Cut small — choking safe", ar: "قطع صغيرة — آمن للبلع" },
  ]);
}

export function generateRecipeAirFryerConvert(): Paired {
  return {
    en: "200°C 12 min — shake halfway",
    ar: "٢٠٠°م ١٢ دقيقة — رُجّ بالنصف",
  };
}

export function generateRecipePressureCook(): Paired {
  return {
    en: "High 12 min + 10 min natural release",
    ar: "ضغط عالٍ ١٢ دقيقة + ١٠ دقائق تفريغ طبيعي",
  };
}

export function generateRecipeTasteCheck(): Paired {
  return {
    en: "Salt? Acid? Heat? — adjust",
    ar: "ملح؟ حموضة؟ حرارة؟ — اضبط",
  };
}

export function generateRecipePlating(): Paired {
  return {
    en: "Mound rice — meat on top — nuts",
    ar: "كوّم الأرز — اللحم فوق — مكسرات",
  };
}

export function generateRecipeTeaPairing(): Paired {
  return pick([
    { en: "Mint tea after heavy rice", ar: "شاي نعناع بعد الأرز الثقيل" },
    { en: "Qahwa before dessert", ar: "قهوة قبل الحلو" },
  ]);
}

export function generateRecipeRamadanPrep(): Paired {
  return {
    en: `Prep ${int(10, 60)} sambousa — freeze flat`,
    ar: `جهز ${toArabicDigits(String(int(10, 60)))} سمبوسة — جمّدها مسطحة`,
  };
}

export function generateRecipeFailFix(): Paired {
  return pick([
    { en: "Too salty? Add potato 15 min", ar: "مالح؟ أضف بطاطس ١٥ دقيقة" },
    { en: "Too dry? Stock ½ cup", ar: "جاف؟ مرق نصف كوب" },
  ]);
}

export function generateRecipeRatingCard(): { stars: string; review: Paired } {
  return {
    stars: `${pick([3, 4, 5])}/5`,
    review: pick([{ en: "Family approved", ar: "موافقة العائلة" }, { en: "Needs more baharat", ar: "يحتاج بهارات أكثر" }]),
  };
}

// ============================================================ wave 35: auctions
// Live bidding mechanics (distinct from shop flash sales). Paired EN ⇄ AR.

export function generateAuctionLot(): { lot: string; titleEn: string; titleAr: string; estimateEn: string; estimateAr: string } {
  const lo = int(5000, 900000);
  const hi = Math.round(lo * (1.2 + R()));
  return {
    lot: `Lot ${int(1, 300)}`,
    titleEn: pick(["Desert Rose diamond ring", "Classic Land Cruiser FJ40", "Signed oud"]) as string,
    titleAr: pick(["خاتم ألماس وردة الصحراء", "لاندكروزر كلاسيك FJ40", "عود موقع"]) as string,
    estimateEn: `${moneyFmt(lo)}–${moneyFmt(hi)} SAR`, estimateAr: `${moneyAr(lo, "SAR")}–${moneyAr(hi, "SAR")}`,
  };
}

export function generateAuctionPaddle(): { paddle: string; bidderEn: string; bidderAr: string; approved: Paired } {
  const p = generatePerson();
  return {
    paddle: `P-${int(10, 999)}`,
    bidderEn: p.fullEn, bidderAr: p.fullAr,
    approved: { en: "KYC + deposit held", ar: "تحقق + تأمين محجوز" },
  };
}

export function generateAuctionReserve(): { reserveEn: string; reserveAr: string; status: Paired } {
  const r = int(10000, 500000);
  return {
    reserveEn: `${moneyFmt(r)} SAR reserve`, reserveAr: `حد أدنى ${moneyAr(r, "SAR")}`,
    status: pick([{ en: "Met", ar: "تحقق" }, { en: "Not met — passed in", ar: "لم يتحقق — سُحب" }]),
  };
}

export function generateAuctionBid(): { lot: string; amountEn: string; amountAr: string; increment: string; timeLeft: string } {
  const amt = int(10000, 1000000);
  return {
    lot: `Lot ${int(1, 300)}`,
    amountEn: `${moneyFmt(amt)} SAR`, amountAr: moneyAr(amt, "SAR"),
    increment: `+${moneyFmt(int(500, 25000))} SAR`,
    timeLeft: `${int(0, 90)}s`,
  };
}

export function generateAuctionHammer(): { lot: string; hammerEn: string; hammerAr: string; totalEn: string; totalAr: string } {
  const hammer = int(20000, 1200000);
  const premium = Math.round(hammer * 0.15);
  return {
    lot: `Lot ${int(1, 300)}`,
    hammerEn: `${moneyFmt(hammer)} SAR`, hammerAr: moneyAr(hammer, "SAR"),
    totalEn: `${moneyFmt(hammer + premium)} SAR incl. premium`, totalAr: `${moneyAr(hammer + premium, "SAR")} شامل العمولة`,
  };
}

export function generateAuctionProxyBid(): { maxEn: string; maxAr: string; status: Paired } {
  const m = int(20000, 800000);
  return {
    maxEn: `${moneyFmt(m)} SAR max`, maxAr: `حد أعلى ${moneyAr(m, "SAR")}`,
    status: pick([{ en: "Winning", ar: "فائز" }, { en: "Outbid", ar: "تمت المزايدة عليك" }]),
  };
}

export function generateAuctionCatalogue(): { sale: string; lots: string; viewing: string } {
  return {
    sale: `SA-${new Date().getFullYear()}-${int(1, 9)}`,
    lots: `${int(40, 400)} lots`,
    viewing: `${todayISO(int(3, 40))}→${todayISO(int(4, 45))} 10:00–18:00`,
  };
}

export function generateAuctionConditionReport(): { lot: string; grade: Paired; notes: Paired } {
  return {
    lot: `Lot ${int(1, 300)}`,
    grade: pick([{ en: "Excellent", ar: "ممتازة" }, { en: "As-is", ar: "على حالتها" }]),
    notes: { en: "Light patina, serviced 2024", ar: "قدم خفيف، صيانة ٢٠٢٤" },
  };
}

export function generateAuctionPhoneBid(): { desk: string; lot: string; status: Paired } {
  return {
    desk: `Phone ${int(1, 12)}`,
    lot: `Lot ${int(1, 300)}`,
    status: pick([{ en: "Line open", ar: "الخط مفتوح" }, { en: "Bid taken", ar: "تم أخذ المزايدة" }]),
  };
}

export function generateAuctionOnlineBid(): { user: string; lot: string; maxEn: string; maxAr: string } {
  return {
    user: generateUsername("bidder", "ksa"),
    lot: `Lot ${int(1, 300)}`,
    maxEn: `${moneyFmt(int(10000, 500000))} SAR`, maxAr: moneyAr(int(10000, 500000), "SAR"),
  };
}

export function generateAuctionInvoice2(country?: Country): { inv: string; hammerEn: string; hammerAr: string; feesEn: string; feesAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hammer = int(20000, 800000);
  const fees = Math.round(hammer * 0.2);
  return {
    inv: `AI-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    hammerEn: `${moneyFmt(hammer)} ${c.currency}`, hammerAr: moneyAr(hammer, c.currency),
    feesEn: `${moneyFmt(fees)} ${c.currency}`, feesAr: moneyAr(fees, c.currency),
    totalEn: `${moneyFmt(hammer + fees)} ${c.currency}`, totalAr: moneyAr(hammer + fees, c.currency),
  };
}

export function generateAuctionPaymentDeadline(): Paired {
  return {
    en: `Pay within ${pick([3, 7])} days — or lot reoffered`,
    ar: `ادفع خلال ${toArabicDigits(String(pick([3, 7])))} أيام — وإلا أُعيد العرض`,
  };
}

export function generateAuctionShippingQuote(country?: Country): { lot: string; method: Paired; priceEn: string; priceAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 5000);
  return {
    lot: `Lot ${int(1, 300)}`,
    method: pick([{ en: "Armored + insured", ar: "مصفحة + مؤمنة" }, { en: "Standard insured", ar: "قياسية مؤمنة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    eta: `${int(3, 30)} working days`,
  };
}

export function generateAuctionNoSale(): Paired {
  return {
    en: "Passed in — offer after sale",
    ar: "لم يُبع — عرض بعد المزاد",
  };
}

export function generateAuctionWithdrawal(): { lot: string; reason: Paired; feeEn: string; feeAr: string } {
  return {
    lot: `Lot ${int(1, 300)}`,
    reason: pick([{ en: "Title issue", ar: "مشكلة ملكية" }, { en: "Seller withdrew", ar: "انسحاب البائع" }]),
    feeEn: `${moneyFmt(500)} SAR`, feeAr: moneyAr(500, "SAR"),
  };
}

export function generateAuctionBidderApproval(): { paddle: string; limitEn: string; limitAr: string; status: Paired } {
  return {
    paddle: `P-${int(10, 999)}`,
    limitEn: `Up to ${moneyFmt(int(50000, 2000000))} SAR`, limitAr: `حتى ${moneyAr(int(50000, 2000000), "SAR")}`,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Needs bank ref", ar: "يحتاج مرجعًا بنكيًا" }]),
  };
}

export function generateAuctionLiveChat(): Paired {
  return {
    en: `Chat: "is the dial original?" — answered`,
    ar: `الدردشة: "هل الميناء أصلي؟" — تمت الإجابة`,
  };
}

export function generateAuctionResultSheet(): { sold: string; rate: string; topLot: string } {
  const offered = int(50, 300);
  const sold = int(20, offered);
  return {
    sold: `${sold}/${offered}`,
    rate: `${Math.round((sold / offered) * 100)}%`,
    topLot: `Lot ${int(1, 300)}`,
  };
}

export function generateAuctionAfterSaleOffer(country?: Country): { lot: string; offerEn: string; offerAr: string; validTill: string } {
  const c = country ?? pick(COUNTRIES);
  const offer = int(15000, 600000);
  return {
    lot: `Lot ${int(1, 300)}`,
    offerEn: `${moneyFmt(offer)} ${c.currency}`, offerAr: moneyAr(offer, c.currency),
    validTill: todayISO(int(3, 14)),
  };
}

export function generateAuctionCollectionSlip(): { slip: string; lot: string; idChecked: Paired } {
  return {
    slip: `COL-${String(int(10000, 99999))}`,
    lot: `Lot ${int(1, 300)}`,
    idChecked: { en: "ID + paddle verified", ar: "تم التحقق من الهوية والمضرب" },
  };
}

// ============================================================ wave 35: crafts
// Maker / DIY / kilns / laser. Paired EN ⇄ AR.

export function generateCraftProject(): { project: string; craftEn: string; craftAr: string; difficulty: Paired } {
  return {
    project: `PRJ-${int(100, 999)}`,
    craftEn: pick(["Walnut cutting board", "3D phone stand", "Clay mug set"]) as string,
    craftAr: pick(["لوح تقطيع جوز", "حامل جوال مطبوع", "طقم أكواب طينية"]) as string,
    difficulty: pick([{ en: "Beginner 2h", ar: "مبتدئ ساعتان" }, { en: "Intermediate 6h", ar: "متوسط ٦ ساعات" }]),
  };
}

export function generateCraftMaterialList(): { board: string; finish: Paired; qty: string } {
  return {
    board: `Walnut 30×20×2cm`,
    finish: { en: "Food-safe oil", ar: "زيت آمن للطعام" },
    qty: `${int(1, 10)} pcs`,
  };
}

export function generateCraftWorkshopSeat2(country?: Country): { topic: string; coachEn: string; coachAr: string; slot: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const co = generatePerson();
  const price = int(150, 900);
  return {
    topic: pick(["Intro pottery wheel", "Laser 101"]) as string,
    coachEn: co.fullEn, coachAr: co.fullAr,
    slot: `Fri ${generateTime24()} 3h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCraft3dPrintJob(): { model: string; grams: string; hours: string; priceEn: string; priceAr: string } {
  return {
    model: `stand_v${int(1, 9)}.stl`,
    grams: `${int(20, 400)} g PLA`,
    hours: `${(1 + R() * 20).toFixed(1)}h`,
    priceEn: `${moneyFmt(int(20, 400))} SAR`, priceAr: moneyAr(int(20, 400), "SAR"),
  };
}

export function generateCraftLaserCut(): { sheet: string; minutes: string; priceEn: string; priceAr: string } {
  return {
    sheet: "Plywood 3mm A3",
    minutes: `${int(5, 90)} min`,
    priceEn: `${moneyFmt(int(30, 400))} SAR`, priceAr: moneyAr(int(30, 400), "SAR"),
  };
}

export function generateCraftKilnFiring(): { load: string; cone: string; ready: string; result: Paired } {
  return {
    load: `Kiln ${int(1, 4)} — ${int(10, 200)} pcs`,
    cone: `Cone ${pick([6, 10])}`,
    ready: todayISO(int(2, 21)),
    result: pick([{ en: "No cracks", ar: "بلا تشقق" }, { en: "1 cracked — reglaze", ar: "واحدة مشققة — إعادة تزجيج" }]),
  };
}

export function generateCraftGlazeMix(): Paired {
  return {
    en: "Celadon 60/30/10 + test tile",
    ar: "سيلادون ٦٠/٣٠/١٠ + بلاطة اختبار",
  };
}

export function generateCraftSewingPattern(): { pattern: string; size: string; fabricM: string } {
  return {
    pattern: `Tote-${String(int(100, 999))}`,
    size: "38×40cm",
    fabricM: `${(0.5 + R() * 2).toFixed(1)} m canvas`,
  };
}

export function generateCraftKnittingOrder(): { item: string; yarn: string; eta: string } {
  return {
    item: pick(["Baby blanket", "Beanie"]) as string,
    yarn: `${int(2, 10)} skeins wool`,
    eta: todayISO(int(7, 60)),
  };
}

export function generateCraftCandleBatch(): { scentEn: string; scentAr: string; qty: string; cureBy: string } {
  return {
    scentEn: pick(["Oud + amber", "Taif rose"]) as string,
    scentAr: pick(["عود + عنبر", "ورد طائفي"]) as string,
    qty: `${int(6, 200)} tins`,
    cureBy: todayISO(int(7, 30)),
  };
}

export function generateCraftSoapBatch(): { base: Paired; bars: string; cureBy: string } {
  return {
    base: { en: "Olive + laurel", ar: "زيتون + غار" },
    bars: `${int(12, 300)}`,
    cureBy: todayISO(int(14, 60)),
  };
}

export function generateCraftResinPour(): Paired {
  return {
    en: "Coasters set — 48h cure, no bubbles",
    ar: "طقم قواعد أكواب — تصلب ٤٨ ساعة، بلا فقاعات",
  };
}

export function generateCraftToolLoan(): { tool: string; days: string; depositEn: string; depositAr: string } {
  return {
    tool: pick(["Router", "Kiln shelf kit"]) as string,
    days: `${pick([1, 3, 7])} days`,
    depositEn: `${moneyFmt(int(100, 1000))} SAR`, depositAr: moneyAr(int(100, 1000), "SAR"),
  };
}

export function generateCraftScrapSwap(): Paired {
  return {
    en: `Swap Sat — bring ${int(1, 10)} kg offcuts`,
    ar: `تبادل السبت — أحضر ${toArabicDigits(String(int(1, 10)))} كغ قصاصات`,
  };
}

export function generateCraftSafetyCheck2(): Paired {
  return { en: "Goggles + dust mask + ventilation", ar: "نظارة + كمامة غبار + تهوية" };
}

export function generateCraftPhotoListing(): { shots: string; bg: Paired; priceEn: string; priceAr: string } {
  return {
    shots: `${pick([5, 10, 20])} on white`,
    bg: { en: "Seamless + side light", ar: "خلفية + إضاءة جانبية" },
    priceEn: `${moneyFmt(int(100, 800))} SAR`, priceAr: moneyAr(int(100, 800), "SAR"),
  };
}

export function generateCraftEtsyFees(country?: Country): { soldEn: string; soldAr: string; feesEn: string; feesAr: string; payoutEn: string; payoutAr: string } {
  const c = country ?? pick(COUNTRIES);
  const sold = int(100, 5000);
  const fees = Math.round(sold * 0.12);
  return {
    soldEn: `${moneyFmt(sold)} ${c.currency}`, soldAr: moneyAr(sold, c.currency),
    feesEn: `${moneyFmt(fees)} ${c.currency}`, feesAr: moneyAr(fees, c.currency),
    payoutEn: `${moneyFmt(sold - fees)} ${c.currency}`, payoutAr: moneyAr(sold - fees, c.currency),
  };
}

export function generateCraftCommissionQueue(): { queue: string; slot: string; depositEn: string; depositAr: string } {
  return {
    queue: `${int(2, 30)} waiting`,
    slot: todayISO(int(14, 180)),
    depositEn: `${moneyFmt(200)} SAR`, depositAr: moneyAr(200, "SAR"),
  };
}

export function generateCraftGiftWrap2(): Paired {
  return { en: "Kraft + dried rose", ar: "كرافت + وردة مجففة" };
}

export function generateCraftMarketStall(country?: Country): { souq: string; table: string; feeEn: string; feeAr: string; date: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(100, 900);
  return {
    souq: pick(["Craft Souq Saturday", "Diriyah makers"]) as string,
    table: `T-${int(1, 120)}`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    date: todayISO(int(2, 90)),
  };
}

// ============================================================ wave 35: repair
// Home services: plumber / AC / appliance / handyman. Paired EN ⇄ AR.

export function generateRepairTicket(): { ticket: string; tradeEn: string; tradeAr: string; priority: Paired } {
  return {
    ticket: `FIX-${String(int(10000, 99999))}`,
    tradeEn: pick(["Plumbing", "AC", "Electrical", "Appliance"]) as string,
    tradeAr: pick(["سباكة", "تكييف", "كهرباء", "أجهزة"]) as string,
    priority: pick([{ en: "Same day", ar: "نفس اليوم" }, { en: "Scheduled", ar: "مجدولة" }]),
  };
}

export function generateRepairVisitSlot(): { slot: string; techEn: string; techAr: string; window: string } {
  const t = generatePerson("m");
  return {
    slot: todayISO(int(0, 14)),
    techEn: t.fullEn, techAr: t.fullAr,
    window: `${generateTime24()}–${generateTime24()} (±1h call ahead)`,
  };
}

export function generateRepairDiagnosis(): { causeEn: string; causeAr: string; parts: string; laborHrs: string } {
  return {
    causeEn: pick(["Clogged trap", "Low refrigerant", "Blown capacitor"]) as string,
    causeAr: pick(["سيفون مسدود", "فريون ناقص", "مكثف تالف"]) as string,
    parts: `${int(0, 5)} parts`,
    laborHrs: `${(0.5 + R() * 4).toFixed(1)}h`,
  };
}

export function generateRepairQuote(country?: Country): { visitEn: string; visitAr: string; partsEn: string; partsAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const visit = pick([0, 50, 100]);
  const parts = int(0, 900);
  return {
    visitEn: visit === 0 ? "Free inspection" : `${moneyFmt(visit)} ${c.currency}`,
    visitAr: visit === 0 ? "فحص مجاني" : moneyAr(visit, c.currency),
    partsEn: `${moneyFmt(parts)} ${c.currency}`, partsAr: moneyAr(parts, c.currency),
    totalEn: `${moneyFmt(visit + parts + 120)} ${c.currency}`, totalAr: moneyAr(visit + parts + 120, c.currency),
  };
}

export function generateRepairSparePart(): { part: string; sku: string; warranty: Paired; stock: Paired } {
  return {
    part: pick(["PPR elbow 25mm", "AC capacitor 45µF", "Heating element"]) as string,
    sku: `SP-${String(int(10000, 99999))}`,
    warranty: { en: "1 year", ar: "سنة" },
    stock: pick([{ en: "In van", ar: "بالسيارة" }, { en: "Order 2 days", ar: "طلب يومان" }]),
  };
}

export function generateRepairAcGas(): { psiLow: string; psiHigh: string; addedKg: string; result: Paired } {
  return {
    psiLow: `${int(60, 90)} psi`,
    psiHigh: `${int(220, 320)} psi`,
    addedKg: `${(0.2 + R() * 1.5).toFixed(1)} kg R410a`,
    result: { en: "Cooling 24→19°C", ar: "التبريد ٢٤←١٩°م" },
  };
}

export function generateRepairWaterHeater(): Paired {
  return pick([
    { en: "Element replaced — heats in 20 min", ar: "تم تغيير الهيتر — يسخن بـ٢٠ دقيقة" },
    { en: "Thermostat set 60°C — anti-scald", ar: "الثرموستات ٦٠°م — ضد الحروق" },
  ]);
}

export function generateRepairApplianceBoard(): { board: string; faultEn: string; faultAr: string; action: Paired } {
  return {
    board: `PCB-${String(int(1000, 9999))}`,
    faultEn: "Relay burnt", faultAr: "مرحل محروق",
    action: pick([{ en: "Replaced", ar: "تم الاستبدال" }, { en: "New unit advised", ar: "يُنصح بجهاز جديد" }]),
  };
}

export function generateRepairWarrantyClaim2(): { claim: string; device: string; status: Paired } {
  return {
    claim: `WR-${String(int(10000, 99999))}`,
    device: pick(["Split AC 24k", "Washer 8kg"]) as string,
    status: pick([{ en: "Covered — 0 SAR", ar: "مغطى — صفر" }, { en: "Out of warranty", ar: "خارج الضمان" }]),
  };
}

export function generateRepairInvoiceSmall(country?: Country): { inv: string; laborEn: string; laborAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const labor = int(80, 600);
  return {
    inv: `INV-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    laborEn: `${moneyFmt(labor)} ${c.currency}`, laborAr: moneyAr(labor, c.currency),
    totalEn: `${moneyFmt(labor + 45)} ${c.currency}`, totalAr: moneyAr(labor + 45, c.currency),
  };
}

export function generateRepairNoFixNoFee(): Paired {
  return { en: "No fix = no labor fee", ar: "بلا إصلاح = بلا أجرة عمل" };
}

export function generateRepairFollowUp(): { ticket: string; checkIn: string; rating: string } {
  return {
    ticket: `FIX-${String(int(10000, 99999))}`,
    checkIn: `+${pick([2, 7])} days`,
    rating: `${pick([4, 5])}/5`,
  };
}

export function generateRepairHandymanPack(country?: Country): { hours: string; priceEn: string; priceAr: string; tasks: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = pick([2, 4, 8]);
  return {
    hours: `${hours}h`,
    priceEn: `${moneyFmt(hours * 90)} ${c.currency}`, priceAr: moneyAr(hours * 90, c.currency),
    tasks: `${int(2, 12)} small tasks`,
  };
}

export function generateRepairEmergencyPipe(): Paired {
  return {
    en: "Burst pipe — shut main + call now",
    ar: "ماسورة منفجرة — اقفل الرئيسي واتصل الآن",
  };
}

export function generateRepairMoldTreatment(): { area: string; product: string; safeAfter: string } {
  return {
    area: `${int(1, 20)} m² bathroom`,
    product: "Anti-mold + ventilation check",
    safeAfter: "24h",
  };
}

export function generateRepairPestVisit(): { pestEn: string; pestAr: string; method: Paired; revisit: string } {
  return {
    pestEn: pick(["Cockroaches", "Ants"]) as string,
    pestAr: pick(["صراصير", "نمل"]) as string,
    method: { en: "Gel + spray, pet-safe", ar: "جل + رش، آمن للحيوانات" },
    revisit: `+${pick([14, 30])} days`,
  };
}

export function generateRepairFilterChange(): Paired {
  return {
    en: `AC filters ×${pick([2, 3, 4])} washed + drain flushed`,
    ar: `فلاتر مكيف ×${toArabicDigits(String(pick([2, 3, 4])))} مغسولة + تسليك تصريف`,
  };
}

export function generateRepairQuoteCompare(): { quotes: string; rangeEn: string; rangeAr: string; advice: Paired } {
  return {
    quotes: "3 quotes",
    rangeEn: `${moneyFmt(150)}–${moneyFmt(900)} SAR`, rangeAr: `${moneyAr(150, "SAR")}–${moneyAr(900, "SAR")}`,
    advice: { en: "Pick middle + warranty", ar: "اختر الأوسط + ضمان" },
  };
}

export function generateRepairLoyaltyCard(country?: Country): { stamps: string; reward: Paired; expiry: string } {
  void country;
  return {
    stamps: `${int(1, 10)}/10`,
    reward: { en: "10th visit free labor", ar: "الزيارة العاشرة عمل مجاني" },
    expiry: todayISO(int(100, 500)),
  };
}

export function generateRepairAftercare(): Paired {
  return { en: "7-day workmanship guarantee", ar: "ضمان شغل ٧ أيام" };
}


// ============================================================ wave 36: surveying
// GIS / parcels / benchmarks / drones. Paired EN ⇄ AR.

export function generateSurveyMonument(): { id: string; type: Paired; condition: Paired } {
  return {
    id: `SM-${int(1000, 9999)}`,
    type: pick([{ en: "Brass disk", ar: "قرص نحاسي" }, { en: "Concrete pillar", ar: "عمود خرساني" }]),
    condition: pick([{ en: "Good", ar: "جيدة" }, { en: "Disturbed — reset", ar: "متزحزح — أعد التثبيت" }]),
  };
}

export function generateSurveyParcel(): { parcelNo: string; area: string; zoneEn: string; zoneAr: string; ownerType: Paired } {
  return {
    parcelNo: `P-${int(100000, 999999)}`,
    area: `${int(200, 20000).toLocaleString("en-US")} sqm`,
    zoneEn: pick(["R1 residential", "C2 commercial"]) as string,
    zoneAr: pick(["سكني R1", "تجاري C2"]) as string,
    ownerType: pick([{ en: "Private", ar: "خاص" }, { en: "Municipal", ar: "بلدي" }]),
  };
}

export function generateSurveyBenchmark(): { bm: string; elevation: string; order: string } {
  return {
    bm: `BM-${int(1, 500)}`,
    elevation: `${(500 + R() * 2000).toFixed(3)} m AMSL`,
    order: pick(["First", "Second"]) as string,
  };
}

export function generateSurveyTotalStation(): { setup: string; backsight: string; check: Paired } {
  return {
    setup: `STN-${int(1, 50)}`,
    backsight: `BS-${int(1, 50)}`,
    check: { en: `Misclosure ${(R() * 0.02).toFixed(3)} m — OK`, ar: `الخطأ ${toArabicDigits((R() * 0.02).toFixed(3))} م — سليم` },
  };
}

export function generateSurveyGpsSession(): { receiver: string; duration: string; pdop: string; fix: Paired } {
  return {
    receiver: `R${int(10, 99)}`,
    duration: `${pick([30, 60, 120])} min static`,
    pdop: (1 + R() * 3).toFixed(1),
    fix: { en: "Fixed", ar: "ثابت" },
  };
}

export function generateSurveyDroneFlight(): { areaHa: string; gsdCm: string; overlap: string; images: string } {
  return {
    areaHa: `${int(5, 500)} ha`,
    gsdCm: `${(1 + R() * 9).toFixed(1)} cm/px`,
    overlap: "80/70",
    images: `${int(100, 8000).toLocaleString("en-US")}`,
  };
}

export function generateSurveyLidarTile(): { tile: string; density: string; accuracy: string } {
  return {
    tile: `T_${int(100, 999)}_${int(100, 999)}`,
    density: `${int(4, 40)} pts/m²`,
    accuracy: `±${(0.02 + R() * 0.08).toFixed(2)} m`,
  };
}

export function generateSurveyContourMap(): { interval: string; datum: string; sheet: string } {
  return {
    interval: `${pick([0.5, 1, 5])} m`,
    datum: "Ain el Abd / UTM 38N",
    sheet: `SH-${int(100, 999)}`,
  };
}

export function generateSurveySetbackCheck(): { parcel: string; requiredM: string; actualM: string; verdict: Paired } {
  const req = pick([3, 4, 6]);
  const act = req + Math.round((R() - 0.5) * 4 * 10) / 10;
  return {
    parcel: `P-${int(100000, 999999)}`,
    requiredM: `${req} m`,
    actualM: `${act.toFixed(1)} m`,
    verdict: act >= req ? { en: "Compliant", ar: "متوافق" } : { en: "Violation — shift wall", ar: "مخالفة — أزح الجدار" },
  };
}

export function generateSurveyEasement(): { width: string; purpose: Paired; registered: Paired } {
  return {
    width: `${pick([3, 6, 10])} m`,
    purpose: pick([{ en: "Power corridor", ar: "ممر كهرباء" }, { en: "Drainage", ar: "تصريف" }]),
    registered: { en: "Deed noted", ar: "مثبت بالصك" },
  };
}

export function generateSurveyMergeSplit(): { fromParcels: string; toParcels: string; deed: string } {
  return {
    fromParcels: `P-${int(100000, 999999)} + P-${int(100000, 999999)}`,
    toParcels: `P-${int(100000, 999999)}`,
    deed: `Merge ${todayISO(int(30, 300))}`,
  };
}

export function generateSurveyRightOfWay(): { road: string; width: string; status: Paired } {
  return {
    road: pick(["Northern Ring widening", "Diriyah access"]) as string,
    width: `${pick([20, 40, 60])} m`,
    status: pick([{ en: "Expropriated — compensated", ar: "منزوع — تم التعويض" }, { en: "Negotiation", ar: "تفاوض" }]),
  };
}

export function generateSurveyFloodZone(): { zone: string; bfe: string; insuranceReq: Paired } {
  return {
    zone: pick(["X (minimal)", "A (100-yr)"]) as string,
    bfe: `${int(590, 640)} m`,
    insuranceReq: { en: "Required for A", ar: "مطلوب لـA" },
  };
}

export function generateSurveyCoordinateConvert(): { from: string; to: string; easting: string; northing: string } {
  return {
    from: "24.7136N 46.6753E",
    to: "UTM 38N Ain el Abd",
    easting: `${int(600000, 750000)}`,
    northing: `${int(2700000, 2800000)}`,
  };
}

export function generateSurveyLevelLoop(): { misclosure: string; tolerance: string; verdict: Paired } {
  const mis = (R() * 0.02).toFixed(3);
  return {
    misclosure: `${mis} m`,
    tolerance: "±0.012 m",
    verdict: Number(mis) <= 0.012 ? { en: "Pass", ar: "ناجح" } : { en: "Re-run", ar: "أعد" },
  };
}

export function generateSurveyStakeout(): { points: string; offset: string; tolerance: string } {
  return {
    points: `${int(5, 200)} pts`,
    offset: "0.00 (on line)",
    tolerance: "±2 cm",
  };
}

export function generateSurveyAsBuilt(): { structure: string; deviations: string; status: Paired } {
  return {
    structure: pick(["Villa", "Warehouse"]) as string,
    deviations: `${(R() * 0.05).toFixed(2)} m max`,
    status: pick([{ en: "Accepted", ar: "مقبول" }, { en: "Rework axis B", ar: "أعد المحور B" }]),
  };
}

export function generateSurveyGisLayer(): { layer: string; features: string; updated: string } {
  return {
    layer: pick(["parcels", "centerlines", "manholes"]) as string,
    features: int(1000, 500000).toLocaleString("en-US"),
    updated: todayISO(int(0, 30)),
  };
}

export function generateSurveyMetadata(): { projection: string; datum: string; captured: string } {
  return {
    projection: "UTM 38N",
    datum: "Ain el Abd 1970",
    captured: todayISO(int(0, 90)),
  };
}

export function generateSurveyFieldBook(): { page: string; crew: string; weather: Paired } {
  return {
    page: `FB-${int(1, 40)} p${int(1, 100)}`,
    crew: `${int(2, 6)} surveyors`,
    weather: pick([{ en: "Clear 38°C", ar: "صحو ٣٨°م" }, { en: "Dust — short day", ar: "غبار — يوم قصير" }]),
  };
}

// ============================================================ wave 36: procurement
// B2B RFQ / bids / LPO / GRN. Paired EN ⇄ AR.

export function generateProcureRequisition(): { prNo: string; requesterEn: string; requestAr: string; costCenter: string; status: Paired } {
  const r = generatePerson();
  return {
    prNo: `PR-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    requesterEn: r.fullEn, requestAr: r.fullAr,
    costCenter: `CC-${int(100, 999)}`,
    status: pick([{ en: "Approved", ar: "معتمدة" }, { en: "Pending budget", ar: "بانتظار الميزانية" }]),
  };
}

export function generateProcureRfq(): { rfqNo: string; items: string; due: string; bidders: string } {
  return {
    rfqNo: `RFQ-${String(int(10000, 99999))}`,
    items: `${int(1, 80)} lines`,
    due: todayISO(int(7, 60)),
    bidders: `${int(3, 12)} invited`,
  };
}

export function generateProcureVendorBid(country?: Country): { vendorEn: string; vendorAr: string; amountEn: string; amountAr: string; leadTime: string; score: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(20000, 9000000);
  return {
    vendorEn: pick(["Desert Supplies", "Rowad Trading"]) as string,
    vendorAr: pick(["تموين الصحراء", "رواد للتجارة"]) as string,
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    leadTime: `${int(7, 120)} days`,
    score: `${int(60, 100)}/100`,
  };
}

export function generateProcureBidTab(): { rfq: string; lines: string; awardedVendor: string } {
  return {
    rfq: `RFQ-${String(int(10000, 99999))}`,
    lines: `${int(1, 40)} lines`,
    awardedVendor: "Lowest compliant",
  };
}

export function generateProcureLpo(country?: Country): { lpoNo: string; vendorEn: string; vendorAr: string; amountEn: string; amountAr: string; delivery: string } {
  const c = country ?? pick(COUNTRIES);
  const amt = int(10000, 5000000);
  return {
    lpoNo: `LPO-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    vendorEn: "Rowad Trading", vendorAr: "رواد للتجارة",
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
    delivery: todayISO(int(14, 180)),
  };
}

export function generateProcureGrn(): { grn: string; lpo: string; qtyReceived: string; discrepancy: Paired } {
  return {
    grn: `GRN-${String(int(10000, 99999))}`,
    lpo: `LPO-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    qtyReceived: `${int(90, 100)}%`,
    discrepancy: { en: "Short 2 boxes", ar: "نقص صندوقان" },
  };
}

export function generateProcureThreeWayMatch(): { po: string; grn: string; invoice: string; verdict: Paired } {
  return {
    po: `LPO-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    grn: `GRN-${String(int(10000, 99999))}`,
    invoice: `INV-${String(int(10000, 99999))}`,
    verdict: pick([{ en: "Match — pay", ar: "مطابق — ادفع" }, { en: "Price variance — hold", ar: "فرق سعر — علق" }]),
  };
}

export function generateProcureVendorOnboard(): { vendorEn: string; vendorAr: string; cr: string; iban: string; approved: Paired } {
  return {
    vendorEn: "New vendor LLC", vendorAr: "مورد جديد",
    cr: `CR${String(int(1000000000, 1999999999))}`,
    iban: generateIban("SA"),
    approved: { en: "Approved", ar: "معتمد" },
  };
}

export function generateProcureFramework(): { agreement: string; categories: string; expiry: string } {
  return {
    agreement: `FW-${new Date().getFullYear()}-${int(1, 9)}`,
    categories: "MEP spares + consumables",
    expiry: todayISO(int(200, 700)),
  };
}

export function generateProcureCatalogItem(country?: Country): { sku: string; priceEn: string; priceAr: string; moq: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(5, 900);
  return {
    sku: `CAT-${String(int(10000, 99999))}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    moq: `${pick([1, 10, 100])} pcs`,
  };
}

export function generateProcureSpotBuy(country?: Country): { item: string; priceEn: string; priceAr: string; justification: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(500, 80000);
  return {
    item: "Emergency pump",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    justification: { en: "Line down", ar: "الخط متوقف" },
  };
}

export function generateProcureSavings(country?: Country): { baselineEn: string; baselineAr: string; negotiatedEn: string; negotiatedAr: string; pct: string } {
  const c = country ?? pick(COUNTRIES);
  const base = int(100000, 2000000);
  const neg = Math.round(base * (0.85 + R() * 0.1));
  return {
    baselineEn: `${moneyFmt(base)} ${c.currency}`, baselineAr: moneyAr(base, c.currency),
    negotiatedEn: `${moneyFmt(neg)} ${c.currency}`, negotiatedAr: moneyAr(neg, c.currency),
    pct: `${Math.round(((base - neg) / base) * 100)}%`,
  };
}

export function generateProcureLeadTime(): { category: string; avgDays: string; sla: string } {
  return {
    category: pick(["MEP", "IT"]) as string,
    avgDays: `${int(10, 90)} days`,
    sla: `${int(15, 120)} days`,
  };
}

export function generateProcureExpediteFee(country?: Country): { order: string; premiumEn: string; premiumAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const prem = int(1000, 50000);
  return {
    order: `LPO-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    premiumEn: `+${moneyFmt(prem)} ${c.currency}`, premiumAr: `+${moneyAr(prem, c.currency)}`,
    eta: todayISO(int(2, 21)),
  };
}

export function generateProcurePenalty(country?: Country): { delayDays: string; rate: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const days = int(1, 60);
  const amt = days * int(500, 5000);
  return {
    delayDays: `${days}d`,
    rate: "0.5%/day capped 10%",
    amountEn: `${moneyFmt(amt)} ${c.currency}`, amountAr: moneyAr(amt, c.currency),
  };
}

export function generateProcureRetention(): { pct: string; releaseDate: string; status: Paired } {
  return {
    pct: `${pick([5, 10])}%`,
    releaseDate: todayISO(int(100, 700)),
    status: pick([{ en: "Held", ar: "محجوز" }, { en: "Released", ar: "مفرج عنه" }]),
  };
}

export function generateProcurePerformanceBond(country?: Country): { bondPct: string; bankEn: string; bankAr: string; expiry: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    bondPct: `${pick([5, 10])}%`,
    bankEn: "Al Rajhi", bankAr: "الراجحي",
    expiry: todayISO(int(200, 900)),
  };
}

export function generateProcureBlacklist(): { vendor: string; reason: Paired; till: string } {
  return {
    vendor: "Vendor X LLC",
    reason: pick([{ en: "Fake certs", ar: "شهادات مزيفة" }, { en: "No-show", ar: "تخلف" }]),
    till: todayISO(int(100, 900)),
  };
}

export function generateProcureSpendCube(country?: Country): { category: string; ytdEn: string; ytdAr: string; budgetPct: string } {
  const c = country ?? pick(COUNTRIES);
  const ytd = int(500000, 9000000);
  return {
    category: "Facilities",
    ytdEn: `${moneyFmt(ytd)} ${c.currency}`, ytdAr: moneyAr(ytd, c.currency),
    budgetPct: `${int(20, 120)}%`,
  };
}

export function generateProcureAuditTrail(): { doc: string; actorEn: string; actorAr: string; action: Paired; time: string } {
  const a = generatePerson();
  return {
    doc: `LPO-${new Date().getFullYear()}-${String(int(1000, 9999))}`,
    actorEn: a.fullEn, actorAr: a.fullAr,
    action: pick([{ en: "Approved", ar: "اعتمد" }, { en: "Returned", ar: "أعاد" }]),
    time: `${todayISO(int(0, 30))} ${generateTime24()}`,
  };
}

// ============================================================ wave 36: board games
// Tabletop / clubs / tournaments. Paired EN ⇄ AR. (Distinct from video gaming.)

export function generateBoardGameTitle(): { titleEn: string; titleAr: string; players: string; minutes: string; age: string } {
  return {
    titleEn: pick(["Catan", "Azul", "Ticket to Ride", "Carcassonne"]) as string,
    titleAr: pick(["كاتان", "أزول", "تذكرة للركوب", "قرقسون"]) as string,
    players: `${pick(["2–4", "2–6"])}`,
    minutes: `${pick([30, 60, 90, 120])} min`,
    age: `${pick([8, 10, 14])}+`,
  };
}

export function generateBoardGameCafe2(country?: Country): { cafeEn: string; cafeAr: string; table: string; feeEn: string; feeAr: string; slot: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 25, 40]);
  return {
    cafeEn: "Tabletop House", cafeAr: "بيت الطاولة",
    table: `T-${int(1, 30)}`,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
    slot: `${todayISO(int(0, 14))} 19:00–23:00`,
  };
}

export function generateBoardGameNight2(): { group: string; game: string; date: string; seats: string } {
  return {
    group: pick(["Riyadh Biweekly", "Jeddah Fridays"]) as string,
    game: "Catan + expansion",
    date: todayISO(int(1, 30)),
    seats: `${int(2, 8)}/${int(4, 12)}`,
  };
}

export function generateBoardGameTourney(): { event: string; game: string; rounds: string; entryFeeEn: string; entryFeeAr: string } {
  return {
    event: pick(["National Qualifier", "Mall Open"]) as string,
    game: "Chess Rapid",
    rounds: `${pick([5, 7, 9])} rounds Swiss`,
    entryFeeEn: `${moneyFmt(pick([0, 50, 150]))} SAR`,
    entryFeeAr: `${moneyAr(pick([0, 50, 150]), "SAR")}`,
  };
}

export function generateBoardGameRanking(): { player: string; elo: string; club: string } {
  return {
    player: generateUsername("knight", "ruh"),
    elo: `${int(800, 2400)}`,
    club: pick(["Riyadh Knights", "Jeddah Rooks"]) as string,
  };
}

export function generateBoardGameClub2(): { clubEn: string; clubAr: string; night: string; members: string } {
  return {
    clubEn: "Riyadh Knights", clubAr: "فرسان الرياض",
    night: "Thu 19:00",
    members: `${int(10, 300)}`,
  };
}

export function generateBoardGameShelf(): { titles: string; available: string; loanDays: string } {
  return {
    titles: `${int(50, 800)} titles`,
    available: `${int(10, 500)} on shelf`,
    loanDays: "14 days",
  };
}

export function generateBoardGameRulesQuery(): Paired {
  return pick([
    { en: "Longest road counts ties? — yes, shared", ar: "أطول طريق يحتسب التعادل؟ — نعم، مشترك" },
    { en: "Robber on 7 — discard over 7", ar: "اللص عند ٧ — تخلص فوق ٧" },
  ]);
}

export function generateBoardGameExpansion2(country?: Country): { base: string; expansion: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 400);
  return {
    base: "Catan",
    expansion: pick(["Seafarers", "Cities & Knights"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBoardGameKickstarter2(): { pledge: string; goalEn: string; goalAr: string; backers: string; ends: string } {
  const goal = int(50000, 2000000);
  return {
    pledge: `Pledge ${pick(["Standard", "Deluxe"])}`,
    goalEn: `${moneyFmt(goal)} SAR`, goalAr: moneyAr(goal, "SAR"),
    backers: int(100, 30000).toLocaleString("en-US"),
    ends: todayISO(int(5, 60)),
  };
}

export function generateBoardGameTrade(): { have: string; want: string; condition: Paired; meetup: string } {
  return {
    have: "Azul (punched, unsleeved)",
    want: "Splendor + Cities",
    condition: { en: "Like new", ar: "كالجديد" },
    meetup: pick(["Riyadh", "Ship SPL"]) as string,
  };
}

export function generateBoardGamePaintCommission(country?: Country): { minis: string; schemeEn: string; schemeAr: string; priceEn: string; priceAr: string; eta: string } {
  const c = country ?? pick(COUNTRIES);
  const minis = int(1, 60);
  return {
    minis: `${minis}`,
    schemeEn: "Desert + wash", schemeAr: "صحراوي + غسلة",
    priceEn: `${moneyFmt(minis * 25)} ${c.currency}`, priceAr: moneyAr(minis * 25, c.currency),
    eta: todayISO(int(7, 60)),
  };
}

export function generateBoardGameSleeves(country?: Country): { cards: string; packs: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const cards = pick([100, 200, 500]);
  return {
    cards: `${cards}`,
    packs: `${Math.ceil(cards / 100)} packs`,
    priceEn: `${moneyFmt(Math.ceil(cards / 100) * 18)} ${c.currency}`, priceAr: moneyAr(Math.ceil(cards / 100) * 18, c.currency),
  };
}

export function generateBoardGameTimer(): { app: string; increment: string; flagfall: string } {
  return {
    app: "Chess Clock",
    increment: `+${pick([0, 5, 10, 30])}s`,
    flagfall: "10 min rapid",
  };
}

export function generateBoardGameScoreSheet(): { game: string; winner: string; margin: string } {
  return {
    game: "Azul",
    winner: generateUsername("blue", "tiles"),
    margin: `+${int(1, 40)} pts`,
  };
}

export function generateBoardGameHouseRule(): Paired {
  return {
    en: "Home: no take-backs after release",
    ar: "بيتي: ممنوع التراجع بعد الترك",
  };
}

export function generateBoardGameGiftPick(country?: Country): { recipient: string; complexity: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 600);
  return {
    recipient: "Age 10+, new gamer",
    complexity: { en: "Gateway (45 min teach)", ar: "مدخل (شرح ٤٥ دقيقة)" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBoardGameSnack2(): Paired {
  return { en: "Karak + dates — spill-safe cups", ar: "كرك + تمر — أكواب آمنة" };
}

export function generateBoardGameLostPiece(): { game: string; piece: string; replacement: Paired } {
  return {
    game: "Catan",
    piece: "Red settlement ×1",
    replacement: { en: "3D print 2 SAR", ar: "اطبع ٢ ر.س" },
  };
}

export function generateBoardGameNightPhoto(): { shots: string; consent: Paired; shared: string } {
  return {
    shots: `${int(5, 100)}`,
    consent: { en: "All OK, blur kids", ar: "الكل موافق، طمّس الأطفال" },
    shared: "Club album",
  };
}

// ============================================================ wave 36: dental
// Clinic ops for dentist apps. Paired EN ⇄ AR. (Distinct from general health.)

export function generateDentalCheckup(): { clinicEn: string; clinicAr: string; dentistEn: string; dentistAr: string; date: string; finding: Paired } {
  const d = generatePerson();
  return {
    clinicEn: pick(["Riyadh Dental", "Jeddah Smile"]) as string,
    clinicAr: pick(["أسنان الرياض", "ابتسامة جدة"]) as string,
    dentistEn: "Dr. " + d.fullEn, dentistAr: "د. " + d.fullAr,
    date: `${todayISO(int(1, 90))} ${generateTime24()}`,
    finding: pick([{ en: "2 early caries", ar: "تسوسان مبكران" }, { en: "Healthy — 6mo recall", ar: "سليم — مراجعة ٦ أشهر" }]),
  };
}

export function generateDentalCleaning(country?: Country): { session: string; priceEn: string; priceAr: string; nextDue: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  return {
    session: "Scale + polish 45m",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    nextDue: todayISO(int(150, 220)),
  };
}

export function generateDentalXray(country?: Country): { typeEn: string; typeAr: string; priceEn: string; priceAr: string; doseNote: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 800);
  return {
    typeEn: pick(["OPG", "CBCT small FOV"]) as string,
    typeAr: pick(["بانوراما", "مقطعية صغيرة"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    doseNote: { en: "Low dose — apron on", ar: "جرعة منخفضة — مريلة مثبتة" },
  };
}

export function generateDentalFilling(country?: Country): { tooth: string; materialEn: string; materialAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 900);
  const fdi = `${int(1, 4)}${int(1, 8)}`;
  return {
    tooth: `FDI ${fdi}`,
    materialEn: "Composite", materialAr: "حشوة تجميلية",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDentalCrown(country?: Country): { tooth: string; materialEn: string; materialAr: string; priceEn: string; priceAr: string; tempDate: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1200, 4500);
  const fdi = `${int(1, 4)}${int(1, 8)}`;
  return {
    tooth: `FDI ${fdi}`,
    materialEn: "Zirconia", materialAr: "زيركون",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    tempDate: todayISO(int(1, 14)),
  };
}

export function generateDentalImplantQuote(country?: Country): { implant: string; packageEn: string; packageAr: string; priceEn: string; priceAr: string; visits: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(3500, 9000);
  return {
    implant: pick(["Straumann", "Osstem"]) as string,
    packageEn: "Implant + abutment + crown", packageAr: "غرسة + دعامة + تاج",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    visits: `${pick([3, 4, 5])} visits`,
  };
}

export function generateDentalBracesPlan(country?: Country): { typeEn: string; typeAr: string; months: string; priceEn: string; priceAr: string; visits: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(8000, 25000);
  return {
    typeEn: pick(["Metal", "Clear aligners"]) as string,
    typeAr: pick(["معدني", "تقويم شفاف"]) as string,
    months: `${int(12, 30)} mo`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    visits: "Monthly",
  };
}

export function generateDentalAlignerStage(): { stage: string; trays: string; changeEvery: string; checkDate: string } {
  return {
    stage: `Stage ${int(1, 40)}/40`,
    trays: `U${int(1, 40)}/L${int(1, 40)}`,
    changeEvery: `${pick([7, 10, 14])} days`,
    checkDate: todayISO(int(14, 120)),
  };
}

export function generateDentalWhitening(country?: Country): { shadeFrom: string; shadeTo: string; sessions: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 2500);
  return {
    shadeFrom: `A${pick([2, 3])}`,
    shadeTo: "B1",
    sessions: `${pick([1, 2, 3])}×45m`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDentalExtraction(): { tooth: string; difficulty: Paired; aftercare: Paired } {
  const fdi = `${int(1, 4)}${int(1, 8)}`;
  return {
    tooth: `FDI ${fdi}`,
    difficulty: pick([{ en: "Simple", ar: "بسيط" }, { en: "Surgical wisdom", ar: "ضرس عقل جراحي" }]),
    aftercare: { en: "Gauze 30m + soft diet 3d", ar: "شاش ٣٠د + طعام لين ٣ أيام" },
  };
}

export function generateDentalRootCanal(country?: Country): { tooth: string; visits: string; priceEn: string; priceAr: string; crownNeeded: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(900, 3000);
  const fdi = `${int(1, 4)}${int(1, 8)}`;
  return {
    tooth: `FDI ${fdi}`,
    visits: `${pick([1, 2, 3])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    crownNeeded: { en: "Crown advised", ar: "يُنصح بتاج" },
  };
}

export function generateDentalKidsVisit(): { childEn: string; childAr: string; cooperation: Paired; fluoride: Paired; sticker: string } {
  const ch = generatePerson();
  return {
    childEn: ch.fullEn, childAr: ch.fullAr,
    cooperation: { en: "Brave — sticker earned", ar: "شجاع — يستحق ملصقًا" },
    fluoride: { en: "Varnish applied", ar: "تم تطبيق الفلورايد" },
    sticker: pick(["Star", "Dinosaur"]) as string,
  };
}

export function generateDentalEmergencySlot(): { painScore: string; slot: string; triage: Paired } {
  return {
    painScore: `${int(4, 10)}/10`,
    slot: `Today ${generateTime24()}`,
    triage: pick([{ en: "Swelling — priority", ar: "تورم — أولوية" }, { en: "Lost crown — same day", ar: "تاج مفقود — نفس اليوم" }]),
  };
}

export function generateDentalSterilization(): { pouch: string; indicator: Paired; expiry: string } {
  return {
    pouch: `PCH-${String(int(10000, 99999))}`,
    indicator: { en: "Pass (black stripes)", ar: "ناجح (خطوط سوداء)" },
    expiry: todayISO(int(20, 200)),
  };
}

export function generateDentalLabWork(): { crownId: string; shade: string; labEn: string; labAr: string; due: string } {
  return {
    crownId: `CR-${String(int(1000, 9999))}`,
    shade: `Vita ${"ABCD"[int(0, 3)]}${int(1, 4)}`,
    labEn: "Riyadh Ceramics", labAr: "سيراميك الرياض",
    due: todayISO(int(3, 21)),
  };
}

export function generateDentalConsent(): { procedure: Paired; risks: Paired; signed: Paired } {
  return {
    procedure: { en: "Extraction + sedation options", ar: "خلع + خيارات تخدير" },
    risks: { en: "Numbness, dry socket explained", ar: "شُرح الخدر والتهاب السنخ" },
    signed: { en: "E-signed", ar: "موقع إلكترونيًا" },
  };
}

export function generateDentalInsurancePredetermination(country?: Country): { code: string; coveredEn: string; coveredAr: string; patientEn: string; patientAr: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(500, 5000);
  const covered = Math.round(total * 0.7);
  return {
    code: "D2750",
    coveredEn: `${moneyFmt(covered)} ${c.currency}`, coveredAr: moneyAr(covered, c.currency),
    patientEn: `${moneyFmt(total - covered)} ${c.currency}`, patientAr: moneyAr(total - covered, c.currency),
  };
}

export function generateDentalRecall(): { patientEn: string; patientAr: string; intervalMo: string; due: string; channel: Paired } {
  const p = generatePerson();
  return {
    patientEn: p.fullEn, patientAr: p.fullAr,
    intervalMo: `${pick([6, 12])}mo`,
    due: todayISO(int(10, 300)),
    channel: { en: "SMS + call", ar: "رسالة + اتصال" },
  };
}

export function generateDentalHygienePlan(): { routine: Paired; interdental: Paired; fluoride: Paired } {
  return {
    routine: { en: "Brush 2×2min electric", ar: "فرشاة ٢×٢ دقيقة كهربائية" },
    interdental: { en: "Floss picks nightly", ar: "خيط ليلي" },
    fluoride: { en: "1450ppm paste", ar: "معجون ١٤٥٠ جزء/مليون" },
  };
}

export function generateDentalSecondOpinion(): Paired {
  return pick([
    { en: "Plan A: crown — Plan B: onlay, cheaper", ar: "خطة أ: تاج — خطة ب: حشوة جزئية، أرخص" },
    { en: "Both agree — proceed", ar: "كلتاهما متفقتان — تابع" },
  ]);
}


// ============================================================ wave 37: toys
// Kids products / safety / gifting. Paired EN ⇄ AR. (Distinct from video gaming.)

export function generateToyProduct(country?: Country): { nameEn: string; nameAr: string; ageRange: string; priceEn: string; priceAr: string; batteries: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 600);
  return {
    nameEn: pick(["Building blocks 250pc", "RC stunt car", "Talking doll"]) as string,
    nameAr: pick(["مكعبات بناء ٢٥٠ قطعة", "سيارة حركات", "دمية ناطقة"]) as string,
    ageRange: `${pick([3, 4, 6])}+ years`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    batteries: { en: pick(["AA ×4 included", "USB rechargeable"]) as string, ar: pick(["٤ بطاريات AA مشمولة", "شحن USB"]) as string },
  };
}

export function generateToyAgeRating(): Paired {
  return pick([
    { en: "3+ — no small parts", ar: "٣+ سنوات — بلا قطع صغيرة" },
    { en: "6+ — small parts warning", ar: "٦+ سنوات — تحذير قطع صغيرة" },
  ]);
}

export function generateToyBattery(): { type: string; qty: string; included: Paired } {
  return {
    type: pick(["AA", "AAA", "LR44", "9V"]) as string,
    qty: `×${pick([2, 4, 8])}`,
    included: pick([{ en: "Included", ar: "مشمولة" }, { en: "Not included", ar: "غير مشمولة" }]),
  };
}

export function generateToyRecall(): { batch: string; reason: Paired; remedy: Paired } {
  return {
    batch: `B-${String(int(10000, 99999))}`,
    reason: pick([{ en: "Button battery compartment", ar: "حجرة بطارية الزر" }, { en: "Paint lead retest", ar: "إعادة فحص رصاص الدهان" }]),
    remedy: { en: "Free fix kit + return label", ar: "طقم إصلاح مجاني + ملصق إرجاع" },
  };
}

export function generateToyGiftBox(country?: Country): { box: string; card: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(10, 60);
  return {
    box: pick(["Birthday box", "Eid box"]) as string,
    card: { en: "Handwritten card included", ar: "بطاقة مكتوبة بخط اليد مشمولة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToyBuildSet(country?: Country): { pieces: string; age: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 900);
  return {
    pieces: `${pick([100, 250, 500, 1000])} pcs`,
    age: `${pick([4, 6, 9])}+`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToyPlush(): { animalEn: string; animalAr: string; size: string; washable: Paired } {
  return {
    animalEn: pick(["Camel", "Falcon", "Oryx"]) as string,
    animalAr: pick(["جمل", "صقر", "مهاة"]) as string,
    size: `${pick([20, 30, 50])} cm`,
    washable: { en: "Machine washable", ar: "قابل للغسل" },
  };
}

export function generateToyRcCar(country?: Country): { scale: string; rangeM: string; batteryMin: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 900);
  return {
    scale: `1:${pick([10, 12, 16, 24])}`,
    rangeM: `${pick([30, 50, 100])} m`,
    batteryMin: `${pick([15, 20, 30])} min`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToyDroneKids(country?: Country): { weight: string; camera: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 800);
  return {
    weight: `${(100 + R() * 140).toFixed(0)} g`,
    camera: { en: "720p + altitude hold", ar: "٧٢٠p + ثبات ارتفاع" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToyCardGame(): { deck: string; players: string; age: string } {
  return {
    deck: pick(["Animal snap", "Number Uno-style"]) as string,
    players: `2–${pick([4, 6, 8])}`,
    age: `${pick([4, 6])}+`,
  };
}

export function generateToyPuzzle(): { pieces: string; age: string; size: string } {
  return {
    pieces: `${pick([24, 48, 100, 500])}`,
    age: `${pick([3, 5, 8])}+`,
    size: "A3 finished",
  };
}

export function generateToyArtKit(country?: Country): { kit: string; washable: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 300);
  return {
    kit: pick(["48 washable markers", "Watercolor 36"]) as string,
    washable: { en: "Washable", ar: "قابل للغسل" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToyScienceKit(): { kit: string; experiments: string; age: string } {
  return {
    kit: pick(["Volcano", "Crystal growing"]) as string,
    experiments: `${pick([5, 10, 25])}`,
    age: "8+ supervised",
  };
}

export function generateToyOutdoor(country?: Country): { itemEn: string; itemAr: string; age: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 700);
  return {
    itemEn: pick(["Kick scooter", "Balance bike"]) as string,
    itemAr: pick(["سكوتر ركل", "دراجة توازن"]) as string,
    age: `${pick([2, 3, 5])}+`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateToySwap(): { have: string; want: string; condition: Paired; meetup: string } {
  return {
    have: "Puzzle 500pc complete",
    want: "Any 1000pc",
    condition: { en: "Like new, all pieces", ar: "كالجديد، كل القطع" },
    meetup: pick(["Riyadh", "Jeddah"]) as string,
  };
}

export function generateToyLibraryLoan(): { toy: string; days: string; depositEn: string; depositAr: string } {
  return {
    toy: "Ride-on excavator",
    days: "14 days",
    depositEn: `${moneyFmt(100)} SAR`, depositAr: moneyAr(100, "SAR"),
  };
}

export function generateToyBirthdayRegistry(): { child: string; items: string; bought: string } {
  const ch = generatePerson();
  void ch;
  return {
    child: `Turning ${pick([1, 5, 7, 10])}`,
    items: `${int(3, 20)} wishes`,
    bought: `${int(0, 10)}/${int(3, 20)}`,
  };
}

export function generateToySafetyCheck(): Paired {
  return pick([
    { en: "ASTM F963 — pass", ar: "ASTM F963 — ناجح" },
    { en: "CE + age label verified", ar: "CE + ملصق العمر موثق" },
  ]);
}

export function generateToyBatteryRecycle(): Paired {
  return { en: "Drop-off: electronics store bin", ar: "التسليم: صندوق متجر الإلكترونيات" };
}

export function generateToyDonationBin(): { branchEn: string; branchAr: string; condition: Paired; receipt: string } {
  return {
    branchEn: pick(["Riyadh", "Dammam"]) as string,
    branchAr: pick(["الرياض", "الدمام"]) as string,
    condition: { en: "Clean + complete", ar: "نظيفة + كاملة" },
    receipt: `DN-${int(1000, 9999)}`,
  };
}

// ============================================================ wave 37: camping
// Desert camping ops. Paired EN ⇄ AR.

export function generateCampSite(): { nameEn: string; nameAr: string; areaEn: string; areaAr: string; feeEn: string; feeAr: string; permit: Paired } {
  const fee = pick([0, 50, 150]);
  return {
    nameEn: pick(["Thumamah North", "Al Kharrarah", "Rawdat Khuraim"]) as string,
    nameAr: pick(["الثمامة الشمالية", "الخررارة", "روضة خريم"]) as string,
    areaEn: "Open desert", areaAr: "صحراء مفتوحة",
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} SAR`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, "SAR"),
    permit: { en: "Same-day SMS permit", ar: "تصريح برسالة نفس اليوم" },
  };
}

export function generateCampTent(): { size: string; typeEn: string; typeAr: string; priceEn: string; priceAr: string } {
  const c = pick(COUNTRIES);
  void c;
  const price = int(300, 2500);
  return {
    size: `${pick([2, 4, 6, 8])}-person`,
    typeEn: pick(["Spring-up", "Air tent"]) as string,
    typeAr: pick(["نابضية", "هوائية"]) as string,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateCampFirePermit(): { permit: string; zone: string; validTill: string; status: Paired } {
  return {
    permit: `FIRE-${String(int(10000, 99999))}`,
    zone: pick(["Designated pits only", "Gas stoves only"]) as string,
    validTill: todayISO(int(1, 7)),
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Fire ban day", ar: "يوم حظر إشعال" }]),
  };
}

export function generateCampBbqKit(): { grill: string; coalKg: string; tools: Paired } {
  return {
    grill: pick(["Kettle 57cm", "Flat grill"]) as string,
    coalKg: `${pick([2, 5, 10])} kg`,
    tools: { en: "Tongs + blower included", ar: "ملقط + منفاخ مشمول" },
  };
}

export function generateCampSleepingBag(): { rating: string; season: Paired; priceEn: string; priceAr: string } {
  return {
    rating: `Comfort ${pick([0, 5, 10, 15])}°C`,
    season: pick([{ en: "3-season", ar: "٣ فصول" }, { en: "Winter", ar: "شتوي" }]),
    priceEn: `${moneyFmt(int(150, 900))} SAR`, priceAr: moneyAr(int(150, 900), "SAR"),
  };
}

export function generateCampLantern(): { lumens: string; batteryHrs: string; charge: Paired } {
  return {
    lumens: `${pick([200, 500, 1000])} lm`,
    batteryHrs: `${pick([6, 12, 48])}h`,
    charge: { en: "USB-C + solar", ar: "USB-C + شمسي" },
  };
}

export function generateCampCooler2(): { litres: string; iceDays: string; priceEn: string; priceAr: string } {
  return {
    litres: `${pick([25, 45, 70])} L`,
    iceDays: `${pick([2, 4, 7])} days`,
    priceEn: `${moneyFmt(int(200, 900))} SAR`, priceAr: moneyAr(int(200, 900), "SAR"),
  };
}

export function generateCampStove2(): { burners: string; fuel: Paired; priceEn: string; priceAr: string } {
  return {
    burners: `${pick([1, 2, 3])}`,
    fuel: pick([{ en: "Gas canister", ar: "علبة غاز" }, { en: "White gas", ar: "بنزين أبيض" }]),
    priceEn: `${moneyFmt(int(120, 700))} SAR`, priceAr: moneyAr(int(120, 700), "SAR"),
  };
}

export function generateCampWaterJerry2(): { litres: string; filled: Paired; priceEn: string; priceAr: string } {
  return {
    litres: `${pick([10, 20])} L`,
    filled: { en: "Filled, food-grade", ar: "معبأة، غذائية" },
    priceEn: `${moneyFmt(int(25, 90))} SAR`, priceAr: moneyAr(int(25, 90), "SAR"),
  };
}

export function generateCampSafetyBrief(): Paired {
  return { en: "Stay on track — carry 5L water/person", ar: "الزم المسار — احمل ٥ لتر ماء/للشخص" };
}

export function generateCampStarGazing(): { moonPhase: string; bestHour: string; bortle: string } {
  return {
    moonPhase: pick(["New moon", "Crescent"]) as string,
    bestHour: "01:00",
    bortle: `Class ${pick([1, 2, 3])}`,
  };
}

export function generateCampDuneRoute(): { wadi: string; km: string; difficulty: Paired; clearance: Paired } {
  return {
    wadi: pick(["Wadi Hanifah edge", "Rumah sands"]) as string,
    km: `${int(10, 150)} km loop`,
    difficulty: pick([{ en: "Easy sand", ar: "رمال سهلة" }, { en: "Soft — deflate tires", ar: "ناعمة — فرّغ الإطارات" }]),
    clearance: { en: "High clearance only", ar: "خلوص عالٍ فقط" },
  };
}

export function generateCampLeaveNoTrace2(): Paired {
  return { en: "Pack it in, pack it out — no burying", ar: "أحضرها معك وأخرجها — لا تدفن" };
}

export function generateCampRangerCheck(): { station: string; checkedIn: Paired; etaReturn: string } {
  return {
    station: pick(["Thumamah gate", "Khuraim gate"]) as string,
    checkedIn: { en: "Logged", ar: "مسجل" },
    etaReturn: `${todayISO(int(1, 3))} 18:00`,
  };
}

export function generateCampGroupSize(): { tents: string; persons: string; vehicles: string } {
  return {
    tents: `${int(1, 12)}`,
    persons: `${int(2, 40)}`,
    vehicles: `${int(1, 10)} 4x4`,
  };
}

export function generateCampTrashBags2(): { bags: string; sorted: Paired; dropPoint: string } {
  return {
    bags: `${int(2, 20)}`,
    sorted: { en: "Sorted: general/recyclables", ar: "مفرزة: عام/قابل للتدوير" },
    dropPoint: "Gate containers",
  };
}

export function generateCampWindForecast2(): { kph: string; gust: string; advisory: Paired } {
  return {
    kph: `${int(5, 60)}`,
    gust: `${int(10, 80)}`,
    advisory: { en: "Guy-lines + low tents", ar: "أحبال تثبيت + خيام منخفضة" },
  };
}

export function generateCampMorningCoffee2(): { dallah: string; persons: string; time: string } {
  return {
    dallah: pick(["Cardamom", "Saffron top"]) as string,
    persons: `${int(2, 15)}`,
    time: "06:30 sunrise",
  };
}

export function generateCampCheckout2(): { site: string; inspected: Paired; depositBackEn: string; depositBackAr: string } {
  return {
    site: `S-${int(1, 200)}`,
    inspected: { en: "Clean — no trace", ar: "نظيف — بلا أثر" },
    depositBackEn: `${moneyFmt(200)} SAR`, depositBackAr: moneyAr(200, "SAR"),
  };
}

export function generateCampPhotoSpot2(): { spot: string; sunriseTime: string; crowd: Paired } {
  return {
    spot: "Edge viewpoint",
    sunriseTime: "06:05",
    crowd: { en: "Quiet weekdays", ar: "هادئ أيام الأسبوع" },
  };
}

// ============================================================ wave 37: diving
// Red Sea diving ops. Paired EN ⇄ AR.

export function generateDiveCenter2(): { nameEn: string; nameAr: string; cityEn: string; cityAr: string; rating: string } {
  return {
    nameEn: pick(["Red Sea Divers", "Jeddah Scuba"]) as string,
    nameAr: pick(["غواصو البحر الأحمر", "سكوبا جدة"]) as string,
    cityEn: pick(["Jeddah", "Yanbu"]) as string,
    cityAr: pick(["جدة", "ينبع"]) as string,
    rating: (4 + R()).toFixed(1),
  };
}

export function generateDiveCertification2(): { agency: string; level: string; dives: string; priceEn: string; priceAr: string } {
  return {
    agency: pick(["PADI", "SSI"]) as string,
    level: pick(["Open Water", "Advanced"]) as string,
    dives: `${pick([4, 9])} dives`,
    priceEn: `${moneyFmt(int(1200, 3500))} SAR`, priceAr: moneyAr(int(1200, 3500), "SAR"),
  };
}

export function generateDiveFunDive2(): { siteEn: string; siteAr: string; depthM: string; duration: string; priceEn: string; priceAr: string } {
  return {
    siteEn: pick(["Shark Reef", "Cable wreck"]) as string,
    siteAr: pick(["شعاب القرش", "حطام الكيبل"]) as string,
    depthM: `${pick([12, 18, 30])} m`,
    duration: "45 min",
    priceEn: `${moneyFmt(int(250, 600))} SAR`, priceAr: moneyAr(int(250, 600), "SAR"),
  };
}

export function generateDiveTryScuba2(): { pool: string; hours: string; minAge: string; priceEn: string; priceAr: string } {
  return {
    pool: "5m training pool",
    hours: "3h",
    minAge: "10+",
    priceEn: `${moneyFmt(int(200, 500))} SAR`, priceAr: moneyAr(int(200, 500), "SAR"),
  };
}

export function generateDiveGearRental2(country?: Country): { set: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const days = int(1, 7);
  return {
    set: "BCD + reg + wetsuit + fins",
    days: `${days}d`,
    priceEn: `${moneyFmt(days * 120)} SAR`, priceAr: moneyAr(days * 120, "SAR"),
  };
}

export function generateDiveTankFill2(): { bar: string; mix: string; priceEn: string; priceAr: string } {
  return {
    bar: "200 bar",
    mix: pick(["Air", "Nitrox 32"]) as string,
    priceEn: `${moneyFmt(int(20, 60))} SAR`, priceAr: moneyAr(int(20, 60), "SAR"),
  };
}

export function generateDiveBoatTrip2(country?: Country): { boat: string; sites: string; lunch: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    boat: `RB-${int(1, 20)} (12 divers)`,
    sites: "2 dives",
    lunch: { en: "Included", ar: "مشمول" },
    priceEn: `${moneyFmt(int(400, 900))} SAR`, priceAr: moneyAr(int(400, 900), "SAR"),
  };
}

export function generateDiveBuddyCheck2(): Paired {
  return { en: "BWRAF — air on, weights right", ar: "BWRAF — الهواء مفتوح، الأوزان يمين" };
}

export function generateDiveLogbook2(): { dives: string; maxDepth: string; totalMin: string } {
  return {
    dives: `${int(1, 500)}`,
    maxDepth: `${int(10, 60)} m`,
    totalMin: `${int(60, 30000)} min`,
  };
}

export function generateDiveCover2(country?: Country): { days: string; depthLimitM: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    days: `${pick([7, 30, 365])} days`,
    depthLimitM: "30 m rec",
    priceEn: `${moneyFmt(int(80, 700))} SAR`, priceAr: moneyAr(int(80, 700), "SAR"),
  };
}

export function generateDiveCameraHousing2(country?: Country): { model: string; depthRatingM: string; rentalEn: string; rentalAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    model: pick(["TG-7 housing", "GoPro housing"]) as string,
    depthRatingM: "60 m",
    rentalEn: `${moneyFmt(int(100, 300))} SAR/day`, rentalAr: `${moneyAr(int(100, 300), "SAR")}/يوم`,
  };
}

export function generateDiveWetsuitSize2(): { height: string; weight: string; size: string } {
  return {
    height: `${int(150, 200)} cm`,
    weight: `${int(45, 120)} kg`,
    size: `M-${pick(["S", "M", "L", "XL"])} 5mm`,
  };
}

export function generateDiveSeasonWindow2(): Paired {
  return { en: "Oct–May, viz 20–30 m, 26–29°C", ar: "أكتوبر–مايو، رؤية ٢٠–٣٠م، ٢٦–٢٩°م" };
}

export function generateDiveMarineSighting2(): Paired {
  return pick([
    { en: "Green turtle — Ras Al-Yasmin", ar: "سلحفاة خضراء — رأس الياسمين" },
    { en: "Whale shark (Mar–May)", ar: "قرش حوتي (مارس–مايو)" },
    { en: "Dugong pair — Gulf side", ar: "زوج أطوم — جانب الخليج" },
  ]);
}

export function generateDiveNightDive2(country?: Country): { site: string; torch: Paired; minLevel: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    site: "House reef",
    torch: { en: "Included, red mode", ar: "مشمول، وضع أحمر" },
    minLevel: "Advanced",
    priceEn: `${moneyFmt(int(300, 700))} SAR`, priceAr: moneyAr(int(300, 700), "SAR"),
  };
}

export function generateDiveWreckDive2(): { wreck: string; depthM: string; penetration: Paired; minCert: string } {
  return {
    wreck: "Cable layer wreck",
    depthM: "28 m deck",
    penetration: { en: "No penetration — rec", ar: "بلا دخول — ترفيهي" },
    minCert: "Advanced + wreck spec",
  };
}

export function generateDiveRefresher2(country?: Country): { poolHours: string; checkoutDive: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    poolHours: "2h",
    checkoutDive: "Shore dive",
    priceEn: `${moneyFmt(int(250, 600))} SAR`, priceAr: moneyAr(int(250, 600), "SAR"),
  };
}

export function generateDiveKidsBubblemaker2(country?: Country): { age: string; depthMaxM: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    age: "8+",
    depthMaxM: "2 m pool",
    priceEn: `${moneyFmt(int(200, 450))} SAR`, priceAr: moneyAr(int(200, 450), "SAR"),
  };
}

export function generateDiveEqualizationTip2(): Paired {
  return { en: "Valsalva gently, early and often", ar: "فالسالفا بلطف، مبكرًا وباستمرار" };
}

export function generateDiveNoFlyTime2(): { lastDive: string; flyAfter: string; status: Paired } {
  return {
    lastDive: `${todayISO(int(-3, 0))} 14:00`,
    flyAfter: `${todayISO(int(1, 3))} 08:00`,
    status: { en: "18h surface — clear to fly", ar: "١٨ ساعة سطح — مسموح بالطيران" },
  };
}

// ============================================================ wave 37: skiing
// Trojena / winter season ops. Paired EN ⇄ AR.

export function generateSkiResortDay2(): { resortEn: string; resortAr: string; date: string; liftStatus: Paired } {
  return {
    resortEn: "Trojena", resortAr: "تروجينا",
    date: todayISO(int(30, 400)),
    liftStatus: pick([{ en: "9/12 lifts spinning", ar: "٩/١٢ مصعدًا يعمل" }, { en: "Wind hold upper", ar: "توقف علوي للرياح" }]),
  };
}

export function generateSkiLiftTicket2(country?: Country): { type: string; priceEn: string; priceAr: string; queue: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(200, 600);
  return {
    type: pick(["Day", "Half-day"]) as string,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
    queue: `${int(0, 25)} min`,
  };
}

export function generateSkiRentalPackage2(country?: Country): { level: string; items: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(150, 500);
  return {
    level: pick(["Beginner", "Performance"]) as string,
    items: "Skis + boots + poles + helmet",
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiLesson2(country?: Country): { level: string; instructor: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const ins = generatePerson();
  const price = int(200, 600);
  return {
    level: `Lv ${int(1, 6)}`,
    instructor: ins.fullEn,
    hours: `${pick([1, 2])}h private`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiSlope2(): { name: string; grade: Paired; lengthM: string; open: Paired } {
  return {
    name: pick(["Wadi run", "Summit ridge"]) as string,
    grade: pick([{ en: "Blue", ar: "زرقاء" }, { en: "Red", ar: "حمراء" }, { en: "Black", ar: "سوداء" }]),
    lengthM: `${int(400, 3000)} m`,
    open: { en: "Groomed", ar: "ممهّدة" },
  };
}

export function generateSkiSnowReport2(): { baseCm: string; freshCm: string; groomedPct: string; temp: string } {
  return {
    baseCm: `${int(40, 250)} cm`,
    freshCm: `${int(0, 40)} cm/24h`,
    groomedPct: `${int(50, 100)}%`,
    temp: `${int(-12, 5)}°C summit`,
  };
}

export function generateSkiGondola2(): { line: string; waitMin: string; capacity: string } {
  return {
    line: `G${int(1, 6)}`,
    waitMin: `${int(0, 30)} min`,
    capacity: "8-seat",
  };
}

export function generateSkiKidsClub2(country?: Country): { age: string; hours: string; lunch: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(150, 500);
  return {
    age: "4–12",
    hours: "10:00–15:00",
    lunch: { en: "Included", ar: "مشمول" },
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiNightSkiing2(country?: Country): { nights: string; litRuns: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(120, 400);
  return {
    nights: pick(["Thu", "Fri", "Thu–Sat"]) as string,
    litRuns: `${pick([3, 5, 8])} runs`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiApresSpot2(country?: Country): { venue: string; hotChocPriceEn: string; hotChocPriceAr: string; view: Paired } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(20, 60);
  return {
    venue: "Summit lodge terrace",
    hotChocPriceEn: `${moneyFmt(price)} SAR`, hotChocPriceAr: moneyAr(price, "SAR"),
    view: { en: "Sunset over valley", ar: "غروب فوق الوادي" },
  };
}

export function generateSkiWaxService2(country?: Country): { skis: string; wax: Paired; timeMin: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(40, 150);
  return {
    skis: "1 pair",
    wax: pick([{ en: "All-temp", ar: "كل الظروف" }, { en: "Cold", ar: "بارد" }]),
    timeMin: `${pick([20, 40, 60])} min`,
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiBootFit2(): { mondoSize: string; footWidth: string; heatMold: Paired } {
  return {
    mondoSize: `${(22 + R() * 8).toFixed(1)}`,
    footWidth: pick(["98mm race", "100mm comfort"]) as string,
    heatMold: { en: "Included", ar: "مشمول" },
  };
}

export function generateSkiHelmetRental2(country?: Country): { size: string; sanitized: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(30, 90);
  return {
    size: pick(["S", "M", "L", "XL"]) as string,
    sanitized: { en: "Sanitized + liner", ar: "معقمة + بطانة" },
    priceEn: `${moneyFmt(price)} SAR`, priceAr: moneyAr(price, "SAR"),
  };
}

export function generateSkiLessonProgress2(): { levelFrom: string; levelTo: string; runs: string } {
  return {
    levelFrom: `Lv ${int(1, 5)}`,
    levelTo: `Lv ${int(2, 6)}`,
    runs: `${int(3, 20)} green runs linked`,
  };
}

export function generateSkiRaceNight2(country?: Country): { format: string; entryFeeEn: string; entryFeeAr: string; prize: Paired } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const fee = int(50, 300);
  return {
    format: "Parallel slalom, best of 3",
    entryFeeEn: `${moneyFmt(fee)} SAR`, entryFeeAr: moneyAr(fee, "SAR"),
    prize: { en: "Day pass ×2", ar: "تذكرتا يوم" },
  };
}

export function generateSkiFirstAidPost2(): { hut: string; patrollers: string; toboggan: Paired } {
  return {
    hut: `Aid-${int(1, 5)} mid-mountain`,
    patrollers: `${int(2, 8)} on duty`,
    toboggan: { en: "Ready", ar: "جاهزة" },
  };
}

export function generateSkiWeatherHold2(): Paired {
  return pick([
    { en: "Upper lifts hold — wind 70kph", ar: "المصاعد العلوية متوقفة — رياح ٧٠ كم/س" },
    { en: "All lifts spinning", ar: "كل المصاعد تعمل" },
  ]);
}

export function generateSkiShuttleBus2(): { route: string; intervalMin: string; lastRide: string } {
  return {
    route: "Village ↔ base",
    intervalMin: `${pick([10, 15, 20])} min`,
    lastRide: "23:30",
  };
}

export function generateSkiLocker2(country?: Country): { size: string; dayRateEn: string; dayRateAr: string; location: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  const price = int(20, 80);
  return {
    size: pick(["S", "M", "Family"]) as string,
    dayRateEn: `${moneyFmt(price)} SAR`, dayRateAr: moneyAr(price, "SAR"),
    location: "Base lodge level 1",
  };
}

export function generateSkiSeasonLeague2(): { team: string; points: string; rank: string } {
  return {
    team: `Riyadh Racers ${int(1, 9)}`,
    points: `${int(0, 500)}`,
    rank: `#${int(1, 40)}`,
  };
}


// ============================================================ wave 38: optical
// Eyewear / eye care retail + clinic. Paired EN ⇄ AR.

export function generateOpticalExam(country?: Country): { clinicEn: string; clinicAr: string; doctorEn: string; doctorAr: string; date: string; finding: Paired } {
  const d = generatePerson();
  const clinic = pick([
    { en: "Riyadh Eye Center", ar: "مركز الرياض للعيون" },
    { en: "Jeddah Optics Clinic", ar: "عيادة جدة للبصريات" },
  ]);
  return {
    clinicEn: clinic.en, clinicAr: clinic.ar,
    doctorEn: "Dr. " + d.fullEn, doctorAr: "د. " + d.fullAr,
    date: `${todayISO(int(1, 90))} ${generateTime24()}`,
    finding: pick([{ en: "Mild myopia -2.00", ar: "قصر نظر خفيف -٢٫٠٠" }, { en: "Healthy — 12mo recall", ar: "سليم — مراجعة ١٢ شهرًا" }]),
  };
}

export function generateOpticalGlasses(country?: Country): { frame: string; lens: Paired; priceEn: string; priceAr: string; days: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 1800);
  return {
    frame: pick(["Acetate square", "Titanium rimless"]) as string,
    lens: pick([{ en: "Single-vision 1.67", ar: "أحادية ١٫٦٧" }, { en: "Progressive", ar: "متدرجة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    days: `${pick([1, 3, 7])} days`,
  };
}

export function generateOpticalSunglasses(country?: Country): { type: Paired; uv: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 1500);
  return {
    type: pick([{ en: "Polarized", ar: "مستقطبة" }, { en: "Photochromic", ar: "متكيفة مع الضوء" }]),
    uv: "UV400",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateOpticalContacts(country?: Country): { type: string; boxes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  return {
    type: pick(["Daily disposable", "Monthly"]) as string,
    boxes: `${pick([1, 3, 6])} boxes`,
    priceEn: `${moneyFmt(int(120, 900))} ${c.currency}`, priceAr: moneyAr(int(120, 900), c.currency),
  };
}

export function generateOpticalKidsMyopia(): { child: string; program: Paired; review: string } {
  return {
    child: `Age ${pick([6, 8, 10, 12])}`,
    program: pick([{ en: "Low-dose atropine + reviews", ar: "أتروبين منخفض + مراجعات" }, { en: "Ortho-K overnight", ar: "أورثو-كي ليلي" }]),
    review: `Every ${pick([3, 6])} months`,
  };
}

export function generateOpticalBlueLight(): Paired {
  return pick([
    { en: "Blue-cut for screens 8h+", ar: "قصّ الأزرق للشاشات ٨ ساعات+" },
    { en: "No coating needed outdoors", ar: "لا حاجة للتغليف خارجًا" },
  ]);
}

export function generateOpticalReading(country?: Country): { age: string; add: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 700);
  return {
    age: "40+",
    add: `+${(1 + R() * 2.5).toFixed(2)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateOpticalRepair(): { fixEn: string; fixAr: string; priceEn: string; priceAr: string; timeMin: string } {
  const c = pick(COUNTRIES);
  void c;
  const fix = pick([
    { en: "Nose pads + alignment", ar: "وسائد أنف + ضبط" },
    { en: "Temple arm weld", ar: "لحام الذراع" },
  ]);
  const rprice = pick([0, 30, 80]);
  return {
    fixEn: fix.en, fixAr: fix.ar,
    priceEn: `${moneyFmt(rprice)} SAR`, priceAr: moneyAr(rprice, "SAR"),
    timeMin: `${pick([10, 20, 45])} min`,
  };
}

export function generateOpticalPrescription(): { sphR: string; sphL: string; cylR: string; cylL: string; axisR: string; axisL: string; add: string; pdMm: string; expiry: string } {
  const f = (v: number): string => `${v >= 0 ? "+" : ""}${v.toFixed(2)}`;
  return {
    sphR: f(-6 + R() * 8), sphL: f(-6 + R() * 8),
    cylR: (-2 + R() * 2).toFixed(2), cylL: (-2 + R() * 2).toFixed(2),
    axisR: `${int(1, 180)}`, axisL: `${int(1, 180)}`,
    add: `+${(1 + R() * 2).toFixed(2)}`,
    pdMm: `${(58 + R() * 12).toFixed(1)}`,
    expiry: todayISO(int(180, 720)),
  };
}

export function generateOpticalPdMeasure(): { pdMm: string; method: Paired; verified: Paired } {
  return {
    pdMm: `${(58 + R() * 12).toFixed(1)} mm`,
    method: { en: "Digital pupillometer", ar: "جهاز رقمي" },
    verified: { en: "Double-checked", ar: "تم التحقق مرتين" },
  };
}

export function generateOpticalLasikConsult(country?: Country): { cornealUm: string; candidacy: Paired; priceEn: string; priceAr: string; clinicEn: string; clinicAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(5000, 12000);
  return {
    cornealUm: `${int(480, 620)} µm`,
    candidacy: pick([{ en: "Eligible — both eyes", ar: "مؤهل — كلتا العينين" }, { en: "PRK instead (thin cornea)", ar: "PRK بدلًا (قرنية رقيقة)" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    clinicEn: "LASIK center", clinicAr: "مركز الليزك",
  };
}

export function generateOpticalPrkVsLasik(): Paired {
  return pick([
    { en: "LASIK: flap, 24h recovery", ar: "ليزك: شريحة، تعافٍ ٢٤ ساعة" },
    { en: "PRK: no flap, 4-day recovery", ar: "PRK: بلا شريحة، تعافٍ ٤ أيام" },
  ]);
}

export function generateOpticalAftercareDrops(): { drops: string; schedule: string; followup: string } {
  return {
    drops: "Preservative-free tears",
    schedule: "4× daily 2 weeks",
    followup: todayISO(int(7, 90)),
  };
}

export function generateOpticalNightDriving(): Paired {
  return { en: "Anti-glare + clean lenses weekly", ar: "مضاد انعكاس + نظف العدسات أسبوعيًا" };
}

export function generateOpticalSportsGoggles(country?: Country): { sport: string; strap: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 900);
  return {
    sport: pick(["Football", "Cycling"]) as string,
    strap: { en: "Headband included", ar: "شريط رأس مشمول" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateOpticalSafetyGlasses(): { site: string; standard: string; sideshield: Paired } {
  return {
    site: pick(["Workshop", "Lab"]) as string,
    standard: "EN166",
    sideshield: { en: "Side shields fitted", ar: "حواجز جانبية مثبتة" },
  };
}

export function generateOpticalSecondPair(country?: Country): { discountPct: string; frame: string; validTill: string; priceCapEn: string; priceCapAr: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    discountPct: `${pick([20, 30, 50])}%`,
    frame: "Equal or lower value",
    validTill: todayISO(int(14, 90)),
    priceCapEn: `Up to ${moneyFmt(800)} SAR`, priceCapAr: `حتى ${moneyAr(800, "SAR")}`,
  };
}

export function generateOpticalDirectBilling(country?: Country): { insurerEn: string; insurerAr: string; coveredEn: string; coveredAr: string; patientEn: string; patientAr: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(400, 2000);
  const covered = Math.round(total * 0.8);
  return {
    insurerEn: "Tawuniya", insurerAr: "التعاونية",
    coveredEn: `${moneyFmt(covered)} ${c.currency}`, coveredAr: moneyAr(covered, c.currency),
    patientEn: `${moneyFmt(total - covered)} ${c.currency}`, patientAr: moneyAr(total - covered, c.currency),
  };
}

export function generateOpticalRecall(): { patientEn: string; patientAr: string; intervalMo: string; due: string; channel: Paired } {
  const p = generatePerson();
  return {
    patientEn: p.fullEn, patientAr: p.fullAr,
    intervalMo: `${pick([6, 12])}mo`,
    due: todayISO(int(30, 365)),
    channel: { en: "SMS + call", ar: "رسالة + اتصال" },
  };
}

export function generateOpticalTradeIn(country?: Country): { oldFrames: string; creditEn: string; creditAr: string; newMinEn: string; newMinAr: string } {
  const c = country ?? pick(COUNTRIES);
  const credit = int(50, 300);
  return {
    oldFrames: "Any brand, intact",
    creditEn: `${moneyFmt(credit)} ${c.currency}`, creditAr: moneyAr(credit, c.currency),
    newMinEn: `${moneyFmt(400)} ${c.currency}+`, newMinAr: `${moneyAr(400, c.currency)}+`,
  };
}

// ============================================================ wave 38: furniture
// Showroom / custom order / delivery / assembly. Paired EN ⇄ AR.

export function generateFurnitureShowroom(): { storeEn: string; storeAr: string; section: string; designerAvail: Paired } {
  const store = pick([
    { en: "Home Centre", ar: "هوم سنتر" },
    { en: "Pan Emirates", ar: "بان إميريتس" },
    { en: "IKEA Riyadh", ar: "ايكيا الرياض" },
  ]);
  return {
    storeEn: store.en, storeAr: store.ar,
    section: pick(["Living", "Bedroom", "Outdoor"]) as string,
    designerAvail: { en: "Free 30-min consult", ar: "استشارة مجانية ٣٠ دقيقة" },
  };
}

export function generateFurnitureSofaConfig(country?: Country): { seats: string; fabricEn: string; fabricAr: string; color: Paired; recliner: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(2000, 15000);
  const fabric = pick([
    { en: "Linen", ar: "كتان" },
    { en: "Velvet", ar: "مخمل" },
    { en: "Leather", ar: "جلد" },
  ]);
  return {
    seats: `${pick([2, 3, 5, 7])}-seater${R() < 0.5 ? " L-shape" : ""}`,
    fabricEn: fabric.en, fabricAr: fabric.ar,
    color: pick([{ en: "Beige", ar: "بيج" }, { en: "Sage", ar: "مريمية" }, { en: "Navy", ar: "كحلي" }]),
    recliner: R() < 0.5 ? { en: "Recliner ends", ar: "أطراف استرخاء" } : { en: "Fixed back", ar: "ظهر ثابت" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureCustomOrder(country?: Country): { itemEn: string; itemAr: string; fabricEn: string; fabricAr: string; leadWeeks: string; depositEn: string; depositAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 20000);
  return {
    itemEn: "Majlis set to measure", itemAr: "مجلس تفصيل",
    fabricEn: "Stain-resistant", fabricAr: "مقاوم للبقع",
    leadWeeks: `${pick([3, 6, 8, 12])} weeks`,
    depositEn: `${moneyFmt(Math.round(price / 2))} ${c.currency} (50%)`, depositAr: `${moneyAr(Math.round(price / 2), c.currency)} (٥٠٪)`,
  };
}

export function generateFurnitureFabricSwatch(): { swatches: string; borrowedTill: string; deposit: Paired } {
  return {
    swatches: `${pick([3, 5, 8])} swatches`,
    borrowedTill: todayISO(int(3, 14)),
    deposit: { en: "ID held", ar: "الهوية محجوزة" },
  };
}

export function generateFurnitureDeliverySlot(): { day: string; window: string; floor: string; elevator: Paired } {
  return {
    day: todayISO(int(2, 21)),
    window: `${generateTime24()}–${generateTime24()}`,
    floor: `Floor ${int(0, 30)}`,
    elevator: pick([{ en: "Service elevator booked", ar: "مصعد خدمة محجوز" }, { en: "Stairs only", ar: "درج فقط" }]),
  };
}

export function generateFurnitureAssembly(country?: Country): { items: string; techs: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = 1 + R() * 5;
  return {
    items: `${int(1, 12)} items`,
    techs: `${pick([1, 2])} techs`,
    hours: `${hours.toFixed(1)}h`,
    priceEn: `${moneyFmt(Math.round(hours * 80))} ${c.currency}`, priceAr: moneyAr(Math.round(hours * 80), c.currency),
  };
}

export function generateFurnitureOldRemoval(country?: Country): { pieces: string; donate: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 100, 200]);
  return {
    pieces: `${int(1, 8)} pcs`,
    donate: pick([{ en: "Donate if usable", ar: "تبرع إن كان صالحًا" }, { en: "Recycle", ar: "تدوير" }]),
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateFurnitureWarranty(): { years: string; covers: Paired; claimNo: string } {
  return {
    years: `${pick([1, 2, 5])} years`,
    covers: { en: "Frame + springs", ar: "الهيكل + النوابض" },
    claimNo: `WR-${String(int(10000, 99999))}`,
  };
}

export function generateFurnitureRoomMeasure(): { room: string; lengthM: string; widthM: string; measurer: string; date: string } {
  return {
    room: pick(["Majlis", "Living", "Bedroom 2"]) as string,
    lengthM: `${(3 + R() * 5).toFixed(1)} m`,
    widthM: `${(3 + R() * 4).toFixed(1)} m`,
    measurer: generateUsername("measure", "pro"),
    date: todayISO(int(1, 14)),
  };
}

export function generateFurniture3dPlan(): { rooms: string; revisions: string; deliveryDays: string } {
  return {
    rooms: `${pick([1, 2, 3])}`,
    revisions: `${pick([1, 2, 3])} rounds`,
    deliveryDays: `${pick([3, 7, 14])} days`,
  };
}

export function generateFurnitureNurserySet(country?: Country): { crib: string; changer: string; dresser: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 6000);
  return {
    crib: "Convertible crib",
    changer: "Changer top",
    dresser: "3-drawer",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureOfficeDesk(country?: Country): { topSize: string; heightAdj: Paired; cableTray: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 4000);
  return {
    topSize: `${pick([120, 140, 160, 180])}×80cm`,
    heightAdj: { en: "Electric sit-stand", ar: "كهربائي جلوس-وقوف" },
    cableTray: { en: "Included", ar: "مشمول" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureOutdoorSet(country?: Country): { table: string; chairs: string; weatherproof: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(900, 6000);
  return {
    table: "Teak-look aluminum",
    chairs: `${pick([4, 6, 8])}`,
    weatherproof: { en: "UV + rust warranty 3y", ar: "ضمان أشعة/صدأ ٣ سنوات" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureMattressQuiz(): { sleepStyle: Paired; firmness: string; trialNights: string } {
  return {
    sleepStyle: pick([{ en: "Side sleeper", ar: "نوم جانبي" }, { en: "Back sleeper", ar: "نوم على الظهر" }]),
    firmness: `${pick(["Medium", "Medium-firm", "Firm"])} — ${pick([7, 8, 9])}/10`,
    trialNights: `${pick([100, 120])} nights`,
  };
}

export function generateFurnitureBedFrame(country?: Country): { size: string; storage: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 5000);
  return {
    size: pick(["Queen 160", "King 180", "Split 2×100"]) as string,
    storage: pick([{ en: "Ottoman storage", ar: "تخزين عثماني" }, { en: "No storage", ar: "بلا تخزين" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureWardrobe(country?: Country): { doors: Paired; mirror: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1200, 8000);
  return {
    doors: pick([{ en: "Sliding 2-door", ar: "منزلق بابان" }, { en: "Hinged 4-door", ar: "مفصلي ٤ أبواب" }]),
    mirror: pick([{ en: "Full mirror", ar: "مرآة كاملة" }, { en: "No mirror", ar: "بلا مرآة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureDiningTable(country?: Country): { seats: string; extendable: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(900, 6000);
  return {
    seats: `${pick([4, 6, 8, 10, 12])}`,
    extendable: pick([{ en: "+2 leaves", ar: "+ وصلتين" }, { en: "Fixed", ar: "ثابت" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureCoffeeTable(country?: Country): { shape: string; liftTop: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 1500);
  return {
    shape: pick(["Round 90cm", "Oval nesting"]) as string,
    liftTop: pick([{ en: "Lift-top storage", ar: "سطح رفع مع تخزين" }, { en: "Fixed", ar: "ثابت" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureTvUnit(country?: Country): { screenInchMax: string; cableMgmt: Paired; floating: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 3500);
  return {
    screenInchMax: `Up to ${pick([55, 65, 75, 85])}"`,
    cableMgmt: { en: "Hidden raceway", ar: "مسار مخفي" },
    floating: pick([{ en: "Wall-hung", ar: "معلق" }, { en: "Floor standing", ar: "أرضي" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFurnitureRugGuide(): { roomM: string; rugM: string; pileLow: Paired } {
  return {
    roomM: "4×5",
    rugM: "2.5×3.5 (front legs on)",
    pileLow: { en: "Low pile — robot-vacuum safe", ar: "وبر منخفض — آمن لمكنسة الروبوت" },
  };
}

// ============================================================ wave 38: vehicle care
// Wash / detailing / ceramic / tint / PDR. Paired EN ⇄ AR. (Distinct from
// ownership/service in auto and handyman jobs in repair.)

export function generateVehicleWash(country?: Country): { packageEn: string; packageAr: string; priceEn: string; priceAr: string; durationMin: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 150);
  const pkg = pick([
    { en: "Foam + interior vacuum", ar: "رغوة + شفط داخلي" },
    { en: "Full body + underbody", ar: "هيكل كامل + أسفل" },
  ]);
  return {
    packageEn: pkg.en, packageAr: pkg.ar,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    durationMin: `${pick([20, 35, 60])} min`,
  };
}

export function generateVehicleDetail(country?: Country): { level: string; steps: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1500);
  return {
    level: pick(["Showroom", "New-car prep"]) as string,
    steps: `${pick([12, 18, 25])} steps`,
    hours: `${(3 + R() * 9).toFixed(0)}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleCeramic(country?: Country): { years: string; hardness: string; warranty: Paired; priceEn: string; priceAr: string; cureHrs: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(900, 4000);
  return {
    years: `${pick([2, 5, 9])}-year`,
    hardness: "9H",
    warranty: { en: "Registered + annual check", ar: "مسجل + فحص سنوي" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    cureHrs: "48h no wash",
  };
}

export function generateVehiclePpf(country?: Country): { panel: Paired; film: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(2500, 25000);
  return {
    panel: pick([{ en: "Full front", ar: "المقدمة كاملة" }, { en: "Full body stealth", ar: "كامل مطفي" }]),
    film: "Self-healing TPU 8.5mil",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleTint(country?: Country): { vltPct: string; warranty: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1200);
  return {
    vltPct: `VLT ${pick([30, 20, 15, 5])}% (check local rules)`,
    warranty: `${pick([2, 5, 10])}y fade/bubble`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehiclePolish(country?: Country): { stage: string; swirlRemovalPct: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 2000);
  return {
    stage: `${pick([1, 2, 3])}-step`,
    swirlRemovalPct: `${pick([60, 85, 95])}%`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleInterior(country?: Country): { seats: Paired; shampoo: string; steam: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 700);
  return {
    seats: pick([{ en: "Leather clean + condition", ar: "تنظيف جلد + ترطيب" }, { en: "Fabric extraction", ar: "استخلاص قماش" }]),
    shampoo: "pH-neutral",
    steam: { en: "AC ducts steamed", ar: "تبخير مجاري المكيف" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleEngineBay(country?: Country): { degrease: string; dressing: Paired; priceEn: string; priceAr: string; safeWash: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 350);
  return {
    degrease: "Citrus degrease",
    dressing: { en: "Plastics dressed", ar: "تلميع البلاستيك" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    safeWash: { en: "Battery/ecu bagged", ar: "البطارية/الكمبيوتر مغطاة" },
  };
}

export function generateVehicleOdor(country?: Country): { sourceEn: string; sourceAr: string; ozoneHrs: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  const src = pick([
    { en: "Smoke", ar: "دخان" },
    { en: "Milk spill", ar: "حليب منسكب" },
    { en: "AC mold", ar: "عفن المكيف" },
  ]);
  return {
    sourceEn: src.en, sourceAr: src.ar,
    ozoneHrs: `${pick([1, 2, 4])}h ozone`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleHeadlight(country?: Country): { restoreVsReplace: Paired; priceEn: string; priceAr: string; warrantyMo: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 600);
  return {
    restoreVsReplace: pick([{ en: "Restore (sand + seal)", ar: "ترميم (صنفرة + ختم)" }, { en: "Replace assembly", ar: "استبدال الوحدة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    warrantyMo: `${pick([6, 12, 24])} mo`,
  };
}

export function generateVehicleMembership(country?: Country): { washesPerMo: string; priceEn: string; priceAr: string; rollover: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(129, 399);
  return {
    washesPerMo: `${pick([4, 8, 30])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
    rollover: { en: "2 roll over", ar: "٢ تُرحّل" },
  };
}

export function generateVehicleMobileWash(country?: Country): { location: Paired; waterless: Paired; priceEn: string; priceAr: string; slot: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 250);
  return {
    location: pick([{ en: "Home", ar: "المنزل" }, { en: "Office basement", ar: "قبو المكتب" }]),
    waterless: pick([{ en: "Waterless eco wash", ar: "غسيل جاف صديق" }, { en: "Rinseless 3L", ar: "شطف ٣ لتر" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    slot: `${todayISO(int(0, 7))} ${generateTime24()}`,
  };
}

export function generateVehicleFleetWash(country?: Country): { vehicles: string; perUnitEn: string; perUnitAr: string; frequency: Paired; contract: string } {
  const c = country ?? pick(COUNTRIES);
  const per = int(25, 90);
  return {
    vehicles: `${int(5, 200)}`,
    perUnitEn: `${moneyFmt(per)} ${c.currency}`, perUnitAr: moneyAr(per, c.currency),
    frequency: { en: "Weekly on-site", ar: "أسبوعي بالموقع" },
    contract: `${pick([6, 12])} months`,
  };
}

export function generateVehicleShowroomPrep(): { dealership: string; cars: string; perCar: Paired; checklist: Paired } {
  return {
    dealership: pick(["Main Riyadh branch", "Jeddah Corniche branch"]) as string,
    cars: `${int(5, 60)}`,
    perCar: { en: "Wash + vacuum + windows", ar: "غسيل + شفط + نوافذ" },
    checklist: { en: "QC photos before/after", ar: "صور ضبط قبل/بعد" },
  };
}

export function generateVehicleRamadanOffer(country?: Country): { packageEn: string; packageAr: string; discountPct: string; validTill: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    packageEn: "Full detail + ceramic topper", packageAr: "تلميع كامل + طبقة سيراميك",
    discountPct: `${pick([10, 15, 20])}%`,
    validTill: "End of Shaaban",
  };
}

export function generateVehicleWaterless(): { litersSaved: string; sprayBrand: string; priceEn: string; priceAr: string } {
  return {
    litersSaved: `~${int(100, 200)} L/car`,
    sprayBrand: "EcoMist",
    priceEn: `${moneyFmt(int(40, 120))} SAR`, priceAr: moneyAr(int(40, 120), "SAR"),
  };
}

export function generateVehicleUnderbody(): { rustProof: Paired; warrantyYrs: string; priceEn: string; priceAr: string } {
  return {
    rustProof: { en: "Wax-oil cavity + underbody", ar: "شمع تجاويف + أسفل" },
    warrantyYrs: `${pick([3, 5, 10])}y`,
    priceEn: `${moneyFmt(int(600, 2500))} SAR`, priceAr: moneyAr(int(600, 2500), "SAR"),
  };
}

export function generateVehicleWaxSealant(country?: Country): { months: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  return {
    months: `${pick([3, 6, 12])} months beading`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateVehicleChecklist(): Paired {
  return {
    en: "Walkaround video + fuel + mileage logged",
    ar: "فيديو حول السيارة + وقود + ممشى مسجل",
  };
}

export function generateVehicleReferral(country?: Country): { friendGets: string; youGet: string; code: string } {
  const c = country ?? pick(COUNTRIES);
  void c;
  return {
    friendGets: `${moneyFmt(50)} SAR off`,
    youGet: `${moneyFmt(50)} SAR credit`,
    code: `SHINE-${generateHex(4).toUpperCase()}`,
  };
}

// ============================================================ wave 38: leisure
// Family entertainment centers: bowling / ice / trampoline / laser / kart /
// arcade / VR / escape / karaoke / mini golf. Paired EN ⇄ AR. (Distinct from
// competitive sports, video gaming, tabletop board games and outdoor parks.)

export function generateLeisureBowlingLane(country?: Country): { lane: string; players: string; games: string; shoeSizes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 120);
  return {
    lane: `Lane ${int(1, 32)}`,
    players: `Up to ${pick([4, 6, 8])}`,
    games: `${pick([1, 2, 3])} games`,
    shoeSizes: `EU ${pick(["36–40 kids", "40–47"])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}/lane`, priceAr: `${moneyAr(price, c.currency)}/مسار`,
  };
}

export function generateLeisureIceRink(country?: Country): { session: Paired; skateSize: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 90);
  return {
    session: pick([{ en: "Public 90 min", ar: "عام ٩٠ دقيقة" }, { en: "Freestyle 2h", ar: "حر ساعتان" }]),
    skateSize: `EU ${int(28, 47)}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureTrampoline(country?: Country): { minutes: string; socks: Paired; waiver: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(35, 120);
  return {
    minutes: `${pick([30, 60, 90])}`,
    socks: { en: "Grip socks included", ar: "جوارب مانعة مشمولة" },
    waiver: { en: "E-signed", ar: "موقع إلكترونيًا" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureLaserTag(country?: Country): { arena: string; vests: string; durationMin: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 130);
  return {
    arena: `Arena ${"ABC"[int(0, 2)]} — ${pick(["Cyber city", "Jungle"]) as string}`,
    vests: `${int(4, 20)} vests`,
    durationMin: `${pick([15, 30])} min`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureKarting(country?: Country): { trackM: string; laps: string; license: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 250);
  return {
    trackM: `${pick([400, 800, 1200])} m`,
    laps: `${pick([5, 10, 15])} laps`,
    license: { en: "No license — briefing incl.", ar: "بلا رخصة — إيجاز مشمول" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureArcadeCard(): { cardNo: string; credits: string; bonusPct: string } {
  return {
    cardNo: `PLAY-${String(int(100000, 999999))}`,
    credits: `${int(50, 500)}`,
    bonusPct: `${pick([10, 20, 50])}%`,
  };
}

export function generateLeisureVrZone(country?: Country): { title: string; minutes: string; ageMin: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 150);
  return {
    title: pick(["Zero Latency", "Hologate"]) as string,
    minutes: `${pick([15, 30, 45])}`,
    ageMin: `${pick([7, 10, 13])}+`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureEscapeRoom(country?: Country): { theme: Paired; team: string; bestTime: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 700);
  return {
    theme: pick([{ en: "Prison break", ar: "الهروب من السجن" }, { en: "Pharaoh tomb", ar: "مقبرة فرعونية" }]),
    team: `2–${pick([4, 6, 8])}`,
    bestTime: `${int(25, 59)}:${String(int(10, 59))}`,
    priceEn: `${moneyFmt(price)} ${c.currency}/room`, priceAr: `${moneyAr(price, c.currency)}/غرفة`,
  };
}

export function generateLeisureKaraoke(country?: Country): { room: string; hours: string; mics: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = pick([1, 2, 4]);
  return {
    room: `Room ${"SM L".split(" ")[int(0, 2)]}`,
    hours: `${hours}h`,
    mics: `${pick([2, 4])}`,
    priceEn: `${moneyFmt(hours * 90)} ${c.currency}`, priceAr: moneyAr(hours * 90, c.currency),
  };
}

export function generateLeisureMiniGolf(country?: Country): { holes: string; parTotal: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 90);
  return {
    holes: `${pick([9, 18])}`,
    parTotal: `Par ${pick([27, 54])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureBilliards(country?: Country): { tableNo: string; type: Paired; perHourEn: string; perHourAr: string; cueDeposit: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(20, 80);
  return {
    tableNo: `T-${int(1, 20)}`,
    type: pick([{ en: "Snooker 12ft", ar: "سنوكر ١٢ قدمًا" }, { en: "Pool 9ft", ar: "بلياردو ٩ أقدام" }]),
    perHourEn: `${moneyFmt(price)} ${c.currency}`, perHourAr: moneyAr(price, c.currency),
    cueDeposit: { en: "ID held", ar: "الهوية محجوزة" },
  };
}

export function generateLeisureDarts(): { ocheM: string; board: string; perGame: Paired } {
  return {
    ocheM: "2.37 m",
    board: "Bristle No. 20",
    perGame: { en: "Free with drinks", ar: "مجاني مع المشروبات" },
  };
}

export function generateLeisureTableTennis(country?: Country): { tables: string; batHire: Paired; perHourEn: string; perHourAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 60);
  return {
    tables: `${int(1, 12)}`,
    batHire: { en: "Included", ar: "مشمول" },
    perHourEn: `${moneyFmt(price)} ${c.currency}`, perHourAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureAirHockey(): { table: string; pucks: string; perGameEn: string; perGameAr: string } {
  return {
    table: "7ft arcade",
    pucks: "Includes 2 strikers",
    perGameEn: `${moneyFmt(10)} SAR`, perGameAr: moneyAr(10, "SAR"),
  };
}

export function generateLeisureBirthdayPackage(country?: Country): { kids: string; rooms: Paired; hosts: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 4000);
  return {
    kids: `Up to ${pick([10, 15, 25])} kids`,
    rooms: pick([{ en: "Party room + arena 2h", ar: "قاعة حفل + ساحة ساعتان" }, { en: "Full park 3h", ar: "الحديقة كاملة ٣ ساعات" }]),
    hosts: `${pick([1, 2])} hosts`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLeisureSeasonPass2(country?: Country): { parks: string; blackout: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1200);
  return {
    parks: `${pick([2, 3, 5])} parks`,
    blackout: { en: "No blackout", ar: "بلا حظر" },
    priceEn: `${moneyFmt(price)} ${c.currency}/yr`, priceAr: `${moneyAr(price, c.currency)}/سنوياً`,
  };
}

export function generateLeisureLockerRental(country?: Country): { size: string; dayRateEn: string; dayRateAr: string; deposit: Paired } {
  const c = country ?? pick(COUNTRIES);
  const price = int(10, 40);
  return {
    size: pick(["S", "M", "Family"]) as string,
    dayRateEn: `${moneyFmt(price)} ${c.currency}`, dayRateAr: moneyAr(price, c.currency),
    deposit: { en: "Bracelet held", ar: "السوار محجوز" },
  };
}

export function generateLeisureSockRule(): Paired {
  return { en: "Grip socks required — 15 SAR", ar: "جوارب مانعة مطلوبة — ١٥ ر.س" };
}

export function generateLeisureScoreCard(): { game: string; winner: string; margin: string } {
  return {
    game: pick(["Bowling", "Laser tag"]) as string,
    winner: generateUsername("champ", "ksa"),
    margin: `+${int(1, 60)}`,
  };
}

export function generateLeisureRainCheck(): Paired {
  return { en: "Power cut — free return ticket", ar: "انقطاع كهرباء — تذكرة عودة مجانية" };
}


// ============================================================ wave 39: pharmacy
// Retail/dispensing pharmacy ops. Paired EN ⇄ AR. (Distinct from clinical health.)

export function generatePharmacyOtc(): { symptomEn: string; symptomAr: string; productEn: string; productAr: string; dose: string } {
  const row = pick([
    { symEn: "Seasonal allergies", symAr: "حساسية موسمية", prodEn: "Loratadine 10mg", prodAr: "لوراتادين ١٠ملغ", dose: "1 tab daily" },
    { symEn: "Heartburn", symAr: "حرقة معدة", prodEn: "Omeprazole 20mg", prodAr: "أوميبرازول ٢٠ملغ", dose: "1 cap before breakfast" },
    { symEn: "Dry cough", symAr: "سعال جاف", prodEn: "Honey + thyme syrup", prodAr: "شراب العسل والزعتر", dose: "10ml × 3" },
  ]);
  return { symptomEn: row.symEn, symptomAr: row.symAr, productEn: row.prodEn, productAr: row.prodAr, dose: row.dose };
}

export function generatePharmacyRefill(): { rxNo: string; refillsLeft: string; readyBy: string; branchEn: string; branchAr: string } {
  const br = pick([
    { en: "Olaya", ar: "العليا" },
    { en: "Malaz", ar: "الملز" },
    { en: "Jeddah", ar: "جدة" },
  ]);
  return {
    rxNo: `RX-${String(int(100000, 999999))}`,
    refillsLeft: `${pick([0, 1, 2, 3])}`,
    readyBy: `${todayISO(int(0, 3))} 16:00`,
    branchEn: br.en, branchAr: br.ar,
  };
}

export function generatePharmacyNewRx(): { rxNo: string; doctorEn: string; doctorAr: string; waitMin: string; counseling: Paired } {
  const d = generatePerson();
  return {
    rxNo: `RXN-${String(int(10000, 99999))}`,
    doctorEn: "Dr. " + d.fullEn, doctorAr: "د. " + d.fullAr,
    waitMin: `${pick([15, 30, 45])} min`,
    counseling: { en: "Arabic + English leaflet", ar: "نشرة عربية + إنجليزية" },
  };
}

export function generatePharmacyPriorAuth(): { drug: string; status: Paired; days: string } {
  return {
    drug: pick(["Biologic injection", "New cholesterol drug"]) as string,
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Needs doctor form", ar: "يحتاج نموذج الطبيب" }, { en: "Physician call scheduled", ar: "مكالمة الطبيب مجدولة" }]),
    days: `${pick([1, 3, 7])} working days`,
  };
}

export function generatePharmacyCompounding(country?: Country): { formulaEn: string; formulaAr: string; daysSupply: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 450);
  return {
    formulaEn: "Custom 2% cream, fragrance-free", formulaAr: "كريم مخصص ٢٪ بلا عطر",
    daysSupply: `${pick([14, 30, 90])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePharmacyBlisterPack(): { compartments: string; startDate: string } {
  return {
    compartments: "7-day × 4 slots",
    startDate: todayISO(int(0, 14)),
  };
}

export function generatePharmacyDelivery(country?: Country): { orderNo: string; eta: string; feeEn: string; feeAr: string; coldChain: Paired } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 12, 20]);
  return {
    orderNo: `PH-${String(int(100000, 999999))}`,
    eta: `${pick([45, 90, 180])} min`,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
    coldChain: { en: "Insulated bag", ar: "حقيبة معزولة" },
  };
}

export function generatePharmacyInsuranceClaim(country?: Country): { claimNo: string; coveredEn: string; coveredAr: string; copayEn: string; copayAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const total = int(40, 900);
  const covered = Math.round(total * 0.8);
  return {
    claimNo: `PC-${String(int(10000, 99999))}`,
    coveredEn: `${moneyFmt(covered)} ${c.currency}`, coveredAr: moneyAr(covered, c.currency),
    copayEn: `${moneyFmt(total - covered)} ${c.currency}`, copayAr: moneyAr(total - covered, c.currency),
    status: pick([{ en: "Paid", ar: "مدفوعة" }, { en: "Needs pre-auth", ar: "تحتاج موافقة مسبقة" }]),
  };
}

export function generatePharmacyGenericSwap(country?: Country): { brandEn: string; brandAr: string; genericEn: string; genericAr: string; saveEn: string; saveAr: string } {
  const c = country ?? pick(COUNTRIES);
  const save = int(15, 220);
  return {
    brandEn: "Brand X 20mg", brandAr: "العلامة س ٢٠ملغ",
    genericEn: "Generic 20mg (same ingredient)", genericAr: "البديل ٢٠ملغ (نفس المادة)",
    saveEn: `Save ${moneyFmt(save)} ${c.currency}`, saveAr: `وفّر ${moneyAr(save, c.currency)}`,
  };
}

export function generatePharmacyInteractionCheck(): { drugA: string; drugB: string; severity: Paired; advice: Paired } {
  return {
    drugA: "Drug A",
    drugB: "Drug B",
    severity: pick([{ en: "Major — do not combine", ar: "كبير — لا تجمع" }, { en: "Moderate — space by 4h", ar: "متوسط — باعد ٤ ساعات" }, { en: "None found", ar: "لا يوجد" }]),
    advice: { en: "Pharmacist will call", ar: "الصيدلي سيتصل" },
  };
}

export function generatePharmacyVaccineSlot(): { vaccineEn: string; vaccineAr: string; branchEn: string; branchAr: string; slot: string; cert: Paired } {
  const vac = pick([
    { en: "Flu", ar: "إنفلونزا" },
    { en: "COVID booster", ar: "جرعة كورونا المعززة" },
  ]);
  const vbr = pick([
    { en: "Mall branch", ar: "فرع المول" },
    { en: "Drive-thru", ar: "خدمة السيارات" },
  ]);
  return {
    vaccineEn: vac.en, vaccineAr: vac.ar,
    branchEn: vbr.en, branchAr: vbr.ar,
    slot: `${todayISO(int(1, 21))} ${generateTime24()}`,
    cert: { en: "Sehaty updated", ar: "تم التحديث في صحتي" },
  };
}

export function generatePharmacyBpCheck(): { sys: string; dia: string; flag: Paired; advice: Paired } {
  const sys = int(100, 180);
  return {
    sys: `${sys}`, dia: `${int(60, 110)}`,
    flag: sys >= 140 ? { en: "High — see doctor", ar: "مرتفع — راجع الطبيب" } : { en: "Normal range", ar: "ضمن الطبيعي" },
    advice: { en: "Recheck in 1 week", ar: "أعد القياس بعد أسبوع" },
  };
}

export function generatePharmacySugarCheck(): { fasting: string; stripLot: string; advice: Paired } {
  const v = int(80, 260);
  return {
    fasting: `${v} mg/dL`,
    stripLot: `LOT-${String(int(10000, 99999))}`,
    advice: v >= 126 ? { en: "High — see doctor", ar: "مرتفع — راجع الطبيب" } : { en: "Normal range", ar: "ضمن الطبيعي" },
  };
}

export function generatePharmacyWeightScale(): { weightKg: string; heightCm: string; band: Paired } {
  const bmi = (18 + R() * 18).toFixed(1);
  return {
    weightKg: `${(50 + R() * 60).toFixed(1)} kg`,
    heightCm: `${int(150, 195)} cm`,
    band: { en: `BMI ${bmi}`, ar: `مؤشر ${toArabicDigits(bmi)}` },
  };
}

export function generatePharmacyConsultation(): { topicEn: string; topicAr: string; minutes: string; lang: Paired } {
  const topic = pick([
    { en: "New inhaler technique", ar: "طريقة البخاخ الجديد" },
    { en: "Supplements review", ar: "مراجعة المكملات" },
  ]);
  return {
    topicEn: topic.en, topicAr: topic.ar,
    minutes: `${pick([5, 10, 15])} min`,
    lang: pick([{ en: "Arabic", ar: "عربية" }, { en: "English", ar: "إنجليزية" }]),
  };
}

export function generatePharmacyReturns(): { windowDays: string; condition: Paired } {
  return {
    windowDays: `${pick([7, 14, 30])} days`,
    condition: { en: "Unopened + receipt", ar: "غير مفتوح + إيصال" },
  };
}

export function generatePharmacyLoyalty(): { points: string; tier: Paired } {
  return {
    points: `1 pt / ${moneyFmt(10).split(".")[0]} SAR`,
    tier: pick([{ en: "Silver", ar: "فضي" }, { en: "Gold", ar: "ذهبي" }]),
  };
}

export function generatePharmacyOnCall(): { branchEn: string; branchAr: string; phone: string } {
  return {
    branchEn: "24h Airport road branch", branchAr: "فرع طريق المطار ٢٤ ساعة",
    phone: generatePhone(pick(COUNTRIES)),
  };
}

export function generatePharmacyShortage(): { drug: string; option: Paired; eta: string } {
  return {
    drug: pick(["Thyroid 50mcg", "Kids antibiotic"]) as string,
    option: pick([{ en: "Alternative in stock", ar: "بديل متوفر" }, { en: "Backorder", ar: "طلب متأخر" }]),
    eta: todayISO(int(2, 21)),
  };
}

export function generatePharmacyExpiryAudit(): { monthsLeft: string; discount: string } {
  return {
    monthsLeft: `≤${pick([3, 6])} months`,
    discount: `${pick([10, 20, 30])}%`,
  };
}

// ============================================================ wave 39: maternity
// Pregnancy journey: booking → birth prep → postnatal. Paired EN ⇄ AR.

export function generateMaternityBooking(): { hospitalEn: string; hospitalAr: string; week: string; doctorEn: string; doctorAr: string } {
  const d = generatePerson();
  const hosp = pick([
    { en: "King Fahad Medical City", ar: "مدينة الملك فهد الطبية" },
    { en: "King Saud Medical City", ar: "مدينة الملك سعود الطبية" },
  ]);
  return {
    hospitalEn: hosp.en, hospitalAr: hosp.ar,
    week: `Week ${int(6, 14)}`,
    doctorEn: "Dr. " + d.fullEn, doctorAr: "د. " + d.fullAr,
  };
}

export function generateMaternityDueDate(): { lmp: string; edd: string; weeksAlong: string } {
  const lmp = todayISO(int(-280, -7));
  return {
    lmp,
    edd: todayISO(int(0, 200)),
    weeksAlong: `${int(4, 42)}w`,
  };
}

export function generateMaternityUltrasound(country?: Country): { typeEn: string; typeAr: string; weeks: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 1200);
  const ustype = pick([
    { en: "Dating scan", ar: "مسح تحديد العمر" },
    { en: "Anomaly scan", ar: "مسح التشوهات" },
    { en: "Growth scan", ar: "مسح النمو" },
  ]);
  return {
    typeEn: ustype.en, typeAr: ustype.ar,
    weeks: `Week ${pick([8, 12, 20, 32])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMaternityTrimesterPlan(): { trimester: string; cadence: Paired; nextDate: string } {
  const t = pick([1, 2, 3]);
  return {
    trimester: `T${t}`,
    cadence: t === 1 ? { en: "Monthly visits", ar: "زيارات شهرية" } : t === 2 ? { en: "Every 3 weeks", ar: "كل ٣ أسابيع" } : { en: "Weekly visits", ar: "زيارات أسبوعية" },
    nextDate: todayISO(int(3, 30)),
  };
}

export function generateMaternityBloodPanel(): { cbc: Paired; group: string; antibody: Paired } {
  return {
    cbc: { en: "CBC + ferritin", ar: "صورة دم + فيريتين" },
    group: pick(["O+", "A+", "B+", "AB-"]) as string,
    antibody: { en: "Negative", ar: "سلبية" },
  };
}

export function generateMaternityGlucoseTest(): { slot: string; fastingHrs: string; instructions: Paired } {
  return {
    slot: `${todayISO(int(3, 40))} 08:00`,
    fastingHrs: "8h fasting",
    instructions: { en: "Water only after midnight", ar: "ماء فقط بعد منتصف الليل" },
  };
}

export function generateMaternityBirthPlan(): { placeEn: string; placeAr: string; companion: Paired; skinToSkin: Paired } {
  const place = pick([
    { en: "Hospital delivery suite", ar: "جناح الولادة بالمستشفى" },
    { en: "Birth center", ar: "مركز الولادة" },
  ]);
  return {
    placeEn: place.en, placeAr: place.ar,
    companion: { en: "Husband + doula", ar: "الزوج + دولا" },
    skinToSkin: { en: "Immediate, 1 hour", ar: "فوري، ساعة" },
  };
}

export function generateMaternityHospitalBag(): { packed: string; total: string } {
  return {
    packed: `${int(5, 24)}/${int(24, 30)} items`,
    total: "30 items",
  };
}

export function generateMaternityClasses(country?: Country): { sessions: string; partnerTicket: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1200);
  return {
    sessions: `${pick([3, 4, 6])} × 2h`,
    partnerTicket: { en: "Included", ar: "مشمول" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMaternityNutrition(): { ironMg: string; folicMcg: string; gainRange: string } {
  return {
    ironMg: "27 mg/day",
    folicMcg: "600 mcg/day",
    gainRange: "11.5–16 kg total",
  };
}

export function generateMaternityLeaveLetter(): { startDate: string; durationWeeks: string } {
  return {
    startDate: todayISO(int(7, 120)),
    durationWeeks: `${pick([10, 12, 14])} weeks (maternity + childcare)`,
  };
}

export function generateMaternityPediatrician(): { clinicEn: string; clinicAr: string; firstVisit: string } {
  const cli = pick([
    { en: "Future Care Pediatrics", ar: "طب أطفال المستقبل" },
    { en: "Nahdi Care Clinic", ar: "عيادة النهدي" },
  ]);
  return {
    clinicEn: cli.en, clinicAr: cli.ar,
    firstVisit: "Day 3 after birth",
  };
}

export function generateMaternityBabyVaccine(): { vaccine: string; slot: string } {
  return {
    vaccine: "Hep B birth dose",
    slot: `${todayISO(int(1, 10))} 09:00`,
  };
}

export function generateMaternityPostnatalVisit(): { day: string; motherCheck: Paired; babyCheck: Paired } {
  return {
    day: `Day ${pick([3, 7, 40])}`,
    motherCheck: { en: "BP + mood + stitches", ar: "ضغط + مزاج + غرز" },
    babyCheck: { en: "Weight + jaundice + feeding", ar: "الوزن + اليرقان + الرضاعة" },
  };
}

export function generateMaternityLactationConsult(): { latchScore: string; nextSession: string } {
  return {
    latchScore: `${int(4, 10)}/10`,
    nextSession: todayISO(int(2, 14)),
  };
}

export function generateMaternityMoodCheck(): { scoreBand: Paired; note: Paired } {
  return {
    scoreBand: pick([{ en: "Doing well", ar: "بخير" }, { en: "Extra support suggested", ar: "يُنصح بدعم إضافي" }, { en: "Please reach out soon", ar: "يرجى التواصل قريبًا" }]),
    note: { en: "Support line 937, 24/7", ar: "خط الدعم ٩٣٧، ٢٤/٧" },
  };
}

export function generateMaternityBellyPhoto(): { week: string; setting: Paired; theme: string } {
  return {
    week: `Week ${int(20, 40)}`,
    setting: pick([{ en: "Studio", ar: "استوديو" }, { en: "Home DIY kit", ar: "طقم منزلي" }]),
    theme: pick(["Floral crown", "Cloud nine"]) as string,
  };
}

export function generateMaternityNameShortlist(): { names: string } {
  return {
    names: pick(["Lina · Noura · Dana", "Omar · Rayan · Zaid"]) as string,
  };
}

export function generateMaternityHospitalTour(): { slot: string; wards: string } {
  return {
    slot: `${todayISO(int(3, 60))} 17:00`,
    wards: "L&D + NICU viewing",
  };
}

export function generateMaternityDischargePack(): { meds: string; followups: string; hotline: string } {
  return {
    meds: "Iron + pain relief",
    followups: "Day 7 + Week 6",
    hotline: "937",
  };
}

// ============================================================ wave 39: florist
// Bouquets / occasions / subscriptions. Paired EN ⇄ AR.

export function generateFloristBouquet(country?: Country): { styleEn: string; styleAr: string; stems: string; wrap: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(90, 900);
  const style = pick([
    { en: "Hand-tied", ar: "باقة يدوية" },
    { en: "Hat box", ar: "علبة قبعة" },
    { en: "Basket", ar: "سلة" },
  ]);
  return {
    styleEn: style.en, styleAr: style.ar,
    stems: `${pick([7, 12, 25, 50])}`,
    wrap: { en: "Kraft + ribbon", ar: "كرافت + شريط" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristOccasion(): Paired {
  return pick([
    { en: "Birthday", ar: "عيد ميلاد" },
    { en: "Wedding", ar: "زفاف" },
    { en: "Graduation", ar: "تخرج" },
    { en: "Get well soon", ar: "شفاك الله" },
    { en: "Condolences", ar: "تعازي" },
  ]);
}

export function generateFloristSubscription(country?: Country): { stems: string; day: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  return {
    stems: `${pick([9, 15, 25])}/week`,
    day: pick(["Sun", "Wed"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateFloristSameDay(): { cutoff: string; feeEn: string; feeAr: string; zones: string } {
  const fee = pick([0, 25, 45]);
  return {
    cutoff: "14:00",
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} SAR`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, "SAR"),
    zones: "Riyadh + Jeddah",
  };
}

export function generateFloristVase(): { included: Paired; waterSachet: Paired } {
  return {
    included: pick([{ en: "Glass vase included", ar: "مزهرية زجاجية مشمولة" }, { en: "Own vase", ar: "مزهريتك الخاصة" }]),
    waterSachet: { en: "Flower food sachet", ar: "كيس غذاء الزهور" },
  };
}

export function generateFloristCardMessage(): Paired {
  return pick([
    { en: "Happy birthday! Love, Sara", ar: "عيد ميلاد سعيد! مع حبي، سارة" },
    { en: "Get well soon — we miss you", ar: "شفاك الله — نفتقدك" },
    { en: "Congratulations, graduate!", ar: "مبارك التخرج!" },
  ]);
}

export function generateFloristWeddingArch(country?: Country): { stems: string; colors: string; setupHrs: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(2000, 12000);
  return {
    stems: `${int(200, 1500)}`,
    colors: pick(["White + green", "Blush + gold"]) as string,
    setupHrs: `${pick([3, 5, 8])}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristCarDecoration(country?: Country): { ribbons: string; fresh: Paired; model: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 800);
  return {
    ribbons: pick(["White satin", "Gold organza"]) as string,
    fresh: { en: "Fresh + silk mix", ar: "طبيعي + حرير" },
    model: pick(["Camry", "Land Cruiser", "Tahoe"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristStageBackdrop(country?: Country): { panels: string; standRental: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 6000);
  return {
    panels: `${pick([3, 5, 8])} panels`,
    standRental: { en: "Stands included", ar: "الحوامل مشمولة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristCondolenceStand(): { size: Paired; ribbonText: Paired } {
  return {
    size: pick([{ en: "Large stand", ar: "ستاند كبير" }, { en: "Medium basket", ar: "سلة متوسطة" }]),
    ribbonText: { en: "With deepest sympathy", ar: "بخالص العزاء" },
  };
}

export function generateFloristDriedMix(): { mix: string; vaseLife: string } {
  return {
    mix: pick(["Pampas + palm", "Lavender + wheat"]) as string,
    vaseLife: `${pick([6, 12, 24])} months`,
  };
}

export function generateFloristPlantGift(country?: Country): { plantEn: string; plantAr: string; careCard: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 400);
  const plant = pick([
    { en: "Peace lily", ar: "زنبقة السلام" },
    { en: "Olive tree", ar: "شجرة زيتون" },
  ]);
  return {
    plantEn: plant.en, plantAr: plant.ar,
    careCard: { en: "Light + water guide", ar: "دليل الإضاءة والري" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristOrchid(country?: Country): { stems: string; grade: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 900);
  return {
    stems: `${pick([1, 2, 3])} stems`,
    grade: "AA grade",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristRoseDozen(country?: Country): { colorEn: string; colorAr: string; stemCm: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const col = pick([
    { en: "Red", ar: "أحمر" },
    { en: "White", ar: "أبيض" },
    { en: "Pink", ar: "وردي" },
    { en: "Taif pink", ar: "طائفي وردي" },
  ]);
  const price = int(95, 450);
  return {
    colorEn: col.en, colorAr: col.ar,
    stemCm: `${pick([40, 50, 60])} cm`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFloristSeasonal(): Paired {
  return pick([
    { en: "Taif rose season (Apr–May)", ar: "موسم الورد الطائفي (أبريل–مايو)" },
    { en: "Imported peonies (Nov–Mar)", ar: "فاوانيا مستوردة (نوفمبر–مارس)" },
  ]);
}

export function generateFloristPhotoBeforeDelivery(): Paired {
  return {
    en: "Photo sent — reply APPROVE",
    ar: "أُرسلت صورة — رد بالموافقة",
  };
}

export function generateFloristSubstitutionPolicy(): Paired {
  return { en: "Equal-value swap + SMS notice", ar: "استبدال بنفس القيمة + رسالة إشعار" };
}

export function generateFloristLoyaltyStamp(): { stamps: string; reward: Paired } {
  return {
    stamps: `${int(1, 6)}/6`,
    reward: { en: "7th bouquet free", ar: "الباقة السابعة مجانًا" },
  };
}

export function generateFloristCorporateAccount(): { minOrderEn: string; minOrderAr: string; invoiceTerms: string; contact: string } {
  return {
    minOrderEn: `${moneyFmt(500)} SAR/mo`, minOrderAr: `${moneyAr(500, "SAR")}/شهرياً`,
    invoiceTerms: "Net 30",
    contact: generateWorkEmail("procurement", "events", "Blossom"),
  };
}

export function generateFloristCareTips(): Paired {
  return {
    en: "Change water day 3, trim 2cm, keep cool",
    ar: "غيّر الماء يوم ٣، قص ٢ سم، أبقها باردة",
  };
}

// ============================================================ wave 39: moving & storage
// Household relocation ops. Paired EN ⇄ AR. (Distinct from freight/logistics and estate listings.)

export function generateMovingSurvey(): { method: Paired; rooms: string; volumeM3: string; date: string } {
  return {
    method: pick([{ en: "Video call", ar: "مكالمة فيديو" }, { en: "In-person", ar: "حضوري" }]),
    rooms: `${pick([1, 2, 3, 5])}BR`,
    volumeM3: `${int(8, 80)} m³`,
    date: todayISO(int(1, 14)),
  };
}

export function generateMovingQuote(country?: Country): { rooms: string; floor: string; elevator: Paired; distanceKm: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 6000);
  return {
    rooms: `${pick([1, 2, 3, 5])}BR`,
    floor: `Floor ${int(0, 30)}`,
    elevator: pick([{ en: "Elevator", ar: "مصعد" }, { en: "Stairs", ar: "درج" }]),
    distanceKm: `${int(3, 1200)} km`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMovingPacking(): { level: Paired; materials: string; crew: string; boxes: string } {
  return {
    level: pick([{ en: "Full pack", ar: "تغليف كامل" }, { en: "Fragile only", ar: "القابل للكسر فقط" }, { en: "Self pack", ar: "تغليف ذاتي" }]),
    materials: "Double-wall cartons",
    crew: `${pick([2, 3, 6])}`,
    boxes: `${int(10, 150)}`,
  };
}

export function generateMovingBoxes(country?: Country): { small: string; med: string; wardrobe: string; tape: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 600);
  return {
    small: `${pick([5, 10, 20])}`,
    med: `${pick([5, 10, 20])}`,
    wardrobe: `${pick([1, 2, 5])}`,
    tape: `${pick([2, 4, 8])} rolls`,
    priceEn: `${moneyFmt(price)} ${c.currency} (kit)`, priceAr: `${moneyAr(price, c.currency)} (طقم)`,
  };
}

export function generateMovingTruck(): { size: string; crew: string; trips: string } {
  return {
    size: pick(["3-ton", "5-ton", "7-ton"]) as string,
    crew: `${pick([2, 3, 5])}`,
    trips: `${pick([1, 2, 3])}`,
  };
}

export function generateMovingStairsFee(country?: Country): { floors: string; perFlightEn: string; perFlightAr: string } {
  const c = country ?? pick(COUNTRIES);
  return {
    floors: `${pick([1, 2, 4])} floors, no elevator`,
    perFlightEn: `${moneyFmt(75)} ${c.currency}`, perFlightAr: moneyAr(75, c.currency),
  };
}

export function generateMovingValuation(country?: Country): { declaredEn: string; declaredAr: string; coverage: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const val = int(20000, 500000);
  return {
    declaredEn: `${moneyFmt(val)} ${c.currency}`, declaredAr: moneyAr(val, c.currency),
    coverage: "Full value",
    premiumEn: `${moneyFmt(Math.round(val * 0.02))} ${c.currency}`, premiumAr: moneyAr(Math.round(val * 0.02), c.currency),
  };
}

export function generateMovingStorageUnit(country?: Country): { size: string; climate: Paired; priceEn: string; priceAr: string; access: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 1500);
  return {
    size: `${pick([4, 9, 16, 36])} sqm`,
    climate: pick([{ en: "Climate-controlled", ar: "مكيف" }, { en: "Standard", ar: "قياسي" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
    access: "24/7 PIN access",
  };
}


export function generateMovingStorageIn(): { items: string; sealNo: string; firstMonth: Paired } {
  return {
    items: `${int(20, 300)} items inventoried`,
    sealNo: `SEAL-${String(int(10000, 99999))}`,
    firstMonth: { en: "First month free", ar: "الشهر الأول مجاني" },
  };
}

export function generateMovingStorageOut(): { noticeDays: string; finalCheck: Paired } {
  return {
    noticeDays: `${pick([7, 14, 30])} days`,
    finalCheck: { en: "Joint inspection + deposit back in 7d", ar: "معاينة مشتركة + استرداد التأمين خلال ٧ أيام" },
  };
}

export function generateMovingDisassembly(): { beds: string; wardrobes: string; tools: string; timeHrs: string } {
  return {
    beds: `${pick([1, 2, 4])}`,
    wardrobes: `${pick([1, 2, 3])}`,
    tools: "Team brings all tools",
    timeHrs: `${(1 + R() * 4).toFixed(1)}h`,
  };
}

export function generateMovingUnpacking(): { rooms: string; boxesPerDay: string; debris: Paired } {
  return {
    rooms: `${pick([1, 2, 3, 5])}`,
    boxesPerDay: `${pick([10, 20, 40])}`,
    debris: { en: "Cartons removed same day", ar: "تُزال الكراتين نفس اليوم" },
  };
}

export function generateMovingCleaningBundle(country?: Country): { rooms: string; priceEn: string; priceAr: string; addons: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 1200);
  return {
    rooms: `${pick([2, 3, 4, 6])}BR deep clean`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
    addons: "Windows + balcony",
  };
}

export function generateMovingAcCurtains(country?: Country): { units: string; curtains: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    units: `${pick([1, 2, 4])} splits`,
    curtains: `${pick([2, 4, 8])} blackout sets`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMovingParkingPermit(country?: Country): { zone: string; date: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 50, 150]);
  return {
    zone: pick(["Olaya", "Malaz", "Jeddah"]) as string,
    date: todayISO(int(1, 14)),
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateMovingElevatorBooking(): { slot: string; depositEn: string; depositAr: string } {
  return {
    slot: `${todayISO(int(1, 14))} 09:00–13:00`,
    depositEn: `${moneyFmt(300)} SAR (refundable)`, depositAr: `${moneyAr(300, "SAR")} (مسترد)`,
  };
}

export function generateMovingLongDistance(country?: Country): { fromEn: string; fromAr: string; toEn: string; toAr: string; km: string; nights: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(3000, 25000);
  const destCity = pick([
    { en: "Jeddah", ar: "جدة" },
    { en: "Dammam", ar: "الدمام" },
    { en: "Abha", ar: "أبها" },
  ]);
  return {
    fromEn: "Riyadh", fromAr: "الرياض",
    toEn: destCity.en, toAr: destCity.ar,
    km: `${int(400, 1300)} km`,
    nights: `${pick([0, 1, 2])} nights`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateMovingInternational(): { countryEn: string; countryAr: string; cbm: string; mode: Paired; customsNote: Paired } {
  const ctry = pick([
    { en: "UAE", ar: "الإمارات" },
    { en: "Egypt", ar: "مصر" },
    { en: "UK", ar: "بريطانيا" },
  ]);
  return {
    countryEn: ctry.en, countryAr: ctry.ar,
    cbm: `${(5 + R() * 35).toFixed(0)} CBM`,
    mode: pick([{ en: "Sea — 3–5 weeks", ar: "بحري — ٣–٥ أسابيع" }, { en: "Air — 5–7 days", ar: "جوي — ٥–٧ أيام" }]),
    customsNote: { en: "Packing list + passport copy", ar: "قائمة تعبئة + صورة الجواز" },
  };
}

export function generateMovingClaim(country?: Country): { item: string; assessedEn: string; assessedAr: string; payoutEn: string; payoutAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const assessed = int(200, 8000);
  return {
    item: pick(["TV 65in", "Glass tabletop", "Washing machine"]) as string,
    assessedEn: `${moneyFmt(assessed)} ${c.currency}`, assessedAr: moneyAr(assessed, c.currency),
    payoutEn: `${moneyFmt(Math.round(assessed * 0.9))} ${c.currency}`, payoutAr: moneyAr(Math.round(assessed * 0.9), c.currency),
    status: pick([{ en: "Approved", ar: "معتمد" }, { en: "Under review", ar: "قيد المراجعة" }]),
  };
}

export function generateMovingReview(): { crew: string; punctual: string; care: string; stars: string } {
  return {
    crew: `Team ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    punctual: pick(["On time", "+30 min"]) as string,
    care: pick(["No damage", "1 minor scuff"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}


// ============================================================ wave 40: bakery
// Bakery ops: daily bake, custom cakes, regional trays. Paired EN ⇄ AR.
//

export function generateBakeryDailyBread(country?: Country): { breadEn: string; breadAr: string; bakeTime: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const bread = pick([
    { en: "Sourdough boule", ar: "كرة ساوردو" },
    { en: "Whole-wheat loaf", ar: "رغيف قمح كامل" },
    { en: "Sesame samoon", ar: "صمون بالسمسم" },
  ]);
  const price = int(8, 35);
  return {
    breadEn: bread.en, breadAr: bread.ar,
    bakeTime: generateTime24(),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakerySourdoughPreorder(country?: Country): { loaf: string; pickupDay: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(18, 55);
  return {
    loaf: `${pick([400, 800])}g`,
    pickupDay: pick(["Sun", "Tue", "Thu"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCustomCake(country?: Country): { servings: string; flavor: Paired; filling: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    servings: `${pick([8, 12, 20, 30])}`,
    flavor: pick([{ en: "Vanilla", ar: "فانيليا" }, { en: "Chocolate", ar: "شوكولاتة" }, { en: "Pistachio", ar: "فستق" }]),
    filling: pick([{ en: "Lotus cream", ar: "كريمة اللوتس" }, { en: "Raspberry", ar: "توت" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCakeTasting(country?: Country): { slots: string; flavors: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 50, 100]);
  return {
    slots: `${pick([2, 4, 6])} minis`,
    flavors: `${pick([3, 4, 6])} flavors`,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateBakeryWeddingCake(country?: Country): { tiers: string; servings: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1200, 8000);
  return {
    tiers: `${pick([2, 3, 4, 5])}`,
    servings: `${pick([50, 100, 200])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCupcakeBox(country?: Country): { count: string; assortment: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 240);
  return {
    count: `${pick([4, 6, 12])}`,
    assortment: { en: "Assorted minis", ar: "مشكلة صغيرة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCroissantBox(country?: Country): { count: string; butter: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 160);
  return {
    count: `${pick([4, 6, 12])}`,
    butter: `${pick([50, 82, 100])}% butter`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryKunafaTray(country?: Country): { size: string; cheese: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(90, 450);
  return {
    size: `${pick(["S", "M", "L"])} tray`,
    cheese: pick([{ en: "Akkawi cheese", ar: "جبنة عكاوي" }, { en: "Cream", ar: "قشطة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryGlutenFree(country?: Country): { productEn: string; productAr: string; cert: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const prod = pick([
    { en: "GF almond loaf", ar: "رغيف لوز خالٍ من الغلوتين" },
    { en: "GF oat cookies", ar: "كوكيز شوفان خالٍ من الغلوتين" },
  ]);
  const price = int(25, 90);
  return {
    productEn: prod.en, productAr: prod.ar,
    cert: { en: "Dedicated line", ar: "خط مخصص" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCakeTopper(): { theme: Paired; message: string } {
  return {
    theme: pick([{ en: "Gold acrylic", ar: "أكريليك ذهبي" }, { en: "Fresh flowers", ar: "زهور طبيعية" }]),
    message: pick(["Happy Birthday Lina!", "Welcome Baby Adam"]) as string,
  };
}

export function generateBakeryMacaronBox(country?: Country): { count: string; flavors: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(70, 260);
  return {
    count: `${pick([6, 12, 24])}`,
    flavors: pick(["Pistachio + rose", "Salted caramel"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryBakeClass(country?: Country): { topicEn: string; topicAr: string; seats: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const topic = pick([
    { en: "Croissant laminating", ar: "توريق الكرواسون" },
    { en: "Sourdough basics", ar: "أساسيات الساوردو" },
  ]);
  const price = int(150, 500);
  return {
    topicEn: topic.en, topicAr: topic.ar,
    seats: `${pick([6, 8, 12])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryCatering(country?: Country): { event: Paired; dozens: string; delivery: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 2500);
  return {
    event: pick([{ en: "Office breakfast", ar: "فطور مكتب" }, { en: "Eid gathering", ar: "جمعة عيد" }]),
    dozens: `${pick([2, 5, 10])}`,
    delivery: { en: "Morning delivery", ar: "توصيل صباحي" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakerySubscription(country?: Country): { boxEn: string; boxAr: string; day: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const box = pick([
    { en: "Weekend box", ar: "علبة نهاية الأسبوع" },
    { en: "Daily bread box", ar: "علبة الخبز اليومي" },
  ]);
  const price = int(120, 450);
  return {
    boxEn: box.en, boxAr: box.ar,
    day: pick(["Sun", "Wed"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateBakeryAllergenInfo(): { item: string; contains: Paired; note: Paired } {
  return {
    item: pick(["Butter croissant", "Pistachio cake"]) as string,
    contains: pick([{ en: "Milk + gluten + nuts", ar: "حليب + غلوتين + مكسرات" }, { en: "Gluten + eggs", ar: "غلوتين + بيض" }]),
    note: { en: "Ask staff card", ar: "اسأل بطاقة الموظفين" },
  };
}

export function generateBakeryDayOld(): { discount: string; fromTime: string } {
  return {
    discount: `${pick([20, 30, 50])}%`,
    fromTime: "20:00",
  };
}

export function generateBakeryWholesale(): { minOrderEn: string; minOrderAr: string; terms: string; contact: string } {
  return {
    minOrderEn: `${moneyFmt(800)} SAR/mo`, minOrderAr: `${moneyAr(800, "SAR")}/شهرياً`,
    terms: "Net 15",
    contact: generateWorkEmail("orders", "bakery", "CrumbCo"),
  };
}

export function generateBakeryCustomCookies(country?: Country): { dozens: string; theme: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 400);
  return {
    dozens: `${pick([1, 2, 5])}`,
    theme: pick([{ en: "Baby shower", ar: "استقبال مولود" }, { en: "Graduation", ar: "تخرج" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryMaamoulBox(country?: Country): { occasion: Paired; filling: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 300);
  return {
    occasion: { en: "Eid box", ar: "علبة عيد" },
    filling: pick([{ en: "Dates", ar: "تمر" }, { en: "Pistachio", ar: "فستق" }, { en: "Walnuts", ar: "جوز" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBakeryLoyaltyCard(): { stamps: string; reward: Paired } {
  return {
    stamps: `${int(1, 9)}/10`,
    reward: { en: "Free loaf", ar: "رغيف مجاني" },
  };
}

// ============================================================ wave 40: laundry
// Laundry & garment care ops. Paired EN ⇄ AR.
//

export function generateLaundryWashFold(country?: Country): { kg: string; turnaround: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const kg = int(3, 20);
  const price = int(30, 220);
  return {
    kg: `${kg}`,
    turnaround: `${pick([24, 48])}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryDryClean(country?: Country): { itemEn: string; itemAr: string; service: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const item = pick([
    { en: "Suit 2-pc", ar: "بدلة قطعتين" },
    { en: "Silk dress", ar: "فستان حرير" },
  ]);
  const price = int(35, 180);
  return {
    itemEn: item.en, itemAr: item.ar,
    service: { en: "Dry clean + press", ar: "تنظيف جاف + كي" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryPressOnly(country?: Country): { items: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 90);
  return {
    items: `${pick([1, 3, 5, 10])} pcs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryPickup(): { slot: string; area: Paired; driver: string } {
  return {
    slot: `${todayISO(int(0, 3))} ${pick(["09:00-12:00", "17:00-20:00"]) as string}`,
    area: pick([{ en: "Olaya", ar: "العليا" }, { en: "Malaz", ar: "الملز" }, { en: "Jeddah", ar: "جدة" }]),
    driver: generatePerson().fullEn,
  };
}

export function generateLaundryDelivery(country?: Country): { eta: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 10, 20]);
  return {
    eta: `${pick([24, 48, 72])}h`,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateLaundrySubscription(country?: Country): { bags: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 800);
  return {
    bags: `${pick([2, 4, 8])}/mo`,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateLaundryStainTreatment(): { stain: Paired; method: Paired; surcharge: string } {
  return {
    stain: pick([{ en: "Coffee", ar: "قهوة" }, { en: "Ink", ar: "حبر" }, { en: "Oil", ar: "زيت" }]),
    method: { en: "Pre-soak + steam", ar: "نقع مسبق + بخار" },
    surcharge: `+${pick([10, 15, 25])}%`,
  };
}

export function generateLaundryCurtainClean(country?: Country): { panels: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 500);
  return {
    panels: `${pick([2, 4, 8])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryCarpetClean(country?: Country): { sqm: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const sqm = int(6, 80);
  const price = int(90, 900);
  return {
    sqm: `${sqm}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryShoeCare(country?: Country): { pairs: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 150);
  return {
    pairs: `${pick([1, 2, 3])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryGownPreserve(country?: Country): { gown: Paired; box: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1200);
  return {
    gown: { en: "Wedding gown", ar: "فستان زفاف" },
    box: "Acid-free box",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryMembership(): { tier: Paired; discount: string } {
  return {
    tier: pick([{ en: "Silver — 10%", ar: "فضي — ١٠٪" }, { en: "Gold — 20%", ar: "ذهبي — ٢٠٪" }]),
    discount: `${pick([10, 15, 20])}%`,
  };
}

export function generateLaundryExpress(): { hours: string; surcharge: string } {
  return {
    hours: `${pick([4, 6, 12])}h`,
    surcharge: `+${pick([25, 50, 100])}%`,
  };
}

export function generateLaundryTicket(): { ticketNo: string; item: string; status: Paired } {
  return {
    ticketNo: `LT-${String(int(10000, 99999))}`,
    item: pick(["Suit 2-pc", "Abaya", "Curtains"]) as string,
    status: pick([{ en: "Washing", ar: "قيد الغسيل" }, { en: "Ready", ar: "جاهز" }, { en: "Out for delivery", ar: "خارج للتوصيل" }]),
  };
}

export function generateLaundryDetergent(): { scent: Paired; free: Paired } {
  return {
    scent: pick([{ en: "Unscented", ar: "بلا عطر" }, { en: "Lavender", ar: "لافندر" }]),
    free: { en: "Hypoallergenic", ar: "مضاد للحساسية" },
  };
}

export function generateLaundryInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(45, 600);
  return {
    items: `${pick([2, 5, 12])} items`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 14)),
  };
}

export function generateLaundryAbayaCare(country?: Country): { service: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(25, 120);
  return {
    service: pick([{ en: "Abaya wash + press", ar: "غسيل عباية + كي" }, { en: "Abaya dry clean", ar: "تنظيف جاف للعباية" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryThobePress(country?: Country): { count: string; starch: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(12, 60);
  return {
    count: `${pick([1, 3, 5])}`,
    starch: pick([{ en: "Light starch", ar: "نشاء خفيف" }, { en: "No starch", ar: "بلا نشاء" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLaundryBulkHotel(country?: Country): { property: string; kg: string; rateEn: string; rateAr: string } {
  const c = country ?? pick(COUNTRIES);
  const rate = int(8, 25);
  return {
    property: pick(["Hotel 120 rooms", "Serviced apartments"]) as string,
    kg: `${int(50, 800)}/week`,
    rateEn: `${moneyFmt(rate)} ${c.currency}/kg`, rateAr: `${moneyAr(rate, c.currency)}/كغ`,
  };
}

export function generateLaundryFeedback(): { stars: string; note: Paired } {
  return {
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
    note: { en: "Crisp press, on time", ar: "كي مرتب، في الموعد" },
  };
}

// ============================================================ wave 40: events
// Event planning & production ops. Paired EN ⇄ AR.
//

export function generateEventVenue(country?: Country): { hallEn: string; hallAr: string; capacity: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hall = pick([
    { en: "Grand ballroom", ar: "قاعة كبرى" },
    { en: "Rooftop terrace", ar: "تراس سطح" },
  ]);
  const price = int(3000, 30000);
  return {
    hallEn: hall.en, hallAr: hall.ar,
    capacity: `${pick([100, 200, 500])} guests`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventCatering(country?: Country): { guests: string; menu: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const perHead = int(60, 250);
  return {
    guests: `${pick([50, 100, 300])}`,
    menu: pick([{ en: "Kabsa stations", ar: "محطات كبسة" }, { en: "International buffet", ar: "بوفيه عالمي" }]),
    priceEn: `${moneyFmt(perHead)} ${c.currency}/guest`, priceAr: `${moneyAr(perHead, c.currency)}/ضيف`,
  };
}

export function generateEventPhoto(country?: Country): { hours: string; deliverables: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 6000);
  return {
    hours: `${pick([2, 4, 8])}h`,
    deliverables: { en: "300+ edited + album", ar: "٣٠٠+ معدلة + ألبوم" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventDj(country?: Country): { hours: string; equipment: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 4000);
  return {
    hours: `${pick([3, 5, 8])}h`,
    equipment: { en: "Sound + lights + mic", ar: "صوت + إضاءة + مايك" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventDecor(country?: Country): { theme: Paired; items: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1000, 15000);
  return {
    theme: pick([{ en: "Najdi nights", ar: "ليالي نجدية" }, { en: "Minimal white", ar: "أبيض بسيط" }]),
    items: `${pick([20, 60, 150])} pieces`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventLighting(country?: Country): { package: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(500, 5000);
  return {
    package: pick([{ en: "Uplights + spots", ar: "إضاءة علوية + سبوتات" }, { en: "Full truss + lasers", ar: "جسر كامل + ليزر" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventInvitation(country?: Country): { count: string; design: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 2000);
  return {
    count: `${pick([50, 100, 300])}`,
    design: { en: "Digital + printed", ar: "رقمية + مطبوعة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventRsvp(): { attending: string; total: string } {
  const total = pick([80, 150, 300]);
  return {
    attending: `${int(20, total)}/${total}`,
    total: `${total}`,
  };
}

export function generateEventSeating(): { tables: string; seats: string } {
  return {
    tables: `${pick([8, 15, 30])}`,
    seats: `${pick([80, 150, 300])}`,
  };
}

export function generateEventAgenda(): { sessions: string; breaks: string } {
  return {
    sessions: `${pick([3, 5, 8])} sessions`,
    breaks: `${pick([1, 2, 3])} coffee breaks`,
  };
}

export function generateEventSpeaker(): { nameEn: string; nameAr: string; topicEn: string; topicAr: string; slot: string } {
  const p = generatePerson();
  const topic = pick([
    { en: "Future of retail", ar: "مستقبل التجزئة" },
    { en: "AI in Arabic", ar: "الذكاء الاصطناعي بالعربية" },
  ]);
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    topicEn: topic.en, topicAr: topic.ar,
    slot: `${todayISO(int(7, 90))} ${generateTime24()}`,
  };
}

export function generateEventSponsor(country?: Country): { tier: Paired; logo: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(5000, 100000);
  return {
    tier: pick([{ en: "Gold", ar: "ذهبي" }, { en: "Platinum", ar: "بلاتيني" }]),
    logo: { en: "Stage + badges", ar: "المسرح + الشارات" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventEntryPass(country?: Country): { tier: Paired; perks: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 1500);
  return {
    tier: pick([{ en: "General", ar: "عام" }, { en: "VIP front row", ar: "كبار الشخصيات" }]),
    perks: { en: "Lounge + gift bag", ar: "صالة + حقيبة هدايا" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventChecklist(): { done: string; total: string } {
  const total = 24;
  return {
    done: `${int(3, total)}/${total}`,
    total: `${total}`,
  };
}

export function generateEventVendor(): { vendor: Paired; service: Paired; status: Paired } {
  return {
    vendor: pick([{ en: "Blossom flowers", ar: "زهور بلوسوم" }, { en: "Golden mic AV", ar: "غولدن مايك للصوتيات" }]),
    service: pick([{ en: "Stage flowers", ar: "زهور المسرح" }, { en: "Sound system", ar: "نظام صوتي" }]),
    status: pick([{ en: "Confirmed", ar: "مؤكد" }, { en: "Deposit paid", ar: "عربون مدفوع" }]),
  };
}

export function generateEventContract(country?: Country): { depositEn: string; depositAr: string; balanceEn: string; balanceAr: string; date: string } {
  const c = country ?? pick(COUNTRIES);
  const deposit = int(1000, 10000);
  const balance = int(2000, 20000);
  return {
    depositEn: `${moneyFmt(deposit)} ${c.currency}`, depositAr: moneyAr(deposit, c.currency),
    balanceEn: `${moneyFmt(balance)} ${c.currency}`, balanceAr: moneyAr(balance, c.currency),
    date: todayISO(int(14, 180)),
  };
}

export function generateEventLiability(country?: Country): { coverageEn: string; coverageAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const cover = pick([100000, 500000, 1000000]);
  const price = int(400, 3000);
  return {
    coverageEn: `${moneyFmt(cover)} ${c.currency}`, coverageAr: moneyAr(cover, c.currency),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateEventPermit(country?: Country): { type: Paired; authority: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 200, 1000]);
  return {
    type: { en: "Public event permit", ar: "تصريح فعالية عامة" },
    authority: { en: "Municipality", ar: "البلدية" },
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateEventTransport(): { buses: string; guests: string } {
  return {
    buses: `${pick([1, 2, 5])}`,
    guests: `${pick([30, 60, 150])} guests`,
  };
}

export function generateEventFeedback(): { score: string; highlight: Paired } {
  return {
    score: `${(3 + R() * 2).toFixed(1)}/5`,
    highlight: { en: "Catering + timing", ar: "الضيافة + الالتزام بالوقت" },
  };
}

// ============================================================ wave 40: security
// Physical security ops: guards, patrols, systems. Paired EN ⇄ AR.
//

export function generateSecurityGuard(): { shift: Paired; site: Paired; count: string } {
  return {
    shift: pick([{ en: "12h day", ar: "١٢ ساعة نهاري" }, { en: "12h night", ar: "١٢ ساعة ليلي" }]),
    site: pick([{ en: "Mall gate 3", ar: "بوابة المول ٣" }, { en: "Compound north", ar: "المجمع الشمالي" }]),
    count: `${pick([1, 2, 4, 8])}`,
  };
}

export function generateSecurityPatrol(): { route: string; interval: string; report: Paired } {
  return {
    route: `R-${String(int(1, 12))}`,
    interval: `${pick([30, 60, 120])} min`,
    report: { en: "GPS-stamped log", ar: "سجل مختوم GPS" },
  };
}

export function generateSecurityCctv(country?: Country): { cameras: string; retention: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 20000);
  return {
    cameras: `${pick([4, 8, 16, 32])} cams`,
    retention: `${pick([14, 30, 90])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateSecurityAlarm(country?: Country): { zones: string; monitoring: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(100, 600);
  return {
    zones: `${pick([2, 4, 8])}`,
    monitoring: { en: "24/7 monitoring", ar: "مراقبة ٢٤/٧" },
    feeEn: `${moneyFmt(fee)} ${c.currency}/mo`, feeAr: `${moneyAr(fee, c.currency)}/شهرياً`,
  };
}

export function generateSecurityAccessCard(): { holder: string; level: Paired; expiry: string } {
  const p = generatePerson();
  return {
    holder: p.fullEn,
    level: pick([{ en: "L2 — floors 1-3", ar: "م2 — أدوار ١–٣" }, { en: "L3 — all areas", ar: "م3 — كل المناطق" }]),
    expiry: todayISO(int(30, 365)),
  };
}

export function generateSecurityVisitorLog(): { visitor: string; host: string; time: string } {
  return {
    visitor: generatePerson().fullEn,
    host: generatePerson().fullEn,
    time: `${todayISO(int(0, 2))} ${generateTime24()}`,
  };
}

export function generateSecurityIncident(): { type: Paired; severity: Paired; action: Paired } {
  return {
    type: pick([{ en: "Tailgating", ar: "دخول متسلل" }, { en: "Alarm trigger", ar: "إنذار" }, { en: "Lost child", ar: "طفل مفقود" }]),
    severity: pick([{ en: "Low", ar: "منخفض" }, { en: "High", ar: "مرتفع" }]),
    action: { en: "Escorted out + logged", ar: "مرافقة للخارج + توثيق" },
  };
}

export function generateSecurityEscort(): { client: string; route: string; vehicle: string } {
  return {
    client: "VIP-7",
    route: pick(["Airport → hotel", "Hotel → venue"]) as string,
    vehicle: pick(["Armored SUV", "Sedan + lead car"]) as string,
  };
}

export function generateSecurityGatePass(): { plate: string; purpose: Paired; validity: string } {
  return {
    plate: `${pick(["أ", "ب", "د"])} ${int(1000, 9999)}`,
    purpose: { en: "Supplier delivery", ar: "توريد مورد" },
    validity: todayISO(int(1, 7)),
  };
}

export function generateSecurityControlRoom(): { operators: string; screens: string } {
  return {
    operators: `${pick([1, 2, 4])}`,
    screens: `${pick([4, 9, 16])}`,
  };
}

export function generateSecurityK9(): { dogs: string; sweeps: string } {
  return {
    dogs: `${pick([1, 2, 4])}`,
    sweeps: `${pick([1, 2, 3])}/day`,
  };
}

export function generateSecurityEventCover(country?: Country): { event: Paired; guards: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 12000);
  return {
    event: { en: "Wedding hall", ar: "قاعة زفاف" },
    guards: `${pick([2, 4, 10])}`,
    hours: `${pick([4, 8, 12])}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateSecurityRiskSurvey(): { site: string; threats: string; rating: string } {
  return {
    site: pick(["Warehouse Q3", "Villa compound"]) as string,
    threats: `${pick([2, 3, 5])} findings`,
    rating: pick(["Low", "Medium", "High"]) as string,
  };
}

export function generateSecurityTraining(): { course: Paired; hours: string; cert: Paired } {
  return {
    course: pick([{ en: "First aid + fire", ar: "إسعافات + حريق" }, { en: "Crowd control", ar: "إدارة الحشود" }]),
    hours: `${pick([4, 8, 16])}h`,
    cert: { en: "SIRA-style cert", ar: "شهادة معتمدة" },
  };
}

export function generateSecurityUniform(country?: Country): { sets: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 600);
  return {
    sets: `${pick([2, 4, 6])} sets`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateSecurityInvoice(country?: Country): { hours: string; rateEn: string; rateAr: string; totalEn: string; totalAr: string } {
  const c = country ?? pick(COUNTRIES);
  const hours = int(40, 400);
  const rate = int(35, 90);
  return {
    hours: `${hours}`,
    rateEn: `${moneyFmt(rate)} ${c.currency}/h`, rateAr: `${moneyAr(rate, c.currency)}/ساعة`,
    totalEn: `${moneyFmt(hours * rate)} ${c.currency}`, totalAr: moneyAr(hours * rate, c.currency),
  };
}

export function generateSecurityCheckpoint(): { location: Paired; lanes: string } {
  return {
    location: pick([{ en: "Gate A — entry", ar: "بوابة أ — دخول" }, { en: "Gate B — exit", ar: "بوابة ب — خروج" }]),
    lanes: `${pick([1, 2, 3])}`,
  };
}

export function generateSecurityDroneWatch(): { area: string; flightTime: string } {
  return {
    area: `${int(2, 40)} km²`,
    flightTime: `${pick([20, 30, 45])} min`,
  };
}

export function generateSecurityFireWatch(): { site: string; hours: string } {
  return {
    site: pick(["Tower site B", "Mall food court"]) as string,
    hours: `${pick([8, 12, 24])}h cover`,
  };
}

export function generateSecurityReview(): { site: string; punctual: string; care: string; stars: string } {
  return {
    site: `Site ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    punctual: pick(["On time", "+15 min"]) as string,
    care: pick(["No incidents", "1 minor flag"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}


// ============================================================ wave 41: coffee
// Specialty coffee ops: brew bar, beans, roastery. Paired EN ⇄ AR.
//

export function generateCoffeeEspresso(country?: Country): { drinkEn: string; drinkAr: string; size: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const drink = pick([
    { en: "Single-origin espresso", ar: "إسبريسو مختص" },
    { en: "Cortado", ar: "كورتادو" },
  ]);
  const price = int(14, 32);
  return {
    drinkEn: drink.en, drinkAr: drink.ar,
    size: `${pick(["Single", "Double"])} shot`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeBrewBar(): { method: Paired; beans: string; time: string } {
  return {
    method: pick([{ en: "V60", ar: "في ٦٠" }, { en: "Chemex", ar: "كيمكس" }, { en: "Aeropress", ar: "أيروبريس" }]),
    beans: pick(["Yirgacheffe", "Huila", "Sidamo"]) as string,
    time: `${pick([3, 4, 5])} min`,
  };
}

export function generateCoffeeBeans(country?: Country): { originEn: string; originAr: string; roast: Paired; weight: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const origin = pick([
    { en: "Ethiopia Guji", ar: "إثيوبيا غوجي" },
    { en: "Colombia Huila", ar: "كولومبيا هويلا" },
  ]);
  const price = int(45, 140);
  return {
    originEn: origin.en, originAr: origin.ar,
    roast: pick([{ en: "Light", ar: "فاتح" }, { en: "Medium", ar: "متوسط" }]),
    weight: "250g",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeSubscription(country?: Country): { bags: string; frequency: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(90, 320);
  return {
    bags: `${pick([1, 2, 4])}x250g`,
    frequency: pick(["Weekly", "Monthly"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateCoffeeGrinder(): { grind: Paired; dose: string } {
  return {
    grind: pick([{ en: "Espresso fine", ar: "ناعم للإسبريسو" }, { en: "Filter medium", ar: "متوسط للترشيح" }]),
    dose: `${pick([16, 18, 20])}g`,
  };
}

export function generateCoffeeLatteArt(): { pattern: Paired; milk: Paired } {
  return {
    pattern: pick([{ en: "Rosetta", ar: "روزيتا" }, { en: "Tulip", ar: "توليب" }]),
    milk: { en: "Silky microfoam", ar: "رغوة حريرية" },
  };
}

export function generateCoffeeColdBrew(country?: Country): { hours: string; size: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(18, 40);
  return {
    hours: `${pick([12, 18, 24])}h steep`,
    size: "300ml",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeePourOver(): { dripper: string; ratio: string; time: string } {
  return {
    dripper: pick(["V60-02", "Kalita 185"]) as string,
    ratio: `1:${pick([15, 16, 17])}`,
    time: `${pick([2, 3])}:${pick(["30", "45"])}`,
  };
}

export function generateCoffeeRoastery(country?: Country): { batch: string; roastDate: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 800);
  return {
    batch: `B-${String(int(100, 999))} 5kg`,
    roastDate: todayISO(int(-6, 0)),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeBaristaClass(country?: Country): { topicEn: string; topicAr: string; seats: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const topic = pick([
    { en: "Milk steaming", ar: "تبخير الحليب" },
    { en: "Dialling in espresso", ar: "ضبط الإسبريسو" },
  ]);
  const price = int(180, 600);
  return {
    topicEn: topic.en, topicAr: topic.ar,
    seats: `${pick([4, 6, 10])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeMachine(country?: Country): { model: string; warranty: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 9000);
  return {
    model: pick(["Home dual-boiler", "Cafe 2-group"]) as string,
    warranty: `${pick([1, 2, 3])} yrs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeCupping(): { samples: string; score: string; date: string } {
  return {
    samples: `${pick([4, 6, 8])} lots`,
    score: `${(80 + R() * 12).toFixed(1)}`,
    date: todayISO(int(1, 21)),
  };
}

export function generateCoffeeDecaf(country?: Country): { method: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 35);
  return {
    method: { en: "Swiss Water", ar: "سويس ووتر" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeCardamom(country?: Country): { drink: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(12, 28);
  return {
    drink: { en: "Cardamom qahwa", ar: "قهوة بالهيل" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeDallahSet(country?: Country): { pot: Paired; cups: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 1500);
  return {
    pot: { en: "Brass dallah", ar: "دلة نحاس" },
    cups: `${pick([4, 6, 12])} finjan`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeLoyalty(): { stamps: string; reward: Paired } {
  return {
    stamps: `${int(1, 9)}/10`,
    reward: { en: "Free V60", ar: "ترشيح مجاني" },
  };
}

export function generateCoffeeCatering(country?: Country): { guests: string; urns: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 3000);
  return {
    guests: `${pick([30, 80, 200])}`,
    urns: `${pick([1, 2, 4])} urns + barista`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateCoffeeDriveThru(): { lane: string; eta: string; order: string } {
  return {
    lane: `Lane ${pick([1, 2])}`,
    eta: `${pick([2, 5, 8])} min`,
    order: `DX-${String(int(1000, 9999))}`,
  };
}

export function generateCoffeeAltMilk(country?: Country): { milk: Paired; surchargeEn: string; surchargeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 3, 5]);
  return {
    milk: pick([{ en: "Oat", ar: "شوفان" }, { en: "Almond", ar: "لوز" }, { en: "Camel", ar: "حليب إبل" }]),
    surchargeEn: fee === 0 ? "Free" : `+${moneyFmt(fee)} ${c.currency}`,
    surchargeAr: fee === 0 ? "مجاني" : `+${moneyAr(fee, c.currency)}`,
  };
}

export function generateCoffeeTastingFlight(country?: Country): { shots: string; notes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(35, 80);
  return {
    shots: "3x single",
    notes: pick(["Floral → citrus", "Cocoa → dates"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

// ============================================================ wave 41: plumbing
// Plumbing trade ops: repairs, installs, maintenance. Paired EN ⇄ AR.
//

export function generatePlumbingLeakRepair(country?: Country): { location: Paired; severity: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 900);
  return {
    location: pick([{ en: "Kitchen sink trap", ar: "سيفون المطبخ" }, { en: "Bathroom wall pipe", ar: "ماسورة الحمام" }]),
    severity: pick(["Minor drip", "Active leak"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingDrainClean(country?: Country): { line: string; method: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 700);
  return {
    line: pick(["Kitchen line", "Main line"]) as string,
    method: pick(["Snake + jet", "Camera + jet"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingHeaterInstall(country?: Country): { liters: string; warranty: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 2500);
  return {
    liters: `${pick([50, 80, 100])}L`,
    warranty: `${pick([2, 5])} yrs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingFixture(country?: Country): { itemEn: string; itemAr: string; brand: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const item = pick([
    { en: "Mixer tap", ar: "خلاط" },
    { en: "Wall-hung WC", ar: "كرسي معلق" },
  ]);
  const price = int(200, 1800);
  return {
    itemEn: item.en, itemAr: item.ar,
    brand: pick(["Grohe", "Ideal"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingEmergency(country?: Country): { eta: string; feeEn: string; feeAr: string; phone: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(100, 300);
  return {
    eta: `${pick([30, 45, 60])} min`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    phone: generatePhone(pick(COUNTRIES)),
  };
}

export function generatePlumbingQuote(country?: Country): { job: string; hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 3000);
  return {
    job: pick(["Full bath repipe", "Kitchen reroute"]) as string,
    hours: `${(2 + R() * 10).toFixed(1)}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingInspection(): { points: string; report: Paired; date: string } {
  return {
    points: `${pick([12, 20, 30])}-point`,
    report: { en: "PDF + photos", ar: "PDF + صور" },
    date: todayISO(int(1, 14)),
  };
}

export function generatePlumbingPipeReplace(country?: Country): { meters: string; material: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const meters = int(5, 60);
  const price = int(400, 6000);
  return {
    meters: `${meters}m`,
    material: pick(["PPR", "Copper"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingBathroomReno(country?: Country): { days: string; items: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(4000, 25000);
  return {
    days: `${pick([5, 10, 20])} days`,
    items: pick(["Tiles + sanitary + taps", "Full strip-out"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingWaterTest(): { pressure: string; quality: Paired; note: Paired } {
  return {
    pressure: `${(2 + R() * 4).toFixed(1)} bar`,
    quality: { en: "TDS normal", ar: "الأملاح طبيعية" },
    note: { en: "Filter advised", ar: "يُنصح بفلتر" },
  };
}

export function generatePlumbingPumpService(country?: Country): { hp: string; service: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    hp: `${pick(["1", "2", "3"])} HP`,
    service: pick(["Seal + capacitor", "Full overhaul"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingGreaseTrap(country?: Country): { size: string; schedule: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 1200);
  return {
    size: `${pick([50, 100, 200])}L`,
    schedule: pick(["Monthly", "Quarterly"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingValveReplace(country?: Country): { valves: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 500);
  return {
    valves: `${pick([1, 2, 4])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePlumbingMaintenance(country?: Country): { visits: string; discount: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1500);
  return {
    visits: `${pick([2, 4])}/yr`,
    discount: `${pick([10, 15])}% parts`,
    priceEn: `${moneyFmt(price)} ${c.currency}/yr`, priceAr: `${moneyAr(price, c.currency)}/سنة`,
  };
}

export function generatePlumbingWarranty(): { months: string; coverage: Paired } {
  return {
    months: `${pick([6, 12, 24])} months`,
    coverage: { en: "Labour + parts", ar: "شغل + قطع" },
  };
}

export function generatePlumbingInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(150, 4000);
  return {
    items: `${pick([1, 3, 6])} jobs`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 14)),
  };
}

export function generatePlumbingOnCall(): { area: Paired; phone: string } {
  return {
    area: pick([{ en: "Olaya", ar: "العليا" }, { en: "Malaz", ar: "الملز" }, { en: "Jeddah", ar: "جدة" }]),
    phone: generatePhone(pick(COUNTRIES)),
  };
}

export function generatePlumbingWaterSaving(): { devices: string; savePct: string } {
  return {
    devices: pick(["Aerators x4", "Dual-flush kit"]) as string,
    savePct: `${pick([20, 30, 40])}%`,
  };
}

export function generatePlumbingReview(): { tech: string; punctual: string; stars: string } {
  return {
    tech: `Tech ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    punctual: pick(["On time", "+30 min"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

export function generatePlumbingPreventive(): { drains: string; date: string } {
  return {
    drains: `${pick([2, 4, 8])} drains`,
    date: todayISO(int(7, 90)),
  };
}

// ============================================================ wave 41: locksmith
// Locksmith trade ops: lockouts, keys, smart locks. Paired EN ⇄ AR.
//

export function generateLocksmithLockout(country?: Country): { door: Paired; eta: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 400);
  return {
    door: pick([{ en: "Apartment door", ar: "باب شقة" }, { en: "Villa gate", ar: "بوابة فيلا" }]),
    eta: `${pick([15, 30, 45])} min`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithKeyCut(country?: Country): { blanks: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(10, 80);
  return {
    blanks: `${pick([1, 2, 5])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithSmartLock(country?: Country): { model: string; install: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(500, 2200);
  return {
    model: pick(["Fingerprint + PIN", "Face + app"]) as string,
    install: `${pick([1, 2])}h install`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithSafeOpen(country?: Country): { safe: Paired; method: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 900);
  return {
    safe: { en: "Home safe", ar: "خزنة منزلية" },
    method: pick(["Manipulation", "Drill + repair"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithCarKey(country?: Country): { car: string; chip: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 800);
  return {
    car: pick(["Camry 2022", "Patrol 2023"]) as string,
    chip: { en: "Transponder programmed", ar: "شريحة مبرمجة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithRekey(country?: Country): { cylinders: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 400);
  return {
    cylinders: `${pick([1, 2, 5])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithMasterKey(): { levels: string; suites: string } {
  return {
    levels: `${pick([2, 3, 4])} levels`,
    suites: `${pick([5, 20, 60])} suites`,
  };
}

export function generateLocksmithDoorCloser(country?: Country): { doors: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(180, 700);
  return {
    doors: `${pick([1, 2, 4])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithAccessSystem(country?: Country): { doors: string; credentials: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(2000, 15000);
  return {
    doors: `${pick([2, 5, 12])} doors`,
    credentials: `${pick([20, 100, 500])} cards`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithCylinderUpgrade(country?: Country): { grade: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 500);
  return {
    grade: pick(["Anti-snap 3-star", "High-security dimple"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithEmergency(country?: Country): { eta: string; night: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(150, 500);
  return {
    eta: `${pick([15, 30])} min`,
    night: { en: "24/7 night rate", ar: "سعر ليلي ٢٤/٧" },
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateLocksmithQuote(country?: Country): { job: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 2500);
  return {
    job: pick(["Full villa rekey", "Office access setup"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(60, 2000);
  return {
    items: `${pick([1, 2, 5])} jobs`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 14)),
  };
}

export function generateLocksmithWarranty(): { months: string; parts: Paired } {
  return {
    months: `${pick([6, 12])} months`,
    parts: { en: "Cylinders + labour", ar: "سلندرات + شغل" },
  };
}

export function generateLocksmithSecurityAudit(): { doors: string; findings: string; rating: string } {
  return {
    doors: `${pick([3, 8, 20])} doors`,
    findings: `${pick([0, 2, 5])} findings`,
    rating: pick(["A — solid", "B — harden", "C — upgrade"]) as string,
  };
}

export function generateLocksmithMailbox(country?: Country): { boxes: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 300);
  return {
    boxes: `${pick([1, 3, 10])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithShutter(country?: Country): { shop: string; motor: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 2500);
  return {
    shop: pick(["Shop front 4m", "Warehouse 6m"]) as string,
    motor: { en: "Motor + remote", ar: "موتور + ريموت" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateLocksmithKeyBox(): { keys: string; code: string } {
  return {
    keys: `${pick([5, 20, 60])} hooks`,
    code: `${int(1000, 9999)}`,
  };
}

export function generateLocksmithReview(): { tech: string; stars: string } {
  return {
    tech: `Tech ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

export function generateLocksmithOnCall(): { area: Paired; phone: string } {
  return {
    area: pick([{ en: "Olaya", ar: "العليا" }, { en: "Malaz", ar: "الملز" }, { en: "Jeddah", ar: "جدة" }]),
    phone: generatePhone(pick(COUNTRIES)),
  };
}

// ============================================================ wave 41: perfume
// Oud & perfumery ops: oils, attars, gifting. Paired EN ⇄ AR.
//

export function generatePerfumeOudOil(country?: Country): { grade: Paired; tola: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 8000);
  return {
    grade: pick([{ en: "Hindi Super", ar: "هندي سوبر" }, { en: "Cambodi", ar: "كمبودي" }]),
    tola: `${pick(["3ml", "6ml", "12ml"])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeAttar(country?: Country): { scentEn: string; scentAr: string; ml: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const scent = pick([
    { en: "Musk Tahara", ar: "مسك الطهارة" },
    { en: "Amber royal", ar: "عنبر ملكي" },
  ]);
  const price = int(60, 600);
  return {
    scentEn: scent.en, scentAr: scent.ar,
    ml: `${pick([3, 6, 12])}ml`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeBlend(country?: Country): { notes: string; sessions: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 3000);
  return {
    notes: pick(["Oud + saffron + amber", "Rose + musk + sandal"]) as string,
    sessions: `${pick([1, 2, 3])} sessions`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeBottle(country?: Country): { ml: string; engraving: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(250, 2500);
  return {
    ml: `${pick([50, 75, 100])}ml`,
    engraving: { en: "Name engraved", ar: "نقش الاسم" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeGiftSet(country?: Country): { pieces: string; wrap: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(180, 1500);
  return {
    pieces: `${pick([2, 3, 5])} pcs`,
    wrap: pick(["Velvet box", "Wicker basket"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeLayering(): { combo: Paired; advice: Paired } {
  return {
    combo: { en: "Musk base + oud top", ar: "مسك أساس + عود فوق" },
    advice: { en: "Pulse points only", ar: "نقاط النبض فقط" },
  };
}

export function generatePerfumeMusk(country?: Country): { type: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 400);
  return {
    type: { en: "White musk cube", ar: "مكعب مسك أبيض" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeBakhoor(country?: Country): { weight: string; scent: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 500);
  return {
    weight: `${pick([40, 80, 150])}g`,
    scent: pick(["Maamoul classic", "Oud chips"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeSampleSet(country?: Country): { vials: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 250);
  return {
    vials: `${pick([5, 8, 12])}x1ml`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeConsult(): { minutes: string; lang: Paired } {
  return {
    minutes: `${pick([15, 30])} min`,
    lang: pick([{ en: "Arabic", ar: "عربية" }, { en: "English", ar: "إنجليزية" }]),
  };
}

export function generatePerfumeRefill(country?: Country): { bottle: string; ml: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 1200);
  return {
    bottle: "Your flacon",
    ml: `${pick([50, 100])}ml`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeEngraving(country?: Country): { text: string; font: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 25, 50]);
  return {
    text: pick(["Noura ♡", "Eid Mubarak"]) as string,
    font: pick(["Diwani", "Naskh"]) as string,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generatePerfumeWeddingFavor(country?: Country): { count: string; scent: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 8000);
  return {
    count: `${pick([50, 100, 300])} pcs`,
    scent: pick(["Rose taif mini", "Musk mini"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePerfumeSubscription(country?: Country): { vials: string; month: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(99, 399);
  return {
    vials: `${pick([2, 3])}x2ml`,
    month: pick(["Monthly", "Quarterly"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generatePerfumeAuthenticity(): { batch: string; cert: Paired } {
  return {
    batch: `OU-${String(int(10000, 99999))}`,
    cert: { en: "QR verified", ar: "موثق QR" },
  };
}

export function generatePerfumeReturn(): { days: string; condition: Paired } {
  return {
    days: `${pick([7, 14])} days`,
    condition: { en: "Sealed + receipt", ar: "مغلق + إيصال" },
  };
}

export function generatePerfumeLoyalty(): { points: string; tier: Paired } {
  return {
    points: `1 pt / ${moneyFmt(10).split(".")[0]} SAR`,
    tier: pick([{ en: "Amber", ar: "عنبري" }, { en: "Royal oud", ar: "عود ملكي" }]),
  };
}

export function generatePerfumeCorporate(): { minOrderEn: string; minOrderAr: string; terms: string; contact: string } {
  return {
    minOrderEn: `${moneyFmt(1000)} SAR/mo`, minOrderAr: `${moneyAr(1000, "SAR")}/شهرياً`,
    terms: "Net 30",
    contact: generateWorkEmail("gifting", "oud", "DehnHouse"),
  };
}

export function generatePerfumeSillage(): { hours: string; projection: Paired } {
  return {
    hours: `${pick([6, 10, 14])}h`,
    projection: { en: "2-meter aura", ar: "هالة مترين" },
  };
}

export function generatePerfumeReview(): { scent: string; stars: string; note: Paired } {
  return {
    scent: pick(["Hindi oud", "Taif rose"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
    note: { en: "Beast mode", ar: "فوحان قوي" },
  };
}


// ============================================================ wave 42: tailor
// Thobe & alteration trade ops. Paired EN ⇄ AR.
//

export function generateTailorThobe(country?: Country): { fabricEn: string; fabricAr: string; collar: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fabric = pick([
    { en: "Japanese cotton", ar: "قطن ياباني" },
    { en: "Summer wool", ar: "صوف صيفي" },
  ]);
  const price = int(150, 700);
  return {
    fabricEn: fabric.en, fabricAr: fabric.ar,
    collar: pick([{ en: "Chinese collar", ar: "ياقة صينية" }, { en: "Classic collar", ar: "ياقة كلاسيك" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorSuit(country?: Country): { lapel: string; fittings: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(900, 4500);
  return {
    lapel: pick(["Notch", "Peak", "Shawl"]) as string,
    fittings: `${pick([2, 3])} fittings`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorHem(country?: Country): { items: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(10, 60);
  return {
    items: `${pick([1, 2, 4])} pcs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorTaper(): { garment: string; inches: string } {
  return {
    garment: pick(["Thobe sides", "Trousers"]) as string,
    inches: `${pick([1, 2])} in`,
  };
}

export function generateTailorZipper(country?: Country): { garment: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(20, 80);
  return {
    garment: pick(["Jacket", "Abaya", "Dress"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorEmbroidery(country?: Country): { monogram: string; thread: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 150);
  return {
    monogram: pick(["1 letter", "3 letters"]) as string,
    thread: pick(["Gold zari", "Silver zari"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorBisht(country?: Country): { trim: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 6000);
  return {
    trim: pick([{ en: "Gold trim", ar: "تطريز ذهبي" }, { en: "Silver trim", ar: "تطريز فضي" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorAbayaAlter(country?: Country): { service: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(25, 120);
  return {
    service: pick([{ en: "Hem + sleeves", ar: "ذيل + أكمام" }, { en: "Side tuck", ar: "تضييق جانبي" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorCurtainHem(country?: Country): { panels: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 200);
  return {
    panels: `${pick([2, 4, 6])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorExpress(): { hours: string; surcharge: string } {
  return {
    hours: `${pick([4, 24, 48])}h`,
    surcharge: `+${pick([25, 50, 100])}%`,
  };
}

export function generateTailorFabric(country?: Country): { meters: string; type: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const meters = (2 + R() * 4).toFixed(1);
  const price = int(60, 500);
  return {
    meters: `${meters}m`,
    type: pick(["Cotton", "Linen", "Wool"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorMeasurement(): { profileNo: string; stored: Paired } {
  return {
    profileNo: `M-${String(int(1000, 9999))}`,
    stored: { en: "Chest + sleeve + length saved", ar: "الصدر + الكم + الطول محفوظة" },
  };
}

export function generateTailorWeddingSuit(country?: Country): { fittings: string; delivery: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 7000);
  return {
    fittings: `${pick([2, 3, 4])}`,
    delivery: todayISO(int(14, 60)),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorUniformOrder(country?: Country): { staff: string; sets: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1000, 20000);
  return {
    staff: `${pick([5, 20, 100])} staff`,
    sets: `${pick([2, 3])} sets each`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorPatch(country?: Country): { patch: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 60);
  return {
    patch: pick(["Elbow patches", "Knee patch"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorLining(country?: Country): { jacket: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 450);
  return {
    jacket: pick(["Blazer", "Bisht"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorButton(country?: Country): { buttons: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(10, 50);
  return {
    buttons: `${pick([1, 6])} pcs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateTailorTicket(): { ticketNo: string; item: string; status: Paired } {
  return {
    ticketNo: `TL-${String(int(10000, 99999))}`,
    item: pick(["Thobe x2", "Suit", "Abaya"]) as string,
    status: pick([{ en: "Cutting", ar: "قيد القص" }, { en: "Ready", ar: "جاهز" }, { en: "Out for delivery", ar: "خارج للتوصيل" }]),
  };
}

export function generateTailorInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(50, 1500);
  return {
    items: `${pick([1, 3, 8])} items`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 14)),
  };
}

export function generateTailorReview(): { tailor: string; stars: string } {
  return {
    tailor: `Master ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

// ============================================================ wave 42: gold souq
// Gold souq ops: rates, pieces, trade-ins. Paired EN ⇄ AR.
//

export function generateGoldRate(): { karat: string; perGramEn: string; perGramAr: string; date: string } {
  const g21 = (180 + R() * 80).toFixed(2);
  return {
    karat: "21K",
    perGramEn: `${moneyFmt(Number(g21))} SAR/g`, perGramAr: `${moneyAr(Number(g21), "SAR")}/غ`,
    date: todayISO(0),
  };
}

export function generateGoldBar(country?: Country): { grams: string; premium: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const grams = pick([5, 10, 50, 100]);
  const price = int(1500, 35000);
  return {
    grams: `${grams}g`,
    premium: `+${pick([1, 2, 3])}%`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldCoin(country?: Country): { coin: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 5000);
  return {
    coin: pick([{ en: "Guinea 8g", ar: "جنيه ٨غ" }, { en: "Lira 7.2g", ar: "ليرة ٧.٢غ" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldNecklace(country?: Country): { grams: string; making: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const grams = (5 + R() * 40).toFixed(1);
  const price = int(2000, 25000);
  return {
    grams: `${grams}g`,
    making: `${moneyFmt(int(15, 60))} SAR/g`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldRing(country?: Country): { size: string; stone: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(700, 9000);
  return {
    size: `US ${pick([5, 6, 7, 8, 9])}`,
    stone: pick([{ en: "No stone", ar: "بلا حجر" }, { en: "Diamond accent", ar: "لمسة ألماس" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldBracelet(country?: Country): { grams: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const grams = (4 + R() * 25).toFixed(1);
  const price = int(1200, 15000);
  return {
    grams: `${grams}g`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldEarrings(country?: Country): { pair: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 6000);
  return {
    pair: pick(["Studs", "Hoops", "Danglers"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldCustom(country?: Country): { design: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 20000);
  return {
    design: pick(["Name necklace", "Family crest ring"]) as string,
    days: `${pick([7, 14, 21])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldResize(country?: Country): { ringSize: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 250);
  return {
    ringSize: `US ${pick([4, 5, 6, 7, 8])} → ${pick([6, 7, 8, 9])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldEngraving(country?: Country): { text: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 30, 60]);
  return {
    text: pick(["N ♡ S", "2026"]) as string,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateGoldTradeIn(country?: Country): { oldGrams: string; newGrams: string; topupEn: string; topupAr: string } {
  const c = country ?? pick(COUNTRIES);
  const topup = int(200, 8000);
  return {
    oldGrams: `${(3 + R() * 20).toFixed(1)}g`,
    newGrams: `${(5 + R() * 30).toFixed(1)}g`,
    topupEn: `${moneyFmt(topup)} ${c.currency}`, topupAr: moneyAr(topup, c.currency),
  };
}

export function generateGoldZakat(country?: Country): { valueEn: string; valueAr: string; dueEn: string; dueAr: string } {
  const c = country ?? pick(COUNTRIES);
  const value = int(5000, 200000);
  const due = Math.round(value * 0.025);
  return {
    valueEn: `${moneyFmt(value)} ${c.currency}`, valueAr: moneyAr(value, c.currency),
    dueEn: `${moneyFmt(due)} ${c.currency} (2.5%)`, dueAr: `${moneyAr(due, c.currency)} (٢.٥٪)`,
  };
}

export function generateGoldAssay(): { purity: string; cert: Paired } {
  return {
    purity: `${pick(["875", "916"])} / 1000`,
    cert: { en: "Lab cert attached", ar: "شهادة مختبر مرفقة" },
  };
}

export function generateGoldGiftWrap(country?: Country): { box: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 15, 30]);
  return {
    box: pick(["Velvet box", "Wooden chest"]) as string,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateGoldLayaway(): { downPct: string; months: string } {
  return {
    downPct: `${pick([20, 30, 50])}%`,
    months: `${pick([3, 6, 12])} months`,
  };
}

export function generateGoldAnklet(country?: Country): { grams: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const grams = (3 + R() * 12).toFixed(1);
  const price = int(900, 8000);
  return {
    grams: `${grams}g`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldBridalSet(country?: Country): { pieces: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(8000, 80000);
  return {
    pieces: pick(["5-pc set", "7-pc set"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateGoldInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; vat: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(1000, 50000);
  return {
    items: `${pick([1, 2, 4])} pcs`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    vat: "15% VAT incl.",
  };
}

export function generateGoldBuyback(country?: Country): { ratePct: string; payoutEn: string; payoutAr: string } {
  const c = country ?? pick(COUNTRIES);
  const payout = int(500, 20000);
  return {
    ratePct: `${pick([95, 97, 98])}% of spot`,
    payoutEn: `${moneyFmt(payout)} ${c.currency}`, payoutAr: moneyAr(payout, c.currency),
  };
}

export function generateGoldReview(): { shop: string; stars: string } {
  return {
    shop: pick(["Souq shop 12", "Mall boutique"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

// ============================================================ wave 42: falconry
// Falconry ops: birds, permits, training, hunts. Paired EN ⇄ AR.
//

export function generateFalconBird(country?: Country): { speciesEn: string; speciesAr: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const sp = pick([
    { en: "Saker", ar: "صقر حر" },
    { en: "Peregrine", ar: "شاهين" },
    { en: "Gyr", ar: "جير" },
  ]);
  const price = int(5000, 100000);
  return {
    speciesEn: sp.en, speciesAr: sp.ar,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconPermit(country?: Country): { type: Paired; authority: Paired; feeEn: string; feeAr: string; validity: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(500, 3000);
  return {
    type: { en: "Hunting permit", ar: "تصريح صيد" },
    authority: { en: "Wildlife center", ar: "المركز الوطني للحياة الفطرية" },
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
    validity: "1 season",
  };
}

export function generateFalconTraining(country?: Country): { stage: Paired; sessions: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1000, 8000);
  return {
    stage: pick([{ en: "Manning", ar: "ترويض" }, { en: "Lure stooping", ar: "تدريب الملواح" }]),
    sessions: `${pick([5, 10, 20])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconHealth(): { check: Paired; clinic: string; date: string } {
  return {
    check: { en: "Full moult check", ar: "فحص القلش الكامل" },
    clinic: pick(["Falcon hospital", "Vet clinic"]) as string,
    date: todayISO(int(1, 30)),
  };
}

export function generateFalconPassport(): { ringNo: string; issued: string } {
  return {
    ringNo: `FR-${String(int(10000, 99999))}`,
    issued: todayISO(int(-365, -7)),
  };
}

export function generateFalconHood(country?: Country): { size: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 500);
  return {
    size: pick(["S", "M", "L"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconLure(country?: Country): { type: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 300);
  return {
    type: pick(["Feather lure", "Swing lure"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconPerch(country?: Country): { stand: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 900);
  return {
    stand: pick(["Block perch", "Bow perch"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconTelemetry(country?: Country): { range: string; battery: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(600, 3000);
  return {
    range: `${pick([5, 10, 20])} km`,
    battery: `${pick([3, 5, 7])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconHunt(country?: Country): { season: string; area: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(3000, 25000);
  return {
    season: "Oct–Feb",
    area: pick(["Northern reserve", "Desert camp"]) as string,
    days: `${pick([3, 7, 14])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconFeed(country?: Country): { daily: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 600);
  return {
    daily: pick(["Quail x2", "Pigeon x1"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateFalconMewing(country?: Country): { service: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(800, 4000);
  return {
    service: { en: "Moult boarding", ar: "إيواء القلش" },
    priceEn: `${moneyFmt(price)} ${c.currency}/season`, priceAr: `${moneyAr(price, c.currency)}/موسم`,
  };
}

export function generateFalconInsurance(country?: Country): { valueEn: string; valueAr: string; premiumEn: string; premiumAr: string } {
  const c = country ?? pick(COUNTRIES);
  const value = int(10000, 150000);
  return {
    valueEn: `${moneyFmt(value)} ${c.currency}`, valueAr: moneyAr(value, c.currency),
    premiumEn: `${moneyFmt(Math.round(value * 0.03))} ${c.currency}/yr`, premiumAr: `${moneyAr(Math.round(value * 0.03), c.currency)}/سنة`,
  };
}

export function generateFalconTransport(country?: Country): { crate: string; route: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 2000);
  return {
    crate: "IATA crate",
    route: pick(["Riyadh → Jeddah", "Riyadh → Dammam"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconContest(): { name: string; prize: string; date: string } {
  return {
    name: pick(["King Abdulaziz Falconry Festival", "Regional race"]) as string,
    prize: pick(["Pickup truck", `${moneyFmt(100000)} SAR`]) as string,
    date: todayISO(int(30, 300)),
  };
}

export function generateFalconVet(): { vaccine: string; date: string } {
  return {
    vaccine: pick(["Newcastle", "Pox + Newcastle"]) as string,
    date: todayISO(int(1, 60)),
  };
}

export function generateFalconMicrochip(): { chipNo: string; registry: Paired } {
  return {
    chipNo: `CHIP-${String(int(100000, 999999))}`,
    registry: { en: "National registry", ar: "السجل الوطني" },
  };
}

export function generateFalconWeight(): { grams: string; band: Paired } {
  const g = int(600, 1600);
  return {
    grams: `${g}g`,
    band: g > 1000 ? { en: "Hunting weight", ar: "وزن الصيد" } : { en: "Training weight", ar: "وزن التدريب" },
  };
}

export function generateFalconSale(country?: Country): { bird: string; papers: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(8000, 120000);
  return {
    bird: pick(["Saker male", "Peregrine female"]) as string,
    papers: { en: "CITES + passport", ar: "سايتس + جواز" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateFalconReview(): { trainer: string; stars: string } {
  return {
    trainer: `Naqar ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

// ============================================================ wave 42: audiology
// Hearing care ops: tests, aids, fittings. Paired EN ⇄ AR. (Distinct from optical & clinical health.)
//

export function generateAudioTest(country?: Country): { typeEn: string; typeAr: string; booth: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const type = pick([
    { en: "Pure-tone audiometry", ar: "قياس سمع نقي" },
    { en: "Newborn screening", ar: "مسح المواليد" },
  ]);
  const price = int(150, 600);
  return {
    typeEn: type.en, typeAr: type.ar,
    booth: "Sound booth",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioHearingAid(country?: Country): { style: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(2500, 15000);
  return {
    style: pick(["RIC", "BTE", "ITE"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency} (pair)`, priceAr: `${moneyAr(price, c.currency)} (زوج)`,
  };
}

export function generateAudioMold(): { ear: Paired; days: string } {
  return {
    ear: pick([{ en: "Right ear", ar: "الأذن اليمنى" }, { en: "Left ear", ar: "الأذن اليسرى" }, { en: "Both ears", ar: "كلتا الأذنين" }]),
    days: `${pick([3, 5, 7])} days`,
  };
}

export function generateAudioBattery(country?: Country): { size: string; pack: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(20, 90);
  return {
    size: `Size ${pick([10, 13, 312, 675])}`,
    pack: `${pick([6, 12])} pcs`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioFitting(): { appointment: string; adjustments: string } {
  return {
    appointment: `${todayISO(int(1, 21))} ${generateTime24()}`,
    adjustments: `${pick([1, 2, 3])} free tunings`,
  };
}

export function generateAudioTinnitus(country?: Country): { program: string; sessions: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(400, 2500);
  return {
    program: "Masking + counselling",
    sessions: `${pick([4, 6, 8])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioEarwax(country?: Country): { method: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 350);
  return {
    method: pick(["Microsuction", "Irrigation"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioSwimPlug(country?: Country): { custom: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 500);
  return {
    custom: { en: "Custom-moulded", ar: "مقولبة مخصصة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioKidsScreen(): { age: string; result: Paired } {
  return {
    age: `${pick([1, 2, 4])} yrs`,
    result: pick([{ en: "Pass", ar: "سليم" }, { en: "Refer", ar: "يحتاج متابعة" }]),
  };
}

export function generateAudioCochlear(): { consult: string; candidacy: Paired } {
  return {
    consult: `${todayISO(int(7, 60))} ${generateTime24()}`,
    candidacy: { en: "Evaluation booked", ar: "تقييم محجوز" },
  };
}

export function generateAudioRepair(country?: Country): { device: string; days: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 800);
  return {
    device: pick(["RIC aid", "Cochlear processor"]) as string,
    days: `${pick([3, 7, 14])} days`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateAudioTrial(country?: Country): { days: string; depositEn: string; depositAr: string } {
  const c = country ?? pick(COUNTRIES);
  const dep = int(500, 2000);
  return {
    days: `${pick([7, 14, 30])} days`,
    depositEn: `${moneyFmt(dep)} ${c.currency} (refundable)`, depositAr: `${moneyAr(dep, c.currency)} (مسترد)`,
  };
}

export function generateAudioFollowup(): { visit: string; tuning: Paired } {
  return {
    visit: todayISO(int(7, 90)),
    tuning: { en: "Free re-tuning", ar: "ضبط مجاني" },
  };
}

export function generateAudioInsurance(country?: Country): { claimNo: string; coveredEn: string; coveredAr: string; status: Paired } {
  const c = country ?? pick(COUNTRIES);
  const covered = int(1000, 9000);
  return {
    claimNo: `AC-${String(int(10000, 99999))}`,
    coveredEn: `${moneyFmt(covered)} ${c.currency}`, coveredAr: moneyAr(covered, c.currency),
    status: pick([{ en: "Paid", ar: "مدفوعة" }, { en: "Needs pre-auth", ar: "تحتاج موافقة مسبقة" }]),
  };
}

export function generateAudioWarranty(): { years: string; coverage: Paired } {
  return {
    years: `${pick([2, 3, 5])} yrs`,
    coverage: { en: "Parts + loss cover", ar: "قطع + تغطية فقدان" },
  };
}

export function generateAudioTradeIn(country?: Country): { oldModel: string; creditEn: string; creditAr: string } {
  const c = country ?? pick(COUNTRIES);
  const credit = int(300, 2500);
  return {
    oldModel: pick(["2019 BTE", "2021 RIC"]) as string,
    creditEn: `${moneyFmt(credit)} ${c.currency}`, creditAr: moneyAr(credit, c.currency),
  };
}

export function generateAudioRecall(): { date: string; reminder: Paired } {
  return {
    date: todayISO(int(30, 365)),
    reminder: { en: "Annual retest SMS", ar: "رسالة إعادة فحص سنوية" },
  };
}

export function generateAudioDirectBilling(): { insurer: string; status: Paired } {
  return {
    insurer: pick(["Tawuniya", "Bupa"]) as string,
    status: { en: "Billed direct", ar: "فوترة مباشرة" },
  };
}

export function generateAudioSecondOpinion(country?: Country): { clinic: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = pick([0, 100, 200]);
  return {
    clinic: pick(["Hear Center", "Sound Clinic"]) as string,
    feeEn: fee === 0 ? "Free" : `${moneyFmt(fee)} ${c.currency}`,
    feeAr: fee === 0 ? "مجاني" : moneyAr(fee, c.currency),
  };
}

export function generateAudioReview(): { clinic: string; stars: string } {
  return {
    clinic: pick(["Hear Center", "Sound Clinic"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}


// ============================================================ wave 43: barber
// Barbershop ops: cuts, beard, bookings. Paired EN ⇄ AR.
//

export function generateBarberFade(country?: Country): { grade: string; finish: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 120);
  return {
    grade: `No. ${pick([0, 1, 2, 3])}`,
    finish: pick([{ en: "Skin fade", ar: "تدريج صفر" }, { en: "Taper", ar: "تخفيف" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberBeard(country?: Country): { style: Paired; hotTowel: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(25, 100);
  return {
    style: pick([{ en: "Full shape-up", ar: "تهذيب كامل" }, { en: "Goatee sculpt", ar: "نحت سكسوكة" }]),
    hotTowel: { en: "Hot towel included", ar: "منشفة ساخنة مشمولة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberBooking(): { slot: string; barber: string; chair: string } {
  return {
    slot: `${todayISO(int(0, 7))} ${generateTime24()}`,
    barber: generatePerson().fullEn,
    chair: `Chair ${int(1, 8)}`,
  };
}

export function generateBarberKidsCut(country?: Country): { age: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(20, 70);
  return {
    age: `Under ${pick([8, 10, 12])}`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberHotTowel(): { oils: Paired; minutes: string } {
  return {
    oils: pick([{ en: "Eucalyptus", ar: "أوكالبتوس" }, { en: "Tea tree", ar: "شجرة الشاي" }]),
    minutes: `${pick([5, 10, 15])} min`,
  };
}

export function generateBarberHairWash(): { wash: Paired; massage: Paired } {
  return {
    wash: { en: "Herbal wash", ar: "غسيل بالأعشاب" },
    massage: pick([{ en: "Head massage 5 min", ar: "مساج رأس ٥ دقائق" }, { en: "No massage", ar: "بلا مساج" }]),
  };
}

export function generateBarberColor(country?: Country): { shade: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 250);
  return {
    shade: pick(["Jet black", "Dark brown"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberSmooth(country?: Country): { treatment: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(150, 600);
  return {
    treatment: pick(["Keratin", "Protein"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberHeadShave(country?: Country): { razor: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(30, 100);
  return {
    razor: { en: "Straight razor", ar: "موس حلاقة" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberLineup(country?: Country): { crisp: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 50);
  return {
    crisp: { en: "Edge-up + razor line", ar: "تحديد + خط موس" },
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberPackage(country?: Country): { cuts: string; validity: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(200, 700);
  return {
    cuts: `${pick([4, 6, 10])} cuts`,
    validity: `${pick([1, 2, 3])} months`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberMembership(): { tier: Paired; discount: string } {
  return {
    tier: pick([{ en: "Regular — 10%", ar: "منتظم — ١٠٪" }, { en: "VIP chair — 20%", ar: "كرسي VIP — ٢٠٪" }]),
    discount: `${pick([10, 20])}%`,
  };
}

export function generateBarberWalkin(): { wait: string; chairs: string } {
  return {
    wait: `${pick([0, 10, 25])} min`,
    chairs: `${pick([2, 4, 6])} chairs free`,
  };
}

export function generateBarberTools(): { clipper: string; sanitized: Paired } {
  return {
    clipper: pick(["Wahl Senior", "Andis Master"]) as string,
    sanitized: { en: "Barbicide jar", ar: "برطمان تعقيم" },
  };
}

export function generateBarberAftershave(country?: Country): { scent: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 180);
  return {
    scent: pick([{ en: "Sandalwood", ar: "صندل" }, { en: "Citrus ice", ar: "حمضيات مثلجة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateBarberGiftCard(country?: Country): { valueEn: string; valueAr: string; code: string } {
  const c = country ?? pick(COUNTRIES);
  const value = int(100, 500);
  return {
    valueEn: `${moneyFmt(value)} ${c.currency}`, valueAr: moneyAr(value, c.currency),
    code: `BRB-${String(int(10000, 99999))}`,
  };
}

export function generateBarberReview(): { barber: string; stars: string } {
  return {
    barber: `Barber ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

export function generateBarberInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(30, 400);
  return {
    items: `${pick([1, 2, 3])} services`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(0, 7)),
  };
}

export function generateBarberHomeService(country?: Country): { area: Paired; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(50, 150);
  return {
    area: pick([{ en: "Olaya", ar: "العليا" }, { en: "Malaz", ar: "الملز" }, { en: "Jeddah", ar: "جدة" }]),
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateBarberLoyalty(): { stamps: string; reward: Paired } {
  return {
    stamps: `${int(1, 7)}/8`,
    reward: { en: "Free cut", ar: "حلاقة مجانية" },
  };
}

// ============================================================ wave 43: driving school
// Driving instruction ops: lessons, tests, licences. Paired EN ⇄ AR.
//

export function generateDrivingLesson(country?: Country): { type: Paired; duration: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 200);
  return {
    type: pick([{ en: "Automatic", ar: "أوتوماتيك" }, { en: "Manual", ar: "عادي" }]),
    duration: "45 min",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDrivingPackage(country?: Country): { lessons: string; testFee: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1500, 4500);
  return {
    lessons: `${pick([10, 20, 30])}`,
    testFee: "Included",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDrivingInstructor(): { nameEn: string; nameAr: string; lang: Paired; car: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    lang: pick([{ en: "Arabic", ar: "عربية" }, { en: "English", ar: "إنجليزية" }, { en: "Urdu", ar: "أردو" }]),
    car: pick(["Yaris dual-control", "Corolla dual-control"]) as string,
  };
}

export function generateDrivingSimulator(): { hours: string; scenarios: string } {
  return {
    hours: `${pick([2, 4, 6])}h`,
    scenarios: pick(["Rain + night", "Highway merge"]) as string,
  };
}

export function generateDrivingExamSlot(): { date: string; center: string } {
  return {
    date: `${todayISO(int(7, 90))} ${generateTime24()}`,
    center: pick(["Dallah center", "Qiyadh track"]) as string,
  };
}

export function generateDrivingLicenseFee(country?: Country): { class: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(200, 800);
  return {
    class: pick(["Private", "Heavy", "Motorbike"]) as string,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateDrivingPickup(): { area: Paired; time: string } {
  return {
    area: pick([{ en: "Olaya", ar: "العليا" }, { en: "Malaz", ar: "الملز" }, { en: "Jeddah", ar: "جدة" }]),
    time: `${pick(["07:00", "16:00", "18:00"])}`,
  };
}

export function generateDrivingTheory(): { modules: string; score: string } {
  return {
    modules: `${pick([5, 8])} modules`,
    score: `${int(60, 100)}/100`,
  };
}

export function generateDrivingMockTest(): { mistakes: string; result: Paired } {
  const m = int(0, 8);
  return {
    mistakes: `${m}`,
    result: m <= 3 ? { en: "Pass", ar: "ناجح" } : { en: "Retake advised", ar: "يُنصح بإعادة" },
  };
}

export function generateDrivingCarModel(): { car: string; dual: Paired } {
  return {
    car: pick(["Yaris", "Corolla", "Elantra"]) as string,
    dual: { en: "Dual controls", ar: "دواسات مزدوجة" },
  };
}

export function generateDrivingNightLesson(country?: Country): { hours: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 250);
  return {
    hours: `${pick([1, 2])}h`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDrivingHighwayLesson(country?: Country): { km: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 300);
  return {
    km: `${pick([20, 40, 60])} km`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generateDrivingParkingDrill(): { type: Paired; attempts: string } {
  return {
    type: pick([{ en: "Parallel", ar: "موازٍ" }, { en: "Bay (reverse)", ar: "عمودي خلفي" }]),
    attempts: `${pick([2, 3, 5])} attempts`,
  };
}

export function generateDrivingRefund(country?: Country): { left: string; amountEn: string; amountAr: string } {
  const c = country ?? pick(COUNTRIES);
  const amount = int(100, 1500);
  return {
    left: `${pick([1, 3, 8])} lessons`,
    amountEn: `${moneyFmt(amount)} ${c.currency}`, amountAr: moneyAr(amount, c.currency),
  };
}

export function generateDrivingCertificate(): { hours: string; issued: string } {
  return {
    hours: `${pick([20, 30, 40])}h done`,
    issued: todayISO(int(-30, 0)),
  };
}

export function generateDrivingInsurance(country?: Country): { learner: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(300, 1200);
  return {
    learner: { en: "Learner cover", ar: "تغطية متدرب" },
    priceEn: `${moneyFmt(price)} ${c.currency}/yr`, priceAr: `${moneyAr(price, c.currency)}/سنة`,
  };
}

export function generateDrivingReview(): { instructor: string; stars: string } {
  return {
    instructor: `Capt. ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

export function generateDrivingInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(500, 4000);
  return {
    items: `${pick([1, 5, 12])} lessons`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 14)),
  };
}

export function generateDrivingRenewal(country?: Country): { years: string; feeEn: string; feeAr: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(200, 800);
  return {
    years: `${pick([2, 5, 10])} yrs`,
    feeEn: `${moneyFmt(fee)} ${c.currency}`, feeAr: moneyAr(fee, c.currency),
  };
}

export function generateDrivingLadiesBatch(country?: Country): { timing: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1800, 5000);
  return {
    timing: pick(["Morning batch", "Evening batch"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

// ============================================================ wave 43: phone repair
// Mobile repair ops: screens, batteries, data. Paired EN ⇄ AR.
//

export function generatePhoneRepairScreen(country?: Country): { model: string; quality: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(120, 900);
  return {
    model: pick(["iPhone 14", "Galaxy S24", "Pixel 8"]) as string,
    quality: pick([{ en: "Original", ar: "أصلية" }, { en: "OLED copy", ar: "أوليد مقلدة" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairBattery(country?: Country): { model: string; health: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(80, 350);
  return {
    model: pick(["iPhone 13", "Galaxy A54"]) as string,
    health: `${int(70, 88)}% → 100%`,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairWater(): { level: string; days: string } {
  return {
    level: pick(["Splash", "Submerged"]) as string,
    days: `${pick([1, 2, 3])} days ultrasonic`,
  };
}

export function generatePhoneRepairBack(country?: Country): { model: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(90, 450);
  return {
    model: pick(["iPhone 14", "Galaxy S23"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairCamera(country?: Country): { lens: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(100, 600);
  return {
    lens: pick(["Main 48MP", "Ultra-wide"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairCharging(country?: Country): { fault: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(60, 300);
  return {
    fault: pick([{ en: "Port + cable", ar: "منفذ + كيبل" }, { en: "IC reball", ar: "إعادة لحام IC" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairData(): { gb: string; success: Paired } {
  return {
    gb: `${pick([32, 128, 256])}GB`,
    success: { en: "No cure no pay", ar: "لا دفع بلا نتيجة" },
  };
}

export function generatePhoneRepairDiagnostic(): { free: Paired; minutes: string } {
  return {
    free: { en: "Free check", ar: "فحص مجاني" },
    minutes: `${pick([10, 20, 30])} min`,
  };
}

export function generatePhoneRepairWarranty(): { days: string; coverage: Paired } {
  return {
    days: `${pick([30, 90, 180])} days`,
    coverage: { en: "Parts + labour", ar: "قطع + شغل" },
  };
}

export function generatePhoneRepairTicket(): { ticketNo: string; device: string; status: Paired } {
  return {
    ticketNo: `PR-${String(int(10000, 99999))}`,
    device: pick(["iPhone 14", "Galaxy S24"]) as string,
    status: pick([{ en: "Diagnosing", ar: "قيد التشخيص" }, { en: "Ready", ar: "جاهز" }, { en: "Waiting parts", ar: "بانتظار القطع" }]),
  };
}

export function generatePhoneRepairLoaner(country?: Country): { model: string; depositEn: string; depositAr: string } {
  const c = country ?? pick(COUNTRIES);
  const dep = int(200, 800);
  return {
    model: "Loaner A-series",
    depositEn: `${moneyFmt(dep)} ${c.currency} (refundable)`, depositAr: `${moneyAr(dep, c.currency)} (مسترد)`,
  };
}

export function generatePhoneRepairPickup(): { courier: Paired; eta: string } {
  return {
    courier: { en: "Doorstep pickup", ar: "استلام من الباب" },
    eta: `${pick([2, 4, 24])}h`,
  };
}

export function generatePhoneRepairQuote(country?: Country): { issue: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 800);
  return {
    issue: pick(["Cracked screen", "Dead battery", "No power"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(80, 1200);
  return {
    items: `${pick([1, 2, 4])} repairs`,
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(0, 7)),
  };
}

export function generatePhoneRepairTradeIn(country?: Country): { oldModel: string; creditEn: string; creditAr: string } {
  const c = country ?? pick(COUNTRIES);
  const credit = int(200, 2500);
  return {
    oldModel: pick(["iPhone 12", "Galaxy S22"]) as string,
    creditEn: `${moneyFmt(credit)} ${c.currency}`, creditAr: moneyAr(credit, c.currency),
  };
}

export function generatePhoneRepairUnlock(country?: Country): { carrier: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(50, 200);
  return {
    carrier: pick(["STC", "Mobily", "Zain"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairGuard(country?: Country): { type: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(15, 80);
  return {
    type: pick(["Ceramic", "Privacy", "Clear"]) as string,
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairBundle(country?: Country): { bundle: string; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(40, 150);
  return {
    bundle: "Guard + case fitted",
    priceEn: `${moneyFmt(price)} ${c.currency}`, priceAr: moneyAr(price, c.currency),
  };
}

export function generatePhoneRepairExpress(): { minutes: string; surcharge: string } {
  return {
    minutes: `${pick([30, 45, 60])} min`,
    surcharge: `+${pick([25, 50])}%`,
  };
}

export function generatePhoneRepairReview(): { tech: string; stars: string } {
  return {
    tech: `Tech ${"ABCDE"[int(0, 4)]}${int(1, 9)}`,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

// ============================================================ wave 43: daycare
// Nursery ops: fees, meals, naps, pickups. Paired EN ⇄ AR.
//

export function generateDaycareFees(country?: Country): { age: Paired; priceEn: string; priceAr: string } {
  const c = country ?? pick(COUNTRIES);
  const price = int(1200, 4500);
  return {
    age: pick([{ en: "0–2 yrs", ar: "٠–٢ سنوات" }, { en: "2–4 yrs", ar: "٢–٤ سنوات" }]),
    priceEn: `${moneyFmt(price)} ${c.currency}/mo`, priceAr: `${moneyAr(price, c.currency)}/شهرياً`,
  };
}

export function generateDaycareTour(): { slot: string; rooms: string } {
  return {
    slot: `${todayISO(int(1, 14))} 10:00`,
    rooms: `${pick([2, 4, 6])} rooms`,
  };
}

export function generateDaycareNaps(): { hours: string; cots: string } {
  return {
    hours: `${pick([1, 2])}h`,
    cots: `${pick([6, 12, 20])} cots`,
  };
}

export function generateDaycareMeals(): { meals: Paired; allergy: Paired } {
  return {
    meals: { en: "Breakfast + lunch + snack", ar: "فطور + غداء + وجبة خفيفة" },
    allergy: { en: "Nut-free kitchen", ar: "مطبخ خالٍ من المكسرات" },
  };
}

export function generateDaycareRatio(): { staff: string; kids: string } {
  return {
    staff: `${pick([2, 3, 4])} staff`,
    kids: `${pick([8, 12, 16])} kids`,
  };
}

export function generateDaycarePickupAuth(): { names: string; ids: string } {
  return {
    names: "2 authorised",
    ids: "ID checked at gate",
  };
}

export function generateDaycareVaccines(): { card: Paired; due: string } {
  return {
    card: { en: "Vaccine card on file", ar: "بطاقة التطعيم محفوظة" },
    due: todayISO(int(7, 120)),
  };
}

export function generateDaycareIncident(): { type: Paired; severity: Paired; action: Paired } {
  return {
    type: pick([{ en: "Scrape", ar: "خدش" }, { en: "Bite", ar: "عضة" }]),
    severity: { en: "Minor", ar: "طفيفة" },
    action: { en: "Parents called + logged", ar: "اتصال بالأهل + توثيق" },
  };
}

export function generateDaycareActivity(): { activity: Paired; minutes: string } {
  return {
    activity: pick([{ en: "Sensory play", ar: "لعب حسي" }, { en: "Story circle", ar: "حلقة قصة" }]),
    minutes: `${pick([20, 30, 45])} min`,
  };
}

export function generateDaycarePotty(): { stage: string; note: Paired } {
  return {
    stage: pick(["Stage 1", "Stage 2", "Done"]) as string,
    note: { en: "Chart shared daily", ar: "جدول يُشارك يوميًا" },
  };
}

export function generateDaycareWaitlist(): { position: string; eta: string } {
  return {
    position: `#${pick([1, 3, 8])}`,
    eta: todayISO(int(14, 180)),
  };
}

export function generateDaycareSibling(): { discount: string } {
  return {
    discount: `${pick([5, 10, 15])}%`,
  };
}

export function generateDaycareCam(): { access: Paired; hours: string } {
  return {
    access: { en: "Live cots cam", ar: "كاميرا مباشرة" },
    hours: "07:00–18:00",
  };
}

export function generateDaycareReport(): { summary: string; date: string } {
  return {
    summary: pick(["Ate well + napped 1h", "2 bottles + play"]) as string,
    date: todayISO(int(-7, 0)),
  };
}

export function generateDaycareHoliday(): { dates: string; open: Paired } {
  return {
    dates: pick(["Eid week", "National Day"]) as string,
    open: { en: "Closed", ar: "مغلق" },
  };
}

export function generateDaycareLateFee(country?: Country): { per15En: string; per15Ar: string } {
  const c = country ?? pick(COUNTRIES);
  const fee = int(20, 60);
  return {
    per15En: `${moneyFmt(fee)} ${c.currency}/15min`, per15Ar: `${moneyAr(fee, c.currency)}/١٥ دقيقة`,
  };
}

export function generateDaycareEnrollment(country?: Country): { startDate: string; depositEn: string; depositAr: string } {
  const c = country ?? pick(COUNTRIES);
  const dep = int(500, 2000);
  return {
    startDate: todayISO(int(7, 90)),
    depositEn: `${moneyFmt(dep)} ${c.currency}`, depositAr: moneyAr(dep, c.currency),
  };
}

export function generateDaycareTeacher(): { nameEn: string; nameAr: string; class: string } {
  const p = generatePerson();
  return {
    nameEn: p.fullEn, nameAr: p.fullAr,
    class: pick(["Butterflies", "Falcons"]) as string,
  };
}

export function generateDaycareReview(): { center: string; stars: string } {
  return {
    center: pick(["Little Steps", "Bright Stars"]) as string,
    stars: `${(3 + R() * 2).toFixed(1)}/5`,
  };
}

export function generateDaycareInvoice(country?: Country): { items: string; totalEn: string; totalAr: string; payBy: string } {
  const c = country ?? pick(COUNTRIES);
  const total = int(1200, 5000);
  return {
    items: "Monthly fees",
    totalEn: `${moneyFmt(total)} ${c.currency}`, totalAr: moneyAr(total, c.currency),
    payBy: todayISO(int(1, 10)),
  };
}

