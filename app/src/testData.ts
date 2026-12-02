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
    ],
  },
  {
    en: "Kuwait", ar: "الكويت", code: "KW", alpha3: "KWT", phone: "+965", currency: "KWD", timezone: "Asia/Kuwait",
    natM: { en: "Kuwaiti", ar: "كويتي" }, natF: { en: "Kuwaiti", ar: "كويتية" },
    cities: [
      { en: "Kuwait City", ar: "مدينة الكويت", lat: 29.3759, lng: 47.9774 },
      { en: "Hawalli", ar: "حولي", lat: 29.3219, lng: 48.0279 },
      { en: "Ahmadi", ar: "الأحمدي", lat: 29.0769, lng: 48.0839 },
    ],
  },
  {
    en: "Qatar", ar: "قطر", code: "QA", alpha3: "QAT", phone: "+974", currency: "QAR", timezone: "Asia/Qatar",
    natM: { en: "Qatari", ar: "قطري" }, natF: { en: "Qatari", ar: "قطرية" },
    cities: [
      { en: "Doha", ar: "الدوحة", lat: 25.2854, lng: 51.531 },
      { en: "Al Rayyan", ar: "الريان", lat: 25.2528, lng: 51.434 },
      { en: "Al Wakrah", ar: "الوكرة", lat: 25.1718, lng: 51.614 },
    ],
  },
  {
    en: "Bahrain", ar: "البحرين", code: "BH", alpha3: "BHR", phone: "+973", currency: "BHD", timezone: "Asia/Bahrain",
    natM: { en: "Bahraini", ar: "بحريني" }, natF: { en: "Bahraini", ar: "بحرينية" },
    cities: [
      { en: "Manama", ar: "المنامة", lat: 26.2235, lng: 50.5876 },
      { en: "Riffa", ar: "الرفاع", lat: 26.13, lng: 50.555 },
      { en: "Muharraq", ar: "المحرق", lat: 26.25, lng: 50.6167 },
    ],
  },
  {
    en: "Oman", ar: "عُمان", code: "OM", alpha3: "OMN", phone: "+968", currency: "OMR", timezone: "Asia/Muscat",
    natM: { en: "Omani", ar: "عُماني" }, natF: { en: "Omani", ar: "عُمانية" },
    cities: [
      { en: "Muscat", ar: "مسقط", lat: 23.588, lng: 58.3829 },
      { en: "Salalah", ar: "صلالة", lat: 17.0151, lng: 54.0924 },
      { en: "Sohar", ar: "صحار", lat: 24.3464, lng: 56.7071 },
    ],
  },
  {
    en: "Tunisia", ar: "تونس", code: "TN", alpha3: "TUN", phone: "+216", currency: "TND", timezone: "Africa/Tunis",
    natM: { en: "Tunisian", ar: "تونسي" }, natF: { en: "Tunisian", ar: "تونسية" },
    cities: [
      { en: "Tunis", ar: "تونس", lat: 36.8065, lng: 10.1815 },
      { en: "Sfax", ar: "صفاقس", lat: 34.7478, lng: 10.766 },
      { en: "Sousse", ar: "سوسة", lat: 35.8256, lng: 10.6412 },
    ],
  },
  {
    en: "Algeria", ar: "الجزائر", code: "DZ", alpha3: "DZA", phone: "+213", currency: "DZD", timezone: "Africa/Algiers",
    natM: { en: "Algerian", ar: "جزائري" }, natF: { en: "Algerian", ar: "جزائرية" },
    cities: [
      { en: "Algiers", ar: "الجزائر", lat: 36.7538, lng: 3.0588 },
      { en: "Oran", ar: "وهران", lat: 35.6969, lng: -0.6331 },
      { en: "Constantine", ar: "قسنطينة", lat: 36.365, lng: 6.6147 },
    ],
  },
  {
    en: "Lebanon", ar: "لبنان", code: "LB", alpha3: "LBN", phone: "+961", currency: "LBP", timezone: "Asia/Beirut",
    natM: { en: "Lebanese", ar: "لبناني" }, natF: { en: "Lebanese", ar: "لبنانية" },
    cities: [
      { en: "Beirut", ar: "بيروت", lat: 33.8938, lng: 35.5018 },
      { en: "Tripoli", ar: "طرابلس", lat: 34.4346, lng: 35.8362 },
      { en: "Sidon", ar: "صيدا", lat: 33.5615, lng: 35.3758 },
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
];

const EMAIL_DOMAINS = ["example.com", "example.org", "test.mail", "mail.test", "demo.test"];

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
export function toArabicDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}
export function toWesternDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

function arabicCurrency(code: string): string {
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

const WORDS_EN = ["booking", "invoice", "payment", "session", "portal", "report", "audit", "order", "profile", "checkout", "refund", "shipment", "ticket", "coupon", "wallet"];
const WORDS_AR = ["حجز", "فاتورة", "دفع", "جلسة", "بوابة", "تقرير", "تدقيق", "طلب", "ملف", "سداد", "استرداد", "شحنة", "تذكرة", "قسيمة", "محفظة"];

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

const DOMAIN_TLDS = ["com", "com.sa", "sa", "eg", "com.eg", "ae", "net", "io", "test"];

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

/** 17-char VIN (no I, O, Q per ISO 3779). */
export function generateVin(): string {
  const chars = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
  return Array.from({ length: 17 }, () => chars[int(0, chars.length - 1)]).join("");
}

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
];
export function generateColor(): { name: Paired; hex: string } {
  return pick(COLORS);
}

const FILE_EXTS = ["pdf", "png", "jpg", "xlsx", "csv", "docx", "zip", "txt"];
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
];
export function generateStore(): Paired {
  return pick(STORES);
}

const SHIFTS: Paired[] = [
  { en: "Morning", ar: "صباحية" },
  { en: "Evening", ar: "مسائية" },
  { en: "Night", ar: "ليلية" },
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
];
export function generateShippingMethod(): Paired {
  return pick(SHIPPING_METHODS);
}

const RETURN_REASONS: Paired[] = [
  { en: "Damaged", ar: "تالف" },
  { en: "Wrong item", ar: "الصنف غير صحيح" },
  { en: "Changed mind", ar: "تغيير الرأي" },
  { en: "Late delivery", ar: "تأخر التوصيل" },
];
export function generateReturnReason(): Paired {
  return pick(RETURN_REASONS);
}

const LOYALTY_TIERS: Paired[] = [
  { en: "Silver", ar: "فضية" },
  { en: "Gold", ar: "ذهبية" },
  { en: "Platinum", ar: "بلاتينية" },
];
export function generateLoyaltyTier(): Paired {
  return pick(LOYALTY_TIERS);
}
