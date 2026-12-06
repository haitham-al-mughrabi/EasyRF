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

export function toRobotVars(rows: { key: string; en: string; ar: string }[], mode: LocaleMode, sep = " / "): string {
  return rows
    .map((r) => {
      const v = mode === "ar" ? r.ar : mode === "pair" ? `${r.en}${sep}${r.ar}` : r.en;
      return `\${${r.key}}    ${v}`;
    })
    .join("\n");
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
  USD: 840, EUR: 978, GBP: 826, JPY: 392, INR: 356, PKR: 586, PHP: 608,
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
