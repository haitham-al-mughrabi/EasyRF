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

// Wave-12 + previously unwired generators (docs / travel / health / edu).
import {
  generateAirline,
  generateAirport,
  generateAllergy,
  generateAttendance,
  generateBackInStock,
  generateBeneficiary,
  generateBirthdayGreeting,
  generateBorderNo,
  generateCertificate,
  generateCoinFlip,
  generateConversion,
  generateCourse,
  generateCreditNote,
  generateDebitNote,
  generateDeliveryInstructions,
  generateDiagnosis,
  generateDice,
  generateErrorCode,
  generateEventTicket,
  generateExamResult,
  generateFlightSearch,
  generateGiftMessage,
  generateHashtag,
  generateHijriToday,
  generateHolidayGreeting,
  generateHotelRoom,
  generateHotelSearch,
  generateJobAd,
  generateLottery,
  generateMeeting,
  generateMention,
  generateNationalAddress,
  generateNextWorkingDay,
  generateNickname,
  generatePassphrase,
  generatePnr,
  generatePlusCode,
  generatePrayerTimes,
  generatePrescription,
  generatePriceAlert,
  generatePriceFilter,
  generateProperty,
  generateRamadanCountdown,
  generateResidentId,
  generateSavingsGoal,
  generateSsid,
  generateStudentId,
  generateSuffix,
  generateSupplier,
  generateTrafficFine,
  generateUpcomingBirthday,
  generateValidationSummary,
  generateVehicle,
  generateVisaNo,
  generateWarehouse,
  generateWorkAnniversary,
  generateZakat,
  generateZodiac,
  // Wave-13 bulk expansion.
  generateAcademicYear,
  generateAltText,
  generateAttempts,
  generateBarcode39,
  generateBase64Of,
  generateBigInt,
  generateBoardingPass,
  generateCallback,
  generateCaption,
  generateCarRental,
  generateChangelog,
  generateContactHours,
  generateCuid,
  generateCustomerId,
  generateDeadline,
  generateDiscord,
  generateDoctorVisit,
  generateDosageSchedule,
  generateElapsed,
  generateFaqItem,
  generateFamilyRegistry,
  generateFibonacci,
  generateFrequentFlyer,
  generateGeneration,
  generateHeadline,
  generateHealthCardNo,
  generateHeartRate,
  generateInternship,
  generateInvoiceReminder,
  generateItinerary,
  generateJwtUnsigned,
  generateLibraryCard,
  generateLocalTime,
  generateMd5Of,
  generateMembership,
  generateMonthAgo,
  generateNanoId,
  generateNextWeekdayDate,
  generateObjectId,
  generatePlaceholderLong,
  generatePowerOfTwo,
  generateProgress,
  generatePronouns,
  generateProforma,
  generateRma,
  generateScholarship,
  generateScoreOutOf,
  generateSemester,
  generateShortName,
  generateSalutation,
  generateSha256Of,
  generateSkype,
  generateStockAlert,
  generateStreetOnly,
  generateTermsShort,
  generateThesis,
  generateTooltip,
  generateTranscript,
  generateTravelInsurance,
  generateUrbanType,
  generateVaccination,
  generateVendorRating,
  generateViber,
  generateWeekAgo,
  generateWhat3Words,
  generateWorkPermit,
  generateBirthCert,
  generateExitReentry,
  // Wave-14 bulk expansion 2.
  generateNameWithNickname,
  generateAgeInMonths,
  generateRetirementCountdown,
  generateDrivingEligibility,
  generateFloorCount,
  generateApartmentType,
  generateParkingSpot,
  generateCommute,
  generateBusinessCard,
  generateIvrMenu,
  generateAutoReply,
  generateSignatureHtml,
  generatePiDigits,
  generatePercentageOf,
  generateAverage,
  generateMedian,
  generateRangeCountdown,
  generateAesKey,
  generateSshFingerprint,
  generateBearerToken,
  generateSessionId,
  generateCsrfToken,
  generateWebhookSecret,
  generateUnixMs,
  generateIsoWeekDate,
  generateMoonPhase,
  generateHajjCountdown,
  generateWorkWeek,
  generatePushTitle,
  generatePushBody,
  generateSmsPromo,
  generateEmailSubject,
  generateAppReview,
  generateSurvey,
  generateTender,
  generateAuction,
  generateCashback,
  generateInstallments,
  generateWarrantyClaim,
  generatePassportValidity,
  generateLicenseValidity,
  generateVisaValidity,
  generateInsuranceCard,
  generateGateChange,
  generateDelay,
  generateBaggage,
  generateSeatChoice,
  generateTravelAlert,
  generateLabResult,
  generateRefill,
  generateSteps,
  generateSleep,
  generateDiploma,
  generateGradeReport,
  generateTuition,
  generateDorm,
  generateClub,
  // Wave-15 bulk expansion 3.
  generateNameUpper,
  generateNameLower,
  generateMonogram,
  generateLifeStage,
  generateBlockNo,
  generateBlockNoAr,
  generateVillaNo,
  generateOfficeNo,
  generateUnsubscribe,
  generateEmailFooter,
  generateCallScript,
  generateVoicemail,
  generateBinaryString,
  generateOctalString,
  generateHexNumber,
  generateScientific,
  generateShortId,
  generateApiSecret,
  generateJwtRefresh,
  generateMagicLink,
  generateYearBounds,
  generateDecade,
  generateFiscalQuarter,
  generatePayPeriod,
  generateWelcome,
  generateGoodbye,
  generateThankYou,
  generateSorry,
  generateCongrats,
  generateExpenseClaim,
  generateAssetTag,
  generateMaintenanceTicket,
  generateShiftSwap,
  generateCustomsDec,
  generateSecurityClearance,
  generateBuildingPermit,
  generateCheckin,
  generateUpgrade,
  generateDutyFree,
  generateTransit,
  generateBmiPrime,
  generateBloodDonation,
  generateCheckup,
  generateExamSchedule,
  generateAssignment,
  generateGpaTrend,
  // Wave-16 bulk expansion 4.
  generatePet,
  generateFavoriteSport,
  generateMapZoom,
  generateMapTile,
  generateCallDuration,
  generateMissedCalls,
  generateInboxCount,
  generateMinMax,
  generateSum,
  generatePalette,
  generateGradient,
  generateEmoji,
  generateWeekendCountdown,
  generateRefundMessage,
  generateCancellation,
  generateConfirmation,
  generateReminder,
  generateDamageReport,
  generateQualityCheck,
  generateKpi,
  generateResidencyExpiry,
  generateSponsorship,
  generateNoc,
  generateMiles,
  generateCompanion,
  generateMeal,
  generateHydration,
  generateCalories,
  generateMood,
  generateHonorRoll,
  generateParentMeeting,
  // Wave-17 focused additions.
  generateLuckyNumber,
  generateTableNumber,
  generateUpiId,
  generateGpiUetr,
  generateEidCountdown,
  generateHowTo,
  generateReleaseNotes,
  generateApproval,
  generateAuditTrail,
  generateGoldenVisa,
  generateLounge,
  generateFastTrack,
  generateCallLog,
  generateRoute,
  generateVaccineCert,
  generateFitnessGoal,
  generateStudyPlan,
  // Wave-18 QA / Agile pack.
  generateTestCaseId,
  generateBugId,
  generateRequirementId,
  generateSprintNumber,
  generateEpic,
  generateStoryPoints,
  generateSeverity,
  generatePriority,
  generateCommitHash,
  generateBranchName,
  generateTagName,
  generateTestSteps,
  generateExpectedActual,
  generateBugTitle,
  generateUserStory,
  generateIncident,
  generateChangeRequest,
  generateDeployment,
  generateTestPlan,
  generateTestReport,
  generateServingNow,
  generateCounterNo,
  generateBranchCode,
  // Wave-19 compact top-ups.
  generateDependents,
  generateBuildingName,
  generateGateNo,
  generateAfterHours,
  generateTokenNumber,
  generateDeviceFingerprint,
  generateSprintRange,
  generateAnnouncement,
  generateHandover,
  generatePoliceClearance,
  generateBoardingGroup,
  generateAllergyBand,
  generateReadingGoal,
  generateCoverage,
  generateFlakyRate,
  // Wave-20 compact top-ups 2.
  generateFamilyRole,
  generateParkingLevel,
  generateEntrance,
  generateChatId,
  generateTicketCode,
  generateFollowUp,
  generateIntro,
  generateCreditLimit,
  generateArchiveId,
  generateCabinBag,
  generatePulseOx,
  generateTestCycle,
  // Wave-21 ops IDs + flow notes.
  generateCallsign,
  generateFlightLevel,
  generateRunway,
  generateStand,
  generateQueuePosition,
  generateAppointmentNo,
  generateVisitNo,
  generateLabOrderId,
  generatePrescriptionId,
  generateReferralNote,
  generateDischargeSummary,
  generateAdmissionNote,
} from "./testData";

// Dock panel UI. Every row is built from a single paired record so the
// Arabic column can never drift from the English one (Ahmad ↔ أحمد,
// Riyadh ↔ الرياض, … — never Ahmad ↔ مايكل).

type Cat =
  | "profile" | "person" | "location" | "contact"
  | "numbers" | "strings" | "dates" | "text" | "business"
  | "docs" | "travel" | "health" | "edu" | "qa";

