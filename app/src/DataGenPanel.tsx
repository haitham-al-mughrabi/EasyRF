import { useMemo, useState } from "react";
import { useT } from "./i18n";
import { copyFallback } from "./dialog";
import {
  CARD_BRANDS,
  COUNTRIES,
  formatDate,
  formatHijri,
  generateAddressLabel,
  generateAddressMultiline,
  generateAddressShort,
  generateAge,
  generateAgeGroup,
  generateAlphaNumeric,
  generateApartment,
  generateApiKey,
  generateAppointmentSms,
  generateAccountNo,
  generateArDecimal,
  generateAwb,
  generateBank,
  generateBase64Token,
  generateBio,
  generateBirthdateHijri,
  generateBlood,
  generateBool,
  generateBuildNo,
  generateBusinessHours,
  generateCardExpiry,
  generateCardNumber,
  generateCardholder,
  generateChannel,
  generateColor,
  generateCommercialReg,
  generateConsent,
  generateContract,
  generateCoordinates,
  generateCoupon,
  generateCurrency,
  generateCvv,
  generateDateRange,
  generateDateTime,
  generateDecimal,
  generateDeleteConfirm,
  generateDeliveryNo,
  generateDepartment,
  generateDistrict,
  generateDrivingLicense,
  generateDuration,
  generateEan13,
  generateEmail,
  generateEmailAlias,
  generateEmergencyContact,
  generateEmployeeId,
  generateEmptyState,
  generateError,
  generateEven,
  generateExchangeRate,
  generateExpiryCountdown,
  generateFax,
  generateFieldLabels,
  generateFileName,
  generateFlight,
  generateFloor,
  generateFloorAr,
  generateFraction,
  generateGenderLabel,
  generateGeoJson,
  generateGiftCard,
  generateGreeting,
  generateHeight,
  generateHeightImperial,
  generateHex,
  generateHijriMonth,
  generateIban,
  generateIdValidity,
  generateImei,
  generateInitials,
  generateInt,
  generateInvoiceNo,
  generateInvoiceType,
  generateIpv4,
  generateIpv6,
  generateIsbn13,
  generateJobDesc,
  generateKunya,
  generateLandline,
  generateLicensePlate,
  generateLinkedIn,
  generateLocalizedPercent,
  generateLoyaltyPoints,
  generateLoyaltyTier,
  generateMac,
  generateMaintenance,
  generateMapsLink,
  generateMarital,
  generateMonth,
  generateMultipleOf,
  generateNameWithTitle,
  generateNationalId,
  generateNationality,
  generateNegativeInt,
  generateNumberWord,
  generateOdd,
  generateOrderNo,
  generateOrderSms,
  generateOrdinal,
  generateOtp,
  generateOtpSms,
  generatePackageId,
  generatePageTitle,
  generateParagraph,
  generatePassport,
  generatePassword,
  generatePaymentMethod,
  generatePercent,
  generatePhone,
  generatePhoneExt,
  generatePin,
  generatePlace,
  generatePlan,
  generatePlusEmail,
  generatePoBox,
  generatePort,
  generatePreferredLang,
  generateProduct,
  generateProductDesc,
  generateProfile,
  generatePurchaseOrder,
  generateQuarter,
  generateQuoteNo,
  generateRating,
  generateReceipt,
  generateRefundId,
  generateRegion,
  generateReorderLevel,
  generateReturnReason,
  generateReview,
  generateRoman,
  generateRouting,
  generateSalary,
  generateSeason,
  generateSemver,
  generateSentence,
  generateSerial,
  generateShift,
  generateShippingMethod,
  generateSla,
  generateSlug,
  generateStatus,
  generateStockQty,
  generateStore,
  generateSwift,
  generateTelegram,
  generateTime12,
  generateTime24,
  generateTimeRange,
  generateTimestamp,
  generateTitle,
  generateToast,
  generateToken,
  generateTollFree,
  generateTracking,
  generateTzOffset,
  generateUnified,
  generateUpc,
  generateUsername,
  generateUuid,
  generateVatNumber,
  generateVin,
  generateWebsite,
  generateWeekday,
  generateWeekNumber,
  generateWeight,
  generateWeightLbs,
  generateWhatsApp,
  generateWords,
  generateWorkEmail,
  generatePerson,
  generateYesNo,
  generateZatcaQr,
  profileRows,
  rand,
  randomBirthdateISO,
  randomFutureISO,
  randomPastISO,
  setSeed,
  toArabicDigits,
  toRobotVars,
  todayISO,
  type ExportFormat,
  type Gender,
  type LocaleMode,
} from "./testData";

// Dock panel UI. Every row is built from a single paired record so the
// Arabic column can never drift from the English one (Ahmad ↔ أحمد,
// Riyadh ↔ الرياض, … — never Ahmad ↔ مايكل).

type Cat =
  | "profile" | "person" | "location" | "contact"
  | "numbers" | "strings" | "dates" | "text" | "business";

const CATS: Cat[] = [
  "profile", "person", "location", "contact",
  "numbers", "strings", "dates", "text", "business",
];

type Row = { key: string; labelKey: string; en: string; ar: string };

function displayValue(r: Row, mode: LocaleMode, sep = " / "): string {
  if (mode === "en") return r.en;
  if (mode === "ar") return r.ar;
  return r.en === r.ar ? r.en : `${r.en}${sep}${r.ar}`;
}

