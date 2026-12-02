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
];
export function generateSearchPlaceholder(): Paired {
  return pick(SEARCH_PLACEHOLDERS);
}

const CONFIRM_ACTIONS: Paired[] = [
  { en: "log out", ar: "تسجيل الخروج" },
  { en: "delete your account", ar: "حذف حسابك" },
  { en: "cancel this order", ar: "إلغاء هذا الطلب" },
  { en: "reset your password", ar: "إعادة تعيين كلمة المرور" },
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
];
export function generateHairColor(): Paired {
  return pick(HAIR_COLORS);
}

const EYE_COLORS: Paired[] = [
  { en: "Brown", ar: "بني" }, { en: "Dark brown", ar: "بني داكن" },
  { en: "Black", ar: "أسود" }, { en: "Hazel", ar: "عسلي" },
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
];
const TRAINING_PROVIDERS: Paired[] = [
  { en: "New Horizons", ar: "نيو هورايزن" },
  { en: "Al Khaleej Training", ar: "الخليج للتدريب" },
  { en: "SCTAE Academy", ar: "أكاديمية SCTAE" },
  { en: "Knowledge Hub", ar: "مركز المعرفة" },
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
  ]);
}

export function generateGiftMessage(): Paired {
  return pick([
    { en: "Happy birthday! Enjoy!", ar: "عيد ميلاد سعيد! استمتع!" },
    { en: "Congratulations!", ar: "مبارك!" },
    { en: "With love.", ar: "مع الحب." },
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
