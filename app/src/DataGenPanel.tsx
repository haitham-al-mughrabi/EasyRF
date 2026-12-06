import { useMemo, useState } from "react";
import { useT } from "./i18n";
import { Link2 } from "lucide-react";
import { copyFallback } from "./dialog";
import {
  arabicCurrency,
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
  generateApiEndpoint,
  generateAnniversary,
  generateAppointmentSms,
  generateAccountNo,
  generateArabicSlug,
  generateArDecimal,
  generateAwb,
  generateBank,
  generateBankStatement,
  generateBase64Token,
  generateBatchNo,
  generateBbox,
  generateBio,
  generateBirthdateHijri,
  generateBlNumber,
  generateBlood,
  generateBmi,
  generateBool,
  generateBuildNo,
  generateBreadcrumb,
  generateBudget,
  generateBusinessHours,
  generateBusinessDays,
  generateConfirm,
  generateContinent,
  generateContainerNo,
  generateCookieNotice,
  generateCardExpiry,
  generateCardNumber,
  generateCardholder,
  generateCartCount,
  generateChannel,
  generateChatMessage,
  generateChildren,
  generateClothingSize,
  generateColor,
  generateCommercialReg,
  generateCommission,
  generateConsent,
  generateCityDistance,
  generateContract,
  generateCoordinates,
  generateCoordsDms,
  generateCoupon,
  generateCron,
  generateCurrency,
  generateCvv,
  generateDateRange,
  generateDateTime,
  generateDayOfYear,
  generateDaysUntil,
  generateDeepLink,
  generateDecimal,
  generateDeleteConfirm,
  generateDeliveryEta,
  generateDeliveryFee,
  generateDeliveryNo,
  generateDeliveryRadius,
  generateDepartment,
  generateDiscountedPrice,
  generateDistrict,
  generateDistanceKmMiles,
  generateDomain,
  generateDrivingLicense,
  generateDuration,
  generateEan13,
  generateEmail,
  generateEmailAlias,
  generateEmailSignature,
  generateElevation,
  generateEmergencyContact,
  generateEmergencyNo,
  generateAltPhone,
  generateEmiratesId,
  generateEmployeeId,
  generateEmptyState,
  generateError,
  generateEven,
  generateExchangeRate,
  generateExpiryCountdown,
  generateEyeColor,
  generateFacebook,
  generateFax,
  generateFieldHint,
  generateFieldLabels,
  generateFileName,
  generateFilePath,
  generateFileSize,
  generateFiscalYear,
  generateFlight,
  generateFnv,
  generateFlagEmoji,
  generateFloor,
  generateFloorAr,
  generateFraction,
  generateGenderLabel,
  generateGeoJson,
  generateGiftCard,
  generateGreeting,
  generateGpa,
  generateHairColor,
  generateHeight,
  generateHeightImperial,
  generateHex,
  generateHijriMonth,
  generateHobbies,
  generateHoliday,
  generateIban,
  generateIdValidity,
  generateImei,
  generateInitials,
  generateInt,
  generateInstagram,
  generateInvoiceNo,
  generateInvoiceType,
  generateIpv4,
  generateIpv6,
  generateIsbn13,
  generateJobDesc,
  generateKunya,
  generateLastFirst,
  generateLandline,
  generateLandmark,
  generateLeaveBalance,
  generateLeapDay,
  generateLicenseKey,
  generateLicensePlate,
  generateLinkedIn,
  generateLoan,
  generateLocalizedPercent,
  generateLoadingText,
  generateLocaleTag,
  generateLoginGreeting,
  generateLoyaltyPoints,
  localizeDays,
  generateLoyaltyTier,
  generateMac,
  generateMaidenName,
  generateMaintenance,
  generateMapsLink,
  generateMarital,
  generateMaskedCard,
  generateMiddleName,
  generateMileage,
  generateMimeType,
  generateMonth,
  generateMonthBounds,
  generateMultipleOf,
  generateNameWithTitle,
  generateNationalId,
  generateNationality,
  generateNegativeInt,
  generateNotFound,
  generateNoResults,
  generateNumberBases,
  generateNotifCount,
  generateNotifItem,
  generateNumberWord,
  generateOdd,
  generateOfflineNotice,
  generateOrderNo,
  generateOrderSms,
  generateOrdinal,
  generateOtp,
  generateOtpSms,
  generateOvertime,
  generatePackageId,
  generatePageTitle,
  generatePagination,
  generateParagraph,
  generatePassport,
  generatePassword,
  generatePasswordRules,
  generatePasswordStrength,
  generatePaymentLink,
  generatePaymentMethod,
  generatePercent,
  generatePayday,
  generatePhone,
  generatePhoneExt,
  generatePin,
  generatePlace,
  generatePlan,
  generatePlusEmail,
  generatePoBox,
  generatePort,
  generatePayslip,
  generatePreferredContactTime,
  generatePreferredLang,
  generatePrime,
  generateProduct,
  generateProductDesc,
  generateProfile,
  generatePromoLink,
  generatePurchaseOrder,
  generateQuarter,
  generateQuarterBounds,
  generateQuoteNo,
  generateQueueTicket,
  generateRam,
  generateRating,
  generateRatio,
  generateReceipt,
  generateRefund,
  generateReferralCode,
  generateReferralLink,
  generateRefundId,
  generateRegion,
  generateReorderLevel,
  generateResultsCount,
  generateReturnReason,
  generateReview,
  generateRoman,
  generateRoleEmail,
  generateRouting,
  generateSalesTarget,
  generateSalary,
  generateScreenSize,
  generateSearchPlaceholder,
  generateSeason,
  generateSecondaryNo,
  generateSemver,
  generateSentence,
  generateSerial,
  generateShareText,
  generateShift,
  generateShoeSize,
  generateShortCode,
  generateShortUrl,
  generateShipmentStatus,
  generateShippingMethod,
  generateSla,
  generateSlug,
  generateSmsSender,
  generateSnapchat,
  generateSortOption,
  generateSpokenLanguages,
  generateSpeed,
  generateStars,
  generateSipUri,
  generateStatus,
  generateStepOf,
  generateStockQty,
  generateStorage,
  generateStore,
  generateSwift,
  generateTelegram,
  generateTemperature,
  generateTiktok,
  generateTimeAgo,
  generateTime12,
  generateTime24,
  generateTimeRange,
  generateTimestamp,
  generateTip,
  generateTitle,
  generateToast,
  generateToken,
  generateTollFree,
  generateTracking,
  generateTrialDays,
  generateTwitter,
  generateTzAbbr,
  generateTzOffset,
  generateUlid,
  generateUnified,
  generateUpdateNotice,
  generateUpc,
  generateUssd,
  generateUsernameAlt,
  generateUsername,
  generateUtm,
  generateUuid,
  generateVatNumber,
  generateVCard,
  generateVin,
  generateWarranty,
  generateWebsite,
  generateWebhook,
  generateWeekday,
  generateWeekBounds,
  generateWeekendDay,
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
  int,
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

// Wave-ported generators (ported from the Python template data-generator
// waves; each is pinned by app/scripts/testdata-vectors.test.mjs).
// Generators get panel rows; pure validators live in testData for reuse.
import {
  addBusinessDays,
  addMonths,
  addYears,
  amountInWords,
  calculateApgar,
  calculateBearing,
  calculateBmr,
  calculateBondPrice,
  calculateBreakEven,
  calculateBsa,
  calculateBurnArea,
  calculateCif,
  calculateCreatinineClearance,
  calculateDepreciation,
  calculateDestinationPoint,
  calculateDistanceKm,
  calculateDividendYield,
  calculateDrugRemaining,
  calculateFuelCost,
  calculateGcs,
  calculateHeartRateZones,
  calculateIdealWeight,
  calculateMacroCalories,
  calculateMap,
  calculateNpv,
  calculateOptionPayoff,
  calculateOvertimePay,
  calculateQibla,
  calculateQsofa,
  calculateSharpeRatio,
  calculateShockIndex,
  calculateVat,
  calculateVolumetricWeight,
  calculateZakatOnGold,
  categorizeBloodPressure,
  categorizeFastingGlucose,
  categorizeLdl,
  classifySaudiGrade,
  compressIpv6,
  compoundInterest,
  convertGpa,
  convertSpeed,
  convertTimeBetweenZones,
  countBusinessDays,
  creditBand,
  decodeGeohash,
  decodeUlid,
  degreesToCompass,
  detectCryptoNetwork,
  detectTextLanguage,
  detectTextScript,
  diffInMonths,
  diffInYears,
  encodeGeohash,
  estimateReadingTime,
  expandIpv6,
  expandUpce,
  extractEmails,
  extractUrls,
  generateBtcP2sh,
  generateBtcTestnet,
  generateCreditScore,
  generateCusip,
  generateDoge,
  generateDnsRecord,
  generateEpcQr,
  generateGravatarUrl,
  generateIfsc,
  generateIssn,
  generateKuwaitIban,
  generateLei,
  generateLinkLocalIpv6,
  generateLtc,
  generateNat64,
  generateNmeaGpgga,
  generateNmeaRmc,
  generateOmanIban,
  generatePainScore,
  generatePtrRecord,
  generateQatarIban,
  generateReference,
  generateSegwit,
  generateSedol,
  generateSolicitedNode,
  generateTotpUri,
  generateUlaPrefix,
  generateUpce,
  generateUuidV5,
  generateWifiQr,
  generateWif,
  generateXrp,
  generate6to4,
  geohashNeighbors,
  getBloodCompatibility,
  getCurrencyDecimals,
  getCurrencyNumeric,
  getEasterDate,
  getLastBusinessDay,
  getNextBusinessDay,
  getNthWeekday,
  getPregnancyTrimester,
  getWeekendDays,
  hijriMonthLength,
  isHijriLeapYear,
  maskEmail,
  maskName,
  mixHexColors,
  normalizeUrl,
  parseDms,
  parseDuration,
  parseEpcQr,
  parseNmeaGpgga,
  parseNmeaRmc,
  parseUrl,
  parseWifiQr,
  pick,
  stripArabicDiacritics,
  toCamelCase,
  toSnakeCase,
  validateSlug,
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
        const mid = generateMiddleName(p.gender);
        const lf = generateLastFirst(p.first, p.last);
        const unAlt = generateUsernameAlt(p.first.en, p.last.en);
        out.push({ key: `fn-${i}-${p.id}`, labelKey: "datagen.f.fullName", en: p.fullEn, ar: p.fullAr });
        out.push({ key: `fm-${i}-${p.id}`, labelKey: "datagen.f.fullMiddle", en: `${p.first.en} ${mid.en} ${p.last.en}`, ar: `${p.first.ar} ${mid.ar} ${p.last.ar}` });
        out.push({ key: `ti-${i}-${p.id}`, labelKey: "datagen.f.title", en: title.en, ar: title.ar });
        out.push({ key: `nt-${i}-${p.id}`, labelKey: "datagen.f.nameWithTitle", en: named.en, ar: named.ar });
        out.push({ key: `ku-${i}-${p.id}`, labelKey: "datagen.f.kunya", en: kun.en, ar: kun.ar });
        out.push({ key: `fi-${i}-${p.id}`, labelKey: "datagen.f.firstName", en: p.first.en, ar: p.first.ar });
        out.push({ key: `mn-${i}-${p.id}`, labelKey: "datagen.f.middleName", en: mid.en, ar: mid.ar });
        out.push({ key: `la-${i}-${p.id}`, labelKey: "datagen.f.lastName", en: p.last.en, ar: p.last.ar });
        out.push({ key: `lf-${i}-${p.id}`, labelKey: "datagen.f.lastFirst", en: lf.en, ar: lf.ar });
        out.push({ key: `in-${i}-${p.id}`, labelKey: "datagen.f.initials", en: ini.en, ar: ini.ar });
        out.push({ key: `ua-${i}-${p.id}`, labelKey: "datagen.f.usernameAlt", en: unAlt, ar: unAlt });
        out.push({ key: `bl-${i}-${p.id}`, labelKey: "datagen.f.blood", en: bl, ar: bl });
        out.push({ key: `ma-${i}-${p.id}`, labelKey: "datagen.f.marital", en: mar.en, ar: mar.ar });
        const h = generateHeight(p.gender);
        const w = generateWeight(p.gender);
        const himp = generateHeightImperial(h);
        const wlbs = generateWeightLbs(w);
        const bmi = generateBmi(h, w);
        const bpr = generateProfile(cc, g);
        const bio = generateBio(bpr.person, bpr.place, bpr.job, bpr.birthdate);
        const spl = generateSpokenLanguages();
        const ec = generateEmergencyContact(countryObj);
        const plng = generatePreferredLang();
        const chn = generateChannel();
        const sig = generateEmailSignature(bpr.person, bpr.title, bpr.job, bpr.company, bpr.phone, bpr.email);
        out.push({ key: `hh-${i}-${p.id}`, labelKey: "datagen.f.height", en: `${h} cm`, ar: `${toArabicDigits(h)} سم` });
        out.push({ key: `hi-${i}-${p.id}`, labelKey: "datagen.f.heightImperial", en: himp.en, ar: himp.ar });
        out.push({ key: `ww-${i}-${p.id}`, labelKey: "datagen.f.weight", en: `${w} kg`, ar: `${toArabicDigits(w)} كغ` });
        out.push({ key: `wl-${i}-${p.id}`, labelKey: "datagen.f.weightLbs", en: wlbs.en, ar: wlbs.ar });
        out.push({ key: `bmi-${i}-${p.id}`, labelKey: "datagen.f.bmi", en: bmi.bmi.en, ar: bmi.bmi.ar });
        out.push({ key: `bmic-${i}-${p.id}`, labelKey: "datagen.f.bmiCategory", en: bmi.category.en, ar: bmi.category.ar });
        out.push({ key: `bio-${i}-${p.id}`, labelKey: "datagen.f.bio", en: bio.en, ar: bio.ar });
        out.push({ key: `spl-${i}-${p.id}`, labelKey: "datagen.f.spokenLang", en: spl.en, ar: spl.ar });
        out.push({ key: `sig-${i}-${p.id}`, labelKey: "datagen.f.emailSignature", en: sig.en, ar: sig.ar });
        out.push({ key: `ecn-${i}-${p.id}`, labelKey: "datagen.f.emergencyName", en: ec.name.en, ar: ec.name.ar });
        out.push({ key: `ecr-${i}-${p.id}`, labelKey: "datagen.f.emergencyRelation", en: ec.relation.en, ar: ec.relation.ar });
        out.push({ key: `ecp-${i}-${p.id}`, labelKey: "datagen.f.emergencyPhone", en: ec.phone, ar: ec.phoneAr });
        const hc = generateHairColor();
        const ec2 = generateEyeColor();
        const shz = generateShoeSize();
        const mn2 = generateMaidenName(p.gender, p.last.en, p.last.ar);
        const hob = generateHobbies();
        const chd = generateChildren();
        out.push({ key: `gl-${i}-${p.id}`, labelKey: "datagen.f.genderLabel", en: generateGenderLabel(p.gender).en, ar: generateGenderLabel(p.gender).ar });
        out.push({ key: `hc-${i}-${p.id}`, labelKey: "datagen.f.hairColor", en: hc.en, ar: hc.ar });
        out.push({ key: `ec-${i}-${p.id}`, labelKey: "datagen.f.eyeColor", en: ec2.en, ar: ec2.ar });
        out.push({ key: `sh-${i}-${p.id}`, labelKey: "datagen.f.shoeSize", en: `${shz.eu} / ${shz.us}`, ar: `${shz.eu} / ${shz.us}` });
        out.push({ key: `mdn-${i}-${p.id}`, labelKey: "datagen.f.maidenName", en: mn2.en, ar: mn2.ar });
        out.push({ key: `hob-${i}-${p.id}`, labelKey: "datagen.f.hobbies", en: hob.en, ar: hob.ar });
        out.push({ key: `chd-${i}-${p.id}`, labelKey: "datagen.f.children", en: chd.labelEn, ar: chd.labelAr });
        out.push({ key: `pl2-${i}-${p.id}`, labelKey: "datagen.f.preferredLang", en: plng.en, ar: plng.ar });
        out.push({ key: `ch-${i}-${p.id}`, labelKey: "datagen.f.channel", en: chn.en, ar: chn.ar });
        const sysP = int(100, 165), diaP = int(60, 105);
        const pain = generatePainScore();
        const qsofa = calculateQsofa(int(12, 30), int(3, 15), sysP);
        const bpCat = categorizeBloodPressure(sysP, diaP);
        const bsa = calculateBsa(Number(h), Number(w));
        const ibw = calculateIdealWeight(Number(h), p.gender === "f" ? "female" : "male");
        const bmr = calculateBmr(Number(w), Number(h), int(18, 65), p.gender === "f" ? "female" : "male");
        const mapV = calculateMap(sysP, diaP);
        const shock = calculateShockIndex(int(60, 120), sysP);
        const glu = categorizeFastingGlucose(int(70, 220));
        const ldl = categorizeLdl(int(80, 250));
        const crcl = calculateCreatinineClearance(int(20, 85), Number(w), 1);
        const apg = calculateApgar(int(0, 2), int(0, 2), int(0, 2), int(0, 2), int(0, 2));
        const gcSV = calculateGcs(int(1, 4), int(1, 5), int(1, 6));
        const dose = calculateDrugRemaining(100, 6, int(0, 24));
        const tri = getPregnancyTrimester(int(1, 42));
        const bcompat = getBloodCompatibility(bl);
        const hrz = calculateHeartRateZones(30, 60);
        const macros = calculateMacroCalories(int(0, 150), int(0, 300), int(0, 120));
        out.push({ key: `wpain-${i}-${p.id}`, labelKey: "datagen.f.painScore", en: String(pain.score), ar: toArabicDigits(pain.score) });
        out.push({ key: `wpainc-${i}-${p.id}`, labelKey: "datagen.f.painBand", en: pain.category, ar: pain.category });
        out.push({ key: `wqsofa-${i}-${p.id}`, labelKey: "datagen.f.qsofaScore", en: `${qsofa.score} (${qsofa.risk})`, ar: `${toArabicDigits(qsofa.score)} (${qsofa.risk})` });
        out.push({ key: `wbp-${i}-${p.id}`, labelKey: "datagen.f.bpCategory", en: bpCat.category, ar: bpCat.category });
        out.push({ key: `wbsa-${i}-${p.id}`, labelKey: "datagen.f.bsaValue", en: String(bsa.bsaM2), ar: String(bsa.bsaM2) });
        out.push({ key: `wibw-${i}-${p.id}`, labelKey: "datagen.f.idealWeight", en: String(ibw.idealWeightKg), ar: toArabicDigits(ibw.idealWeightKg) });
        out.push({ key: `wbmr-${i}-${p.id}`, labelKey: "datagen.f.bmrValue", en: String(bmr.bmrKcalPerDay), ar: toArabicDigits(bmr.bmrKcalPerDay) });
        out.push({ key: `wmap-${i}-${p.id}`, labelKey: "datagen.f.mapValue", en: `${mapV.map} (${mapV.category})`, ar: `${toArabicDigits(mapV.map)} (${mapV.category})` });
        out.push({ key: `wshock-${i}-${p.id}`, labelKey: "datagen.f.shockIndex", en: `${shock.shockIndex} (${shock.flag})`, ar: `${toArabicDigits(shock.shockIndex)} (${shock.flag})` });
        out.push({ key: `wglu-${i}-${p.id}`, labelKey: "datagen.f.glucoseLevel", en: glu.category, ar: glu.category });
        out.push({ key: `wldl-${i}-${p.id}`, labelKey: "datagen.f.ldlLevel", en: ldl.category, ar: ldl.category });
        out.push({ key: `wcrcl-${i}-${p.id}`, labelKey: "datagen.f.creatinine", en: String(crcl.clearanceMlMin), ar: toArabicDigits(crcl.clearanceMlMin) });
        out.push({ key: `wapgar-${i}-${p.id}`, labelKey: "datagen.f.apgarScore", en: `${apg.score} (${apg.category})`, ar: `${toArabicDigits(apg.score)} (${apg.category})` });
        out.push({ key: `wgcs-${i}-${p.id}`, labelKey: "datagen.f.gcsTotal", en: `${gcSV.total} (${gcSV.severity})`, ar: `${toArabicDigits(gcSV.total)} (${gcSV.severity})` });
        out.push({ key: `wdose-${i}-${p.id}`, labelKey: "datagen.f.drugRemaining", en: String(dose.remainingMg), ar: toArabicDigits(dose.remainingMg) });
        out.push({ key: `wtri-${i}-${p.id}`, labelKey: "datagen.f.trimester", en: tri.trimester, ar: tri.trimester });
        out.push({ key: `wbc-${i}-${p.id}`, labelKey: "datagen.f.bloodCompat", en: bcompat.canDonateTo.join(","), ar: bcompat.canDonateTo.join(",") });
        out.push({ key: `whrt-${i}-${p.id}`, labelKey: "datagen.f.hrTarget", en: String(hrz.target), ar: toArabicDigits(hrz.target) });
        out.push({ key: `wmacro-${i}-${p.id}`, labelKey: "datagen.f.macroKcal", en: String(macros.totalKcal), ar: toArabicDigits(macros.totalKcal) });
      }
    } else if (cat === "location") {
      for (let i = 0; i < n; i++) {
        const pl = generatePlace(cc);
        const nat = generateNationality(pl.country, pickGender(g));
        const co = generateCoordinates(pl.city);
        const dist = generateDistrict();
        const reg = generateRegion(pl.country);
        const fl = generateFloor();
        const apt = generateApartment();
        const dms = generateCoordsDms(co.lat, co.lng);
        const lm = generateLandmark();
        const bb = generateBbox(pl.city);
        const dr = generateDeliveryRadius();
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
        const secNo = generateSecondaryNo();
        out.push({ key: `sn2-${pl.id}`, labelKey: "datagen.f.secondaryNo", en: secNo, ar: toArabicDigits(secNo) });
        out.push({ key: `la-${pl.id}`, labelKey: "datagen.f.latitude", en: co.lat, ar: toArabicDigits(co.lat) });
        out.push({ key: `lo-${pl.id}`, labelKey: "datagen.f.longitude", en: co.lng, ar: toArabicDigits(co.lng) });
        out.push({ key: `dms-${pl.id}`, labelKey: "datagen.f.coordsDms", en: dms.en, ar: dms.ar });
        out.push({ key: `lm-${pl.id}`, labelKey: "datagen.f.landmark", en: lm.name.en, ar: lm.name.ar });
        out.push({ key: `lmd-${pl.id}`, labelKey: "datagen.f.landmarkDist", en: lm.distanceEn, ar: lm.distanceAr });
        out.push({ key: `bbsw-${pl.id}`, labelKey: "datagen.f.bboxSw", en: `${bb.swLat},${bb.swLng}`, ar: `${toArabicDigits(bb.swLat)},${toArabicDigits(bb.swLng)}` });
        out.push({ key: `bbne-${pl.id}`, labelKey: "datagen.f.bboxNe", en: `${bb.neLat},${bb.neLng}`, ar: `${toArabicDigits(bb.neLat)},${toArabicDigits(bb.neLng)}` });
        out.push({ key: `dr-${pl.id}`, labelKey: "datagen.f.deliveryRadius", en: dr.en, ar: dr.ar });
        out.push({ key: `mp-${pl.id}`, labelKey: "datagen.f.mapsLink", en: generateMapsLink(co.lat, co.lng), ar: generateMapsLink(co.lat, co.lng) });
        out.push({ key: `gj-${pl.id}`, labelKey: "datagen.f.geoJson", en: generateGeoJson(co.lat, co.lng), ar: generateGeoJson(co.lat, co.lng) });
        out.push({ key: `tz-${pl.id}`, labelKey: "datagen.f.timezone", en: pl.country.timezone, ar: pl.country.timezone });
        const tzo = generateTzOffset(pl.country.timezone);
        const tza = generateTzAbbr(pl.country.timezone);
        const ltag = generateLocaleTag(pl.country.code);
        const ctn = generateContinent(pl.country.code);
        const elv = generateElevation();
        const cd = generateCityDistance(pl.country);
        out.push({ key: `tzo-${pl.id}`, labelKey: "datagen.f.tzOffset", en: `UTC${tzo}`, ar: `UTC${toArabicDigits(tzo)}` });
        out.push({ key: `tza-${pl.id}`, labelKey: "datagen.f.tzAbbr", en: tza, ar: tza });
        out.push({ key: `ct-${pl.id}`, labelKey: "datagen.f.continent", en: ctn.en, ar: ctn.ar });
        out.push({ key: `el-${pl.id}`, labelKey: "datagen.f.elevation", en: elv.en, ar: elv.ar });
        out.push({ key: `cd0-${pl.id}`, labelKey: "datagen.f.cityDistance", en: `${cd.fromEn} → ${cd.toEn}: ${cd.kmEn}`, ar: `${cd.fromAr} ← ${cd.toAr}: ${cd.kmAr}` });
        out.push({ key: `fe-${pl.id}`, labelKey: "datagen.f.flagEmoji", en: generateFlagEmoji(pl.country.code), ar: generateFlagEmoji(pl.country.code) });
        out.push({ key: `lt-${pl.id}`, labelKey: "datagen.f.localeTag", en: ltag, ar: ltag });
        out.push({ key: `cs-${pl.id}`, labelKey: "datagen.f.currencySymbol", en: pl.country.currency, ar: arabicCurrency(pl.country.currency) });
        const gh = encodeGeohash(Number(co.lat), Number(co.lng));
        const ghc = decodeGeohash(gh);
        const hav = calculateDistanceKm(24.7136, 46.6753, 21.4858, 39.1925);
        const dest = calculateDestinationPoint(0, 0, 90, (Math.PI * 6371) / 2);
        const brg = calculateBearing(24.7136, 46.6753, 21.4225, 39.8262);
        const comp = degreesToCompass(96);
        const qibla = calculateQibla(24.7136, 46.6753);
        const ghn = geohashNeighbors(gh);
        const pdms = parseDms("24°42'49.0\"N");
        out.push({ key: `ghh-${pl.id}`, labelKey: "datagen.f.geohash", en: gh, ar: gh });
        out.push({ key: `ghc-${pl.id}`, labelKey: "datagen.f.geohashCenter", en: `${ghc.latitude},${ghc.longitude}`, ar: `${ghc.latitude},${ghc.longitude}` });
        out.push({ key: `hav-${pl.id}`, labelKey: "datagen.f.haversine", en: `Riyadh→Jeddah: ${hav} km`, ar: `الرياض←جدة: ${toArabicDigits(hav)} كم` });
        out.push({ key: `dest-${pl.id}`, labelKey: "datagen.f.destPoint", en: `${dest.latitude},${dest.longitude}`, ar: `${dest.latitude},${dest.longitude}` });
        out.push({ key: `bear-${pl.id}`, labelKey: "datagen.f.bearing", en: `${brg.bearingDegrees}° ${brg.compass}`, ar: `${toArabicDigits(brg.bearingDegrees)}° ${brg.compass}` });
        out.push({ key: `comp-${pl.id}`, labelKey: "datagen.f.compass", en: comp.compass, ar: comp.compass });
        out.push({ key: `qib-${pl.id}`, labelKey: "datagen.f.qibla", en: `${qibla.bearingDegrees}° ${qibla.compass}`, ar: `${toArabicDigits(qibla.bearingDegrees)}° ${qibla.compass}` });
        out.push({ key: `dms-${pl.id}`, labelKey: "datagen.f.dmsParse", en: String(pdms.decimal), ar: toArabicDigits(pdms.decimal) });
        out.push({ key: `ghn-${pl.id}`, labelKey: "datagen.f.geohashNeighbors", en: `N:${ghn.n} E:${ghn.e} S:${ghn.s} W:${ghn.w}`, ar: `N:${ghn.n} E:${ghn.e} S:${ghn.s} W:${ghn.w}` });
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
        const sc = generateShortCode();
        const eno = generateEmergencyNo(p.place.country);
        const tw = generateTwitter(p.username);
        const ap2 = generateAltPhone(p.place.country);
        const pct2 = generatePreferredContactTime();
        const sc2 = generateSnapchat(p.username);
        const tk = generateTiktok(p.username);
        const ssp = generateSmsSender();
        const usd = generateUssd();
        const sip = generateSipUri(p.username, dom);
        const ig = generateInstagram(p.person.first.en, p.person.last.en);
        const fb = generateFacebook(p.person.first.en, p.person.last.en);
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
        out.push({ key: `tw-${p.id}`, labelKey: "datagen.f.twitter", en: tw, ar: tw });
        out.push({ key: `ap2-${p.id}`, labelKey: "datagen.f.altPhone", en: ap2, ar: toArabicDigits(ap2) });
        out.push({ key: `pct2-${p.id}`, labelKey: "datagen.f.contactTime", en: pct2.en, ar: pct2.ar });
        out.push({ key: `sc2-${p.id}`, labelKey: "datagen.f.snapchat", en: sc2, ar: sc2 });
        out.push({ key: `tk-${p.id}`, labelKey: "datagen.f.tiktok", en: tk, ar: tk });
        out.push({ key: `ssp-${p.id}`, labelKey: "datagen.f.smsSender", en: ssp, ar: ssp });
        out.push({ key: `usd-${p.id}`, labelKey: "datagen.f.ussd", en: usd, ar: usd });
        out.push({ key: `sip-${p.id}`, labelKey: "datagen.f.sipUri", en: sip, ar: sip });
        out.push({ key: `ig-${p.id}`, labelKey: "datagen.f.instagram", en: ig, ar: ig });
        out.push({ key: `fb-${p.id}`, labelKey: "datagen.f.facebook", en: fb, ar: fb });
        out.push({ key: `se-${p.id}`, labelKey: "datagen.f.supportEmail", en: generateRoleEmail("support", dom), ar: generateRoleEmail("support", dom) });
        out.push({ key: `ie-${p.id}`, labelKey: "datagen.f.infoEmail", en: generateRoleEmail("info", dom), ar: generateRoleEmail("info", dom) });
        out.push({ key: `sle-${p.id}`, labelKey: "datagen.f.salesEmail", en: generateRoleEmail("sales", dom), ar: generateRoleEmail("sales", dom) });
        out.push({ key: `sc-${p.id}`, labelKey: "datagen.f.shortCode", en: sc, ar: toArabicDigits(sc) });
        out.push({ key: `en-${p.id}`, labelKey: "datagen.f.emergencyNo", en: eno, ar: toArabicDigits(eno) });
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
        const prm = generatePrime(Math.max(2, lo), Math.max(3, hi));
        const qt = generateQueueTicket();
        const bno2 = generateBatchNo();
        const spd = generateSpeed();
        const ard = generateArDecimal(lo, Math.max(lo + 1, hi), Math.max(0, Math.min(3, decimals)));
        const fr = generateFraction(12);
        const rom = generateRoman(39);
        const lpct = generateLocalizedPercent(1);
        const ano = generateAccountNo();
        const ch = generateCardholder(p.first.en, p.last.en);
        const nb = generateNumberBases();
        const rat = generateRatio();
        const tmp = generateTemperature();
        const dst = generateDistanceKmMiles();
        const gpa = generateGpa();
        const mil = generateMileage();
        const sto = generateStorage();
        const ram2 = generateRam();
        const scr = generateScreenSize();
        void p;
        out.push({ key: `int-${i}`, labelKey: "datagen.f.int", en: iv, ar: toArabicDigits(iv) });
        out.push({ key: `neg-${i}`, labelKey: "datagen.f.negative", en: neg, ar: toArabicDigits(neg) });
        out.push({ key: `nw-${i}`, labelKey: "datagen.f.numberWords", en: `${nw.n} = ${nw.word.en}`, ar: `${toArabicDigits(nw.n)} = ${nw.word.ar}` });
        out.push({ key: `bl-${i}`, labelKey: "datagen.f.bool", en: bl.en, ar: bl.ar });
        out.push({ key: `ev-${i}`, labelKey: "datagen.f.even", en: ev, ar: toArabicDigits(ev) });
        out.push({ key: `od-${i}`, labelKey: "datagen.f.odd", en: od, ar: toArabicDigits(od) });
        out.push({ key: `mu-${i}`, labelKey: "datagen.f.multiple", en: mult, ar: toArabicDigits(mult) });
        out.push({ key: `prm-${i}`, labelKey: "datagen.f.prime", en: prm, ar: toArabicDigits(prm) });
        out.push({ key: `qt-${i}`, labelKey: "datagen.f.queueTicket", en: qt, ar: qt });
        out.push({ key: `bno2-${i}`, labelKey: "datagen.f.batchNo", en: bno2, ar: bno2 });
        out.push({ key: `spd-${i}`, labelKey: "datagen.f.speed", en: spd.en, ar: spd.ar });
        out.push({ key: `ad-${i}`, labelKey: "datagen.f.arDecimal", en: ard.en, ar: ard.ar });
        out.push({ key: `fr-${i}`, labelKey: "datagen.f.fraction", en: fr.en, ar: fr.ar });
        out.push({ key: `ro-${i}`, labelKey: "datagen.f.roman", en: rom.en, ar: rom.ar });
        out.push({ key: `lp-${i}`, labelKey: "datagen.f.localizedPercent", en: lpct.en, ar: lpct.ar });
        out.push({ key: `an-${i}`, labelKey: "datagen.f.accountNo", en: ano, ar: toArabicDigits(ano) });
        out.push({ key: `ch-${i}`, labelKey: "datagen.f.cardholder", en: ch, ar: ch });
        out.push({ key: `rt-${i}`, labelKey: "datagen.f.ratio", en: rat, ar: toArabicDigits(rat) });
        out.push({ key: `nd-${i}`, labelKey: "datagen.f.numberDec", en: nb.dec, ar: toArabicDigits(nb.dec) });
        out.push({ key: `nh-${i}`, labelKey: "datagen.f.numberHex", en: nb.hex, ar: nb.hex });
        out.push({ key: `nb-${i}`, labelKey: "datagen.f.numberBin", en: nb.bin, ar: toArabicDigits(nb.bin) });
        out.push({ key: `tp-${i}`, labelKey: "datagen.f.temperature", en: tmp.en, ar: tmp.ar });
        out.push({ key: `ds-${i}`, labelKey: "datagen.f.distance", en: dst.en, ar: dst.ar });
        out.push({ key: `gpa-${i}`, labelKey: "datagen.f.gpa", en: gpa.valueEn, ar: gpa.valueAr });
        out.push({ key: `grd-${i}`, labelKey: "datagen.f.grade", en: gpa.gradeEn, ar: gpa.gradeAr });
        out.push({ key: `mil-${i}`, labelKey: "datagen.f.mileage", en: mil.en, ar: mil.ar });
        out.push({ key: `sto-${i}`, labelKey: "datagen.f.storage", en: sto.en, ar: sto.ar });
        out.push({ key: `ram-${i}`, labelKey: "datagen.f.ram", en: ram2.en, ar: ram2.ar });
        out.push({ key: `scr-${i}`, labelKey: "datagen.f.screenSize", en: scr.en, ar: scr.ar });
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
        const cs = generateCreditScore();
        const gv = parseFloat(gpa.valueEn);
        const gpac = convertGpa(Number.isFinite(gv) ? gv : 4.5);
        const spd2 = convertSpeed(100, "knots", "kmh");
        const curCode = pick(["SAR", "KWD", "JPY", "USD"] as const);
        out.push({ key: `cscore-${i}`, labelKey: "datagen.f.creditScore", en: String(cs.score), ar: toArabicDigits(cs.score) });
        out.push({ key: `csband-${i}`, labelKey: "datagen.f.creditBand", en: cs.band, ar: cs.band });
        out.push({ key: `gpac-${i}`, labelKey: "datagen.f.gpaConverted", en: String(gpac.converted), ar: toArabicDigits(gpac.converted) });
        out.push({ key: `spd2-${i}`, labelKey: "datagen.f.speedConvert", en: `100 kn = ${spd2.converted} km/h`, ar: `100 عقدة = ${toArabicDigits(spd2.converted)} كم/س` });
        out.push({ key: `curd-${i}`, labelKey: "datagen.f.currencyDecimals", en: `${curCode}: ${getCurrencyDecimals(curCode)}`, ar: `${curCode}: ${toArabicDigits(getCurrencyDecimals(curCode))}` });
        out.push({ key: `curn-${i}`, labelKey: "datagen.f.currencyNumeric", en: `${curCode}: ${getCurrencyNumeric(curCode)}`, ar: `${curCode}: ${toArabicDigits(getCurrencyNumeric(curCode))}` });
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
        const ulid = generateUlid();
        const fp = generateFilePath();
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
        const lk = generateLicenseKey();
        const mc = generateMaskedCard(card.spaced);
        const eid = generateEmiratesId();
        const cnr = generateContainerNo();
        const bln = generateBlNumber();
        const aslug = generateArabicSlug(p.fullAr);
        const fv = generateFnv();
        const crn = generateCron();
        const cpn = generateCoupon();
        const ddom = generateDomain();
        const pl2 = generatePromoLink(cpn.code, ddom);
        const dlsku = generateProduct().sku;
        const dll = generateDeepLink(dlsku);
        const rfc = generateReferralCode();
        const rfl = generateReferralLink(rfc, ddom);
        const surl = generateShortUrl();
        const utm = generateUtm();
        const who = generateWebhook();
        const api = generateApiEndpoint();
        const fl = generateFlight();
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
        out.push({ key: `lk-${i}`, labelKey: "datagen.f.licenseKey", en: lk, ar: lk });
        out.push({ key: `mc-${i}`, labelKey: "datagen.f.maskedCard", en: mc, ar: mc });
        out.push({ key: `eid-${i}`, labelKey: "datagen.f.emiratesId", en: eid, ar: toArabicDigits(eid) });
        out.push({ key: `cnr-${i}`, labelKey: "datagen.f.containerNo", en: cnr, ar: cnr });
        out.push({ key: `bln-${i}`, labelKey: "datagen.f.blNumber", en: bln, ar: bln });
        out.push({ key: `aslug-${i}`, labelKey: "datagen.f.arabicSlug", en: aslug, ar: aslug });
        out.push({ key: `fnv0-${i}`, labelKey: "datagen.f.fnvInput", en: fv.input, ar: fv.input });
        out.push({ key: `fnv1-${i}`, labelKey: "datagen.f.fnvHash", en: fv.hash, ar: fv.hash });
        out.push({ key: `cro-${i}`, labelKey: "datagen.f.cron", en: crn.expr, ar: crn.expr });
        out.push({ key: `crod-${i}`, labelKey: "datagen.f.cronDesc", en: crn.desc.en, ar: crn.desc.ar });
        out.push({ key: `pl2-${i}`, labelKey: "datagen.f.promoLink", en: pl2, ar: pl2 });
        out.push({ key: `dll-${i}`, labelKey: "datagen.f.deepLink", en: dll, ar: dll });
        out.push({ key: `rfc-${i}`, labelKey: "datagen.f.referralCode", en: rfc, ar: rfc });
        out.push({ key: `rfl-${i}`, labelKey: "datagen.f.referralLink", en: rfl, ar: rfl });
        out.push({ key: `surl-${i}`, labelKey: "datagen.f.shortUrl", en: surl, ar: surl });
        out.push({ key: `utm-${i}`, labelKey: "datagen.f.utm", en: utm.full, ar: utm.full });
        out.push({ key: `utms-${i}`, labelKey: "datagen.f.utmSource", en: utm.source, ar: utm.source });
        out.push({ key: `who-${i}`, labelKey: "datagen.f.webhook", en: who.event, ar: who.event });
        out.push({ key: `whd-${i}`, labelKey: "datagen.f.webhookDesc", en: who.desc.en, ar: who.desc.ar });
        out.push({ key: `apie-${i}`, labelKey: "datagen.f.apiEndpoint", en: `${api.method} ${api.path} → ${api.status}`, ar: `${api.method} ${api.path} ← ${toArabicDigits(String(api.status))}` });
        out.push({ key: `pkg-${i}`, labelKey: "datagen.f.packageId", en: pkg, ar: pkg });
        out.push({ key: `fn-${i}`, labelKey: "datagen.f.fileName", en: fn, ar: fn });
        out.push({ key: `uuid-${i}`, labelKey: "datagen.f.uuid", en: uuid, ar: uuid });
        out.push({ key: `ulid-${i}`, labelKey: "datagen.f.ulid", en: ulid, ar: ulid });
        out.push({ key: `fp-${i}`, labelKey: "datagen.f.filePath", en: fp, ar: fp });
        out.push({ key: `mime-${i}`, labelKey: "datagen.f.mimeType", en: generateMimeType(fn), ar: generateMimeType(fn) });
        out.push({ key: `al-${i}`, labelKey: "datagen.f.alnum", en: al, ar: al });
        out.push({ key: `pw-${i}`, labelKey: "datagen.f.password", en: pw, ar: pw });
        out.push({ key: `sl-${i}`, labelKey: "datagen.f.slug", en: sl, ar: sl });
        out.push({ key: `hx-${i}`, labelKey: "datagen.f.hex", en: hx, ar: hx });
        out.push({ key: `otp-${i}`, labelKey: "datagen.f.otp", en: otp, ar: toArabicDigits(otp) });
        out.push({ key: `ib-${i}`, labelKey: "datagen.f.iban", en: ib, ar: ib });
        out.push({ key: `pl-${i}`, labelKey: "datagen.f.plate", en: plate, ar: plate });
        out.push({ key: `em-${i}`, labelKey: "datagen.f.email", en: em, ar: em });
        out.push({ key: `un-${i}`, labelKey: "datagen.f.username", en: un, ar: un });
        const csip = generateCusip();
        const sedl = generateSedol();
        const leiV = generateLei();
        const issnV = generateIssn();
        const upce = generateUpce();
        const uuid5 = generateUuidV5(`${p.first.en} ${p.last.en}`);
        const totp = generateTotpUri(em);
        const grav = generateGravatarUrl(em);
        const ifsc = generateIfsc();
        const qiban = generateQatarIban();
        const kiban = generateKuwaitIban();
        const oiban = generateOmanIban();
        const wif = generateWif();
        const ltc = generateLtc();
        const doge = generateDoge();
        const xrp = generateXrp();
        const tbtc = generateBtcTestnet();
        const p2sh = generateBtcP2sh();
        const segw = generateSegwit();
        const glat = int(-8900, 8900) / 100, glon = int(-17900, 17900) / 100;
        const nmea = generateNmeaGpgga(glat, glon);
        const nmeaP = parseNmeaGpgga(nmea);
        const nmer = generateNmeaRmc(glat, glon);
        const wifi = generateWifiQr(un, "secret123");
        const wifiP = parseWifiQr(wifi);
        const epc = generateEpcQr("ACME Ltd", qiban.replace(/\s+/g, ""), int(1, 9999));
        const epcP = parseEpcQr(epc);
        const llip = generateLinkLocalIpv6();
        const ula = generateUlaPrefix();
        const ptrR = generatePtrRecord(generateIpv4());
        const soln = generateSolicitedNode(llip);
        const dns = generateDnsRecord();
        out.push({ key: `csip-${i}`, labelKey: "datagen.f.cusip", en: csip, ar: csip });
        out.push({ key: `sedl-${i}`, labelKey: "datagen.f.sedol", en: sedl, ar: sedl });
        out.push({ key: `lei2-${i}`, labelKey: "datagen.f.lei", en: leiV, ar: leiV });
        out.push({ key: `issn-${i}`, labelKey: "datagen.f.issn", en: issnV, ar: issnV });
        out.push({ key: `upce-${i}`, labelKey: "datagen.f.upce", en: upce, ar: upce });
        out.push({ key: `upcx-${i}`, labelKey: "datagen.f.upceExpand", en: expandUpce(upce), ar: expandUpce(upce) });
        out.push({ key: `uu5-${i}`, labelKey: "datagen.f.uuid5", en: uuid5, ar: uuid5 });
        out.push({ key: `totp-${i}`, labelKey: "datagen.f.totpUri", en: totp, ar: totp });
        out.push({ key: `grav-${i}`, labelKey: "datagen.f.gravatar", en: grav, ar: grav });
        out.push({ key: `ifsc-${i}`, labelKey: "datagen.f.ifsc", en: ifsc, ar: ifsc });
        out.push({ key: `qiban-${i}`, labelKey: "datagen.f.qaIban", en: qiban, ar: qiban });
        out.push({ key: `kiban-${i}`, labelKey: "datagen.f.kwIban", en: kiban, ar: kiban });
        out.push({ key: `oiban-${i}`, labelKey: "datagen.f.omIban", en: oiban, ar: oiban });
        out.push({ key: `wif-${i}`, labelKey: "datagen.f.wif", en: wif, ar: wif });
        out.push({ key: `ltc-${i}`, labelKey: "datagen.f.ltc", en: ltc, ar: ltc });
        out.push({ key: `doge-${i}`, labelKey: "datagen.f.doge", en: doge, ar: doge });
        out.push({ key: `xrp-${i}`, labelKey: "datagen.f.xrp", en: xrp, ar: xrp });
        out.push({ key: `tbtc-${i}`, labelKey: "datagen.f.btcTestnet", en: tbtc, ar: tbtc });
        out.push({ key: `p2sh-${i}`, labelKey: "datagen.f.btcP2sh", en: p2sh, ar: p2sh });
        out.push({ key: `segw-${i}`, labelKey: "datagen.f.segwit", en: segw, ar: segw });
        out.push({ key: `segd-${i}`, labelKey: "datagen.f.segwitNet", en: detectCryptoNetwork(segw), ar: detectCryptoNetwork(segw) });
        out.push({ key: `nmea-${i}`, labelKey: "datagen.f.nmeaGpgga", en: nmea, ar: `${nmeaP.latitude},${nmeaP.longitude}` });
        out.push({ key: `nmer-${i}`, labelKey: "datagen.f.nmeaRmc", en: nmer, ar: nmer });
        out.push({ key: `wifi-${i}`, labelKey: "datagen.f.wifiQr", en: wifi, ar: wifiP.ssid });
        out.push({ key: `epc-${i}`, labelKey: "datagen.f.epcQr", en: epc.split("\n").join(" | "), ar: String(epcP.amount) });
        out.push({ key: `llip-${i}`, labelKey: "datagen.f.linkLocal", en: llip, ar: llip });
        out.push({ key: `ula-${i}`, labelKey: "datagen.f.ulaPrefix", en: ula, ar: ula });
        out.push({ key: `ptr-${i}`, labelKey: "datagen.f.ptrRecord", en: ptrR, ar: ptrR });
        out.push({ key: `soln-${i}`, labelKey: "datagen.f.solicitedNode", en: soln, ar: soln });
        out.push({ key: `mskem-${i}`, labelKey: "datagen.f.maskEmail", en: maskEmail(em), ar: maskEmail(em) });
        out.push({ key: `msknm-${i}`, labelKey: "datagen.f.maskName", en: maskName(`${p.first.en} ${p.last.en}`), ar: maskName(`${p.first.en} ${p.last.en}`) });
        out.push({ key: `dns-${i}`, labelKey: "datagen.f.dnsRecord", en: `${dns.type} ${dns.name} → ${dns.value}`, ar: `${dns.type} ${dns.name} → ${dns.value}` });
        out.push({ key: `norm-${i}`, labelKey: "datagen.f.normUrl", en: normalizeUrl("HTTPS://Example.COM:443/a/"), ar: parseUrl("HTTPS://Example.COM:443/a/").host });
        out.push({ key: `slugv-${i}`, labelKey: "datagen.f.slugValid", en: validateSlug(sl) ? "valid" : "invalid", ar: validateSlug(sl) ? "valid" : "invalid" });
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
        const fy = generateFiscalYear();
        const du2 = generateDaysUntil(180);
        const bwd = generateBusinessDays(30);
        const mb = generateMonthBounds();
        const doy = generateDayOfYear();
        const wb = generateWeekBounds();
        const qb = generateQuarterBounds();
        const ta = generateTimeAgo(72);
        const ann = generateAnniversary(20);
        const pd2 = generatePayday();
        const we2 = generateWeekendDay();
        const hol = generateHoliday();
        const ldy = generateLeapDay();
        const wty = generateWarranty(3);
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
        out.push({ key: `fy-${i}`, labelKey: "datagen.f.fiscalYear", en: fy.en, ar: fy.ar });
        out.push({ key: `du2-${i}`, labelKey: "datagen.f.daysUntil", en: `${du2.text.en} :: ${du2.date}`, ar: `${du2.text.ar} :: ${toArabicDigits(du2.date)}` });
        out.push({ key: `doy-${i}`, labelKey: "datagen.f.dayOfYear", en: `${doy.day} (${doy.date})`, ar: `${toArabicDigits(doy.day)} (${toArabicDigits(doy.date)})` });
        out.push({ key: `wbs-${i}`, labelKey: "datagen.f.weekStart", en: wb.start, ar: toArabicDigits(wb.start) });
        out.push({ key: `wbe-${i}`, labelKey: "datagen.f.weekEnd", en: wb.end, ar: toArabicDigits(wb.end) });
        out.push({ key: `qbs-${i}`, labelKey: "datagen.f.quarterStart", en: `${qb.quarter.en} ${qb.start}`, ar: `${qb.quarter.ar} ${toArabicDigits(qb.start)}` });
        out.push({ key: `qbe-${i}`, labelKey: "datagen.f.quarterEnd", en: `${qb.quarter.en} ${qb.end}`, ar: `${qb.quarter.ar} ${toArabicDigits(qb.end)}` });
        out.push({ key: `ta-${i}`, labelKey: "datagen.f.timeAgo", en: ta.en, ar: ta.ar });
        out.push({ key: `hd-${i}`, labelKey: "datagen.f.hireDate", en: ann.hireDate, ar: toArabicDigits(ann.hireDate) });
        out.push({ key: `yos-${i}`, labelKey: "datagen.f.yearsOfService", en: `${ann.years}y`, ar: `${toArabicDigits(ann.years)} سنة` });
        out.push({ key: `pe-${i}`, labelKey: "datagen.f.probationEnd", en: ann.probationEnd, ar: toArabicDigits(ann.probationEnd) });
        out.push({ key: `pd2-${i}`, labelKey: "datagen.f.payday", en: pd2, ar: toArabicDigits(pd2) });
        out.push({ key: `we2-${i}`, labelKey: "datagen.f.weekendDay", en: `${we2.day.en} (${we2.date})`, ar: `${we2.day.ar} (${toArabicDigits(we2.date)})` });
        out.push({ key: `hol-${i}`, labelKey: "datagen.f.holidayName", en: hol.name.en, ar: hol.name.ar });
        out.push({ key: `hold-${i}`, labelKey: "datagen.f.holidayDate", en: hol.date, ar: toArabicDigits(hol.date) });
        out.push({ key: `ldy-${i}`, labelKey: "datagen.f.leapDay", en: ldy, ar: toArabicDigits(ldy) });
        out.push({ key: `wpu-${i}`, labelKey: "datagen.f.warrantyPurchase", en: wty.purchase, ar: toArabicDigits(wty.purchase) });
        out.push({ key: `wyr-${i}`, labelKey: "datagen.f.warrantyYears", en: `${wty.years}y`, ar: `${toArabicDigits(wty.years)} سنوات` });
        out.push({ key: `wex-${i}`, labelKey: "datagen.f.warrantyExpiry", en: wty.expiry, ar: toArabicDigits(wty.expiry) });
        out.push({ key: `bws-${i}`, labelKey: "datagen.f.businessStart", en: bwd.start, ar: toArabicDigits(bwd.start) });
        out.push({ key: `bwe-${i}`, labelKey: "datagen.f.businessEnd", en: bwd.end, ar: toArabicDigits(bwd.end) });
        out.push({ key: `bwc-${i}`, labelKey: "datagen.f.businessDays", en: `${bwd.count} working days`, ar: `${toArabicDigits(String(bwd.count))} أيام عمل` });
        out.push({ key: `mbs-${i}`, labelKey: "datagen.f.monthStart", en: mb.first, ar: toArabicDigits(mb.first) });
        out.push({ key: `mbe-${i}`, labelKey: "datagen.f.monthEnd", en: mb.last, ar: toArabicDigits(mb.last) });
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
        out.push({ key: `east-${i}`, labelKey: "datagen.f.easter", en: getEasterDate(2026), ar: toArabicDigits(getEasterDate(2026)) });
        out.push({ key: `nthw-${i}`, labelKey: "datagen.f.nthWeekday", en: getNthWeekday(2026, 11, 4, 3).date ?? "", ar: toArabicDigits(getNthWeekday(2026, 11, 4, 3).date ?? "") });
        out.push({ key: `dura-${i}`, labelKey: "datagen.f.durationParsed", en: `${parseDuration("PT2H15M30S")}s`, ar: `${toArabicDigits(parseDuration("PT2H15M30S"))} ث` });
        out.push({ key: `cbd-${i}`, labelKey: "datagen.f.countBizDays", en: String(countBusinessDays("2026-01-04", "2026-01-08")), ar: toArabicDigits(countBusinessDays("2026-01-04", "2026-01-08")) });
        out.push({ key: `abd-${i}`, labelKey: "datagen.f.addBizDays", en: addBusinessDays("2026-01-04", 3), ar: toArabicDigits(addBusinessDays("2026-01-04", 3)) });
        out.push({ key: `nbd-${i}`, labelKey: "datagen.f.nextBizDay", en: getNextBusinessDay("2026-01-01"), ar: toArabicDigits(getNextBusinessDay("2026-01-01")) });
        out.push({ key: `lbd-${i}`, labelKey: "datagen.f.lastBizDay", en: getLastBusinessDay(2026, 1), ar: toArabicDigits(getLastBusinessDay(2026, 1)) });
        out.push({ key: `addm-${i}`, labelKey: "datagen.f.addMonths", en: addMonths("2026-01-31", 1), ar: toArabicDigits(addMonths("2026-01-31", 1)) });
        out.push({ key: `diffm-${i}`, labelKey: "datagen.f.diffMonths", en: String(diffInMonths("2026-01-15", "2026-04-14")), ar: toArabicDigits(diffInMonths("2026-01-15", "2026-04-14")) });
        out.push({ key: `addy-${i}`, labelKey: "datagen.f.addYears", en: addYears("2024-02-29", 1), ar: toArabicDigits(addYears("2024-02-29", 1)) });
        out.push({ key: `diffy-${i}`, labelKey: "datagen.f.diffYears", en: String(diffInYears("2020-06-15", "2026-06-14")), ar: toArabicDigits(diffInYears("2020-06-15", "2026-06-14")) });
        out.push({ key: `tzc-${i}`, labelKey: "datagen.f.tzConvert", en: convertTimeBetweenZones("2026-01-01 12:00", "Asia/Riyadh", "UTC").target, ar: toArabicDigits(convertTimeBetweenZones("2026-01-01 12:00", "Asia/Riyadh", "UTC").target) });
        out.push({ key: `wknd-${i}`, labelKey: "datagen.f.weekendDays", en: getWeekendDays("SA").join(","), ar: getWeekendDays("SA").join("،") });
        out.push({ key: `himl-${i}`, labelKey: "datagen.f.hijriMonthLen", en: `Ramadan 1447: ${hijriMonthLength(1447, 9)}`, ar: `رمضان 1447: ${toArabicDigits(hijriMonthLength(1447, 9))}` });
        out.push({ key: `hleap-${i}`, labelKey: "datagen.f.hijriLeap", en: isHijriLeapYear(1447) ? "leap" : "common", ar: isHijriLeapYear(1447) ? "كبيسة" : "بسيطة" });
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
        const pr = generatePasswordRules();
        const sr = generateStars();
        const so = generateStepOf(5);
        const sph = generateSearchPlaceholder();
        const cf = generateConfirm();
        const fh = generateFieldHint();
        const pg2 = generatePagination(10);
        const rc2 = generateResultsCount();
        const ps = generatePasswordStrength();
        const fs = generateFileSize();
        const wq = generateWords(2);
        const nr = generateNoResults(wq.en, wq.ar);
        const so2 = generateSortOption();
        const bc = generateBreadcrumb();
        const ni = generateNotifItem();
        const cm = generateChatMessage(p);
        const ck = generateCookieNotice();
        const nf = generateNotFound();
        const lt2 = generateLoadingText();
        const cc2 = generateCartCount(50);
        const nc = generateNotifCount(20);
        const sht = generateShareText(tprod.name.en, tprod.name.ar, `https://${generateDomain().split("/")[0]}/p/${tprod.sku}`);
        const ofl = generateOfflineNotice();
        const upd = generateUpdateNotice(generateSemver());
        const lli = generateLoginGreeting(p.first.en, p.first.ar, todayISO(-int(0, 30)));
        const td = generateTrialDays(14);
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
        out.push({ key: `pr-${i}`, labelKey: "datagen.f.passwordRules", en: pr.en, ar: pr.ar });
        out.push({ key: `sr-${i}`, labelKey: "datagen.f.stars", en: `${sr.stars} (${sr.rating}/5)`, ar: `${sr.stars} (${toArabicDigits(String(sr.rating))}/٥)` });
        out.push({ key: `so-${i}`, labelKey: "datagen.f.stepOf", en: so.en, ar: so.ar });
        out.push({ key: `sph-${i}`, labelKey: "datagen.f.searchPlaceholder", en: sph.en, ar: sph.ar });
        out.push({ key: `cf-${i}`, labelKey: "datagen.f.confirmAction", en: cf.en, ar: cf.ar });
        out.push({ key: `fh-${i}`, labelKey: "datagen.f.fieldHint", en: fh.en, ar: fh.ar });
        out.push({ key: `pg2-${i}`, labelKey: "datagen.f.pagination", en: pg2.en, ar: pg2.ar });
        out.push({ key: `rc2-${i}`, labelKey: "datagen.f.resultsCount", en: rc2.en, ar: rc2.ar });
        out.push({ key: `ps-${i}`, labelKey: "datagen.f.passwordStrength", en: ps.en, ar: ps.ar });
        out.push({ key: `fs-${i}`, labelKey: "datagen.f.fileSize", en: fs.en, ar: fs.ar });
        out.push({ key: `nr-${i}`, labelKey: "datagen.f.noResults", en: nr.en, ar: nr.ar });
        out.push({ key: `so2-${i}`, labelKey: "datagen.f.sortOption", en: so2.en, ar: so2.ar });
        out.push({ key: `bc-${i}`, labelKey: "datagen.f.breadcrumb", en: bc.en, ar: bc.ar });
        out.push({ key: `ni0-${i}`, labelKey: "datagen.f.notifTitle", en: ni.title.en, ar: ni.title.ar });
        out.push({ key: `ni1-${i}`, labelKey: "datagen.f.notifTime", en: ni.time.en, ar: ni.time.ar });
        out.push({ key: `cmf-${i}`, labelKey: "datagen.f.chatFrom", en: cm.fromEn, ar: cm.fromAr });
        out.push({ key: `cmt-${i}`, labelKey: "datagen.f.chatText", en: cm.textEn, ar: cm.textAr });
        out.push({ key: `cmti-${i}`, labelKey: "datagen.f.chatTime", en: cm.time, ar: toArabicDigits(cm.time) });
        out.push({ key: `ck-${i}`, labelKey: "datagen.f.cookieNotice", en: ck.en, ar: ck.ar });
        out.push({ key: `nf-${i}`, labelKey: "datagen.f.notFound", en: nf.en, ar: nf.ar });
        out.push({ key: `lt2-${i}`, labelKey: "datagen.f.loadingText", en: lt2.en, ar: lt2.ar });
        out.push({ key: `cc2-${i}`, labelKey: "datagen.f.cartCount", en: cc2.en, ar: cc2.ar });
        out.push({ key: `nc-${i}`, labelKey: "datagen.f.notifCount", en: nc.en, ar: nc.ar });
        out.push({ key: `sht-${i}`, labelKey: "datagen.f.shareText", en: sht.en, ar: sht.ar });
        out.push({ key: `ofl-${i}`, labelKey: "datagen.f.offlineNotice", en: ofl.en, ar: ofl.ar });
        out.push({ key: `upd-${i}`, labelKey: "datagen.f.updateNotice", en: upd.en, ar: upd.ar });
        out.push({ key: `lli-${i}`, labelKey: "datagen.f.loginGreeting", en: lli.en, ar: lli.ar });
        out.push({ key: `tdy-${i}`, labelKey: "datagen.f.trialDays", en: td.en, ar: td.ar });
        const rt = estimateReadingTime(w.en);
        const lang = detectTextLanguage(`${w.en} ${w.ar}`);
        const xurls = extractUrls(`See https://example.com/a and http://x.co for ${w.en.split(" ")[0]}`);
        out.push({ key: `rtime-${i}`, labelKey: "datagen.f.readingTime", en: `${rt.words} words / ${rt.minutes} min`, ar: `${toArabicDigits(rt.words)} كلمة / ${toArabicDigits(rt.minutes)} دقيقة` });
        out.push({ key: `diac-${i}`, labelKey: "datagen.f.diacritics", en: stripArabicDiacritics("مَرْحَبًا"), ar: stripArabicDiacritics("مَرْحَبًا") });
        out.push({ key: `scr-${i}`, labelKey: "datagen.f.scriptDetect", en: detectTextScript(w.ar), ar: detectTextScript(w.ar) });
        out.push({ key: `lng-${i}`, labelKey: "datagen.f.langDetect", en: `${lang.script} → ${lang.likelyLanguage ?? "?"}`, ar: `${lang.script} → ${lang.likelyLanguage ?? "؟"}` });
        out.push({ key: `xurl-${i}`, labelKey: "datagen.f.extractUrls", en: xurls.join(" "), ar: xurls.join(" ") });
        out.push({ key: `snk-${i}`, labelKey: "datagen.f.snakeCase", en: toSnakeCase("helloWorld Test"), ar: toSnakeCase("helloWorld Test") });
        out.push({ key: `cml-${i}`, labelKey: "datagen.f.camelCase", en: toCamelCase("hello_world_test"), ar: toCamelCase("hello_world_test") });
        out.push({ key: `aiw-${i}`, labelKey: "datagen.f.amountWords", en: amountInWords(int(1, 5000)), ar: amountInWords(int(1, 5000)) });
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
        const ps = generatePayslip(p.place.country);
        const de = generateDeliveryEta();
        const pl = generatePaymentLink(inv, p.company.en);
        const rfd = generateRefund(ordNo, rc.totalEn, rc.totalAr);
        const cm2 = generateCommission(p.place.country);
        const bs = generateBankStatement(p.place.country);
        const ln = generateLoan(p.place.country);
        const vc = generateVCard(p.person, p.title, p.job, p.company, p.phone, p.email);
        const dsc = generateDiscountedPrice(p.place.country);
        const bud = generateBudget(p.place.country);
        const stg = generateSalesTarget(p.place.country);
        const lv = generateLeaveBalance(30);
        const ovt = generateOvertime(p.place.country);
        const df = generateDeliveryFee();
        const shs = generateShipmentStatus(generateTracking(), randomPastISO(30));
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
        out.push({ key: `psb-${p.id}`, labelKey: "datagen.f.payslipBasic", en: ps.basicEn, ar: ps.basicAr });
        out.push({ key: `psa-${p.id}`, labelKey: "datagen.f.payslipAllowances", en: ps.allowancesEn, ar: ps.allowancesAr });
        out.push({ key: `psd-${p.id}`, labelKey: "datagen.f.payslipDeductions", en: ps.deductionsEn, ar: ps.deductionsAr });
        out.push({ key: `psn-${p.id}`, labelKey: "datagen.f.payslipNet", en: ps.netEn, ar: ps.netAr });
        out.push({ key: `deo-${p.id}`, labelKey: "datagen.f.deliveryOrder", en: de.order, ar: toArabicDigits(de.order) });
        out.push({ key: `dee-${p.id}`, labelKey: "datagen.f.deliveryEta", en: de.eta, ar: de.etaAr });
        out.push({ key: `plk-${p.id}`, labelKey: "datagen.f.paymentLink", en: pl, ar: pl });
        out.push({ key: `dfc-${p.id}`, labelKey: "datagen.f.deliveryCart", en: df.cartEn, ar: df.cartAr });
        out.push({ key: `dft-${p.id}`, labelKey: "datagen.f.deliveryThreshold", en: df.thresholdEn, ar: df.thresholdAr });
        out.push({ key: `dff-${p.id}`, labelKey: "datagen.f.deliveryFee", en: df.feeEn, ar: df.feeAr });
        out.push({ key: `shm-${p.id}`, labelKey: "datagen.f.shipmentStatus", en: shs.en, ar: shs.ar });
        out.push({ key: `rfd-${p.id}`, labelKey: "datagen.f.refundFor", en: `${rfd.id} ← ${rfd.order} (${rfd.amountEn})`, ar: `${rfd.id} ← ${rfd.order} (${rfd.amountAr})` });
        out.push({ key: `comd-${p.id}`, labelKey: "datagen.f.commissionDeal", en: cm2.dealEn, ar: cm2.dealAr });
        out.push({ key: `comr-${p.id}`, labelKey: "datagen.f.commissionRate", en: cm2.rate, ar: toArabicDigits(cm2.rate) });
        out.push({ key: `coma-${p.id}`, labelKey: "datagen.f.commissionAmount", en: cm2.commissionEn, ar: cm2.commissionAr });
        out.push({ key: `bs0-${p.id}`, labelKey: "datagen.f.stmtLine", en: `${bs.lines[0]?.date} ${bs.lines[0]?.descEn} ${bs.lines[0]?.amountEn}`, ar: `${toArabicDigits(bs.lines[0]?.date ?? "")} ${bs.lines[0]?.descAr} ${bs.lines[0]?.amountAr}` });
        out.push({ key: `bs1-${p.id}`, labelKey: "datagen.f.stmtLine", en: `${bs.lines[1]?.date} ${bs.lines[1]?.descEn} ${bs.lines[1]?.amountEn}`, ar: `${toArabicDigits(bs.lines[1]?.date ?? "")} ${bs.lines[1]?.descAr} ${bs.lines[1]?.amountAr}` });
        out.push({ key: `bs2-${p.id}`, labelKey: "datagen.f.stmtLine", en: `${bs.lines[2]?.date} ${bs.lines[2]?.descEn} ${bs.lines[2]?.amountEn}`, ar: `${toArabicDigits(bs.lines[2]?.date ?? "")} ${bs.lines[2]?.descAr} ${bs.lines[2]?.amountAr}` });
        out.push({ key: `bsb-${p.id}`, labelKey: "datagen.f.stmtBalance", en: bs.balanceEn, ar: bs.balanceAr });
        out.push({ key: `la-${p.id}`, labelKey: "datagen.f.loanAmount", en: ln.amountEn, ar: ln.amountAr });
        out.push({ key: `lm-${p.id}`, labelKey: "datagen.f.loanMonths", en: `${ln.months} mo`, ar: `${toArabicDigits(ln.months)} شهر` });
        out.push({ key: `lr-${p.id}`, labelKey: "datagen.f.loanRate", en: ln.rate, ar: toArabicDigits(ln.rate) });
        out.push({ key: `lp2-${p.id}`, labelKey: "datagen.f.loanMonthly", en: ln.monthlyEn, ar: ln.monthlyAr });
        out.push({ key: `vc-${p.id}`, labelKey: "datagen.f.vcard", en: vc, ar: vc });
        out.push({ key: `dsc0-${p.id}`, labelKey: "datagen.f.discountedOriginal", en: dsc.originalEn, ar: dsc.originalAr });
        out.push({ key: `dsc1-${p.id}`, labelKey: "datagen.f.discountedFinal", en: `${dsc.finalEn} (-${dsc.pct})`, ar: `${dsc.finalAr} (-${toArabicDigits(dsc.pct)})` });
        out.push({ key: `dsc2-${p.id}`, labelKey: "datagen.f.discountedSave", en: dsc.saveEn, ar: dsc.saveAr });
        out.push({ key: `bud0-${p.id}`, labelKey: "datagen.f.budgetAllocated", en: bud.allocatedEn, ar: bud.allocatedAr });
        out.push({ key: `bud1-${p.id}`, labelKey: "datagen.f.budgetSpent", en: bud.spentEn, ar: bud.spentAr });
        out.push({ key: `bud2-${p.id}`, labelKey: "datagen.f.budgetRemaining", en: bud.remainingEn, ar: bud.remainingAr });
        out.push({ key: `stg0-${p.id}`, labelKey: "datagen.f.salesTarget", en: stg.targetEn, ar: stg.targetAr });
        out.push({ key: `stg1-${p.id}`, labelKey: "datagen.f.salesActual", en: stg.actualEn, ar: stg.actualAr });
        out.push({ key: `stg2-${p.id}`, labelKey: "datagen.f.salesPct", en: stg.pctEn, ar: stg.pctAr });
        out.push({ key: `lvt-${p.id}`, labelKey: "datagen.f.leaveTotal", en: lv.total, ar: localizeDays(lv.total) });
        out.push({ key: `lvu-${p.id}`, labelKey: "datagen.f.leaveUsed", en: lv.used, ar: localizeDays(lv.used) });
        out.push({ key: `lvr-${p.id}`, labelKey: "datagen.f.leaveRemaining", en: lv.remaining, ar: localizeDays(lv.remaining) });
        out.push({ key: `ovh-${p.id}`, labelKey: "datagen.f.overtimeHours", en: ovt.hours, ar: toArabicDigits(ovt.hours) });
        out.push({ key: `ovr-${p.id}`, labelKey: "datagen.f.overtimeRate", en: ovt.rateEn, ar: ovt.rateAr });
        out.push({ key: `ovt-${p.id}`, labelKey: "datagen.f.overtimeTotal", en: ovt.totalEn, ar: ovt.totalAr });
        out.push({ key: `sa-${p.id}`, labelKey: "datagen.f.salary", en: sal.en, ar: sal.ar });
        out.push({ key: `pm-${p.id}`, labelKey: "datagen.f.paymentMethod", en: pm.en, ar: pm.ar });
        out.push({ key: `cn-${p.id}`, labelKey: "datagen.f.cardNumber", en: card.spaced, ar: toArabicDigits(card.spaced) });
        out.push({ key: `pl-${p.id}`, labelKey: "datagen.f.plate", en: plate, ar: plate });
        out.push({ key: `em-${p.id}`, labelKey: "datagen.f.email", en: p.email, ar: p.email });
        out.push({ key: `or2-${p.id}`, labelKey: "datagen.f.ordinal", en: or.en, ar: or.ar });
        const vatC = calculateVat(1000, vatRate);
        const comp = compoundInterest(1000, 5, 1);
        const npv = calculateNpv(200, [100, 100, 100], 10);
        const be = calculateBreakEven(10000, 50, 30);
        const depA = calculateDepreciation(10000, 1000, 9);
        const div = calculateDividendYield(2.5, 50);
        const shr = calculateSharpeRatio(12, 4, 10);
        const bond = calculateBondPrice(1000, 5, 10, 5);
        const opt = calculateOptionPayoff("call", 100, 120, 5);
        const cif = calculateCif(10000, 800, 200);
        const fuel = calculateFuelCost(500, 8, 2.18);
        const vol = calculateVolumetricWeight(50, 40, 30);
        const ovtm = calculateOvertimePay(100, 2);
        const zak = calculateZakatOnGold(100, 300);
        const refe = generateReference();
        out.push({ key: `vatc-${p.id}`, labelKey: "datagen.f.vatCalc", en: String(vatC.gross), ar: toArabicDigits(vatC.gross) });
        out.push({ key: `comp-${p.id}`, labelKey: "datagen.f.compound", en: String(comp.amount), ar: toArabicDigits(comp.amount) });
        out.push({ key: `npvc-${p.id}`, labelKey: "datagen.f.npvCalc", en: String(npv.npv), ar: toArabicDigits(npv.npv) });
        out.push({ key: `bev-${p.id}`, labelKey: "datagen.f.breakEven", en: String(be.breakEvenUnits), ar: toArabicDigits(be.breakEvenUnits) });
        out.push({ key: `depr-${p.id}`, labelKey: "datagen.f.depreciation", en: String(depA.annual), ar: toArabicDigits(String(depA.annual)) });
        out.push({ key: `divy-${p.id}`, labelKey: "datagen.f.dividendYield", en: String(div), ar: toArabicDigits(div) });
        out.push({ key: `shrp-${p.id}`, labelKey: "datagen.f.sharpeRatio", en: String(shr.sharpe), ar: toArabicDigits(shr.sharpe) });
        out.push({ key: `bond-${p.id}`, labelKey: "datagen.f.bondPrice", en: String(bond.price), ar: toArabicDigits(String(bond.price)) });
        out.push({ key: `optc-${p.id}`, labelKey: "datagen.f.optionPayoff", en: String(opt.net), ar: toArabicDigits(opt.net) });
        out.push({ key: `cifv-${p.id}`, labelKey: "datagen.f.cifValue", en: String(cif), ar: toArabicDigits(cif) });
        out.push({ key: `fuel-${p.id}`, labelKey: "datagen.f.fuelCost", en: String(fuel.totalCost), ar: toArabicDigits(fuel.totalCost) });
        out.push({ key: `volw-${p.id}`, labelKey: "datagen.f.volumetric", en: String(vol), ar: toArabicDigits(vol) });
        out.push({ key: `ovtm-${p.id}`, labelKey: "datagen.f.overtimeCalc", en: String(ovtm), ar: toArabicDigits(ovtm) });
        out.push({ key: `zakg-${p.id}`, labelKey: "datagen.f.zakatGold", en: String(zak.zakat), ar: toArabicDigits(zak.zakat) });
        out.push({ key: `refc-${p.id}`, labelKey: "datagen.f.jobReference", en: refe.name, ar: refe.name });
        out.push({ key: `refco-${p.id}`, labelKey: "datagen.f.jobRefCompany", en: `${refe.title} @ ${refe.company}`, ar: `${refe.title} @ ${refe.company}` });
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

      <div className="muted" dir="auto" style={{ fontSize: 12, marginBottom: 8, display: "flex", alignItems: "center", gap: 5 }}><Link2 size={12} /> {t("datagen.hint")}</div>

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