function camel(key: string): string {
  return key.toLowerCase().replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

export default function DataGenPanel({ onInsert }: { onInsert: (text: string) => void }) {
  const { t } = useT();
  const [cat, setCat] = useState<Cat>("profile");
  const [mode, setMode] = useState<LocaleMode>("pair");
  const [gender, setGender] = useState<Gender | "any">("any");
  const [country, setCountry] = useState<string>("ALL");
  const [count, setCount] = useState(5);
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState("");
  const [format, setFormat] = useState<ExportFormat>("plain");
  const [cardBrand, setCardBrand] = useState<string>("ALL");
  const [intMin, setIntMin] = useState(1);
  const [intMax, setIntMax] = useState(1000);
  const [decimals, setDecimals] = useState(2);
  const [strLen, setStrLen] = useState(10);
  const [dateFormat, setDateFormat] = useState<"iso" | "dmy" | "robot" | "stamp">("iso");
  const [sentences, setSentences] = useState(3);
  const [wordCount, setWordCount] = useState(6);
  // Wave-3 options.
  const [seedNum, setSeedNum] = useState(20261202);
  const [seedLocked, setSeedLocked] = useState(false);
  const [pairSep, setPairSep] = useState(" / ");
  const [robotHeader, setRobotHeader] = useState(true);
  const [otpLen, setOtpLen] = useState<4 | 6 | 8>(6);
  const [pwLen, setPwLen] = useState(12);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [ageMin, setAgeMin] = useState(18);
  const [ageMax, setAgeMax] = useState(65);
  const [multBase, setMultBase] = useState(7);
  const [vatRate, setVatRate] = useState(15);

  const countryObj = country === "ALL" ? undefined : COUNTRIES.find((c) => c.code === country);
  const dv = (r: Row) => displayValue(r, mode, pairSep);

  const rows: Row[] = useMemo(() => {
    void nonce;
    // Reproducibility contract: locked seed → identical dataset every time.
    setSeed(seedLocked ? seedNum : null);
    const n = Math.max(1, Math.min(20, count || 1));
    const cc = country === "ALL" ? undefined : country;
    const g = gender;
    const out: Row[] = [];
    if (cat === "profile") {
      for (let i = 0; i < n; i++) {
        const p = generateProfile(cc, g);
        for (const r of profileRows(p)) {
          out.push({ key: `${p.id}.${r.key}`, labelKey: `datagen.f.${camel(r.key)}`, en: r.en, ar: r.ar });
        }
      }
    } else if (cat === "person") {
      for (let i = 0; i < n; i++) {
        const p = generatePerson(g);
        const title = generateTitle(p.gender);
        const named = generateNameWithTitle(title, p.fullEn, p.fullAr);
        const ini = generateInitials(p.first.en, p.last.en, p.first.ar, p.last.ar);
        const kun = generateKunya(p.first.en, p.first.ar, p.gender);
        const mar = generateMarital(p.gender);
        const bl = generateBlood();
        out.push({ key: `fn-${i}-${p.id}`, labelKey: "datagen.f.fullName", en: p.fullEn, ar: p.fullAr });
        out.push({ key: `ti-${i}-${p.id}`, labelKey: "datagen.f.title", en: title.en, ar: title.ar });
        out.push({ key: `nt-${i}-${p.id}`, labelKey: "datagen.f.nameWithTitle", en: named.en, ar: named.ar });
        out.push({ key: `ku-${i}-${p.id}`, labelKey: "datagen.f.kunya", en: kun.en, ar: kun.ar });
        out.push({ key: `fi-${i}-${p.id}`, labelKey: "datagen.f.firstName", en: p.first.en, ar: p.first.ar });
        out.push({ key: `la-${i}-${p.id}`, labelKey: "datagen.f.lastName", en: p.last.en, ar: p.last.ar });
        out.push({ key: `in-${i}-${p.id}`, labelKey: "datagen.f.initials", en: ini.en, ar: ini.ar });
        out.push({ key: `bl-${i}-${p.id}`, labelKey: "datagen.f.blood", en: bl, ar: bl });
        out.push({ key: `ma-${i}-${p.id}`, labelKey: "datagen.f.marital", en: mar.en, ar: mar.ar });
        const h = generateHeight(p.gender);
        const w = generateWeight(p.gender);
        const himp = generateHeightImperial(h);
        const wlbs = generateWeightLbs(w);
        const bpr = generateProfile(cc, g);
        const bio = generateBio(bpr.person, bpr.place, bpr.job, bpr.birthdate);
        const ec = generateEmergencyContact(countryObj);
        const plng = generatePreferredLang();
        const chn = generateChannel();
        out.push({ key: `hh-${i}-${p.id}`, labelKey: "datagen.f.height", en: `${h} cm`, ar: `${toArabicDigits(h)} سم` });
        out.push({ key: `hi-${i}-${p.id}`, labelKey: "datagen.f.heightImperial", en: himp.en, ar: himp.ar });
        out.push({ key: `ww-${i}-${p.id}`, labelKey: "datagen.f.weight", en: `${w} kg`, ar: `${toArabicDigits(w)} كغ` });
        out.push({ key: `wl-${i}-${p.id}`, labelKey: "datagen.f.weightLbs", en: wlbs.en, ar: wlbs.ar });
        out.push({ key: `bio-${i}-${p.id}`, labelKey: "datagen.f.bio", en: bio.en, ar: bio.ar });
        out.push({ key: `ecn-${i}-${p.id}`, labelKey: "datagen.f.emergencyName", en: ec.name.en, ar: ec.name.ar });
        out.push({ key: `ecr-${i}-${p.id}`, labelKey: "datagen.f.emergencyRelation", en: ec.relation.en, ar: ec.relation.ar });
        out.push({ key: `ecp-${i}-${p.id}`, labelKey: "datagen.f.emergencyPhone", en: ec.phone, ar: ec.phoneAr });
        out.push({ key: `gl-${i}-${p.id}`, labelKey: "datagen.f.genderLabel", en: generateGenderLabel(p.gender).en, ar: generateGenderLabel(p.gender).ar });
        out.push({ key: `pl2-${i}-${p.id}`, labelKey: "datagen.f.preferredLang", en: plng.en, ar: plng.ar });
        out.push({ key: `ch-${i}-${p.id}`, labelKey: "datagen.f.channel", en: chn.en, ar: chn.ar });
      }
    } else if (cat === "location") {
      for (let i = 0; i < n; i++) {
        const pl = generatePlace(cc);
        const nat = generateNationality(pl.country, pickGender(g));
        const co = generateCoordinates(pl.city);
        const dist = generateDistrict();
        const fl = generateFloor();
        const apt = generateApartment();
        const reg = generateRegion(pl.country);
        const as = generateAddressShort(pl);
        const am = generateAddressMultiline(pl);
        out.push({ key: `c-${pl.id}`, labelKey: "datagen.f.country", en: `${pl.country.en} (${pl.country.code})`, ar: `${pl.country.ar} (${pl.country.code})` });
        out.push({ key: `a3-${pl.id}`, labelKey: "datagen.f.alpha3", en: pl.country.alpha3, ar: pl.country.alpha3 });
        out.push({ key: `dc-${pl.id}`, labelKey: "datagen.f.dialCode", en: pl.country.phone, ar: toArabicDigits(pl.country.phone) });
        out.push({ key: `na-${pl.id}`, labelKey: "datagen.f.nationality", en: nat.en, ar: nat.ar });
        out.push({ key: `ci-${pl.id}`, labelKey: "datagen.f.city", en: pl.city.en, ar: pl.city.ar });
        out.push({ key: `di-${pl.id}`, labelKey: "datagen.f.district", en: dist.en, ar: dist.ar });
        out.push({ key: `rg-${pl.id}`, labelKey: "datagen.f.region", en: reg.en, ar: reg.ar });
        out.push({ key: `ad-${pl.id}`, labelKey: "datagen.f.address", en: pl.addressEn, ar: pl.addressAr });
        out.push({ key: `as-${pl.id}`, labelKey: "datagen.f.addressShort", en: as.en, ar: as.ar });
        out.push({ key: `am-${pl.id}`, labelKey: "datagen.f.addressMultiline", en: am.en, ar: am.ar });
        out.push({ key: `fl-${pl.id}`, labelKey: "datagen.f.floor", en: `Floor ${fl}, Apt ${apt}`, ar: `الدور ${generateFloorAr(fl)}، شقة ${toArabicDigits(apt)}` });
        out.push({ key: `po-${pl.id}`, labelKey: "datagen.f.postal", en: pl.postal, ar: toArabicDigits(pl.postal) });
        out.push({ key: `la-${pl.id}`, labelKey: "datagen.f.latitude", en: co.lat, ar: toArabicDigits(co.lat) });
        out.push({ key: `lo-${pl.id}`, labelKey: "datagen.f.longitude", en: co.lng, ar: toArabicDigits(co.lng) });
        out.push({ key: `mp-${pl.id}`, labelKey: "datagen.f.mapsLink", en: generateMapsLink(co.lat, co.lng), ar: generateMapsLink(co.lat, co.lng) });
        out.push({ key: `gj-${pl.id}`, labelKey: "datagen.f.geoJson", en: generateGeoJson(co.lat, co.lng), ar: generateGeoJson(co.lat, co.lng) });
        out.push({ key: `tz-${pl.id}`, labelKey: "datagen.f.timezone", en: pl.country.timezone, ar: pl.country.timezone });
        out.push({ key: `tzo-${pl.id}`, labelKey: "datagen.f.tzOffset", en: `UTC${generateTzOffset(pl.country.timezone)}`, ar: `UTC${toArabicDigits(generateTzOffset(pl.country.timezone))}` });
      }
    } else if (cat === "contact") {
      for (let i = 0; i < n; i++) {
        const p = generateProfile(cc, g);
        const land = generateLandline(p.place.country);
        const site = generateWebsite(p.company.en);
        const dom = site.replace(/^https:\/\/www\./, "").split("/")[0];
        const li = generateLinkedIn(p.username);
        const pb = generatePoBox(p.place.city);
        const wa = generateWhatsApp(p.phone);
        const tg = generateTelegram(p.username);
        const work = generateWorkEmail(p.person.first.en, p.person.last.en, p.company.en);
        const uni = generateUnified();
        const tf = generateTollFree();
        const fx = generateFax(p.place.country);
        const pex = generatePhoneExt(p.phone);
        const pem = generatePlusEmail(p.email);
        out.push({ key: `e-${p.id}`, labelKey: "datagen.f.email", en: p.email, ar: p.email });
        out.push({ key: `pe-${p.id}`, labelKey: "datagen.f.plusEmail", en: pem, ar: pem });
        out.push({ key: `we-${p.id}`, labelKey: "datagen.f.workEmail", en: work, ar: work });
        out.push({ key: `u-${p.id}`, labelKey: "datagen.f.username", en: p.username, ar: p.username });
        out.push({ key: `m-${p.id}`, labelKey: "datagen.f.phone", en: p.phone, ar: toArabicDigits(p.phone) });
        out.push({ key: `px-${p.id}`, labelKey: "datagen.f.phoneExt", en: pex.en, ar: pex.ar });
        out.push({ key: `l-${p.id}`, labelKey: "datagen.f.landline", en: land, ar: toArabicDigits(land) });
        out.push({ key: `fx-${p.id}`, labelKey: "datagen.f.fax", en: fx, ar: toArabicDigits(fx) });
        out.push({ key: `uni-${p.id}`, labelKey: "datagen.f.unified", en: uni, ar: toArabicDigits(uni) });
        out.push({ key: `tf-${p.id}`, labelKey: "datagen.f.tollFree", en: tf, ar: toArabicDigits(tf) });
        out.push({ key: `wa-${p.id}`, labelKey: "datagen.f.whatsapp", en: wa, ar: wa });
        out.push({ key: `tg-${p.id}`, labelKey: "datagen.f.telegram", en: tg, ar: tg });
        out.push({ key: `w-${p.id}`, labelKey: "datagen.f.website", en: site, ar: site });
        out.push({ key: `d-${p.id}`, labelKey: "datagen.f.domain", en: dom, ar: dom });
        out.push({ key: `li-${p.id}`, labelKey: "datagen.f.linkedin", en: li, ar: li });
        out.push({ key: `pb-${p.id}`, labelKey: "datagen.f.pobox", en: pb.en, ar: pb.ar });
      }
    } else if (cat === "numbers") {
      for (let i = 0; i < n; i++) {
        const lo = Math.min(intMin, intMax);
        const hi = Math.max(intMin, intMax);
        const iv = generateInt(lo, hi);
        const dec = generateDecimal(lo, hi, Math.max(0, Math.min(6, decimals)));
        const pct = generatePercent(1);
        const cur = generateCurrency(10000, countryObj);
        const nidV = generateNationalId(cc);
        const p = generatePerson(g);
        const ph = generatePhone(generatePlace(cc).country);
        const pin = generatePin(4);
        const cvv = generateCvv();
        const port = generatePort();
        const ord = generateOrdinal(20);
        const rate = generateRating();
        const neg = generateNegativeInt();
        const nw = generateNumberWord(20);
        const bl = generateBool();
        const ev = generateEven(lo, hi);
        const od = generateOdd(lo, hi);
        const mult = generateMultipleOf(Math.max(1, multBase || 1));
        const ard = generateArDecimal(lo, Math.max(lo + 1, hi), Math.max(0, Math.min(3, decimals)));
        const fr = generateFraction(12);
        const rom = generateRoman(39);
        const lpct = generateLocalizedPercent(1);
        const ano = generateAccountNo();
        const ch = generateCardholder(p.first.en, p.last.en);
        void p;
        out.push({ key: `int-${i}`, labelKey: "datagen.f.int", en: iv, ar: toArabicDigits(iv) });
        out.push({ key: `neg-${i}`, labelKey: "datagen.f.negative", en: neg, ar: toArabicDigits(neg) });
        out.push({ key: `nw-${i}`, labelKey: "datagen.f.numberWords", en: `${nw.n} = ${nw.word.en}`, ar: `${toArabicDigits(nw.n)} = ${nw.word.ar}` });
        out.push({ key: `bl-${i}`, labelKey: "datagen.f.bool", en: bl.en, ar: bl.ar });
        out.push({ key: `ev-${i}`, labelKey: "datagen.f.even", en: ev, ar: toArabicDigits(ev) });
        out.push({ key: `od-${i}`, labelKey: "datagen.f.odd", en: od, ar: toArabicDigits(od) });
        out.push({ key: `mu-${i}`, labelKey: "datagen.f.multiple", en: mult, ar: toArabicDigits(mult) });
        out.push({ key: `ad-${i}`, labelKey: "datagen.f.arDecimal", en: ard.en, ar: ard.ar });
        out.push({ key: `fr-${i}`, labelKey: "datagen.f.fraction", en: fr.en, ar: fr.ar });
        out.push({ key: `ro-${i}`, labelKey: "datagen.f.roman", en: rom.en, ar: rom.ar });
        out.push({ key: `lp-${i}`, labelKey: "datagen.f.localizedPercent", en: lpct.en, ar: lpct.ar });
        out.push({ key: `an-${i}`, labelKey: "datagen.f.accountNo", en: ano, ar: toArabicDigits(ano) });
        out.push({ key: `ch-${i}`, labelKey: "datagen.f.cardholder", en: ch, ar: ch });
        out.push({ key: `dec-${i}`, labelKey: "datagen.f.decimal", en: dec, ar: toArabicDigits(dec) });
        out.push({ key: `pct-${i}`, labelKey: "datagen.f.percent", en: pct, ar: toArabicDigits(pct) });
        out.push({ key: `cur-${i}`, labelKey: "datagen.f.currency", en: cur.en, ar: cur.ar });
        out.push({ key: `nid-${i}`, labelKey: "datagen.f.nationalId", en: nidV, ar: toArabicDigits(nidV) });
        out.push({ key: `ph-${i}`, labelKey: "datagen.f.phone", en: ph, ar: toArabicDigits(ph) });
        out.push({ key: `pin-${i}`, labelKey: "datagen.f.pin", en: pin, ar: toArabicDigits(pin) });
        out.push({ key: `cvv-${i}`, labelKey: "datagen.f.cvv", en: cvv, ar: toArabicDigits(cvv) });
        out.push({ key: `port-${i}`, labelKey: "datagen.f.port", en: port, ar: toArabicDigits(port) });
        out.push({ key: `ord-${i}`, labelKey: "datagen.f.ordinal", en: ord.en, ar: ord.ar });
        out.push({ key: `rate-${i}`, labelKey: "datagen.f.rating", en: rate.en, ar: rate.ar });
      }
    } else if (cat === "strings") {
      const brandFilter = cardBrand === "ALL" ? undefined : cardBrand;
      for (let i = 0; i < n; i++) {
        const p = generatePerson(g);
        const em = generateEmail(p.first.en, p.last.en);
        const un = generateUsername(p.first.en, p.last.en);
        const card = generateCardNumber(brandFilter);
        const exp = generateCardExpiry();
        const cvv = generateCvv(card.brand);
        const uuid = generateUuid();
        const al = generateAlphaNumeric(Math.max(4, Math.min(64, strLen)));
        const pw = generatePassword(Math.max(4, Math.min(64, pwLen)), pwSymbols);
        const sl = generateSlug(3);
        const hx = generateHex(8);
        const otp = generateOtp(otpLen);
        const ib = generateIban(cc);
        const plate = generateLicensePlate(cc);
        const pp = generatePassport(cc);
        const dl = generateDrivingLicense(cc);
        const vin = generateVin();
        const mac = generateMac();
        const ip4 = generateIpv4();
        const ip6 = generateIpv6();
        const key = generateApiKey(rand() < 0.5 ? "sk_live" : "sk_test");
        const tok = generateToken();
        const b64 = generateBase64Token(32);
        const col = generateColor();
        const ean = generateEan13();
        const isbn = generateIsbn13();
        const fn = generateFileName();
        const sv = generateSemver();
        const bno = generateBuildNo();
        const imei = generateImei();
        const sn = generateSerial();
        const pkg = generatePackageId();
        const upc = generateUpc();
        const rtn = generateRouting();
        const fl = generateFlight();
        const cpn = generateCoupon();
        const trk = generateTracking();
        const awbV = generateAwb();
        out.push({ key: `cb-${i}`, labelKey: "datagen.f.cardBrand", en: card.brand.en, ar: card.brand.ar });
        out.push({ key: `cn-${i}`, labelKey: "datagen.f.cardNumber", en: card.spaced, ar: toArabicDigits(card.spaced) });
        out.push({ key: `ce-${i}`, labelKey: "datagen.f.cardExpiry", en: exp, ar: toArabicDigits(exp) });
        out.push({ key: `cc-${i}`, labelKey: "datagen.f.cvv", en: cvv, ar: toArabicDigits(cvv) });
        out.push({ key: `al2-${i}`, labelKey: "datagen.f.airline", en: fl.airline.en, ar: fl.airline.ar });
        out.push({ key: `fl-${i}`, labelKey: "datagen.f.flight", en: fl.flightNo, ar: fl.flightNo });
        out.push({ key: `st-${i}`, labelKey: "datagen.f.seat", en: fl.seat, ar: fl.seat });
        out.push({ key: `gt-${i}`, labelKey: "datagen.f.gate", en: fl.gate, ar: fl.gate });
        out.push({ key: `pnr-${i}`, labelKey: "datagen.f.pnr", en: fl.pnr, ar: fl.pnr });
        out.push({ key: `tr-${i}`, labelKey: "datagen.f.tracking", en: trk, ar: trk });
        out.push({ key: `awb-${i}`, labelKey: "datagen.f.awb", en: awbV, ar: toArabicDigits(awbV) });
        out.push({ key: `cp-${i}`, labelKey: "datagen.f.coupon", en: `${cpn.code} (${cpn.percent})`, ar: `${cpn.code} (${toArabicDigits(cpn.percent)})` });
        out.push({ key: `pp-${i}`, labelKey: "datagen.f.passport", en: pp, ar: pp });
        out.push({ key: `dl-${i}`, labelKey: "datagen.f.drivingLicense", en: dl, ar: dl });
        out.push({ key: `vin-${i}`, labelKey: "datagen.f.vin", en: vin, ar: vin });
        out.push({ key: `mac-${i}`, labelKey: "datagen.f.mac", en: mac, ar: mac });
        out.push({ key: `ip4-${i}`, labelKey: "datagen.f.ipv4", en: ip4, ar: toArabicDigits(ip4) });
        out.push({ key: `ip6-${i}`, labelKey: "datagen.f.ipv6", en: ip6, ar: ip6 });
        out.push({ key: `key-${i}`, labelKey: "datagen.f.apiKey", en: key, ar: key });
        out.push({ key: `tok-${i}`, labelKey: "datagen.f.token", en: tok, ar: tok });
        out.push({ key: `b64-${i}`, labelKey: "datagen.f.base64", en: b64, ar: b64 });
        out.push({ key: `col-${i}`, labelKey: "datagen.f.color", en: col.name.en, ar: col.name.ar });
        out.push({ key: `chx-${i}`, labelKey: "datagen.f.colorHex", en: col.hex, ar: col.hex });
        out.push({ key: `ean-${i}`, labelKey: "datagen.f.ean", en: ean, ar: toArabicDigits(ean) });
        out.push({ key: `isbn-${i}`, labelKey: "datagen.f.isbn", en: isbn, ar: isbn });
        out.push({ key: `sv-${i}`, labelKey: "datagen.f.semver", en: sv, ar: sv });
        out.push({ key: `bno-${i}`, labelKey: "datagen.f.buildNo", en: bno, ar: toArabicDigits(bno) });
        out.push({ key: `imei-${i}`, labelKey: "datagen.f.imei", en: imei, ar: toArabicDigits(imei) });
        out.push({ key: `sn-${i}`, labelKey: "datagen.f.serial", en: sn, ar: sn });
        out.push({ key: `upc-${i}`, labelKey: "datagen.f.upc", en: upc, ar: toArabicDigits(upc) });
        out.push({ key: `rtn-${i}`, labelKey: "datagen.f.routing", en: rtn, ar: toArabicDigits(rtn) });
        out.push({ key: `pkg-${i}`, labelKey: "datagen.f.packageId", en: pkg, ar: pkg });
        out.push({ key: `fn-${i}`, labelKey: "datagen.f.fileName", en: fn, ar: fn });
        out.push({ key: `uuid-${i}`, labelKey: "datagen.f.uuid", en: uuid, ar: uuid });
        out.push({ key: `al-${i}`, labelKey: "datagen.f.alnum", en: al, ar: al });
        out.push({ key: `pw-${i}`, labelKey: "datagen.f.password", en: pw, ar: pw });
        out.push({ key: `sl-${i}`, labelKey: "datagen.f.slug", en: sl, ar: sl });
        out.push({ key: `hx-${i}`, labelKey: "datagen.f.hex", en: hx, ar: hx });
        out.push({ key: `otp-${i}`, labelKey: "datagen.f.otp", en: otp, ar: toArabicDigits(otp) });
        out.push({ key: `ib-${i}`, labelKey: "datagen.f.iban", en: ib, ar: ib });
        out.push({ key: `pl-${i}`, labelKey: "datagen.f.plate", en: plate, ar: plate });
        out.push({ key: `em-${i}`, labelKey: "datagen.f.email", en: em, ar: em });
        out.push({ key: `un-${i}`, labelKey: "datagen.f.username", en: un, ar: un });
      }
    } else if (cat === "dates") {
      const aLo = Math.min(ageMin, ageMax);
      const aHi = Math.max(ageMin, ageMax);
      const fmt = (iso: string) => formatDate(new Date(`${iso}T00:00:00`), dateFormat, "en");
      const fmtAr = (iso: string) => formatDate(new Date(`${iso}T00:00:00`), dateFormat, "ar");
      for (let i = 0; i < n; i++) {
        const b = randomBirthdateISO(aLo, aHi);
        const past = randomPastISO(365);
        const fut = randomFutureISO(365);
        const wd = generateWeekday();
        const mo = generateMonth();
        const hm = generateHijriMonth();
        const t24 = generateTime24();
        const t12 = generateTime12();
        const ts = generateTimestamp();
        const range = generateDateRange(90);
        const dur = generateDuration(8);
        const tr = generateTimeRange();
        const idv = generateIdValidity();
        const ag = generateAgeGroup();
        const q = generateQuarter();
        const wn = generateWeekNumber();
        const se = generateSeason();
        const bh = generateBusinessHours();
        const bhj = generateBirthdateHijri(b);
        const ecd = generateExpiryCountdown(90);
        const sla = generateSla();
        const dt = generateDateTime();
        const hij = formatHijri(new Date(`${past}T00:00:00`), "en");
        const hijAr = formatHijri(new Date(`${past}T00:00:00`), "ar");
        out.push({ key: `b-${i}`, labelKey: "datagen.f.birthdate", en: fmt(b), ar: fmtAr(b) });
        out.push({ key: `bhj-${i}`, labelKey: "datagen.f.birthdateHijri", en: bhj.en, ar: bhj.ar });
        out.push({ key: `ecd-${i}`, labelKey: "datagen.f.expiryCountdown", en: ecd.en, ar: ecd.ar });
        out.push({ key: `slac-${i}`, labelKey: "datagen.f.slaCreated", en: sla.created, ar: toArabicDigits(sla.created) });
        out.push({ key: `slah-${i}`, labelKey: "datagen.f.slaHours", en: `${sla.hours}h`, ar: `${toArabicDigits(String(sla.hours))} ساعة` });
        out.push({ key: `slad-${i}`, labelKey: "datagen.f.slaDeadline", en: sla.deadline, ar: toArabicDigits(sla.deadline) });
        out.push({ key: `age-${i}`, labelKey: "datagen.f.age", en: generateAge(b), ar: toArabicDigits(generateAge(b)) });
        out.push({ key: `agp-${i}`, labelKey: "datagen.f.ageGroup", en: ag.en, ar: ag.ar });
        out.push({ key: `ii-${i}`, labelKey: "datagen.f.idIssue", en: fmt(idv.issue), ar: fmtAr(idv.issue) });
        out.push({ key: `ie-${i}`, labelKey: "datagen.f.idExpiry", en: fmt(idv.expiry), ar: fmtAr(idv.expiry) });
        out.push({ key: `pa-${i}`, labelKey: "datagen.f.past", en: fmt(past), ar: fmtAr(past) });
        out.push({ key: `fu-${i}`, labelKey: "datagen.f.future", en: fmt(fut), ar: fmtAr(fut) });
        out.push({ key: `rs-${i}`, labelKey: "datagen.f.rangeStart", en: fmt(range.start), ar: fmtAr(range.start) });
        out.push({ key: `re-${i}`, labelKey: "datagen.f.rangeEnd", en: fmt(range.end), ar: fmtAr(range.end) });
        out.push({ key: `wd-${i}`, labelKey: "datagen.f.weekday", en: `${wd.day.en} (${wd.date})`, ar: `${wd.day.ar} (${toArabicDigits(wd.date)})` });
        out.push({ key: `mo-${i}`, labelKey: "datagen.f.month", en: `${mo.month.en} (${mo.date})`, ar: `${mo.month.ar} (${toArabicDigits(mo.date)})` });
        out.push({ key: `hm-${i}`, labelKey: "datagen.f.hijriMonth", en: hm.en, ar: hm.ar });
        out.push({ key: `qt-${i}`, labelKey: "datagen.f.quarter", en: `${q.quarter.en} ${q.date.slice(0, 4)} (${q.date})`, ar: `${q.quarter.ar} ${toArabicDigits(q.date.slice(0, 4))} (${toArabicDigits(q.date)})` });
        out.push({ key: `wn-${i}`, labelKey: "datagen.f.weekNumber", en: `${wn.week} (${wn.date})`, ar: `${wn.weekAr} (${toArabicDigits(wn.date)})` });
        out.push({ key: `sn-${i}`, labelKey: "datagen.f.season", en: se.en, ar: se.ar });
        out.push({ key: `bh-${i}`, labelKey: "datagen.f.businessHours", en: bh.en, ar: bh.ar });
        out.push({ key: `t24-${i}`, labelKey: "datagen.f.time", en: t24, ar: toArabicDigits(t24) });
        out.push({ key: `t12-${i}`, labelKey: "datagen.f.time12", en: t12.en, ar: t12.ar });
        out.push({ key: `trg-${i}`, labelKey: "datagen.f.timeRange", en: tr.en, ar: tr.ar });
        out.push({ key: `du-${i}`, labelKey: "datagen.f.duration", en: dur.en, ar: dur.ar });
        out.push({ key: `dt-${i}`, labelKey: "datagen.f.datetime", en: dt, ar: toArabicDigits(dt) });
        out.push({ key: `ts-${i}`, labelKey: "datagen.f.timestamp", en: ts, ar: toArabicDigits(ts) });
        out.push({ key: `td-${i}`, labelKey: "datagen.f.today", en: todayISO(0), ar: toArabicDigits(todayISO(0)) });
        out.push({ key: `tm-${i}`, labelKey: "datagen.f.tomorrow", en: todayISO(1), ar: toArabicDigits(todayISO(1)) });
        out.push({ key: `yd-${i}`, labelKey: "datagen.f.yesterday", en: todayISO(-1), ar: toArabicDigits(todayISO(-1)) });
        out.push({ key: `hj-${i}`, labelKey: "datagen.f.hijri", en: hij, ar: hijAr });
      }
    } else if (cat === "text") {
      for (let i = 0; i < n; i++) {
        const s = generateSentence();
        const pg = generateParagraph(Math.max(1, Math.min(8, sentences)));
        const w = generateWords(Math.max(1, Math.min(15, wordCount)));
        const st = generateStatus();
        const er = generateError();
        const rv = generateReview();
        const pr2 = generateProfile(cc, g);
        const p = pr2.person;
        const gr = generateGreeting(p.first.en, p.first.ar);
        const ap = generateAppointmentSms(p.first.en, p.first.ar, p.gender, todayISO(7));
        const otp = generateOtp(otpLen);
        const os = generateOtpSms(otp);
        const yn = generateYesNo();
        const jd = generateJobDesc(pr2.job.en);
        const al2 = generateAddressLabel();
        const tprod = generateProduct();
        const dc = generateDeleteConfirm(tprod.name.en, tprod.name.ar);
        const es = generateEmptyState();
        const mn = generateMaintenance(todayISO(3));
        const fl2 = generateFieldLabels(3);
        const pt = generatePageTitle();
        const tst = generateToast();
        const cs = generateConsent();
        out.push({ key: `s-${i}`, labelKey: "datagen.f.sentence", en: s.en, ar: s.ar });
        out.push({ key: `pg-${i}`, labelKey: "datagen.f.paragraph", en: pg.en, ar: pg.ar });
        out.push({ key: `w-${i}`, labelKey: "datagen.f.words", en: w.en, ar: w.ar });
        out.push({ key: `st-${i}`, labelKey: "datagen.f.status", en: st.en, ar: st.ar });
        out.push({ key: `er-${i}`, labelKey: "datagen.f.errorMsg", en: er.en, ar: er.ar });
        out.push({ key: `rv-${i}`, labelKey: "datagen.f.review", en: rv.en, ar: rv.ar });
        out.push({ key: `gr-${i}`, labelKey: "datagen.f.greeting", en: gr.en, ar: gr.ar });
        out.push({ key: `ap-${i}`, labelKey: "datagen.f.apptSms", en: ap.en, ar: ap.ar });
        out.push({ key: `os-${i}`, labelKey: "datagen.f.otpSms", en: `${os.en} [${otp}]`, ar: `${os.ar} [${toArabicDigits(otp)}]` });
        out.push({ key: `yn-${i}`, labelKey: "datagen.f.yesNo", en: yn.en, ar: yn.ar });
        out.push({ key: `jd-${i}`, labelKey: "datagen.f.jobDesc", en: jd.en, ar: jd.ar });
        out.push({ key: `al2-${i}`, labelKey: "datagen.f.addressLabel", en: al2.en, ar: al2.ar });
        out.push({ key: `dc-${i}`, labelKey: "datagen.f.deleteConfirm", en: dc.en, ar: dc.ar });
        out.push({ key: `es-${i}`, labelKey: "datagen.f.emptyState", en: es.en, ar: es.ar });
        out.push({ key: `mn-${i}`, labelKey: "datagen.f.maintenance", en: mn.en, ar: mn.ar });
        out.push({ key: `fl0-${i}`, labelKey: "datagen.f.fieldLabel", en: fl2[0]?.en ?? "", ar: fl2[0]?.ar ?? "" });
        out.push({ key: `fl1-${i}`, labelKey: "datagen.f.fieldLabel", en: fl2[1]?.en ?? "", ar: fl2[1]?.ar ?? "" });
        out.push({ key: `fl2-${i}`, labelKey: "datagen.f.fieldLabel", en: fl2[2]?.en ?? "", ar: fl2[2]?.ar ?? "" });
        out.push({ key: `pt-${i}`, labelKey: "datagen.f.pageTitle", en: pt.en, ar: pt.ar });
        out.push({ key: `tst-${i}`, labelKey: "datagen.f.toast", en: tst.en, ar: tst.ar });
        out.push({ key: `cs-${i}`, labelKey: "datagen.f.consent", en: cs.en, ar: cs.ar });
      }
    } else {
      for (let i = 0; i < n; i++) {
        const p = generateProfile(cc, g);
        const ib = generateIban(p.place.country.code);
        const plate = generateLicensePlate(p.place.country.code);
        const dep = generateDepartment();
        const bank = generateBank();
        const prod = generateProduct(p.place.country);
        const pd = generateProductDesc(prod.sku);
        const sal = generateSalary(p.place.country);
        const pm = generatePaymentMethod();
        const card = generateCardNumber();
        const vat = generateVatNumber(p.place.country.code);
        const rc = generateReceipt(p.place.country, vatRate / 100);
        const zq = generateZatcaQr(p.place.country, vatRate / 100);
        const ordNo = generateOrderNo();
        const osms = generateOrderSms(ordNo, rc.totalEn, rc.totalAr);
        const or = generateOrdinal(10);
        const ein = generateEmployeeId();
        const inv = generateInvoiceNo();
        const quo = generateQuoteNo();
        const del = generateDeliveryNo();
        const crn = generateCommercialReg();
        const sq = generateStockQty();
        const rl = generateReorderLevel();
        const st2 = generateStore();
        const sh2 = generateShift();
        const gc = generateGiftCard(p.place.country);
        const lp = generateLoyaltyPoints();
        const fxr = generateExchangeRate();
        const rf = generateRefundId();
        const plan = generatePlan(p.place.country);
        const po = generatePurchaseOrder();
        const ctn = generateContract();
        const it = generateInvoiceType();
        const sm = generateShippingMethod();
        const rr = generateReturnReason();
        const lt = generateLoyaltyTier();
        out.push({ key: `jb-${p.id}`, labelKey: "datagen.f.job", en: p.job.en, ar: p.job.ar });
        out.push({ key: `jd-${p.id}`, labelKey: "datagen.f.jobDesc", en: generateJobDesc(p.job.en).en, ar: generateJobDesc(p.job.en).ar });
        out.push({ key: `dp-${p.id}`, labelKey: "datagen.f.department", en: dep.en, ar: dep.ar });
        out.push({ key: `co-${p.id}`, labelKey: "datagen.f.company", en: p.company.en, ar: p.company.ar });
        out.push({ key: `ei-${p.id}`, labelKey: "datagen.f.employeeId", en: ein, ar: ein });
        out.push({ key: `st2-${p.id}`, labelKey: "datagen.f.store", en: st2.en, ar: st2.ar });
        out.push({ key: `sh-${p.id}`, labelKey: "datagen.f.shift", en: sh2.en, ar: sh2.ar });
        out.push({ key: `ib-${p.id}`, labelKey: "datagen.f.iban", en: ib, ar: ib });
        out.push({ key: `sw-${p.id}`, labelKey: "datagen.f.swift", en: bank.swift, ar: bank.swift });
        out.push({ key: `bk-${p.id}`, labelKey: "datagen.f.bank", en: bank.en, ar: bank.ar });
        out.push({ key: `vt-${p.id}`, labelKey: "datagen.f.vat", en: vat, ar: toArabicDigits(vat) });
        out.push({ key: `cr-${p.id}`, labelKey: "datagen.f.cr", en: crn, ar: toArabicDigits(crn) });
        out.push({ key: `iv-${p.id}`, labelKey: "datagen.f.invoice", en: inv, ar: inv });
        out.push({ key: `qt-${p.id}`, labelKey: "datagen.f.quote", en: quo, ar: quo });
        out.push({ key: `dn-${p.id}`, labelKey: "datagen.f.delivery", en: del, ar: del });
        out.push({ key: `or-${p.id}`, labelKey: "datagen.f.order", en: ordNo, ar: ordNo });
        out.push({ key: `pd-${p.id}`, labelKey: "datagen.f.product", en: prod.name.en, ar: prod.name.ar });
        out.push({ key: `pdd-${p.id}`, labelKey: "datagen.f.productDesc", en: pd.en, ar: pd.ar });
        out.push({ key: `sk-${p.id}`, labelKey: "datagen.f.sku", en: prod.sku, ar: prod.sku });
        out.push({ key: `pr-${p.id}`, labelKey: "datagen.f.price", en: prod.price, ar: prod.priceAr });
        out.push({ key: `rc0-${p.id}`, labelKey: "datagen.f.receiptLine", en: rc.lines[0]?.lineEn ?? "", ar: rc.lines[0]?.lineAr ?? "" });
        out.push({ key: `rc1-${p.id}`, labelKey: "datagen.f.receiptLine", en: rc.lines[1]?.lineEn ?? "", ar: rc.lines[1]?.lineAr ?? "" });
        out.push({ key: `sb-${p.id}`, labelKey: "datagen.f.subtotal", en: rc.subtotalEn, ar: rc.subtotalAr });
        out.push({ key: `va-${p.id}`, labelKey: "datagen.f.vatAmt", en: rc.vatEn, ar: rc.vatAr });
        out.push({ key: `tt-${p.id}`, labelKey: "datagen.f.total", en: rc.totalEn, ar: rc.totalAr });
        out.push({ key: `zq-${p.id}`, labelKey: "datagen.f.zatca", en: zq.payload, ar: zq.payload });
        out.push({ key: `osm-${p.id}`, labelKey: "datagen.f.orderSms", en: osms.en, ar: osms.ar });
        out.push({ key: `sq-${p.id}`, labelKey: "datagen.f.stockQty", en: sq, ar: toArabicDigits(sq) });
        out.push({ key: `rl-${p.id}`, labelKey: "datagen.f.reorderLevel", en: rl, ar: toArabicDigits(rl) });
        out.push({ key: `gc-${p.id}`, labelKey: "datagen.f.giftCard", en: gc.code, ar: gc.code });
        out.push({ key: `gb-${p.id}`, labelKey: "datagen.f.giftBalance", en: gc.balanceEn, ar: gc.balanceAr });
        out.push({ key: `lp-${p.id}`, labelKey: "datagen.f.loyaltyPoints", en: lp.en, ar: lp.ar });
        out.push({ key: `fx-${p.id}`, labelKey: "datagen.f.exchangeRate", en: fxr.en, ar: fxr.ar });
        out.push({ key: `rf-${p.id}`, labelKey: "datagen.f.refundId", en: rf, ar: rf });
        out.push({ key: `pn-${p.id}`, labelKey: "datagen.f.plan", en: plan.name.en, ar: plan.name.ar });
        out.push({ key: `pp2-${p.id}`, labelKey: "datagen.f.planPrice", en: plan.priceEn, ar: plan.priceAr });
        out.push({ key: `po-${p.id}`, labelKey: "datagen.f.purchaseOrder", en: po, ar: po });
        out.push({ key: `ctn-${p.id}`, labelKey: "datagen.f.contractNo", en: ctn.no, ar: ctn.no });
        out.push({ key: `cts-${p.id}`, labelKey: "datagen.f.contractStart", en: ctn.start, ar: toArabicDigits(ctn.start) });
        out.push({ key: `cte-${p.id}`, labelKey: "datagen.f.contractEnd", en: ctn.end, ar: toArabicDigits(ctn.end) });
        out.push({ key: `it-${p.id}`, labelKey: "datagen.f.invoiceType", en: it.en, ar: it.ar });
        out.push({ key: `sm-${p.id}`, labelKey: "datagen.f.shippingMethod", en: sm.en, ar: sm.ar });
        out.push({ key: `rr-${p.id}`, labelKey: "datagen.f.returnReason", en: rr.en, ar: rr.ar });
        out.push({ key: `lt-${p.id}`, labelKey: "datagen.f.loyaltyTier", en: lt.en, ar: lt.ar });
        out.push({ key: `sa-${p.id}`, labelKey: "datagen.f.salary", en: sal.en, ar: sal.ar });
        out.push({ key: `pm-${p.id}`, labelKey: "datagen.f.paymentMethod", en: pm.en, ar: pm.ar });
        out.push({ key: `cn-${p.id}`, labelKey: "datagen.f.cardNumber", en: card.spaced, ar: toArabicDigits(card.spaced) });
        out.push({ key: `pl-${p.id}`, labelKey: "datagen.f.plate", en: plate, ar: plate });
        out.push({ key: `em-${p.id}`, labelKey: "datagen.f.email", en: p.email, ar: p.email });
        out.push({ key: `or2-${p.id}`, labelKey: "datagen.f.ordinal", en: or.en, ar: or.ar });
      }
    }
    return out;
    // NOTE: `mode` is intentionally NOT a dep — switching EN/AR/PAIRED only
    // re-renders the same records, it must never regenerate them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, nonce, gender, country, count, intMin, intMax, decimals, strLen, dateFormat, sentences, wordCount, cardBrand,
    seedNum, seedLocked, otpLen, pwLen, pwSymbols, ageMin, ageMax, multBase, vatRate]);

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copyFallback(text);
    }
    setCopied(id);
    setTimeout(() => setCopied(""), 1200);
  }

  function exportText(): string {
    if (format === "json") {
      return JSON.stringify(
        rows.map((r) => ({ field: t(r.labelKey as never), en: r.en, ar: r.ar, value: dv(r) })),
        null,
        2,
      );
    }
    if (format === "csv") {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
      return ["field,en,ar,value", ...rows.map((r) => [t(r.labelKey as never), r.en, r.ar, dv(r)].map(esc).join(","))].join("\n");
    }
    if (format === "robot") {
      const rr = rows.map((r, i) => ({ key: `FIELD_${i + 1}`, en: r.en, ar: r.ar }));
      const body = toRobotVars(rr, mode, pairSep);
      return robotHeader ? `*** Variables ***\n${body}` : body;
    }
    return rows.map((r) => dv(r)).join("\n");
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <div className="seg" role="group" aria-label={t("datagen.mode")}>
          {(["en", "ar", "pair"] as LocaleMode[]).map((m) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
              {t(`datagen.mode.${m}` as never)}
            </button>
          ))}
        </div>
        <label style={{ fontSize: 12 }} className="muted">{t("datagen.gender")}
          <select value={gender} onChange={(e) => setGender(e.target.value as Gender | "any")} style={{ marginInlineStart: 6 }}>
            <option value="any">{t("datagen.gender.any")}</option>
            <option value="m">{t("datagen.gender.m")}</option>
            <option value="f">{t("datagen.gender.f")}</option>
          </select>
        </label>
        <label style={{ fontSize: 12 }} className="muted">{t("datagen.country")}
          <select value={country} onChange={(e) => setCountry(e.target.value)} style={{ marginInlineStart: 6, maxWidth: 170 }}>
            <option value="ALL">{t("datagen.country.all")}</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.en} · {c.ar}</option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 12 }} className="muted">{t("datagen.count")}
          <input type="number" min={1} max={20} value={count}
            onChange={(e) => setCount(Number(e.target.value) || 1)}
            style={{ width: 56, marginInlineStart: 6 }} />
        </label>
        <button className="primary" onClick={() => setNonce((v) => v + 1)}>{t("datagen.regenerate")}</button>
        <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }} className="muted" title={t("datagen.seedHint")}>
          <input type="checkbox" checked={seedLocked} onChange={(e) => setSeedLocked(e.target.checked)} />
          {t("datagen.seed")}
          <input type="number" value={seedNum} disabled={!seedLocked}
            onChange={(e) => setSeedNum(Number(e.target.value) || 0)}
            style={{ width: 90 }} />
        </label>
      </div>

      <div className="row wrap" style={{ marginBottom: 8 }}>
        {CATS.map((c) => (
          <button key={c} className={cat === c ? "active" : ""} onClick={() => setCat(c)}>
            {t(`datagen.cat.${c}` as never)}
          </button>
        ))}
      </div>

      {(cat === "numbers" || cat === "strings" || cat === "dates" || cat === "text" || cat === "business") && (
        <div className="panel-card" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 8, fontSize: 12 }}>
          {cat === "numbers" && (
            <>
              <label>{t("datagen.min")} <input type="number" value={intMin} onChange={(e) => setIntMin(Number(e.target.value) || 0)} style={{ width: 80 }} /></label>
              <label>{t("datagen.max")} <input type="number" value={intMax} onChange={(e) => setIntMax(Number(e.target.value) || 0)} style={{ width: 80 }} /></label>
              <label>{t("datagen.decimals")} <input type="number" min={0} max={6} value={decimals} onChange={(e) => setDecimals(Number(e.target.value) || 0)} style={{ width: 56 }} /></label>
              <label>{t("datagen.multBase")} <input type="number" min={1} max={100} value={multBase} onChange={(e) => setMultBase(Number(e.target.value) || 1)} style={{ width: 56 }} /></label>
            </>
          )}
          {cat === "strings" && (
            <>
              <label>{t("datagen.length")} <input type="number" min={4} max={64} value={strLen} onChange={(e) => setStrLen(Number(e.target.value) || 8)} style={{ width: 64 }} /></label>
              <label>{t("datagen.brand")}
                <select value={cardBrand} onChange={(e) => setCardBrand(e.target.value)} style={{ marginInlineStart: 6 }}>
                  <option value="ALL">{t("datagen.brand.all")}</option>
                  {CARD_BRANDS.map((b) => (
                    <option key={b.id} value={b.id}>{b.en} · {b.ar}</option>
                  ))}
                </select>
              </label>
              <label>{t("datagen.otpLen")}
                <select value={otpLen} onChange={(e) => setOtpLen(Number(e.target.value) as 4 | 6 | 8)} style={{ marginInlineStart: 6 }}>
                  <option value={4}>4</option>
                  <option value={6}>6</option>
                  <option value={8}>8</option>
                </select>
              </label>
              <label>{t("datagen.pwLen")} <input type="number" min={4} max={64} value={pwLen} onChange={(e) => setPwLen(Number(e.target.value) || 8)} style={{ width: 56 }} /></label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} />
                {t("datagen.symbols")}
              </label>
            </>
          )}
          {cat === "dates" && (
            <>
              <label>{t("datagen.dateFormat")}
                <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value as typeof dateFormat)} style={{ marginInlineStart: 6 }}>
                  <option value="iso">YYYY-MM-DD</option>
                  <option value="dmy">DD/MM/YYYY</option>
                  <option value="robot">YYYY-MM-DD hh:mm:ss</option>
                  <option value="stamp">YYYYMMDD_hhmmss</option>
                </select>
              </label>
              <label>{t("datagen.ageMin")} <input type="number" min={0} max={120} value={ageMin} onChange={(e) => setAgeMin(Number(e.target.value) || 0)} style={{ width: 56 }} /></label>
              <label>{t("datagen.ageMax")} <input type="number" min={0} max={120} value={ageMax} onChange={(e) => setAgeMax(Number(e.target.value) || 0)} style={{ width: 56 }} /></label>
            </>
          )}
          {cat === "text" && (
            <>
              <label>{t("datagen.sentences")} <input type="number" min={1} max={8} value={sentences} onChange={(e) => setSentences(Number(e.target.value) || 1)} style={{ width: 56 }} /></label>
              <label>{t("datagen.words")} <input type="number" min={1} max={15} value={wordCount} onChange={(e) => setWordCount(Number(e.target.value) || 1)} style={{ width: 56 }} /></label>
            </>
          )}
          {cat === "business" && (
            <label>{t("datagen.vatRate")}
              <select value={vatRate} onChange={(e) => setVatRate(Number(e.target.value))} style={{ marginInlineStart: 6 }}>
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={14}>14%</option>
                <option value={15}>15%</option>
              </select>
            </label>
          )}
        </div>
      )}

      <div className="muted" dir="auto" style={{ fontSize: 12, marginBottom: 8 }}>🔗 {t("datagen.hint")}</div>

      <div className="panel-card panel-toolbar" style={{ marginBottom: 8 }}>
        <label style={{ fontSize: 12 }} className="muted">{t("datagen.format")}
          <select value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)} style={{ marginInlineStart: 6 }}>
            <option value="plain">{t("datagen.format.plain")}</option>
            <option value="robot">{t("datagen.format.robot")}</option>
            <option value="json">{t("datagen.format.json")}</option>
            <option value="csv">{t("datagen.format.csv")}</option>
          </select>
        </label>
        {format === "robot" && (
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }} className="muted">
            <input type="checkbox" checked={robotHeader} onChange={(e) => setRobotHeader(e.target.checked)} />
            {t("datagen.robotHeader")}
          </label>
        )}
        {mode === "pair" && (
          <label style={{ fontSize: 12 }} className="muted">{t("datagen.pairSep")}
            <select value={pairSep} onChange={(e) => setPairSep(e.target.value)} style={{ marginInlineStart: 6 }}>
              <option value=" / ">EN / AR</option>
              <option value=" | ">EN | AR</option>
              <option value=" — ">EN — AR</option>
            </select>
          </label>
        )}
        <span style={{ flex: 1 }} />
        <button onClick={() => void copy(exportText(), "__all")} title={t("datagen.copyAll")}>
          {copied === "__all" ? t("datagen.copied") : t("datagen.copyAll")}
        </button>
        <button className="primary" onClick={() => onInsert(exportText())} title={t("datagen.insertAll")}>{t("datagen.insertAll")}</button>
      </div>

      <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ textAlign: "start", borderBottom: "1px solid var(--border)" }}>
              <th style={{ textAlign: "start", padding: "6px 8px", width: 150 }}>{t("datagen.colField")}</th>
              {mode === "pair" ? (
                <>
                  <th style={{ textAlign: "start", padding: "6px 8px" }}>{t("datagen.colEn")}</th>
                  <th style={{ textAlign: "start", padding: "6px 8px" }}>{t("datagen.colAr")}</th>
                </>
              ) : (
                <th style={{ textAlign: "start", padding: "6px 8px" }}>{t("datagen.colValue")}</th>
              )}
              <th style={{ width: 150 }} />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 400).map((r) => {
              const single = dv(r);
              return (
                <tr key={r.key} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td className="muted" style={{ padding: "5px 8px" }}>{t(r.labelKey as never)}</td>
                  {mode === "pair" ? (
                    <>
                      <td dir="auto" style={{ padding: "5px 8px", fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{r.en}</td>
                      <td dir="auto" style={{ padding: "5px 8px", fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{r.ar}</td>
                    </>
                  ) : (
                    <td dir="auto" style={{ padding: "5px 8px", fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{single}</td>
                  )}
                  <td style={{ padding: "4px 6px", whiteSpace: "nowrap", textAlign: "end" }}>
                    <button onClick={() => void copy(single, r.key)} title={t("datagen.copy")}>
                      {copied === r.key ? t("datagen.copied") : t("datagen.copy")}
                    </button>
                    <button className="primary" onClick={() => onInsert(single)} title={t("datagen.insert")}>{t("datagen.insert")}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
        {seedLocked ? t("datagen.seedOn", { n: seedNum }) : t("datagen.noEditor")}
      </div>
    </div>
  );
}

function pickGender(g: Gender | "any"): Gender {
  return g === "any" ? (rand() < 0.5 ? "m" : "f") : g;
}