const CATS: Cat[] = [
  "profile", "person", "location", "contact",
  "numbers", "strings", "dates", "text", "business",
  "docs", "travel", "health", "edu", "qa",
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
        const nick = generateNickname(p.gender);
        const sfx = generateSuffix();
        const bpr2 = generateProfile(cc, g);
        const zod = generateZodiac(bpr2.birthdate);
        out.push({ key: `nick-${i}-${p.id}`, labelKey: "datagen.f.nickname", en: nick.en, ar: nick.ar });
        out.push({ key: `sfx-${i}-${p.id}`, labelKey: "datagen.f.suffix", en: sfx.en, ar: sfx.ar });
        out.push({ key: `fnSfx-${i}-${p.id}`, labelKey: "datagen.f.fullNameSuffix", en: `${p.fullEn} ${sfx.en}`, ar: `${p.fullAr} ${sfx.ar}` });
        out.push({ key: `zod-${i}-${p.id}`, labelKey: "datagen.f.zodiac", en: `${zod.en} (${bpr2.birthdate})`, ar: `${zod.ar} (${toArabicDigits(bpr2.birthdate)})` });
        const pron = generatePronouns(p.gender);
        const gen = generateGeneration(bpr2.birthdate);
        const sal = generateSalutation(title, p.first.en, p.first.ar, p.gender);
        const short = generateShortName(p.first.en, p.first.ar, p.last.en, p.last.ar);
        out.push({ key: `pron-${i}-${p.id}`, labelKey: "datagen.f.pronouns", en: pron.en, ar: pron.ar });
        out.push({ key: `genr-${i}-${p.id}`, labelKey: "datagen.f.generation", en: gen.en, ar: gen.ar });
        out.push({ key: `sal-${i}-${p.id}`, labelKey: "datagen.f.salutation", en: sal.en, ar: sal.ar });
        out.push({ key: `short-${i}-${p.id}`, labelKey: "datagen.f.shortName", en: short.en, ar: short.ar });
        const withNick = generateNameWithNickname(p, nick);
        const ageMo = generateAgeInMonths(bpr2.birthdate);
        const ret = generateRetirementCountdown(bpr2.birthdate, 60);
        const elig = generateDrivingEligibility(bpr2.birthdate);
        out.push({ key: `wnick-${i}-${p.id}`, labelKey: "datagen.f.nameWithNickname", en: withNick.en, ar: withNick.ar });
        out.push({ key: `agemo-${i}-${p.id}`, labelKey: "datagen.f.ageMonths", en: ageMo.en, ar: ageMo.ar });
        out.push({ key: `ret-${i}-${p.id}`, labelKey: "datagen.f.retirement", en: ret.en, ar: ret.ar });
        out.push({ key: `elig-${i}-${p.id}`, labelKey: "datagen.f.drivingEligibility", en: elig.en, ar: elig.ar });
        const nmUp = generateNameUpper(p.fullEn);
        const nmLo = generateNameLower(p.fullEn);
        const mono = generateMonogram(p.first.en, p.last.en);
        const stage = generateLifeStage(bpr2.birthdate);
        out.push({ key: `nmup-${i}-${p.id}`, labelKey: "datagen.f.nameUpper", en: nmUp, ar: nmUp });
        out.push({ key: `nmlo-${i}-${p.id}`, labelKey: "datagen.f.nameLower", en: nmLo, ar: nmLo });
        out.push({ key: `mono-${i}-${p.id}`, labelKey: "datagen.f.monogram", en: mono, ar: mono });
        out.push({ key: `stage-${i}-${p.id}`, labelKey: "datagen.f.lifeStage", en: stage.en, ar: stage.ar });
        const pet = generatePet();
        const sport = generateFavoriteSport();
        out.push({ key: `pet-${i}-${p.id}`, labelKey: "datagen.f.pet", en: `${pet.typeEn} ${pet.nameEn}`, ar: `${pet.typeAr} ${pet.nameAr}` });
        out.push({ key: `sport-${i}-${p.id}`, labelKey: "datagen.f.favoriteSport", en: sport.en, ar: sport.ar });
        const dep = generateDependents();
        out.push({ key: `dep-${i}-${p.id}`, labelKey: "datagen.f.dependents", en: dep.en, ar: dep.ar });
        const fam = generateFamilyRole();
        out.push({ key: `fam-${i}-${p.id}`, labelKey: "datagen.f.familyRole", en: fam.en, ar: fam.ar });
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
        const na = generateNationalAddress(pl, dist, secNo);
        const plus = generatePlusCode(Number(co.lat), Number(co.lng));
        const stOnly = generateStreetOnly();
        const w3w = generateWhat3Words();
        const urb = generateUrbanType();
        const ltime = generateLocalTime(pl.country.timezone);
        out.push({ key: `na-${pl.id}`, labelKey: "datagen.f.nationalAddress", en: na.en, ar: na.ar });
        out.push({ key: `plus-${pl.id}`, labelKey: "datagen.f.plusCode", en: plus, ar: plus });
        out.push({ key: `stonly-${pl.id}`, labelKey: "datagen.f.streetOnly", en: stOnly.en, ar: stOnly.ar });
        out.push({ key: `w3w-${pl.id}`, labelKey: "datagen.f.what3words", en: w3w, ar: w3w });
        out.push({ key: `urb-${pl.id}`, labelKey: "datagen.f.urbanType", en: urb.en, ar: urb.ar });
        out.push({ key: `ltime-${pl.id}`, labelKey: "datagen.f.localTime", en: ltime, ar: toArabicDigits(ltime) });
        const flc = generateFloorCount();
        const aptT = generateApartmentType();
        const park = generateParkingSpot();
        const commute = generateCommute(pl.city);
        out.push({ key: `flc-${pl.id}`, labelKey: "datagen.f.floorCount", en: `${flc} floors`, ar: `${toArabicDigits(flc)} طوابق` });
        out.push({ key: `aptt-${pl.id}`, labelKey: "datagen.f.apartmentType", en: aptT.en, ar: aptT.ar });
        out.push({ key: `park-${pl.id}`, labelKey: "datagen.f.parkingSpot", en: park.en, ar: park.ar });
        out.push({ key: `comm-${pl.id}`, labelKey: "datagen.f.commute", en: commute.en, ar: commute.ar });
        const blk = generateBlockNo();
        const vla = generateVillaNo();
        const off = generateOfficeNo();
        out.push({ key: `blk-${pl.id}`, labelKey: "datagen.f.blockNo", en: blk, ar: generateBlockNoAr(blk) });
        out.push({ key: `vla-${pl.id}`, labelKey: "datagen.f.villaNo", en: vla, ar: toArabicDigits(vla) });
        out.push({ key: `off-${pl.id}`, labelKey: "datagen.f.officeNo", en: `${off.office}, ${off.floor}`, ar: `${toArabicDigits(off.office)}, الدور ${toArabicDigits(off.floor.replace("Floor ", ""))}` });
        const yb = generateYearBounds();
        out.push({ key: `yb0-${pl.id}`, labelKey: "datagen.f.yearStart", en: yb.first, ar: toArabicDigits(yb.first) });
        out.push({ key: `yb1-${pl.id}`, labelKey: "datagen.f.yearEnd", en: yb.last, ar: toArabicDigits(yb.last) });
        void yb;
        const zoom = generateMapZoom();
        const tile = generateMapTile(18);
        const wc = generateWeekendCountdown();
        out.push({ key: `zoom-${pl.id}`, labelKey: "datagen.f.mapZoom", en: zoom, ar: toArabicDigits(zoom) });
        out.push({ key: `tile-${pl.id}`, labelKey: "datagen.f.mapTile", en: tile, ar: tile });
        out.push({ key: `wcd-${pl.id}`, labelKey: "datagen.f.weekendCountdown", en: wc.en, ar: wc.ar });
        const wcd = generateWeekendCountdown();
        const rdist = generateCityDistance(pl.country);
        const route = generateRoute(rdist.fromEn, rdist.fromAr, rdist.toEn, rdist.toAr);
        out.push({ key: `route-${pl.id}`, labelKey: "datagen.f.route", en: route.en, ar: route.ar });
        const bld = generateBuildingName();
        const gate = generateGateNo(40);
        out.push({ key: `bld-${pl.id}`, labelKey: "datagen.f.buildingName", en: bld.en, ar: bld.ar });
        out.push({ key: `gate-${pl.id}`, labelKey: "datagen.f.gateNo", en: gate, ar: toArabicDigits(gate) });
        const plvl = generateParkingLevel();
        const ent = generateEntrance();
        out.push({ key: `plvl-${pl.id}`, labelKey: "datagen.f.parkingLevel", en: plvl, ar: plvl });
        out.push({ key: `ent-${pl.id}`, labelKey: "datagen.f.entrance", en: ent.en, ar: ent.ar });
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
        const dc = generateDiscord(p.username);
        const SK = generateSkype(p.username);
        const vb = generateViber(p.phone);
        const chrs = generateContactHours();
        const cbk = generateCallback(p.phone);
        out.push({ key: `dc-${p.id}`, labelKey: "datagen.f.discord", en: dc.handle, ar: dc.handle });
        out.push({ key: `dcl-${p.id}`, labelKey: "datagen.f.discordLink", en: dc.link, ar: dc.link });
        out.push({ key: `skp-${p.id}`, labelKey: "datagen.f.skype", en: SK, ar: SK });
        out.push({ key: `vib-${p.id}`, labelKey: "datagen.f.viber", en: vb, ar: vb });
        out.push({ key: `chrs-${p.id}`, labelKey: "datagen.f.contactHours", en: chrs.en, ar: chrs.ar });
        out.push({ key: `cbk-${p.id}`, labelKey: "datagen.f.callback", en: cbk.en, ar: cbk.ar });
        const bcard = generateBusinessCard(p.person, p.title, p.job, p.company, p.phone, p.email);
        const ivr = generateIvrMenu();
        const ooo = generateAutoReply(3);
        const sigH = generateSignatureHtml(p.person, p.job, p.company, p.phone);
        out.push({ key: `bcard-${p.id}`, labelKey: "datagen.f.businessCard", en: bcard.en, ar: bcard.ar });
        out.push({ key: `ivr-${p.id}`, labelKey: "datagen.f.ivrMenu", en: ivr.en, ar: ivr.ar });
        out.push({ key: `ooo-${p.id}`, labelKey: "datagen.f.autoReply", en: ooo.en, ar: ooo.ar });
        out.push({ key: `sigh-${p.id}`, labelKey: "datagen.f.signatureHtml", en: sigH, ar: sigH });
        const unsub = generateUnsubscribe(p.email);
        const foot = generateEmailFooter(p.company.en, p.company.ar);
        const script = generateCallScript(p.person.first.en, p.person.first.ar, p.company.en, p.company.ar);
        const vm = generateVoicemail(p.phone);
        out.push({ key: `unsub-${p.id}`, labelKey: "datagen.f.unsubscribe", en: unsub, ar: unsub });
        out.push({ key: `foot-${p.id}`, labelKey: "datagen.f.emailFooter", en: foot.en, ar: foot.ar });
        out.push({ key: `cscript-${p.id}`, labelKey: "datagen.f.callScript", en: script.en, ar: script.ar });
        out.push({ key: `vm-${p.id}`, labelKey: "datagen.f.voicemail", en: vm.en, ar: vm.ar });
        const dur = generateCallDuration(60);
        const miss = generateMissedCalls(9);
        const inbox = generateInboxCount(99);
        out.push({ key: `dur-${p.id}`, labelKey: "datagen.f.callDuration", en: dur.en, ar: dur.ar });
        out.push({ key: `miss-${p.id}`, labelKey: "datagen.f.missedCalls", en: miss.en, ar: miss.ar });
        out.push({ key: `inbox-${p.id}`, labelKey: "datagen.f.inboxCount", en: inbox.en, ar: inbox.ar });
        const clog = generateCallLog();
        out.push({ key: `clog-${p.id}`, labelKey: "datagen.f.callLog", en: `${clog.dir.en} ${clog.duration.en} ${clog.when}`, ar: `${clog.dir.ar} ${clog.duration.ar} ${toArabicDigits(clog.when)}` });
        const ah = generateAfterHours(p.phone);
        out.push({ key: `ah-${p.id}`, labelKey: "datagen.f.afterHours", en: ah.en, ar: ah.ar });
        const chat = generateChatId();
        out.push({ key: `chat-${p.id}`, labelKey: "datagen.f.chatId", en: chat, ar: chat });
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
        const dice = generateDice(6);
        const coin = generateCoinFlip();
        const lotto = generateLottery(6, 49);
        out.push({ key: `dice-${i}`, labelKey: "datagen.f.dice", en: dice, ar: toArabicDigits(dice) });
        out.push({ key: `coin-${i}`, labelKey: "datagen.f.coinFlip", en: coin.en, ar: coin.ar });
        out.push({ key: `lotto-${i}`, labelKey: "datagen.f.lottery", en: lotto, ar: toArabicDigits(lotto) });
        const att = generateAttempts(5);
        const sc2 = generateScoreOutOf(100);
        const prog = generateProgress();
        const fib = generateFibonacci(8);
        const pow2 = generatePowerOfTwo(16);
        const bigi = generateBigInt(18);
        out.push({ key: `att-${i}`, labelKey: "datagen.f.attempts", en: att.en, ar: att.ar });
        out.push({ key: `sco-${i}`, labelKey: "datagen.f.scoreOutOf", en: sc2.text.en, ar: sc2.text.ar });
        out.push({ key: `prog-${i}`, labelKey: "datagen.f.progress", en: prog.en, ar: prog.ar });
        out.push({ key: `fib-${i}`, labelKey: "datagen.f.fibonacci", en: fib, ar: toArabicDigits(fib) });
        out.push({ key: `pow2-${i}`, labelKey: "datagen.f.powerOfTwo", en: pow2, ar: pow2 });
        out.push({ key: `bigi-${i}`, labelKey: "datagen.f.bigInt", en: bigi, ar: toArabicDigits(bigi) });
        const pi = generatePiDigits(5);
        const pctOf = generatePercentageOf(30, 1000);
        const avg = generateAverage(3, 100);
        const med = generateMedian(5, 100);
        const rc = generateRangeCountdown(10);
        out.push({ key: `pi-${i}`, labelKey: "datagen.f.pi", en: pi.en, ar: pi.ar });
        out.push({ key: `pctof-${i}`, labelKey: "datagen.f.percentageOf", en: pctOf.en, ar: pctOf.ar });
        out.push({ key: `avg-${i}`, labelKey: "datagen.f.average", en: avg.en, ar: avg.ar });
        out.push({ key: `med-${i}`, labelKey: "datagen.f.median", en: med, ar: toArabicDigits(med) });
        out.push({ key: `rcd-${i}`, labelKey: "datagen.f.countdown", en: rc.en, ar: rc.ar });
        const bin = generateBinaryString(8);
        const oct = generateOctalString(6);
        const hxn = generateHexNumber(65535);
        const sci = generateScientific();
        const decadeV = generateDecade();
        const fq = generateFiscalQuarter();
        const pp = generatePayPeriod();
        out.push({ key: `bin-${i}`, labelKey: "datagen.f.binary", en: bin, ar: toArabicDigits(bin) });
        out.push({ key: `oct-${i}`, labelKey: "datagen.f.octal", en: oct, ar: toArabicDigits(oct) });
        out.push({ key: `hxn-${i}`, labelKey: "datagen.f.hexNumber", en: hxn, ar: hxn });
        out.push({ key: `sci-${i}`, labelKey: "datagen.f.scientific", en: sci, ar: sci });
        out.push({ key: `decade-${i}`, labelKey: "datagen.f.decade", en: decadeV.en, ar: decadeV.ar });
        out.push({ key: `fq-${i}`, labelKey: "datagen.f.fiscalQuarter", en: fq.en, ar: fq.ar });
        out.push({ key: `pp-${i}`, labelKey: "datagen.f.payPeriod", en: pp.en, ar: pp.ar });
        const mm = generateMinMax(100);
        const sum = generateSum(1000);
        out.push({ key: `minmax-${i}`, labelKey: "datagen.f.minMax", en: `${mm.min}–${mm.max}`, ar: `${toArabicDigits(mm.min)}–${toArabicDigits(mm.max)}` });
        out.push({ key: `sum-${i}`, labelKey: "datagen.f.sum", en: sum.en, ar: sum.ar });
        const lucky = generateLuckyNumber(99);
        out.push({ key: `lucky-${i}`, labelKey: "datagen.f.luckyNumber", en: lucky.en, ar: lucky.ar });
        out.push({ key: `table-${i}`, labelKey: "datagen.f.tableNumber", en: generateTableNumber(30), ar: generateTableNumber(30) });
        const spr0 = int(1, 50);
        const sr = generateSprintRange(spr0);
        out.push({ key: `tokn-${i}`, labelKey: "datagen.f.tokenNumber", en: generateTokenNumber(999), ar: generateTokenNumber(999) });
        out.push({ key: `sprr-${i}`, labelKey: "datagen.f.sprintRange", en: `Sprint ${spr0}: ${sr.start} → ${sr.end}`, ar: `سبرنت ${toArabicDigits(String(spr0))}: ${toArabicDigits(sr.start)} ← ${toArabicDigits(sr.end)}` });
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
        const pp2 = generatePassphrase(4);
        const htag = generateHashtag(`${p.first.en} ${p.last.en}`);
        const mtn = generateMention(un);
        const al2 = generateAirline();
        out.push({ key: `pp2-${i}`, labelKey: "datagen.f.passphrase", en: pp2.en, ar: pp2.ar });
        out.push({ key: `htag-${i}`, labelKey: "datagen.f.hashtag", en: htag, ar: htag });
        out.push({ key: `mtn-${i}`, labelKey: "datagen.f.mention", en: mtn, ar: mtn });
        out.push({ key: `ssid-${i}`, labelKey: "datagen.f.ssid", en: generateSsid(), ar: generateSsid() });
        out.push({ key: `al2b-${i}`, labelKey: "datagen.f.airline", en: al2.en, ar: al2.ar });
        out.push({ key: `pnr2-${i}`, labelKey: "datagen.f.pnr", en: generatePnr(), ar: generatePnr() });
        const nano = generateNanoId(21);
        const oid = generateObjectId();
        const cuid = generateCuid();
        const jwtU = generateJwtUnsigned(un);
        const md5v = generateMd5Of(un);
        const shaV = generateSha256Of(un).slice(0, 32);
        const b64v = generateBase64Of(`${p.first.en} ${p.last.en}`);
        const bc39 = generateBarcode39(generateProduct().sku);
        out.push({ key: `nano-${i}`, labelKey: "datagen.f.nanoId", en: nano, ar: nano });
        out.push({ key: `oid-${i}`, labelKey: "datagen.f.objectId", en: oid, ar: oid });
        out.push({ key: `cuid-${i}`, labelKey: "datagen.f.cuid", en: cuid, ar: cuid });
        out.push({ key: `jwtU-${i}`, labelKey: "datagen.f.jwtUnsigned", en: jwtU, ar: jwtU });
        out.push({ key: `md5-${i}`, labelKey: "datagen.f.md5", en: md5v, ar: md5v });
        out.push({ key: `sha-${i}`, labelKey: "datagen.f.sha256", en: shaV, ar: shaV });
        out.push({ key: `b64o-${i}`, labelKey: "datagen.f.base64Of", en: b64v, ar: b64v });
        out.push({ key: `bc39-${i}`, labelKey: "datagen.f.barcode39", en: bc39, ar: bc39 });
        const aes = generateAesKey(256);
        const sshFp = generateSshFingerprint();
        const bear = generateBearerToken();
        const sess = generateSessionId();
        const csrf = generateCsrfToken();
        const whs = generateWebhookSecret();
        out.push({ key: `aes-${i}`, labelKey: "datagen.f.aesKey", en: aes, ar: aes });
        out.push({ key: `sshfp-${i}`, labelKey: "datagen.f.sshFingerprint", en: sshFp, ar: sshFp });
        out.push({ key: `bear-${i}`, labelKey: "datagen.f.bearerToken", en: bear, ar: bear });
        out.push({ key: `sess-${i}`, labelKey: "datagen.f.sessionId", en: sess, ar: sess });
        out.push({ key: `csrf-${i}`, labelKey: "datagen.f.csrfToken", en: csrf, ar: csrf });
        out.push({ key: `whs-${i}`, labelKey: "datagen.f.webhookSecret", en: whs, ar: whs });
        const sid = generateShortId();
        const sec = generateApiSecret();
        const refr = generateJwtRefresh();
        const magic = generateMagicLink(em);
        out.push({ key: `shid-${i}`, labelKey: "datagen.f.shortId", en: sid, ar: sid });
        out.push({ key: `apisec-${i}`, labelKey: "datagen.f.apiSecret", en: sec, ar: sec });
        out.push({ key: `refr-${i}`, labelKey: "datagen.f.jwtRefresh", en: refr, ar: refr });
        out.push({ key: `magic-${i}`, labelKey: "datagen.f.magicLink", en: magic, ar: magic });
        const yb2 = generateYearBounds();
        void yb2;
        const pal = generatePalette(5);
        const grad = generateGradient();
        const emo = generateEmoji();
        out.push({ key: `pal-${i}`, labelKey: "datagen.f.palette", en: pal, ar: pal });
        out.push({ key: `grad-${i}`, labelKey: "datagen.f.gradient", en: grad, ar: grad });
        out.push({ key: `emo-${i}`, labelKey: "datagen.f.emoji", en: `${emo.emoji} ${emo.nameEn}`, ar: `${emo.emoji} ${emo.nameAr}` });
        const upi = generateUpiId(un);
        const uetr = generateGpiUetr();
        const chFull = generateCommitHash();
        out.push({ key: `upi-${i}`, labelKey: "datagen.f.upiId", en: upi, ar: upi });
        out.push({ key: `uetr-${i}`, labelKey: "datagen.f.gpiUetr", en: uetr, ar: uetr });
        out.push({ key: `commit-${i}`, labelKey: "datagen.f.commitHash", en: chFull.slice(0, 12), ar: chFull.slice(0, 12) });
        const dfp = generateDeviceFingerprint();
        out.push({ key: `dfp-${i}`, labelKey: "datagen.f.deviceFingerprint", en: dfp, ar: dfp });
        const tix = generateTicketCode();
        out.push({ key: `tix-${i}`, labelKey: "datagen.f.ticketCode", en: tix, ar: tix });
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
        const nwd = generateNextWorkingDay(todayISO(0));
        const hijT = generateHijriToday();
        const ram = generateRamadanCountdown();
        const pry = generatePrayerTimes();
        out.push({ key: `nwd-${i}`, labelKey: "datagen.f.nextWorkingDay", en: nwd, ar: toArabicDigits(nwd) });
        out.push({ key: `hijt-${i}`, labelKey: "datagen.f.hijriToday", en: hijT.en, ar: hijT.ar });
        out.push({ key: `ramc-${i}`, labelKey: "datagen.f.ramadanCountdown", en: ram.text.en, ar: ram.text.ar });
        out.push({ key: `pry-${i}`, labelKey: "datagen.f.prayerTimes", en: `Fajr ${pry.fajr} · Dhuhr ${pry.dhuhr} · Asr ${pry.asr} · Maghrib ${pry.maghrib} · Isha ${pry.isha}`, ar: `الفجر ${toArabicDigits(pry.fajr)} · الظهر ${toArabicDigits(pry.dhuhr)} · العصر ${toArabicDigits(pry.asr)} · المغرب ${toArabicDigits(pry.maghrib)} · العشاء ${toArabicDigits(pry.isha)}` });
        const wAgo = generateWeekAgo();
        const mAgo = generateMonthAgo();
        const nxWd = generateNextWeekdayDate();
        const sem = generateSemester();
        const ay = generateAcademicYear();
        const dl = generateDeadline(14);
        const el = generateElapsed();
        out.push({ key: `wago-${i}`, labelKey: "datagen.f.weekAgo", en: wAgo, ar: toArabicDigits(wAgo) });
        out.push({ key: `mago-${i}`, labelKey: "datagen.f.monthAgo", en: mAgo, ar: toArabicDigits(mAgo) });
        out.push({ key: `nxwd-${i}`, labelKey: "datagen.f.nextWeekday", en: `${nxWd.day.en} ${nxWd.date}`, ar: `${nxWd.day.ar} ${toArabicDigits(nxWd.date)}` });
        out.push({ key: `sem-${i}`, labelKey: "datagen.f.semester", en: sem.en, ar: sem.ar });
        out.push({ key: `ay-${i}`, labelKey: "datagen.f.academicYear", en: ay.en, ar: ay.ar });
        out.push({ key: `ddl-${i}`, labelKey: "datagen.f.deadline", en: `${dl.date} (${dl.flag.en})`, ar: `${toArabicDigits(dl.date)} (${dl.flag.ar})` });
        out.push({ key: `elap-${i}`, labelKey: "datagen.f.elapsed", en: el.en, ar: el.ar });
        const ums = generateUnixMs();
        const isoW = generateIsoWeekDate();
        const moon = generateMoonPhase();
        const hajj = generateHajjCountdown();
        const ww = generateWorkWeek();
        out.push({ key: `ums-${i}`, labelKey: "datagen.f.unixMs", en: ums, ar: toArabicDigits(ums) });
        out.push({ key: `isow-${i}`, labelKey: "datagen.f.isoWeek", en: `${isoW.iso} (${isoW.date})`, ar: `${isoW.isoAr} (${toArabicDigits(isoW.date)})` });
        out.push({ key: `moon-${i}`, labelKey: "datagen.f.moonPhase", en: moon.en, ar: moon.ar });
        out.push({ key: `hajj-${i}`, labelKey: "datagen.f.hajjCountdown", en: hajj.text.en, ar: hajj.text.ar });
        out.push({ key: `ww-${i}`, labelKey: "datagen.f.workWeek", en: `${ww.sun} → ${ww.thu}`, ar: `${toArabicDigits(ww.sun)} ← ${toArabicDigits(ww.thu)}` });
        const yb3 = generateYearBounds();
        out.push({ key: `yfs-${i}`, labelKey: "datagen.f.yearStart", en: yb3.first, ar: toArabicDigits(yb3.first) });
        out.push({ key: `yls-${i}`, labelKey: "datagen.f.yearEnd", en: yb3.last, ar: toArabicDigits(yb3.last) });
        const eid = generateEidCountdown();
        out.push({ key: `eid-${i}`, labelKey: "datagen.f.eidCountdown", en: eid.text.en, ar: eid.text.ar });
        const ann2 = generateAnnouncement(todayISO(7));
        out.push({ key: `ann2-${i}`, labelKey: "datagen.f.announcement", en: ann2.en, ar: ann2.ar });
        const fu = generateFollowUp(14);
        out.push({ key: `fu-${i}`, labelKey: "datagen.f.followUp", en: fu.text.en, ar: fu.text.ar });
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
        const bdayIso = randomBirthdateISO(18, 65);
        const upc2 = generateUpcomingBirthday(bdayIso);
        const bgr = generateBirthdayGreeting(p.first.en, p.first.ar, Number(upc2.turning));
        const wag = generateWorkAnniversary(pr2.birthdate, pr2.company.en, pr2.company.ar);
        const perr = generateErrorCode();
        const pvs = generateValidationSummary(3);
        const pdi = generateDeliveryInstructions();
        const pgm = generateGiftMessage();
        const phg = generateHolidayGreeting();
        const bis = generateBackInStock(tprod.name.en, tprod.name.ar);
        const tpr = generateProduct();
        const pal = generatePriceAlert(tpr.name.en, tpr.name.ar, int(5, 50));
        const pflt = generatePriceFilter();
        out.push({ key: `bday-${i}`, labelKey: "datagen.f.birthdayDate", en: upc2.date, ar: toArabicDigits(upc2.date) });
        out.push({ key: `bdayt-${i}`, labelKey: "datagen.f.birthdayGreeting", en: bgr.en, ar: bgr.ar });
        out.push({ key: `wann-${i}`, labelKey: "datagen.f.workAnnText", en: wag.en, ar: wag.ar });
        out.push({ key: `perr-${i}`, labelKey: "datagen.f.errorCode", en: `${perr.code}: ${perr.messageEn}`, ar: `${perr.code}: ${perr.messageAr}` });
        out.push({ key: `pvs-${i}`, labelKey: "datagen.f.validationSummary", en: `${pvs.count} — ${pvs.textEn}`, ar: `${toArabicDigits(pvs.count)} — ${pvs.textAr}` });
        out.push({ key: `pdi-${i}`, labelKey: "datagen.f.deliveryInstructions", en: pdi.en, ar: pdi.ar });
        out.push({ key: `pgm-${i}`, labelKey: "datagen.f.giftMessage", en: pgm.en, ar: pgm.ar });
        out.push({ key: `phg-${i}`, labelKey: "datagen.f.holidayGreeting", en: phg.en, ar: phg.ar });
        out.push({ key: `bis-${i}`, labelKey: "datagen.f.backInStock", en: bis.en, ar: bis.ar });
        out.push({ key: `pal-${i}`, labelKey: "datagen.f.priceAlert", en: pal.en, ar: pal.ar });
        out.push({ key: `pflt2-${i}`, labelKey: "datagen.f.priceFilter", en: pflt.textEn, ar: pflt.textAr });
        const hl = generateHeadline();
        const cap = generateCaption(tprod.name.en, tprod.name.ar);
        const alt = generateAltText(tprod.name.en, tprod.name.ar);
        const tip = generateTooltip();
        const faq = generateFaqItem();
        const log = generateChangelog();
        const terms = generateTermsShort();
        const phL = generatePlaceholderLong();
        out.push({ key: `hl-${i}`, labelKey: "datagen.f.headline", en: hl.en, ar: hl.ar });
        out.push({ key: `cap-${i}`, labelKey: "datagen.f.caption", en: cap.en, ar: cap.ar });
        out.push({ key: `alt-${i}`, labelKey: "datagen.f.altText", en: alt.en, ar: alt.ar });
        out.push({ key: `tip-${i}`, labelKey: "datagen.f.tooltip", en: tip.en, ar: tip.ar });
        out.push({ key: `faqQ-${i}`, labelKey: "datagen.f.faqQuestion", en: faq.qEn, ar: faq.qAr });
        out.push({ key: `faqA-${i}`, labelKey: "datagen.f.faqAnswer", en: faq.aEn, ar: faq.aAr });
        out.push({ key: `log-${i}`, labelKey: "datagen.f.changelog", en: `v${log.version} — ${log.text.en}`, ar: log.text.ar });
        out.push({ key: `terms-${i}`, labelKey: "datagen.f.termsShort", en: terms.en, ar: terms.ar });
        out.push({ key: `phL-${i}`, labelKey: "datagen.f.placeholderLong", en: phL.en, ar: phL.ar });
        const pushT = generatePushTitle();
        const pb2 = generatePushBody(tprod.name.en, tprod.name.ar);
        const smsP = generateSmsPromo(generateCoupon().code, String(int(5, 30)));
        const subj = generateEmailSubject(generateOrderNo());
        const arev = generateAppReview();
        const surv = generateSurvey();
        out.push({ key: `pt-${i}`, labelKey: "datagen.f.pushTitle", en: pushT.en, ar: pushT.ar });
        out.push({ key: `pb2-${i}`, labelKey: "datagen.f.pushBody", en: pb2.en, ar: pb2.ar });
        out.push({ key: `smsp-${i}`, labelKey: "datagen.f.smsPromo", en: smsP.en, ar: smsP.ar });
        out.push({ key: `subj-${i}`, labelKey: "datagen.f.emailSubject", en: subj.en, ar: subj.ar });
        out.push({ key: `arev-${i}`, labelKey: "datagen.f.appReview", en: arev.en, ar: arev.ar });
        out.push({ key: `surv-${i}`, labelKey: "datagen.f.survey", en: surv.en, ar: surv.ar });
        const wel = generateWelcome(pr2.company.en, pr2.company.ar);
        const bye = generateGoodbye();
        const thx = generateThankYou(generateOrderNo());
        const sry = generateSorry();
        const con = generateCongrats();
        out.push({ key: `wel-${i}`, labelKey: "datagen.f.welcome", en: wel.en, ar: wel.ar });
        out.push({ key: `bye-${i}`, labelKey: "datagen.f.goodbye", en: bye.en, ar: bye.ar });
        out.push({ key: `thx-${i}`, labelKey: "datagen.f.thankYou", en: thx.en, ar: thx.ar });
        out.push({ key: `sry-${i}`, labelKey: "datagen.f.sorry", en: sry.en, ar: sry.ar });
        out.push({ key: `con-${i}`, labelKey: "datagen.f.congrats", en: con.en, ar: con.ar });
        const rfm = generateRefundMessage(generateOrderNo(), tprod.price, tprod.priceAr);
        const cxl = generateCancellation(generateOrderNo());
        const cfm = generateConfirmation(generatePnr(), todayISO(7));
        const rem = generateReminder(p.first.en, p.first.ar, todayISO(1));
        out.push({ key: `rfm-${i}`, labelKey: "datagen.f.refundMessage", en: rfm.en, ar: rfm.ar });
        out.push({ key: `cxl-${i}`, labelKey: "datagen.f.cancellation", en: cxl.en, ar: cxl.ar });
        out.push({ key: `cfm-${i}`, labelKey: "datagen.f.confirmation", en: cfm.en, ar: cfm.ar });
        out.push({ key: `rem-${i}`, labelKey: "datagen.f.reminder", en: rem.en, ar: rem.ar });
        const intro = generateIntro(p.first.en, p.first.ar, pr2.job.en, pr2.job.ar);
        out.push({ key: `intro-${i}`, labelKey: "datagen.f.intro", en: intro.en, ar: intro.ar });
        const how = generateHowTo();
        const rel = generateReleaseNotes();
        out.push({ key: `how-${i}`, labelKey: "datagen.f.howTo", en: `${how.title.en}: ${how.steps.map((s) => s.en).join(" ")}`, ar: `${how.title.ar}: ${how.steps.map((s) => s.ar).join(" ")}` });
        out.push({ key: `reln-${i}`, labelKey: "datagen.f.releaseNotes", en: `v${rel.version}: ${rel.notes.en}`, ar: rel.notes.ar });
      }
    } else if (cat === "business") {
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
        const conv = generateConversion();
        const zkt = generateZakat(p.place.country);
        const svg = generateSavingsGoal(p.place.country);
        const ben = generateBeneficiary();
        const evt = generateEventTicket();
        const ecr = generateErrorCode();
        const vsm = generateValidationSummary(5);
        const tfn = generateTrafficFine(p.place.country);
        const sup = generateSupplier(p.place.country);
        const wh = generateWarehouse(p.place.city);
        out.push({ key: `convp-${p.id}`, labelKey: "datagen.f.conversionPair", en: conv.pairEn, ar: conv.pairAr });
        out.push({ key: `conva-${p.id}`, labelKey: "datagen.f.conversionAmount", en: conv.amountEn, ar: conv.amountAr });
        out.push({ key: `convr-${p.id}`, labelKey: "datagen.f.conversionRate", en: conv.rate, ar: toArabicDigits(conv.rate) });
        out.push({ key: `convs-${p.id}`, labelKey: "datagen.f.conversionResult", en: conv.resultEn, ar: conv.resultAr });
        out.push({ key: `zkts-${p.id}`, labelKey: "datagen.f.zakatSavings", en: zkt.savingsEn, ar: zkt.savingsAr });
        out.push({ key: `zktd-${p.id}`, labelKey: "datagen.f.zakatDue", en: zkt.dueEn, ar: zkt.dueAr });
        out.push({ key: `svgt-${p.id}`, labelKey: "datagen.f.savingsTarget", en: svg.targetEn, ar: svg.targetAr });
        out.push({ key: `svgc-${p.id}`, labelKey: "datagen.f.savingsCurrent", en: svg.currentEn, ar: svg.currentAr });
        out.push({ key: `svgp-${p.id}`, labelKey: "datagen.f.savingsPct", en: `${svg.pct} complete`, ar: `اكتمال ${toArabicDigits(svg.pct)}٪` });
        out.push({ key: `benn-${p.id}`, labelKey: "datagen.f.beneficiaryNickname", en: ben.nicknameEn, ar: ben.nicknameAr });
        out.push({ key: `bena-${p.id}`, labelKey: "datagen.f.beneficiaryAccount", en: ben.account, ar: toArabicDigits(ben.account) });
        out.push({ key: `evtc-${p.id}`, labelKey: "datagen.f.eventCode", en: evt.code, ar: evt.code });
        out.push({ key: `evtn-${p.id}`, labelKey: "datagen.f.eventName", en: evt.eventEn, ar: evt.eventAr });
        out.push({ key: `tfnt-${p.id}`, labelKey: "datagen.f.trafficType", en: tfn.typeEn, ar: tfn.typeAr });
        out.push({ key: `tfna-${p.id}`, labelKey: "datagen.f.trafficAmount", en: tfn.amountEn, ar: tfn.amountAr });
        out.push({ key: `tfnt-${p.id}`, labelKey: "datagen.f.trafficTicket", en: tfn.ticket, ar: toArabicDigits(tfn.ticket) });
        out.push({ key: `supn-${p.id}`, labelKey: "datagen.f.supplier", en: sup.name.en, ar: sup.name.ar });
        out.push({ key: `supv-${p.id}`, labelKey: "datagen.f.supplierVat", en: sup.vat, ar: toArabicDigits(sup.vat) });
        out.push({ key: `supp-${p.id}`, labelKey: "datagen.f.supplierPhone", en: sup.phone, ar: toArabicDigits(sup.phone) });
        out.push({ key: `whc-${p.id}`, labelKey: "datagen.f.warehouseCode", en: wh.code, ar: wh.code });
        out.push({ key: `whn-${p.id}`, labelKey: "datagen.f.warehouseName", en: wh.name.en, ar: wh.name.ar });
        out.push({ key: `dbn-${p.id}`, labelKey: "datagen.f.debitNote", en: generateDebitNote(), ar: generateDebitNote() });
        out.push({ key: `crn2-${p.id}`, labelKey: "datagen.f.creditNote", en: generateCreditNote(), ar: generateCreditNote() });
        out.push({ key: `erc-${p.id}`, labelKey: "datagen.f.errorCode", en: `${ecr.code}: ${ecr.messageEn}`, ar: `${ecr.code}: ${ecr.messageAr}` });
        out.push({ key: `vld-${p.id}`, labelKey: "datagen.f.validationSummary", en: `${vsm.count} — ${vsm.textEn}`, ar: `${toArabicDigits(vsm.count)} — ${vsm.textAr}` });
        const pf = generatePriceFilter();
        out.push({ key: `pflt-${p.id}`, labelKey: "datagen.f.priceFilter", en: pf.textEn, ar: pf.textAr });
        const cid = generateCustomerId();
        const mem = generateMembership();
        const proforma = generateProforma();
        const rma = generateRma();
        const sAlert = generateStockAlert(5);
        const invRem = generateInvoiceReminder(inv, 60);
        const vRate = generateVendorRating();
        out.push({ key: `cid-${p.id}`, labelKey: "datagen.f.customerId", en: cid, ar: cid });
        out.push({ key: `mem-${p.id}`, labelKey: "datagen.f.membership", en: `${mem.tier.en} till ${mem.expiry}`, ar: `${mem.tier.ar} حتى ${toArabicDigits(mem.expiry)}` });
        out.push({ key: `prof-${p.id}`, labelKey: "datagen.f.proforma", en: proforma, ar: proforma });
        out.push({ key: `rma-${p.id}`, labelKey: "datagen.f.rma", en: rma, ar: rma });
        out.push({ key: `salert-${p.id}`, labelKey: "datagen.f.stockAlert", en: sAlert.text.en, ar: sAlert.text.ar });
        out.push({ key: `invrem-${p.id}`, labelKey: "datagen.f.invoiceReminder", en: invRem.en, ar: invRem.ar });
        out.push({ key: `vrate-${p.id}`, labelKey: "datagen.f.vendorRating", en: vRate.text.en, ar: vRate.text.ar });
        const tnd = generateTender();
        const auc = generateAuction();
        const cb = generateCashback(10);
        const inst = generateInstallments(12);
        const wcl = generateWarrantyClaim();
        out.push({ key: `tnd-${p.id}`, labelKey: "datagen.f.tender", en: `${tnd.no} due ${tnd.deadline}`, ar: `${tnd.no} حتى ${toArabicDigits(tnd.deadline)}` });
        out.push({ key: `auc-${p.id}`, labelKey: "datagen.f.auction", en: `${auc.startEn} → ${auc.currentEn} ends ${auc.ends}`, ar: `${auc.startAr} ← ${auc.currentAr} تنتهي ${toArabicDigits(auc.ends)}` });
        out.push({ key: `cb-${p.id}`, labelKey: "datagen.f.cashback", en: cb.en, ar: cb.ar });
        out.push({ key: `inst-${p.id}`, labelKey: "datagen.f.installments", en: `${inst.months} × ${inst.monthlyEn} = ${inst.totalEn}`, ar: `${toArabicDigits(inst.months)} × ${inst.monthlyAr} = ${inst.totalAr}` });
        out.push({ key: `wcl-${p.id}`, labelKey: "datagen.f.warrantyClaim", en: `${wcl.id} (${wcl.status.en})`, ar: `${wcl.id} (${wcl.status.ar})` });
        const exp2 = generateExpenseClaim();
        const ast = generateAssetTag();
        const mnt = generateMaintenanceTicket();
        const ssw = generateShiftSwap();
        out.push({ key: `exp2-${p.id}`, labelKey: "datagen.f.expenseClaim", en: `${exp2.id} ${exp2.amountEn} (${exp2.status.en})`, ar: `${exp2.id} ${exp2.amountAr} (${exp2.status.ar})` });
        out.push({ key: `ast-${p.id}`, labelKey: "datagen.f.assetTag", en: ast, ar: ast });
        out.push({ key: `mnt-${p.id}`, labelKey: "datagen.f.maintenanceTicket", en: `${mnt.id} (${mnt.status.en})`, ar: `${mnt.id} (${mnt.status.ar})` });
        out.push({ key: `ssw-${p.id}`, labelKey: "datagen.f.shiftSwap", en: ssw.en, ar: ssw.ar });
        const dmg = generateDamageReport();
        const qc = generateQualityCheck();
        const kpi = generateKpi();
        out.push({ key: `dmg-${p.id}`, labelKey: "datagen.f.damageReport", en: `${dmg.id} (${dmg.severity.en})`, ar: `${dmg.id} (${dmg.severity.ar})` });
        out.push({ key: `qc-${p.id}`, labelKey: "datagen.f.qualityCheck", en: `${qc.result.en}: ${qc.notes.en}`, ar: `${qc.result.ar}: ${qc.notes.ar}` });
        out.push({ key: `kpi-${p.id}`, labelKey: "datagen.f.kpi", en: kpi.en, ar: kpi.ar });
        const appr = generateApproval();
        const audit = generateAuditTrail();
        out.push({ key: `appr-${p.id}`, labelKey: "datagen.f.approval", en: `${appr.status.en} by ${appr.byEn} ${appr.date}`, ar: `${appr.status.ar} ${appr.byAr} ${toArabicDigits(appr.date)}` });
        out.push({ key: `audit-${p.id}`, labelKey: "datagen.f.auditTrail", en: audit.en, ar: audit.ar });
        const ho = generateHandover();
        out.push({ key: `ho-${p.id}`, labelKey: "datagen.f.handover", en: ho.en, ar: ho.ar });
        const clim = generateCreditLimit(p.place.country);
        const arc = generateArchiveId();
        out.push({ key: `clim-${p.id}`, labelKey: "datagen.f.creditLimit", en: clim.limitEn, ar: clim.limitAr });
        out.push({ key: `arc-${p.id}`, labelKey: "datagen.f.archiveId", en: arc, ar: arc });
      }
    } else if (cat === "docs") {
      for (let i = 0; i < n; i++) {
        const p = generateProfile(cc, g);
        const c = p.place.country;
        const nat = generateNationality(c, p.person.gender);
        const nid = generateNationalId(c.code);
        const iqama = generateResidentId();
        const pass = generatePassport(c.code);
        const visa = generateVisaNo();
        const border = generateBorderNo();
        const dl = generateDrivingLicense(c.code);
        const eid = generateEmiratesId();
        const vat = generateVatNumber(c.code);
        const cr = generateCommercialReg();
        const dist = generateDistrict();
        const sec = generateSecondaryNo();
        const na = generateNationalAddress(p.place, dist, sec);
        out.push({ key: `dnat-${p.id}`, labelKey: "datagen.f.nationality", en: nat.en, ar: nat.ar });
        out.push({ key: `dnid-${p.id}`, labelKey: "datagen.f.nationalId", en: nid, ar: toArabicDigits(nid) });
        out.push({ key: `diq-${p.id}`, labelKey: "datagen.f.residentId", en: iqama, ar: toArabicDigits(iqama) });
        out.push({ key: `dpass-${p.id}`, labelKey: "datagen.f.passport", en: pass, ar: pass });
        out.push({ key: `dvisa-${p.id}`, labelKey: "datagen.f.visaNo", en: visa, ar: visa });
        out.push({ key: `dbord-${p.id}`, labelKey: "datagen.f.borderNo", en: border, ar: toArabicDigits(border) });
        out.push({ key: `ddl-${p.id}`, labelKey: "datagen.f.drivingLicense", en: dl, ar: dl });
        out.push({ key: `deid-${p.id}`, labelKey: "datagen.f.emiratesId", en: eid, ar: toArabicDigits(eid) });
        out.push({ key: `dvat-${p.id}`, labelKey: "datagen.f.vat", en: vat, ar: toArabicDigits(vat) });
        out.push({ key: `dcr-${p.id}`, labelKey: "datagen.f.cr", en: cr, ar: toArabicDigits(cr) });
        out.push({ key: `dna-${p.id}`, labelKey: "datagen.f.nationalAddress", en: na.en, ar: na.ar });
        out.push({ key: `dsec-${p.id}`, labelKey: "datagen.f.secondaryNo", en: sec, ar: toArabicDigits(sec) });
        const wp = generateWorkPermit();
        const hcNo = generateHealthCardNo();
        const fam = generateFamilyRegistry();
        const bc = generateBirthCert();
        const er = generateExitReentry();
        out.push({ key: `dwp-${p.id}`, labelKey: "datagen.f.workPermit", en: `${wp.number} till ${wp.expiry}`, ar: `${wp.number} حتى ${toArabicDigits(wp.expiry)}` });
        out.push({ key: `dhc-${p.id}`, labelKey: "datagen.f.healthCardNo", en: hcNo, ar: hcNo });
        out.push({ key: `dfam-${p.id}`, labelKey: "datagen.f.familyRegistry", en: fam, ar: toArabicDigits(fam) });
        out.push({ key: `dbc-${p.id}`, labelKey: "datagen.f.birthCert", en: bc, ar: bc });
        out.push({ key: `der-${p.id}`, labelKey: "datagen.f.exitReentry", en: `${er.visa} valid till ${er.validUntil}`, ar: `${er.visa} صالحة حتى ${toArabicDigits(er.validUntil)}` });
        const ppV = generatePassportValidity(c.code);
        const dlV = generateLicenseValidity(c.code);
        const vsV = generateVisaValidity();
        const insC = generateInsuranceCard();
        out.push({ key: `ppv-${p.id}`, labelKey: "datagen.f.passportValidity", en: `${ppV.number} till ${ppV.expiry}`, ar: `${ppV.number} حتى ${toArabicDigits(ppV.expiry)}` });
        out.push({ key: `dlv-${p.id}`, labelKey: "datagen.f.licenseValidity", en: `${dlV.number} till ${dlV.expiry}`, ar: `${dlV.number} حتى ${toArabicDigits(dlV.expiry)}` });
        out.push({ key: `vsv-${p.id}`, labelKey: "datagen.f.visaValidity", en: `${vsV.visa} ${vsV.entries.en} ${vsV.stay}`, ar: `${vsV.visa} ${vsV.entries.ar} ${toArabicDigits(vsV.stay)}` });
        out.push({ key: `insc-${p.id}`, labelKey: "datagen.f.insuranceCard", en: `${insC.policy} till ${insC.expiry}`, ar: `${insC.policy} حتى ${toArabicDigits(insC.expiry)}` });
        const cus = generateCustomsDec();
        const clr = generateSecurityClearance();
        const bpmt = generateBuildingPermit();
        out.push({ key: `cus-${p.id}`, labelKey: "datagen.f.customsDec", en: `${cus.no} duty ${cus.dutyEn}`, ar: `${cus.no} رسوم ${cus.dutyAr}` });
        out.push({ key: `clr-${p.id}`, labelKey: "datagen.f.securityClearance", en: clr.en, ar: clr.ar });
        out.push({ key: `bpmt-${p.id}`, labelKey: "datagen.f.buildingPermit", en: `${bpmt.no} till ${bpmt.expiry}`, ar: `${bpmt.no} حتى ${toArabicDigits(bpmt.expiry)}` });
        const re = generateResidencyExpiry();
        const sp = generateSponsorship();
        const noc = generateNoc();
        out.push({ key: `re-${p.id}`, labelKey: "datagen.f.residencyExpiry", en: `${re.id} till ${re.expiry}`, ar: `${toArabicDigits(re.id)} حتى ${toArabicDigits(re.expiry)}` });
        out.push({ key: `spn-${p.id}`, labelKey: "datagen.f.sponsorship", en: `${sp.sponsorEn} (${sp.id})`, ar: `${sp.sponsorAr} (${sp.id})` });
        out.push({ key: `noc-${p.id}`, labelKey: "datagen.f.noc", en: `${noc.no} (${noc.purpose.en})`, ar: `${noc.no} (${noc.purpose.ar})` });
        const gv = generateGoldenVisa();
        out.push({ key: `gv-${p.id}`, labelKey: "datagen.f.goldenVisa", en: `${gv.number} ${gv.years}y till ${gv.expiry}`, ar: `${gv.number} ${toArabicDigits(gv.years)}سنوات حتى ${toArabicDigits(gv.expiry)}` });
        const pcc = generatePoliceClearance();
        out.push({ key: `pcc-${p.id}`, labelKey: "datagen.f.policeClearance", en: pcc.en, ar: pcc.ar });
      }
    } else if (cat === "travel") {
      for (let i = 0; i < n; i++) {
        const p = generateProfile(cc, g);
        const al = generateAirline();
        const pnr = generatePnr();
        const fl = generateFlight();
        const fs = generateFlightSearch();
        const hs = generateHotelSearch(p.place.country);
        const room = generateHotelRoom();
        const ap = generateAirport();
        const trk = generateTracking();
        const awb = generateAwb();
        const cnr = generateContainerNo();
        const bln = generateBlNumber();
        const shs = generateShipmentStatus(trk, randomPastISO(30));
        const veh = generateVehicle(p.place.country);
        const co = generateCoordinates(p.place.city);
        const plus = generatePlusCode(Number(co.lat), Number(co.lng));
        const de = generateDeliveryEta();
        out.push({ key: `tap-${i}`, labelKey: "datagen.f.airportCode", en: ap.code, ar: ap.code });
        out.push({ key: `tac-${i}`, labelKey: "datagen.f.airportCity", en: ap.city.en, ar: ap.city.ar });
        out.push({ key: `tal-${i}`, labelKey: "datagen.f.airline", en: al.en, ar: al.ar });
        out.push({ key: `tpnr-${i}`, labelKey: "datagen.f.pnr", en: pnr, ar: pnr });
        out.push({ key: `tfl-${i}`, labelKey: "datagen.f.flight", en: fl.flightNo, ar: fl.flightNo });
        out.push({ key: `tst-${i}`, labelKey: "datagen.f.seat", en: fl.seat, ar: fl.seat });
        out.push({ key: `tgt-${i}`, labelKey: "datagen.f.gate", en: fl.gate, ar: fl.gate });
        out.push({ key: `tff-${i}`, labelKey: "datagen.f.flightFrom", en: `${fs.fromCode} ${fs.fromEn}`, ar: `${fs.fromCode} ${fs.fromAr}` });
        out.push({ key: `tft-${i}`, labelKey: "datagen.f.flightTo", en: `${fs.toCode} ${fs.toEn}`, ar: `${fs.toCode} ${fs.toAr}` });
        out.push({ key: `tfd-${i}`, labelKey: "datagen.f.flightDate", en: fs.date, ar: toArabicDigits(fs.date) });
        out.push({ key: `tfp-${i}`, labelKey: "datagen.f.flightPax", en: `${fs.passengers} pax (${fs.cabinEn})`, ar: `${toArabicDigits(fs.passengers)} (${fs.cabinAr})` });
        out.push({ key: `thc-${i}`, labelKey: "datagen.f.hotelCity", en: hs.cityEn, ar: hs.cityAr });
        out.push({ key: `thd-${i}`, labelKey: "datagen.f.hotelDates", en: `${hs.checkin} → ${hs.checkout} (${hs.nights}n)`, ar: `${toArabicDigits(hs.checkin)} ← ${toArabicDigits(hs.checkout)} (${toArabicDigits(hs.nights)}ل)` });
        out.push({ key: `thr-${i}`, labelKey: "datagen.f.hotelRoom", en: `${room.typeEn} / ${room.bedEn} / ${room.viewEn}`, ar: `${room.typeAr} / ${room.bedAr} / ${room.viewAr}` });
        out.push({ key: `ttrk-${i}`, labelKey: "datagen.f.tracking", en: trk, ar: trk });
        out.push({ key: `tawb-${i}`, labelKey: "datagen.f.awb", en: awb, ar: toArabicDigits(awb) });
        out.push({ key: `tcnr-${i}`, labelKey: "datagen.f.containerNo", en: cnr, ar: cnr });
        out.push({ key: `tbl-${i}`, labelKey: "datagen.f.blNumber", en: bln, ar: bln });
        out.push({ key: `tsh-${i}`, labelKey: "datagen.f.shipmentStatus", en: shs.en, ar: shs.ar });
        out.push({ key: `tvh-${i}`, labelKey: "datagen.f.vehicle", en: `${veh.makeEn} ${veh.model} ${veh.year} (${veh.colorEn})`, ar: `${veh.makeAr} ${veh.model} ${veh.year} (${veh.colorAr})` });
        out.push({ key: `tvp-${i}`, labelKey: "datagen.f.vehiclePlate", en: veh.plate, ar: veh.plate });
        out.push({ key: `tpl-${i}`, labelKey: "datagen.f.plusCode", en: plus, ar: plus });
        out.push({ key: `teta-${i}`, labelKey: "datagen.f.deliveryEta", en: `${de.order} → ${de.eta}`, ar: `${toArabicDigits(de.order)} ← ${de.etaAr}` });
        const bp = generateBoardingPass();
        const itin = generateItinerary();
        const rental = generateCarRental(p.place.country);
        const tins = generateTravelInsurance();
        const ff = generateFrequentFlyer();
        out.push({ key: `tbp-${i}`, labelKey: "datagen.f.boardingPass", en: `${bp.flightNo} ${bp.seat} Gate ${bp.gate} Board ${bp.boarding}`, ar: `${bp.flightNo} ${bp.seat} بوابة ${bp.gate} صعود ${toArabicDigits(bp.boarding)}` });
        out.push({ key: `tit-${i}`, labelKey: "datagen.f.itinerary", en: itin.en, ar: itin.ar });
        out.push({ key: `trent-${i}`, labelKey: "datagen.f.carRental", en: `${rental.carEn} ${rental.days}d = ${rental.totalEn}`, ar: `${rental.carAr} ${toArabicDigits(rental.days)}أيام = ${rental.totalAr}` });
        out.push({ key: `tins-${i}`, labelKey: "datagen.f.travelInsurance", en: `${tins.policy} ${tins.coverage.en}`, ar: `${tins.policy} ${tins.coverage.ar}` });
        out.push({ key: `tff-${i}`, labelKey: "datagen.f.frequentFlyer", en: `${ff.number} ${ff.tier.en}`, ar: `${ff.number} ${ff.tier.ar}` });
        const gc2 = generateGateChange();
        const dly = generateDelay(180);
        const bag = generateBaggage();
        const seatC = generateSeatChoice();
        const tal = generateTravelAlert(fs.fromEn, fs.fromAr);
        out.push({ key: `tgc-${i}`, labelKey: "datagen.f.gateChange", en: gc2.en, ar: gc2.ar });
        out.push({ key: `tdly-${i}`, labelKey: "datagen.f.delay", en: dly.en, ar: dly.ar });
        out.push({ key: `tbag-${i}`, labelKey: "datagen.f.baggage", en: `${bag.tags} ${bag.text.en}`, ar: `${bag.tags} ${bag.text.ar}` });
        out.push({ key: `tseat-${i}`, labelKey: "datagen.f.seatChoice", en: seatC.en, ar: seatC.ar });
        out.push({ key: `tal-${i}`, labelKey: "datagen.f.travelAlert", en: tal.en, ar: tal.ar });
        const ci = generateCheckin(fl.flightNo);
        const upg = generateUpgrade();
        const df = generateDutyFree();
        const trn = generateTransit();
        out.push({ key: `tci-${i}`, labelKey: "datagen.f.checkin", en: ci.en, ar: ci.ar });
        out.push({ key: `tupg-${i}`, labelKey: "datagen.f.upgrade", en: upg.en, ar: upg.ar });
        out.push({ key: `tdf-${i}`, labelKey: "datagen.f.dutyFree", en: df.en, ar: df.ar });
        out.push({ key: `ttrn-${i}`, labelKey: "datagen.f.transit", en: trn.en, ar: trn.ar });
        const mil = generateMiles();
        const comp2 = generateCompanion();
        const meal = generateMeal();
        out.push({ key: `tmil-${i}`, labelKey: "datagen.f.miles", en: mil.text.en, ar: mil.text.ar });
        out.push({ key: `tcomp-${i}`, labelKey: "datagen.f.companion", en: comp2.en, ar: comp2.ar });
        out.push({ key: `tmeal-${i}`, labelKey: "datagen.f.meal", en: meal.en, ar: meal.ar });
        const lounge = generateLounge();
        const ft = generateFastTrack();
        out.push({ key: `tlounge-${i}`, labelKey: "datagen.f.lounge", en: lounge.en, ar: lounge.ar });
        out.push({ key: `tft-${i}`, labelKey: "datagen.f.fastTrack", en: ft.en, ar: ft.ar });
        const bg = generateBoardingGroup(5);
        out.push({ key: `tbg-${i}`, labelKey: "datagen.f.boardingGroup", en: bg, ar: toArabicDigits(bg) });
        const cab = generateCabinBag();
        out.push({ key: `cab-${i}`, labelKey: "datagen.f.cabinBag", en: cab.en, ar: cab.ar });
        const cs = generateCallsign();
        const flvl = generateFlightLevel();
        const rwy = generateRunway();
        const stn = generateStand();
        const qp = generateQueuePosition(50);
        out.push({ key: `tcs-${i}`, labelKey: "datagen.f.callsign", en: cs, ar: cs });
        out.push({ key: `tfl-${i}`, labelKey: "datagen.f.flightLevel", en: flvl, ar: flvl });
        out.push({ key: `trwy-${i}`, labelKey: "datagen.f.runway", en: rwy, ar: rwy });
        out.push({ key: `tstn-${i}`, labelKey: "datagen.f.stand", en: stn, ar: stn });
        out.push({ key: `tqp-${i}`, labelKey: "datagen.f.queuePosition", en: qp.en, ar: qp.ar });
      }
    } else if (cat === "health") {
      for (let i = 0; i < n; i++) {
        const pr = generateProfile(cc, g);
        const h = generateHeight(pr.person.gender);
        const w = generateWeight(pr.person.gender);
        const bmi = generateBmi(h, w);
        const bl = generateBlood();
        const alg = generateAllergy();
        const dg = generateDiagnosis();
        const rx = generatePrescription();
        const ec = generateEmergencyContact(countryObj);
        const pain = generatePainScore();
        const bpSys = int(100, 165), bpDia = int(60, 105);
        const bpCat = categorizeBloodPressure(bpSys, bpDia);
        const compat = getBloodCompatibility(bl);
        out.push({ key: `hbl-${i}`, labelKey: "datagen.f.blood", en: bl, ar: bl });
        out.push({ key: `hbc-${i}`, labelKey: "datagen.f.bloodCompat", en: compat.canDonateTo.join(","), ar: compat.canDonateTo.join(",") });
        out.push({ key: `hh-${i}`, labelKey: "datagen.f.height", en: `${h} cm`, ar: `${toArabicDigits(h)} سم` });
        out.push({ key: `hw-${i}`, labelKey: "datagen.f.weight", en: `${w} kg`, ar: `${toArabicDigits(w)} كغ` });
        out.push({ key: `hbmi-${i}`, labelKey: "datagen.f.bmi", en: bmi.bmi.en, ar: bmi.bmi.ar });
        out.push({ key: `hbmic-${i}`, labelKey: "datagen.f.bmiCategory", en: bmi.category.en, ar: bmi.category.ar });
        out.push({ key: `halg-${i}`, labelKey: "datagen.f.allergy", en: alg.en, ar: alg.ar });
        out.push({ key: `hdg-${i}`, labelKey: "datagen.f.diagnosis", en: dg.en, ar: dg.ar });
        out.push({ key: `hrx-${i}`, labelKey: "datagen.f.prescription", en: `${rx.medicationEn} — ${rx.dosage}, ${rx.frequencyEn}`, ar: `${rx.medicationAr} — ${toArabicDigits(rx.dosage)}, ${rx.frequencyAr}` });
        out.push({ key: `hecn-${i}`, labelKey: "datagen.f.emergencyName", en: ec.name.en, ar: ec.name.ar });
        out.push({ key: `hecr-${i}`, labelKey: "datagen.f.emergencyRelation", en: ec.relation.en, ar: ec.relation.ar });
        out.push({ key: `hecp-${i}`, labelKey: "datagen.f.emergencyPhone", en: ec.phone, ar: ec.phoneAr });
        out.push({ key: `hpn-${i}`, labelKey: "datagen.f.painScore", en: `${pain.score} (${pain.category})`, ar: `${toArabicDigits(pain.score)} (${pain.category})` });
        out.push({ key: `hbp-${i}`, labelKey: "datagen.f.bpCategory", en: `${bpSys}/${bpDia} ${bpCat.category}`, ar: `${toArabicDigits(`${bpSys}/${bpDia}`)} ${bpCat.category}` });
        const hr = generateHeartRate();
        const vx = generateVaccination();
        const dv = generateDoctorVisit(cc);
        const dose2 = generateDosageSchedule();
        out.push({ key: `hhr-${i}`, labelKey: "datagen.f.heartRate", en: `${hr.bpm} (${hr.category.en})`, ar: `${toArabicDigits(hr.bpm)} (${hr.category.ar})` });
        out.push({ key: `hvx-${i}`, labelKey: "datagen.f.vaccination", en: `${vx.name.en} ${vx.date} next ${vx.next}`, ar: `${vx.name.ar} ${toArabicDigits(vx.date)} التالية ${toArabicDigits(vx.next)}` });
        out.push({ key: `hdv-${i}`, labelKey: "datagen.f.doctorVisit", en: `${dv.doctorEn} ${dv.specialtyEn} ${dv.date} ${dv.time}`, ar: `${dv.doctorAr} ${dv.specialtyAr} ${toArabicDigits(dv.date)} ${toArabicDigits(dv.time)}` });
        out.push({ key: `hdose-${i}`, labelKey: "datagen.f.dosageSchedule", en: dose2.en, ar: dose2.ar });
        const lab = generateLabResult();
        const rfl = generateRefill(rx.medicationEn, rx.medicationAr);
        const stp = generateSteps(20000);
        const slp = generateSleep();
        out.push({ key: `hlab-${i}`, labelKey: "datagen.f.labResult", en: `${lab.test.en} ${lab.value} (${lab.flag.en})`, ar: `${lab.test.ar} ${toArabicDigits(lab.value)} (${lab.flag.ar})` });
        out.push({ key: `hrfl-${i}`, labelKey: "datagen.f.refill", en: rfl.en, ar: rfl.ar });
        out.push({ key: `hstp-${i}`, labelKey: "datagen.f.steps", en: stp.en, ar: stp.ar });
        out.push({ key: `hslp-${i}`, labelKey: "datagen.f.sleep", en: slp.en, ar: slp.ar });
        const prime = generateBmiPrime(bmi.bmi.en);
        const don = generateBloodDonation(120);
        const chk = generateCheckup();
        out.push({ key: `hprime-${i}`, labelKey: "datagen.f.bmiPrime", en: prime, ar: toArabicDigits(prime) });
        out.push({ key: `hdon-${i}`, labelKey: "datagen.f.bloodDonation", en: don.en, ar: don.ar });
        out.push({ key: `hchk-${i}`, labelKey: "datagen.f.checkup", en: `${chk.type.en} due ${chk.due}`, ar: `${chk.type.ar} تستحق ${toArabicDigits(chk.due)}` });
        const hyd = generateHydration();
        const cal = generateCalories();
        const mood = generateMood();
        out.push({ key: `hhyd-${i}`, labelKey: "datagen.f.hydration", en: hyd.en, ar: hyd.ar });
        out.push({ key: `hcal-${i}`, labelKey: "datagen.f.calories", en: cal.en, ar: cal.ar });
        out.push({ key: `hmood-${i}`, labelKey: "datagen.f.mood", en: mood.en, ar: mood.ar });
        const vcert = generateVaccineCert(vx.name);
        const fit = generateFitnessGoal();
        out.push({ key: `vcert-${i}`, labelKey: "datagen.f.vaccineCert", en: vcert.en, ar: vcert.ar });
        out.push({ key: `fit-${i}`, labelKey: "datagen.f.fitnessGoal", en: fit.en, ar: fit.ar });
        const band = generateAllergyBand(alg.en, alg.ar);
        out.push({ key: `band-${i}`, labelKey: "datagen.f.allergyBand", en: band.en, ar: band.ar });
        const ox = generatePulseOx();
        out.push({ key: `ox-${i}`, labelKey: "datagen.f.pulseOx", en: ox.en, ar: ox.ar });
        const apt = generateAppointmentNo();
        const vst = generateVisitNo();
        const labId = generateLabOrderId();
        const rxid = generatePrescriptionId();
        const ref = generateReferralNote(dv.specialtyEn, dv.specialtyAr);
        const dis = generateDischargeSummary();
        const adm = generateAdmissionNote();
        out.push({ key: `apt-${i}`, labelKey: "datagen.f.appointmentNo", en: apt, ar: apt });
        out.push({ key: `vst-${i}`, labelKey: "datagen.f.visitNo", en: vst, ar: vst });
        out.push({ key: `labid-${i}`, labelKey: "datagen.f.labOrderId", en: labId, ar: labId });
        out.push({ key: `rxid-${i}`, labelKey: "datagen.f.prescriptionId", en: rxid, ar: rxid });
        out.push({ key: `ref-${i}`, labelKey: "datagen.f.referralNote", en: ref.en, ar: ref.ar });
        out.push({ key: `dis-${i}`, labelKey: "datagen.f.discharge", en: dis.en, ar: dis.ar });
        out.push({ key: `adm-${i}`, labelKey: "datagen.f.admission", en: adm.en, ar: adm.ar });
        void pr;
      }
    } else if (cat === "edu") {
      for (let i = 0; i < n; i++) {
        const crs = generateCourse(countryObj);
        const ex = generateExamResult();
        const cert = generateCertificate();
        const gpa = generateGpa();
        const sid = generateStudentId();
        const att = generateAttendance(30);
        const ad = generateJobAd(countryObj);
        const mt = generateMeeting();
        out.push({ key: `ect-${i}`, labelKey: "datagen.f.courseTitle", en: crs.titleEn, ar: crs.titleAr });
        out.push({ key: `ecp-${i}`, labelKey: "datagen.f.courseProvider", en: crs.providerEn, ar: crs.providerAr });
        out.push({ key: `ech-${i}`, labelKey: "datagen.f.courseHours", en: `${crs.hours} (${crs.priceEn})`, ar: `${toArabicDigits(crs.hours)} (${crs.priceAr})` });
        out.push({ key: `eex-${i}`, labelKey: "datagen.f.examScore", en: `${ex.courseEn}: ${ex.score} ${ex.gradeEn} (${ex.resultEn})`, ar: `${ex.courseAr}: ${toArabicDigits(ex.score)} ${ex.gradeAr} (${ex.resultAr})` });
        out.push({ key: `ecr-${i}`, labelKey: "datagen.f.certNo", en: `${cert.titleEn} ${cert.no} (${cert.date})`, ar: `${cert.titleAr} ${cert.no} (${toArabicDigits(cert.date)})` });
        out.push({ key: `egpa-${i}`, labelKey: "datagen.f.gpa", en: gpa.valueEn, ar: gpa.valueAr });
        out.push({ key: `egrd-${i}`, labelKey: "datagen.f.grade", en: gpa.gradeEn, ar: gpa.gradeAr });
        out.push({ key: `esid-${i}`, labelKey: "datagen.f.studentId", en: sid, ar: sid });
        out.push({ key: `eatt-${i}`, labelKey: "datagen.f.attendance", en: `${att.present} ${att.pctEn}`, ar: `${toArabicDigits(att.present)} ${att.pctAr}` });
        out.push({ key: `ejob-${i}`, labelKey: "datagen.f.jobAdTitle", en: `${ad.titleEn} @ ${ad.companyEn} (${ad.typeEn})`, ar: `${ad.titleAr} @ ${ad.companyAr} (${ad.typeAr})` });
        out.push({ key: `ejobc-${i}`, labelKey: "datagen.f.jobAdCity", en: `${ad.cityEn} — ${ad.salaryEn}`, ar: `${ad.cityAr} — ${ad.salaryAr}` });
        out.push({ key: `emtm-${i}`, labelKey: "datagen.f.meetingTitle", en: `${mt.titleEn} ${mt.start} (${mt.durationMin}m)`, ar: `${mt.titleAr} ${toArabicDigits(mt.start)} (${toArabicDigits(mt.durationMin)}د)` });
        out.push({ key: `emtl-${i}`, labelKey: "datagen.f.meetingLink", en: mt.link, ar: mt.link });
        const tr = generateTranscript(countryObj);
        const sch = generateScholarship(countryObj);
        const lib = generateLibraryCard();
        const th = generateThesis();
        const intern = generateInternship(countryObj);
        out.push({ key: `etr-${i}`, labelKey: "datagen.f.transcript", en: `${tr.semester.en} ${tr.credits}cr ${tr.gpaEn}`, ar: `${tr.semester.ar} ${toArabicDigits(tr.credits)}س ${tr.gpaAr}` });
        out.push({ key: `esch-${i}`, labelKey: "datagen.f.scholarship", en: `${sch.name.en} ${sch.pct} ${sch.amountEn}`, ar: `${sch.name.ar} ${toArabicDigits(sch.pct)} ${sch.amountAr}` });
        out.push({ key: `elib-${i}`, labelKey: "datagen.f.libraryCard", en: `${lib.number} till ${lib.expiry}`, ar: `${lib.number} حتى ${toArabicDigits(lib.expiry)}` });
        out.push({ key: `eth-${i}`, labelKey: "datagen.f.thesis", en: `${th.title.en} — ${th.supervisor.en}`, ar: `${th.title.ar} — ${th.supervisor.ar}` });
        out.push({ key: `eint-${i}`, labelKey: "datagen.f.internship", en: `${intern.company.en} ${intern.months}mo ${intern.stipendEn}`, ar: `${intern.company.ar} ${toArabicDigits(intern.months)}ش ${intern.stipendAr}` });
        const dip = generateDiploma();
        const rep = generateGradeReport();
        const tui = generateTuition(countryObj);
        const dorm = generateDorm();
        const club = generateClub();
        out.push({ key: `edip-${i}`, labelKey: "datagen.f.diploma", en: `${dip.degree.en} ${dip.honors.en} ${dip.year}`, ar: `${dip.degree.ar} ${dip.honors.ar} ${toArabicDigits(dip.year)}` });
        out.push({ key: `erep-${i}`, labelKey: "datagen.f.gradeReport", en: `Math ${rep.math}, Sci ${rep.science}, Eng ${rep.english}`, ar: `رياضيات ${rep.math}، علوم ${rep.science}، إنجليزي ${rep.english}` });
        out.push({ key: `etui-${i}`, labelKey: "datagen.f.tuition", en: `${tui.amountEn} due ${tui.due}`, ar: `${tui.amountAr} تستحق ${toArabicDigits(tui.due)}` });
        out.push({ key: `edorm-${i}`, labelKey: "datagen.f.dorm", en: `${dorm.building} ${dorm.room.en}`, ar: `${dorm.building} ${dorm.room.ar}` });
        out.push({ key: `eclub-${i}`, labelKey: "datagen.f.club", en: `${club.name.en} (${club.role.en})`, ar: `${club.name.ar} (${club.role.ar})` });
        const exs = generateExamSchedule();
        const asg = generateAssignment();
        const trend = generateGpaTrend();
        out.push({ key: `eexs-${i}`, labelKey: "datagen.f.examSchedule", en: `${exs.subject.en} ${exs.date} ${exs.room}`, ar: `${exs.subject.ar} ${toArabicDigits(exs.date)} ${exs.room}` });
        out.push({ key: `easg-${i}`, labelKey: "datagen.f.assignment", en: `${asg.title.en} due ${asg.due}`, ar: `${asg.title.ar} تستحق ${toArabicDigits(asg.due)}` });
        out.push({ key: `etrend-${i}`, labelKey: "datagen.f.gpaTrend", en: trend.en, ar: trend.ar });
        const hon = generateHonorRoll();
        const pm = generateParentMeeting();
        out.push({ key: `ehon-${i}`, labelKey: "datagen.f.honorRoll", en: hon.en, ar: hon.ar });
        out.push({ key: `epm-${i}`, labelKey: "datagen.f.parentMeeting", en: `${pm.parentEn} ${pm.date}`, ar: `${pm.parentAr} ${toArabicDigits(pm.date)}` });
        const sp2 = generateStudyPlan();
        out.push({ key: `sp2-${i}`, labelKey: "datagen.f.studyPlan", en: sp2.en, ar: sp2.ar });
        const rg = generateReadingGoal(24);
        out.push({ key: `rg-${i}`, labelKey: "datagen.f.readingGoal", en: rg.en, ar: rg.ar });
      }
    } else if (cat === "qa") {
      for (let i = 0; i < n; i++) {
        const tc = generateTestCaseId();
        const bug = generateBugId();
        const req = generateRequirementId();
        const spr = generateSprintNumber(50);
        const epic = generateEpic();
        const sp = generateStoryPoints();
        const sev = generateSeverity();
        const pri = generatePriority();
        const ch = generateCommitHash().slice(0, 12);
        const br = generateBranchName();
        const tag = generateTagName();
        const steps = generateTestSteps();
        const ea = generateExpectedActual();
        const bt = generateBugTitle();
        const us = generateUserStory();
        const inc = generateIncident();
        const cr = generateChangeRequest();
        const dep = generateDeployment();
        const tp = generateTestPlan();
        const rep = generateTestReport(100);
        const now2 = generateServingNow();
        const ctr = generateCounterNo(12);
        const brc = generateBranchCode(country === "ALL" ? "RUH" : country);
        out.push({ key: `tc-${i}`, labelKey: "datagen.f.testCaseId", en: tc, ar: tc });
        out.push({ key: `bug-${i}`, labelKey: "datagen.f.bugId", en: bug, ar: bug });
        out.push({ key: `req-${i}`, labelKey: "datagen.f.requirementId", en: req, ar: req });
        out.push({ key: `spr-${i}`, labelKey: "datagen.f.sprint", en: spr, ar: spr });
        out.push({ key: `epic-${i}`, labelKey: "datagen.f.epic", en: `${epic.id} ${epic.title.en}`, ar: `${epic.id} ${epic.title.ar}` });
        out.push({ key: `sp-${i}`, labelKey: "datagen.f.storyPoints", en: sp, ar: toArabicDigits(sp) });
        out.push({ key: `sev-${i}`, labelKey: "datagen.f.severity", en: sev.en, ar: sev.ar });
        out.push({ key: `pri-${i}`, labelKey: "datagen.f.priority", en: `${pri.level} ${pri.name.en}`, ar: `${pri.level} ${pri.name.ar}` });
        out.push({ key: `ch-${i}`, labelKey: "datagen.f.commitHash", en: ch, ar: ch });
        out.push({ key: `br-${i}`, labelKey: "datagen.f.branchName", en: br, ar: br });
        out.push({ key: `tag-${i}`, labelKey: "datagen.f.tagName", en: tag, ar: tag });
        out.push({ key: `steps-${i}`, labelKey: "datagen.f.testSteps", en: steps.en, ar: steps.ar });
        out.push({ key: `exp-${i}`, labelKey: "datagen.f.expected", en: ea.expected.en, ar: ea.expected.ar });
        out.push({ key: `act-${i}`, labelKey: "datagen.f.actual", en: ea.actual.en, ar: ea.actual.ar });
        out.push({ key: `bt-${i}`, labelKey: "datagen.f.bugTitle", en: bt.en, ar: bt.ar });
        out.push({ key: `us-${i}`, labelKey: "datagen.f.userStory", en: us.en, ar: us.ar });
        out.push({ key: `inc-${i}`, labelKey: "datagen.f.incident", en: `${inc.id} (${inc.severity.en})`, ar: `${inc.id} (${inc.severity.ar})` });
        out.push({ key: `cr-${i}`, labelKey: "datagen.f.changeRequest", en: `${cr.id} (${cr.type.en})`, ar: `${cr.id} (${cr.type.ar})` });
        out.push({ key: `dep-${i}`, labelKey: "datagen.f.deployment", en: `${dep.version} → ${dep.env.en} (${dep.status.en})`, ar: `${dep.version} ← ${dep.env.ar} (${dep.status.ar})` });
        out.push({ key: `tp-${i}`, labelKey: "datagen.f.testPlan", en: `${tp.id} ${tp.version}`, ar: `${tp.id} ${tp.version}` });
        out.push({ key: `rep-${i}`, labelKey: "datagen.f.testReport", en: `${rep.passed}/${rep.total} ${rep.pct.en}`, ar: `${toArabicDigits(rep.passed)}/${toArabicDigits(rep.total)} ${rep.pct.ar}` });
        out.push({ key: `now2-${i}`, labelKey: "datagen.f.servingNow", en: now2.en, ar: now2.ar });
        out.push({ key: `ctr-${i}`, labelKey: "datagen.f.counterNo", en: ctr.en, ar: ctr.ar });
        out.push({ key: `brc-${i}`, labelKey: "datagen.f.branchCode", en: brc, ar: brc });
        const cov = generateCoverage();
        const flk = generateFlakyRate();
        out.push({ key: `cov-${i}`, labelKey: "datagen.f.coverage", en: cov.en, ar: cov.ar });
        out.push({ key: `flk-${i}`, labelKey: "datagen.f.flakyRate", en: flk.en, ar: flk.ar });
        const tcyc = generateTestCycle();
        out.push({ key: `tcyc-${i}`, labelKey: "datagen.f.testCycle", en: `${tcyc.id} (${tcyc.scope.en})`, ar: `${tcyc.id} (${tcyc.scope.ar})` });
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
        <label style={{ fontSize: 12 }} className="muted" title={t("datagen.genderHint")}>{t("datagen.gender")}
          <select value={gender} onChange={(e) => setGender(e.target.value as Gender | "any")} style={{ marginInlineStart: 6 }}>
            <option value="any">{t("datagen.gender.any")}</option>
            <option value="m">{t("datagen.gender.m")}</option>
            <option value="f">{t("datagen.gender.f")}</option>
          </select>
        </label>
        <label style={{ fontSize: 12 }} className="muted" title={t("datagen.countryHint")}>{t("datagen.country")}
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
            {rows.slice(0, 600).map((r) => {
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
