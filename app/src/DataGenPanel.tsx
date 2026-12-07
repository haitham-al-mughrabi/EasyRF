import { useMemo, useState } from "react";
import { useT, makeT } from "./i18n";
import { Check, Copy, Info, Plus, Search, Shapes } from "lucide-react";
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
  sanitizeRobotName,
  setSeed,
  toArabicDigits,
  toPythonDict,
  toRobotVars,
  todayISO,
  type ExportFormat,
  type Gender,
  type LocaleMode,
  type RobotVarKind,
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
  // Wave-22 new categories: finance / auto / estate / hr.
  generateStockQuote,
  generateBankAccountFull,
  generatePortfolioSnap,
  generateLoanOffer,
  generateInsurancePolicyFull,
  generateInsuranceClaimFull,
  generateFxQuote,
  generateCryptoPortfolio,
  generateBankTransaction,
  generateBonusPayout,
  generateWireTransfer,
  generateSavingInterest,
  generateSpendingLimit,
  generateEInvoiceUuid,
  generatePosRefund,
  generatePensionQuote,
  generateTakafulQuote,
  generateGoldPrice,
  generateSilverPrice,
  generateExchangeHouse,
  generateCarMakeModel,
  generateCarTrimLevel,
  generateCarPaint,
  generateCarFeaturePack,
  generateServiceBooking,
  generateServicePackageFull,
  generateOilSpecFull,
  generateTireSpecFull,
  generateFuelFillFull,
  generateTollTicket,
  generateParkingTicketFull,
  generateAccidentSummary,
  generateDrivingTestSlot,
  generateCarInsuranceQuote,
  generateCarLoanQuote,
  generateInspectionResult,
  generateMileageLogFull,
  generateTripLogFull,
  generateFleetTag,
  generateChargingSession,
  generatePropertyTypeFull,
  generatePropertyListing,
  generateRentalOfferFull,
  generateMortgageQuoteFull,
  generateDownPaymentFull,
  generateTitleDeedFull,
  generateBrokerFeeFull,
  generateViewingSlot,
  generateGatedCommunity,
  generateEstateFacility,
  generateSnagItem,
  generateKeysHandover,
  generateRentIncrease,
  generateVacatingNotice,
  generateValuationFull,
  generateOffPlanOffer,
  generatePreApproval,
  generateLandPlotFull,
  generateOfficeUnit,
  generateRetailUnit,
  generateEmployeeFile,
  generateJobOfferFull,
  generateInterviewSlotFull,
  generateOnboardingTask,
  generatePerformanceRating,
  generatePromotionLetter,
  generateTransferOrder,
  generateHrTraining,
  generateTimesheetFull,
  generateShiftRosterFull,
  generateLeaveRequestFull,
  generateOvertimeApproval,
  generatePayGradeFull,
  generateBonusLetter,
  generateCounselingNote,
  generateExitClearance,
  generateReferenceLetterFull,
  generateHeadcountSnap,
  generateRetentionBonus,
  generateLongService,
  // Wave-23 new categories: gov / food / shop / tech.
  generateGovAgency,
  generateGovNafath,
  generateGovAbsherService,
  generateGovMuqeemVisa,
  generateGovNajizCase,
  generateGovTawakkalnaPass,
  generateGovSehatyAppointment,
  generateGovBaladyLicense,
  generateGovSaberCertificate,
  generateGovTrafficObjection,
  generateGovHajjPermit,
  generateGovUmrahSlot,
  generateGovZatcaPhase,
  generateGovEtimadTender,
  generateGovQiwaContract,
  generateGovGosiSalary,
  generateGovNitaqat,
  generateGovMumaris,
  generateGovSehaSickLeave,
  generateGovClearanceForm,
  generateFoodRestaurant,
  generateFoodDish,
  generateFoodCuisine,
  generateFoodMenuCombo,
  generateFoodOrder,
  generateFoodDriver,
  generateFoodTableBooking,
  generateFoodCafeOrder,
  generateFoodNutrition,
  generateFoodAllergenTag,
  generateFoodVoucher,
  generateFoodLoyaltyMeal,
  generateFoodDeliveryFee,
  generateFoodPrepTime,
  generateFoodRating,
  generateFoodInvoice2,
  generateFoodBranch,
  generateFoodPromoBanner,
  generateFoodClosingShift,
  generateFoodComplaint,
  generateShopCart,
  generateShopCheckoutStep,
  generateShopCoupon,
  generateShopReturnLabel,
  generateShopGiftWrap,
  generateShopReview,
  generateShopWishlist,
  generateShopPriceMatch,
  generateShopFlashSale,
  generateShopBundle,
  generateShopShippingLabel,
  generateShopPickupPoint,
  generateShopStoreCard,
  generateShopMembership,
  generateShopInvoice,
  generateShopRefund,
  generateShopBackorder,
  generateShopRestock,
  generateShopLiveOffer,
  generateShopSeller,
  generateTechServer,
  generateTechDeploy,
  generateTechRepo,
  generateTechServiceToken,
  generateTechOpsTicket,
  generateTechUptime,
  generateTechBackup,
  generateTechScheduledTask,
  generateTechFeatureFlag,
  generateTechErrorBudget,
  generateTechOnCall,
  generateTechStatusPage,
  generateTechDbCluster,
  generateTechCacheStats,
  generateTechQueueDepth,
  generateTechLatency,
  generateTechCertExpiry,
  generateTechVpnProfile,
  generateTechReleaseTrain,
  generateTechRollback,
  // Wave-24 new categories: telecom / sports / media / energy.
  generateTelOperator,
  generateTelPlan,
  generateTelSim,
  generateTelRecharge,
  generateTelDataUsage,
  generateTelRoaming,
  generateTelBill,
  generateTelSpeedTest,
  generateTelCoverage,
  generateTelEsim,
  generateTelPorting,
  generateTelFamilyLine,
  generateTelBusinessBundle,
  generateTelDeviceInstallment,
  generateTelPayAsYouGo,
  generateTelInternationalCall,
  generateTelSmsPack,
  generateTelCustomerCare,
  generateTelStoreVisit,
  generateTelOutage,
  generateSportClub,
  generateSportLeague,
  generateSportMatch,
  generateSportStadium,
  generateSportTicket,
  generateSportSeason,
  generateSportPlayer,
  generateSportPosition,
  generateSportScore,
  generateSportTableRank,
  generateSportTransfer,
  generateSportInjury,
  generateSportTraining,
  generateSportFanId,
  generateSportGymPlan,
  generateSportMarathon,
  generateSportPadelBooking,
  generateSportGolfTee,
  generateSportEquestrian,
  generateSportFantasyTeam,
  generateMediaChannel,
  generateMediaShow,
  generateMediaMovie,
  generateMediaCinema,
  generateMediaCinemaTicket,
  generateMediaSeasonEvent,
  generateMediaConcert,
  generateMediaPodcast,
  generateMediaStreamPlan,
  generateMediaSubscription,
  generateMediaAdSlot,
  generateMediaRating,
  generateMediaSubtitle,
  generateMediaDubbing,
  generateMediaPressRelease,
  generateMediaInterview,
  generateMediaFestival,
  generateMediaBookFair,
  generateMediaGamingEvent,
  generateMediaFireworks,
  generateEnergyProvider,
  generateEnergyBill,
  generateEnergyMeter,
  generateEnergyTariff,
  generateEnergyOutage,
  generateEnergySolarQuote,
  generateEnergySavingTip,
  generateEnergyEvTariff,
  generateEnergyFuelStation,
  generateEnergyDieselOrder,
  generateEnergyWaterTanker,
  generateEnergyDesalPlant,
  generateEnergyCarbonFootprint,
  generateEnergyGreenCert,
  generateEnergyInspection,
  generateEnergyConnectionFee,
  generateEnergyDisconnection,
  generateEnergyReconnection,
  generateEnergyConsumptionAlert,
  generateEnergyPeakHour,
  // Wave-25 new categories: logistics / construction / hospitality / agriculture.
  generateLogisticsShipment,
  generateLogisticsWarehouse,
  generateLogisticsFleetTruck,
  generateLogisticsColdChain,
  generateLogisticsCustomsDuty,
  generateLogisticsLastMile,
  generateLogisticsPallet,
  generateLogisticsForklift,
  generateLogisticsRouteStop,
  generateLogisticsDelayReason,
  generateLogisticsProofOfDelivery,
  generateLogisticsFreightQuote,
  generateLogisticsContainerSeal,
  generateLogisticsPortSlot,
  generateLogisticsDeliveryAttempt,
  generateLogisticsReturnToOrigin,
  generateLogisticsKpi,
  generateLogisticsDriverShift,
  generateLogisticsFuelCard,
  generateLogisticsGatePass,
  generateConstructionSite,
  generateConstructionPermit,
  generateConstructionCrane,
  generateConstructionSafety,
  generateConstructionConcrete,
  generateConstructionInspection2,
  generateConstructionManpower,
  generateConstructionEquipment,
  generateConstructionMaterial,
  generateConstructionProgress,
  generateConstructionSnag2,
  generateConstructionHandover2,
  generateConstructionToolbox,
  generateConstructionHeatIndex,
  generateConstructionSurveyPoint,
  generateConstructionVariation,
  generateConstructionDailyReport,
  generateConstructionScaffoldTag,
  generateConstructionLiftPlan,
  generateConstructionShopDrawing,
  generateHospitalityBooking,
  generateHospitalityCheckin,
  generateHospitalityRoom,
  generateHospitalityAmenity,
  generateHospitalityRoomService,
  generateHospitalityConcierge,
  generateHospitalityHousekeeping,
  generateHospitalityLaundry,
  generateHospitalityMinibar,
  generateHospitalityFolio,
  generateHospitalityCheckout,
  generateHospitalityLoyaltyStay,
  generateHospitalityEventBooking,
  generateHospitalitySpaSlot,
  generateHospitalityAirportPickup,
  generateHospitalityGuestFeedback,
  generateHospitalityLostFound,
  generateHospitalityWakeUp,
  generateHospitalityNoShow,
  generateHospitalityUpgradeBid,
  generateAgriFarm,
  generateAgriDateHarvest,
  generateAgriCrop,
  generateAgriLivestock,
  generateAgriIrrigation,
  generateAgriSoilTest,
  generateAgriWeatherStation,
  generateAgriPesticide,
  generateAgriFertilizer,
  generateAgriMilkYield,
  generateAgriHoneyBatch,
  generateAgriOliveOil,
  generateAgriGreenhouse,
  generateAgriAquaculture,
  generateAgriPoultryBatch,
  generateAgriFeedRation,
  generateAgriMarketPrice,
  generateAgriSubsidy,
  generateAgriDroneSpray,
  generateAgriWellLevel,
  // Wave-26 new categories: legal / weather / emergency / transport.
  generateLegalContract,
  generateLegalPowerOfAttorney,
  generateLegalCourtHearing,
  generateLegalArbitration,
  generateLegalNotarySlot,
  generateLegalWill,
  generateLegalTrademark,
  generateLegalLeaseDispute,
  generateLegalLaborCase,
  generateLegalComplianceCheck,
  generateLegalFine,
  generateLegalAppeal,
  generateLegalMediation,
  generateLegalTranslation,
  generateLegalRetainer,
  generateLegalOpinion,
  generateLegalDueDiligence,
  generateLegalEscrow,
  generateLegalLiability,
  generateLegalStartupPack,
  generateWeatherNow,
  generateWeatherForecast,
  generateWeatherDustAlert,
  generateWeatherHeatWarning,
  generateWeatherRainChance,
  generateWeatherHumidity,
  generateWeatherWind,
  generateWeatherVisibility,
  generateWeatherAqi,
  generateWeatherUvIndex,
  generateWeatherSunriseSunset,
  generateWeatherSeaState,
  generateWeatherSandstorm,
  generateWeatherFog,
  generateWeatherWeekly,
  generateWeatherHistorical,
  generateWeatherAlertLevel,
  generateWeatherClothing,
  generateWeatherCarWash,
  generateWeatherPrayerDust,
  generateEmergencyCall,
  generateEmergencyDispatch,
  generateEmergencyAmbulance,
  generateEmergencyFireReport,
  generateEmergencyPoliceReport,
  generateEmergencyHospitalBed,
  generateEmergencyBloodRequest,
  generateEmergencyShelter,
  generateEmergencyEvacRoute,
  generateEmergencyDrill,
  generateEmergencyCard,
  generateEmergencyFirstAid,
  generateEmergencyPoisonHotline,
  generateEmergencyRoadside,
  generateEmergencyBlackout,
  generateEmergencyFloodWatch,
  generateEmergencyTremor,
  generateEmergencyLostChild,
  generateEmergencyPetRescue,
  generateEmergencyVolunteerShift,
  generateTransportMetroLine,
  generateTransportMetroStation,
  generateTransportMetroTicket,
  generateTransportMetroCard,
  generateTransportBusRoute,
  generateTransportBusStop,
  generateTransportRidehail,
  generateTransportTaxiMeter,
  generateTransportHaramainTrain,
  generateTransportSaptcoTrip,
  generateTransportCarpool,
  generateTransportScooterRental,
  generateTransportParkingApp,
  generateTransportCongestion,
  generateTransportDetour,
  generateTransportRestStop,
  generateTransportLuggage,
  generateTransportLostTicket,
  generateTransportMonthlyPass,
  generateTransportStudentDiscount,
  // Wave-27 new categories: worship / pets / beauty / charity.
  generateWorshipMosque,
  generateWorshipIqama,
  generateWorshipSermon,
  generateWorshipRamadanFast,
  generateWorshipTaraweeh,
  generateWorshipEidPrayer,
  generateWorshipZakatFitr,
  generateWorshipUmrahPrep,
  generateWorshipHajjRitual,
  generateWorshipQuranCircle,
  generateWorshipDonationBox,
  generateWorshipMosqueVolunteer,
  generateWorshipFuneralPrayer,
  generateWorshipNikah,
  generateWorshipNewMuslim,
  generateWorshipCharityIftar,
  generateWorshipItikaf,
  generateWorshipQiyamSlot,
  generateWorshipZakatEligible,
  generateWorshipEidGift,
  generatePetFullProfile,
  generatePetBreed,
  generatePetVetVisit,
  generatePetVaccineCard,
  generatePetGrooming,
  generatePetBoarding,
  generatePetAdoption,
  generatePetMicrochip,
  generatePetPolicy,
  generatePetFood,
  generatePetToy,
  generatePetTrainingClass,
  generatePetWalker,
  generatePetSitter,
  generatePetLostPoster,
  generatePetFoundReport,
  generatePetTravelCrate,
  generatePetHealthScore,
  generatePetBirthday,
  generatePetNameTag,
  generateBeautySalon,
  generateBeautyService,
  generateBeautyStylist,
  generateBeautyAppointment,
  generateBeautyPackage,
  generateBeautyCard,
  generateBeautyProduct,
  generateBeautyShadeMatch,
  generateBeautyDye,
  generateBeautyNails,
  generateBeautyLaserSession,
  generateBeautyFacial,
  generateBeautySpaDay,
  generateBeautyBarberCut,
  generateBeautyBeardTrim,
  generateBeautyHenna,
  generateBeautyBridalTrial,
  generateBeautyFeedback,
  generateBeautyLoyaltyOffer,
  generateBeautyNoShowPolicy,
  generateCharityCampaign,
  generateCharityEhsanProject,
  generateCharityDonation,
  generateCharityFoodBasket,
  generateCharityIftarMeal,
  generateCharityOrphanSponsor,
  generateCharityBloodDrive,
  generateCharityVolunteerHours,
  generateCharityClothesBank,
  generateCharityZakatChannel,
  generateCharityWaqf,
  generateCharityWaterSawaqia,
  generateCharitySchoolBag,
  generateCharityWinterKit,
  generateCharityEidClothing,
  generateCharityMedicalAid,
  generateCharityDebtRelief,
  generateCharityMosqueBuild,
  generateCharityThankYou,
  generateCharityImpactReport,
  // Wave-28 new categories: culture / environment / freelance / insurance.
  generateCultureFestival,
  generateCultureHeritageSite,
  generateCultureTraditionalDress,
  generateCultureCraft,
  generateCultureDishHeritage,
  generateCultureDance,
  generateCultureMuseumSlot,
  generateCulturePoetryNight,
  generateCultureCalligraphy,
  generateCultureNationalSong,
  generateCultureFlagDay,
  generateCultureCamelRace,
  generateCultureFalconAuction,
  generateCultureDateSeason,
  generateCultureSouq,
  generateCultureHospitalityRitual,
  generateCultureEidCustom,
  generateCultureWeddingRitual,
  generateCultureHennaNight,
  generateCultureFolkTale,
  generateEnvTreePlanting,
  generateEnvRecyclingPickup,
  generateEnvWasteSorting,
  generateEnvWaterSaving,
  generateEnvAirAction,
  generateEnvBeachCleanup,
  generateEnvDesertCleanup,
  generateEnvCompostBin,
  generateEnvSolarHomeCheck,
  generateEnvEvChargerMap,
  generateEnvCarbonOffset,
  generateEnvGreenCommute,
  generateEnvPaperlessBill,
  generateEnvRainBarrel,
  generateEnvNativePlants,
  generateEnvWildlifeSighting,
  generateEnvRangerPatrol,
  generateEnvSchoolGarden,
  generateEnvMangrovePlanting,
  generateEnvPlasticFree,
  generateFreelanceGig,
  generateFreelanceContract,
  generateFreelanceMilestone,
  generateFreelancePayout,
  generateFreelanceRating,
  generateFreelanceProposal,
  generateFreelancePlatformFee,
  generateFreelanceClientFeedback,
  generateFreelanceDispute,
  generateFreelancePortfolioPiece,
  generateFreelanceSkillTest,
  generateFreelanceAvailability,
  generateFreelanceRetainerPack,
  generateFreelanceReferralBonus,
  generateFreelanceTaxInvoice2,
  generateFreelanceTimeEntry,
  generateFreelanceNdaPack,
  generateFreelanceOnboardingCall,
  generateFreelanceHandoverDoc,
  generateFreelanceRepeatClient,
  generateInsuranceMotorQuote,
  generateInsuranceHealthQuote,
  generateInsuranceTravelQuote,
  generateInsuranceLifeQuote,
  generateInsuranceClaimStatus,
  generateInsuranceNoClaimBonus,
  generateInsuranceDeductibleWaiver,
  generateInsuranceRoadsideAddOn,
  generateInsuranceTakafulCertificate,
  generateInsuranceRenewalReminder,
  generateInsurancePolicyComparison,
  generateInsuranceExclusion,
  generateInsuranceClaimDocument,
  generateInsuranceSurveyorSlot,
  generateInsuranceSalvageTitle,
  generateInsurancePremiumFinance,
  generateInsuranceFamilyAddOn,
  generateInsurancePetAddOn2,
  generateInsuranceTravelCovid,
  generateInsuranceClaimAppeal,
  // Wave-29 new categories: space / oilgas / cyber / census.
  generateSpaceAgency,
  generateSpaceAstronaut,
  generateSpaceMission,
  generateSpaceSatellite,
  generateSpaceLaunch,
  generateSpaceStationPass,
  generateSpaceSuitCheck,
  generateSpaceExperiment,
  generateSpaceGroundStation,
  generateSpaceDebrisAlert,
  generateSpaceSolarWeather,
  generateSpaceTelemetry,
  generateSpaceCountdown,
  generateSpaceRecoveryZone,
  generateSpaceCrewRotation,
  generateSpacePayload,
  generateSpaceOrbit,
  generateSpaceFrequency,
  generateSpaceOutreach,
  generateSpaceAnalogMission,
  generateOilRig,
  generateOilWell,
  generateOilBarrelPrice,
  generateOilRefineryRun,
  generateOilPipeline,
  generateOilTankFarm,
  generateOilShipment,
  generateOilFlare,
  generateOilSafetyDrill2,
  generateOilPermitToWork,
  generateOilLabAssay,
  generateOilExportTerminal,
  generateOilOpecNote,
  generateOilFuelQuality,
  generateOilH2SReading,
  generateOilWorkover,
  generateOilShutdown,
  generateOilSpillDrill,
  generateOilMeterProving,
  generateOilShiftLog,
  generateCyberAlert,
  generateCyberAlertTitle,
  generateCyberPhishing,
  generateCyberFirewallRule,
  generateCyberVuln,
  generateCyberPentestFinding,
  generateCyberSocShift,
  generateCyberCase,
  generateCyberThreatIntel,
  generateCyberMalwareHash,
  generateCyberPasswordAudit,
  generateCyberMfaChallenge,
  generateCyberVpnLog,
  generateCyberBackupVerify,
  generateCyberPatchWindow,
  generateCyberTabletop,
  generateCyberBounty,
  generateCyberAwarenessQuiz,
  generateCyberHoneypot,
  generateCyberDarkWebMention,
  generateCyberComplianceControl,
  generateCensusHousehold,
  generateCensusPopulation,
  generateCensusAgePyramid,
  generateCensusDistrictPop,
  generateCensusLaborForce,
  generateCensusHousingUnit,
  generateCensusMigration,
  generateCensusFertility,
  generateCensusLifeExpectancy,
  generateCensusAccessibilityNeed,
  generateCensusHouseholdSize,
  generateCensusDwellingType,
  generateCensusTenure,
  generateCensusIncomeBand,
  generateCensusLanguageAtHome,
  generateCensusDigitalAccess,
  generateCensusHouseholdHead,
  generateCensusDependencyRatio,
  generateCensusUrbanRural,
  generateCensusNightPopulation,
  // Wave-30 new categories: parenting / senior / accessibility / mining.
  generateParentBabyProfile,
  generateParentMilestone,
  generateParentImmunization,
  generateParentDaycare,
  generateParentSchoolPickup,
  generateParentSchoolBus,
  generateParentLunchbox,
  generateParentBedtime,
  generateParentScreenTime,
  generateParentPlaydate,
  generateParentGrowthChart,
  generateParentTeething,
  generateParentPottyTraining,
  generateParentTeacherNote,
  generateParentAllowance,
  generateParentPickupAuth,
  generateParentAllergyPlan,
  generateParentSleepover,
  generateParentBirthdayParty,
  generateParentLostTooth,
  generateSeniorProfile,
  generateSeniorHomeVisit,
  generateSeniorMedication,
  generateSeniorClinicVisit,
  generateSeniorPhysio,
  generateSeniorMealPlan,
  generateSeniorFallRisk,
  generateSeniorWalkerAid,
  generateSeniorHomeSafety,
  generateSeniorCompanionVisit,
  generateSeniorDayCenter,
  generateSeniorPensionPay,
  generateSeniorHealthClaim,
  generateSeniorTransportRide,
  generateSeniorGroceryHelp,
  generateSeniorMedicationReminder,
  generateSeniorEmergencyButton,
  generateSeniorFamilyVisit,
  generateSeniorMemoryGame,
  generateSeniorPrayerHelp,
  generateA11yScreenReader,
  generateA11yContrastRatio,
  generateA11yKeyboardTrap,
  generateA11yFocusOrder,
  generateA11yAltText,
  generateA11yCaptionCheck,
  generateA11yColorBlindSafe,
  generateA11yFontScale,
  generateA11yTouchTarget,
  generateA11yFormLabel,
  generateA11yErrorAnnouncement,
  generateA11ySkipLink,
  generateA11yLandmarkAudit,
  generateA11yHeadingOrder,
  generateA11yMotionReduce,
  generateA11yTimeoutExtend,
  generateA11yLanguageTag,
  generateA11yVideoTranscript,
  generateA11yPdfTag,
  generateA11yHapticFeedback,
  generateMineSite,
  generateMineCommodityPrice,
  generateMineAssay,
  generateMineDrillHole,
  generateMineBlastPlan,
  generateMineSafetyInduction,
  generateMinePpeCheck,
  generateMineVentilation,
  generateMineDewatering,
  generateMineHaulTruck,
  generateMineCrusherRun,
  generateMineTailingsDam,
  generateMineRehabilitation,
  generateMineLicense,
  generateMineRoyalty,
  generateMineCommunityFund,
  generateMineWaterUse,
  generateMineEnergyUse,
  generateMineIncident,
  generateMineShiftHandover,
  // Wave-31 new categories: gaming / parks / libraries / postal.
  generateGamePlayer,
  generateGameTitleFull,
  generateGameTournament,
  generateGameLobby,
  generateGameLeaderboard,
  generateGameSkin,
  generateGameBattlePass,
  generateGameClan,
  generateGameStream,
  generateGamePing,
  generateGamePatchNotes,
  generateGameAntiCheat,
  generateGameQuest,
  generateGameAchievement,
  generateGameControllerBattery,
  generateGameCafeBooking,
  generateGameTeamTryout,
  generateGameCasterDesk,
  generateGamePrizePayout,
  generateGameFanMeetup,
  generateParkVisit,
  generateParkJoggingTrack,
  generateParkPicnicPermit,
  generateParkPlayground,
  generateParkDogArea,
  generateParkBbqSpot,
  generateParkBikeRental,
  generateParkLakeBoats,
  generateParkMovieNight,
  generateParkFitnessClass,
  generateParkVolunteerCleanup,
  generateParkInfoKiosk,
  generateParkPrayerArea,
  generateParkFoodTruck,
  generateParkNightLighting,
  generateParkSafetyPatrol,
  generateParkSeasonPass,
  generateParkPhotographyPermit,
  generateParkAccessibilityRoute,
  generateParkWeatherClosure,
  generateLibraryBranch,
  generateLibraryMemberCard,
  generateLibraryCheckout,
  generateLibraryOverdue,
  generateLibraryStudyRoom,
  generateLibraryStorytime,
  generateLibraryBookRequest,
  generateLibraryEbookLicense,
  generateLibraryArchiveVisit,
  generateLibraryPrinting,
  generateLibraryCodingClub,
  generateLibraryExhibition,
  generateLibraryVolunteerShelf,
  generateLibraryDonationBox,
  generateLibraryLateReturn,
  generateLibraryInterloan,
  generateLibraryDigitalKiosk,
  generateLibraryReadingChallenge,
  generateLibraryAccessibilityDesk,
  generateLibraryClosingNotice,
  generatePostalWaselAddress,
  generatePostalPoBoxRenewal,
  generatePostalParcel,
  generatePostalEms,
  generatePostalLocker,
  generatePostalStamp,
  generatePostalCustomsHold,
  generatePostalRedirection,
  generatePostalCodCollection,
  generatePostalReturnToSender,
  generatePostalBulkMail,
  generatePostalPhilatelyPack,
  generatePostalProofOfPosting,
  generatePostalInsuranceCover,
  generatePostalFragileHandling,
  generatePostalHolidaySurcharge,
  generatePostalLostInquiry,
  generatePostalDeliveryOtp,
  generatePostalBranchQueue,
  generatePostalSaturdayDelivery,
  // Wave-32 new categories: language / wellness / science / volunteering.
  generateLangCourse,
  generateLangPlacement,
  generateLangTutorSession,
  generateLangVocabSet,
  generateLangSpeakingClub,
  generateLangIeltsSlot,
  generateLangStepExam,
  generateLangCertificate,
  generateLangExchangePartner,
  generateLangKidsPhonics,
  generateLangBusinessEnglish,
  generateLangKhatCourse,
  generateLangSubtitlePractice,
  generateLangPronunciationScore,
  generateLangFlashcardDeck,
  generateLangMockTest,
  generateLangStudyStreak,
  generateLangPenpal,
  generateLangExamReminder,
  generateLangProgressReport,
  generateWellnessCheckin,
  generateWellnessBreathing,
  generateWellnessMeditation,
  generateWellnessSleepHygiene,
  generateWellnessGratitude,
  generateWellnessWalk,
  generateWellnessJournalPrompt,
  generateWellnessTherapySession,
  generateWellnessSupportGroup,
  generateWellnessStressScale,
  generateWellnessBreakReminder,
  generateWellnessHydrationNudge,
  generateWellnessDigitalDetox,
  generateWellnessKindnessAct,
  generateWellnessSleepScore,
  generateWellnessFocusTimer,
  generateWellnessSunlight,
  generateWellnessCaffeineCutoff,
  generateWellnessWeekReview,
  generateWellnessHelplineCard,
  generateScienceSample,
  generateScienceAssayPlate,
  generateSciencePcrRun,
  generateScienceSequencingBatch,
  generateScienceMicroscopeSlide,
  generateScienceFieldSurvey,
  generateScienceWaterSample,
  generateScienceSoilCore,
  generateScienceWeatherBalloon,
  generateScienceTelescopeSlot,
  generateScienceCitizenCount,
  generateScienceLabSafety,
  generateScienceChemicalInventory,
  generateScienceCalibrationDue,
  generateScienceDataBackup,
  generateSciencePreprint,
  generateSciencePeerReview,
  generateScienceGrantMilestone,
  generateScienceEthicsApproval,
  generateScienceOutreachTalk,
  generateVolunteerOpportunity,
  generateVolunteerSignup,
  generateVolunteerNgo,
  generateVolunteerBackgroundCheck,
  generateVolunteerTeamLead,
  generateVolunteerEventDay,
  generateVolunteerMealPack,
  generateVolunteerClothesDrive,
  generateVolunteerParkWatch,
  generateVolunteerStudyBuddy,
  generateVolunteerSeniorVisit,
  generateVolunteerBloodAmbassador,
  generateVolunteerServiceLetter,
  generateVolunteerAppreciation,
  generateVolunteerOnboarding,
  generateVolunteerSafeguarding,
  generateVolunteerMileage,
  generateVolunteerImpactDashboard,
  generateVolunteerAlumni,
  generateVolunteerRamadanRota,
  // Wave-33 new categories: fashion / music / film / photography.
  generateFashionAbaya,
  generateFashionThobeTailor,
  generateFashionHijab,
  generateFashionSizeChart,
  generateFashionAlteration,
  generateFashionDryClean,
  generateFashionPersonalStylist,
  generateFashionLookbook,
  generateFashionRunwayShow,
  generateFashionBoutiqueAppt,
  generateFashionRentalDress,
  generateFashionEmbroidery,
  generateFashionShoeFit,
  generateFashionWatchService,
  generateFashionPerfumeLayering,
  generateFashionGoldSouq,
  generateFashionBagRepair,
  generateFashionLinenPress,
  generateFashionSeasonSale,
  generateFashionStoreCredit,
  generateMusicOudLesson,
  generateMusicBandBooking,
  generateMusicStudioSlot,
  generateMusicVocalCoach,
  generateMusicFestivalPass,
  generateMusicAlbumDrop,
  generateMusicStreamingRoyalties,
  generateMusicBuskingPermit,
  generateMusicInstrumentRental,
  generateMusicRepairShop,
  generateMusicChoirPractice,
  generateMusicOpenMic,
  generateMusicPlaylistPitch,
  generateMusicCoverLicense,
  generateMusicVideoExtra,
  generateMusicFanClub,
  generateMusicMerchDrop,
  generateMusicSoundcheck,
  generateMusicEncoreVote,
  generateMusicAfterparty,
  generateFilmScript,
  generateFilmShootDay,
  generateFilmCallSheet,
  generateFilmLocationPermit,
  generateFilmCastingCall,
  generateFilmExtraBooking,
  generateFilmEquipmentRental,
  generateFilmAerialUnit,
  generateFilmEditSuite,
  generateFilmColorGrade,
  generateFilmSubtitleOrder,
  generateFilmDubSession,
  generateFilmPosterKeyart,
  generateFilmTrailerCut,
  generateFilmFestivalSubmission,
  generateFilmPremiereInvite,
  generateFilmPressJunket,
  generateFilmBoxOffice,
  generateFilmStreamingDeal,
  generateFilmWrapParty,
  generatePhotoSession,
  generatePhotoStudioRental,
  generatePhotoPrints,
  generatePhotoAlbum,
  generatePhotoAerialPermit,
  generatePhotoPassportBooth,
  generatePhotoProductShoot,
  generatePhotoFoodShoot,
  generatePhotoRealEstateShoot,
  generatePhotoCarShoot,
  generatePhotoNewbornShoot,
  generatePhotoGraduationShoot,
  generatePhotoSportsGallery,
  generatePhotoExhibitionPrint,
  generatePhotoBackupVault,
  generatePhotoCulling,
  generatePhotoRetouchPack,
  generatePhotoWorkshopSeat,
  generatePhotoModelRelease,
  generatePhotoSunsetSlot,
  // Wave-34 new categories: publishing / marketing / support / crypto.
  generatePublishManuscript,
  generatePublishIsbnRequest,
  generatePublishPrintRun,
  generatePublishRoyalty,
  generatePublishEditingRound,
  generatePublishCoverBrief,
  generatePublishChapter,
  generatePublishTranslationRights,
  generatePublishLaunchEvent,
  generatePublishBestsellerRank,
  generatePublishReviewQuote,
  generatePublishLibraryOrder,
  generatePublishEbookPrice,
  generatePublishAudiobook,
  generatePublishReprint,
  generatePublishReturns,
  generatePublishFairSlot,
  generatePublishSchoolAdoption,
  generatePublishPiracyTakedown,
  generatePublishAuthorTour,
  generateMarketingCampaign,
  generateMarketingBrief,
  generateMarketingPersona,
  generateMarketingContentCalendar,
  generateMarketingSeoKeyword,
  generateMarketingAdGroup,
  generateMarketingEmailDrip,
  generateMarketingLandingTest,
  generateMarketingInfluencerDeal,
  generateMarketingPromoBlast,
  generateMarketingWebinar,
  generateMarketingSurveyBlast,
  generateMarketingFocusGroup,
  generateMarketingBillboard,
  generateMarketingRadioSpot,
  generateMarketingSmsBlast,
  generateMarketingReferralProgram,
  generateMarketingBrandAudit,
  generateMarketingCompetitorWatch,
  generateMarketingMonthlyReport,
  generateSupportTicket,
  generateSupportSlaClock,
  generateSupportCsat,
  generateSupportEscalation,
  generateSupportMacroReply,
  generateSupportKnowledgeArticle,
  generateSupportLiveChat,
  generateSupportCallback,
  generateSupportRefundApproval,
  generateSupportWarrantyCheck,
  generateSupportRmaLabel,
  generateSupportOutageNotice,
  generateSupportStatusUpdate,
  generateSupportChurnRisk,
  generateSupportQaReview,
  generateSupportCoachingTip,
  generateSupportAfterHours,
  generateSupportLanguageLine,
  generateSupportVipQueue,
  generateSupportClosureSurvey,
  generateCryptoWallet,
  generateCryptoAddressQr,
  generateCryptoGasQuote,
  generateCryptoSwapQuote,
  generateCryptoBridgeTransfer,
  generateCryptoStakingPosition,
  generateCryptoAirdrop,
  generateCryptoNftMint,
  generateCryptoNftListing,
  generateCryptoKycTier,
  generateCryptoDepositTag,
  generateCryptoWithdrawal,
  generateCryptoLedgerBackup,
  generateCryptoHardwareWallet,
  generateCryptoDappConnection,
  generateCryptoAllowanceRevoke,
  generateCryptoTaxLot,
  generateCryptoScamFlag,
  generateCryptoTestnetFaucet,
  generateCryptoNodeStatus,
  // Wave-35 new categories: recipes / auctions / crafts / repair.
  generateRecipeCard,
  generateRecipeIngredients,
  generateRecipeStep,
  generateRecipeServingCalc,
  generateRecipeNutritionPerServing,
  generateRecipeSubstitution,
  generateRecipeShoppingList,
  generateRecipeEquipment,
  generateRecipeSpiceMix,
  generateRecipeLeftoverPlan,
  generateRecipeFreezerLabel,
  generateRecipeKidFriendly,
  generateRecipeAirFryerConvert,
  generateRecipePressureCook,
  generateRecipeTasteCheck,
  generateRecipePlating,
  generateRecipeTeaPairing,
  generateRecipeRamadanPrep,
  generateRecipeFailFix,
  generateRecipeRatingCard,
  generateAuctionLot,
  generateAuctionPaddle,
  generateAuctionReserve,
  generateAuctionBid,
  generateAuctionHammer,
  generateAuctionProxyBid,
  generateAuctionCatalogue,
  generateAuctionConditionReport,
  generateAuctionPhoneBid,
  generateAuctionOnlineBid,
  generateAuctionInvoice2,
  generateAuctionPaymentDeadline,
  generateAuctionShippingQuote,
  generateAuctionNoSale,
  generateAuctionWithdrawal,
  generateAuctionBidderApproval,
  generateAuctionLiveChat,
  generateAuctionResultSheet,
  generateAuctionAfterSaleOffer,
  generateAuctionCollectionSlip,
  generateCraftProject,
  generateCraftMaterialList,
  generateCraftWorkshopSeat2,
  generateCraft3dPrintJob,
  generateCraftLaserCut,
  generateCraftKilnFiring,
  generateCraftGlazeMix,
  generateCraftSewingPattern,
  generateCraftKnittingOrder,
  generateCraftCandleBatch,
  generateCraftSoapBatch,
  generateCraftResinPour,
  generateCraftToolLoan,
  generateCraftScrapSwap,
  generateCraftSafetyCheck2,
  generateCraftPhotoListing,
  generateCraftEtsyFees,
  generateCraftCommissionQueue,
  generateCraftGiftWrap2,
  generateCraftMarketStall,
  generateRepairTicket,
  generateRepairVisitSlot,
  generateRepairDiagnosis,
  generateRepairQuote,
  generateRepairSparePart,
  generateRepairAcGas,
  generateRepairWaterHeater,
  generateRepairApplianceBoard,
  generateRepairWarrantyClaim2,
  generateRepairInvoiceSmall,
  generateRepairNoFixNoFee,
  generateRepairFollowUp,
  generateRepairHandymanPack,
  generateRepairEmergencyPipe,
  generateRepairMoldTreatment,
  generateRepairPestVisit,
  generateRepairFilterChange,
  generateRepairQuoteCompare,
  generateRepairLoyaltyCard,
  generateRepairAftercare,
  // Wave-36 new categories: surveying / procurement / boardgames / dental.
  generateSurveyMonument,
  generateSurveyParcel,
  generateSurveyBenchmark,
  generateSurveyTotalStation,
  generateSurveyGpsSession,
  generateSurveyDroneFlight,
  generateSurveyLidarTile,
  generateSurveyContourMap,
  generateSurveySetbackCheck,
  generateSurveyEasement,
  generateSurveyMergeSplit,
  generateSurveyRightOfWay,
  generateSurveyFloodZone,
  generateSurveyCoordinateConvert,
  generateSurveyLevelLoop,
  generateSurveyStakeout,
  generateSurveyAsBuilt,
  generateSurveyGisLayer,
  generateSurveyMetadata,
  generateSurveyFieldBook,
  generateProcureRequisition,
  generateProcureRfq,
  generateProcureVendorBid,
  generateProcureBidTab,
  generateProcureLpo,
  generateProcureGrn,
  generateProcureThreeWayMatch,
  generateProcureVendorOnboard,
  generateProcureFramework,
  generateProcureCatalogItem,
  generateProcureSpotBuy,
  generateProcureSavings,
  generateProcureLeadTime,
  generateProcureExpediteFee,
  generateProcurePenalty,
  generateProcureRetention,
  generateProcurePerformanceBond,
  generateProcureBlacklist,
  generateProcureSpendCube,
  generateProcureAuditTrail,
  generateBoardGameTitle,
  generateBoardGameCafe2,
  generateBoardGameNight2,
  generateBoardGameTourney,
  generateBoardGameRanking,
  generateBoardGameClub2,
  generateBoardGameShelf,
  generateBoardGameRulesQuery,
  generateBoardGameExpansion2,
  generateBoardGameKickstarter2,
  generateBoardGameTrade,
  generateBoardGamePaintCommission,
  generateBoardGameSleeves,
  generateBoardGameTimer,
  generateBoardGameScoreSheet,
  generateBoardGameHouseRule,
  generateBoardGameGiftPick,
  generateBoardGameSnack2,
  generateBoardGameLostPiece,
  generateBoardGameNightPhoto,
  generateDentalCheckup,
  generateDentalCleaning,
  generateDentalXray,
  generateDentalFilling,
  generateDentalCrown,
  generateDentalImplantQuote,
  generateDentalBracesPlan,
  generateDentalAlignerStage,
  generateDentalWhitening,
  generateDentalExtraction,
  generateDentalRootCanal,
  generateDentalKidsVisit,
  generateDentalEmergencySlot,
  generateDentalSterilization,
  generateDentalLabWork,
  generateDentalConsent,
  generateDentalInsurancePredetermination,
  generateDentalRecall,
  generateDentalHygienePlan,
  generateDentalSecondOpinion,
  // Wave-37 new categories: toys / camping / diving / skiing.
  generateToyProduct,
  generateToyAgeRating,
  generateToyBattery,
  generateToyRecall,
  generateToyGiftBox,
  generateToyBuildSet,
  generateToyPlush,
  generateToyRcCar,
  generateToyDroneKids,
  generateToyCardGame,
  generateToyPuzzle,
  generateToyArtKit,
  generateToyScienceKit,
  generateToyOutdoor,
  generateToySwap,
  generateToyLibraryLoan,
  generateToyBirthdayRegistry,
  generateToySafetyCheck,
  generateToyBatteryRecycle,
  generateToyDonationBin,
  generateCampSite,
  generateCampTent,
  generateCampFirePermit,
  generateCampBbqKit,
  generateCampSleepingBag,
  generateCampLantern,
  generateCampCooler2,
  generateCampStove2,
  generateCampWaterJerry2,
  generateCampSafetyBrief,
  generateCampStarGazing,
  generateCampDuneRoute,
  generateCampLeaveNoTrace2,
  generateCampRangerCheck,
  generateCampGroupSize,
  generateCampTrashBags2,
  generateCampWindForecast2,
  generateCampMorningCoffee2,
  generateCampCheckout2,
  generateCampPhotoSpot2,
  generateDiveCenter2,
  generateDiveCertification2,
  generateDiveFunDive2,
  generateDiveTryScuba2,
  generateDiveGearRental2,
  generateDiveTankFill2,
  generateDiveBoatTrip2,
  generateDiveBuddyCheck2,
  generateDiveLogbook2,
  generateDiveCover2,
  generateDiveCameraHousing2,
  generateDiveWetsuitSize2,
  generateDiveSeasonWindow2,
  generateDiveMarineSighting2,
  generateDiveNightDive2,
  generateDiveWreckDive2,
  generateDiveRefresher2,
  generateDiveKidsBubblemaker2,
  generateDiveEqualizationTip2,
  generateDiveNoFlyTime2,
  generateSkiResortDay2,
  generateSkiLiftTicket2,
  generateSkiRentalPackage2,
  generateSkiLesson2,
  generateSkiSlope2,
  generateSkiSnowReport2,
  generateSkiGondola2,
  generateSkiKidsClub2,
  generateSkiNightSkiing2,
  generateSkiApresSpot2,
  generateSkiWaxService2,
  generateSkiBootFit2,
  generateSkiHelmetRental2,
  generateSkiLessonProgress2,
  generateSkiRaceNight2,
  generateSkiFirstAidPost2,
  generateSkiWeatherHold2,
  generateSkiShuttleBus2,
  generateSkiLocker2,
  generateSkiSeasonLeague2,
  // Wave-38 new categories: optical / furniture / vehiclecare / leisure.
  generateOpticalExam,
  generateOpticalGlasses,
  generateOpticalSunglasses,
  generateOpticalContacts,
  generateOpticalKidsMyopia,
  generateOpticalBlueLight,
  generateOpticalReading,
  generateOpticalRepair,
  generateOpticalPrescription,
  generateOpticalPdMeasure,
  generateOpticalLasikConsult,
  generateOpticalPrkVsLasik,
  generateOpticalAftercareDrops,
  generateOpticalNightDriving,
  generateOpticalSportsGoggles,
  generateOpticalSafetyGlasses,
  generateOpticalSecondPair,
  generateOpticalDirectBilling,
  generateOpticalRecall,
  generateOpticalTradeIn,
  generateFurnitureShowroom,
  generateFurnitureSofaConfig,
  generateFurnitureCustomOrder,
  generateFurnitureFabricSwatch,
  generateFurnitureDeliverySlot,
  generateFurnitureAssembly,
  generateFurnitureOldRemoval,
  generateFurnitureWarranty,
  generateFurnitureRoomMeasure,
  generateFurniture3dPlan,
  generateFurnitureNurserySet,
  generateFurnitureOfficeDesk,
  generateFurnitureOutdoorSet,
  generateFurnitureMattressQuiz,
  generateFurnitureBedFrame,
  generateFurnitureWardrobe,
  generateFurnitureDiningTable,
  generateFurnitureCoffeeTable,
  generateFurnitureTvUnit,
  generateFurnitureRugGuide,
  generateVehicleWash,
  generateVehicleDetail,
  generateVehicleCeramic,
  generateVehiclePpf,
  generateVehicleTint,
  generateVehiclePolish,
  generateVehicleInterior,
  generateVehicleEngineBay,
  generateVehicleOdor,
  generateVehicleHeadlight,
  generateVehicleMembership,
  generateVehicleMobileWash,
  generateVehicleFleetWash,
  generateVehicleShowroomPrep,
  generateVehicleRamadanOffer,
  generateVehicleWaterless,
  generateVehicleUnderbody,
  generateVehicleWaxSealant,
  generateVehicleChecklist,
  generateVehicleReferral,
  generateLeisureBowlingLane,
  generateLeisureIceRink,
  generateLeisureTrampoline,
  generateLeisureLaserTag,
  generateLeisureKarting,
  generateLeisureArcadeCard,
  generateLeisureVrZone,
  generateLeisureEscapeRoom,
  generateLeisureKaraoke,
  generateLeisureMiniGolf,
  generateLeisureBilliards,
  generateLeisureDarts,
  generateLeisureTableTennis,
  generateLeisureAirHockey,
  generateLeisureBirthdayPackage,
  generateLeisureSeasonPass2,
  generateLeisureLockerRental,
  generateLeisureSockRule,
  generateLeisureScoreCard,
  generateLeisureRainCheck,
  // Wave-39 new categories: pharmacy / maternity / florist / moving.
  generatePharmacyOtc,
  generatePharmacyRefill,
  generatePharmacyNewRx,
  generatePharmacyPriorAuth,
  generatePharmacyCompounding,
  generatePharmacyBlisterPack,
  generatePharmacyDelivery,
  generatePharmacyInsuranceClaim,
  generatePharmacyGenericSwap,
  generatePharmacyInteractionCheck,
  generatePharmacyVaccineSlot,
  generatePharmacyBpCheck,
  generatePharmacySugarCheck,
  generatePharmacyWeightScale,
  generatePharmacyConsultation,
  generatePharmacyReturns,
  generatePharmacyLoyalty,
  generatePharmacyOnCall,
  generatePharmacyShortage,
  generatePharmacyExpiryAudit,
  generateMaternityBooking,
  generateMaternityDueDate,
  generateMaternityUltrasound,
  generateMaternityTrimesterPlan,
  generateMaternityBloodPanel,
  generateMaternityGlucoseTest,
  generateMaternityBirthPlan,
  generateMaternityHospitalBag,
  generateMaternityClasses,
  generateMaternityNutrition,
  generateMaternityLeaveLetter,
  generateMaternityPediatrician,
  generateMaternityBabyVaccine,
  generateMaternityPostnatalVisit,
  generateMaternityLactationConsult,
  generateMaternityMoodCheck,
  generateMaternityBellyPhoto,
  generateMaternityNameShortlist,
  generateMaternityHospitalTour,
  generateMaternityDischargePack,
  generateFloristBouquet,
  generateFloristOccasion,
  generateFloristSubscription,
  generateFloristSameDay,
  generateFloristVase,
  generateFloristCardMessage,
  generateFloristWeddingArch,
  generateFloristCarDecoration,
  generateFloristStageBackdrop,
  generateFloristCondolenceStand,
  generateFloristDriedMix,
  generateFloristPlantGift,
  generateFloristOrchid,
  generateFloristRoseDozen,
  generateFloristSeasonal,
  generateFloristPhotoBeforeDelivery,
  generateFloristSubstitutionPolicy,
  generateFloristLoyaltyStamp,
  generateFloristCorporateAccount,
  generateFloristCareTips,
  generateMovingSurvey,
  generateMovingQuote,
  generateMovingPacking,
  generateMovingBoxes,
  generateMovingTruck,
  generateMovingStairsFee,
  generateMovingValuation,
  generateMovingStorageUnit,
  generateMovingStorageIn,
  generateMovingStorageOut,
  generateMovingDisassembly,
  generateMovingUnpacking,
  generateMovingCleaningBundle,
  generateMovingAcCurtains,
  generateMovingParkingPermit,
  generateMovingElevatorBooking,
  generateMovingLongDistance,
  generateMovingInternational,
  generateMovingClaim,
  generateMovingReview,
  // Wave-40 new categories: bakery / laundry / events / security.
  generateBakeryDailyBread,
  generateBakerySourdoughPreorder,
  generateBakeryCustomCake,
  generateBakeryCakeTasting,
  generateBakeryWeddingCake,
  generateBakeryCupcakeBox,
  generateBakeryCroissantBox,
  generateBakeryKunafaTray,
  generateBakeryGlutenFree,
  generateBakeryCakeTopper,
  generateBakeryMacaronBox,
  generateBakeryBakeClass,
  generateBakeryCatering,
  generateBakerySubscription,
  generateBakeryAllergenInfo,
  generateBakeryDayOld,
  generateBakeryWholesale,
  generateBakeryCustomCookies,
  generateBakeryMaamoulBox,
  generateBakeryLoyaltyCard,
  generateLaundryWashFold,
  generateLaundryDryClean,
  generateLaundryPressOnly,
  generateLaundryPickup,
  generateLaundryDelivery,
  generateLaundrySubscription,
  generateLaundryStainTreatment,
  generateLaundryCurtainClean,
  generateLaundryCarpetClean,
  generateLaundryShoeCare,
  generateLaundryGownPreserve,
  generateLaundryMembership,
  generateLaundryExpress,
  generateLaundryTicket,
  generateLaundryDetergent,
  generateLaundryInvoice,
  generateLaundryAbayaCare,
  generateLaundryThobePress,
  generateLaundryBulkHotel,
  generateLaundryFeedback,
  generateEventVenue,
  generateEventCatering,
  generateEventPhoto,
  generateEventDj,
  generateEventDecor,
  generateEventLighting,
  generateEventInvitation,
  generateEventRsvp,
  generateEventSeating,
  generateEventAgenda,
  generateEventSpeaker,
  generateEventSponsor,
  generateEventEntryPass,
  generateEventChecklist,
  generateEventVendor,
  generateEventContract,
  generateEventLiability,
  generateEventPermit,
  generateEventTransport,
  generateEventFeedback,
  generateSecurityGuard,
  generateSecurityPatrol,
  generateSecurityCctv,
  generateSecurityAlarm,
  generateSecurityAccessCard,
  generateSecurityVisitorLog,
  generateSecurityIncident,
  generateSecurityEscort,
  generateSecurityGatePass,
  generateSecurityControlRoom,
  generateSecurityK9,
  generateSecurityEventCover,
  generateSecurityRiskSurvey,
  generateSecurityTraining,
  generateSecurityUniform,
  generateSecurityInvoice,
  generateSecurityCheckpoint,
  generateSecurityDroneWatch,
  generateSecurityFireWatch,
  generateSecurityReview,
  // Wave-41 new categories: coffee / plumbing / locksmith / perfume.
  generateCoffeeEspresso,
  generateCoffeeBrewBar,
  generateCoffeeBeans,
  generateCoffeeSubscription,
  generateCoffeeGrinder,
  generateCoffeeLatteArt,
  generateCoffeeColdBrew,
  generateCoffeePourOver,
  generateCoffeeRoastery,
  generateCoffeeBaristaClass,
  generateCoffeeMachine,
  generateCoffeeCupping,
  generateCoffeeDecaf,
  generateCoffeeCardamom,
  generateCoffeeDallahSet,
  generateCoffeeLoyalty,
  generateCoffeeCatering,
  generateCoffeeDriveThru,
  generateCoffeeAltMilk,
  generateCoffeeTastingFlight,
  generatePlumbingLeakRepair,
  generatePlumbingDrainClean,
  generatePlumbingHeaterInstall,
  generatePlumbingFixture,
  generatePlumbingEmergency,
  generatePlumbingQuote,
  generatePlumbingInspection,
  generatePlumbingPipeReplace,
  generatePlumbingBathroomReno,
  generatePlumbingWaterTest,
  generatePlumbingPumpService,
  generatePlumbingGreaseTrap,
  generatePlumbingValveReplace,
  generatePlumbingMaintenance,
  generatePlumbingWarranty,
  generatePlumbingInvoice,
  generatePlumbingOnCall,
  generatePlumbingWaterSaving,
  generatePlumbingReview,
  generatePlumbingPreventive,
  generateLocksmithLockout,
  generateLocksmithKeyCut,
  generateLocksmithSmartLock,
  generateLocksmithSafeOpen,
  generateLocksmithCarKey,
  generateLocksmithRekey,
  generateLocksmithMasterKey,
  generateLocksmithDoorCloser,
  generateLocksmithAccessSystem,
  generateLocksmithCylinderUpgrade,
  generateLocksmithEmergency,
  generateLocksmithQuote,
  generateLocksmithInvoice,
  generateLocksmithWarranty,
  generateLocksmithSecurityAudit,
  generateLocksmithMailbox,
  generateLocksmithShutter,
  generateLocksmithKeyBox,
  generateLocksmithReview,
  generateLocksmithOnCall,
  generatePerfumeOudOil,
  generatePerfumeAttar,
  generatePerfumeBlend,
  generatePerfumeBottle,
  generatePerfumeGiftSet,
  generatePerfumeLayering,
  generatePerfumeMusk,
  generatePerfumeBakhoor,
  generatePerfumeSampleSet,
  generatePerfumeConsult,
  generatePerfumeRefill,
  generatePerfumeEngraving,
  generatePerfumeWeddingFavor,
  generatePerfumeSubscription,
  generatePerfumeAuthenticity,
  generatePerfumeReturn,
  generatePerfumeLoyalty,
  generatePerfumeCorporate,
  generatePerfumeSillage,
  generatePerfumeReview,
  // Wave-42 new categories: tailor / gold / falconry / audiology.
  generateTailorThobe,
  generateTailorSuit,
  generateTailorHem,
  generateTailorTaper,
  generateTailorZipper,
  generateTailorEmbroidery,
  generateTailorBisht,
  generateTailorAbayaAlter,
  generateTailorCurtainHem,
  generateTailorExpress,
  generateTailorFabric,
  generateTailorMeasurement,
  generateTailorWeddingSuit,
  generateTailorUniformOrder,
  generateTailorPatch,
  generateTailorLining,
  generateTailorButton,
  generateTailorTicket,
  generateTailorInvoice,
  generateTailorReview,
  generateGoldRate,
  generateGoldBar,
  generateGoldCoin,
  generateGoldNecklace,
  generateGoldRing,
  generateGoldBracelet,
  generateGoldEarrings,
  generateGoldCustom,
  generateGoldResize,
  generateGoldEngraving,
  generateGoldTradeIn,
  generateGoldZakat,
  generateGoldAssay,
  generateGoldGiftWrap,
  generateGoldLayaway,
  generateGoldAnklet,
  generateGoldBridalSet,
  generateGoldInvoice,
  generateGoldBuyback,
  generateGoldReview,
  generateFalconBird,
  generateFalconPermit,
  generateFalconTraining,
  generateFalconHealth,
  generateFalconPassport,
  generateFalconHood,
  generateFalconLure,
  generateFalconPerch,
  generateFalconTelemetry,
  generateFalconHunt,
  generateFalconFeed,
  generateFalconMewing,
  generateFalconInsurance,
  generateFalconTransport,
  generateFalconContest,
  generateFalconVet,
  generateFalconMicrochip,
  generateFalconWeight,
  generateFalconSale,
  generateFalconReview,
  generateAudioTest,
  generateAudioHearingAid,
  generateAudioMold,
  generateAudioBattery,
  generateAudioFitting,
  generateAudioTinnitus,
  generateAudioEarwax,
  generateAudioSwimPlug,
  generateAudioKidsScreen,
  generateAudioCochlear,
  generateAudioRepair,
  generateAudioTrial,
  generateAudioFollowup,
  generateAudioInsurance,
  generateAudioWarranty,
  generateAudioTradeIn,
  generateAudioRecall,
  generateAudioDirectBilling,
  generateAudioSecondOpinion,
  generateAudioReview,
  // Wave-43 new categories: barber / driving / phonerepair / daycare.
  generateBarberFade,
  generateBarberBeard,
  generateBarberBooking,
  generateBarberKidsCut,
  generateBarberHotTowel,
  generateBarberHairWash,
  generateBarberColor,
  generateBarberSmooth,
  generateBarberHeadShave,
  generateBarberLineup,
  generateBarberPackage,
  generateBarberMembership,
  generateBarberWalkin,
  generateBarberTools,
  generateBarberAftershave,
  generateBarberGiftCard,
  generateBarberReview,
  generateBarberInvoice,
  generateBarberHomeService,
  generateBarberLoyalty,
  generateDrivingLesson,
  generateDrivingPackage,
  generateDrivingInstructor,
  generateDrivingSimulator,
  generateDrivingExamSlot,
  generateDrivingLicenseFee,
  generateDrivingPickup,
  generateDrivingTheory,
  generateDrivingMockTest,
  generateDrivingCarModel,
  generateDrivingNightLesson,
  generateDrivingHighwayLesson,
  generateDrivingParkingDrill,
  generateDrivingRefund,
  generateDrivingCertificate,
  generateDrivingInsurance,
  generateDrivingReview,
  generateDrivingInvoice,
  generateDrivingRenewal,
  generateDrivingLadiesBatch,
  generatePhoneRepairScreen,
  generatePhoneRepairBattery,
  generatePhoneRepairWater,
  generatePhoneRepairBack,
  generatePhoneRepairCamera,
  generatePhoneRepairCharging,
  generatePhoneRepairData,
  generatePhoneRepairDiagnostic,
  generatePhoneRepairWarranty,
  generatePhoneRepairTicket,
  generatePhoneRepairLoaner,
  generatePhoneRepairPickup,
  generatePhoneRepairQuote,
  generatePhoneRepairInvoice,
  generatePhoneRepairTradeIn,
  generatePhoneRepairUnlock,
  generatePhoneRepairGuard,
  generatePhoneRepairBundle,
  generatePhoneRepairExpress,
  generatePhoneRepairReview,
  generateDaycareFees,
  generateDaycareTour,
  generateDaycareNaps,
  generateDaycareMeals,
  generateDaycareRatio,
  generateDaycarePickupAuth,
  generateDaycareVaccines,
  generateDaycareIncident,
  generateDaycareActivity,
  generateDaycarePotty,
  generateDaycareWaitlist,
  generateDaycareSibling,
  generateDaycareCam,
  generateDaycareReport,
  generateDaycareHoliday,
  generateDaycareLateFee,
  generateDaycareEnrollment,
  generateDaycareTeacher,
  generateDaycareReview,
  generateDaycareInvoice,
} from "./testData";

// Dock panel UI. Every row is built from a single paired record so the
// Arabic column can never drift from the English one (Ahmad ↔ أحمد,
// Riyadh ↔ الرياض, … — never Ahmad ↔ مايكل).

type DataView = "table" | "json" | "python" | "csv" | "rf";

type Cat =
  | "profile" | "person" | "location" | "contact"
  | "numbers" | "strings" | "dates" | "text" | "business"
  | "docs" | "travel" | "health" | "edu" | "qa"
  | "finance" | "auto" | "estate" | "hr"
  | "gov" | "food" | "shop" | "tech"
  | "telecom" | "sports" | "media" | "energy"
  | "logistics" | "construction" | "hospitality" | "agriculture"
  | "legal" | "weather" | "emergency" | "transport"
  | "worship" | "pets" | "beauty" | "charity"
  | "culture" | "environment" | "freelance" | "insurance"
  | "space" | "oilgas" | "cyber" | "census"
  | "parenting" | "senior" | "accessibility" | "mining"
  | "gaming" | "parks" | "libraries" | "postal"
  | "language" | "wellness" | "science" | "volunteering"
  | "fashion" | "music" | "film" | "photography"
  | "publishing" | "marketing" | "support" | "crypto"
  | "recipes" | "auctions" | "crafts" | "repair"
  | "surveying" | "procurement" | "boardgames" | "dental"
  | "toys" | "camping" | "diving" | "skiing"
  | "optical" | "furniture" | "vehiclecare" | "leisure"
  | "pharmacy" | "maternity" | "florist" | "moving"
  | "bakery" | "laundry" | "events" | "security"
  | "coffee" | "plumbing" | "locksmith" | "perfume"
  | "tailor" | "gold" | "falconry" | "audiology"
  | "barber" | "driving" | "phonerepair" | "daycare";

const CATS: Cat[] = [
  "profile", "person", "location", "contact",
  "numbers", "strings", "dates", "text", "business",
  "docs", "travel", "health", "edu", "qa",
  "finance", "auto", "estate", "hr",
  "gov", "food", "shop", "tech",
  "telecom", "sports", "media", "energy",
  "logistics", "construction", "hospitality", "agriculture",
  "legal", "weather", "emergency", "transport",
  "worship", "pets", "beauty", "charity",
  "culture", "environment", "freelance", "insurance",
  "space", "oilgas", "cyber", "census",
  "parenting", "senior", "accessibility", "mining",
  "gaming", "parks", "libraries", "postal",
  "language", "wellness", "science", "volunteering",
  "fashion", "music", "film", "photography",
  "publishing", "marketing", "support", "crypto",
  "recipes", "auctions", "crafts", "repair",
  "surveying", "procurement", "boardgames", "dental",
  "toys", "camping", "diving", "skiing",
  "optical", "furniture", "vehiclecare", "leisure",
  "pharmacy", "maternity", "florist", "moving",
  "bakery", "laundry", "events", "security",
  "coffee", "plumbing", "locksmith", "perfume",
  "tailor", "gold", "falconry", "audiology",
  "barber", "driving", "phonerepair", "daycare",
];

type Row = { key: string; labelKey: string; en: string; ar: string };

function displayValue(r: Row, mode: LocaleMode, sep = " / "): string {
  if (mode === "en") return r.en;
  if (mode === "ar") return r.ar;
  return r.en === r.ar ? r.en : `${r.en}${sep}${r.ar}`;
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Tiny syntax highlighter for the code views. Tokenizes the RAW text and
// escapes every chunk, so generated values can never inject markup.
function highlightHtml(text: string, lang: "json" | "python" | "robot"): string {
  const span = (cls: string, s: string) => `<span class="${cls}">${escHtml(s)}</span>`;
  let re: RegExp;
  if (lang === "json") {
    re = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-?\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  } else if (lang === "python") {
    re = /("""[\s\S]*?"""|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#.*$)|(\b\d[\d_]*(?:\.\d+)?\b)|(\b(?:True|False|None)\b)/gm;
  } else {
    re = /(^\*{3}.*\*{3}.*$)|([$@&%]\{[^}]*\})|(^\.\.\.)|(#.*$)/gm;
  }
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text))) {
    out += escHtml(text.slice(last, m.index));
    if (lang === "json") {
      const [, str, colon, bool, num] = m as unknown as [string, string?, string?, string?, string?];
      if (str !== undefined) out += colon !== undefined ? `${span("tok-key", str)}${escHtml(colon)}` : span("tok-str", str);
      else if (bool !== undefined) out += span("tok-bool", bool);
      else out += span("tok-num", num ?? m[0]);
    } else if (lang === "python") {
      const [, str, com, num, kw] = m as unknown as [string, string?, string?, string?, string?];
      if (str !== undefined) out += span("tok-str", str);
      else if (com !== undefined) out += span("tok-com", com);
      else if (num !== undefined) out += span("tok-num", num);
      else out += span("tok-kw", kw ?? m[0]);
    } else {
      const [, sec, v, cont, com] = m as unknown as [string, string?, string?, string?, string?];
      if (sec !== undefined) out += span("tok-sec", sec);
      else if (v !== undefined) out += span("tok-var", v);
      else if (cont !== undefined) out += span("tok-cont", cont);
      else out += span("tok-com", com ?? m[0]);
    }
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out += escHtml(text.slice(last));
  return out;
}

function camel(key: string): string {
  return key.toLowerCase().replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

export default function DataGenPanel({ onInsert }: { onInsert: (text: string) => void }) {
  const { t } = useT();
  const [cat, setCat] = useState<Cat>("profile");
  const [mode, setMode] = useState<LocaleMode>("pair");
  // Gender and country are intentionally fixed to "any country / anyone":
  // every generator already picks a random identity, so no filters are needed.
  const gender: Gender | "any" = "any";
  const country = "ALL";
  const [view, setView] = useState<DataView>("table");
  const [catFilter, setCatFilter] = useState("");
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
  const [robotKind, setRobotKind] = useState<RobotVarKind>("$");
  const [varNames, setVarNames] = useState<Record<string, string>>({});
  const [collName, setCollName] = useState("RECORD");
  // Per-row include/exclude for Robot output (list/dict members + scalar rows).
  const [excluded, setExcluded] = useState<string[]>([]);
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
        const curCode = pick(["SAR", "KWD", "JPY", "USD", "TRY", "PKR", "INR", "PHP"] as const);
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
      } else if (cat === "finance") {
        for (let i = 0; i < n; i++) {
          const sq = generateStockQuote();
          const acct = generateBankAccountFull(countryObj);
          const pf = generatePortfolioSnap();
          const loan = generateLoanOffer(countryObj);
          const pol = generateInsurancePolicyFull(countryObj);
          const clm = generateInsuranceClaimFull();
          const fx = generateFxQuote();
          const cp = generateCryptoPortfolio();
          const tx = generateBankTransaction(countryObj);
          const bon = generateBonusPayout(countryObj);
          const wt = generateWireTransfer(countryObj);
          const si = generateSavingInterest();
          const sl = generateSpendingLimit(countryObj);
          const einv = generateEInvoiceUuid();
          const gold = generateGoldPrice();
          const silv = generateSilverPrice();
          const exh = generateExchangeHouse();
          out.push({ key: `fsym-${i}`, labelKey: "datagen.f.stockSymbol", en: `${sq.symbol} ${sq.nameEn}`, ar: `${sq.symbol} ${sq.nameAr}` });
          out.push({ key: `fpr-${i}`, labelKey: "datagen.f.stockPrice", en: sq.priceEn, ar: sq.priceAr });
          out.push({ key: `fch-${i}`, labelKey: "datagen.f.stockChange", en: sq.change.en, ar: sq.change.ar });
          out.push({ key: `fbk-${i}`, labelKey: "datagen.f.bankName", en: acct.bankEn, ar: acct.bankAr });
          out.push({ key: `fac-${i}`, labelKey: "datagen.f.bankAccount", en: acct.account, ar: toArabicDigits(acct.account) });
          out.push({ key: `fib-${i}`, labelKey: "datagen.f.iban", en: acct.iban, ar: acct.iban });
          out.push({ key: `fpf-${i}`, labelKey: "datagen.f.portfolio", en: pf.en, ar: pf.ar });
          out.push({ key: `fln-${i}`, labelKey: "datagen.f.loanAmount", en: loan.amountEn, ar: loan.amountAr });
          out.push({ key: `flm-${i}`, labelKey: "datagen.f.loanMonthly", en: `${loan.monthlyEn} @${loan.rate}`, ar: `${loan.monthlyAr} @${toArabicDigits(loan.rate)}` });
          out.push({ key: `fpol-${i}`, labelKey: "datagen.f.insurancePolicy", en: `${pol.policy} ${pol.typeEn}`, ar: `${pol.policy} ${pol.typeAr}` });
          out.push({ key: `fprem-${i}`, labelKey: "datagen.f.insurancePremium", en: pol.premiumEn, ar: pol.premiumAr });
          out.push({ key: `fclm-${i}`, labelKey: "datagen.f.insuranceClaim", en: `${clm.id} ${clm.status.en} ${clm.amountEn}`, ar: `${clm.id} ${clm.status.ar} ${clm.amountAr}` });
          out.push({ key: `ffx-${i}`, labelKey: "datagen.f.fxQuote", en: `${fx.pair} ${fx.bid}/${fx.ask}`, ar: `${fx.pair} ${fx.bid}/${fx.ask}` });
          out.push({ key: `fcry-${i}`, labelKey: "datagen.f.cryptoHolding", en: `${cp.coinEn} ${cp.balance} = ${cp.valueEn}`, ar: `${cp.coinAr} ${cp.balance} = ${cp.valueAr}` });
          out.push({ key: `ftx-${i}`, labelKey: "datagen.f.bankTransaction", en: `${tx.id} ${tx.type.en} ${tx.amountEn}`, ar: `${tx.id} ${tx.type.ar} ${tx.amountAr}` });
          out.push({ key: `fbon-${i}`, labelKey: "datagen.f.bonusPayout", en: bon.en, ar: bon.ar });
          out.push({ key: `fwt-${i}`, labelKey: "datagen.f.wireTransfer", en: `${wt.ref} ${wt.amountEn} (${wt.status.en})`, ar: `${wt.ref} ${wt.amountAr} (${wt.status.ar})` });
          out.push({ key: `fsi-${i}`, labelKey: "datagen.f.savingInterest", en: si.en, ar: si.ar });
          out.push({ key: `fsl-${i}`, labelKey: "datagen.f.spendingLimit", en: sl.en, ar: sl.ar });
          out.push({ key: `feinv-${i}`, labelKey: "datagen.f.eInvoice", en: `${einv.uuid} #${einv.hash.slice(0, 12)}`, ar: `${einv.uuid} #${einv.hash.slice(0, 12)}` });
          out.push({ key: `fgld-${i}`, labelKey: "datagen.f.goldPrice", en: gold.gramEn, ar: gold.gramAr });
          out.push({ key: `fslv-${i}`, labelKey: "datagen.f.silverPrice", en: silv.en, ar: silv.ar });
          out.push({ key: `fexh-${i}`, labelKey: "datagen.f.exchangeHouse", en: exh.en, ar: exh.ar });
          const tprod = generateProduct(countryObj);
          const rfd = generatePosRefund(generateOrderNo(), tprod.price, tprod.priceAr);
          const pen = generatePensionQuote();
          const tak = generateTakafulQuote();
          out.push({ key: `fref-${i}`, labelKey: "datagen.f.posRefund", en: rfd.en, ar: rfd.ar });
          out.push({ key: `fpen-${i}`, labelKey: "datagen.f.pensionQuote", en: pen.en, ar: pen.ar });
          out.push({ key: `ftak-${i}`, labelKey: "datagen.f.takafulQuote", en: tak.en, ar: tak.ar });
        }
      } else if (cat === "auto") {
        for (let i = 0; i < n; i++) {
          const car = generateCarMakeModel();
          const trim = generateCarTrimLevel();
          const paint = generateCarPaint();
          const feat = generateCarFeaturePack();
          const svc = generateServiceBooking();
          const pkg = generateServicePackageFull();
          const oil = generateOilSpecFull();
          const tire = generateTireSpecFull();
          const fuel = generateFuelFillFull(countryObj);
          const toll = generateTollTicket();
          const park = generateParkingTicketFull();
          const acc = generateAccidentSummary();
          const test = generateDrivingTestSlot();
          const ins = generateCarInsuranceQuote();
          const loan = generateCarLoanQuote();
          const insp = generateInspectionResult();
          const mil = generateMileageLogFull();
          const fleet = generateFleetTag();
          const chg = generateChargingSession();
          out.push({ key: `acar-${i}`, labelKey: "datagen.f.carModel", en: `${car.makeEn} ${car.year}`, ar: `${car.makeAr} ${toArabicDigits(car.year)}` });
          out.push({ key: `aplate-${i}`, labelKey: "datagen.f.plate", en: car.plate, ar: car.plate });
          out.push({ key: `atrim-${i}`, labelKey: "datagen.f.carTrim", en: trim.en, ar: trim.ar });
          out.push({ key: `apaint-${i}`, labelKey: "datagen.f.carPaint", en: paint.en, ar: paint.ar });
          out.push({ key: `afeat-${i}`, labelKey: "datagen.f.carFeatures", en: feat.en, ar: feat.ar });
          out.push({ key: `asvc-${i}`, labelKey: "datagen.f.serviceBooking", en: `${svc.order} ${svc.serviceEn} ${svc.date}`, ar: `${svc.order} ${svc.serviceAr} ${toArabicDigits(svc.date)}` });
          out.push({ key: `apkg-${i}`, labelKey: "datagen.f.servicePackage", en: pkg.en, ar: pkg.ar });
          out.push({ key: `aoil-${i}`, labelKey: "datagen.f.oilSpec", en: oil.en, ar: oil.ar });
          out.push({ key: `atire-${i}`, labelKey: "datagen.f.tireSpec", en: tire.en, ar: tire.ar });
          out.push({ key: `afuel-${i}`, labelKey: "datagen.f.fuelFill", en: `${fuel.litres} = ${fuel.amountEn}`, ar: `${fuel.litres} = ${fuel.amountAr}` });
          out.push({ key: `atoll-${i}`, labelKey: "datagen.f.tollTicket", en: `${toll.gateEn} ${toll.feeEn}`, ar: `${toll.gateAr} ${toll.feeAr}` });
          out.push({ key: `apark-${i}`, labelKey: "datagen.f.parkingTicket", en: `${park.zone} ${park.hours} ${park.feeEn}`, ar: `${park.zone} ${park.hours} ${park.feeAr}` });
          out.push({ key: `aacc-${i}`, labelKey: "datagen.f.accidentSummary", en: acc.en, ar: acc.ar });
          out.push({ key: `atest-${i}`, labelKey: "datagen.f.drivingTest", en: test.en, ar: test.ar });
          out.push({ key: `ains-${i}`, labelKey: "datagen.f.carInsurance", en: `${ins.policy} ${ins.premiumEn}`, ar: `${ins.policy} ${ins.premiumAr}` });
          out.push({ key: `aln-${i}`, labelKey: "datagen.f.carLoan", en: `${loan.downEn}, ${loan.monthlyEn}`, ar: `${loan.downAr}، ${loan.monthlyAr}` });
          out.push({ key: `ainsp-${i}`, labelKey: "datagen.f.inspectionResult", en: insp.en, ar: insp.ar });
          out.push({ key: `amil-${i}`, labelKey: "datagen.f.mileageLog", en: mil.en, ar: mil.ar });
          out.push({ key: `afl-${i}`, labelKey: "datagen.f.fleetTag", en: `${fleet.fleetNo} ${fleet.plate}`, ar: `${fleet.fleetNo} ${fleet.plate}` });
          out.push({ key: `achg-${i}`, labelKey: "datagen.f.chargingSession", en: `${chg.kwh} = ${chg.amountEn}`, ar: `${chg.kwh} = ${chg.amountAr}` });
          const pl = generatePlace(cc);
          const trip = generateTripLogFull(pl.city.en, pl.city.ar);
          out.push({ key: `atrip-${i}`, labelKey: "datagen.f.tripLog", en: trip.en, ar: trip.ar });
        }
      } else if (cat === "estate") {
        for (let i = 0; i < n; i++) {
          const pt = generatePropertyTypeFull();
          const lst = generatePropertyListing(countryObj);
          const rent = generateRentalOfferFull(countryObj);
          const mtg = generateMortgageQuoteFull();
          const dp = generateDownPaymentFull();
          const deed = generateTitleDeedFull();
          const fee = generateBrokerFeeFull();
          const view = generateViewingSlot();
          const comp = generateGatedCommunity();
          const fac = generateEstateFacility();
          const snag = generateSnagItem();
          const keys = generateKeysHandover();
          const incr = generateRentIncrease();
          const vac = generateVacatingNotice();
          const val = generateValuationFull();
          const off = generateOffPlanOffer();
          const pre = generatePreApproval();
          const land = generateLandPlotFull();
          const off2 = generateOfficeUnit();
          const ret = generateRetailUnit();
          out.push({ key: `ept-${i}`, labelKey: "datagen.f.propertyType", en: pt.en, ar: pt.ar });
          out.push({ key: `elst-${i}`, labelKey: "datagen.f.propertyListing", en: `${lst.titleEn} — ${lst.priceEn}`, ar: `${lst.titleAr} — ${lst.priceAr}` });
          out.push({ key: `erent-${i}`, labelKey: "datagen.f.rentalOffer", en: `${rent.monthlyEn} (${rent.duration.en})`, ar: `${rent.monthlyAr} (${rent.duration.ar})` });
          out.push({ key: `emtg-${i}`, labelKey: "datagen.f.mortgageQuote", en: `${mtg.principalEn} ${mtg.rate} ${mtg.years} → ${mtg.monthlyEn}`, ar: `${mtg.principalAr} ${toArabicDigits(mtg.rate)} ${toArabicDigits(mtg.years)} ← ${mtg.monthlyAr}` });
          out.push({ key: `edp-${i}`, labelKey: "datagen.f.downPayment", en: dp.en, ar: dp.ar });
          out.push({ key: `edeed-${i}`, labelKey: "datagen.f.titleDeed", en: `${deed.deed} ${deed.districtEn}`, ar: `${deed.deed} ${deed.districtAr}` });
          out.push({ key: `efee-${i}`, labelKey: "datagen.f.brokerFee", en: fee.en, ar: fee.ar });
          out.push({ key: `eview-${i}`, labelKey: "datagen.f.viewingSlot", en: view.en, ar: view.ar });
          out.push({ key: `ecomp-${i}`, labelKey: "datagen.f.gatedCommunity", en: comp.en, ar: comp.ar });
          out.push({ key: `efac-${i}`, labelKey: "datagen.f.estateFacility", en: fac.en, ar: fac.ar });
          out.push({ key: `esnag-${i}`, labelKey: "datagen.f.snagItem", en: snag.en, ar: snag.ar });
          out.push({ key: `ekeys-${i}`, labelKey: "datagen.f.keysHandover", en: keys.en, ar: keys.ar });
          out.push({ key: `eincr-${i}`, labelKey: "datagen.f.rentIncrease", en: incr.en, ar: incr.ar });
          out.push({ key: `evac-${i}`, labelKey: "datagen.f.vacatingNotice", en: vac.en, ar: vac.ar });
          out.push({ key: `eval-${i}`, labelKey: "datagen.f.valuation", en: val.en, ar: val.ar });
          out.push({ key: `eoff-${i}`, labelKey: "datagen.f.offPlanOffer", en: off.en, ar: off.ar });
          out.push({ key: `epre-${i}`, labelKey: "datagen.f.preApproval", en: pre.en, ar: pre.ar });
          out.push({ key: `eland-${i}`, labelKey: "datagen.f.landPlot", en: `${land.area} — ${land.priceEn}`, ar: `${land.area} — ${land.priceAr}` });
          out.push({ key: `eoff2-${i}`, labelKey: "datagen.f.officeUnit", en: off2.en, ar: off2.ar });
          out.push({ key: `eret-${i}`, labelKey: "datagen.f.retailUnit", en: ret.en, ar: ret.ar });
        }
      } else if (cat === "hr") {
        for (let i = 0; i < n; i++) {
          const p = generatePerson(g);
          const dept = generateDepartment();
          const file = generateEmployeeFile(dept.en, dept.ar);
          const joffer = generateJobOfferFull(undefined, undefined, countryObj);
          const iv = generateInterviewSlotFull();
          const onb = generateOnboardingTask();
          const perf = generatePerformanceRating();
          const promo = generatePromotionLetter();
          const plc = generatePlace(cc);
          const tr = generateTransferOrder(plc.city.en, plc.city.ar);
          const htr = generateHrTraining();
          const ts = generateTimesheetFull();
          const ros = generateShiftRosterFull();
          const lv = generateLeaveRequestFull();
          const ot = generateOvertimeApproval();
          const pg = generatePayGradeFull();
          const bl = generateBonusLetter();
          const cn = generateCounselingNote();
          const ex = generateExitClearance();
          const ref = generateReferenceLetterFull(p.fullEn, p.fullAr);
          const hc = generateHeadcountSnap();
          const ret = generateRetentionBonus();
          const ls = generateLongService();
          out.push({ key: `hfile-${i}`, labelKey: "datagen.f.employeeFile", en: `${file.id} ${file.gradeEn} @${file.deptEn}`, ar: `${file.id} ${file.gradeAr} @${file.deptAr}` });
          out.push({ key: `hoffer-${i}`, labelKey: "datagen.f.jobOffer", en: `${joffer.titleEn} ${joffer.salaryEn} join ${joffer.joinDate}`, ar: `${joffer.titleAr} ${joffer.salaryAr} التحاق ${toArabicDigits(joffer.joinDate)}` });
          out.push({ key: `hiv-${i}`, labelKey: "datagen.f.interviewSlot", en: iv.en, ar: iv.ar });
          out.push({ key: `honb-${i}`, labelKey: "datagen.f.onboardingTask", en: onb.en, ar: onb.ar });
          out.push({ key: `hperf-${i}`, labelKey: "datagen.f.performanceRating", en: perf.en, ar: perf.ar });
          out.push({ key: `hpromo-${i}`, labelKey: "datagen.f.promotionLetter", en: promo.en, ar: promo.ar });
          out.push({ key: `htr-${i}`, labelKey: "datagen.f.transferOrder", en: tr.en, ar: tr.ar });
          out.push({ key: `hhtr-${i}`, labelKey: "datagen.f.hrTraining", en: htr.en, ar: htr.ar });
          out.push({ key: `hts-${i}`, labelKey: "datagen.f.timesheet", en: `${ts.week} ${ts.hours}`, ar: `${ts.week} ${toArabicDigits(ts.hours)}` });
          out.push({ key: `hros-${i}`, labelKey: "datagen.f.shiftRoster", en: ros.en, ar: ros.ar });
          out.push({ key: `hlv-${i}`, labelKey: "datagen.f.leaveRequest", en: `${lv.type.en} ${lv.days} (${lv.status.en})`, ar: `${lv.type.ar} ${toArabicDigits(lv.days)} (${lv.status.ar})` });
          out.push({ key: `hot-${i}`, labelKey: "datagen.f.overtimeApproval", en: ot.en, ar: ot.ar });
          out.push({ key: `hpg-${i}`, labelKey: "datagen.f.payGrade", en: pg.en, ar: pg.ar });
          out.push({ key: `hbl-${i}`, labelKey: "datagen.f.bonusLetter", en: bl.en, ar: bl.ar });
          out.push({ key: `hcn-${i}`, labelKey: "datagen.f.counselingNote", en: cn.en, ar: cn.ar });
          out.push({ key: `hex-${i}`, labelKey: "datagen.f.exitClearance", en: ex.en, ar: ex.ar });
          out.push({ key: `href-${i}`, labelKey: "datagen.f.referenceLetter", en: ref.en, ar: ref.ar });
          out.push({ key: `hhc-${i}`, labelKey: "datagen.f.headcount", en: hc.en, ar: hc.ar });
          out.push({ key: `hret-${i}`, labelKey: "datagen.f.retentionBonus", en: ret.en, ar: ret.ar });
          out.push({ key: `hls-${i}`, labelKey: "datagen.f.longService", en: ls.en, ar: ls.ar });
        }
      } else if (cat === "gov") {
        for (let i = 0; i < n; i++) {
          const ag = generateGovAgency();
          const nf = generateGovNafath();
          const ab = generateGovAbsherService();
          const mq = generateGovMuqeemVisa();
          const nj = generateGovNajizCase();
          const tw = generateGovTawakkalnaPass();
          const sh = generateGovSehatyAppointment();
          const bl = generateGovBaladyLicense();
          const sb = generateGovSaberCertificate();
          const tr = generateGovTrafficObjection();
          const hj = generateGovHajjPermit();
          const um = generateGovUmrahSlot();
          const zp = generateGovZatcaPhase();
          const et = generateGovEtimadTender();
          const qw = generateGovQiwaContract();
          const go = generateGovGosiSalary();
          const nq = generateGovNitaqat();
          const mm = generateGovMumaris();
          const se = generateGovSehaSickLeave();
          const cf = generateGovClearanceForm();
          out.push({ key: `gag-${i}`, labelKey: "datagen.f.govAgency", en: ag.en, ar: ag.ar });
          out.push({ key: `gnf-${i}`, labelKey: "datagen.f.nafathCode", en: `${nf.requestNo} code ${nf.code}`, ar: `${nf.requestNo} رمز ${toArabicDigits(nf.code)}` });
          out.push({ key: `gab-${i}`, labelKey: "datagen.f.absherService", en: ab.en, ar: ab.ar });
          out.push({ key: `gmq-${i}`, labelKey: "datagen.f.muqeemVisa", en: `${mq.visa} ${mq.professionEn}`, ar: `${mq.visa} ${mq.professionAr}` });
          out.push({ key: `gnj-${i}`, labelKey: "datagen.f.najizCase", en: `${nj.caseNo} ${nj.typeEn} (${nj.status.en})`, ar: `${nj.caseNo} ${nj.typeAr} (${nj.status.ar})` });
          out.push({ key: `gtw-${i}`, labelKey: "datagen.f.tawakkalnaPass", en: `${tw.passId} ${tw.status.en}`, ar: `${tw.passId} ${tw.status.ar}` });
          out.push({ key: `gsh-${i}`, labelKey: "datagen.f.sehatyAppointment", en: `${sh.clinicEn} ${sh.date} ${sh.time}`, ar: `${sh.clinicAr} ${toArabicDigits(sh.date)} ${toArabicDigits(sh.time)}` });
          out.push({ key: `gbl-${i}`, labelKey: "datagen.f.baladyLicense", en: `${bl.license} ${bl.typeEn} till ${bl.expiry}`, ar: `${bl.license} ${bl.typeAr} حتى ${toArabicDigits(bl.expiry)}` });
          out.push({ key: `gsb-${i}`, labelKey: "datagen.f.saberCertificate", en: `${sb.cert} ${sb.productEn} (${sb.status.en})`, ar: `${sb.cert} ${sb.productAr} (${sb.status.ar})` });
          out.push({ key: `gtr-${i}`, labelKey: "datagen.f.trafficObjection", en: `${tr.ticket} ${tr.status.en}`, ar: `${tr.ticket} ${tr.status.ar}` });
          out.push({ key: `ghj-${i}`, labelKey: "datagen.f.hajjPermit", en: `${hj.permit} ${hj.packageEn} (${hj.status.en})`, ar: `${hj.permit} ${hj.packageAr} (${hj.status.ar})` });
          out.push({ key: `gum-${i}`, labelKey: "datagen.f.umrahSlot", en: um.en, ar: um.ar });
          out.push({ key: `gzp-${i}`, labelKey: "datagen.f.zatcaPhase", en: zp.en, ar: zp.ar });
          out.push({ key: `get-${i}`, labelKey: "datagen.f.etimadTender", en: `${et.tenderNo} ${et.agencyEn} due ${et.deadline}`, ar: `${et.tenderNo} ${et.agencyAr} حتى ${toArabicDigits(et.deadline)}` });
          out.push({ key: `gqw-${i}`, labelKey: "datagen.f.qiwaContract", en: `${qw.contractNo} ${qw.status.en}`, ar: `${qw.contractNo} ${qw.status.ar}` });
          out.push({ key: `ggo-${i}`, labelKey: "datagen.f.gosiSalary", en: `${go.months} ${go.amountEn}`, ar: `${toArabicDigits(go.months)} ${go.amountAr}` });
          out.push({ key: `gnq-${i}`, labelKey: "datagen.f.nitaqat", en: nq.en, ar: nq.ar });
          out.push({ key: `gmm-${i}`, labelKey: "datagen.f.mumarisGrade", en: mm.en, ar: mm.ar });
          out.push({ key: `gse-${i}`, labelKey: "datagen.f.sehaSickLeave", en: `${se.reportNo} ${se.days} (${se.status.en})`, ar: `${se.reportNo} ${toArabicDigits(se.days)} (${se.status.ar})` });
          out.push({ key: `gcf-${i}`, labelKey: "datagen.f.clearanceForm", en: cf.en, ar: cf.ar });
        }
      } else if (cat === "food") {
        for (let i = 0; i < n; i++) {
          const r = generateFoodRestaurant();
          const d = generateFoodDish(countryObj);
          const cu = generateFoodCuisine();
          const combo = generateFoodMenuCombo();
          const ord = generateFoodOrder(countryObj);
          const drv = generateFoodDriver();
          const tb = generateFoodTableBooking();
          const cafe = generateFoodCafeOrder();
          const nut = generateFoodNutrition();
          const alg = generateFoodAllergenTag();
          const v = generateFoodVoucher();
          const loy = generateFoodLoyaltyMeal();
          const fee = generateFoodDeliveryFee(countryObj);
          const prep = generateFoodPrepTime();
          const rate = generateFoodRating();
          const inv = generateFoodInvoice2(countryObj);
          const pl = generatePlace(cc);
          const br = generateFoodBranch(pl.city.en, pl.city.ar);
          const banner = generateFoodPromoBanner();
          const close = generateFoodClosingShift();
          const comp = generateFoodComplaint();
          out.push({ key: `frest-${i}`, labelKey: "datagen.f.restaurant", en: `${r.nameEn} (${r.cuisineEn}) ★${r.rating}`, ar: `${r.nameAr} (${r.cuisineAr}) ★${toArabicDigits(r.rating)}` });
          out.push({ key: `fdish-${i}`, labelKey: "datagen.f.dish", en: `${d.dishEn} ${d.priceEn}`, ar: `${d.dishAr} ${d.priceAr}` });
          out.push({ key: `fcui-${i}`, labelKey: "datagen.f.cuisine", en: cu.en, ar: cu.ar });
          out.push({ key: `fcombo-${i}`, labelKey: "datagen.f.menuCombo", en: combo.en, ar: combo.ar });
          out.push({ key: `ford-${i}`, labelKey: "datagen.f.foodOrder", en: `${ord.orderNo} ${ord.items} ${ord.totalEn} (${ord.eta.en})`, ar: `${ord.orderNo} ${toArabicDigits(ord.items)} ${ord.totalAr} (${ord.eta.ar})` });
          out.push({ key: `fdrv-${i}`, labelKey: "datagen.f.deliveryDriver", en: `${drv.nameEn} ${drv.bike} ${drv.etaMin}`, ar: `${drv.nameAr} ${drv.bike} ${toArabicDigits(drv.etaMin)}` });
          out.push({ key: `ftb-${i}`, labelKey: "datagen.f.tableBooking", en: `${tb.table} ${tb.guests} ${tb.slot}`, ar: `${tb.table} ${toArabicDigits(tb.guests)} ${toArabicDigits(tb.slot)}` });
          out.push({ key: `fcafe-${i}`, labelKey: "datagen.f.cafeOrder", en: cafe.en, ar: cafe.ar });
          out.push({ key: `fnut-${i}`, labelKey: "datagen.f.nutrition", en: `${nut.kcal}, ${nut.protein}, ${nut.carbs}`, ar: `${toArabicDigits(nut.kcal)}، ${toArabicDigits(nut.protein)}، ${toArabicDigits(nut.carbs)}` });
          out.push({ key: `falg-${i}`, labelKey: "datagen.f.allergenTag", en: alg.en, ar: alg.ar });
          out.push({ key: `fvch-${i}`, labelKey: "datagen.f.foodVoucher", en: `${v.code} ${v.pct}`, ar: `${v.code} ${toArabicDigits(v.pct)}` });
          out.push({ key: `floy-${i}`, labelKey: "datagen.f.loyaltyMeal", en: loy.en, ar: loy.ar });
          out.push({ key: `ffee-${i}`, labelKey: "datagen.f.deliveryFee2", en: `${fee.feeEn} (${fee.freeAboveEn})`, ar: `${fee.feeAr} (${fee.freeAboveAr})` });
          out.push({ key: `fprep-${i}`, labelKey: "datagen.f.prepTime", en: prep.en, ar: prep.ar });
          out.push({ key: `frate-${i}`, labelKey: "datagen.f.foodRating", en: rate.en, ar: rate.ar });
          out.push({ key: `finv-${i}`, labelKey: "datagen.f.foodInvoice", en: `${inv.inv} ${inv.totalEn}`, ar: `${inv.inv} ${inv.totalAr}` });
          out.push({ key: `fbr-${i}`, labelKey: "datagen.f.foodBranch", en: br.en, ar: br.ar });
          out.push({ key: `fban-${i}`, labelKey: "datagen.f.promoBanner", en: banner.en, ar: banner.ar });
          out.push({ key: `fclose-${i}`, labelKey: "datagen.f.closingShift", en: close.en, ar: close.ar });
          out.push({ key: `fcomp-${i}`, labelKey: "datagen.f.foodComplaint", en: comp.en, ar: comp.ar });
        }
      } else if (cat === "shop") {
        for (let i = 0; i < n; i++) {
          const cart = generateShopCart(countryObj);
          const step = generateShopCheckoutStep();
          const cp = generateShopCoupon();
          const rl = generateShopReturnLabel();
          const gw = generateShopGiftWrap();
          const rv = generateShopReview();
          const wl = generateShopWishlist();
          const pm = generateShopPriceMatch();
          const fs = generateShopFlashSale();
          const bd = generateShopBundle();
          const sl = generateShopShippingLabel();
          const pp = generateShopPickupPoint();
          const sc = generateShopStoreCard(countryObj);
          const mem = generateShopMembership();
          const inv = generateShopInvoice(countryObj);
          const tprod = generateProduct(countryObj);
          const rf = generateShopRefund(generateOrderNo(), tprod.price, tprod.priceAr);
          const bo = generateShopBackorder();
          const rs = generateShopRestock();
          const live = generateShopLiveOffer();
          const seller = generateShopSeller();
          out.push({ key: `scart-${i}`, labelKey: "datagen.f.shopCart", en: `${cart.items} = ${cart.subtotalEn}`, ar: `${toArabicDigits(cart.items)} = ${cart.subtotalAr}` });
          out.push({ key: `sstep-${i}`, labelKey: "datagen.f.checkoutStep", en: step.en, ar: step.ar });
          out.push({ key: `scp-${i}`, labelKey: "datagen.f.shopCoupon", en: `${cp.code} ${cp.pct}`, ar: `${cp.code} ${toArabicDigits(cp.pct)}` });
          out.push({ key: `srl-${i}`, labelKey: "datagen.f.returnLabel", en: `${rl.rma} via ${rl.courierEn}`, ar: `${rl.rma} عبر ${rl.courierAr}` });
          out.push({ key: `sgw-${i}`, labelKey: "datagen.f.giftWrap", en: gw.en, ar: gw.ar });
          out.push({ key: `srv-${i}`, labelKey: "datagen.f.shopReview", en: rv.en, ar: rv.ar });
          out.push({ key: `swl-${i}`, labelKey: "datagen.f.wishlist", en: wl.en, ar: wl.ar });
          out.push({ key: `spm-${i}`, labelKey: "datagen.f.priceMatch", en: pm.en, ar: pm.ar });
          out.push({ key: `sfs-${i}`, labelKey: "datagen.f.flashSale", en: `${fs.endsIn.en} ${fs.discount}`, ar: `${fs.endsIn.ar} ${toArabicDigits(fs.discount)}` });
          out.push({ key: `sbd-${i}`, labelKey: "datagen.f.bundleOffer", en: bd.en, ar: bd.ar });
          out.push({ key: `ssl-${i}`, labelKey: "datagen.f.shippingLabel", en: `${sl.tracking} ${sl.courierEn}`, ar: `${sl.tracking} ${sl.courierAr}` });
          out.push({ key: `spp-${i}`, labelKey: "datagen.f.pickupPoint", en: pp.en, ar: pp.ar });
          out.push({ key: `ssc-${i}`, labelKey: "datagen.f.storeCard", en: `${sc.storeEn} ${sc.points}`, ar: `${sc.storeAr} ${toArabicDigits(sc.points)}` });
          out.push({ key: `smem-${i}`, labelKey: "datagen.f.shopMembership", en: `${mem.tierEn} till ${mem.expiry}`, ar: `${mem.tierAr} حتى ${toArabicDigits(mem.expiry)}` });
          out.push({ key: `sinv-${i}`, labelKey: "datagen.f.shopInvoice", en: `${inv.inv} ${inv.totalEn}`, ar: `${inv.inv} ${inv.totalAr}` });
          out.push({ key: `srf-${i}`, labelKey: "datagen.f.shopRefund", en: rf.en, ar: rf.ar });
          out.push({ key: `sbo-${i}`, labelKey: "datagen.f.backorder", en: bo.en, ar: bo.ar });
          out.push({ key: `srs-${i}`, labelKey: "datagen.f.restock", en: rs.en, ar: rs.ar });
          out.push({ key: `slive-${i}`, labelKey: "datagen.f.liveOffer", en: live.en, ar: live.ar });
          out.push({ key: `ssel-${i}`, labelKey: "datagen.f.seller", en: `${seller.shopEn} ★${seller.rating}`, ar: `${seller.shopAr} ★${toArabicDigits(seller.rating)}` });
        }
      } else if (cat === "tech") {
        for (let i = 0; i < n; i++) {
          const sv = generateTechServer();
          const dp = generateTechDeploy();
          const repo = generateTechRepo();
          const tok = generateTechServiceToken();
          const ticket = generateTechOpsTicket();
          const up = generateTechUptime();
          const bk = generateTechBackup();
          const cron = generateTechScheduledTask();
          const ff = generateTechFeatureFlag();
          const eb = generateTechErrorBudget();
          const oc = generateTechOnCall();
          const sp = generateTechStatusPage();
          const db = generateTechDbCluster();
          const cache = generateTechCacheStats();
          const qd = generateTechQueueDepth();
          const lat = generateTechLatency();
          const cert = generateTechCertExpiry();
          const vpn = generateTechVpnProfile();
          const rel = generateTechReleaseTrain();
          const rb = generateTechRollback();
          out.push({ key: `tsrv-${i}`, labelKey: "datagen.f.techServer", en: `${sv.host} ${sv.env.en} (${sv.status.en})`, ar: `${sv.host} ${sv.env.ar} (${sv.status.ar})` });
          out.push({ key: `tdp-${i}`, labelKey: "datagen.f.techDeploy", en: `${dp.version} → ${dp.env.en} (${dp.status.en})`, ar: `${dp.version} ← ${dp.env.ar} (${dp.status.ar})` });
          out.push({ key: `trepo-${i}`, labelKey: "datagen.f.techRepo", en: `${repo.repo}:${repo.branch} (${repo.commits})`, ar: `${repo.repo}:${repo.branch} (${toArabicDigits(repo.commits)})` });
          out.push({ key: `ttok-${i}`, labelKey: "datagen.f.serviceToken", en: `${tok.service} ${tok.token}`, ar: `${tok.service} ${tok.token}` });
          out.push({ key: `ttick-${i}`, labelKey: "datagen.f.opsTicket", en: `${ticket.id} ${ticket.severity.en} (${ticket.status.en})`, ar: `${ticket.id} ${ticket.severity.ar} (${ticket.status.ar})` });
          out.push({ key: `tup-${i}`, labelKey: "datagen.f.techUptime", en: up.en, ar: up.ar });
          out.push({ key: `tbk-${i}`, labelKey: "datagen.f.techBackup", en: `${bk.job} ${bk.size} (${bk.status.en})`, ar: `${bk.job} ${bk.size} (${bk.status.ar})` });
          out.push({ key: `tcron-${i}`, labelKey: "datagen.f.scheduledTask", en: `${cron.cron} ${cron.taskEn}`, ar: `${cron.cron} ${cron.taskAr}` });
          out.push({ key: `tff-${i}`, labelKey: "datagen.f.featureFlag", en: `${ff.flag} ${ff.state.en}`, ar: `${ff.flag} ${ff.state.ar}` });
          out.push({ key: `teb-${i}`, labelKey: "datagen.f.errorBudget", en: eb.en, ar: eb.ar });
          out.push({ key: `toc-${i}`, labelKey: "datagen.f.onCall", en: `${oc.whoEn} ${oc.shift}`, ar: `${oc.whoAr} ${toArabicDigits(oc.shift)}` });
          out.push({ key: `tsp-${i}`, labelKey: "datagen.f.statusPage", en: sp.en, ar: sp.ar });
          out.push({ key: `tdb-${i}`, labelKey: "datagen.f.dbCluster", en: `${db.cluster} ${db.role} ${db.lag}`, ar: `${db.cluster} ${db.role} ${db.lag}` });
          out.push({ key: `tcache-${i}`, labelKey: "datagen.f.cacheStats", en: cache.en, ar: cache.ar });
          out.push({ key: `tq-${i}`, labelKey: "datagen.f.queueDepth", en: qd.en, ar: qd.ar });
          out.push({ key: `tlat-${i}`, labelKey: "datagen.f.techLatency", en: lat.en, ar: lat.ar });
          out.push({ key: `tcert-${i}`, labelKey: "datagen.f.certExpiry", en: `${cert.domain} ${cert.days}`, ar: `${cert.domain} ${toArabicDigits(cert.days)}` });
          out.push({ key: `tvpn-${i}`, labelKey: "datagen.f.vpnProfile", en: `${vpn.profile} ${vpn.protocol.en}`, ar: `${vpn.profile} ${vpn.protocol.ar}` });
          out.push({ key: `trel-${i}`, labelKey: "datagen.f.releaseTrain", en: `${rel.train} ${rel.date} (${rel.scope.en})`, ar: `${rel.train} ${toArabicDigits(rel.date)} (${rel.scope.ar})` });
          out.push({ key: `trb-${i}`, labelKey: "datagen.f.techRollback", en: rb.en, ar: rb.ar });
        }
      } else if (cat === "telecom") {
        for (let i = 0; i < n; i++) {
          const op = generateTelOperator();
          const plan = generateTelPlan(countryObj);
          const sim = generateTelSim(countryObj);
          const rc = generateTelRecharge(countryObj);
          const use = generateTelDataUsage();
          const roam = generateTelRoaming();
          const bill = generateTelBill(countryObj);
          const spd = generateTelSpeedTest();
          const cov = generateTelCoverage();
          const esim = generateTelEsim();
          const mnp = generateTelPorting();
          const fam = generateTelFamilyLine();
          const b2b = generateTelBusinessBundle();
          const dev = generateTelDeviceInstallment();
          const payg = generateTelPayAsYouGo();
          const intl = generateTelInternationalCall();
          const sms = generateTelSmsPack();
          const cc2 = generateTelCustomerCare();
          const store = generateTelStoreVisit();
          const out2 = generateTelOutage();
          out.push({ key: `top-${i}`, labelKey: "datagen.f.telecomOperator", en: op.en, ar: op.ar });
          out.push({ key: `tpl-${i}`, labelKey: "datagen.f.telecomPlan", en: `${plan.nameEn} ${plan.dataEn} ${plan.priceEn}`, ar: `${plan.nameAr} ${plan.dataAr} ${plan.priceAr}` });
          out.push({ key: `tsim-${i}`, labelKey: "datagen.f.simCard", en: sim.msisdn, ar: toArabicDigits(sim.msisdn) });
          out.push({ key: `ticcid-${i}`, labelKey: "datagen.f.simIccid", en: sim.iccid, ar: sim.iccid });
          out.push({ key: `trc-${i}`, labelKey: "datagen.f.rechargeVoucher", en: `${rc.voucher} ${rc.amountEn}`, ar: `${rc.voucher} ${rc.amountAr}` });
          out.push({ key: `tuse-${i}`, labelKey: "datagen.f.dataUsage", en: use.en, ar: use.ar });
          out.push({ key: `troam-${i}`, labelKey: "datagen.f.roamingRate", en: `${roam.countryEn} ${roam.rateEn} (${roam.status.en})`, ar: `${roam.countryAr} ${roam.rateAr} (${roam.status.ar})` });
          out.push({ key: `tbill-${i}`, labelKey: "datagen.f.telecomBill", en: `${bill.account} ${bill.amountEn} due ${bill.due}`, ar: `${bill.account} ${bill.amountAr} حتى ${toArabicDigits(bill.due)}` });
          out.push({ key: `tspd-${i}`, labelKey: "datagen.f.speedTest", en: `${spd.down}↓ ${spd.up}↑ ${spd.ping}`, ar: `${toArabicDigits(spd.down)}↓ ${toArabicDigits(spd.up)}↑ ${toArabicDigits(spd.ping)}` });
          out.push({ key: `tcov-${i}`, labelKey: "datagen.f.coverageQuality", en: cov.en, ar: cov.ar });
          out.push({ key: `tesim-${i}`, labelKey: "datagen.f.esimStatus", en: `${esim.eid.slice(0, 12)}… ${esim.status.en}`, ar: `${esim.eid.slice(0, 12)}… ${esim.status.ar}` });
          out.push({ key: `tmnp-${i}`, labelKey: "datagen.f.numberPorting", en: `${mnp.requestNo} ${mnp.status.en}`, ar: `${mnp.requestNo} ${mnp.status.ar}` });
          out.push({ key: `tfam-${i}`, labelKey: "datagen.f.familyLine", en: fam.en, ar: fam.ar });
          out.push({ key: `tb2b-${i}`, labelKey: "datagen.f.businessBundle", en: b2b.en, ar: b2b.ar });
          out.push({ key: `tdev-${i}`, labelKey: "datagen.f.deviceInstallment", en: `${dev.deviceEn} ${dev.monthlyEn} ${dev.months}`, ar: `${dev.deviceAr} ${dev.monthlyAr} ${toArabicDigits(dev.months)}` });
          out.push({ key: `tpayg-${i}`, labelKey: "datagen.f.payAsYouGo", en: payg.en, ar: payg.ar });
          out.push({ key: `tintl-${i}`, labelKey: "datagen.f.intlCallRate", en: `${intl.destEn} ${intl.rateEn}`, ar: `${intl.destAr} ${intl.rateAr}` });
          out.push({ key: `tsms-${i}`, labelKey: "datagen.f.smsPack", en: sms.en, ar: sms.ar });
          out.push({ key: `tcc-${i}`, labelKey: "datagen.f.careTicket", en: `${cc2.ticket} ${cc2.status.en}`, ar: `${cc2.ticket} ${cc2.status.ar}` });
          out.push({ key: `tstore-${i}`, labelKey: "datagen.f.storeVisit", en: store.en, ar: store.ar });
          out.push({ key: `tout-${i}`, labelKey: "datagen.f.networkOutage", en: out2.en, ar: out2.ar });
        }
      } else if (cat === "sports") {
        for (let i = 0; i < n; i++) {
          const club = generateSportClub();
          const league = generateSportLeague();
          const m = generateSportMatch();
          const st = generateSportStadium();
          const tix = generateSportTicket(countryObj);
          const season = generateSportSeason();
          const player = generateSportPlayer();
          const pos = generateSportPosition();
          const score = generateSportScore();
          const rank = generateSportTableRank();
          const tr = generateSportTransfer(countryObj);
          const inj = generateSportInjury();
          const trn = generateSportTraining();
          const fan = generateSportFanId();
          const gym = generateSportGymPlan(countryObj);
          const mara = generateSportMarathon();
          const padel = generateSportPadelBooking();
          const golf = generateSportGolfTee();
          const eq = generateSportEquestrian();
          const fan2 = generateSportFantasyTeam();
          out.push({ key: `sclub-${i}`, labelKey: "datagen.f.sportsClub", en: `${club.clubEn} (${club.cityEn})`, ar: `${club.clubAr} (${club.cityAr})` });
          out.push({ key: `sleague-${i}`, labelKey: "datagen.f.sportsLeague", en: league.en, ar: league.ar });
          out.push({ key: `smatch-${i}`, labelKey: "datagen.f.matchFixture", en: `${m.homeEn} vs ${m.awayEn} ${m.date} @${m.stadiumEn}`, ar: `${m.homeAr} ضد ${m.awayAr} ${toArabicDigits(m.date)} @${m.stadiumAr}` });
          out.push({ key: `sstad-${i}`, labelKey: "datagen.f.stadium", en: `${st.nameEn} ${st.capacity}`, ar: `${st.nameAr} ${toArabicDigits(st.capacity)}` });
          out.push({ key: `stix-${i}`, labelKey: "datagen.f.matchTicket", en: `${tix.match} ${tix.seat} ${tix.priceEn}`, ar: `${tix.match} ${tix.seat} ${tix.priceAr}` });
          out.push({ key: `sseason-${i}`, labelKey: "datagen.f.sportsSeason", en: season.en, ar: season.ar });
          out.push({ key: `splayer-${i}`, labelKey: "datagen.f.player", en: `${player.nameEn} #${player.number} ${player.positionEn}`, ar: `${player.nameAr} #${toArabicDigits(player.number)} ${player.positionAr}` });
          out.push({ key: `spos-${i}`, labelKey: "datagen.f.playerPosition", en: pos.en, ar: pos.ar });
          out.push({ key: `sscore-${i}`, labelKey: "datagen.f.matchScore", en: `${score.home}-${score.away} (${score.status.en})`, ar: `${toArabicDigits(score.home)}-${toArabicDigits(score.away)} (${score.status.ar})` });
          out.push({ key: `srank-${i}`, labelKey: "datagen.f.tableRank", en: `${rank.clubEn} ${rank.pts} ${rank.gd}`, ar: `${rank.clubAr} ${toArabicDigits(rank.pts)} ${rank.gd}` });
          out.push({ key: `strans-${i}`, labelKey: "datagen.f.playerTransfer", en: `${tr.playerEn}: ${tr.fromEn}→${tr.toEn} ${tr.feeEn}`, ar: `${tr.playerAr}: ${tr.fromAr}←${tr.toAr} ${tr.feeAr}` });
          out.push({ key: `sinj-${i}`, labelKey: "datagen.f.injuryStatus", en: inj.en, ar: inj.ar });
          out.push({ key: `strn-${i}`, labelKey: "datagen.f.trainingSession", en: trn.en, ar: trn.ar });
          out.push({ key: `sfan-${i}`, labelKey: "datagen.f.fanId", en: `${fan.memberNo} ${fan.tierEn}`, ar: `${fan.memberNo} ${fan.tierAr}` });
          out.push({ key: `sgym-${i}`, labelKey: "datagen.f.gymPlan", en: `${gym.planEn} ${gym.priceEn}`, ar: `${gym.planAr} ${gym.priceAr}` });
          out.push({ key: `smara-${i}`, labelKey: "datagen.f.marathonEvent", en: `${mara.eventEn} ${mara.distance} ${mara.date}`, ar: `${mara.eventAr} ${mara.distance} ${toArabicDigits(mara.date)}` });
          out.push({ key: `spadel-${i}`, labelKey: "datagen.f.padelBooking", en: `${padel.court} ${padel.slot}`, ar: `${padel.court} ${toArabicDigits(padel.slot)}` });
          out.push({ key: `sgolf-${i}`, labelKey: "datagen.f.golfTee", en: `${golf.courseEn} ${golf.slot}`, ar: `${golf.courseAr} ${toArabicDigits(golf.slot)}` });
          out.push({ key: `seq-${i}`, labelKey: "datagen.f.equestrianEvent", en: eq.en, ar: eq.ar });
          out.push({ key: `sfan2-${i}`, labelKey: "datagen.f.fantasyTeam", en: fan2.en, ar: fan2.ar });
        }
      } else if (cat === "media") {
        for (let i = 0; i < n; i++) {
          const ch = generateMediaChannel();
          const show = generateMediaShow();
          const mov = generateMediaMovie();
          const cin = generateMediaCinema();
          const tix = generateMediaCinemaTicket(countryObj);
          const season = generateMediaSeasonEvent();
          const con = generateMediaConcert();
          const pod = generateMediaPodcast();
          const plan = generateMediaStreamPlan(countryObj);
          const sub = generateMediaSubscription();
          const ad = generateMediaAdSlot(countryObj);
          const rate = generateMediaRating();
          const sub2 = generateMediaSubtitle();
          const dub = generateMediaDubbing();
          const pr = generateMediaPressRelease();
          const iv = generateMediaInterview();
          const fest = generateMediaFestival();
          const fair = generateMediaBookFair();
          const game = generateMediaGamingEvent();
          const fw = generateMediaFireworks();
          out.push({ key: `mch-${i}`, labelKey: "datagen.f.mediaChannel", en: ch.en, ar: ch.ar });
          out.push({ key: `mshow-${i}`, labelKey: "datagen.f.mediaShow", en: `${show.titleEn} (${show.genreEn}) ${show.time}`, ar: `${show.titleAr} (${show.genreAr}) ${toArabicDigits(show.time)}` });
          out.push({ key: `mmov-${i}`, labelKey: "datagen.f.mediaMovie", en: `${mov.titleEn} ${mov.rating} ${mov.duration}`, ar: `${mov.titleAr} ${mov.rating} ${toArabicDigits(mov.duration)}` });
          out.push({ key: `mcin-${i}`, labelKey: "datagen.f.cinemaHall", en: `${cin.mallEn} ${cin.screen} ${cin.slot}`, ar: `${cin.mallAr} ${cin.screen} ${toArabicDigits(cin.slot)}` });
          out.push({ key: `mtix-${i}`, labelKey: "datagen.f.cinemaTicket", en: `${tix.eventEn} ${tix.seat} ${tix.priceEn}`, ar: `${tix.eventAr} ${tix.seat} ${tix.priceAr}` });
          out.push({ key: `mseason-${i}`, labelKey: "datagen.f.seasonEvent", en: season.en, ar: season.ar });
          out.push({ key: `mcon-${i}`, labelKey: "datagen.f.concert", en: `${con.artistEn} @${con.venueEn} ${con.date}`, ar: `${con.artistAr} @${con.venueAr} ${toArabicDigits(con.date)}` });
          out.push({ key: `mpod-${i}`, labelKey: "datagen.f.podcast", en: `${pod.showEn} ${pod.episode} (${pod.duration})`, ar: `${pod.showAr} ${toArabicDigits(pod.episode)} (${toArabicDigits(pod.duration)})` });
          out.push({ key: `mplan-${i}`, labelKey: "datagen.f.streamPlan", en: `${plan.planEn} ${plan.priceEn} ${plan.screens}`, ar: `${plan.planAr} ${plan.priceAr} ${toArabicDigits(plan.screens)}` });
          out.push({ key: `msub-${i}`, labelKey: "datagen.f.streamSubscription", en: `${sub.serviceEn} renews ${sub.renewal}`, ar: `${sub.serviceAr} يتجدد ${toArabicDigits(sub.renewal)}` });
          out.push({ key: `mad-${i}`, labelKey: "datagen.f.adSlot", en: `${ad.slot} ${ad.priceEn}`, ar: `${ad.slot} ${ad.priceAr}` });
          out.push({ key: `mrate-${i}`, labelKey: "datagen.f.mediaRating", en: rate.en, ar: rate.ar });
          out.push({ key: `msub2-${i}`, labelKey: "datagen.f.subtitleTrack", en: sub2.en, ar: sub2.ar });
          out.push({ key: `mdub-${i}`, labelKey: "datagen.f.dubTrack", en: dub.en, ar: dub.ar });
          out.push({ key: `mpr-${i}`, labelKey: "datagen.f.pressRelease", en: pr.en, ar: pr.ar });
          out.push({ key: `miv-${i}`, labelKey: "datagen.f.mediaInterview", en: iv.en, ar: iv.ar });
          out.push({ key: `mfest-${i}`, labelKey: "datagen.f.filmFestival", en: fest.en, ar: fest.ar });
          out.push({ key: `mbook-${i}`, labelKey: "datagen.f.bookFair", en: fair.en, ar: fair.ar });
          out.push({ key: `mgame-${i}`, labelKey: "datagen.f.gamingEvent", en: game.en, ar: game.ar });
          out.push({ key: `mfw-${i}`, labelKey: "datagen.f.fireworksShow", en: fw.en, ar: fw.ar });
        }
      } else if (cat === "energy") {
        for (let i = 0; i < n; i++) {
          const prov = generateEnergyProvider();
          const bill = generateEnergyBill(countryObj);
          const meter = generateEnergyMeter();
          const tariff = generateEnergyTariff();
          const outg = generateEnergyOutage();
          const solar = generateEnergySolarQuote();
          const tip = generateEnergySavingTip();
          const ev = generateEnergyEvTariff();
          const fuel = generateEnergyFuelStation();
          const diesel = generateEnergyDieselOrder(countryObj);
          const tanker = generateEnergyWaterTanker(countryObj);
          const desal = generateEnergyDesalPlant();
          const carbon = generateEnergyCarbonFootprint();
          const green = generateEnergyGreenCert();
          const insp = generateEnergyInspection();
          const conn = generateEnergyConnectionFee(countryObj);
          const disc = generateEnergyDisconnection();
          const rec = generateEnergyReconnection();
          const alert = generateEnergyConsumptionAlert();
          const peak = generateEnergyPeakHour();
          out.push({ key: `eprov-${i}`, labelKey: "datagen.f.energyProvider", en: prov.en, ar: prov.ar });
          out.push({ key: `ebill-${i}`, labelKey: "datagen.f.energyBill", en: `${bill.account} ${bill.amountEn} ${bill.consumption} due ${bill.due}`, ar: `${bill.account} ${bill.amountAr} ${toArabicDigits(bill.consumption)} حتى ${toArabicDigits(bill.due)}` });
          out.push({ key: `emeter-${i}`, labelKey: "datagen.f.energyMeter", en: `${meter.meterNo} ${meter.type.en} ${meter.reading}`, ar: `${meter.meterNo} ${meter.type.ar} ${toArabicDigits(meter.reading)}` });
          out.push({ key: `etar-${i}`, labelKey: "datagen.f.energyTariff", en: tariff.en, ar: tariff.ar });
          out.push({ key: `eout-${i}`, labelKey: "datagen.f.energyOutage", en: outg.en, ar: outg.ar });
          out.push({ key: `esol-${i}`, labelKey: "datagen.f.solarQuote", en: `${solar.kw} ${solar.priceEn} (${solar.payback.en})`, ar: `${solar.kw} ${solar.priceAr} (${solar.payback.ar})` });
          out.push({ key: `etip-${i}`, labelKey: "datagen.f.savingTip", en: tip.en, ar: tip.ar });
          out.push({ key: `eev-${i}`, labelKey: "datagen.f.evTariff", en: ev.en, ar: ev.ar });
          out.push({ key: `efuel-${i}`, labelKey: "datagen.f.fuelStation", en: `${fuel.stationEn} ${fuel.fuel} ${fuel.priceEn}`, ar: `${fuel.stationAr} ${fuel.fuel} ${fuel.priceAr}` });
          out.push({ key: `edies-${i}`, labelKey: "datagen.f.dieselOrder", en: `${diesel.litres} = ${diesel.amountEn}`, ar: `${diesel.litres} = ${diesel.amountAr}` });
          out.push({ key: `etank-${i}`, labelKey: "datagen.f.waterTanker", en: `${tanker.size} ${tanker.priceEn} (${tanker.eta.en})`, ar: `${tanker.size} ${tanker.priceAr} (${tanker.eta.ar})` });
          out.push({ key: `edesal-${i}`, labelKey: "datagen.f.desalPlant", en: desal.en, ar: desal.ar });
          out.push({ key: `ecarb-${i}`, labelKey: "datagen.f.carbonFootprint", en: carbon.en, ar: carbon.ar });
          out.push({ key: `egreen-${i}`, labelKey: "datagen.f.greenCert", en: green.en, ar: green.ar });
          out.push({ key: `einsp-${i}`, labelKey: "datagen.f.energyInspection", en: insp.en, ar: insp.ar });
          out.push({ key: `econn-${i}`, labelKey: "datagen.f.connectionFee", en: `${conn.feeEn} (${conn.days})`, ar: `${conn.feeAr} (${toArabicDigits(conn.days)})` });
          out.push({ key: `edisc-${i}`, labelKey: "datagen.f.disconnectionNotice", en: disc.en, ar: disc.ar });
          out.push({ key: `erec-${i}`, labelKey: "datagen.f.reconnection", en: rec.en, ar: rec.ar });
          out.push({ key: `ealert-${i}`, labelKey: "datagen.f.consumptionAlert", en: alert.en, ar: alert.ar });
          out.push({ key: `epeak-${i}`, labelKey: "datagen.f.peakHours", en: peak.en, ar: peak.ar });
        }
      } else if (cat === "logistics") {
        for (let i = 0; i < n; i++) {
          const sh = generateLogisticsShipment();
          const wh = generateLogisticsWarehouse();
          const truck = generateLogisticsFleetTruck();
          const cold = generateLogisticsColdChain();
          const duty = generateLogisticsCustomsDuty(countryObj);
          const lm = generateLogisticsLastMile();
          const plt = generateLogisticsPallet();
          const fork = generateLogisticsForklift();
          const stop = generateLogisticsRouteStop();
          const delay = generateLogisticsDelayReason();
          const pod = generateLogisticsProofOfDelivery();
          const fr = generateLogisticsFreightQuote(countryObj);
          const seal = generateLogisticsContainerSeal();
          const slot = generateLogisticsPortSlot();
          const att = generateLogisticsDeliveryAttempt();
          const rto = generateLogisticsReturnToOrigin();
          const kpi = generateLogisticsKpi();
          const shift = generateLogisticsDriverShift();
          const fuel = generateLogisticsFuelCard(countryObj);
          const gp = generateLogisticsGatePass();
          out.push({ key: `lsh-${i}`, labelKey: "datagen.f.logisticsShipment", en: `${sh.tracking} ${sh.status.en} ETA ${sh.eta}`, ar: `${sh.tracking} ${sh.status.ar} الوصول ${toArabicDigits(sh.eta)}` });
          out.push({ key: `lwh-${i}`, labelKey: "datagen.f.warehouse", en: `${wh.code} ${wh.cityEn} (${wh.capacity.en})`, ar: `${wh.code} ${wh.cityAr} (${wh.capacity.ar})` });
          out.push({ key: `ltr-${i}`, labelKey: "datagen.f.fleetTruck", en: `${truck.plate} ${truck.driverEn} (${truck.status.en})`, ar: `${truck.plate} ${truck.driverAr} (${truck.status.ar})` });
          out.push({ key: `lcc-${i}`, labelKey: "datagen.f.coldChain", en: cold.en, ar: cold.ar });
          out.push({ key: `lcd-${i}`, labelKey: "datagen.f.customsDuty", en: `${duty.amountEn} (${duty.status.en})`, ar: `${duty.amountAr} (${duty.status.ar})` });
          out.push({ key: `llm-${i}`, labelKey: "datagen.f.lastMile", en: `${lm.stop} ${lm.window} (${lm.proof.en})`, ar: `${lm.stop} ${lm.window} (${lm.proof.ar})` });
          out.push({ key: `lplt-${i}`, labelKey: "datagen.f.pallet", en: `${plt.id} ${plt.weight} ${plt.location}`, ar: `${plt.id} ${toArabicDigits(plt.weight)} ${plt.location}` });
          out.push({ key: `lfork-${i}`, labelKey: "datagen.f.forklift", en: fork.en, ar: fork.ar });
          out.push({ key: `lstop-${i}`, labelKey: "datagen.f.routeStop", en: `${stop.seq} ${stop.addressEn} ${stop.eta}`, ar: `${stop.seq} ${stop.addressAr} ${toArabicDigits(stop.eta)}` });
          out.push({ key: `ldly-${i}`, labelKey: "datagen.f.delayReason", en: delay.en, ar: delay.ar });
          out.push({ key: `lpod-${i}`, labelKey: "datagen.f.pod", en: `${pod.pod} ${pod.signerEn} ${pod.time}`, ar: `${pod.pod} ${pod.signerAr} ${toArabicDigits(pod.time)}` });
          out.push({ key: `lfr-${i}`, labelKey: "datagen.f.freightQuote", en: `${fr.lane} ${fr.amountEn} ${fr.transit}`, ar: `${fr.lane} ${fr.amountAr} ${toArabicDigits(fr.transit)}` });
          out.push({ key: `lseal-${i}`, labelKey: "datagen.f.containerSeal", en: `${seal.container} ${seal.seal} (${seal.status.en})`, ar: `${seal.container} ${seal.seal} (${seal.status.ar})` });
          out.push({ key: `lport-${i}`, labelKey: "datagen.f.portSlot", en: slot.en, ar: slot.ar });
          out.push({ key: `latt-${i}`, labelKey: "datagen.f.deliveryAttempt", en: att.en, ar: att.ar });
          out.push({ key: `lrto-${i}`, labelKey: "datagen.f.returnToOrigin", en: `${rto.rma} (${rto.reason.en})`, ar: `${rto.rma} (${rto.reason.ar})` });
          out.push({ key: `lkpi-${i}`, labelKey: "datagen.f.logisticsKpi", en: kpi.en, ar: kpi.ar });
          out.push({ key: `lshift-${i}`, labelKey: "datagen.f.driverShift", en: shift.en, ar: shift.ar });
          out.push({ key: `lfuel-${i}`, labelKey: "datagen.f.fuelCard", en: `${fuel.card} ${fuel.balanceEn}`, ar: `${fuel.card} ${fuel.balanceAr}` });
          out.push({ key: `lgp-${i}`, labelKey: "datagen.f.gatePass", en: `${gp.pass} till ${gp.validTill} (${gp.status.en})`, ar: `${gp.pass} حتى ${toArabicDigits(gp.validTill)} (${gp.status.ar})` });
        }
      } else if (cat === "construction") {
        for (let i = 0; i < n; i++) {
          const site = generateConstructionSite();
          const perm = generateConstructionPermit();
          const crane = generateConstructionCrane();
          const safe = generateConstructionSafety();
          const conc = generateConstructionConcrete();
          const insp = generateConstructionInspection2();
          const man = generateConstructionManpower();
          const eq = generateConstructionEquipment();
          const mat = generateConstructionMaterial();
          const prog = generateConstructionProgress();
          const snag = generateConstructionSnag2();
          const ho = generateConstructionHandover2();
          const tbt = generateConstructionToolbox();
          const heat = generateConstructionHeatIndex();
          const surv = generateConstructionSurveyPoint();
          const vo = generateConstructionVariation();
          const dpr = generateConstructionDailyReport();
          const tag = generateConstructionScaffoldTag();
          const lift = generateConstructionLiftPlan();
          const sd = generateConstructionShopDrawing();
          out.push({ key: `csite-${i}`, labelKey: "datagen.f.constructionSite", en: `${site.nameEn} (${site.cityEn}) ${site.phase.en}`, ar: `${site.nameAr} (${site.cityAr}) ${site.phase.ar}` });
          out.push({ key: `cperm-${i}`, labelKey: "datagen.f.constructionPermit", en: `${perm.permit} ${perm.typeEn} till ${perm.expiry}`, ar: `${perm.permit} ${perm.typeAr} حتى ${toArabicDigits(perm.expiry)}` });
          out.push({ key: `ccrane-${i}`, labelKey: "datagen.f.craneStatus", en: `${crane.id} ${crane.height} (${crane.status.en})`, ar: `${crane.id} ${toArabicDigits(crane.height)} (${crane.status.ar})` });
          out.push({ key: `csafe-${i}`, labelKey: "datagen.f.safetyBrief", en: safe.en, ar: safe.ar });
          out.push({ key: `cconc-${i}`, labelKey: "datagen.f.concretePour", en: `${conc.mix} slump ${conc.slump} ${conc.pourDate}`, ar: `${conc.mix} هبوط ${toArabicDigits(conc.slump)} ${toArabicDigits(conc.pourDate)}` });
          out.push({ key: `cinsp-${i}`, labelKey: "datagen.f.siteInspection", en: `${insp.report} ${insp.result.en}`, ar: `${insp.report} ${insp.result.ar}` });
          out.push({ key: `cman-${i}`, labelKey: "datagen.f.siteManpower", en: man.en, ar: man.ar });
          out.push({ key: `ceq-${i}`, labelKey: "datagen.f.siteEquipment", en: `${eq.id} ${eq.typeEn} ${eq.hours}`, ar: `${eq.id} ${eq.typeAr} ${toArabicDigits(eq.hours)}` });
          out.push({ key: `cmat-${i}`, labelKey: "datagen.f.siteMaterial", en: `${mat.materialEn} ${mat.qty} ${mat.batch}`, ar: `${mat.materialAr} ${toArabicDigits(mat.qty)} ${mat.batch}` });
          out.push({ key: `cprog-${i}`, labelKey: "datagen.f.siteProgress", en: prog.en, ar: prog.ar });
          out.push({ key: `csnag-${i}`, labelKey: "datagen.f.siteSnag", en: `${snag.id} ${snag.trade.en} (${snag.status.en})`, ar: `${snag.id} ${snag.trade.ar} (${snag.status.ar})` });
          out.push({ key: `cho-${i}`, labelKey: "datagen.f.sectionHandover", en: ho.en, ar: ho.ar });
          out.push({ key: `ctbt-${i}`, labelKey: "datagen.f.toolboxTalk", en: tbt.en, ar: tbt.ar });
          out.push({ key: `cheat-${i}`, labelKey: "datagen.f.heatIndex", en: heat.en, ar: heat.ar });
          out.push({ key: `csurv-${i}`, labelKey: "datagen.f.surveyPoint", en: `${surv.point} ${surv.level}`, ar: `${surv.point} ${surv.level}` });
          out.push({ key: `cvo-${i}`, labelKey: "datagen.f.variationOrder", en: `${vo.vo} ${vo.amountEn} (${vo.status.en})`, ar: `${vo.vo} ${vo.amountAr} (${vo.status.ar})` });
          out.push({ key: `cdpr-${i}`, labelKey: "datagen.f.dailyReport", en: `${dpr.date} ${dpr.workers}, ${dpr.equipment}`, ar: `${toArabicDigits(dpr.date)} ${toArabicDigits(dpr.workers)}، ${toArabicDigits(dpr.equipment)}` });
          out.push({ key: `ctag-${i}`, labelKey: "datagen.f.scaffoldTag", en: tag.en, ar: tag.ar });
          out.push({ key: `clift-${i}`, labelKey: "datagen.f.liftPlan", en: `${lift.lift} ${lift.weight} ${lift.crane}`, ar: `${lift.lift} ${lift.weight} ${lift.crane}` });
          out.push({ key: `csd-${i}`, labelKey: "datagen.f.shopDrawing", en: `${sd.drawing} ${sd.rev} (${sd.status.en})`, ar: `${sd.drawing} ${sd.rev} (${sd.status.ar})` });
        }
      } else if (cat === "hospitality") {
        for (let i = 0; i < n; i++) {
          const bk = generateHospitalityBooking();
          const ci = generateHospitalityCheckin();
          const room = generateHospitalityRoom();
          const am = generateHospitalityAmenity();
          const rs = generateHospitalityRoomService();
          const cc2 = generateHospitalityConcierge();
          const hk = generateHospitalityHousekeeping();
          const lnd = generateHospitalityLaundry();
          const mb = generateHospitalityMinibar();
          const folio = generateHospitalityFolio(countryObj);
          const co = generateHospitalityCheckout();
          const loy = generateHospitalityLoyaltyStay();
          const ev = generateHospitalityEventBooking();
          const spa = generateHospitalitySpaSlot();
          const air = generateHospitalityAirportPickup();
          const fb = generateHospitalityGuestFeedback();
          const lf = generateHospitalityLostFound();
          const wu = generateHospitalityWakeUp();
          const ns = generateHospitalityNoShow();
          const bid = generateHospitalityUpgradeBid();
          out.push({ key: `hbk-${i}`, labelKey: "datagen.f.hotelBooking", en: `${bk.confirmation} ${bk.hotelEn} ${bk.nights}`, ar: `${bk.confirmation} ${bk.hotelAr} ${toArabicDigits(bk.nights)}` });
          out.push({ key: `hci-${i}`, labelKey: "datagen.f.hotelCheckin", en: ci.en, ar: ci.ar });
          out.push({ key: `hroom-${i}`, labelKey: "datagen.f.hotelRoom", en: `${room.room} ${room.typeEn} (${room.viewEn})`, ar: `${room.room} ${room.typeAr} (${room.viewAr})` });
          out.push({ key: `ham-${i}`, labelKey: "datagen.f.hotelAmenity", en: am.en, ar: am.ar });
          out.push({ key: `hrs-${i}`, labelKey: "datagen.f.roomService", en: `${rs.order} ${rs.itemEn} ${rs.eta}`, ar: `${rs.order} ${rs.itemAr} ${toArabicDigits(rs.eta)}` });
          out.push({ key: `hcc-${i}`, labelKey: "datagen.f.concierge", en: cc2.en, ar: cc2.ar });
          out.push({ key: `hhk-${i}`, labelKey: "datagen.f.housekeeping", en: hk.en, ar: hk.ar });
          out.push({ key: `hlnd-${i}`, labelKey: "datagen.f.laundryBag", en: `${lnd.bag} ${lnd.pieces} ready ${lnd.readyBy}`, ar: `${lnd.bag} ${toArabicDigits(lnd.pieces)} جاهز ${toArabicDigits(lnd.readyBy)}` });
          out.push({ key: `hmb-${i}`, labelKey: "datagen.f.minibar", en: mb.en, ar: mb.ar });
          out.push({ key: `hfolio-${i}`, labelKey: "datagen.f.hotelFolio", en: `${folio.folio} ${folio.totalEn} (${folio.nights})`, ar: `${folio.folio} ${folio.totalAr} (${toArabicDigits(folio.nights)})` });
          out.push({ key: `hco-${i}`, labelKey: "datagen.f.hotelCheckout", en: co.en, ar: co.ar });
          out.push({ key: `hloy-${i}`, labelKey: "datagen.f.loyaltyStay", en: loy.en, ar: loy.ar });
          out.push({ key: `hev-${i}`, labelKey: "datagen.f.eventBooking", en: `${ev.hallEn} ${ev.guests} ${ev.date}`, ar: `${ev.hallAr} ${toArabicDigits(ev.guests)} ${toArabicDigits(ev.date)}` });
          out.push({ key: `hspa-${i}`, labelKey: "datagen.f.spaSlot", en: `${spa.treatmentEn} ${spa.slot}`, ar: `${spa.treatmentAr} ${toArabicDigits(spa.slot)}` });
          out.push({ key: `hair-${i}`, labelKey: "datagen.f.airportPickup", en: `${air.flight} ${air.driverEn} [${air.signboard}]`, ar: `${air.flight} ${air.driverAr} [${air.signboard}]` });
          out.push({ key: `hfb-${i}`, labelKey: "datagen.f.guestFeedback", en: fb.en, ar: fb.ar });
          out.push({ key: `hlf-${i}`, labelKey: "datagen.f.lostFound", en: `${lf.tag} ${lf.itemEn} (${lf.status.en})`, ar: `${lf.tag} ${lf.itemAr} (${lf.status.ar})` });
          out.push({ key: `hwu-${i}`, labelKey: "datagen.f.wakeUpCall", en: wu.en, ar: wu.ar });
          out.push({ key: `hns-${i}`, labelKey: "datagen.f.hotelNoShow", en: ns.en, ar: ns.ar });
          out.push({ key: `hbid-${i}`, labelKey: "datagen.f.upgradeBid", en: bid.en, ar: bid.ar });
        }
      } else if (cat === "agriculture") {
        for (let i = 0; i < n; i++) {
          const farm = generateAgriFarm();
          const dt = generateAgriDateHarvest();
          const crop = generateAgriCrop();
          const live = generateAgriLivestock();
          const irr = generateAgriIrrigation();
          const soil = generateAgriSoilTest();
          const ws = generateAgriWeatherStation();
          const pest = generateAgriPesticide();
          const fert = generateAgriFertilizer();
          const milk = generateAgriMilkYield();
          const honey = generateAgriHoneyBatch();
          const olive = generateAgriOliveOil();
          const gh = generateAgriGreenhouse();
          const aqua = generateAgriAquaculture();
          const poul = generateAgriPoultryBatch();
          const feed = generateAgriFeedRation();
          const mkt = generateAgriMarketPrice();
          const sub = generateAgriSubsidy();
          const drone = generateAgriDroneSpray();
          const well = generateAgriWellLevel();
          out.push({ key: `afarm-${i}`, labelKey: "datagen.f.farm", en: `${farm.nameEn} (${farm.regionEn}) ${farm.area}`, ar: `${farm.nameAr} (${farm.regionAr}) ${toArabicDigits(farm.area)}` });
          out.push({ key: `adt-${i}`, labelKey: "datagen.f.dateHarvest", en: `${dt.varietyEn} ${dt.qty} (${dt.grade.en})`, ar: `${dt.varietyAr} ${toArabicDigits(dt.qty)} (${dt.grade.ar})` });
          out.push({ key: `acrop-${i}`, labelKey: "datagen.f.cropPlot", en: crop.en, ar: crop.ar });
          out.push({ key: `alive-${i}`, labelKey: "datagen.f.livestock", en: `${live.head} ${live.type.en} (${live.vet.en})`, ar: `${toArabicDigits(live.head)} ${live.type.ar} (${live.vet.ar})` });
          out.push({ key: `airr-${i}`, labelKey: "datagen.f.irrigation", en: irr.en, ar: irr.ar });
          out.push({ key: `asoil-${i}`, labelKey: "datagen.f.soilTest", en: `pH ${soil.ph}, EC ${soil.ec} (${soil.status.en})`, ar: `حموضة ${toArabicDigits(soil.ph)}، ملوحة ${toArabicDigits(soil.ec)} (${soil.status.ar})` });
          out.push({ key: `aws-${i}`, labelKey: "datagen.f.weatherStation", en: `${ws.temp}, ${ws.humidity}, ${ws.wind}`, ar: `${toArabicDigits(ws.temp)}، ${toArabicDigits(ws.humidity)}، ${toArabicDigits(ws.wind)}` });
          out.push({ key: `apest-${i}`, labelKey: "datagen.f.pesticideDose", en: `${pest.product} ${pest.dose} PHI ${pest.phi}`, ar: `${pest.product} ${pest.dose} فترة أمان ${toArabicDigits(pest.phi)}` });
          out.push({ key: `afert-${i}`, labelKey: "datagen.f.fertilizerRate", en: `${fert.product} ${fert.rate}`, ar: `${fert.product} ${toArabicDigits(fert.rate)}` });
          out.push({ key: `amilk-${i}`, labelKey: "datagen.f.milkYield", en: milk.en, ar: milk.ar });
          out.push({ key: `ahoney-${i}`, labelKey: "datagen.f.honeyBatch", en: `${honey.typeEn} ${honey.kg} (${honey.grade.en})`, ar: `${honey.typeAr} ${toArabicDigits(honey.kg)} (${honey.grade.ar})` });
          out.push({ key: `aolive-${i}`, labelKey: "datagen.f.oliveOil", en: olive.en, ar: olive.ar });
          out.push({ key: `agh-${i}`, labelKey: "datagen.f.greenhouse", en: `${gh.house} ${gh.cropEn} ${gh.temp}`, ar: `${gh.house} ${gh.cropAr} ${toArabicDigits(gh.temp)}` });
          out.push({ key: `aaqua-${i}`, labelKey: "datagen.f.aquaculture", en: aqua.en, ar: aqua.ar });
          out.push({ key: `apoul-${i}`, labelKey: "datagen.f.poultryBatch", en: `${poul.batch} ${poul.birds} birds (${poul.mortality})`, ar: `${poul.batch} ${toArabicDigits(poul.birds)} طير (${toArabicDigits(poul.mortality)})` });
          out.push({ key: `afeed-${i}`, labelKey: "datagen.f.feedRation", en: feed.en, ar: feed.ar });
          out.push({ key: `amkt-${i}`, labelKey: "datagen.f.marketPrice", en: `${mkt.commodityEn} ${mkt.priceEn}`, ar: `${mkt.commodityAr} ${mkt.priceAr}` });
          out.push({ key: `asub-${i}`, labelKey: "datagen.f.ruralSubsidy", en: sub.en, ar: sub.ar });
          out.push({ key: `adrone-${i}`, labelKey: "datagen.f.droneSpray", en: `${drone.drone} ${drone.hectares} (${drone.status.en})`, ar: `${drone.drone} ${toArabicDigits(drone.hectares)} (${drone.status.ar})` });
          out.push({ key: `awell-${i}`, labelKey: "datagen.f.wellLevel", en: well.en, ar: well.ar });
        }
      } else if (cat === "legal") {
        for (let i = 0; i < n; i++) {
          const c = generateLegalContract(countryObj);
          const poa = generateLegalPowerOfAttorney();
          const h = generateLegalCourtHearing();
          const arb = generateLegalArbitration();
          const not = generateLegalNotarySlot();
          const will = generateLegalWill();
          const tm = generateLegalTrademark();
          const lease = generateLegalLeaseDispute();
          const lab = generateLegalLaborCase();
          const comp = generateLegalComplianceCheck();
          const fine = generateLegalFine(countryObj);
          const ap = generateLegalAppeal();
          const med = generateLegalMediation();
          const tr = generateLegalTranslation();
          const ret = generateLegalRetainer();
          const op = generateLegalOpinion();
          const dd = generateLegalDueDiligence();
          const esc = generateLegalEscrow(countryObj);
          const lia = generateLegalLiability();
          const pack = generateLegalStartupPack();
          out.push({ key: `lgc-${i}`, labelKey: "datagen.f.legalContract", en: `${c.no} ${c.typeEn} ${c.valueEn} (${c.status.en})`, ar: `${c.no} ${c.typeAr} ${c.valueAr} (${c.status.ar})` });
          out.push({ key: `lpoa-${i}`, labelKey: "datagen.f.powerOfAttorney", en: `${poa.no}: ${poa.principalEn} → ${poa.agentEn} (${poa.scope.en})`, ar: `${poa.no}: ${poa.principalAr} ← ${poa.agentAr} (${poa.scope.ar})` });
          out.push({ key: `lch-${i}`, labelKey: "datagen.f.courtHearing", en: `${h.caseNo} ${h.courtEn} ${h.date} (${h.status.en})`, ar: `${h.caseNo} ${h.courtAr} ${toArabicDigits(h.date)} (${h.status.ar})` });
          out.push({ key: `larb-${i}`, labelKey: "datagen.f.arbitration", en: `${arb.case} ${arb.centerEn} (${arb.status.en})`, ar: `${arb.case} ${arb.centerAr} (${arb.status.ar})` });
          out.push({ key: `lnot-${i}`, labelKey: "datagen.f.notarySlot", en: not.en, ar: not.ar });
          out.push({ key: `lwill-${i}`, labelKey: "datagen.f.willDeed", en: `${will.no} ${will.witnesses} (${will.status.en})`, ar: `${will.no} ${toArabicDigits(will.witnesses)} (${will.status.ar})` });
          out.push({ key: `ltm-${i}`, labelKey: "datagen.f.trademark", en: `${tm.mark} ${tm.class} (${tm.status.en})`, ar: `${tm.mark} ${tm.class} (${tm.status.ar})` });
          out.push({ key: `lls-${i}`, labelKey: "datagen.f.leaseDispute", en: lease.en, ar: lease.ar });
          out.push({ key: `llab-${i}`, labelKey: "datagen.f.laborCase", en: `${lab.caseNo} ${lab.claimEn} (${lab.status.en})`, ar: `${lab.caseNo} ${lab.claimAr} (${lab.status.ar})` });
          out.push({ key: `lcomp-${i}`, labelKey: "datagen.f.complianceCheck", en: comp.en, ar: comp.ar });
          out.push({ key: `lfine-${i}`, labelKey: "datagen.f.legalFine", en: `${fine.violationEn} ${fine.amountEn} due ${fine.due}`, ar: `${fine.violationAr} ${fine.amountAr} حتى ${toArabicDigits(fine.due)}` });
          out.push({ key: `lap-${i}`, labelKey: "datagen.f.appeal", en: `${ap.appealNo} ${ap.status.en}`, ar: `${ap.appealNo} ${ap.status.ar}` });
          out.push({ key: `lmed-${i}`, labelKey: "datagen.f.mediation", en: med.en, ar: med.ar });
          out.push({ key: `ltr-${i}`, labelKey: "datagen.f.legalTranslation", en: `${tr.docEn} ${tr.pages} = ${tr.priceEn}`, ar: `${tr.docAr} ${toArabicDigits(tr.pages)} = ${tr.priceAr}` });
          out.push({ key: `lret-${i}`, labelKey: "datagen.f.legalRetainer", en: `${ret.firmEn} ${ret.hours} @${ret.rateEn}`, ar: `${ret.firmAr} ${toArabicDigits(ret.hours)} @${ret.rateAr}` });
          out.push({ key: `lop-${i}`, labelKey: "datagen.f.legalOpinion", en: op.en, ar: op.ar });
          out.push({ key: `ldd-${i}`, labelKey: "datagen.f.dueDiligence", en: dd.en, ar: dd.ar });
          out.push({ key: `lesc-${i}`, labelKey: "datagen.f.escrow", en: `${esc.ref} ${esc.amountEn} (${esc.status.en})`, ar: `${esc.ref} ${esc.amountAr} (${esc.status.ar})` });
          out.push({ key: `llia-${i}`, labelKey: "datagen.f.liabilityCover", en: lia.en, ar: lia.ar });
          out.push({ key: `lpack-${i}`, labelKey: "datagen.f.startupPack", en: pack.en, ar: pack.ar });
        }
      } else if (cat === "weather") {
        for (let i = 0; i < n; i++) {
          const now = generateWeatherNow();
          const fc = generateWeatherForecast();
          const dust = generateWeatherDustAlert();
          const heat = generateWeatherHeatWarning();
          const rain = generateWeatherRainChance();
          const hum = generateWeatherHumidity();
          const wind = generateWeatherWind();
          const vis = generateWeatherVisibility();
          const aqi = generateWeatherAqi();
          const uv = generateWeatherUvIndex();
          const sun = generateWeatherSunriseSunset();
          const sea = generateWeatherSeaState();
          const storm = generateWeatherSandstorm();
          const fog = generateWeatherFog();
          const week = generateWeatherWeekly();
          const hist = generateWeatherHistorical();
          const lvl = generateWeatherAlertLevel();
          const cloth = generateWeatherClothing();
          const wash = generateWeatherCarWash();
          const dust2 = generateWeatherPrayerDust();
          out.push({ key: `wnow-${i}`, labelKey: "datagen.f.weatherNow", en: `${now.temp}, ${now.humidity}, ${now.wind} — ${now.condition.en}`, ar: `${toArabicDigits(now.temp)}، ${toArabicDigits(now.humidity)}، ${toArabicDigits(now.wind)} — ${now.condition.ar}` });
          out.push({ key: `wfc-${i}`, labelKey: "datagen.f.weatherForecast", en: `${fc.day}: ${fc.high}/${fc.low} ${fc.condition.en}`, ar: `${toArabicDigits(fc.day)}: ${toArabicDigits(fc.high)}/${toArabicDigits(fc.low)} ${fc.condition.ar}` });
          out.push({ key: `wdust-${i}`, labelKey: "datagen.f.dustAlert", en: dust.en, ar: dust.ar });
          out.push({ key: `wheat-${i}`, labelKey: "datagen.f.heatWarning", en: heat.en, ar: heat.ar });
          out.push({ key: `wrain-${i}`, labelKey: "datagen.f.rainChance", en: rain.en, ar: rain.ar });
          out.push({ key: `whum-${i}`, labelKey: "datagen.f.humidity", en: hum.en, ar: hum.ar });
          out.push({ key: `wwind-${i}`, labelKey: "datagen.f.wind", en: `${wind.speed} ${wind.dir.en}`, ar: `${toArabicDigits(wind.speed)} ${wind.dir.ar}` });
          out.push({ key: `wvis-${i}`, labelKey: "datagen.f.visibility", en: vis.en, ar: vis.ar });
          out.push({ key: `waqi-${i}`, labelKey: "datagen.f.airQuality", en: `${aqi.index} (${aqi.level.en})`, ar: `${aqi.index} (${aqi.level.ar})` });
          out.push({ key: `wuv-${i}`, labelKey: "datagen.f.uvIndex", en: uv.en, ar: uv.ar });
          out.push({ key: `wsun-${i}`, labelKey: "datagen.f.sunTimes", en: sun.en, ar: sun.ar });
          out.push({ key: `wsea-${i}`, labelKey: "datagen.f.seaState", en: sea.en, ar: sea.ar });
          out.push({ key: `wstorm-${i}`, labelKey: "datagen.f.sandstorm", en: storm.en, ar: storm.ar });
          out.push({ key: `wfog-${i}`, labelKey: "datagen.f.fogAdvisory", en: fog.en, ar: fog.ar });
          out.push({ key: `wweek-${i}`, labelKey: "datagen.f.weeklyOutlook", en: week.en, ar: week.ar });
          out.push({ key: `whist-${i}`, labelKey: "datagen.f.historicalWeather", en: hist.en, ar: hist.ar });
          out.push({ key: `wlvl-${i}`, labelKey: "datagen.f.alertLevel", en: lvl.en, ar: lvl.ar });
          out.push({ key: `wcloth-${i}`, labelKey: "datagen.f.whatToWear", en: cloth.en, ar: cloth.ar });
          out.push({ key: `wwash-${i}`, labelKey: "datagen.f.carWashAdvice", en: wash.en, ar: wash.ar });
          out.push({ key: `wpray-${i}`, labelKey: "datagen.f.dustPrayerNote", en: dust2.en, ar: dust2.ar });
        }
      } else if (cat === "emergency") {
        for (let i = 0; i < n; i++) {
          const call = generateEmergencyCall();
          const dsp = generateEmergencyDispatch();
          const amb = generateEmergencyAmbulance();
          const fire = generateEmergencyFireReport();
          const pol = generateEmergencyPoliceReport();
          const bed = generateEmergencyHospitalBed();
          const blood = generateEmergencyBloodRequest();
          const sh = generateEmergencyShelter();
          const evac = generateEmergencyEvacRoute();
          const drill = generateEmergencyDrill();
          const card = generateEmergencyCard();
          const fa = generateEmergencyFirstAid();
          const pois = generateEmergencyPoisonHotline();
          const road = generateEmergencyRoadside();
          const black = generateEmergencyBlackout();
          const flood = generateEmergencyFloodWatch();
          const trem = generateEmergencyTremor();
          const lost = generateEmergencyLostChild();
          const pet = generateEmergencyPetRescue();
          const vol = generateEmergencyVolunteerShift();
          out.push({ key: `ecall-${i}`, labelKey: "datagen.f.emergencyNumber", en: `${call.number} ${call.service.en} (${call.priority.en})`, ar: `${call.number} ${call.service.ar} (${call.priority.ar})` });
          out.push({ key: `edsp-${i}`, labelKey: "datagen.f.dispatchStatus", en: `${dsp.unit} ETA ${dsp.eta} (${dsp.status.en})`, ar: `${dsp.unit} الوصول ${toArabicDigits(dsp.eta)} (${dsp.status.ar})` });
          out.push({ key: `eamb-${i}`, labelKey: "datagen.f.ambulance", en: `${amb.plate} ${amb.crew} ETA ${amb.eta}`, ar: `${amb.plate} ${toArabicDigits(amb.crew)} الوصول ${toArabicDigits(amb.eta)}` });
          out.push({ key: `efire-${i}`, labelKey: "datagen.f.fireReport", en: `${fire.station} ${fire.trucks} (${fire.status.en})`, ar: `${fire.station} ${toArabicDigits(fire.trucks)} (${fire.status.ar})` });
          out.push({ key: `epol-${i}`, labelKey: "datagen.f.policeReport", en: `${pol.reportNo} ${pol.districtEn} (${pol.status.en})`, ar: `${pol.reportNo} ${pol.districtAr} (${pol.status.ar})` });
          out.push({ key: `ebed-${i}`, labelKey: "datagen.f.hospitalBeds", en: `${bed.hospitalEn}: ${bed.available}/${bed.total}`, ar: `${bed.hospitalAr}: ${toArabicDigits(bed.available)}/${toArabicDigits(bed.total)}` });
          out.push({ key: `eblood-${i}`, labelKey: "datagen.f.bloodRequest", en: `${blood.group} ${blood.units} (${blood.urgency.en})`, ar: `${blood.group} ${toArabicDigits(blood.units)} (${blood.urgency.ar})` });
          out.push({ key: `esh-${i}`, labelKey: "datagen.f.evacShelter", en: `${sh.centerEn} ${sh.occupied}/${sh.capacity}`, ar: `${sh.centerAr} ${toArabicDigits(sh.occupied)}/${toArabicDigits(sh.capacity)}` });
          out.push({ key: `eevac-${i}`, labelKey: "datagen.f.evacRoute", en: evac.en, ar: evac.ar });
          out.push({ key: `edrill-${i}`, labelKey: "datagen.f.emergencyDrill", en: `${drill.typeEn} ${drill.date} @${drill.siteEn}`, ar: `${drill.typeAr} ${toArabicDigits(drill.date)} @${drill.siteAr}` });
          out.push({ key: `ecard-${i}`, labelKey: "datagen.f.emergencyCard", en: `${card.nameEn} (${card.relationEn}) ${card.phone}`, ar: `${card.nameAr} (${card.relationAr}) ${toArabicDigits(card.phone)}` });
          out.push({ key: `efa-${i}`, labelKey: "datagen.f.firstAidKit", en: fa.en, ar: fa.ar });
          out.push({ key: `epois-${i}`, labelKey: "datagen.f.poisonHotline", en: pois.en, ar: pois.ar });
          out.push({ key: `eroad-${i}`, labelKey: "datagen.f.roadsideHelp", en: `${road.ticket} ${road.service.en} ETA ${road.eta}`, ar: `${road.ticket} ${road.service.ar} الوصول ${toArabicDigits(road.eta)}` });
          out.push({ key: `eblack-${i}`, labelKey: "datagen.f.blackoutStatus", en: black.en, ar: black.ar });
          out.push({ key: `eflood-${i}`, labelKey: "datagen.f.floodWatch", en: flood.en, ar: flood.ar });
          out.push({ key: `etrem-${i}`, labelKey: "datagen.f.tremorReport", en: trem.en, ar: trem.ar });
          out.push({ key: `elost-${i}`, labelKey: "datagen.f.missingChild", en: `${lost.alertId} ${lost.areaEn} (${lost.status.en})`, ar: `${lost.alertId} ${lost.areaAr} (${lost.status.ar})` });
          out.push({ key: `epet-${i}`, labelKey: "datagen.f.petRescue", en: `${pet.caseId} ${pet.animal.en} (${pet.status.en})`, ar: `${pet.caseId} ${pet.animal.ar} (${pet.status.ar})` });
          out.push({ key: `evol-${i}`, labelKey: "datagen.f.volunteerShift", en: `${vol.orgEn} ${vol.slot} (${vol.role.en})`, ar: `${vol.orgAr} ${toArabicDigits(vol.slot)} (${vol.role.ar})` });
        }
      } else if (cat === "transport") {
        for (let i = 0; i < n; i++) {
          const line = generateTransportMetroLine();
          const stn = generateTransportMetroStation();
          const tix = generateTransportMetroTicket(countryObj);
          const card = generateTransportMetroCard(countryObj);
          const bus = generateTransportBusRoute();
          const stop = generateTransportBusStop();
          const ride = generateTransportRidehail(countryObj);
          const meter = generateTransportTaxiMeter(countryObj);
          const hrm = generateTransportHaramainTrain(countryObj);
          const sap = generateTransportSaptcoTrip();
          const pool = generateTransportCarpool(countryObj);
          const scoot = generateTransportScooterRental(countryObj);
          const park = generateTransportParkingApp(countryObj);
          const cong = generateTransportCongestion();
          const det = generateTransportDetour();
          const rest = generateTransportRestStop();
          const lug = generateTransportLuggage();
          const lost = generateTransportLostTicket();
          const pass = generateTransportMonthlyPass(countryObj);
          const stu = generateTransportStudentDiscount();
          out.push({ key: `tline-${i}`, labelKey: "datagen.f.metroLine", en: `${line.line} (${line.color.en}) ${line.status.en}`, ar: `${line.line} (${line.color.ar}) ${line.status.ar}` });
          out.push({ key: `tstn-${i}`, labelKey: "datagen.f.metroStation", en: `${stn.stationEn} ${stn.line} ${stn.exit}`, ar: `${stn.stationAr} ${stn.line} ${toArabicDigits(stn.exit)}` });
          out.push({ key: `ttix-${i}`, labelKey: "datagen.f.metroTicket", en: `${tix.fromEn}→${tix.toEn} ${tix.priceEn}`, ar: `${tix.fromAr}←${tix.toAr} ${tix.priceAr}` });
          out.push({ key: `tcard-${i}`, labelKey: "datagen.f.metroCard", en: `${card.cardNo} ${card.balanceEn}`, ar: `${card.cardNo} ${card.balanceAr}` });
          out.push({ key: `tbus-${i}`, labelKey: "datagen.f.busRoute", en: `${bus.route} ${bus.fromEn}→${bus.toEn} ${bus.frequency}`, ar: `${bus.route} ${bus.fromAr}←${bus.toAr} ${toArabicDigits(bus.frequency)}` });
          out.push({ key: `tstop-${i}`, labelKey: "datagen.f.busStop", en: stop.en, ar: stop.ar });
          out.push({ key: `tride-${i}`, labelKey: "datagen.f.ridehailTrip", en: `${ride.trip} ${ride.driverEn} ${ride.car} ${ride.fareEn} ETA ${ride.eta}`, ar: `${ride.trip} ${ride.driverAr} ${ride.car} ${ride.fareAr} الوصول ${toArabicDigits(ride.eta)}` });
          out.push({ key: `tmeter-${i}`, labelKey: "datagen.f.taxiMeter", en: `Flag ${meter.flagfallEn} + ${meter.perKmEn} = ${meter.totalEn}`, ar: `فتح ${meter.flagfallAr} + ${meter.perKmAr} = ${meter.totalAr}` });
          out.push({ key: `thrm-${i}`, labelKey: "datagen.f.haramainSeat", en: `${hrm.pnr} ${hrm.fromEn}→${hrm.toEn} ${hrm.seat} ${hrm.priceEn}`, ar: `${hrm.pnr} ${hrm.fromAr}←${hrm.toAr} ${hrm.seat} ${hrm.priceAr}` });
          out.push({ key: `tsap-${i}`, labelKey: "datagen.f.saptcoTrip", en: `${sap.tripNo} ${sap.fromEn}→${sap.toEn} seat ${sap.seat}`, ar: `${sap.tripNo} ${sap.fromAr}←${sap.toAr} مقعد ${toArabicDigits(sap.seat)}` });
          out.push({ key: `tpool-${i}`, labelKey: "datagen.f.carpoolSeat", en: `${pool.seats} ${pool.fromEn}→${pool.toEn} ${pool.priceEn}`, ar: `${toArabicDigits(pool.seats)} ${pool.fromAr}←${pool.toAr} ${pool.priceAr}` });
          out.push({ key: `tscoot-${i}`, labelKey: "datagen.f.scooterRental", en: `${scoot.scooter} ${scoot.minutes} = ${scoot.priceEn}`, ar: `${scoot.scooter} ${scoot.minutes} = ${scoot.priceAr}` });
          out.push({ key: `tpark-${i}`, labelKey: "datagen.f.parkingApp", en: `${park.zone} ${park.hours} = ${park.feeEn}`, ar: `${park.zone} ${park.hours} = ${park.feeAr}` });
          out.push({ key: `tcong-${i}`, labelKey: "datagen.f.congestion", en: cong.en, ar: cong.ar });
          out.push({ key: `tdet-${i}`, labelKey: "datagen.f.detour", en: det.en, ar: det.ar });
          out.push({ key: `trest-${i}`, labelKey: "datagen.f.restStop", en: rest.en, ar: rest.ar });
          out.push({ key: `tlug-${i}`, labelKey: "datagen.f.luggageTag", en: `${lug.tag} ${lug.weight} (${lug.status.en})`, ar: `${lug.tag} ${toArabicDigits(lug.weight)} (${lug.status.ar})` });
          out.push({ key: `tlost-${i}`, labelKey: "datagen.f.lostTicket", en: `${lost.ticket} ${lost.itemEn} (${lost.status.en})`, ar: `${lost.ticket} ${lost.itemAr} (${lost.status.ar})` });
          out.push({ key: `tpass-${i}`, labelKey: "datagen.f.monthlyPass", en: `${pass.pass} ${pass.priceEn} ${pass.zones}`, ar: `${pass.pass} ${pass.priceAr} ${pass.zones}` });
          out.push({ key: `tstu-${i}`, labelKey: "datagen.f.studentFare", en: stu.en, ar: stu.ar });
        }
      } else if (cat === "worship") {
        for (let i = 0; i < n; i++) {
          const mq = generateWorshipMosque();
          const iq = generateWorshipIqama();
          const kh = generateWorshipSermon();
          const fast = generateWorshipRamadanFast();
          const tar = generateWorshipTaraweeh();
          const eid = generateWorshipEidPrayer();
          const zf = generateWorshipZakatFitr();
          const um = generateWorshipUmrahPrep();
          const hj = generateWorshipHajjRitual();
          const qc = generateWorshipQuranCircle();
          const db = generateWorshipDonationBox();
          const vol = generateWorshipMosqueVolunteer();
          const jn = generateWorshipFuneralPrayer();
          const nk = generateWorshipNikah();
          const nm = generateWorshipNewMuslim();
          const ift = generateWorshipCharityIftar();
          const itk = generateWorshipItikaf();
          const qym = generateWorshipQiyamSlot();
          const ze = generateWorshipZakatEligible();
          const eg = generateWorshipEidGift();
          out.push({ key: `wmos-${i}`, labelKey: "datagen.f.mosque", en: `${mq.nameEn} (${mq.districtEn}) ${mq.distance}`, ar: `${mq.nameAr} (${mq.districtAr}) ${toArabicDigits(mq.distance)}` });
          out.push({ key: `wiq-${i}`, labelKey: "datagen.f.iqamaGap", en: `${iq.prayerEn} ${iq.athan} +${iq.gapMin}`, ar: `${iq.prayerAr} ${toArabicDigits(iq.athan)} +${toArabicDigits(iq.gapMin)}` });
          out.push({ key: `wkh-${i}`, labelKey: "datagen.f.sermonTopic", en: `${kh.topicEn} — ${kh.sheikhEn} (${kh.duration})`, ar: `${kh.topicAr} — ${kh.sheikhAr} (${toArabicDigits(kh.duration)})` });
          out.push({ key: `wfast-${i}`, labelKey: "datagen.f.fastingWindow", en: `Sahoor ${fast.suhoor} → Iftar ${fast.iftar} (${fast.fastingHours})`, ar: `سحور ${toArabicDigits(fast.suhoor)} ← إفطار ${toArabicDigits(fast.iftar)} (${toArabicDigits(fast.fastingHours)})` });
          out.push({ key: `wtar-${i}`, labelKey: "datagen.f.taraweeh", en: `${tar.mosqueEn} ${tar.rakahs} (${tar.juz})`, ar: `${tar.mosqueAr} ${toArabicDigits(tar.rakahs)} (${toArabicDigits(tar.juz)})` });
          out.push({ key: `weid-${i}`, labelKey: "datagen.f.eidPrayer", en: `${eid.eidEn} @${eid.musallaEn} ${eid.time}`, ar: `${eid.eidAr} @${eid.musallaAr} ${toArabicDigits(eid.time)}` });
          out.push({ key: `wzf-${i}`, labelKey: "datagen.f.zakatFitr", en: `${zf.perPersonEn} × ${zf.family} = ${zf.totalEn}`, ar: `${zf.perPersonAr} × ${toArabicDigits(zf.family)} = ${zf.totalAr}` });
          out.push({ key: `wum-${i}`, labelKey: "datagen.f.umrahChecklist", en: um.en, ar: um.ar });
          out.push({ key: `whj-${i}`, labelKey: "datagen.f.hajjDay", en: hj.en, ar: hj.ar });
          out.push({ key: `wqc-${i}`, labelKey: "datagen.f.quranCircle", en: `${qc.surahEn} ${qc.verses} (${qc.schedule.en})`, ar: `${qc.surahAr} ${toArabicDigits(qc.verses)} (${qc.schedule.ar})` });
          out.push({ key: `wdb-${i}`, labelKey: "datagen.f.mosqueDonation", en: db.en, ar: db.ar });
          out.push({ key: `wvol-${i}`, labelKey: "datagen.f.mosqueVolunteer", en: vol.en, ar: vol.ar });
          out.push({ key: `wjn-${i}`, labelKey: "datagen.f.funeralPrayer", en: jn.en, ar: jn.ar });
          out.push({ key: `wnk-${i}`, labelKey: "datagen.f.nikahContract", en: `${nk.officiantEn}, mahr ${nk.mahrEn}, ${nk.witnesses}`, ar: `${nk.officiantAr}، مهر ${nk.mahrAr}، شاهدان` });
          out.push({ key: `wnm-${i}`, labelKey: "datagen.f.newMuslimPack", en: nm.en, ar: nm.ar });
          out.push({ key: `wift-${i}`, labelKey: "datagen.f.charityIftar", en: `${ift.meals} @${ift.mosqueEn} (${ift.sponsorEn})`, ar: `${toArabicDigits(ift.meals)} @${ift.mosqueAr} (${ift.sponsorAr})` });
          out.push({ key: `witk-${i}`, labelKey: "datagen.f.itikaf", en: itk.en, ar: itk.ar });
          out.push({ key: `wqym-${i}`, labelKey: "datagen.f.qiyamSlot", en: qym.en, ar: qym.ar });
          out.push({ key: `wze-${i}`, labelKey: "datagen.f.zakatChannels", en: ze.en, ar: ze.ar });
          out.push({ key: `weg-${i}`, labelKey: "datagen.f.eidGift", en: `${eg.amountEn} for ${eg.recipients}`, ar: `${eg.amountAr} لـ${toArabicDigits(eg.recipients)}` });
        }
      } else if (cat === "pets") {
        for (let i = 0; i < n; i++) {
          const prof = generatePetFullProfile();
          const breed = generatePetBreed();
          const vet = generatePetVetVisit(countryObj);
          const card = generatePetVaccineCard();
          const groom = generatePetGrooming(countryObj);
          const board = generatePetBoarding(countryObj);
          const adopt = generatePetAdoption(countryObj);
          const chip = generatePetMicrochip();
          const pol = generatePetPolicy(countryObj);
          const food = generatePetFood(countryObj);
          const toy = generatePetToy();
          const cls = generatePetTrainingClass();
          const walk = generatePetWalker(countryObj);
          const sit = generatePetSitter();
          const lost = generatePetLostPoster();
          const found = generatePetFoundReport();
          const crate = generatePetTravelCrate();
          const score = generatePetHealthScore();
          const bday = generatePetBirthday();
          const tag = generatePetNameTag();
          out.push({ key: `ppet-${i}`, labelKey: "datagen.f.petProfile", en: `${prof.nameEn} ${prof.typeEn} ${prof.breedEn} ${prof.age} ${prof.weight}`, ar: `${prof.nameAr} ${prof.typeAr} ${prof.breedAr} ${toArabicDigits(prof.age)} ${toArabicDigits(prof.weight)}` });
          out.push({ key: `pbreed-${i}`, labelKey: "datagen.f.petBreed", en: breed.en, ar: breed.ar });
          out.push({ key: `pvet-${i}`, labelKey: "datagen.f.vetVisit", en: `${vet.clinicEn} ${vet.date} ${vet.vaccineEn} ${vet.priceEn}`, ar: `${vet.clinicAr} ${toArabicDigits(vet.date)} ${vet.vaccineAr} ${vet.priceAr}` });
          out.push({ key: `pvcard-${i}`, labelKey: "datagen.f.vaccineCard", en: `${card.petEn} ${card.vaccineEn} due ${card.due}`, ar: `${card.petAr} ${card.vaccineAr} تستحق ${toArabicDigits(card.due)}` });
          out.push({ key: `pgroom-${i}`, labelKey: "datagen.f.grooming", en: `${groom.serviceEn} ${groom.priceEn} (${groom.duration})`, ar: `${groom.serviceAr} ${groom.priceAr} (${toArabicDigits(groom.duration)})` });
          out.push({ key: `pboard-${i}`, labelKey: "datagen.f.boarding", en: `${board.facilityEn} ${board.nights} = ${board.priceEn}`, ar: `${board.facilityAr} ${toArabicDigits(board.nights)} = ${board.priceAr}` });
          out.push({ key: `padopt-${i}`, labelKey: "datagen.f.adoption", en: `${adopt.shelterEn} ${adopt.feeEn} (${adopt.status.en})`, ar: `${adopt.shelterAr} ${adopt.feeAr} (${adopt.status.ar})` });
          out.push({ key: `pchip-${i}`, labelKey: "datagen.f.microchip", en: `${chip.chipNo} (${chip.status.en})`, ar: `${chip.chipNo} (${chip.status.ar})` });
          out.push({ key: `ppol-${i}`, labelKey: "datagen.f.petPolicy", en: `${pol.policy} ${pol.premiumEn}`, ar: `${pol.policy} ${pol.premiumAr}` });
          out.push({ key: `pfood-${i}`, labelKey: "datagen.f.petFood", en: `${food.brandEn} ${food.kg} = ${food.priceEn}`, ar: `${food.brandAr} ${food.kg} = ${food.priceAr}` });
          out.push({ key: `ptoy-${i}`, labelKey: "datagen.f.petToy", en: toy.en, ar: toy.ar });
          out.push({ key: `pcls-${i}`, labelKey: "datagen.f.trainingClass", en: cls.en, ar: cls.ar });
          out.push({ key: `pwalk-${i}`, labelKey: "datagen.f.dogWalker", en: `${walk.walkerEn} ${walk.slots} ${walk.priceEn}`, ar: `${walk.walkerAr} ${walk.slots} ${walk.priceAr}` });
          out.push({ key: `psit-${i}`, labelKey: "datagen.f.petSitter", en: sit.en, ar: sit.ar });
          out.push({ key: `plost-${i}`, labelKey: "datagen.f.lostPoster", en: `${lost.petEn} @${lost.areaEn} reward ${lost.rewardEn}`, ar: `${lost.petAr} @${lost.areaAr} مكافأة ${lost.rewardAr}` });
          out.push({ key: `pfound-${i}`, labelKey: "datagen.f.foundReport", en: `${found.reportNo} ${found.shelterEn} (${found.status.en})`, ar: `${found.reportNo} ${found.shelterAr} (${found.status.ar})` });
          out.push({ key: `pcrate-${i}`, labelKey: "datagen.f.travelCrate", en: `${crate.size} ${crate.airline.en} ${crate.feeEn}`, ar: `${crate.size} ${crate.airline.ar} ${crate.feeAr}` });
          out.push({ key: `pscore-${i}`, labelKey: "datagen.f.petHealthScore", en: score.en, ar: score.ar });
          out.push({ key: `pbday-${i}`, labelKey: "datagen.f.gotchaDay", en: bday.en, ar: bday.ar });
          out.push({ key: `ptag-${i}`, labelKey: "datagen.f.petTag", en: `${tag.name} ${tag.qr} ${tag.phone}`, ar: `${tag.name} ${tag.qr} ${toArabicDigits(tag.phone)}` });
        }
      } else if (cat === "beauty") {
        for (let i = 0; i < n; i++) {
          const salon = generateBeautySalon();
          const svc = generateBeautyService(countryObj);
          const sty = generateBeautyStylist();
          const appt = generateBeautyAppointment();
          const pack = generateBeautyPackage(countryObj);
          const card = generateBeautyCard();
          const prod = generateBeautyProduct(countryObj);
          const shade = generateBeautyShadeMatch();
          const dye = generateBeautyDye();
          const nails = generateBeautyNails();
          const laser = generateBeautyLaserSession(countryObj);
          const facial = generateBeautyFacial();
          const spa = generateBeautySpaDay(countryObj);
          const cut = generateBeautyBarberCut();
          const beard = generateBeautyBeardTrim();
          const henna = generateBeautyHenna();
          const bridal = generateBeautyBridalTrial(countryObj);
          const fb = generateBeautyFeedback();
          const loy = generateBeautyLoyaltyOffer();
          const ns = generateBeautyNoShowPolicy();
          out.push({ key: `bsalon-${i}`, labelKey: "datagen.f.salon", en: `${salon.nameEn} (${salon.districtEn}) ★${salon.rating}`, ar: `${salon.nameAr} (${salon.districtAr}) ★${toArabicDigits(salon.rating)}` });
          out.push({ key: `bsvc-${i}`, labelKey: "datagen.f.salonService", en: `${svc.serviceEn} ${svc.priceEn} (${svc.duration})`, ar: `${svc.serviceAr} ${svc.priceAr} (${toArabicDigits(svc.duration)})` });
          out.push({ key: `bsty-${i}`, labelKey: "datagen.f.stylist", en: `${sty.nameEn} — ${sty.specialtyEn} ★${sty.rating}`, ar: `${sty.nameAr} — ${sty.specialtyAr} ★${toArabicDigits(sty.rating)}` });
          out.push({ key: `bappt-${i}`, labelKey: "datagen.f.salonAppointment", en: `${appt.serviceEn} ${appt.date} ${appt.slot} (${appt.chair})`, ar: `${appt.serviceAr} ${toArabicDigits(appt.date)} ${toArabicDigits(appt.slot)} (${appt.chair})` });
          out.push({ key: `bpack-${i}`, labelKey: "datagen.f.salonPackage", en: `${pack.sessions} = ${pack.priceEn} (${pack.validity.en})`, ar: `${toArabicDigits(pack.sessions)} = ${pack.priceAr} (${pack.validity.ar})` });
          out.push({ key: `bcard-${i}`, labelKey: "datagen.f.salonCard", en: `${card.tierEn} ${card.points} till ${card.expiry}`, ar: `${card.tierAr} ${toArabicDigits(card.points)} حتى ${toArabicDigits(card.expiry)}` });
          out.push({ key: `bprod-${i}`, labelKey: "datagen.f.salonProduct", en: `${prod.brandEn} ${prod.itemEn} ${prod.priceEn}`, ar: `${prod.brandAr} ${prod.itemAr} ${prod.priceAr}` });
          out.push({ key: `bshade-${i}`, labelKey: "datagen.f.shadeMatch", en: shade.en, ar: shade.ar });
          out.push({ key: `bdye-${i}`, labelKey: "datagen.f.hairDye", en: dye.en, ar: dye.ar });
          out.push({ key: `bnails-${i}`, labelKey: "datagen.f.nailSet", en: nails.en, ar: nails.ar });
          out.push({ key: `blaser-${i}`, labelKey: "datagen.f.laserSession", en: `${laser.areaEn} ${laser.shots} ${laser.priceEn}`, ar: `${laser.areaAr} ${toArabicDigits(laser.shots)} ${laser.priceAr}` });
          out.push({ key: `bfacial-${i}`, labelKey: "datagen.f.facial", en: facial.en, ar: facial.ar });
          out.push({ key: `bspa-${i}`, labelKey: "datagen.f.spaDay", en: `${spa.packageEn} ${spa.priceEn} (${spa.duration})`, ar: `${spa.packageAr} ${spa.priceAr} (${spa.duration})` });
          out.push({ key: `bcut-${i}`, labelKey: "datagen.f.barberCut", en: cut.en, ar: cut.ar });
          out.push({ key: `bbeard-${i}`, labelKey: "datagen.f.beardTrim", en: beard.en, ar: beard.ar });
          out.push({ key: `bhenna-${i}`, labelKey: "datagen.f.henna", en: henna.en, ar: henna.ar });
          out.push({ key: `bbridal-${i}`, labelKey: "datagen.f.bridalTrial", en: `${bridal.trialEn} → ${bridal.wedding} = ${bridal.priceEn}`, ar: `${bridal.trialAr} ← ${toArabicDigits(bridal.wedding)} = ${bridal.priceAr}` });
          out.push({ key: `bfb-${i}`, labelKey: "datagen.f.salonFeedback", en: fb.en, ar: fb.ar });
          out.push({ key: `bloy-${i}`, labelKey: "datagen.f.salonLoyalty", en: loy.en, ar: loy.ar });
          out.push({ key: `bns-${i}`, labelKey: "datagen.f.salonNoShow", en: ns.en, ar: ns.ar });
        }
      } else if (cat === "charity") {
        for (let i = 0; i < n; i++) {
          const camp = generateCharityCampaign(countryObj);
          const prj = generateCharityEhsanProject();
          const dn = generateCharityDonation(countryObj);
          const basket = generateCharityFoodBasket(countryObj);
          const iftar = generateCharityIftarMeal();
          const orph = generateCharityOrphanSponsor(countryObj);
          const blood = generateCharityBloodDrive();
          const vol = generateCharityVolunteerHours();
          const clothes = generateCharityClothesBank();
          const zch = generateCharityZakatChannel();
          const waqf = generateCharityWaqf(countryObj);
          const saq = generateCharityWaterSawaqia();
          const bag = generateCharitySchoolBag(countryObj);
          const kit = generateCharityWinterKit(countryObj);
          const eid = generateCharityEidClothing(countryObj);
          const med = generateCharityMedicalAid(countryObj);
          const debt = generateCharityDebtRelief(countryObj);
          const mosq = generateCharityMosqueBuild(countryObj);
          const thx = generateCharityThankYou();
          const imp = generateCharityImpactReport();
          out.push({ key: `ccamp-${i}`, labelKey: "datagen.f.charityCampaign", en: `${camp.nameEn} @${camp.orgEn}: ${camp.raisedEn}/${camp.goalEn}`, ar: `${camp.nameAr} @${camp.orgAr}: ${camp.raisedAr}/${camp.goalAr}` });
          out.push({ key: `cehsan-${i}`, labelKey: "datagen.f.ehsanProject", en: `${prj.projectNo} ${prj.typeEn} → ${prj.targetEn}`, ar: `${prj.projectNo} ${prj.typeAr} ← ${prj.targetAr}` });
          out.push({ key: `cdn-${i}`, labelKey: "datagen.f.donationReceipt", en: `${dn.receipt} ${dn.amountEn} via ${dn.method.en}`, ar: `${dn.receipt} ${dn.amountAr} عبر ${dn.method.ar}` });
          out.push({ key: `cbasket-${i}`, labelKey: "datagen.f.foodBasket", en: `${basket.items} for ${basket.families} = ${basket.priceEn}`, ar: `${toArabicDigits(basket.items)} لـ${toArabicDigits(basket.families)} = ${basket.priceAr}` });
          out.push({ key: `ciftar-${i}`, labelKey: "datagen.f.iftarSponsor", en: `${iftar.meals} @${iftar.mosqueEn} (${iftar.sponsorEn})`, ar: `${toArabicDigits(iftar.meals)} @${iftar.mosqueAr} (${iftar.sponsorAr})` });
          out.push({ key: `coph-${i}`, labelKey: "datagen.f.orphanSponsor", en: `${orph.orphanNo} ${orph.monthlyEn} ${orph.duration.en}`, ar: `${orph.orphanNo} ${orph.monthlyAr} ${orph.duration.ar}` });
          out.push({ key: `cblood-${i}`, labelKey: "datagen.f.bloodDrive", en: `${blood.locationEn} ${blood.date} (${blood.slots})`, ar: `${blood.locationAr} ${toArabicDigits(blood.date)} (${toArabicDigits(blood.slots)})` });
          out.push({ key: `cvol-${i}`, labelKey: "datagen.f.volunteerHours", en: `${vol.hours} @${vol.orgEn} (${vol.certificate.en})`, ar: `${toArabicDigits(vol.hours)} @${vol.orgAr} (${vol.certificate.ar})` });
          out.push({ key: `cclothes-${i}`, labelKey: "datagen.f.clothesBank", en: `${clothes.bag} ${clothes.pieces} @${clothes.branchEn}`, ar: `${clothes.bag} ${toArabicDigits(clothes.pieces)} @${clothes.branchAr}` });
          out.push({ key: `czch-${i}`, labelKey: "datagen.f.zakatChannel", en: zch.en, ar: zch.ar });
          out.push({ key: `cwaqf-${i}`, labelKey: "datagen.f.waqfShare", en: `${waqf.assetEn} ${waqf.yieldEn} → ${waqf.purposeEn}`, ar: `${waqf.assetAr} ${waqf.yieldAr} ← ${waqf.purposeAr}` });
          out.push({ key: `csaq-${i}`, labelKey: "datagen.f.waterSaqia", en: `${saq.tanks} @${saq.locationEn} (${saq.sponsorEn})`, ar: `${toArabicDigits(saq.tanks)} @${saq.locationAr} (${saq.sponsorAr})` });
          out.push({ key: `csbag-${i}`, labelKey: "datagen.f.schoolBag", en: `${bag.bags} ${bag.grade.en} = ${bag.priceEn}`, ar: `${toArabicDigits(bag.bags)} ${bag.grade.ar} = ${bag.priceAr}` });
          out.push({ key: `cwkit-${i}`, labelKey: "datagen.f.winterKit", en: `${kit.blankets} + ${kit.jackets} = ${kit.priceEn}`, ar: `${toArabicDigits(kit.blankets)} + ${toArabicDigits(kit.jackets)} = ${kit.priceAr}` });
          out.push({ key: `ceid-${i}`, labelKey: "datagen.f.eidClothing", en: `${eid.kids} × ${eid.amountEn}`, ar: `${toArabicDigits(eid.kids)} × ${eid.amountAr}` });
          out.push({ key: `cmed-${i}`, labelKey: "datagen.f.medicalAid", en: `${med.caseNo} ${med.amountEn} @${med.hospitalEn}`, ar: `${med.caseNo} ${med.amountAr} @${med.hospitalAr}` });
          out.push({ key: `cdebt-${i}`, labelKey: "datagen.f.debtRelief", en: `${debt.caseNo} ${debt.amountEn} (${debt.status.en})`, ar: `${debt.caseNo} ${debt.amountAr} (${debt.status.ar})` });
          out.push({ key: `cmosq-${i}`, labelKey: "datagen.f.mosqueBuild", en: `${mosq.phaseEn}: ${mosq.raisedEn}/${mosq.targetEn}`, ar: `${mosq.phaseAr}: ${mosq.raisedAr}/${mosq.targetAr}` });
          out.push({ key: `cthx-${i}`, labelKey: "datagen.f.thankYouNote", en: thx.en, ar: thx.ar });
          out.push({ key: `cimp-${i}`, labelKey: "datagen.f.impactReport", en: `${imp.families} families, ${imp.meals} meals, ${imp.waterLitres}`, ar: `${toArabicDigits(imp.families)} أسرة، ${toArabicDigits(imp.meals)} وجبة، ${toArabicDigits(imp.waterLitres)}` });
        }
      } else if (cat === "culture") {
        for (let i = 0; i < n; i++) {
          const fest = generateCultureFestival();
          const site = generateCultureHeritageSite();
          const dress = generateCultureTraditionalDress();
          const craft = generateCultureCraft();
          const dish = generateCultureDishHeritage();
          const dance = generateCultureDance();
          const mus = generateCultureMuseumSlot();
          const po = generateCulturePoetryNight();
          const cal = generateCultureCalligraphy();
          const song = generateCultureNationalSong();
          const flag = generateCultureFlagDay();
          const camel = generateCultureCamelRace();
          const fal = generateCultureFalconAuction();
          const dt = generateCultureDateSeason();
          const souq = generateCultureSouq();
          const hosp = generateCultureHospitalityRitual();
          const eid = generateCultureEidCustom();
          const wed = generateCultureWeddingRitual();
          const hen = generateCultureHennaNight();
          const tale = generateCultureFolkTale();
          out.push({ key: `cfest-${i}`, labelKey: "datagen.f.cultureFestival", en: fest.en, ar: fest.ar });
          out.push({ key: `csite-${i}`, labelKey: "datagen.f.heritageSite", en: `${site.siteEn} (${site.cityEn}) ${site.ticketEn}`, ar: `${site.siteAr} (${site.cityAr}) ${site.ticketAr}` });
          out.push({ key: `cdress-${i}`, labelKey: "datagen.f.traditionalDress", en: dress.en, ar: dress.ar });
          out.push({ key: `ccraft-${i}`, labelKey: "datagen.f.handicraft", en: `${craft.craftEn} ${craft.priceEn} (${craft.madeIn.en})`, ar: `${craft.craftAr} ${craft.priceAr} (${craft.madeIn.ar})` });
          out.push({ key: `cdish-${i}`, labelKey: "datagen.f.heritageDish", en: dish.en, ar: dish.ar });
          out.push({ key: `cdance-${i}`, labelKey: "datagen.f.folkDance", en: dance.en, ar: dance.ar });
          out.push({ key: `cmus-${i}`, labelKey: "datagen.f.museumSlot", en: `${mus.museumEn} ${mus.slot} ${mus.ticketEn}`, ar: `${mus.museumAr} ${toArabicDigits(mus.slot)} ${mus.ticketAr}` });
          out.push({ key: `cpo-${i}`, labelKey: "datagen.f.poetryNight", en: `${po.poetEn} @${po.venueEn} ${po.date}`, ar: `${po.poetAr} @${po.venueAr} ${toArabicDigits(po.date)}` });
          out.push({ key: `ccal-${i}`, labelKey: "datagen.f.calligraphy", en: cal.en, ar: cal.ar });
          out.push({ key: `csong-${i}`, labelKey: "datagen.f.nationalSong", en: song.en, ar: song.ar });
          out.push({ key: `cflag-${i}`, labelKey: "datagen.f.flagDay", en: flag.en, ar: flag.ar });
          out.push({ key: `ccamel-${i}`, labelKey: "datagen.f.camelRace", en: `${camel.camel} ${camel.trackEn} prize ${camel.prizeEn}`, ar: `${camel.camel} ${camel.trackAr} جائزة ${camel.prizeAr}` });
          out.push({ key: `cfal-${i}`, labelKey: "datagen.f.falconBid", en: `${fal.falconEn} bid ${fal.bidEn}`, ar: `${fal.falconAr} مزايدة ${fal.bidAr}` });
          out.push({ key: `cdt-${i}`, labelKey: "datagen.f.dateSeason", en: dt.en, ar: dt.ar });
          out.push({ key: `csouq-${i}`, labelKey: "datagen.f.souqHaggle", en: `${souq.souqEn} (${souq.haggle.en})`, ar: `${souq.souqAr} (${souq.haggle.ar})` });
          out.push({ key: `chosp-${i}`, labelKey: "datagen.f.hospitalityRitual", en: hosp.en, ar: hosp.ar });
          out.push({ key: `ceid-${i}`, labelKey: "datagen.f.eidCustom", en: eid.en, ar: eid.ar });
          out.push({ key: `cwed-${i}`, labelKey: "datagen.f.weddingNights", en: `${wed.nights} @${wed.venueEn} ${wed.guests}`, ar: `${toArabicDigits(wed.nights)} @${wed.venueAr} ${toArabicDigits(wed.guests)}` });
          out.push({ key: `chen-${i}`, labelKey: "datagen.f.hennaNight", en: hen.en, ar: hen.ar });
          out.push({ key: `ctale-${i}`, labelKey: "datagen.f.folkTale", en: tale.en, ar: tale.ar });
        }
      } else if (cat === "environment") {
        for (let i = 0; i < n; i++) {
          const tree = generateEnvTreePlanting();
          const rec = generateEnvRecyclingPickup();
          const sort = generateEnvWasteSorting();
          const wat = generateEnvWaterSaving();
          const air = generateEnvAirAction();
          const beach = generateEnvBeachCleanup();
          const desert = generateEnvDesertCleanup();
          const comp = generateEnvCompostBin();
          const solar = generateEnvSolarHomeCheck();
          const ev = generateEnvEvChargerMap();
          const co = generateEnvCarbonOffset();
          const com = generateEnvGreenCommute();
          const paper = generateEnvPaperlessBill();
          const barrel = generateEnvRainBarrel();
          const nat = generateEnvNativePlants();
          const wild = generateEnvWildlifeSighting();
          const pat = generateEnvRangerPatrol();
          const gard = generateEnvSchoolGarden();
          const mang = generateEnvMangrovePlanting();
          const plas = generateEnvPlasticFree();
          out.push({ key: `etree-${i}`, labelKey: "datagen.f.treePlanting", en: `${tree.trees} @${tree.siteEn} (${tree.survival.en})`, ar: `${toArabicDigits(tree.trees)} @${tree.siteAr} (${tree.survival.ar})` });
          out.push({ key: `erec-${i}`, labelKey: "datagen.f.recyclingPickup", en: `${rec.materialEn} ${rec.kg} ${rec.slot}`, ar: `${rec.materialAr} ${toArabicDigits(rec.kg)} ${toArabicDigits(rec.slot)}` });
          out.push({ key: `esort-${i}`, labelKey: "datagen.f.wasteSorting", en: sort.en, ar: sort.ar });
          out.push({ key: `ewat-${i}`, labelKey: "datagen.f.waterSaving", en: wat.en, ar: wat.ar });
          out.push({ key: `eair-${i}`, labelKey: "datagen.f.airAction", en: air.en, ar: air.ar });
          out.push({ key: `ebeach-${i}`, labelKey: "datagen.f.beachCleanup", en: `${beach.beachEn}: ${beach.volunteers}, ${beach.kg}`, ar: `${beach.beachAr}: ${toArabicDigits(beach.volunteers)}، ${toArabicDigits(beach.kg)}` });
          out.push({ key: `edesert-${i}`, labelKey: "datagen.f.desertCleanup", en: desert.en, ar: desert.ar });
          out.push({ key: `ecomp-${i}`, labelKey: "datagen.f.compostBin", en: comp.en, ar: comp.ar });
          out.push({ key: `esol-${i}`, labelKey: "datagen.f.solarHomeCheck", en: solar.en, ar: solar.ar });
          out.push({ key: `eev-${i}`, labelKey: "datagen.f.evChargerMap", en: ev.en, ar: ev.ar });
          out.push({ key: `eco-${i}`, labelKey: "datagen.f.carbonOffset", en: `${co.tons} = ${co.priceEn}`, ar: `${co.tons} = ${co.priceAr}` });
          out.push({ key: `ecom-${i}`, labelKey: "datagen.f.greenCommute", en: com.en, ar: com.ar });
          out.push({ key: `epaper-${i}`, labelKey: "datagen.f.paperlessBill", en: paper.en, ar: paper.ar });
          out.push({ key: `ebar-${i}`, labelKey: "datagen.f.rainBarrel", en: barrel.en, ar: barrel.ar });
          out.push({ key: `enat-${i}`, labelKey: "datagen.f.nativePlants", en: nat.en, ar: nat.ar });
          out.push({ key: `ewild-${i}`, labelKey: "datagen.f.wildlifeSighting", en: wild.en, ar: wild.ar });
          out.push({ key: `epat-${i}`, labelKey: "datagen.f.rangerPatrol", en: pat.en, ar: pat.ar });
          out.push({ key: `egard-${i}`, labelKey: "datagen.f.schoolGarden", en: gard.en, ar: gard.ar });
          out.push({ key: `emang-${i}`, labelKey: "datagen.f.mangrovePlanting", en: mang.en, ar: mang.ar });
          out.push({ key: `eplas-${i}`, labelKey: "datagen.f.plasticFree", en: plas.en, ar: plas.ar });
        }
      } else if (cat === "freelance") {
        for (let i = 0; i < n; i++) {
          const gig = generateFreelanceGig();
          const con = generateFreelanceContract();
          const ms = generateFreelanceMilestone();
          const pay = generateFreelancePayout(countryObj);
          const rate = generateFreelanceRating();
          const prop = generateFreelanceProposal();
          const fee = generateFreelancePlatformFee();
          const fb = generateFreelanceClientFeedback();
          const dsp = generateFreelanceDispute();
          const pf = generateFreelancePortfolioPiece();
          const tst = generateFreelanceSkillTest();
          const av = generateFreelanceAvailability();
          const ret = generateFreelanceRetainerPack();
          const ref = generateFreelanceReferralBonus(countryObj);
          const inv = generateFreelanceTaxInvoice2(countryObj);
          const te = generateFreelanceTimeEntry();
          const nda = generateFreelanceNdaPack();
          const kick = generateFreelanceOnboardingCall();
          const ho = generateFreelanceHandoverDoc();
          const rep = generateFreelanceRepeatClient();
          out.push({ key: `fgig-${i}`, labelKey: "datagen.f.gigPost", en: `${gig.titleEn} ${gig.budgetEn} (${gig.bids})`, ar: `${gig.titleAr} ${gig.budgetAr} (${toArabicDigits(gig.bids)})` });
          out.push({ key: `fcon-${i}`, labelKey: "datagen.f.freelanceContract", en: `${con.contract} ${con.clientEn} ${con.valueEn} (${con.status.en})`, ar: `${con.contract} ${con.clientAr} ${con.valueAr} (${con.status.ar})` });
          out.push({ key: `fms-${i}`, labelKey: "datagen.f.milestone", en: `${ms.milestone} due ${ms.due} ${ms.amountEn} (${ms.status.en})`, ar: `${ms.milestone} حتى ${toArabicDigits(ms.due)} ${ms.amountAr} (${ms.status.ar})` });
          out.push({ key: `fpay-${i}`, labelKey: "datagen.f.freelancePayout", en: `${pay.payout} ${pay.amountEn} ETA ${pay.eta}`, ar: `${pay.payout} ${pay.amountAr} الوصول ${toArabicDigits(pay.eta)}` });
          out.push({ key: `frate-${i}`, labelKey: "datagen.f.freelancerRating", en: rate.en, ar: rate.ar });
          out.push({ key: `fprop-${i}`, labelKey: "datagen.f.proposal", en: prop.en, ar: prop.ar });
          out.push({ key: `ffee-${i}`, labelKey: "datagen.f.platformFee", en: fee.en, ar: fee.ar });
          out.push({ key: `ffb-${i}`, labelKey: "datagen.f.clientFeedback", en: fb.en, ar: fb.ar });
          out.push({ key: `fdsp-${i}`, labelKey: "datagen.f.gigDispute", en: `${dsp.case} ${dsp.reason.en} (${dsp.status.en})`, ar: `${dsp.case} ${dsp.reason.ar} (${dsp.status.ar})` });
          out.push({ key: `fpf-${i}`, labelKey: "datagen.f.portfolioPiece", en: pf.en, ar: pf.ar });
          out.push({ key: `ftst-${i}`, labelKey: "datagen.f.skillTest", en: tst.en, ar: tst.ar });
          out.push({ key: `fav-${i}`, labelKey: "datagen.f.availability", en: av.en, ar: av.ar });
          out.push({ key: `fret-${i}`, labelKey: "datagen.f.retainerPack", en: `${ret.hours} = ${ret.priceEn} (${ret.validity.en})`, ar: `${toArabicDigits(ret.hours)} = ${ret.priceAr} (${ret.validity.ar})` });
          out.push({ key: `fref-${i}`, labelKey: "datagen.f.referralBonus", en: `${ref.bonusEn} for ${ref.friend}`, ar: `${ref.bonusAr} لـ${ref.friend}` });
          out.push({ key: `finv-${i}`, labelKey: "datagen.f.freelanceInvoice", en: `${inv.inv} VAT ${inv.vatEn} total ${inv.totalEn}`, ar: `${inv.inv} ضريبة ${inv.vatAr} إجمالي ${inv.totalAr}` });
          out.push({ key: `fte-${i}`, labelKey: "datagen.f.timeEntry", en: `${te.task} ${te.hours} @${te.rateEn}`, ar: `${te.task} ${toArabicDigits(te.hours)} @${te.rateAr}` });
          out.push({ key: `fnda-${i}`, labelKey: "datagen.f.ndaPack", en: nda.en, ar: nda.ar });
          out.push({ key: `fkick-${i}`, labelKey: "datagen.f.kickoffCall", en: kick.en, ar: kick.ar });
          out.push({ key: `fho-${i}`, labelKey: "datagen.f.handoverDoc", en: ho.en, ar: ho.ar });
          out.push({ key: `frep-${i}`, labelKey: "datagen.f.repeatClient", en: rep.en, ar: rep.ar });
        }
      } else if (cat === "insurance") {
        for (let i = 0; i < n; i++) {
          const mot = generateInsuranceMotorQuote(countryObj);
          const hl = generateInsuranceHealthQuote(countryObj);
          const tr = generateInsuranceTravelQuote(countryObj);
          const life = generateInsuranceLifeQuote(countryObj);
          const cl = generateInsuranceClaimStatus();
          const ncb = generateInsuranceNoClaimBonus();
          const ded = generateInsuranceDeductibleWaiver();
          const road = generateInsuranceRoadsideAddOn();
          const tk = generateInsuranceTakafulCertificate();
          const ren = generateInsuranceRenewalReminder();
          const cmp = generateInsurancePolicyComparison();
          const exc = generateInsuranceExclusion();
          const doc = generateInsuranceClaimDocument();
          const sur = generateInsuranceSurveyorSlot();
          const salv = generateInsuranceSalvageTitle();
          const fin = generateInsurancePremiumFinance();
          const fam = generateInsuranceFamilyAddOn();
          const pet = generateInsurancePetAddOn2(countryObj);
          const cov = generateInsuranceTravelCovid();
          const ap = generateInsuranceClaimAppeal();
          out.push({ key: `imot-${i}`, labelKey: "datagen.f.motorQuote", en: `${mot.policy} ${mot.premiumEn} (ded ${mot.deductibleEn})`, ar: `${mot.policy} ${mot.premiumAr} (تحمل ${mot.deductibleAr})` });
          out.push({ key: `ihl-${i}`, labelKey: "datagen.f.healthQuote", en: `${hl.planEn} ${hl.premiumEn} (${hl.network.en})`, ar: `${hl.planAr} ${hl.premiumAr} (${hl.network.ar})` });
          out.push({ key: `itr-${i}`, labelKey: "datagen.f.travelQuote", en: `${tr.tripEn} ${tr.days} ${tr.premiumEn}`, ar: `${tr.tripAr} ${toArabicDigits(tr.days)} ${tr.premiumAr}` });
          out.push({ key: `ilife-${i}`, labelKey: "datagen.f.lifeQuote", en: `${life.coverEn} ${life.premiumEn} ${life.term}`, ar: `${life.coverAr} ${life.premiumAr} ${toArabicDigits(life.term)}` });
          out.push({ key: `icl-${i}`, labelKey: "datagen.f.claimStatus", en: `${cl.claim} ${cl.status.en} ${cl.payoutEn}`, ar: `${cl.claim} ${cl.status.ar} ${cl.payoutAr}` });
          out.push({ key: `incb-${i}`, labelKey: "datagen.f.noClaimBonus", en: ncb.en, ar: ncb.ar });
          out.push({ key: `ided-${i}`, labelKey: "datagen.f.deductibleWaiver", en: ded.en, ar: ded.ar });
          out.push({ key: `iroad-${i}`, labelKey: "datagen.f.roadsideAddon", en: road.en, ar: road.ar });
          out.push({ key: `itkf-${i}`, labelKey: "datagen.f.takafulCert", en: `${tk.cert} ${tk.fundEn} (${tk.status.en})`, ar: `${tk.cert} ${tk.fundAr} (${tk.status.ar})` });
          out.push({ key: `iren-${i}`, labelKey: "datagen.f.renewalReminder", en: ren.en, ar: ren.ar });
          out.push({ key: `icmp-${i}`, labelKey: "datagen.f.policyComparison", en: cmp.en, ar: cmp.ar });
          out.push({ key: `iexc-${i}`, labelKey: "datagen.f.exclusionClause", en: exc.en, ar: exc.ar });
          out.push({ key: `idoc-${i}`, labelKey: "datagen.f.claimDocuments", en: doc.en, ar: doc.ar });
          out.push({ key: `isur-${i}`, labelKey: "datagen.f.surveyorSlot", en: sur.en, ar: sur.ar });
          out.push({ key: `isalv-${i}`, labelKey: "datagen.f.salvageTitle", en: salv.en, ar: salv.ar });
          out.push({ key: `ifin-${i}`, labelKey: "datagen.f.premiumFinance", en: `${fin.downEn} then ${fin.emiEn}`, ar: `${fin.downAr} ثم ${fin.emiAr}` });
          out.push({ key: `ifam-${i}`, labelKey: "datagen.f.familyAddon", en: fam.en, ar: fam.ar });
          out.push({ key: `ipet-${i}`, labelKey: "datagen.f.petRider", en: `${pet.rider} ${pet.premiumEn}`, ar: `${pet.rider} ${pet.premiumAr}` });
          out.push({ key: `icov-${i}`, labelKey: "datagen.f.travelCovidCover", en: cov.en, ar: cov.ar });
          out.push({ key: `iap-${i}`, labelKey: "datagen.f.claimAppeal", en: ap.en, ar: ap.ar });
        }
      } else if (cat === "space") {
        for (let i = 0; i < n; i++) {
          const ag = generateSpaceAgency();
          const astro = generateSpaceAstronaut();
          const ms = generateSpaceMission();
          const sat = generateSpaceSatellite();
          const ln = generateSpaceLaunch();
          const pass = generateSpaceStationPass();
          const suit = generateSpaceSuitCheck();
          const exp = generateSpaceExperiment();
          const gs = generateSpaceGroundStation();
          const deb = generateSpaceDebrisAlert();
          const sw = generateSpaceSolarWeather();
          const tm = generateSpaceTelemetry();
          const cd = generateSpaceCountdown();
          const rec = generateSpaceRecoveryZone();
          const crew = generateSpaceCrewRotation();
          const pay = generateSpacePayload();
          const orb = generateSpaceOrbit();
          const fr = generateSpaceFrequency();
          const out2 = generateSpaceOutreach();
          const ana = generateSpaceAnalogMission();
          out.push({ key: `sag-${i}`, labelKey: "datagen.f.spaceAgency", en: ag.en, ar: ag.ar });
          out.push({ key: `sast-${i}`, labelKey: "datagen.f.astronaut", en: `${astro.nameEn} ${astro.mission} (${astro.status.en})`, ar: `${astro.nameAr} ${astro.mission} (${astro.status.ar})` });
          out.push({ key: `smsn-${i}`, labelKey: "datagen.f.spaceMission", en: `${ms.mission} ${ms.vehicle.en} ${ms.launchDate} (${ms.status.en})`, ar: `${ms.mission} ${ms.vehicle.ar} ${toArabicDigits(ms.launchDate)} (${ms.status.ar})` });
          out.push({ key: `ssat-${i}`, labelKey: "datagen.f.satellite", en: `${sat.name} ${sat.orbit.en} (${sat.purpose.en})`, ar: `${sat.name} ${sat.orbit.ar} (${sat.purpose.ar})` });
          out.push({ key: `sln-${i}`, labelKey: "datagen.f.launchWindow", en: `${ln.window} ${ln.siteEn} (${ln.weather.en})`, ar: `${toArabicDigits(ln.window)} ${ln.siteAr} (${ln.weather.ar})` });
          out.push({ key: `spass-${i}`, labelKey: "datagen.f.stationPass", en: pass.en, ar: pass.ar });
          out.push({ key: `ssuit-${i}`, labelKey: "datagen.f.suitCheck", en: suit.en, ar: suit.ar });
          out.push({ key: `sexp-${i}`, labelKey: "datagen.f.spaceExperiment", en: `${exp.id} ${exp.titleEn} (${exp.status.en})`, ar: `${exp.id} ${exp.titleAr} (${exp.status.ar})` });
          out.push({ key: `sgs-${i}`, labelKey: "datagen.f.groundStation", en: `${gs.stationEn} ${gs.passMin} ${gs.signal.en}`, ar: `${gs.stationAr} ${toArabicDigits(gs.passMin)} ${toArabicDigits(gs.signal.en)}` });
          out.push({ key: `sdeb-${i}`, labelKey: "datagen.f.debrisAlert", en: deb.en, ar: deb.ar });
          out.push({ key: `ssw-${i}`, labelKey: "datagen.f.solarWeather", en: sw.en, ar: sw.ar });
          out.push({ key: `stm-${i}`, labelKey: "datagen.f.telemetry", en: `${tm.downlink} / ${tm.battery} / ${tm.temp}`, ar: `${tm.downlink} / ${toArabicDigits(tm.battery)} / ${toArabicDigits(tm.temp)}` });
          out.push({ key: `scd-${i}`, labelKey: "datagen.f.countdown", en: cd.en, ar: cd.ar });
          out.push({ key: `srec-${i}`, labelKey: "datagen.f.recoveryZone", en: rec.en, ar: rec.ar });
          out.push({ key: `screw-${i}`, labelKey: "datagen.f.crewRotation", en: crew.en, ar: crew.ar });
          out.push({ key: `spay-${i}`, labelKey: "datagen.f.payloadSlot", en: `${pay.mass} ${pay.slot} (${pay.status.en})`, ar: `${pay.mass} ${pay.slot} (${pay.status.ar})` });
          out.push({ key: `sorb-${i}`, labelKey: "datagen.f.orbit", en: orb.en, ar: orb.ar });
          out.push({ key: `sfr-${i}`, labelKey: "datagen.f.downlinkFreq", en: fr.en, ar: fr.ar });
          out.push({ key: `sout-${i}`, labelKey: "datagen.f.spaceOutreach", en: out2.en, ar: out2.ar });
          out.push({ key: `sana-${i}`, labelKey: "datagen.f.analogMission", en: ana.en, ar: ana.ar });
        }
      } else if (cat === "oilgas") {
        for (let i = 0; i < n; i++) {
          const rig = generateOilRig();
          const well = generateOilWell();
          const barrel = generateOilBarrelPrice();
          const run = generateOilRefineryRun();
          const pipe = generateOilPipeline();
          const tank = generateOilTankFarm();
          const shp = generateOilShipment();
          const flare = generateOilFlare();
          const drill = generateOilSafetyDrill2();
          const ptw = generateOilPermitToWork();
          const assay = generateOilLabAssay();
          const term = generateOilExportTerminal();
          const opec = generateOilOpecNote();
          const fq = generateOilFuelQuality();
          const h2s = generateOilH2SReading();
          const wo = generateOilWorkover();
          const sd = generateOilShutdown();
          const spill = generateOilSpillDrill();
          const prov = generateOilMeterProving();
          const log = generateOilShiftLog();
          out.push({ key: `orig-${i}`, labelKey: "datagen.f.oilRig", en: `${rig.rig} ${rig.fieldEn} (${rig.status.en})`, ar: `${rig.rig} ${rig.fieldAr} (${rig.status.ar})` });
          out.push({ key: `owell-${i}`, labelKey: "datagen.f.oilWell", en: `${well.well} ${well.depth} @${well.rate}`, ar: `${well.well} ${toArabicDigits(well.depth)} @${toArabicDigits(well.rate)}` });
          out.push({ key: `obar-${i}`, labelKey: "datagen.f.barrelPrice", en: `${barrel.benchmark} ${barrel.price} (${barrel.change.en})`, ar: `${barrel.benchmark} ${barrel.price} (${barrel.change.ar})` });
          out.push({ key: `orun-${i}`, labelKey: "datagen.f.refineryRun", en: `${run.unit} ${run.crude} (${run.utilization.en})`, ar: `${run.unit} ${run.crude} (${run.utilization.ar})` });
          out.push({ key: `opipe-${i}`, labelKey: "datagen.f.pipelineFlow", en: `${pipe.line} ${pipe.flow} ${pipe.pressure}`, ar: `${pipe.line} ${toArabicDigits(pipe.flow)} ${toArabicDigits(pipe.pressure)}` });
          out.push({ key: `otank-${i}`, labelKey: "datagen.f.tankLevel", en: `${tank.tank} ${tank.level} ${tank.product.en}`, ar: `${tank.tank} ${toArabicDigits(tank.level)} ${tank.product.ar}` });
          out.push({ key: `oshp-${i}`, labelKey: "datagen.f.oilShipment", en: `${shp.vesselEn} ${shp.cargo} ${shp.destination.en}`, ar: `${shp.vesselAr} ${shp.cargo} ${shp.destination.ar}` });
          out.push({ key: `oflr-${i}`, labelKey: "datagen.f.flareStatus", en: flare.en, ar: flare.ar });
          out.push({ key: `odrill-${i}`, labelKey: "datagen.f.h2sDrill", en: drill.en, ar: drill.ar });
          out.push({ key: `optw-${i}`, labelKey: "datagen.f.workPermit", en: `${ptw.permit} ${ptw.type.en} till ${ptw.expiry}`, ar: `${ptw.permit} ${ptw.type.ar} حتى ${toArabicDigits(ptw.expiry)}` });
          out.push({ key: `oassay-${i}`, labelKey: "datagen.f.crudeAssay", en: `${assay.sample} ${assay.api} S=${assay.sulfur}`, ar: `${assay.sample} ${toArabicDigits(assay.api)} كبريت=${toArabicDigits(assay.sulfur)}` });
          out.push({ key: `oterm-${i}`, labelKey: "datagen.f.exportTerminal", en: term.en, ar: term.ar });
          out.push({ key: `oopec-${i}`, labelKey: "datagen.f.opecNote", en: opec.en, ar: opec.ar });
          out.push({ key: `ofq-${i}`, labelKey: "datagen.f.fuelQuality", en: fq.en, ar: fq.ar });
          out.push({ key: `oh2s-${i}`, labelKey: "datagen.f.h2sReading", en: h2s.en, ar: h2s.ar });
          out.push({ key: `owo-${i}`, labelKey: "datagen.f.workover", en: wo.en, ar: wo.ar });
          out.push({ key: `osd-${i}`, labelKey: "datagen.f.turnaround", en: sd.en, ar: sd.ar });
          out.push({ key: `ospill-${i}`, labelKey: "datagen.f.spillDrill", en: spill.en, ar: spill.ar });
          out.push({ key: `oprov-${i}`, labelKey: "datagen.f.meterProving", en: prov.en, ar: prov.ar });
          out.push({ key: `olog-${i}`, labelKey: "datagen.f.shiftLog", en: log.en, ar: log.ar });
        }
      } else if (cat === "cyber") {
        for (let i = 0; i < n; i++) {
          const al = generateCyberAlert();
          const ti = generateCyberAlertTitle();
          const ph = generateCyberPhishing();
          const fw = generateCyberFirewallRule();
          const vuln = generateCyberVuln();
          const pt = generateCyberPentestFinding();
          const soc = generateCyberSocShift();
          const cs = generateCyberCase();
          const intel = generateCyberThreatIntel();
          const mal = generateCyberMalwareHash();
          const pwd = generateCyberPasswordAudit();
          const mfa = generateCyberMfaChallenge();
          const vpn = generateCyberVpnLog();
          const bak = generateCyberBackupVerify();
          const patch = generateCyberPatchWindow();
          const tt = generateCyberTabletop();
          const bnty = generateCyberBounty();
          const quiz = generateCyberAwarenessQuiz();
          const honey = generateCyberHoneypot();
          const dark = generateCyberDarkWebMention();
          out.push({ key: `calt-${i}`, labelKey: "datagen.f.cyberAlert", en: `${al.id} ${al.severity.en} (${al.status.en})`, ar: `${al.id} ${al.severity.ar} (${al.status.ar})` });
          out.push({ key: `cti-${i}`, labelKey: "datagen.f.alertTitle", en: ti.en, ar: ti.ar });
          out.push({ key: `cph-${i}`, labelKey: "datagen.f.phishingSample", en: `${ph.subjectEn} → ${ph.verdict.en}`, ar: `${ph.subjectAr} ← ${ph.verdict.ar}` });
          out.push({ key: `cfw-${i}`, labelKey: "datagen.f.firewallRule", en: `${fw.rule} [${fw.action.en}] ${fw.hits} hits`, ar: `${fw.rule} [${fw.action.ar}] ${toArabicDigits(fw.hits)} إصابة` });
          out.push({ key: `cvuln-${i}`, labelKey: "datagen.f.cveEntry", en: `${vuln.cve} CVSS ${vuln.cvss} ${vuln.asset} SLA ${vuln.sla}`, ar: `${vuln.cve} CVSS ${toArabicDigits(vuln.cvss)} ${vuln.asset} اتفاقية ${toArabicDigits(vuln.sla)}` });
          out.push({ key: `cpt-${i}`, labelKey: "datagen.f.pentestFinding", en: `${pt.id} ${pt.titleEn} (${pt.risk.en})`, ar: `${pt.id} ${pt.titleAr} (${pt.risk.ar})` });
          out.push({ key: `csoc-${i}`, labelKey: "datagen.f.socShift", en: soc.en, ar: soc.ar });
          out.push({ key: `ccs-${i}`, labelKey: "datagen.f.cyberCase", en: `${cs.id} ${cs.severity.en} (${cs.status.en})`, ar: `${cs.id} ${cs.severity.ar} (${cs.status.ar})` });
          out.push({ key: `cintel-${i}`, labelKey: "datagen.f.threatIntel", en: intel.en, ar: intel.ar });
          out.push({ key: `cmal-${i}`, labelKey: "datagen.f.malwareHash", en: `${mal.sha.slice(0, 16)}… ${mal.family.en} (${mal.verdict.en})`, ar: `${mal.sha.slice(0, 16)}… ${mal.family.ar} (${mal.verdict.ar})` });
          out.push({ key: `cpwd-${i}`, labelKey: "datagen.f.passwordAudit", en: pwd.en, ar: pwd.ar });
          out.push({ key: `cmfa-${i}`, labelKey: "datagen.f.mfaChallenge", en: mfa.en, ar: mfa.ar });
          out.push({ key: `cvpn-${i}`, labelKey: "datagen.f.vpnLog", en: `${vpn.user} ${vpn.ip} (${vpn.result.en})`, ar: `${vpn.user} ${vpn.ip} (${vpn.result.ar})` });
          out.push({ key: `cbak-${i}`, labelKey: "datagen.f.backupVerify", en: bak.en, ar: bak.ar });
          out.push({ key: `cpat-${i}`, labelKey: "datagen.f.patchWindow", en: patch.en, ar: patch.ar });
          out.push({ key: `ctt-${i}`, labelKey: "datagen.f.tabletopEx", en: tt.en, ar: tt.ar });
          out.push({ key: `cbnty-${i}`, labelKey: "datagen.f.bugBounty", en: `${bnty.report} ${bnty.severity.en} ${bnty.bountyEn}`, ar: `${bnty.report} ${bnty.severity.ar} ${bnty.bountyAr}` });
          out.push({ key: `cquiz-${i}`, labelKey: "datagen.f.awarenessQuiz", en: quiz.en, ar: quiz.ar });
          out.push({ key: `choney-${i}`, labelKey: "datagen.f.honeypot", en: honey.en, ar: honey.ar });
          out.push({ key: `cdark-${i}`, labelKey: "datagen.f.darkWeb", en: dark.en, ar: dark.ar });
          const comp = generateCyberComplianceControl();
          out.push({ key: `ccomp-${i}`, labelKey: "datagen.f.complianceControl", en: comp.en, ar: comp.ar });
        }
      } else if (cat === "census") {
        for (let i = 0; i < n; i++) {
          const hh = generateCensusHousehold();
          const pop = generateCensusPopulation();
          const pyr = generateCensusAgePyramid();
          const dist = generateCensusDistrictPop();
          const lf = generateCensusLaborForce();
          const hu = generateCensusHousingUnit();
          const mig = generateCensusMigration();
          const fert = generateCensusFertility();
          const le = generateCensusLifeExpectancy();
          const acc = generateCensusAccessibilityNeed();
          const size = generateCensusHouseholdSize();
          const dwell = generateCensusDwellingType();
          const ten = generateCensusTenure();
          const inc = generateCensusIncomeBand();
          const lang = generateCensusLanguageAtHome();
          const dig = generateCensusDigitalAccess();
          const head = generateCensusHouseholdHead();
          const dep = generateCensusDependencyRatio();
          const urb = generateCensusUrbanRural();
          const night = generateCensusNightPopulation();
          out.push({ key: `nhh-${i}`, labelKey: "datagen.f.household", en: `${hh.id} ${hh.size}, head ${hh.headEn}`, ar: `${hh.id} ${toArabicDigits(hh.size)}، رب ${hh.headAr}` });
          out.push({ key: `npop-${i}`, labelKey: "datagen.f.population", en: pop.en, ar: pop.ar });
          out.push({ key: `npyr-${i}`, labelKey: "datagen.f.agePyramid", en: pyr.en, ar: pyr.ar });
          out.push({ key: `ndist-${i}`, labelKey: "datagen.f.districtPop", en: `${dist.districtEn}: ${dist.pop}`, ar: `${dist.districtAr}: ${toArabicDigits(dist.pop)}` });
          out.push({ key: `nlf-${i}`, labelKey: "datagen.f.laborForce", en: lf.en, ar: lf.ar });
          out.push({ key: `nhu-${i}`, labelKey: "datagen.f.housingMix", en: hu.en, ar: hu.ar });
          out.push({ key: `nmig-${i}`, labelKey: "datagen.f.netMigration", en: mig.en, ar: mig.ar });
          out.push({ key: `nfert-${i}`, labelKey: "datagen.f.fertilityRate", en: fert.en, ar: fert.ar });
          out.push({ key: `nle-${i}`, labelKey: "datagen.f.lifeExpectancy", en: le.en, ar: le.ar });
          out.push({ key: `nacc-${i}`, labelKey: "datagen.f.accessibilityNeed", en: acc.en, ar: acc.ar });
          out.push({ key: `nsize-${i}`, labelKey: "datagen.f.avgHouseholdSize", en: size.en, ar: size.ar });
          out.push({ key: `ndwell-${i}`, labelKey: "datagen.f.tenureMix", en: dwell.en, ar: dwell.ar });
          out.push({ key: `nten-${i}`, labelKey: "datagen.f.medianTenure", en: ten.en, ar: ten.ar });
          out.push({ key: `ninc-${i}`, labelKey: "datagen.f.incomeBands", en: inc.en, ar: inc.ar });
          out.push({ key: `nlang-${i}`, labelKey: "datagen.f.homeLanguage", en: lang.en, ar: lang.ar });
          out.push({ key: `ndig-${i}`, labelKey: "datagen.f.digitalAccess", en: dig.en, ar: dig.ar });
          out.push({ key: `nhead-${i}`, labelKey: "datagen.f.householdHead", en: head.en, ar: head.ar });
          out.push({ key: `ndep-${i}`, labelKey: "datagen.f.dependencyRatio", en: dep.en, ar: dep.ar });
          out.push({ key: `nurb-${i}`, labelKey: "datagen.f.urbanRural", en: urb.en, ar: urb.ar });
          out.push({ key: `nnight-${i}`, labelKey: "datagen.f.nightPopulation", en: night.en, ar: night.ar });
        }
      } else if (cat === "parenting") {
        for (let i = 0; i < n; i++) {
          const baby = generateParentBabyProfile();
          const ms = generateParentMilestone();
          const im = generateParentImmunization();
          const dc = generateParentDaycare(countryObj);
          const pu = generateParentSchoolPickup();
          const bus = generateParentSchoolBus();
          const lb = generateParentLunchbox();
          const bed = generateParentBedtime();
          const scr = generateParentScreenTime();
          const play = generateParentPlaydate();
          const gc = generateParentGrowthChart();
          const teeth = generateParentTeething();
          const potty = generateParentPottyTraining();
          const note = generateParentTeacherNote();
          const all = generateParentAllowance(countryObj);
          const auth = generateParentPickupAuth();
          const alg = generateParentAllergyPlan();
          const sleep = generateParentSleepover();
          const bday = generateParentBirthdayParty();
          const tooth = generateParentLostTooth();
          out.push({ key: `pbaby-${i}`, labelKey: "datagen.f.babyProfile", en: `${baby.nameEn} ${baby.dob} (${baby.gender.en})`, ar: `${baby.nameAr} ${toArabicDigits(baby.dob)} (${baby.gender.ar})` });
          out.push({ key: `pms-${i}`, labelKey: "datagen.f.milestone", en: ms.en, ar: ms.ar });
          out.push({ key: `pim-${i}`, labelKey: "datagen.f.immunization", en: `${im.vaccineEn} due ${im.due} @${im.clinicEn}`, ar: `${im.vaccineAr} تستحق ${toArabicDigits(im.due)} @${im.clinicAr}` });
          out.push({ key: `pdc-${i}`, labelKey: "datagen.f.daycare", en: `${dc.centerEn} ${dc.hours} ${dc.feeEn}`, ar: `${dc.centerAr} ${dc.hours} ${dc.feeAr}` });
          out.push({ key: `ppu-${i}`, labelKey: "datagen.f.schoolPickup", en: `${pu.childEn} ← ${pu.guardianEn} OTP ${pu.otp}`, ar: `${pu.childAr} ← ${pu.guardianAr} رمز ${toArabicDigits(pu.otp)}` });
          out.push({ key: `pbus-${i}`, labelKey: "datagen.f.schoolBus", en: `${bus.route} ${bus.stopEn} ${bus.eta}`, ar: `${bus.route} ${bus.stopAr} ${toArabicDigits(bus.eta)}` });
          out.push({ key: `plb-${i}`, labelKey: "datagen.f.lunchbox", en: lb.en, ar: lb.ar });
          out.push({ key: `pbed-${i}`, labelKey: "datagen.f.bedtime", en: bed.en, ar: bed.ar });
          out.push({ key: `pscr-${i}`, labelKey: "datagen.f.screenTime", en: scr.en, ar: scr.ar });
          out.push({ key: `pplay-${i}`, labelKey: "datagen.f.playdate", en: `${play.friendEn} ${play.date} @${play.venueEn}`, ar: `${play.friendAr} ${toArabicDigits(play.date)} @${play.venueAr}` });
          out.push({ key: `pgc-${i}`, labelKey: "datagen.f.growthChart", en: `${gc.height}, ${gc.weight} (${gc.percentile})`, ar: `${toArabicDigits(gc.height)}، ${toArabicDigits(gc.weight)} (${gc.percentile})` });
          out.push({ key: `pteeth-${i}`, labelKey: "datagen.f.teething", en: teeth.en, ar: teeth.ar });
          out.push({ key: `ppotty-${i}`, labelKey: "datagen.f.pottyTraining", en: potty.en, ar: potty.ar });
          out.push({ key: `pnote-${i}`, labelKey: "datagen.f.teacherNote", en: note.en, ar: note.ar });
          out.push({ key: `pall-${i}`, labelKey: "datagen.f.allowance", en: `${all.amountEn} for ${all.choreEn}`, ar: `${all.amountAr} مقابل ${all.choreAr}` });
          out.push({ key: `pauth-${i}`, labelKey: "datagen.f.pickupAuth", en: `${auth.authorizedEn} (${auth.relationEn}) ID…${auth.idLast4}`, ar: `${auth.authorizedAr} (${auth.relationAr}) هوية…${toArabicDigits(auth.idLast4)}` });
          out.push({ key: `palg-${i}`, labelKey: "datagen.f.allergyPlan", en: `${alg.allergenEn}: ${alg.action.en} (${alg.epiPen.en})`, ar: `${alg.allergenAr}: ${alg.action.ar} (${alg.epiPen.ar})` });
          out.push({ key: `psleep-${i}`, labelKey: "datagen.f.sleepover", en: `@${sleep.hostEn} ${sleep.date} pickup ${sleep.pickup}`, ar: `@${sleep.hostAr} ${toArabicDigits(sleep.date)} استلام ${toArabicDigits(sleep.pickup)}` });
          out.push({ key: `pbday-${i}`, labelKey: "datagen.f.birthdayParty", en: `${bday.themeEn} ${bday.guests} @${bday.venueEn}`, ar: `${bday.themeAr} ${toArabicDigits(bday.guests)} @${bday.venueAr}` });
          out.push({ key: `ptooth-${i}`, labelKey: "datagen.f.lostTooth", en: tooth.en, ar: tooth.ar });
        }
      } else if (cat === "senior") {
        for (let i = 0; i < n; i++) {
          const prof = generateSeniorProfile();
          const hv = generateSeniorHomeVisit();
          const med = generateSeniorMedication();
          const cv = generateSeniorClinicVisit();
          const phys = generateSeniorPhysio();
          const meal = generateSeniorMealPlan();
          const fall = generateSeniorFallRisk();
          const aid = generateSeniorWalkerAid();
          const safe = generateSeniorHomeSafety();
          const comp = generateSeniorCompanionVisit();
          const day = generateSeniorDayCenter();
          const pen = generateSeniorPensionPay(countryObj);
          const clm = generateSeniorHealthClaim();
          const ride = generateSeniorTransportRide(countryObj);
          const gro = generateSeniorGroceryHelp();
          const rem = generateSeniorMedicationReminder();
          const sos = generateSeniorEmergencyButton();
          const fam = generateSeniorFamilyVisit();
          const mem = generateSeniorMemoryGame();
          const pray = generateSeniorPrayerHelp();
          out.push({ key: `sprof-${i}`, labelKey: "datagen.f.seniorProfile", en: `${prof.nameEn} ${prof.age} (${prof.conditions.en}) c/o ${prof.caregiverEn}`, ar: `${prof.nameAr} ${toArabicDigits(prof.age)} (${prof.conditions.ar}) بإشراف ${prof.caregiverAr}` });
          out.push({ key: `shv-${i}`, labelKey: "datagen.f.homeVisit", en: `${hv.nurseEn} ${hv.date} (${hv.vitals.en})`, ar: `${hv.nurseAr} ${toArabicDigits(hv.date)} (${hv.vitals.ar})` });
          out.push({ key: `smed-${i}`, labelKey: "datagen.f.medication", en: `${med.drugEn} ${med.dose} (${med.schedule.en})`, ar: `${med.drugAr} ${med.dose} (${med.schedule.ar})` });
          out.push({ key: `scv-${i}`, labelKey: "datagen.f.clinicVisit", en: `${cv.specialtyEn} ${cv.date} (${cv.transport.en})`, ar: `${cv.specialtyAr} ${toArabicDigits(cv.date)} (${cv.transport.ar})` });
          out.push({ key: `sphys-${i}`, labelKey: "datagen.f.physioSession", en: `${phys.session}: ${phys.goal.en} ${phys.progress.en}`, ar: `${phys.session}: ${phys.goal.ar} ${phys.progress.ar}` });
          out.push({ key: `smeal-${i}`, labelKey: "datagen.f.seniorMeal", en: meal.en, ar: meal.ar });
          out.push({ key: `sfall-${i}`, labelKey: "datagen.f.fallRisk", en: fall.en, ar: fall.ar });
          out.push({ key: `said-${i}`, labelKey: "datagen.f.walkingAid", en: `${aid.aidEn} fitted ${aid.fitted} (${aid.status.en})`, ar: `${aid.aidAr} ضبط ${toArabicDigits(aid.fitted)} (${aid.status.ar})` });
          out.push({ key: `ssafe-${i}`, labelKey: "datagen.f.homeSafety", en: safe.en, ar: safe.ar });
          out.push({ key: `scomp-${i}`, labelKey: "datagen.f.companionVisit", en: `${comp.volunteerEn} ${comp.hours} (${comp.activity.en})`, ar: `${comp.volunteerAr} ${toArabicDigits(comp.hours)} (${comp.activity.ar})` });
          out.push({ key: `sday-${i}`, labelKey: "datagen.f.dayCenter", en: `${day.centerEn} ${day.slot} (${day.transport.en})`, ar: `${day.centerAr} ${toArabicDigits(day.slot)} (${day.transport.ar})` });
          out.push({ key: `spen-${i}`, labelKey: "datagen.f.pensionPay", en: `${pen.amountEn} ${pen.date} ${pen.bankEn}`, ar: `${pen.amountAr} ${toArabicDigits(pen.date)} ${pen.bankAr}` });
          out.push({ key: `sclm-${i}`, labelKey: "datagen.f.seniorClaim", en: `${clm.claim} ${clm.amountEn} (${clm.status.en})`, ar: `${clm.claim} ${clm.amountAr} (${clm.status.ar})` });
          out.push({ key: `sride-${i}`, labelKey: "datagen.f.seniorRide", en: `${ride.fromEn}→${ride.toEn} ${ride.escort.en} ${ride.priceEn}`, ar: `${ride.fromAr}←${ride.toAr} ${ride.escort.ar} ${ride.priceAr}` });
          out.push({ key: `sgro-${i}`, labelKey: "datagen.f.groceryHelp", en: `${gro.list} — ${gro.volunteerEn} ETA ${gro.eta}`, ar: `${toArabicDigits(gro.list)} — ${gro.volunteerAr} الوصول ${toArabicDigits(gro.eta)}` });
          out.push({ key: `srem-${i}`, labelKey: "datagen.f.medReminder", en: rem.en, ar: rem.ar });
          out.push({ key: `ssos-${i}`, labelKey: "datagen.f.emergencyButton", en: `${sos.device} ${sos.battery} (${sos.test.en})`, ar: `${sos.device} ${toArabicDigits(sos.battery)} (${sos.test.ar})` });
          out.push({ key: `sfam-${i}`, labelKey: "datagen.f.familyVisit", en: `${fam.visitorEn} ${fam.date} (${fam.duration})`, ar: `${fam.visitorAr} ${toArabicDigits(fam.date)} (${toArabicDigits(fam.duration)})` });
          out.push({ key: `smem-${i}`, labelKey: "datagen.f.memoryGame", en: mem.en, ar: mem.ar });
          out.push({ key: `spray-${i}`, labelKey: "datagen.f.prayerHelp", en: pray.en, ar: pray.ar });
        }
      } else if (cat === "accessibility") {
        for (let i = 0; i < n; i++) {
          const sr = generateA11yScreenReader();
          const cr = generateA11yContrastRatio();
          const trap = generateA11yKeyboardTrap();
          const fo = generateA11yFocusOrder();
          const alt = generateA11yAltText();
          const cc = generateA11yCaptionCheck();
          const cb = generateA11yColorBlindSafe();
          const fs = generateA11yFontScale();
          const tt = generateA11yTouchTarget();
          const fl = generateA11yFormLabel();
          const err = generateA11yErrorAnnouncement();
          const skip = generateA11ySkipLink();
          const lm = generateA11yLandmarkAudit();
          const hd = generateA11yHeadingOrder();
          const mo = generateA11yMotionReduce();
          const to = generateA11yTimeoutExtend();
          const lang = generateA11yLanguageTag();
          const vid = generateA11yVideoTranscript();
          const pdf = generateA11yPdfTag();
          const hap = generateA11yHapticFeedback();
          out.push({ key: `asr-${i}`, labelKey: "datagen.f.screenReader", en: sr.en, ar: sr.ar });
          out.push({ key: `acr-${i}`, labelKey: "datagen.f.contrastRatio", en: `${cr.ratio} (${cr.verdict.en})`, ar: `${cr.ratio} (${cr.verdict.ar})` });
          out.push({ key: `atrap-${i}`, labelKey: "datagen.f.keyboardTrap", en: trap.en, ar: trap.ar });
          out.push({ key: `afo-${i}`, labelKey: "datagen.f.focusOrder", en: `${fo.elements} → ${fo.result.en}`, ar: `${fo.elements} ← ${fo.result.ar}` });
          out.push({ key: `aalt-${i}`, labelKey: "datagen.f.altText", en: `${alt.image}: ${alt.altEn} (${alt.verdict.en})`, ar: `${alt.image}: ${alt.altAr} (${alt.verdict.ar})` });
          out.push({ key: `acc-${i}`, labelKey: "datagen.f.captionCheck", en: cc.en, ar: cc.ar });
          out.push({ key: `acb-${i}`, labelKey: "datagen.f.colorBlindSafe", en: cb.en, ar: cb.ar });
          out.push({ key: `afs-${i}`, labelKey: "datagen.f.fontScale", en: fs.en, ar: fs.ar });
          out.push({ key: `att-${i}`, labelKey: "datagen.f.touchTarget", en: `${tt.size} (${tt.verdict.en})`, ar: `${tt.size} (${tt.verdict.ar})` });
          out.push({ key: `afl-${i}`, labelKey: "datagen.f.formLabel", en: fl.en, ar: fl.ar });
          out.push({ key: `aerr-${i}`, labelKey: "datagen.f.errorAnnouncement", en: err.en, ar: err.ar });
          out.push({ key: `askip-${i}`, labelKey: "datagen.f.skipLink", en: skip.en, ar: skip.ar });
          out.push({ key: `alm-${i}`, labelKey: "datagen.f.landmarkAudit", en: lm.en, ar: lm.ar });
          out.push({ key: `ahd-${i}`, labelKey: "datagen.f.headingOrder", en: hd.en, ar: hd.ar });
          out.push({ key: `amo-${i}`, labelKey: "datagen.f.motionReduce", en: mo.en, ar: mo.ar });
          out.push({ key: `ato-${i}`, labelKey: "datagen.f.timeoutExtend", en: to.en, ar: to.ar });
          out.push({ key: `alang-${i}`, labelKey: "datagen.f.languageTag", en: lang.en, ar: lang.ar });
          out.push({ key: `avid-${i}`, labelKey: "datagen.f.videoTranscript", en: vid.en, ar: vid.ar });
          out.push({ key: `apdf-${i}`, labelKey: "datagen.f.pdfTags", en: pdf.en, ar: pdf.ar });
          out.push({ key: `ahap-${i}`, labelKey: "datagen.f.hapticFeedback", en: hap.en, ar: hap.ar });
        }
      } else if (cat === "mining") {
        for (let i = 0; i < n; i++) {
          const site = generateMineSite();
          const com = generateMineCommodityPrice();
          const assay = generateMineAssay();
          const hole = generateMineDrillHole();
          const blast = generateMineBlastPlan();
          const ind = generateMineSafetyInduction();
          const ppe = generateMinePpeCheck();
          const vent = generateMineVentilation();
          const dew = generateMineDewatering();
          const truck = generateMineHaulTruck();
          const crush = generateMineCrusherRun();
          const tail = generateMineTailingsDam();
          const rehab = generateMineRehabilitation();
          const lic = generateMineLicense();
          const roy = generateMineRoyalty(countryObj);
          const fund = generateMineCommunityFund(countryObj);
          const wat = generateMineWaterUse();
          const en = generateMineEnergyUse();
          const inc = generateMineIncident();
          const ho = generateMineShiftHandover();
          out.push({ key: `msite-${i}`, labelKey: "datagen.f.mineSite", en: `${site.nameEn} ${site.mineralEn} (${site.regionEn})`, ar: `${site.nameAr} ${site.mineralAr} (${site.regionAr})` });
          out.push({ key: `mcom-${i}`, labelKey: "datagen.f.commodityPrice", en: `${com.mineral} ${com.price} (${com.change.en})`, ar: `${com.mineral} ${com.price} (${com.change.ar})` });
          out.push({ key: `massay-${i}`, labelKey: "datagen.f.mineAssay", en: `${assay.sample} ${assay.grade} @${assay.labEn}`, ar: `${assay.sample} ${toArabicDigits(assay.grade)} @${assay.labAr}` });
          out.push({ key: `mdh-${i}`, labelKey: "datagen.f.drillHole", en: `${hole.hole} ${hole.depth} rec ${hole.recovery}`, ar: `${hole.hole} ${toArabicDigits(hole.depth)} استرجاع ${toArabicDigits(hole.recovery)}` });
          out.push({ key: `mblast-${i}`, labelKey: "datagen.f.blastPlan", en: `${blast.blast} ${blast.holes} ${blast.date} (${blast.status.en})`, ar: `${blast.blast} ${toArabicDigits(blast.holes)} ${toArabicDigits(blast.date)} (${blast.status.ar})` });
          out.push({ key: `mind-${i}`, labelKey: "datagen.f.mineInduction", en: ind.en, ar: ind.ar });
          out.push({ key: `mppe-${i}`, labelKey: "datagen.f.ppeCheck", en: ppe.en, ar: ppe.ar });
          out.push({ key: `mvent-${i}`, labelKey: "datagen.f.ventilation", en: `${vent.level} ${vent.airflow} ${vent.gas.en}`, ar: `${vent.level} ${toArabicDigits(vent.airflow)} ${vent.gas.ar}` });
          out.push({ key: `mdew-${i}`, labelKey: "datagen.f.dewatering", en: `${dew.pumps} ${dew.level} (${dew.status.en})`, ar: `${toArabicDigits(dew.pumps)} ${toArabicDigits(dew.level)} (${dew.status.ar})` });
          out.push({ key: `mhaul-${i}`, labelKey: "datagen.f.haulTruck", en: `${truck.truck} ${truck.load} / ${truck.cycle}`, ar: `${truck.truck} ${toArabicDigits(truck.load)} / ${toArabicDigits(truck.cycle)}` });
          out.push({ key: `mcrush-${i}`, labelKey: "datagen.f.crusherRun", en: `${crush.throughput} ${crush.setting} (${crush.status.en})`, ar: `${toArabicDigits(crush.throughput)} ${crush.setting} (${crush.status.ar})` });
          out.push({ key: `mtail-${i}`, labelKey: "datagen.f.tailingsDam", en: `${tail.level} freeboard ${tail.freeboard} (${tail.inspection.en})`, ar: `${toArabicDigits(tail.level)} خلوص ${toArabicDigits(tail.freeboard)} (${tail.inspection.ar})` });
          out.push({ key: `mrehab-${i}`, labelKey: "datagen.f.rehabilitation", en: `${rehab.hectares} ${rehab.seedlings} seedlings (${rehab.status.en})`, ar: `${toArabicDigits(rehab.hectares)} ${toArabicDigits(rehab.seedlings)} شتلة (${rehab.status.ar})` });
          out.push({ key: `mlic-${i}`, labelKey: "datagen.f.miningLicense", en: `${lic.license} ${lic.mineralEn} till ${lic.expiry}`, ar: `${lic.license} ${lic.mineralAr} حتى ${toArabicDigits(lic.expiry)}` });
          out.push({ key: `mroy-${i}`, labelKey: "datagen.f.miningRoyalty", en: `${roy.amountEn} ${roy.quarter} (${roy.status.en})`, ar: `${roy.amountAr} ${roy.quarter} (${roy.status.ar})` });
          out.push({ key: `mfund-${i}`, labelKey: "datagen.f.communityFund", en: `${fund.villageEn} ${fund.amountEn} → ${fund.project.en}`, ar: `${fund.villageAr} ${fund.amountAr} ← ${fund.project.ar}` });
          out.push({ key: `mwat-${i}`, labelKey: "datagen.f.mineWater", en: `${wat.m3} ${wat.recycledPct} (${wat.status.en})`, ar: `${toArabicDigits(wat.m3)} ${toArabicDigits(wat.recycledPct)} (${wat.status.ar})` });
          out.push({ key: `men-${i}`, labelKey: "datagen.f.mineEnergy", en: `${en.mwh} ${en.intensity} (${en.status.en})`, ar: `${toArabicDigits(en.mwh)} ${toArabicDigits(en.intensity)} (${en.status.ar})` });
          out.push({ key: `minc-${i}`, labelKey: "datagen.f.mineIncident", en: `${inc.type.en} ${inc.lostTime} (${inc.status.en})`, ar: `${inc.type.ar} ${inc.lostTime} (${inc.status.ar})` });
          out.push({ key: `mho-${i}`, labelKey: "datagen.f.shiftHandover", en: `${ho.shift} ${ho.tonnes} — ${ho.issues.en}`, ar: `${ho.shift} ${toArabicDigits(ho.tonnes)} — ${ho.issues.ar}` });
        }
      } else if (cat === "gaming") {
        for (let i = 0; i < n; i++) {
          const pl = generateGamePlayer();
          const title = generateGameTitleFull();
          const tour = generateGameTournament(countryObj);
          const lobby = generateGameLobby();
          const lb = generateGameLeaderboard();
          const skin = generateGameSkin(countryObj);
          const bp = generateGameBattlePass(countryObj);
          const clan = generateGameClan();
          const stream = generateGameStream();
          const ping = generateGamePing();
          const patch = generateGamePatchNotes();
          const ac = generateGameAntiCheat();
          const quest = generateGameQuest();
          const ach = generateGameAchievement();
          const bat = generateGameControllerBattery();
          const cafe = generateGameCafeBooking(countryObj);
          const tryout = generateGameTeamTryout();
          const cast = generateGameCasterDesk();
          const prize = generateGamePrizePayout(countryObj);
          const meet = generateGameFanMeetup();
          out.push({ key: `gplayer-${i}`, labelKey: "datagen.f.gamerTag", en: `${pl.tag} ${pl.level} (${pl.rank.en})`, ar: `${pl.tag} ${toArabicDigits(pl.level)} (${pl.rank.ar})` });
          out.push({ key: `gtitle-${i}`, labelKey: "datagen.f.gameTitle", en: `${title.titleEn} (${title.genreEn}) ${title.rating}`, ar: `${title.titleAr} (${title.genreAr}) ${title.rating}` });
          out.push({ key: `gtour-${i}`, labelKey: "datagen.f.tournament", en: `${tour.nameEn} ${tour.game} ${tour.prizeEn} ${tour.date}`, ar: `${tour.nameAr} ${tour.game} ${tour.prizeAr} ${toArabicDigits(tour.date)}` });
          out.push({ key: `globby-${i}`, labelKey: "datagen.f.gameLobby", en: `${lobby.lobbyId} ${lobby.players} (${lobby.mode.en})`, ar: `${lobby.lobbyId} ${toArabicDigits(lobby.players)} (${lobby.mode.ar})` });
          out.push({ key: `glb-${i}`, labelKey: "datagen.f.leaderboard", en: `${lb.rank} ${lb.player} ${lb.score}`, ar: `${lb.rank} ${lb.player} ${toArabicDigits(lb.score)}` });
          out.push({ key: `gskin-${i}`, labelKey: "datagen.f.gameSkin", en: `${skin.skin} ${skin.rarity.en} ${skin.priceEn}`, ar: `${skin.skin} ${skin.rarity.ar} ${skin.priceAr}` });
          out.push({ key: `gbp-${i}`, labelKey: "datagen.f.battlePass", en: `${bp.season} ${bp.tier} ${bp.priceEn}`, ar: `${bp.season} ${toArabicDigits(bp.tier)} ${bp.priceAr}` });
          out.push({ key: `gclan-${i}`, labelKey: "datagen.f.gameClan", en: `${clan.tag} ${clan.members} members, ${clan.wins} wins`, ar: `${clan.tag} ${toArabicDigits(clan.members)} عضو، ${toArabicDigits(clan.wins)} فوزًا` });
          out.push({ key: `gstream-${i}`, labelKey: "datagen.f.gameStream", en: `${stream.streamer} ${stream.viewers} watching ${stream.game}`, ar: `${stream.streamer} ${toArabicDigits(stream.viewers)} يشاهد ${stream.game}` });
          out.push({ key: `gping-${i}`, labelKey: "datagen.f.gamePing", en: `${ping.ms} @${ping.server.en} (${ping.verdict.en})`, ar: `${toArabicDigits(ping.ms)} @${ping.server.ar} (${ping.verdict.ar})` });
          out.push({ key: `gpatch-${i}`, labelKey: "datagen.f.patchNotes", en: patch.en, ar: patch.ar });
          out.push({ key: `gac-${i}`, labelKey: "datagen.f.antiCheat", en: ac.en, ar: ac.ar });
          out.push({ key: `gquest-${i}`, labelKey: "datagen.f.gameQuest", en: `${quest.quest} → ${quest.rewardEn} till ${quest.expiry}`, ar: `${quest.quest} ← ${quest.rewardAr} حتى ${toArabicDigits(quest.expiry)}` });
          out.push({ key: `gach-${i}`, labelKey: "datagen.f.achievement", en: ach.en, ar: ach.ar });
          out.push({ key: `gbat-${i}`, labelKey: "datagen.f.controllerBattery", en: bat.en, ar: bat.ar });
          out.push({ key: `gcafe-${i}`, labelKey: "datagen.f.gamingCafe", en: `${cafe.cafeEn} ${cafe.hours} = ${cafe.priceEn}`, ar: `${cafe.cafeAr} ${cafe.hours} = ${cafe.priceAr}` });
          out.push({ key: `gtry-${i}`, labelKey: "datagen.f.teamTryout", en: `${tryout.teamEn} ${tryout.role.en} ${tryout.date}`, ar: `${tryout.teamAr} ${tryout.role.ar} ${toArabicDigits(tryout.date)}` });
          out.push({ key: `gcast-${i}`, labelKey: "datagen.f.casterDesk", en: `${cast.casterEn}: ${cast.match} (${cast.language.en})`, ar: `${cast.casterAr}: ${cast.match} (${cast.language.ar})` });
          out.push({ key: `gprize-${i}`, labelKey: "datagen.f.prizePayout", en: `${prize.place} ${prize.amountEn} (${prize.tax.en})`, ar: `${prize.place} ${prize.amountAr} (${prize.tax.ar})` });
          out.push({ key: `gmeet-${i}`, labelKey: "datagen.f.fanMeetup", en: `${meet.eventEn} @${meet.venueEn} ${meet.date}`, ar: `${meet.eventAr} @${meet.venueAr} ${toArabicDigits(meet.date)}` });
        }
      } else if (cat === "parks") {
        for (let i = 0; i < n; i++) {
          const v = generateParkVisit();
          const jog = generateParkJoggingTrack();
          const pic = generateParkPicnicPermit();
          const pg = generateParkPlayground();
          const dog = generateParkDogArea();
          const bbq = generateParkBbqSpot(countryObj);
          const bike = generateParkBikeRental(countryObj);
          const boat = generateParkLakeBoats(countryObj);
          const mov = generateParkMovieNight();
          const fit = generateParkFitnessClass();
          const vol = generateParkVolunteerCleanup();
          const kiosk = generateParkInfoKiosk();
          const pray = generateParkPrayerArea();
          const truck = generateParkFoodTruck();
          const night = generateParkNightLighting();
          const patrol = generateParkSafetyPatrol();
          const pass = generateParkSeasonPass(countryObj);
          const photo = generateParkPhotographyPermit(countryObj);
          const a11y = generateParkAccessibilityRoute();
          const wx = generateParkWeatherClosure();
          out.push({ key: `pvisit-${i}`, labelKey: "datagen.f.parkVisit", en: `${v.parkEn} ${v.gate} ${v.ticketEn}`, ar: `${v.parkAr} ${v.gate} ${v.ticketAr}` });
          out.push({ key: `pjog-${i}`, labelKey: "datagen.f.joggingTrack", en: `${jog.parkEn} ${jog.distance} best ${jog.bestTime}`, ar: `${jog.parkAr} ${jog.distance} أفضل ${toArabicDigits(jog.bestTime)}` });
          out.push({ key: `ppic-${i}`, labelKey: "datagen.f.picnicPermit", en: `${pic.permit} ${pic.zoneEn} ${pic.date}`, ar: `${pic.permit} ${pic.zoneAr} ${toArabicDigits(pic.date)}` });
          out.push({ key: `ppg-${i}`, labelKey: "datagen.f.playground", en: pg.en, ar: pg.ar });
          out.push({ key: `pdog-${i}`, labelKey: "datagen.f.dogArea", en: dog.en, ar: dog.ar });
          out.push({ key: `pbbq-${i}`, labelKey: "datagen.f.bbqSpot", en: `${bbq.spot} ${bbq.charcoalAllowed.en} ${bbq.feeEn}`, ar: `${bbq.spot} ${bbq.charcoalAllowed.ar} ${bbq.feeAr}` });
          out.push({ key: `pbike-${i}`, labelKey: "datagen.f.parkBike", en: `${bike.bike} ${bike.hours} = ${bike.priceEn}`, ar: `${bike.bike} ${bike.hours} = ${bike.priceAr}` });
          out.push({ key: `pboat-${i}`, labelKey: "datagen.f.lakeBoats", en: `${boat.boat} ${boat.minutes} = ${boat.priceEn}`, ar: `${boat.boat} ${boat.minutes} = ${boat.priceAr}` });
          out.push({ key: `pmov-${i}`, labelKey: "datagen.f.movieNight", en: `${mov.filmEn} ${mov.date} (${mov.screen})`, ar: `${mov.filmAr} ${toArabicDigits(mov.date)} (${mov.screen})` });
          out.push({ key: `pfit-${i}`, labelKey: "datagen.f.fitnessClass", en: `${fit.classEn} — ${fit.trainerEn} ${fit.slot}`, ar: `${fit.classAr} — ${fit.trainerAr} ${toArabicDigits(fit.slot)}` });
          out.push({ key: `pvol-${i}`, labelKey: "datagen.f.parkCleanup", en: `${vol.orgEn}: ${vol.bags} ${vol.date}`, ar: `${vol.orgAr}: ${toArabicDigits(vol.bags)} ${toArabicDigits(vol.date)}` });
          out.push({ key: `pkiosk-${i}`, labelKey: "datagen.f.infoKiosk", en: kiosk.en, ar: kiosk.ar });
          out.push({ key: `ppray-${i}`, labelKey: "datagen.f.parkPrayerArea", en: pray.en, ar: pray.ar });
          out.push({ key: `ptruck-${i}`, labelKey: "datagen.f.foodTruck", en: `${truck.truckEn} ${truck.cuisineEn} wait ${truck.queue}`, ar: `${truck.truckAr} ${truck.cuisineAr} انتظار ${toArabicDigits(truck.queue)}` });
          out.push({ key: `pnight-${i}`, labelKey: "datagen.f.nightLighting", en: night.en, ar: night.ar });
          out.push({ key: `ppatrol-${i}`, labelKey: "datagen.f.safetyPatrol", en: patrol.en, ar: patrol.ar });
          out.push({ key: `ppass-${i}`, labelKey: "datagen.f.parkPass", en: `${pass.pass} ${pass.priceEn} (${pass.zones})`, ar: `${pass.pass} ${pass.priceAr} (${pass.zones})` });
          out.push({ key: `pphoto-${i}`, labelKey: "datagen.f.photoPermit", en: `${photo.permit} ${photo.droneAllowed.en} ${photo.feeEn}`, ar: `${photo.permit} ${photo.droneAllowed.ar} ${photo.feeAr}` });
          out.push({ key: `pa11y-${i}`, labelKey: "datagen.f.stepFreeTrail", en: a11y.en, ar: a11y.ar });
          out.push({ key: `pwx-${i}`, labelKey: "datagen.f.parkClosure", en: wx.en, ar: wx.ar });
        }
      } else if (cat === "libraries") {
        for (let i = 0; i < n; i++) {
          const br = generateLibraryBranch();
          const card = generateLibraryMemberCard();
          const co = generateLibraryCheckout();
          const od = generateLibraryOverdue(countryObj);
          const room = generateLibraryStudyRoom();
          const story = generateLibraryStorytime();
          const req = generateLibraryBookRequest();
          const eb = generateLibraryEbookLicense();
          const arch = generateLibraryArchiveVisit();
          const prn = generateLibraryPrinting(countryObj);
          const club = generateLibraryCodingClub();
          const exh = generateLibraryExhibition();
          const vol = generateLibraryVolunteerShelf();
          const dn = generateLibraryDonationBox();
          const late = generateLibraryLateReturn();
          const il = generateLibraryInterloan();
          const kiosk = generateLibraryDigitalKiosk();
          const ch = generateLibraryReadingChallenge();
          const desk = generateLibraryAccessibilityDesk();
          const close = generateLibraryClosingNotice();
          out.push({ key: `lbr-${i}`, labelKey: "datagen.f.libraryBranch", en: `${br.branchEn} (${br.districtEn}) ${br.hours}`, ar: `${br.branchAr} (${br.districtAr}) ${br.hours}` });
          out.push({ key: `lcard-${i}`, labelKey: "datagen.f.libraryCard", en: `${card.cardNo} ${card.tier} till ${card.expiry}`, ar: `${card.cardNo} ${card.tier} حتى ${toArabicDigits(card.expiry)}` });
          out.push({ key: `lco-${i}`, labelKey: "datagen.f.bookCheckout", en: `${co.titleEn} due ${co.due} (${co.renewals})`, ar: `${co.titleAr} تستحق ${toArabicDigits(co.due)} (${toArabicDigits(co.renewals)})` });
          out.push({ key: `lod-${i}`, labelKey: "datagen.f.overdueFine", en: `${od.days} = ${od.fineEn}`, ar: `${toArabicDigits(od.days)} = ${od.fineAr}` });
          out.push({ key: `lroom-${i}`, labelKey: "datagen.f.studyRoom", en: `${room.room} ${room.slot} (${room.seats})`, ar: `${room.room} ${toArabicDigits(room.slot)} (${toArabicDigits(room.seats)})` });
          out.push({ key: `lstory-${i}`, labelKey: "datagen.f.storytime", en: story.en, ar: story.ar });
          out.push({ key: `lreq-${i}`, labelKey: "datagen.f.bookRequest", en: `${req.titleEn} — ${req.author} (${req.status.en})`, ar: `${req.titleAr} — ${req.author} (${req.status.ar})` });
          out.push({ key: `leb-${i}`, labelKey: "datagen.f.ebookLicense", en: `${eb.title} ${eb.concurrent} till ${eb.expiry}`, ar: `${eb.title} ${toArabicDigits(eb.concurrent)} حتى ${toArabicDigits(eb.expiry)}` });
          out.push({ key: `larch-${i}`, labelKey: "datagen.f.archiveVisit", en: `${arch.box} ${arch.date} (${arch.purpose.en})`, ar: `${arch.box} ${toArabicDigits(arch.date)} (${arch.purpose.ar})` });
          out.push({ key: `lprn-${i}`, labelKey: "datagen.f.printJob", en: `${prn.pages} = ${prn.priceEn} @${prn.printer}`, ar: `${toArabicDigits(prn.pages)} = ${prn.priceAr} @${prn.printer}` });
          out.push({ key: `lclub-${i}`, labelKey: "datagen.f.codingClub", en: `${club.level} — ${club.coachEn} ${club.slot}`, ar: `${club.level} — ${club.coachAr} ${toArabicDigits(club.slot)}` });
          out.push({ key: `lexh-${i}`, labelKey: "datagen.f.exhibition", en: `${exh.themeEn} @${exh.hall} ${exh.dates}`, ar: `${exh.themeAr} @${exh.hall} ${toArabicDigits(exh.dates)}` });
          out.push({ key: `lvol-${i}`, labelKey: "datagen.f.shelfVolunteer", en: `${vol.shelf} ${vol.hours} @${vol.orgEn}`, ar: `${vol.shelf} ${toArabicDigits(vol.hours)} @${vol.orgAr}` });
          out.push({ key: `ldn-${i}`, labelKey: "datagen.f.donationBox", en: `${dn.books} (${dn.condition.en}) ${dn.receipt}`, ar: `${toArabicDigits(dn.books)} (${dn.condition.ar}) ${dn.receipt}` });
          out.push({ key: `llate-${i}`, labelKey: "datagen.f.lateReturn", en: `${late.title} ${late.daysLate} = ${late.fineEn}`, ar: `${late.title} ${toArabicDigits(late.daysLate)} = ${late.fineAr}` });
          out.push({ key: `lil-${i}`, labelKey: "datagen.f.interloan", en: `${il.fromLib}→${il.toLib} ETA ${il.eta}`, ar: `${il.fromLib}←${il.toLib} الوصول ${toArabicDigits(il.eta)}` });
          out.push({ key: `lkiosk-${i}`, labelKey: "datagen.f.catalogSearch", en: kiosk.en, ar: kiosk.ar });
          out.push({ key: `lch-${i}`, labelKey: "datagen.f.readingChallenge", en: `${ch.books} → ${ch.badge.en} ${ch.progress}`, ar: `${toArabicDigits(ch.books)} ← ${ch.badge.ar} ${toArabicDigits(ch.progress)}` });
          out.push({ key: `ldesk-${i}`, labelKey: "datagen.f.accessDesk", en: desk.en, ar: desk.ar });
          out.push({ key: `lclose-${i}`, labelKey: "datagen.f.libraryHours", en: close.en, ar: close.ar });
        }
      } else if (cat === "postal") {
        for (let i = 0; i < n; i++) {
          const ws = generatePostalWaselAddress();
          const box = generatePostalPoBoxRenewal(countryObj);
          const par = generatePostalParcel();
          const ems = generatePostalEms(countryObj);
          const lock = generatePostalLocker();
          const stamp = generatePostalStamp();
          const hold = generatePostalCustomsHold(countryObj);
          const redir = generatePostalRedirection(countryObj);
          const cod = generatePostalCodCollection(countryObj);
          const rts = generatePostalReturnToSender();
          const bulk = generatePostalBulkMail(countryObj);
          const phil = generatePostalPhilatelyPack(countryObj);
          const pop = generatePostalProofOfPosting();
          const ins = generatePostalInsuranceCover(countryObj);
          const frag = generatePostalFragileHandling();
          const hol = generatePostalHolidaySurcharge();
          const lost = generatePostalLostInquiry();
          const otp = generatePostalDeliveryOtp();
          const queue = generatePostalBranchQueue();
          const sat = generatePostalSaturdayDelivery();
          out.push({ key: `pw-${i}`, labelKey: "datagen.f.waselAddress", en: `${ws.shortCode} ${ws.qr} (${ws.verified.en})`, ar: `${ws.shortCode} ${ws.qr} (${ws.verified.ar})` });
          out.push({ key: `pbox-${i}`, labelKey: "datagen.f.poboxRenewal", en: `${box.box} till ${box.expiry} ${box.feeEn}`, ar: `${box.box} حتى ${toArabicDigits(box.expiry)} ${box.feeAr}` });
          out.push({ key: `ppar-${i}`, labelKey: "datagen.f.postalParcel", en: `${par.tracking} ${par.weight} (${par.status.en})`, ar: `${par.tracking} ${toArabicDigits(par.weight)} (${par.status.ar})` });
          out.push({ key: `pems-${i}`, labelKey: "datagen.f.emsParcel", en: `${ems.emsNo} →${ems.destEn} ETA ${ems.eta} ${ems.priceEn}`, ar: `${ems.emsNo} ←${ems.destAr} الوصول ${toArabicDigits(ems.eta)} ${ems.priceAr}` });
          out.push({ key: `plock-${i}`, labelKey: "datagen.f.parcelLocker", en: `${lock.locker} code ${lock.code} till ${lock.expiry}`, ar: `${lock.locker} رمز ${lock.code} حتى ${toArabicDigits(lock.expiry)}` });
          out.push({ key: `pstamp-${i}`, labelKey: "datagen.f.postageStamp", en: `${stamp.denomination} — ${stamp.themeEn}`, ar: `${stamp.denomination} — ${stamp.themeAr}` });
          out.push({ key: `phold-${i}`, labelKey: "datagen.f.customsHold", en: `${hold.parcel} ${hold.reason.en} ${hold.feeEn}`, ar: `${hold.parcel} ${hold.reason.ar} ${hold.feeAr}` });
          out.push({ key: `predir-${i}`, labelKey: "datagen.f.mailRedirection", en: `${redir.fromEn}→${redir.toEn} ${redir.feeEn}`, ar: `${redir.fromAr}←${redir.toAr} ${redir.feeAr}` });
          out.push({ key: `pcod-${i}`, labelKey: "datagen.f.codCollection", en: `${cod.order} ${cod.amountEn} via ${cod.courierEn}`, ar: `${cod.order} ${cod.amountAr} عبر ${cod.courierAr}` });
          out.push({ key: `prts-${i}`, labelKey: "datagen.f.returnToSender", en: `${rts.parcel} ${rts.reason.en} (${rts.status.en})`, ar: `${rts.parcel} ${rts.reason.ar} (${rts.status.ar})` });
          out.push({ key: `pbulk-${i}`, labelKey: "datagen.f.bulkMail", en: `${bulk.pieces} pcs ${bulk.discount} off = ${bulk.totalEn}`, ar: `${toArabicDigits(bulk.pieces)} قطعة خصم ${toArabicDigits(bulk.discount)} = ${bulk.totalAr}` });
          out.push({ key: `pphil-${i}`, labelKey: "datagen.f.philatelyPack", en: `${phil.year} ${phil.stamps} = ${phil.priceEn}`, ar: `${phil.year} ${toArabicDigits(phil.stamps)} = ${phil.priceAr}` });
          out.push({ key: `ppop-${i}`, labelKey: "datagen.f.proofOfPosting", en: `${pop.receipt} ${pop.date} @${pop.branchEn}`, ar: `${pop.receipt} ${toArabicDigits(pop.date)} @${pop.branchAr}` });
          out.push({ key: `pins-${i}`, labelKey: "datagen.f.parcelInsurance", en: `${ins.parcel} cover ${ins.coverEn} +${ins.premiumEn}`, ar: `${ins.parcel} تغطية ${ins.coverAr} +${ins.premiumAr}` });
          out.push({ key: `pfrag-${i}`, labelKey: "datagen.f.fragileHandling", en: frag.en, ar: frag.ar });
          out.push({ key: `phol-${i}`, labelKey: "datagen.f.holidaySurcharge", en: hol.en, ar: hol.ar });
          out.push({ key: `plost-${i}`, labelKey: "datagen.f.lostInquiry", en: `${lost.claim} ${lost.status.en} ${lost.refundEn}`, ar: `${lost.claim} ${lost.status.ar} ${lost.refundAr}` });
          out.push({ key: `potp-${i}`, labelKey: "datagen.f.deliveryOtp", en: `${otp.otp} ${otp.courierEn} ${otp.stop}`, ar: `${toArabicDigits(otp.otp)} ${otp.courierAr} ${otp.stop}` });
          out.push({ key: `pqueue-${i}`, labelKey: "datagen.f.branchQueue", en: `${queue.branchEn} ${queue.token} ~${queue.waitMin}`, ar: `${queue.branchAr} ${queue.token} ~${toArabicDigits(queue.waitMin)}` });
          out.push({ key: `psat-${i}`, labelKey: "datagen.f.saturdayDelivery", en: sat.en, ar: sat.ar });
        }
      } else if (cat === "language") {
        for (let i = 0; i < n; i++) {
          const course = generateLangCourse(countryObj);
          const place = generateLangPlacement();
          const tut = generateLangTutorSession(countryObj);
          const vocab = generateLangVocabSet();
          const club = generateLangSpeakingClub();
          const ielts = generateLangIeltsSlot(countryObj);
          const step = generateLangStepExam();
          const cert = generateLangCertificate();
          const partner = generateLangExchangePartner();
          const phon = generateLangKidsPhonics();
          const biz = generateLangBusinessEnglish(countryObj);
          const khat = generateLangKhatCourse(countryObj);
          const shadow = generateLangSubtitlePractice();
          const pron = generateLangPronunciationScore();
          const deck = generateLangFlashcardDeck();
          const mock = generateLangMockTest();
          const streak = generateLangStudyStreak();
          const pen = generateLangPenpal();
          const rem = generateLangExamReminder();
          const rep = generateLangProgressReport();
          out.push({ key: `lcrs-${i}`, labelKey: "datagen.f.langCourse", en: `${course.lang.en} ${course.level} @${course.providerEn} ${course.duration} = ${course.priceEn}`, ar: `${course.lang.ar} ${course.level} @${course.providerAr} ${toArabicDigits(course.duration)} = ${course.priceAr}` });
          out.push({ key: `lplc-${i}`, labelKey: "datagen.f.placementTest", en: `${place.test} ${place.level} ${place.date}`, ar: `${place.test} ${place.level} ${toArabicDigits(place.date)}` });
          out.push({ key: `ltut-${i}`, labelKey: "datagen.f.tutorSession", en: `${tut.tutorEn} ${tut.lang.en} ${tut.slot} ${tut.priceEn}`, ar: `${tut.tutorAr} ${tut.lang.ar} ${toArabicDigits(tut.slot)} ${tut.priceAr}` });
          out.push({ key: `lvoc-${i}`, labelKey: "datagen.f.vocabSet", en: `${vocab.set}: ${vocab.words} (${vocab.mastered} mastered)`, ar: `${vocab.set}: ${toArabicDigits(vocab.words)} (${toArabicDigits(vocab.mastered)} متقن)` });
          out.push({ key: `lclub-${i}`, labelKey: "datagen.f.speakingClub", en: `${club.club} ${club.day} ${club.level}`, ar: `${club.club} ${toArabicDigits(club.day)} ${club.level}` });
          out.push({ key: `lielts-${i}`, labelKey: "datagen.f.ieltsSlot", en: `${ielts.module} ${ielts.date} @${ielts.centerEn} ${ielts.feeEn}`, ar: `${ielts.module} ${toArabicDigits(ielts.date)} @${ielts.centerAr} ${ielts.feeAr}` });
          out.push({ key: `lstep-${i}`, labelKey: "datagen.f.stepExam", en: `${step.exam} ${step.date} → ${step.score}`, ar: `${step.exam} ${toArabicDigits(step.date)} ← ${toArabicDigits(step.score)}` });
          out.push({ key: `lcert-${i}`, labelKey: "datagen.f.langCertificate", en: `${cert.cert} ${cert.level} till ${cert.expiry}`, ar: `${cert.cert} ${cert.level} حتى ${toArabicDigits(cert.expiry)}` });
          out.push({ key: `lex-${i}`, labelKey: "datagen.f.exchangePartner", en: `${partner.partnerEn} ${partner.langs} ${partner.slot}`, ar: `${partner.partnerAr} ${partner.langs} ${toArabicDigits(partner.slot)}` });
          out.push({ key: `lphon-${i}`, labelKey: "datagen.f.phonicsLevel", en: `${phon.level} ${phon.book} ${phon.progress}`, ar: `${phon.level} ${phon.book} ${toArabicDigits(phon.progress)}` });
          out.push({ key: `lbiz-${i}`, labelKey: "datagen.f.businessEnglish", en: `${biz.module} ${biz.meetings} = ${biz.priceEn}`, ar: `${biz.module} ${toArabicDigits(biz.meetings)} = ${biz.priceAr}` });
          out.push({ key: `lkhat-${i}`, labelKey: "datagen.f.khatCourse", en: `${khat.script.en} ${khat.weeks} = ${khat.priceEn}`, ar: `${khat.script.ar} ${toArabicDigits(khat.weeks)} = ${khat.priceAr}` });
          out.push({ key: `lshadow-${i}`, labelKey: "datagen.f.shadowing", en: shadow.en, ar: shadow.ar });
          out.push({ key: `lpron-${i}`, labelKey: "datagen.f.pronunciation", en: `${pron.word.trim()} ${pron.score} (${pron.tip.en})`, ar: `${pron.word.trim()} ${toArabicDigits(pron.score)} (${pron.tip.ar})` });
          out.push({ key: `ldeck-${i}`, labelKey: "datagen.f.flashcardDeck", en: `${deck.deck}: ${deck.cards} (${deck.mastered} done)`, ar: `${deck.deck}: ${toArabicDigits(deck.cards)} (${toArabicDigits(deck.mastered)} منجز)` });
          out.push({ key: `lmock-${i}`, labelKey: "datagen.f.mockTest", en: `${mock.test} → ${mock.score} (${mock.band})`, ar: `${mock.test} ← ${toArabicDigits(mock.score)} (${mock.band})` });
          out.push({ key: `lstreak-${i}`, labelKey: "datagen.f.studyStreak", en: `${streak.days} ${streak.xp} XP (${streak.league.en})`, ar: `${toArabicDigits(streak.days)} ${toArabicDigits(streak.xp)} نقطة (${streak.league.ar})` });
          out.push({ key: `lpen-${i}`, labelKey: "datagen.f.penpal", en: `${pen.countryEn} ${pen.langs} since ${pen.since}`, ar: `${pen.countryAr} ${pen.langs} منذ ${toArabicDigits(pen.since)}` });
          out.push({ key: `lrem-${i}`, labelKey: "datagen.f.examReminder", en: rem.en, ar: rem.ar });
          out.push({ key: `lrep-${i}`, labelKey: "datagen.f.progressReport", en: `${rep.levelFrom}→${rep.levelTo} ${rep.hours} — ${rep.tutorNote.en}`, ar: `${rep.levelFrom}←${rep.levelTo} ${toArabicDigits(rep.hours)} — ${rep.tutorNote.ar}` });
        }
      } else if (cat === "wellness") {
        for (let i = 0; i < n; i++) {
          const chk = generateWellnessCheckin();
          const br = generateWellnessBreathing();
          const med = generateWellnessMeditation();
          const slp = generateWellnessSleepHygiene();
          const grat = generateWellnessGratitude();
          const walk = generateWellnessWalk();
          const jour = generateWellnessJournalPrompt();
          const th = generateWellnessTherapySession(countryObj);
          const grp = generateWellnessSupportGroup();
          const stress = generateWellnessStressScale();
          const brk = generateWellnessBreakReminder();
          const hyd = generateWellnessHydrationNudge();
          const detox = generateWellnessDigitalDetox();
          const kind = generateWellnessKindnessAct();
          const score = generateWellnessSleepScore();
          const focus = generateWellnessFocusTimer();
          const sun = generateWellnessSunlight();
          const caf = generateWellnessCaffeineCutoff();
          const week = generateWellnessWeekReview();
          const help = generateWellnessHelplineCard();
          out.push({ key: `wchk-${i}`, labelKey: "datagen.f.wellnessCheckin", en: chk.en, ar: chk.ar });
          out.push({ key: `wbr-${i}`, labelKey: "datagen.f.breathingEx", en: br.en, ar: br.ar });
          out.push({ key: `wmed-${i}`, labelKey: "datagen.f.meditation", en: `${med.minutes} ${med.guide.en} ×${med.streak}`, ar: `${toArabicDigits(med.minutes)} ${med.guide.ar} ×${toArabicDigits(med.streak)}` });
          out.push({ key: `wslp-${i}`, labelKey: "datagen.f.sleepHygiene", en: slp.en, ar: slp.ar });
          out.push({ key: `wgrat-${i}`, labelKey: "datagen.f.gratitude", en: grat.en, ar: grat.ar });
          out.push({ key: `wwalk-${i}`, labelKey: "datagen.f.wellnessWalk", en: `${walk.minutes} ${walk.steps} steps @${walk.park.en}`, ar: `${toArabicDigits(walk.minutes)} ${toArabicDigits(walk.steps)} خطوة @${walk.park.ar}` });
          out.push({ key: `wjour-${i}`, labelKey: "datagen.f.journalPrompt", en: jour.en, ar: jour.ar });
          out.push({ key: `wth-${i}`, labelKey: "datagen.f.therapySession", en: `${th.type.en} ${th.date} ${th.therapistEn} ${th.priceEn}`, ar: `${th.type.ar} ${toArabicDigits(th.date)} ${th.therapistAr} ${th.priceAr}` });
          out.push({ key: `wgrp-${i}`, labelKey: "datagen.f.supportGroup", en: `${grp.group} ${grp.day} @${grp.venue.en}`, ar: `${grp.group} ${toArabicDigits(grp.day)} @${grp.venue.ar}` });
          out.push({ key: `wstress-${i}`, labelKey: "datagen.f.stressScale", en: stress.en, ar: stress.ar });
          out.push({ key: `wbrk-${i}`, labelKey: "datagen.f.breakReminder", en: brk.en, ar: brk.ar });
          out.push({ key: `whyd-${i}`, labelKey: "datagen.f.hydrationNudge", en: hyd.en, ar: hyd.ar });
          out.push({ key: `wdetox-${i}`, labelKey: "datagen.f.digitalDetox", en: detox.en, ar: detox.ar });
          out.push({ key: `wkind-${i}`, labelKey: "datagen.f.kindnessAct", en: kind.en, ar: kind.ar });
          out.push({ key: `wscore-${i}`, labelKey: "datagen.f.sleepScore", en: `${score.score} debt ${score.debtHrs} (${score.tip.en})`, ar: `${toArabicDigits(score.score)} دين ${toArabicDigits(score.debtHrs)} (${score.tip.ar})` });
          out.push({ key: `wfocus-${i}`, labelKey: "datagen.f.focusTimer", en: `${focus.technique} ${focus.minutes} ${focus.cycles}`, ar: `${focus.technique} ${focus.minutes} ${toArabicDigits(focus.cycles)}` });
          out.push({ key: `wsun-${i}`, labelKey: "datagen.f.sunlight", en: sun.en, ar: sun.ar });
          out.push({ key: `wcaf-${i}`, labelKey: "datagen.f.caffeineCutoff", en: caf.en, ar: caf.ar });
          out.push({ key: `wweek-${i}`, labelKey: "datagen.f.weekReview", en: `${week.highlights} → ${week.nextIntention.en}`, ar: `${toArabicDigits(week.highlights)} ← ${week.nextIntention.ar}` });
          out.push({ key: `whelp-${i}`, labelKey: "datagen.f.helplineCard", en: help.en, ar: help.ar });
        }
      } else if (cat === "science") {
        for (let i = 0; i < n; i++) {
          const smp = generateScienceSample();
          const plate = generateScienceAssayPlate();
          const pcr = generateSciencePcrRun();
          const ngs = generateScienceSequencingBatch();
          const slide = generateScienceMicroscopeSlide();
          const surv = generateScienceFieldSurvey();
          const wat = generateScienceWaterSample();
          const soil = generateScienceSoilCore();
          const bal = generateScienceWeatherBalloon();
          const scope = generateScienceTelescopeSlot();
          const cit = generateScienceCitizenCount();
          const safe = generateScienceLabSafety();
          const chem = generateScienceChemicalInventory();
          const cal = generateScienceCalibrationDue();
          const bak = generateScienceDataBackup();
          const pre = generateSciencePreprint();
          const rev = generateSciencePeerReview();
          const grant = generateScienceGrantMilestone();
          const irb = generateScienceEthicsApproval();
          const talk = generateScienceOutreachTalk();
          out.push({ key: `ssmp-${i}`, labelKey: "datagen.f.labSample", en: `${smp.id} ${smp.type.en} ${smp.volume} (${smp.status.en})`, ar: `${smp.id} ${smp.type.ar} ${smp.volume} (${smp.status.ar})` });
          out.push({ key: `splate-${i}`, labelKey: "datagen.f.assayPlate", en: `${plate.plate} ${plate.wells} (${plate.fill.en})`, ar: `${plate.plate} ${toArabicDigits(plate.wells)} (${plate.fill.ar})` });
          out.push({ key: `spcr-${i}`, labelKey: "datagen.f.pcrRun", en: `${pcr.cycles} Ct ${pcr.ct} (${pcr.result.en})`, ar: `${pcr.cycles} Ct ${toArabicDigits(pcr.ct)} (${pcr.result.ar})` });
          out.push({ key: `sngs-${i}`, labelKey: "datagen.f.sequencingBatch", en: `${ngs.samples} ${ngs.coverage} ETA ${ngs.eta}`, ar: `${toArabicDigits(ngs.samples)} ${ngs.coverage} الوصول ${toArabicDigits(ngs.eta)}` });
          out.push({ key: `sslide-${i}`, labelKey: "datagen.f.microscopeSlide", en: `${slide.stain} ${slide.magnification} (${slide.finding.en})`, ar: `${slide.stain} ${slide.magnification} (${slide.finding.ar})` });
          out.push({ key: `ssurv-${i}`, labelKey: "datagen.f.fieldSurvey", en: `${surv.siteEn}: ${surv.quadrats}, ${surv.species}`, ar: `${surv.siteAr}: ${toArabicDigits(surv.quadrats)}، ${toArabicDigits(surv.species)}` });
          out.push({ key: `swat-${i}`, labelKey: "datagen.f.waterSample", en: `pH ${wat.ph}, ${wat.turbidity} @${wat.site.en}`, ar: `حموضة ${toArabicDigits(wat.ph)}، ${toArabicDigits(wat.turbidity)} @${wat.site.ar}` });
          out.push({ key: `ssoil-${i}`, labelKey: "datagen.f.soilCore", en: `${soil.depth} ${soil.texture.en} ${soil.moisture}`, ar: `${soil.depth} ${soil.texture.ar} ${toArabicDigits(soil.moisture)}` });
          out.push({ key: `sbal-${i}`, labelKey: "datagen.f.weatherBalloon", en: `${bal.launch} burst ${bal.burstAlt} (${bal.payload})`, ar: `${toArabicDigits(bal.launch)} انفجار ${toArabicDigits(bal.burstAlt)} (${bal.payload})` });
          out.push({ key: `sscope-${i}`, labelKey: "datagen.f.telescopeSlot", en: `${scope.target} ${scope.scope} ${scope.slot}`, ar: `${scope.target} ${scope.scope} ${toArabicDigits(scope.slot)}` });
          out.push({ key: `scit-${i}`, labelKey: "datagen.f.citizenCount", en: `${cit.speciesEn} ×${cit.count} @${cit.locationEn}`, ar: `${cit.speciesAr} ×${toArabicDigits(cit.count)} @${cit.locationAr}` });
          out.push({ key: `ssafe-${i}`, labelKey: "datagen.f.labSafety", en: safe.en, ar: safe.ar });
          out.push({ key: `schem-${i}`, labelKey: "datagen.f.chemicalStock", en: `${chem.reagent} ${chem.qty} exp ${chem.expiry}`, ar: `${chem.reagent} ${toArabicDigits(chem.qty)} تنتهي ${toArabicDigits(chem.expiry)}` });
          out.push({ key: `scal-${i}`, labelKey: "datagen.f.calibrationDue", en: `${cal.instrument} due ${cal.due} (${cal.cert})`, ar: `${cal.instrument} تستحق ${toArabicDigits(cal.due)} (${cal.cert})` });
          out.push({ key: `sbak-${i}`, labelKey: "datagen.f.dataBackup", en: `${bak.dataset} ${bak.size} (${bak.verified.en})`, ar: `${bak.dataset} ${bak.size} (${bak.verified.ar})` });
          out.push({ key: `spre-${i}`, labelKey: "datagen.f.preprint", en: `${pre.titleEn} ${pre.version} ${pre.doi}`, ar: `${pre.titleAr} ${pre.version} ${pre.doi}` });
          out.push({ key: `srev-${i}`, labelKey: "datagen.f.peerReview", en: `${rev.manuscript} ${rev.verdict.en} (${rev.rounds})`, ar: `${rev.manuscript} ${rev.verdict.ar} (${rev.rounds})` });
          out.push({ key: `sgrant-${i}`, labelKey: "datagen.f.grantMilestone", en: `${grant.grant} ${grant.milestone} due ${grant.due} (${grant.status.en})`, ar: `${grant.grant} ${grant.milestone} حتى ${toArabicDigits(grant.due)} (${grant.status.ar})` });
          out.push({ key: `sirb-${i}`, labelKey: "datagen.f.ethicsApproval", en: `${irb.protocol} ${irb.board.en} till ${irb.expiry}`, ar: `${irb.protocol} ${irb.board.ar} حتى ${toArabicDigits(irb.expiry)}` });
          out.push({ key: `stalk-${i}`, labelKey: "datagen.f.outreachTalk", en: `${talk.schoolEn}: ${talk.topicEn} ${talk.date}`, ar: `${talk.schoolAr}: ${talk.topicAr} ${toArabicDigits(talk.date)}` });
        }
      } else if (cat === "volunteering") {
        for (let i = 0; i < n; i++) {
          const opp = generateVolunteerOpportunity();
          const signup = generateVolunteerSignup();
          const ngo = generateVolunteerNgo();
          const bg = generateVolunteerBackgroundCheck();
          const lead = generateVolunteerTeamLead();
          const ev = generateVolunteerEventDay();
          const meal = generateVolunteerMealPack();
          const clothes = generateVolunteerClothesDrive();
          const park = generateVolunteerParkWatch();
          const buddy = generateVolunteerStudyBuddy();
          const senior = generateVolunteerSeniorVisit();
          const blood = generateVolunteerBloodAmbassador();
          const letter = generateVolunteerServiceLetter();
          const appr = generateVolunteerAppreciation();
          const onb = generateVolunteerOnboarding();
          const safe = generateVolunteerSafeguarding();
          const mil = generateVolunteerMileage(countryObj);
          const dash = generateVolunteerImpactDashboard();
          const alum = generateVolunteerAlumni();
          const rota = generateVolunteerRamadanRota();
          out.push({ key: `vopp-${i}`, labelKey: "datagen.f.volunteerOpportunity", en: `${opp.titleEn} @${opp.orgEn} ${opp.hours} (${opp.cityEn})`, ar: `${opp.titleAr} @${opp.orgAr} ${toArabicDigits(opp.hours)} (${opp.cityAr})` });
          out.push({ key: `vsign-${i}`, labelKey: "datagen.f.volunteerSignup", en: `${signup.volunteerEn} → ${signup.opp} ${signup.date} (${signup.status.en})`, ar: `${signup.volunteerAr} ← ${signup.opp} ${toArabicDigits(signup.date)} (${signup.status.ar})` });
          out.push({ key: `vngo-${i}`, labelKey: "datagen.f.ngoProfile", en: `${ngo.nameEn} (${ngo.focus.en}) ${ngo.license}`, ar: `${ngo.nameAr} (${ngo.focus.ar}) ${ngo.license}` });
          out.push({ key: `vbg-${i}`, labelKey: "datagen.f.backgroundCheck", en: `${bg.checkId} ${bg.status.en} till ${bg.expiry}`, ar: `${bg.checkId} ${bg.status.ar} حتى ${toArabicDigits(bg.expiry)}` });
          out.push({ key: `vlead-${i}`, labelKey: "datagen.f.teamLead", en: `${lead.team} — ${lead.leadEn} (${lead.members})`, ar: `${lead.team} — ${lead.leadAr} (${toArabicDigits(lead.members)})` });
          out.push({ key: `vev-${i}`, labelKey: "datagen.f.volunteerEvent", en: `${ev.eventEn} ${ev.date} ${ev.shift}`, ar: `${ev.eventAr} ${toArabicDigits(ev.date)} ${ev.shift}` });
          out.push({ key: `vmeal-${i}`, labelKey: "datagen.f.mealPacking", en: `${meal.meals} meals @${meal.kitchenEn} ${meal.slot}`, ar: `${toArabicDigits(meal.meals)} وجبة @${meal.kitchenAr} ${toArabicDigits(meal.slot)}` });
          out.push({ key: `vclothes-${i}`, labelKey: "datagen.f.clothesDrive2", en: `${clothes.branchEn} ${clothes.bags} ${clothes.date}`, ar: `${clothes.branchAr} ${toArabicDigits(clothes.bags)} ${toArabicDigits(clothes.date)}` });
          out.push({ key: `vpark-${i}`, labelKey: "datagen.f.parkWatch", en: `${park.parkEn} ${park.slot} (${park.task.en})`, ar: `${park.parkAr} ${toArabicDigits(park.slot)} (${park.task.ar})` });
          out.push({ key: `vbuddy-${i}`, labelKey: "datagen.f.studyBuddy", en: `${buddy.subject} ${buddy.grade} ${buddy.slot}`, ar: `${buddy.subject} ${buddy.grade} ${toArabicDigits(buddy.slot)}` });
          out.push({ key: `vsenior-${i}`, labelKey: "datagen.f.seniorVisit2", en: `${senior.visits} visits ${senior.hours} @${senior.centerEn}`, ar: `${toArabicDigits(senior.visits)} زيارات ${toArabicDigits(senior.hours)} @${senior.centerAr}` });
          out.push({ key: `vblood-${i}`, labelKey: "datagen.f.bloodAmbassador", en: `${blood.driveEn} ${blood.donors} ${blood.date}`, ar: `${blood.driveAr} ${toArabicDigits(blood.donors)} ${toArabicDigits(blood.date)}` });
          out.push({ key: `vletter-${i}`, labelKey: "datagen.f.serviceLetter", en: `${letter.hours} @${letter.orgEn} (${letter.rating.en})`, ar: `${toArabicDigits(letter.hours)} @${letter.orgAr} (${letter.rating.ar})` });
          out.push({ key: `vappr-${i}`, labelKey: "datagen.f.appreciationDay", en: appr.en, ar: appr.ar });
          out.push({ key: `vonb-${i}`, labelKey: "datagen.f.volunteerOnboarding", en: `${onb.module} ${onb.hours} (${onb.quiz})`, ar: `${onb.module} ${toArabicDigits(onb.hours)} (${toArabicDigits(onb.quiz)})` });
          out.push({ key: `vsafe-${i}`, labelKey: "datagen.f.safeguardingBrief", en: safe.en, ar: safe.ar });
          out.push({ key: `vmil-${i}`, labelKey: "datagen.f.volunteerMileage", en: `${mil.km} @${mil.rateEn} = ${mil.totalEn}`, ar: `${toArabicDigits(mil.km)} @${mil.rateAr} = ${mil.totalAr}` });
          out.push({ key: `vdash-${i}`, labelKey: "datagen.f.impactDashboard", en: `${dash.hours}h, ${dash.volunteers} vols, ${dash.meals} meals`, ar: `${toArabicDigits(dash.hours)}س، ${toArabicDigits(dash.volunteers)} متطوعًا، ${toArabicDigits(dash.meals)} وجبة` });
          out.push({ key: `valum-${i}`, labelKey: "datagen.f.volunteerAlumni", en: alum.en, ar: alum.ar });
          out.push({ key: `vrota-${i}`, labelKey: "datagen.f.ramadanRota", en: `${rota.tentEn} ${rota.nights} (${rota.imam.en})`, ar: `${rota.tentAr} ${toArabicDigits(rota.nights)} (${rota.imam.ar})` });
        }
      } else if (cat === "fashion") {
        for (let i = 0; i < n; i++) {
          const ab = generateFashionAbaya(countryObj);
          const th = generateFashionThobeTailor(countryObj);
          const hj = generateFashionHijab(countryObj);
          const sc = generateFashionSizeChart();
          const alt = generateFashionAlteration(countryObj);
          const dc = generateFashionDryClean(countryObj);
          const sty = generateFashionPersonalStylist(countryObj);
          const look = generateFashionLookbook();
          const run = generateFashionRunwayShow();
          const appt = generateFashionBoutiqueAppt();
          const rent = generateFashionRentalDress(countryObj);
          const emb = generateFashionEmbroidery(countryObj);
          const shoe = generateFashionShoeFit();
          const watch = generateFashionWatchService(countryObj);
          const perf = generateFashionPerfumeLayering();
          const gold = generateFashionGoldSouq(countryObj);
          const bag = generateFashionBagRepair(countryObj);
          const linen = generateFashionLinenPress();
          const sale = generateFashionSeasonSale(countryObj);
          const credit = generateFashionStoreCredit(countryObj);
          out.push({ key: `fab-${i}`, labelKey: "datagen.f.abaya", en: `${ab.cutEn} ${ab.fabricEn} ${ab.size} ${ab.priceEn}`, ar: `${ab.cutAr} ${ab.fabricAr} ${ab.size} ${ab.priceAr}` });
          out.push({ key: `fth-${i}`, labelKey: "datagen.f.thobeTailor", en: `${th.fabricEn} ${th.collar.en}/${th.cuffs.en} ${th.priceEn} ${th.days}`, ar: `${th.fabricAr} ${th.collar.ar}/${th.cuffs.ar} ${th.priceAr} ${toArabicDigits(th.days)}` });
          out.push({ key: `fhj-${i}`, labelKey: "datagen.f.hijab", en: `${hj.styleEn} ${hj.fabricEn} ${hj.priceEn}`, ar: `${hj.styleAr} ${hj.fabricAr} ${hj.priceAr}` });
          out.push({ key: `fsc-${i}`, labelKey: "datagen.f.sizeChart", en: sc.en, ar: sc.ar });
          out.push({ key: `falt-${i}`, labelKey: "datagen.f.alteration", en: `${alt.itemEn}: ${alt.fixEn} ${alt.priceEn} ${alt.eta}`, ar: `${alt.itemAr}: ${alt.fixAr} ${alt.priceAr} ${toArabicDigits(alt.eta)}` });
          out.push({ key: `fdc-${i}`, labelKey: "datagen.f.dryClean", en: `${dc.pieces} = ${dc.priceEn} ready ${dc.ready}`, ar: `${toArabicDigits(dc.pieces)} = ${dc.priceAr} جاهز ${toArabicDigits(dc.ready)}` });
          out.push({ key: `fsty-${i}`, labelKey: "datagen.f.personalStylist", en: `${sty.stylistEn} ${sty.session} = ${sty.priceEn}`, ar: `${sty.stylistAr} ${sty.session} = ${sty.priceAr}` });
          out.push({ key: `flook-${i}`, labelKey: "datagen.f.lookbook", en: look.en, ar: look.ar });
          out.push({ key: `frun-${i}`, labelKey: "datagen.f.runwayShow", en: `${run.showEn} @${run.venueEn} ${run.date}`, ar: `${run.showAr} @${run.venueAr} ${toArabicDigits(run.date)}` });
          out.push({ key: `fappt-${i}`, labelKey: "datagen.f.boutiqueAppt", en: `${appt.boutiqueEn} ${appt.slot} (${appt.stylistEn})`, ar: `${appt.boutiqueAr} ${toArabicDigits(appt.slot)} (${appt.stylistAr})` });
          out.push({ key: `frent-${i}`, labelKey: "datagen.f.dressRental", en: `${rent.dress} ${rent.nights} ${rent.priceEn} (${rent.depositEn})`, ar: `${rent.dress} ${rent.nights} ${rent.priceAr} (${rent.depositAr})` });
          out.push({ key: `femb-${i}`, labelKey: "datagen.f.embroidery", en: `${emb.motifEn} ${emb.threads} ${emb.priceEn}`, ar: `${emb.motifAr} ${emb.threads} ${emb.priceAr}` });
          out.push({ key: `fshoe-${i}`, labelKey: "datagen.f.shoeFit", en: shoe.en, ar: shoe.ar });
          out.push({ key: `fwatch-${i}`, labelKey: "datagen.f.watchService", en: `${watch.watch} ${watch.serviceEn} ${watch.priceEn} ${watch.days}`, ar: `${watch.watch} ${watch.serviceAr} ${watch.priceAr} ${toArabicDigits(watch.days)}` });
          out.push({ key: `fperf-${i}`, labelKey: "datagen.f.perfumeLayering", en: perf.en, ar: perf.ar });
          out.push({ key: `fgold-${i}`, labelKey: "datagen.f.goldSouq", en: `${gold.gramEn} + ${gold.makingEn}`, ar: `${gold.gramAr} + ${gold.makingAr}` });
          out.push({ key: `fbag-${i}`, labelKey: "datagen.f.bagRepair", en: `${bag.bag}: ${bag.fixEn} ${bag.priceEn}`, ar: `${bag.bag}: ${bag.fixAr} ${bag.priceAr}` });
          out.push({ key: `flinen-${i}`, labelKey: "datagen.f.linenPress", en: linen.en, ar: linen.ar });
          out.push({ key: `fsale-${i}`, labelKey: "datagen.f.seasonSale", en: `${sale.storeEn} ${sale.discount} till ${sale.till}`, ar: `${sale.storeAr} ${toArabicDigits(sale.discount)} حتى ${toArabicDigits(sale.till)}` });
          out.push({ key: `fcredit-${i}`, labelKey: "datagen.f.storeCredit", en: `${credit.storeEn} ${credit.amountEn} till ${credit.expiry}`, ar: `${credit.storeAr} ${credit.amountAr} حتى ${toArabicDigits(credit.expiry)}` });
        }
      } else if (cat === "music") {
        for (let i = 0; i < n; i++) {
          const oud = generateMusicOudLesson(countryObj);
          const band = generateMusicBandBooking(countryObj);
          const stu = generateMusicStudioSlot(countryObj);
          const voc = generateMusicVocalCoach();
          const pass = generateMusicFestivalPass(countryObj);
          const alb = generateMusicAlbumDrop();
          const roy = generateMusicStreamingRoyalties(countryObj);
          const busk = generateMusicBuskingPermit();
          const rent = generateMusicInstrumentRental(countryObj);
          const rep = generateMusicRepairShop(countryObj);
          const choir = generateMusicChoirPractice();
          const mic = generateMusicOpenMic();
          const pitch = generateMusicPlaylistPitch();
          const lic = generateMusicCoverLicense(countryObj);
          const extra = generateMusicVideoExtra(countryObj);
          const fan = generateMusicFanClub();
          const merch = generateMusicMerchDrop(countryObj);
          const check = generateMusicSoundcheck();
          const enc = generateMusicEncoreVote();
          const after = generateMusicAfterparty();
          out.push({ key: `moud-${i}`, labelKey: "datagen.f.oudLesson", en: `${oud.teacherEn} ${oud.level.en} ${oud.slot} ${oud.priceEn}`, ar: `${oud.teacherAr} ${oud.level.ar} ${toArabicDigits(oud.slot)} ${oud.priceAr}` });
          out.push({ key: `mband-${i}`, labelKey: "datagen.f.bandBooking", en: `${band.bandEn} ${band.genreEn} ${band.hours} = ${band.priceEn}`, ar: `${band.bandAr} ${band.genreAr} ${band.hours} = ${band.priceAr}` });
          out.push({ key: `mstu-${i}`, labelKey: "datagen.f.studioSlot", en: `${stu.studio} ${stu.hours} (${stu.engineer.en}) = ${stu.priceEn}`, ar: `${stu.studio} ${stu.hours} (${stu.engineer.ar}) = ${stu.priceAr}` });
          out.push({ key: `mvoc-${i}`, labelKey: "datagen.f.vocalCoach", en: `${voc.coachEn} ${voc.focus.en} ${voc.slot}`, ar: `${voc.coachAr} ${voc.focus.ar} ${toArabicDigits(voc.slot)}` });
          out.push({ key: `mpass-${i}`, labelKey: "datagen.f.festivalPass", en: `${pass.festEn} ${pass.tier.en} ${pass.priceEn}`, ar: `${pass.festAr} ${pass.tier.ar} ${pass.priceAr}` });
          out.push({ key: `malb-${i}`, labelKey: "datagen.f.albumDrop", en: `${alb.titleEn} ${alb.tracks} ${alb.date}`, ar: `${alb.titleAr} ${toArabicDigits(alb.tracks)} ${toArabicDigits(alb.date)}` });
          out.push({ key: `mroy-${i}`, labelKey: "datagen.f.streamingRoyalties", en: `${roy.streams} streams = ${roy.payoutEn}`, ar: `${toArabicDigits(roy.streams)} استماع = ${roy.payoutAr}` });
          out.push({ key: `mbusk-${i}`, labelKey: "datagen.f.buskingPermit", en: `${busk.locationEn} ${busk.date} ${busk.feeEn}`, ar: `${busk.locationAr} ${toArabicDigits(busk.date)} ${busk.feeAr}` });
          out.push({ key: `mrent-${i}`, labelKey: "datagen.f.instrumentRental", en: `${rent.instrumentEn} ${rent.days} = ${rent.priceEn}`, ar: `${rent.instrumentAr} ${rent.days} = ${rent.priceAr}` });
          out.push({ key: `mrep-${i}`, labelKey: "datagen.f.instrumentRepair", en: `${rep.instrument}: ${rep.fixEn} ${rep.priceEn} ${rep.eta}`, ar: `${rep.instrument}: ${rep.fixAr} ${rep.priceAr} ${toArabicDigits(rep.eta)}` });
          out.push({ key: `mchoir-${i}`, labelKey: "datagen.f.choirPractice", en: `${choir.choirEn} ${choir.day} @${choir.venueEn}`, ar: `${choir.choirAr} ${toArabicDigits(choir.day)} @${choir.venueAr}` });
          out.push({ key: `mmic-${i}`, labelKey: "datagen.f.openMic", en: `${mic.venueEn} ${mic.slot} (${mic.signups})`, ar: `${mic.venueAr} ${toArabicDigits(mic.slot)} (${toArabicDigits(mic.signups)})` });
          out.push({ key: `mpitch-${i}`, labelKey: "datagen.f.playlistPitch", en: pitch.en, ar: pitch.ar });
          out.push({ key: `mlic-${i}`, labelKey: "datagen.f.coverLicense", en: `${lic.song} ${lic.feeEn} (${lic.status.en})`, ar: `${lic.song} ${lic.feeAr} (${lic.status.ar})` });
          out.push({ key: `mextra-${i}`, labelKey: "datagen.f.videoExtra", en: `${extra.scene} ${extra.callTime} ${extra.payEn}`, ar: `${extra.scene} ${toArabicDigits(extra.callTime)} ${extra.payAr}` });
          out.push({ key: `mfan-${i}`, labelKey: "datagen.f.fanClub", en: `${fan.club} ${fan.members} (${fan.perks.en})`, ar: `${fan.club} ${toArabicDigits(fan.members)} (${fan.perks.ar})` });
          out.push({ key: `mmerch-${i}`, labelKey: "datagen.f.bandMerch", en: `${merch.itemEn} ${merch.sizes} = ${merch.priceEn}`, ar: `${merch.itemAr} ${merch.sizes} = ${merch.priceAr}` });
          out.push({ key: `mcheck-${i}`, labelKey: "datagen.f.soundcheck", en: `${check.venueEn} ${check.time} (${check.duration})`, ar: `${check.venueAr} ${toArabicDigits(check.time)} (${check.duration})` });
          out.push({ key: `menc-${i}`, labelKey: "datagen.f.encoreVote", en: enc.en, ar: enc.ar });
          out.push({ key: `mafter-${i}`, labelKey: "datagen.f.afterparty", en: `${after.venueEn} ${after.djEn} ${after.entryEn}`, ar: `${after.venueAr} ${after.djAr} ${after.entryAr}` });
        }
      } else if (cat === "film") {
        for (let i = 0; i < n; i++) {
          const sc = generateFilmScript();
          const day = generateFilmShootDay();
          const cs = generateFilmCallSheet();
          const loc = generateFilmLocationPermit(countryObj);
          const cast = generateFilmCastingCall(countryObj);
          const ext = generateFilmExtraBooking(countryObj);
          const eq = generateFilmEquipmentRental(countryObj);
          const aer = generateFilmAerialUnit(countryObj);
          const edit = generateFilmEditSuite();
          const grade = generateFilmColorGrade();
          const sub = generateFilmSubtitleOrder(countryObj);
          const dub = generateFilmDubSession();
          const key = generateFilmPosterKeyart();
          const tr = generateFilmTrailerCut();
          const fest = generateFilmFestivalSubmission(countryObj);
          const prem = generateFilmPremiereInvite();
          const junk = generateFilmPressJunket();
          const bo = generateFilmBoxOffice(countryObj);
          const deal = generateFilmStreamingDeal(countryObj);
          const wrap = generateFilmWrapParty();
          out.push({ key: `fsc-${i}`, labelKey: "datagen.f.script", en: `${sc.titleEn} ${sc.pages} ${sc.draft} (${sc.status.en})`, ar: `${sc.titleAr} ${toArabicDigits(sc.pages)} ${sc.draft} (${sc.status.ar})` });
          out.push({ key: `fday-${i}`, labelKey: "datagen.f.shootDay", en: `${day.day} ${day.scenes} @${day.locationEn} call ${day.callTime}`, ar: `${day.day} ${day.scenes} @${day.locationAr} حضور ${day.callTime}` });
          out.push({ key: `fcs-${i}`, labelKey: "datagen.f.callSheet", en: `${cs.callNo} ${cs.crew} @${cs.locationEn} ${cs.date}`, ar: `${cs.callNo} ${toArabicDigits(cs.crew)} @${cs.locationAr} ${toArabicDigits(cs.date)}` });
          out.push({ key: `floc-${i}`, labelKey: "datagen.f.locationPermit", en: `${loc.locationEn} ${loc.date} ${loc.feeEn}`, ar: `${loc.locationAr} ${toArabicDigits(loc.date)} ${loc.feeAr}` });
          out.push({ key: `fcast-${i}`, labelKey: "datagen.f.castingCall", en: `${cast.roleEn} ${cast.age} ${cast.payEn} ${cast.date}`, ar: `${cast.roleAr} ${toArabicDigits(cast.age)} ${cast.payAr} ${toArabicDigits(cast.date)}` });
          out.push({ key: `fext-${i}`, labelKey: "datagen.f.extraBooking", en: `${ext.scene} ${ext.count} @${ext.payEn}`, ar: `${ext.scene} ${toArabicDigits(ext.count)} @${ext.payAr}` });
          out.push({ key: `feq-${i}`, labelKey: "datagen.f.equipmentRental", en: `${eq.kit} ${eq.days} = ${eq.priceEn}`, ar: `${eq.kit} ${eq.days} = ${eq.priceAr}` });
          out.push({ key: `faer-${i}`, labelKey: "datagen.f.aerialUnit", en: `${aer.drone} ${aer.pilot.en} ${aer.permit} ${aer.feeEn}`, ar: `${aer.drone} ${aer.pilot.ar} ${aer.permit} ${aer.feeAr}` });
          out.push({ key: `fedit-${i}`, labelKey: "datagen.f.editSuite", en: `${edit.suite} ${edit.hours} — ${edit.editorEn}`, ar: `${edit.suite} ${toArabicDigits(edit.hours)} — ${edit.editorAr}` });
          out.push({ key: `fgrade-${i}`, labelKey: "datagen.f.colorGrade", en: grade.en, ar: grade.ar });
          out.push({ key: `fsub-${i}`, labelKey: "datagen.f.subtitleOrder", en: `${sub.minutes} ${sub.langs} = ${sub.priceEn} due ${sub.due}`, ar: `${toArabicDigits(sub.minutes)} ${sub.langs} = ${sub.priceAr} حتى ${toArabicDigits(sub.due)}` });
          out.push({ key: `fdub-${i}`, labelKey: "datagen.f.dubSession", en: `${dub.studio} ${dub.hours} — ${dub.directorEn}`, ar: `${dub.studio} ${dub.hours} — ${dub.directorAr}` });
          out.push({ key: `fkey-${i}`, labelKey: "datagen.f.keyArt", en: `${key.size} ${key.designerEn} (${key.rounds})`, ar: `${key.size} ${key.designerAr} (${key.rounds})` });
          out.push({ key: `ftr-${i}`, labelKey: "datagen.f.trailerCut", en: `${tr.cutdown} ${tr.duration} due ${tr.due}`, ar: `${tr.cutdown} ${tr.duration} حتى ${toArabicDigits(tr.due)}` });
          out.push({ key: `ffest-${i}`, labelKey: "datagen.f.festivalSubmission", en: `${fest.festivalEn} ${fest.feeEn} by ${fest.deadline} (${fest.status.en})`, ar: `${fest.festivalAr} ${fest.feeAr} بحلول ${toArabicDigits(fest.deadline)} (${fest.status.ar})` });
          out.push({ key: `fprem-${i}`, labelKey: "datagen.f.premiereInvite", en: `${prem.filmEn} @${prem.venueEn} ${prem.date} ${prem.seat}`, ar: `${prem.filmAr} @${prem.venueAr} ${toArabicDigits(prem.date)} ${prem.seat}` });
          out.push({ key: `fjunk-${i}`, labelKey: "datagen.f.pressJunket", en: `${junk.junket}: ${junk.outletEn} ${junk.slot}`, ar: `${junk.junket}: ${junk.outletAr} ${toArabicDigits(junk.slot)}` });
          out.push({ key: `fbo-${i}`, labelKey: "datagen.f.boxOffice", en: `${bo.weekend}: ${bo.admissions} → ${bo.grossEn}`, ar: `${toArabicDigits(bo.weekend)}: ${toArabicDigits(bo.admissions)} ← ${bo.grossAr}` });
          out.push({ key: `fdeal-${i}`, labelKey: "datagen.f.streamingDeal", en: `${deal.platformEn} ${deal.window} ${deal.feeEn}`, ar: `${deal.platformAr} ${deal.window} ${deal.feeAr}` });
          out.push({ key: `fwrap-${i}`, labelKey: "datagen.f.wrapParty", en: `${wrap.venueEn} ${wrap.date} (${wrap.guests})`, ar: `${wrap.venueAr} ${toArabicDigits(wrap.date)} (${toArabicDigits(wrap.guests)})` });
        }
      } else if (cat === "photography") {
        for (let i = 0; i < n; i++) {
          const sess = generatePhotoSession(countryObj);
          const stu = generatePhotoStudioRental(countryObj);
          const prn = generatePhotoPrints(countryObj);
          const alb = generatePhotoAlbum(countryObj);
          const aer = generatePhotoAerialPermit(countryObj);
          const booth = generatePhotoPassportBooth(countryObj);
          const prod = generatePhotoProductShoot(countryObj);
          const food = generatePhotoFoodShoot(countryObj);
          const re = generatePhotoRealEstateShoot(countryObj);
          const car = generatePhotoCarShoot(countryObj);
          const nb = generatePhotoNewbornShoot(countryObj);
          const grad = generatePhotoGraduationShoot(countryObj);
          const gal = generatePhotoSportsGallery();
          const exh = generatePhotoExhibitionPrint(countryObj);
          const vault = generatePhotoBackupVault();
          const cull = generatePhotoCulling();
          const ret = generatePhotoRetouchPack(countryObj);
          const ws = generatePhotoWorkshopSeat(countryObj);
          const rel = generatePhotoModelRelease(countryObj);
          const sun = generatePhotoSunsetSlot();
          out.push({ key: `psess-${i}`, labelKey: "datagen.f.photoSession", en: `${sess.typeEn} — ${sess.photographerEn} ${sess.duration} = ${sess.priceEn}`, ar: `${sess.typeAr} — ${sess.photographerAr} ${sess.duration} = ${sess.priceAr}` });
          out.push({ key: `pstu-${i}`, labelKey: "datagen.f.studioRental", en: `${stu.studio} ${stu.hours} = ${stu.priceEn} (${stu.backdrop.en})`, ar: `${stu.studio} ${stu.hours} = ${stu.priceAr} (${stu.backdrop.ar})` });
          out.push({ key: `pprn-${i}`, labelKey: "datagen.f.photoPrints", en: `${prn.size} ×${prn.qty} ${prn.finish.en} = ${prn.priceEn}`, ar: `${prn.size} ×${toArabicDigits(prn.qty)} ${prn.finish.ar} = ${prn.priceAr}` });
          out.push({ key: `palb-${i}`, labelKey: "datagen.f.photoAlbum", en: `${alb.pages} ${alb.cover.en} = ${alb.priceEn}`, ar: `${toArabicDigits(alb.pages)} ${alb.cover.ar} = ${alb.priceAr}` });
          out.push({ key: `paer-${i}`, labelKey: "datagen.f.aerialPermit", en: `${aer.areaEn} ${aer.date} ${aer.feeEn} (${aer.status.en})`, ar: `${aer.areaAr} ${toArabicDigits(aer.date)} ${aer.feeAr} (${aer.status.ar})` });
          out.push({ key: `pbooth-${i}`, labelKey: "datagen.f.passportBooth", en: `${booth.photos} = ${booth.priceEn} wait ${booth.waitMin}`, ar: `${booth.photos} = ${booth.priceAr} انتظار ${toArabicDigits(booth.waitMin)}` });
          out.push({ key: `pprod-${i}`, labelKey: "datagen.f.productShoot", en: `${prod.skus} → ${prod.shots} = ${prod.priceEn} (${prod.turnaround})`, ar: `${prod.skus} ← ${prod.shots} = ${prod.priceAr} (${prod.turnaround})` });
          out.push({ key: `pfood-${i}`, labelKey: "datagen.f.foodShoot", en: `${food.dishes} dishes + ${food.stylist.en} = ${food.priceEn}`, ar: `${toArabicDigits(food.dishes)} أطباق + ${food.stylist.ar} = ${food.priceAr}` });
          out.push({ key: `pre-${i}`, labelKey: "datagen.f.realEstateShoot", en: `${re.beds} ${re.drone.en} = ${re.priceEn} (${re.delivery})`, ar: `${re.beds} ${re.drone.ar} = ${re.priceAr} (${re.delivery})` });
          out.push({ key: `pcar-${i}`, labelKey: "datagen.f.carShoot", en: `${car.car} @${car.locationEn} ${car.goldenHour} = ${car.priceEn}`, ar: `${car.car} @${car.locationAr} ${car.goldenHour} = ${car.priceAr}` });
          out.push({ key: `pnb-${i}`, labelKey: "datagen.f.newbornShoot", en: `${nb.ageDays} ${nb.wraps} wraps = ${nb.priceEn}`, ar: `${toArabicDigits(nb.ageDays)} ${toArabicDigits(nb.wraps)} لفات = ${nb.priceAr}` });
          out.push({ key: `pgrad-${i}`, labelKey: "datagen.f.gradShoot", en: `${grad.gown} @${grad.campusEn} = ${grad.priceEn} + ${grad.prints}`, ar: `${grad.gown} @${grad.campusAr} = ${grad.priceAr} + ${toArabicDigits(grad.prints)}` });
          out.push({ key: `pgal-${i}`, labelKey: "datagen.f.sportsGallery", en: `${gal.match}: ${gal.shots} (${gal.delivery})`, ar: `${gal.match}: ${toArabicDigits(gal.shots)} (${gal.delivery})` });
          out.push({ key: `pexh-${i}`, labelKey: "datagen.f.exhibitionPrint", en: `${exh.print} ${exh.edition} = ${exh.priceEn}`, ar: `${exh.print} ${exh.edition} = ${exh.priceAr}` });
          out.push({ key: `pvault-${i}`, labelKey: "datagen.f.backupVault", en: `${vault.tb} ${vault.copies} (${vault.verified.en})`, ar: `${vault.tb} ${vault.copies} (${vault.verified.ar})` });
          out.push({ key: `pcull-${i}`, labelKey: "datagen.f.culling", en: `${cull.shots} → ${cull.keepers} (${cull.turnaround})`, ar: `${toArabicDigits(cull.shots)} ← ${toArabicDigits(cull.keepers)} (${cull.turnaround})` });
          out.push({ key: `pret-${i}`, labelKey: "datagen.f.retouchPack", en: `${ret.images} imgs ${ret.revisions} = ${ret.priceEn}`, ar: `${toArabicDigits(ret.images)} صور ${ret.revisions} = ${ret.priceAr}` });
          out.push({ key: `pws-${i}`, labelKey: "datagen.f.photoWorkshop", en: `${ws.topic} — ${ws.coachEn} ${ws.slot} = ${ws.priceEn}`, ar: `${ws.topic} — ${ws.coachAr} ${toArabicDigits(ws.slot)} = ${ws.priceAr}` });
          out.push({ key: `prel-${i}`, labelKey: "datagen.f.modelRelease", en: `${rel.modelEn} ${rel.usage.en} ${rel.feeEn} (${rel.signed.en})`, ar: `${rel.modelAr} ${rel.usage.ar} ${rel.feeAr} (${rel.signed.ar})` });
          out.push({ key: `psun-${i}`, labelKey: "datagen.f.sunsetSlot", en: `${sun.locationEn} ${sun.goldenHour} (${sun.crowd.en})`, ar: `${sun.locationAr} ${sun.goldenHour} (${sun.crowd.ar})` });
        }
      } else if (cat === "publishing") {
        for (let i = 0; i < n; i++) {
          const ms = generatePublishManuscript();
          const isbn = generatePublishIsbnRequest();
          const run = generatePublishPrintRun(countryObj);
          const roy = generatePublishRoyalty(countryObj);
          const ed = generatePublishEditingRound();
          const cov = generatePublishCoverBrief();
          const ch = generatePublishChapter();
          const tr = generatePublishTranslationRights(countryObj);
          const ev = generatePublishLaunchEvent();
          const rank = generatePublishBestsellerRank();
          const quote = generatePublishReviewQuote();
          const lib = generatePublishLibraryOrder();
          const eb = generatePublishEbookPrice(countryObj);
          const ab = generatePublishAudiobook();
          const rep = generatePublishReprint();
          const ret = generatePublishReturns(countryObj);
          const fair = generatePublishFairSlot();
          const sch = generatePublishSchoolAdoption();
          const dmca = generatePublishPiracyTakedown();
          const tour = generatePublishAuthorTour();
          out.push({ key: `pms-${i}`, labelKey: "datagen.f.manuscript", en: `${ms.titleEn} — ${ms.authorEn} ${ms.words} (${ms.status.en})`, ar: `${ms.titleAr} — ${ms.authorAr} ${toArabicDigits(ms.words)} (${ms.status.ar})` });
          out.push({ key: `pisbn-${i}`, labelKey: "datagen.f.isbnRequest", en: `${isbn.titleEn} ${isbn.isbn} @${isbn.publisherEn} (${isbn.status.en})`, ar: `${isbn.titleAr} ${isbn.isbn} @${isbn.publisherAr} (${isbn.status.ar})` });
          out.push({ key: `prun-${i}`, labelKey: "datagen.f.printRun", en: `${run.copies} @${run.printerEn} ${run.costEn} ETA ${run.eta}`, ar: `${toArabicDigits(run.copies)} @${run.printerAr} ${run.costAr} الوصول ${toArabicDigits(run.eta)}` });
          out.push({ key: `proy-${i}`, labelKey: "datagen.f.royaltyStatement", en: `${roy.rate} × ${roy.copiesSold} = ${roy.payoutEn}`, ar: `${toArabicDigits(roy.rate)} × ${toArabicDigits(roy.copiesSold)} = ${roy.payoutAr}` });
          out.push({ key: `ped-${i}`, labelKey: "datagen.f.editingRound", en: `${ed.round} ${ed.editorEn} due ${ed.due} (${ed.status.en})`, ar: `${ed.round} ${ed.editorAr} حتى ${toArabicDigits(ed.due)} (${ed.status.ar})` });
          out.push({ key: `pcov-${i}`, labelKey: "datagen.f.coverBrief", en: `${cov.conceptEn} — ${cov.designerEn} ${cov.due}`, ar: `${cov.conceptAr} — ${cov.designerAr} ${toArabicDigits(cov.due)}` });
          out.push({ key: `pch-${i}`, labelKey: "datagen.f.chapter", en: `${ch.no}: ${ch.titleEn} (${ch.words})`, ar: `${ch.no}: ${ch.titleAr} (${toArabicDigits(ch.words)})` });
          out.push({ key: `ptr-${i}`, labelKey: "datagen.f.translationRights", en: `${tr.lang.en} @${tr.publisherEn} adv ${tr.advanceEn}`, ar: `${tr.lang.ar} @${tr.publisherAr} مقدم ${tr.advanceAr}` });
          out.push({ key: `pev-${i}`, labelKey: "datagen.f.launchEvent", en: `${ev.venueEn} ${ev.date} (${ev.guests})`, ar: `${ev.venueAr} ${toArabicDigits(ev.date)} (${toArabicDigits(ev.guests)})` });
          out.push({ key: `prank-${i}`, labelKey: "datagen.f.bestsellerRank", en: `${rank.list} ${rank.rank} (${rank.weeks})`, ar: `${rank.list} ${rank.rank} (${toArabicDigits(rank.weeks)})` });
          out.push({ key: `pquote-${i}`, labelKey: "datagen.f.reviewQuote", en: quote.en, ar: quote.ar });
          out.push({ key: `plib-${i}`, labelKey: "datagen.f.libraryOrder", en: `${lib.copies} @${lib.libraryEn} ${lib.discount} off`, ar: `${toArabicDigits(lib.copies)} @${lib.libraryAr} خصم ${toArabicDigits(lib.discount)}` });
          out.push({ key: `peb-${i}`, labelKey: "datagen.f.ebookPrice", en: `${eb.listEn} → ${eb.saleEn}`, ar: `${eb.listAr} ← ${eb.saleAr}` });
          out.push({ key: `pab-${i}`, labelKey: "datagen.f.audiobook", en: `${ab.narratorEn} ${ab.hours} @${ab.studio}`, ar: `${ab.narratorAr} ${ab.hours} @${ab.studio}` });
          out.push({ key: `prep-${i}`, labelKey: "datagen.f.reprint", en: `${rep.edition} ${rep.fixes} ×${rep.qty}`, ar: `${rep.edition} ${toArabicDigits(rep.fixes)} ×${toArabicDigits(rep.qty)}` });
          out.push({ key: `pret-${i}`, labelKey: "datagen.f.bookReturns", en: `${ret.copies} ${ret.reason.en} credit ${ret.creditEn}`, ar: `${toArabicDigits(ret.copies)} ${ret.reason.ar} دائن ${ret.creditAr}` });
          out.push({ key: `pfair-${i}`, labelKey: "datagen.f.fairSlot", en: `${fair.fairEn} ${fair.booth} ${fair.dates}`, ar: `${fair.fairAr} ${fair.booth} ${toArabicDigits(fair.dates)}` });
          out.push({ key: `psch-${i}`, labelKey: "datagen.f.schoolAdoption", en: `${sch.title} ${sch.schools} ×${sch.copies}`, ar: `${sch.title} ${toArabicDigits(sch.schools)} ×${toArabicDigits(sch.copies)}` });
          out.push({ key: `pdmca-${i}`, labelKey: "datagen.f.piracyTakedown", en: `${dmca.link} @${dmca.host.en} (${dmca.status.en})`, ar: `${dmca.link} @${dmca.host.ar} (${dmca.status.ar})` });
          out.push({ key: `ptour-${i}`, labelKey: "datagen.f.authorTour", en: `${tour.cities} ${tour.dates} (${tour.escort.en})`, ar: `${tour.cities} ${toArabicDigits(tour.dates)} (${tour.escort.ar})` });
        }
      } else if (cat === "marketing") {
        for (let i = 0; i < n; i++) {
          const camp = generateMarketingCampaign(countryObj);
          const brief = generateMarketingBrief();
          const persona = generateMarketingPersona();
          const cal = generateMarketingContentCalendar();
          const kw = generateMarketingSeoKeyword();
          const adg = generateMarketingAdGroup(countryObj);
          const drip = generateMarketingEmailDrip();
          const ab = generateMarketingLandingTest();
          const inf = generateMarketingInfluencerDeal(countryObj);
          const blast = generateMarketingPromoBlast();
          const web = generateMarketingWebinar();
          const surv = generateMarketingSurveyBlast();
          const fg = generateMarketingFocusGroup();
          const bb = generateMarketingBillboard(countryObj);
          const radio = generateMarketingRadioSpot(countryObj);
          const sms = generateMarketingSmsBlast(countryObj);
          const ref = generateMarketingReferralProgram(countryObj);
          const audit = generateMarketingBrandAudit();
          const watch = generateMarketingCompetitorWatch();
          const rep = generateMarketingMonthlyReport(countryObj);
          out.push({ key: `mcamp-${i}`, labelKey: "datagen.f.campaign", en: `${camp.nameEn} [${camp.channel.en}] ${camp.budgetEn} ${camp.dates}`, ar: `${camp.nameAr} [${camp.channel.ar}] ${camp.budgetAr} ${toArabicDigits(camp.dates)}` });
          out.push({ key: `mbrief-${i}`, labelKey: "datagen.f.creativeBrief", en: `${brief.objective.en} / ${brief.audience} / ${brief.kpi.en}`, ar: `${brief.objective.ar} / ${brief.audience} / ${brief.kpi.ar}` });
          out.push({ key: `mpers-${i}`, labelKey: "datagen.f.persona", en: `${persona.nameEn} ${persona.age} — ${persona.pain.en} via ${persona.channel.en}`, ar: `${persona.nameAr} ${toArabicDigits(persona.age)} — ${persona.pain.ar} عبر ${persona.channel.ar}` });
          out.push({ key: `mcal-${i}`, labelKey: "datagen.f.contentCalendar", en: `${cal.week}: ${cal.posts} (${cal.themes.en})`, ar: `${cal.week}: ${toArabicDigits(cal.posts)} (${cal.themes.ar})` });
          out.push({ key: `mkw-${i}`, labelKey: "datagen.f.seoKeyword", en: `${kw.keyword} ${kw.volume} KD ${kw.difficulty}`, ar: `${kw.keyword} ${toArabicDigits(kw.volume)} صعوبة ${toArabicDigits(kw.difficulty)}` });
          out.push({ key: `madg-${i}`, labelKey: "datagen.f.adGroup", en: `${adg.adgroup} ${adg.cpcEn} CTR ${adg.ctr}`, ar: `${adg.adgroup} ${adg.cpcAr} نسبة ${toArabicDigits(adg.ctr)}` });
          out.push({ key: `mdrip-${i}`, labelKey: "datagen.f.emailDrip", en: `${drip.step}: ${drip.subject.en} (${drip.openRate} open)`, ar: `${drip.step}: ${drip.subject.ar} (${toArabicDigits(drip.openRate)} فتح)` });
          out.push({ key: `mab-${i}`, labelKey: "datagen.f.landingTest", en: `${ab.variant} ${ab.convRate} (${ab.winner.en})`, ar: `${ab.variant} ${toArabicDigits(ab.convRate)} (${ab.winner.ar})` });
          out.push({ key: `minf-${i}`, labelKey: "datagen.f.influencerDeal", en: `${inf.handle} ${inf.followers} ${inf.feeEn} (${inf.deliverable.en})`, ar: `${inf.handle} ${toArabicDigits(inf.followers)} ${inf.feeAr} (${inf.deliverable.ar})` });
          out.push({ key: `mblast-${i}`, labelKey: "datagen.f.promoBlast", en: `${blast.code} ${blast.discount} till ${blast.ends}`, ar: `${blast.code} ${toArabicDigits(blast.discount)} حتى ${toArabicDigits(blast.ends)}` });
          out.push({ key: `mweb-${i}`, labelKey: "datagen.f.webinar", en: `${web.titleEn} ${web.date} (${web.registrants} reg)`, ar: `${web.titleAr} ${toArabicDigits(web.date)} (${toArabicDigits(web.registrants)} مسجل)` });
          out.push({ key: `msurv-${i}`, labelKey: "datagen.f.surveyBlast", en: `${surv.responses} resp. ${surv.incentive.en} by ${surv.closeDate}`, ar: `${toArabicDigits(surv.responses)} رد. ${surv.incentive.ar} بحلول ${toArabicDigits(surv.closeDate)}` });
          out.push({ key: `mfg-${i}`, labelKey: "datagen.f.focusGroup", en: `${fg.segment} @${fg.venueEn} ${fg.date} ${fg.incentiveEn}`, ar: `${fg.segment} @${fg.venueAr} ${toArabicDigits(fg.date)} ${fg.incentiveAr}` });
          out.push({ key: `mbb-${i}`, labelKey: "datagen.f.billboard", en: `${bb.locationEn} ${bb.weeks} ${bb.priceEn} (${bb.impressions} imp)`, ar: `${bb.locationAr} ${bb.weeks} ${bb.priceAr} (${toArabicDigits(bb.impressions)} ظهور)` });
          out.push({ key: `mradio-${i}`, labelKey: "datagen.f.radioSpot", en: `${radio.station} ${radio.secs}×${radio.plays} = ${radio.priceEn}`, ar: `${radio.station} ${radio.secs}×${toArabicDigits(radio.plays)} = ${radio.priceAr}` });
          out.push({ key: `msms-${i}`, labelKey: "datagen.f.smsBlast", en: `${sms.segments} segs ${sms.chars}ch = ${sms.costEn} ETA ${sms.eta}`, ar: `${toArabicDigits(sms.segments)} شريحة ${sms.chars}حرف = ${sms.costAr} الوصول ${toArabicDigits(sms.eta)}` });
          out.push({ key: `mref-${i}`, labelKey: "datagen.f.referralProgram", en: `${ref.rewardEn}/${ref.threshold} → ${ref.payout.en}`, ar: `${ref.rewardAr}/${ref.threshold} ← ${ref.payout.ar}` });
          out.push({ key: `maudit-${i}`, labelKey: "datagen.f.brandAudit", en: `${audit.score} — ${audit.gaps} (${audit.priority.en})`, ar: `${toArabicDigits(audit.score)} — ${toArabicDigits(audit.gaps)} (${audit.priority.ar})` });
          out.push({ key: `mwatch-${i}`, labelKey: "datagen.f.competitorWatch", en: `${watch.brand}: ${watch.move.en} (${watch.impact.en})`, ar: `${watch.brand}: ${watch.move.ar} (${watch.impact.ar})` });
          out.push({ key: `mrep-${i}`, labelKey: "datagen.f.monthlyReport", en: `${rep.spendEn} → ${rep.leads} leads ROAS ${rep.roas}`, ar: `${rep.spendAr} ← ${toArabicDigits(rep.leads)} عميل ROAS ${toArabicDigits(rep.roas)}` });
        }
      } else if (cat === "support") {
        for (let i = 0; i < n; i++) {
          const tix = generateSupportTicket();
          const sla = generateSupportSlaClock();
          const csat = generateSupportCsat();
          const esc = generateSupportEscalation();
          const macro = generateSupportMacroReply();
          const kb = generateSupportKnowledgeArticle();
          const chat = generateSupportLiveChat();
          const cb = generateSupportCallback();
          const ref = generateSupportRefundApproval(countryObj);
          const war = generateSupportWarrantyCheck();
          const rma = generateSupportRmaLabel();
          const out2 = generateSupportOutageNotice();
          const upd = generateSupportStatusUpdate();
          const churn = generateSupportChurnRisk();
          const qa = generateSupportQaReview();
          const coach = generateSupportCoachingTip();
          const ah = generateSupportAfterHours();
          const lang = generateSupportLanguageLine();
          const vip = generateSupportVipQueue();
          const surv = generateSupportClosureSurvey();
          out.push({ key: `stix-${i}`, labelKey: "datagen.f.supportTicket", en: `${tix.id} ${tix.channel.en} ${tix.priority.en} (${tix.status.en})`, ar: `${tix.id} ${tix.channel.ar} ${tix.priority.ar} (${tix.status.ar})` });
          out.push({ key: `ssla-${i}`, labelKey: "datagen.f.slaClock", en: `Breach in ${sla.breachIn} [${sla.policy}] ${sla.status.en}`, ar: `الخرق خلال ${toArabicDigits(sla.breachIn)} [${sla.policy}] ${sla.status.ar}` });
          out.push({ key: `scsat-${i}`, labelKey: "datagen.f.csatScore", en: `${csat.score} "${csat.comment.en}" — ${csat.agentEn}`, ar: `${toArabicDigits(csat.score)} "${csat.comment.ar}" — ${csat.agentAr}` });
          out.push({ key: `sesc-${i}`, labelKey: "datagen.f.escalation", en: `${esc.ticket} ${esc.from}→${esc.to} (${esc.reason.en})`, ar: `${esc.ticket} ${esc.from}←${esc.to} (${esc.reason.ar})` });
          out.push({ key: `smacro-${i}`, labelKey: "datagen.f.macroReply", en: macro.en, ar: macro.ar });
          out.push({ key: `skb-${i}`, labelKey: "datagen.f.knowledgeArticle", en: `${kb.titleEn} ${kb.views} views ${kb.helpfulPct} helpful`, ar: `${kb.titleAr} ${toArabicDigits(kb.views)} مشاهدة ${toArabicDigits(kb.helpfulPct)} مفيد` });
          out.push({ key: `schat-${i}`, labelKey: "datagen.f.liveChat", en: `${chat.queue} wait ${chat.waitMin} — ${chat.agentEn}`, ar: `${toArabicDigits(chat.queue)} انتظار ${toArabicDigits(chat.waitMin)} — ${chat.agentAr}` });
          out.push({ key: `scb-${i}`, labelKey: "datagen.f.callback", en: `${cb.ticket} ${cb.number} ${cb.slot} (${cb.status.en})`, ar: `${cb.ticket} ${toArabicDigits(cb.number)} ${toArabicDigits(cb.slot)} (${cb.status.ar})` });
          out.push({ key: `sref-${i}`, labelKey: "datagen.f.refundApproval", en: `${ref.ticket} ${ref.amountEn} by ${ref.approverEn} (${ref.status.en})`, ar: `${ref.ticket} ${ref.amountAr} بواسطة ${ref.approverAr} (${ref.status.ar})` });
          out.push({ key: `swar-${i}`, labelKey: "datagen.f.warrantyCheck", en: `${war.serial} till ${war.validTill} (${war.coverage.en})`, ar: `${war.serial} حتى ${toArabicDigits(war.validTill)} (${war.coverage.ar})` });
          out.push({ key: `srma-${i}`, labelKey: "datagen.f.rmaLabel", en: `${rma.rma} via ${rma.courierEn} ETA ${rma.eta}`, ar: `${rma.rma} عبر ${rma.courierAr} الوصول ${toArabicDigits(rma.eta)}` });
          out.push({ key: `sout-${i}`, labelKey: "datagen.f.outageNotice", en: out2.en, ar: out2.ar });
          out.push({ key: `supd-${i}`, labelKey: "datagen.f.statusUpdate", en: `${upd.ticket} ${upd.ageHrs} — ${upd.update.en}`, ar: `${upd.ticket} ${toArabicDigits(upd.ageHrs)} — ${upd.update.ar}` });
          out.push({ key: `schurn-${i}`, labelKey: "datagen.f.churnRisk", en: `${churn.account} ${churn.health.en} → ${churn.action.en}`, ar: `${churn.account} ${churn.health.ar} ← ${churn.action.ar}` });
          out.push({ key: `sqa-${i}`, labelKey: "datagen.f.qaReview", en: `${qa.ticket} ${qa.score} — ${qa.feedback.en}`, ar: `${qa.ticket} ${toArabicDigits(qa.score)} — ${qa.feedback.ar}` });
          out.push({ key: `scoach-${i}`, labelKey: "datagen.f.coachingTip", en: coach.en, ar: coach.ar });
          out.push({ key: `sah-${i}`, labelKey: "datagen.f.afterHours", en: ah.en, ar: ah.ar });
          out.push({ key: `slang-${i}`, labelKey: "datagen.f.languageLine", en: `${lang.lang.en} wait ${lang.waitMin} (${lang.interpreter})`, ar: `${lang.lang.ar} انتظار ${toArabicDigits(lang.waitMin)} (${lang.interpreter})` });
          out.push({ key: `svip-${i}`, labelKey: "datagen.f.vipQueue", en: `${vip.tier} SLA ${vip.sla} — ${vip.agentEn}`, ar: `${vip.tier} اتفاقية ${vip.sla} — ${vip.agentAr}` });
          out.push({ key: `ssurv-${i}`, labelKey: "datagen.f.closureSurvey", en: `${surv.ticket} ${surv.rating} "${surv.comment.en}"`, ar: `${surv.ticket} ${toArabicDigits(surv.rating)} "${surv.comment.ar}"` });
        }
      } else if (cat === "crypto") {
        for (let i = 0; i < n; i++) {
          const w = generateCryptoWallet();
          const qr = generateCryptoAddressQr();
          const gas = generateCryptoGasQuote();
          const sw = generateCryptoSwapQuote();
          const br = generateCryptoBridgeTransfer();
          const st = generateCryptoStakingPosition();
          const air = generateCryptoAirdrop();
          const nft = generateCryptoNftMint();
          const list = generateCryptoNftListing();
          const kyc = generateCryptoKycTier();
          const dep = generateCryptoDepositTag();
          const wd = generateCryptoWithdrawal();
          const led = generateCryptoLedgerBackup();
          const hw = generateCryptoHardwareWallet();
          const dap = generateCryptoDappConnection();
          const allow = generateCryptoAllowanceRevoke();
          const tax = generateCryptoTaxLot(countryObj);
          const scam = generateCryptoScamFlag();
          const faucet = generateCryptoTestnetFaucet();
          const node = generateCryptoNodeStatus();
          out.push({ key: `cwal-${i}`, labelKey: "datagen.f.cryptoWallet", en: `${w.address.slice(0, 10)}… ${w.chain} ${w.balance}`, ar: `${w.address.slice(0, 10)}… ${w.chain} ${w.balance}` });
          out.push({ key: `cqr-${i}`, labelKey: "datagen.f.addressQr", en: `${qr.address.slice(0, 10)}… ${qr.qr} (${qr.chain})`, ar: `${qr.address.slice(0, 10)}… ${qr.qr} (${qr.chain})` });
          out.push({ key: `cgas-${i}`, labelKey: "datagen.f.gasQuote", en: `${gas.chain} ${gas.gwei} ≈ ${gas.feeEn}`, ar: `${gas.chain} ${toArabicDigits(gas.gwei)} ≈ ${gas.feeAr}` });
          out.push({ key: `cswap-${i}`, labelKey: "datagen.f.swapQuote", en: `${sw.pair} @${sw.rate} slip ${sw.slippage} ETA ${sw.eta}`, ar: `${sw.pair} @${sw.rate} انزلاق ${toArabicDigits(sw.slippage)} الوصول ${toArabicDigits(sw.eta)}` });
          out.push({ key: `cbr-${i}`, labelKey: "datagen.f.bridgeTransfer", en: `${br.from}→${br.to} ${br.amount} ETA ${br.eta} (${br.status.en})`, ar: `${br.from}←${br.to} ${br.amount} الوصول ${toArabicDigits(br.eta)} (${br.status.ar})` });
          out.push({ key: `cstake-${i}`, labelKey: "datagen.f.stakingPosition", en: `${st.asset} ${st.apy} ${st.rewardsEn} lock ${st.lock}`, ar: `${st.asset} ${toArabicDigits(st.apy)} ${st.rewardsAr} قفل ${st.lock}` });
          out.push({ key: `cair-${i}`, labelKey: "datagen.f.airdrop", en: `${air.token} ${air.amount} (${air.eligible.en}) claim by ${air.claimBy}`, ar: `${air.token} ${toArabicDigits(air.amount)} (${air.eligible.ar}) استلم بحلول ${toArabicDigits(air.claimBy)}` });
          out.push({ key: `cnft-${i}`, labelKey: "datagen.f.nftMint", en: `${nft.collection} ${nft.tokenId} ${nft.priceEn} roy ${nft.royalty}`, ar: `${nft.collection} ${nft.tokenId} ${nft.priceAr} حقوق ${toArabicDigits(nft.royalty)}` });
          out.push({ key: `clist-${i}`, labelKey: "datagen.f.nftListing", en: `${list.marketplace} floor ${list.floorEn} last ${list.lastSaleEn}`, ar: `${list.marketplace} أدنى ${list.floorAr} آخر ${list.lastSaleAr}` });
          out.push({ key: `ckyc-${i}`, labelKey: "datagen.f.kycTier", en: `${kyc.tier} ${kyc.limitEn} (${kyc.status.en})`, ar: `${kyc.tier} ${kyc.limitAr} (${kyc.status.ar})` });
          out.push({ key: `cdep-${i}`, labelKey: "datagen.f.depositTag", en: `Tag ${dep.tag} memo ${dep.memo} (${dep.verified.en})`, ar: `وسم ${toArabicDigits(dep.tag)} مذكرة ${dep.memo} (${dep.verified.ar})` });
          out.push({ key: `cwd-${i}`, labelKey: "datagen.f.withdrawal", en: `${wd.txid.slice(0, 10)}… ${wd.amount} fee ${wd.networkFee} ETA ${wd.eta} (${wd.status.en})`, ar: `${wd.txid.slice(0, 10)}… ${wd.amount} رسوم ${wd.networkFee} الوصول ${toArabicDigits(wd.eta)} (${wd.status.ar})` });
          out.push({ key: `cled-${i}`, labelKey: "datagen.f.ledgerBackup", en: `${led.words} (${led.verified.en}) ${led.storedAt.en}`, ar: `${led.words} (${led.verified.ar}) ${led.storedAt.ar}` });
          out.push({ key: `chw-${i}`, labelKey: "datagen.f.hardwareWallet", en: `${hw.model} ${hw.firmware} (${hw.status.en})`, ar: `${hw.model} ${hw.firmware} (${hw.status.ar})` });
          out.push({ key: `cdap-${i}`, labelKey: "datagen.f.dappConnection", en: `${dap.dapp} @${dap.chain} (${dap.permissions.en})`, ar: `${dap.dapp} @${dap.chain} (${dap.permissions.ar})` });
          out.push({ key: `callow-${i}`, labelKey: "datagen.f.allowanceRevoke", en: `${allow.spender.slice(0, 10)}… ${allow.token} (${allow.status.en})`, ar: `${allow.spender.slice(0, 10)}… ${allow.token} (${allow.status.ar})` });
          out.push({ key: `ctax-${i}`, labelKey: "datagen.f.taxLot", en: `${tax.qty} cost ${tax.costBasisEn} → ${tax.proceedsEn}`, ar: `${tax.qty} تكلفة ${tax.costBasisAr} ← ${tax.proceedsAr}` });
          out.push({ key: `cscam-${i}`, labelKey: "datagen.f.scamFlag", en: scam.en, ar: scam.ar });
          out.push({ key: `cfaucet-${i}`, labelKey: "datagen.f.testnetFaucet", en: `${faucet.chain} ${faucet.amount} ${faucet.txid.slice(0, 10)}… (${faucet.cooldown})`, ar: `${faucet.chain} ${faucet.amount} ${faucet.txid.slice(0, 10)}… (${faucet.cooldown})` });
          out.push({ key: `cnode-${i}`, labelKey: "datagen.f.nodeStatus", en: `${node.client} ${node.peers} peers ${node.syncPct} (${node.status.en})`, ar: `${node.client} ${toArabicDigits(node.peers)} نظير ${toArabicDigits(node.syncPct)} (${node.status.ar})` });
        }
      } else if (cat === "recipes") {
        for (let i = 0; i < n; i++) {
          const card = generateRecipeCard();
          const ing = generateRecipeIngredients();
          const step = generateRecipeStep();
          const scal = generateRecipeServingCalc();
          const nut = generateRecipeNutritionPerServing();
          const sub = generateRecipeSubstitution();
          const shop = generateRecipeShoppingList();
          const eq = generateRecipeEquipment();
          const spice = generateRecipeSpiceMix();
          const left = generateRecipeLeftoverPlan();
          const label = generateRecipeFreezerLabel();
          const kid = generateRecipeKidFriendly();
          const air = generateRecipeAirFryerConvert();
          const pc = generateRecipePressureCook();
          const taste = generateRecipeTasteCheck();
          const plate = generateRecipePlating();
          const tea = generateRecipeTeaPairing();
          const ram = generateRecipeRamadanPrep();
          const fix = generateRecipeFailFix();
          const rate = generateRecipeRatingCard();
          out.push({ key: `rcard-${i}`, labelKey: "datagen.f.recipeCard", en: `${card.titleEn} (${card.cuisineEn}) ${card.servings} servings ${card.timeMin}`, ar: `${card.titleAr} (${card.cuisineAr}) ${toArabicDigits(card.servings)} حصص ${toArabicDigits(card.timeMin)}` });
          out.push({ key: `ring-${i}`, labelKey: "datagen.f.recipeIngredient", en: `${ing.mainEn} ×${ing.qty} ${ing.unit}`, ar: `${ing.mainAr} ×${toArabicDigits(ing.qty)} ${ing.unit}` });
          out.push({ key: `rstep-${i}`, labelKey: "datagen.f.recipeStep", en: `${step.no}: ${step.textEn} [${step.timer}]`, ar: `${step.no}: ${step.textAr} [${toArabicDigits(step.timer)}]` });
          out.push({ key: `rscal-${i}`, labelKey: "datagen.f.servingCalc", en: `${scal.servings} @${scal.perPerson} → ${scal.scaledEn}`, ar: `${toArabicDigits(scal.servings)} @${toArabicDigits(scal.perPerson)} ← ${scal.scaledAr}` });
          out.push({ key: `rnut-${i}`, labelKey: "datagen.f.nutritionServing", en: `${nut.kcal}, ${nut.protein}, ${nut.carbs}`, ar: `${toArabicDigits(nut.kcal)}، ${toArabicDigits(nut.protein)}، ${toArabicDigits(nut.carbs)}` });
          out.push({ key: `rsub-${i}`, labelKey: "datagen.f.substitution", en: sub.en, ar: sub.ar });
          out.push({ key: `rshop-${i}`, labelKey: "datagen.f.recipeShopping", en: `${shop.items} @${shop.storeEn} ≈ ${shop.estEn}`, ar: `${toArabicDigits(shop.items)} @${shop.storeAr} ≈ ${shop.estAr}` });
          out.push({ key: `req-${i}`, labelKey: "datagen.f.recipeEquipment", en: eq.en, ar: eq.ar });
          out.push({ key: `rspice-${i}`, labelKey: "datagen.f.spiceMix", en: `${spice.mixEn} ${spice.ratio}`, ar: `${spice.mixAr} ${spice.ratio}` });
          out.push({ key: `rleft-${i}`, labelKey: "datagen.f.leftoverPlan", en: left.en, ar: left.ar });
          out.push({ key: `rlabel-${i}`, labelKey: "datagen.f.freezerLabel", en: `${label.dish} ${label.date} use by ${label.useBy}`, ar: `${label.dish} ${toArabicDigits(label.date)} تستخدم بحلول ${toArabicDigits(label.useBy)}` });
          out.push({ key: `rkid-${i}`, labelKey: "datagen.f.kidFriendly", en: kid.en, ar: kid.ar });
          out.push({ key: `rair-${i}`, labelKey: "datagen.f.airFryerConvert", en: air.en, ar: air.ar });
          out.push({ key: `rpc-${i}`, labelKey: "datagen.f.pressureCook", en: pc.en, ar: pc.ar });
          out.push({ key: `rtaste-${i}`, labelKey: "datagen.f.tasteCheck", en: taste.en, ar: taste.ar });
          out.push({ key: `rplate-${i}`, labelKey: "datagen.f.plating", en: plate.en, ar: plate.ar });
          out.push({ key: `rtea-${i}`, labelKey: "datagen.f.teaPairing", en: tea.en, ar: tea.ar });
          out.push({ key: `rram-${i}`, labelKey: "datagen.f.ramadanPrep", en: ram.en, ar: ram.ar });
          out.push({ key: `rfix-${i}`, labelKey: "datagen.f.failFix", en: fix.en, ar: fix.ar });
          out.push({ key: `rrate-${i}`, labelKey: "datagen.f.recipeRating", en: `${rate.stars} — ${rate.review.en}`, ar: `${rate.stars} — ${rate.review.ar}` });
        }
      } else if (cat === "auctions") {
        for (let i = 0; i < n; i++) {
          const lot = generateAuctionLot();
          const pad = generateAuctionPaddle();
          const res = generateAuctionReserve();
          const bid = generateAuctionBid();
          const ham = generateAuctionHammer();
          const proxy = generateAuctionProxyBid();
          const cat2 = generateAuctionCatalogue();
          const cond = generateAuctionConditionReport();
          const phone = generateAuctionPhoneBid();
          const online = generateAuctionOnlineBid();
          const inv = generateAuctionInvoice2(countryObj);
          const pay = generateAuctionPaymentDeadline();
          const ship = generateAuctionShippingQuote(countryObj);
          const ns = generateAuctionNoSale();
          const wd = generateAuctionWithdrawal();
          const appr = generateAuctionBidderApproval();
          const chat = generateAuctionLiveChat();
          const sheet = generateAuctionResultSheet();
          const after = generateAuctionAfterSaleOffer(countryObj);
          const col = generateAuctionCollectionSlip();
          out.push({ key: `alot-${i}`, labelKey: "datagen.f.auctionLot", en: `${lot.lot}: ${lot.titleEn} est ${lot.estimateEn}`, ar: `${lot.lot}: ${lot.titleAr} تقدير ${lot.estimateAr}` });
          out.push({ key: `apad-${i}`, labelKey: "datagen.f.bidderPaddle", en: `${pad.paddle} ${pad.bidderEn} (${pad.approved.en})`, ar: `${pad.paddle} ${pad.bidderAr} (${pad.approved.ar})` });
          out.push({ key: `ares-${i}`, labelKey: "datagen.f.reservePrice", en: `${res.reserveEn} (${res.status.en})`, ar: `${res.reserveAr} (${res.status.ar})` });
          out.push({ key: `abid-${i}`, labelKey: "datagen.f.liveBid", en: `${bid.lot} ${bid.amountEn} ${bid.increment} ${bid.timeLeft} left`, ar: `${bid.lot} ${bid.amountAr} ${bid.increment} بقي ${toArabicDigits(bid.timeLeft)}` });
          out.push({ key: `aham-${i}`, labelKey: "datagen.f.hammerPrice", en: `${ham.lot} hammer ${ham.hammerEn} = ${ham.totalEn}`, ar: `${ham.lot} مطرقة ${ham.hammerAr} = ${ham.totalAr}` });
          out.push({ key: `aproxy-${i}`, labelKey: "datagen.f.proxyBid", en: `${proxy.maxEn} (${proxy.status.en})`, ar: `${proxy.maxAr} (${proxy.status.ar})` });
          out.push({ key: `acat-${i}`, labelKey: "datagen.f.auctionCatalogue", en: `${cat2.sale}: ${cat2.lots} lots, viewing ${cat2.viewing}`, ar: `${cat2.sale}: ${toArabicDigits(cat2.lots)} لوطًا، معاينة ${toArabicDigits(cat2.viewing)}` });
          out.push({ key: `acond-${i}`, labelKey: "datagen.f.conditionReport", en: `${cond.lot} ${cond.grade.en} — ${cond.notes.en}`, ar: `${cond.lot} ${cond.grade.ar} — ${cond.notes.ar}` });
          out.push({ key: `aphone-${i}`, labelKey: "datagen.f.phoneBid", en: `${phone.desk} ${phone.lot} (${phone.status.en})`, ar: `${phone.desk} ${phone.lot} (${phone.status.ar})` });
          out.push({ key: `aonline-${i}`, labelKey: "datagen.f.onlineBid", en: `${online.user} ${online.lot} max ${online.maxEn}`, ar: `${online.user} ${online.lot} حد ${online.maxAr}` });
          out.push({ key: `ainv-${i}`, labelKey: "datagen.f.auctionInvoice", en: `${inv.inv}: hammer ${inv.hammerEn} + fees ${inv.feesEn} = ${inv.totalEn}`, ar: `${inv.inv}: مطرقة ${inv.hammerAr} + رسوم ${inv.feesAr} = ${inv.totalAr}` });
          out.push({ key: `apay-${i}`, labelKey: "datagen.f.paymentDeadline", en: pay.en, ar: pay.ar });
          out.push({ key: `aship-${i}`, labelKey: "datagen.f.auctionShipping", en: `${ship.lot} ${ship.method.en} ${ship.priceEn} ETA ${ship.eta}`, ar: `${ship.lot} ${ship.method.ar} ${ship.priceAr} الوصول ${toArabicDigits(ship.eta)}` });
          out.push({ key: `ans-${i}`, labelKey: "datagen.f.noSale", en: ns.en, ar: ns.ar });
          out.push({ key: `awd-${i}`, labelKey: "datagen.f.lotWithdrawal", en: `${wd.lot} ${wd.reason.en} fee ${wd.feeEn}`, ar: `${wd.lot} ${wd.reason.ar} رسم ${wd.feeAr}` });
          out.push({ key: `aappr-${i}`, labelKey: "datagen.f.bidderApproval", en: `${appr.paddle} ${appr.limitEn} (${appr.status.en})`, ar: `${appr.paddle} ${appr.limitAr} (${appr.status.ar})` });
          out.push({ key: `achat-${i}`, labelKey: "datagen.f.auctionChat", en: chat.en, ar: chat.ar });
          out.push({ key: `asheet-${i}`, labelKey: "datagen.f.resultSheet", en: `${sheet.sold} sold (${sheet.rate}) top ${sheet.topLot}`, ar: `${toArabicDigits(sheet.sold)} بيع (${toArabicDigits(sheet.rate)}) أعلى ${sheet.topLot}` });
          out.push({ key: `aafter-${i}`, labelKey: "datagen.f.afterSaleOffer", en: `${after.lot} ${after.offerEn} till ${after.validTill}`, ar: `${after.lot} ${after.offerAr} حتى ${toArabicDigits(after.validTill)}` });
          out.push({ key: `acol-${i}`, labelKey: "datagen.f.collectionSlip", en: `${col.slip} ${col.lot} (${col.idChecked.en})`, ar: `${col.slip} ${col.lot} (${col.idChecked.ar})` });
        }
      } else if (cat === "crafts") {
        for (let i = 0; i < n; i++) {
          const prj = generateCraftProject();
          const mat = generateCraftMaterialList();
          const ws = generateCraftWorkshopSeat2(countryObj);
          const job = generateCraft3dPrintJob();
          const laser = generateCraftLaserCut();
          const kiln = generateCraftKilnFiring();
          const glaze = generateCraftGlazeMix();
          const sew = generateCraftSewingPattern();
          const knit = generateCraftKnittingOrder();
          const candle = generateCraftCandleBatch();
          const soap = generateCraftSoapBatch();
          const resin = generateCraftResinPour();
          const loan = generateCraftToolLoan();
          const swap = generateCraftScrapSwap();
          const safe = generateCraftSafetyCheck2();
          const photo = generateCraftPhotoListing();
          const etsy = generateCraftEtsyFees(countryObj);
          const queue = generateCraftCommissionQueue();
          const wrap = generateCraftGiftWrap2();
          const stall = generateCraftMarketStall(countryObj);
          out.push({ key: `cprj-${i}`, labelKey: "datagen.f.craftProject", en: `${prj.project}: ${prj.craftEn} (${prj.difficulty.en})`, ar: `${prj.project}: ${prj.craftAr} (${prj.difficulty.ar})` });
          out.push({ key: `cmat-${i}`, labelKey: "datagen.f.materialList", en: `${mat.board} ${mat.finish.en} ×${mat.qty}`, ar: `${mat.board} ${mat.finish.ar} ×${toArabicDigits(mat.qty)}` });
          out.push({ key: `cws-${i}`, labelKey: "datagen.f.craftWorkshop", en: `${ws.topic} — ${ws.coachEn} ${ws.slot} = ${ws.priceEn}`, ar: `${ws.topic} — ${ws.coachAr} ${toArabicDigits(ws.slot)} = ${ws.priceAr}` });
          out.push({ key: `c3d-${i}`, labelKey: "datagen.f.print3dJob", en: `${job.model} ${job.grams} ${job.hours} = ${job.priceEn}`, ar: `${job.model} ${job.grams} ${job.hours} = ${job.priceAr}` });
          out.push({ key: `claser-${i}`, labelKey: "datagen.f.laserJob", en: `${laser.sheet} ${laser.minutes} = ${laser.priceEn}`, ar: `${laser.sheet} ${laser.minutes} = ${laser.priceAr}` });
          out.push({ key: `ckiln-${i}`, labelKey: "datagen.f.kilnFiring", en: `${kiln.load} ${kiln.cone} ready ${kiln.ready} (${kiln.result.en})`, ar: `${kiln.load} ${kiln.cone} جاهز ${toArabicDigits(kiln.ready)} (${kiln.result.ar})` });
          out.push({ key: `cglaze-${i}`, labelKey: "datagen.f.glazeMix", en: glaze.en, ar: glaze.ar });
          out.push({ key: `csew-${i}`, labelKey: "datagen.f.sewingPattern", en: `${sew.pattern} ${sew.size} ${sew.fabricM}`, ar: `${sew.pattern} ${sew.size} ${sew.fabricM}` });
          out.push({ key: `cknit-${i}`, labelKey: "datagen.f.knittingOrder", en: `${knit.item} ${knit.yarn} ETA ${knit.eta}`, ar: `${knit.item} ${knit.yarn} الوصول ${toArabicDigits(knit.eta)}` });
          out.push({ key: `ccandle-${i}`, labelKey: "datagen.f.candleBatch", en: `${candle.scentEn} ×${candle.qty} cure by ${candle.cureBy}`, ar: `${candle.scentAr} ×${toArabicDigits(candle.qty)} تجفيف بحلول ${toArabicDigits(candle.cureBy)}` });
          out.push({ key: `csoap-${i}`, labelKey: "datagen.f.soapBatch", en: `${soap.base.en} ×${soap.bars} cure by ${soap.cureBy}`, ar: `${soap.base.ar} ×${toArabicDigits(soap.bars)} تجفيف بحلول ${toArabicDigits(soap.cureBy)}` });
          out.push({ key: `cresin-${i}`, labelKey: "datagen.f.resinPour", en: resin.en, ar: resin.ar });
          out.push({ key: `cloan-${i}`, labelKey: "datagen.f.toolLoan", en: `${loan.tool} ${loan.days} deposit ${loan.depositEn}`, ar: `${loan.tool} ${loan.days} تأمين ${loan.depositAr}` });
          out.push({ key: `cswap-${i}`, labelKey: "datagen.f.scrapSwap", en: swap.en, ar: swap.ar });
          out.push({ key: `csafe-${i}`, labelKey: "datagen.f.makerSafety", en: safe.en, ar: safe.ar });
          out.push({ key: `cphoto-${i}`, labelKey: "datagen.f.productPhoto", en: `${photo.shots} ${photo.bg.en} = ${photo.priceEn}`, ar: `${toArabicDigits(photo.shots)} ${photo.bg.ar} = ${photo.priceAr}` });
          out.push({ key: `cetsy-${i}`, labelKey: "datagen.f.marketplaceFees", en: `Sold ${etsy.soldEn} fees ${etsy.feesEn} → ${etsy.payoutEn}`, ar: `بيع ${etsy.soldAr} رسوم ${etsy.feesAr} ← ${etsy.payoutAr}` });
          out.push({ key: `cqueue-${i}`, labelKey: "datagen.f.commissionQueue", en: `${queue.queue} next ${queue.slot} dep ${queue.depositEn}`, ar: `${toArabicDigits(queue.queue)} التالي ${toArabicDigits(queue.slot)} عربون ${queue.depositAr}` });
          out.push({ key: `cwrap-${i}`, labelKey: "datagen.f.craftGiftWrap", en: wrap.en, ar: wrap.ar });
          out.push({ key: `cstall-${i}`, labelKey: "datagen.f.marketStall", en: `${stall.souq} ${stall.table} ${stall.feeEn} ${stall.date}`, ar: `${stall.souq} ${stall.table} ${stall.feeAr} ${toArabicDigits(stall.date)}` });
        }
      } else if (cat === "repair") {
        for (let i = 0; i < n; i++) {
          const tix = generateRepairTicket();
          const slot = generateRepairVisitSlot();
          const dg = generateRepairDiagnosis();
          const quo = generateRepairQuote(countryObj);
          const part = generateRepairSparePart();
          const gas = generateRepairAcGas();
          const wh = generateRepairWaterHeater();
          const pcb = generateRepairApplianceBoard();
          const war = generateRepairWarrantyClaim2();
          const inv = generateRepairInvoiceSmall(countryObj);
          const nfnf = generateRepairNoFixNoFee();
          const fu = generateRepairFollowUp();
          const pack = generateRepairHandymanPack(countryObj);
          const pipe = generateRepairEmergencyPipe();
          const mold = generateRepairMoldTreatment();
          const pest = generateRepairPestVisit();
          const filt = generateRepairFilterChange();
          const cmp = generateRepairQuoteCompare();
          const loy = generateRepairLoyaltyCard(countryObj);
          const after = generateRepairAftercare();
          out.push({ key: `rtix-${i}`, labelKey: "datagen.f.repairTicket", en: `${tix.ticket} ${tix.tradeEn} (${tix.priority.en})`, ar: `${tix.ticket} ${tix.tradeAr} (${tix.priority.ar})` });
          out.push({ key: `rslot-${i}`, labelKey: "datagen.f.visitSlot", en: `${slot.slot} ${slot.techEn} ${slot.window}`, ar: `${toArabicDigits(slot.slot)} ${slot.techAr} ${slot.window}` });
          out.push({ key: `rdg-${i}`, labelKey: "datagen.f.repairDiagnosis", en: `${dg.causeEn} ${dg.parts} + ${dg.laborHrs}`, ar: `${dg.causeAr} ${toArabicDigits(dg.parts)} + ${dg.laborHrs}` });
          out.push({ key: `rquo-${i}`, labelKey: "datagen.f.repairQuote", en: `Visit ${quo.visitEn} + parts ${quo.partsEn} = ${quo.totalEn}`, ar: `زيارة ${quo.visitAr} + قطع ${quo.partsAr} = ${quo.totalAr}` });
          out.push({ key: `rpart-${i}`, labelKey: "datagen.f.sparePart", en: `${part.part} ${part.sku} [${part.warranty.en}] ${part.stock.en}`, ar: `${part.part} ${part.sku} [${part.warranty.ar}] ${part.stock.ar}` });
          out.push({ key: `rgas-${i}`, labelKey: "datagen.f.acGasTopup", en: `${gas.psiLow}/${gas.psiHigh} +${gas.addedKg} (${gas.result.en})`, ar: `${toArabicDigits(gas.psiLow)}/${toArabicDigits(gas.psiHigh)} +${gas.addedKg} (${gas.result.ar})` });
          out.push({ key: `rwh-${i}`, labelKey: "datagen.f.waterHeater", en: wh.en, ar: wh.ar });
          out.push({ key: `rpcb-${i}`, labelKey: "datagen.f.applianceBoard", en: `${pcb.board} ${pcb.faultEn} → ${pcb.action.en}`, ar: `${pcb.board} ${pcb.faultAr} ← ${pcb.action.ar}` });
          out.push({ key: `rwar-${i}`, labelKey: "datagen.f.warrantyClaim2", en: `${war.claim} ${war.device} (${war.status.en})`, ar: `${war.claim} ${war.device} (${war.status.ar})` });
          out.push({ key: `rinv-${i}`, labelKey: "datagen.f.repairInvoice", en: `${inv.inv} labor ${inv.laborEn} = ${inv.totalEn}`, ar: `${inv.inv} عمل ${inv.laborAr} = ${inv.totalAr}` });
          out.push({ key: `rnfnf-${i}`, labelKey: "datagen.f.noFixNoFee", en: nfnf.en, ar: nfnf.ar });
          out.push({ key: `rfu-${i}`, labelKey: "datagen.f.followUp2", en: `${fu.ticket} check ${fu.checkIn} rate ${fu.rating}`, ar: `${fu.ticket} تحقق ${toArabicDigits(fu.checkIn)} قيّم ${toArabicDigits(fu.rating)}` });
          out.push({ key: `rpack-${i}`, labelKey: "datagen.f.handymanPack", en: `${pack.hours} = ${pack.priceEn} (${pack.tasks})`, ar: `${pack.hours} = ${pack.priceAr} (${toArabicDigits(pack.tasks)})` });
          out.push({ key: `rpipe-${i}`, labelKey: "datagen.f.emergencyPipe", en: pipe.en, ar: pipe.ar });
          out.push({ key: `rmold-${i}`, labelKey: "datagen.f.moldTreatment", en: `${mold.area} ${mold.product} safe after ${mold.safeAfter}`, ar: `${toArabicDigits(mold.area)} ${mold.product} آمن بعد ${mold.safeAfter}` });
          out.push({ key: `rpest-${i}`, labelKey: "datagen.f.pestVisit", en: `${pest.pestEn} ${pest.method.en} revisit ${pest.revisit}`, ar: `${pest.pestAr} ${pest.method.ar} إعادة ${toArabicDigits(pest.revisit)}` });
          out.push({ key: `rfilt-${i}`, labelKey: "datagen.f.filterChange", en: filt.en, ar: filt.ar });
          out.push({ key: `rcmp-${i}`, labelKey: "datagen.f.quoteCompare", en: `${cmp.quotes}: ${cmp.rangeEn} — ${cmp.advice.en}`, ar: `${toArabicDigits(cmp.quotes)}: ${cmp.rangeAr} — ${cmp.advice.ar}` });
          out.push({ key: `rloy-${i}`, labelKey: "datagen.f.loyaltyCard2", en: `${loy.stamps} → ${loy.reward.en} till ${loy.expiry}`, ar: `${toArabicDigits(loy.stamps)} ← ${loy.reward.ar} حتى ${toArabicDigits(loy.expiry)}` });
          out.push({ key: `rafter-${i}`, labelKey: "datagen.f.aftercare", en: after.en, ar: after.ar });
        }
      } else if (cat === "surveying") {
        for (let i = 0; i < n; i++) {
          const mon = generateSurveyMonument();
          const par = generateSurveyParcel();
          const bm = generateSurveyBenchmark();
          const ts = generateSurveyTotalStation();
          const gps = generateSurveyGpsSession();
          const drone = generateSurveyDroneFlight();
          const lidar = generateSurveyLidarTile();
          const cont = generateSurveyContourMap();
          const setb = generateSurveySetbackCheck();
          const ease = generateSurveyEasement();
          const ms = generateSurveyMergeSplit();
          const row = generateSurveyRightOfWay();
          const fl = generateSurveyFloodZone();
          const conv = generateSurveyCoordinateConvert();
          const loop = generateSurveyLevelLoop();
          const stake = generateSurveyStakeout();
          const ab = generateSurveyAsBuilt();
          const gis = generateSurveyGisLayer();
          const meta = generateSurveyMetadata();
          const fb = generateSurveyFieldBook();
          out.push({ key: `svmon-${i}`, labelKey: "datagen.f.surveyMonument", en: `${mon.id} ${mon.type.en} (${mon.condition.en})`, ar: `${mon.id} ${mon.type.ar} (${mon.condition.ar})` });
          out.push({ key: `svpar-${i}`, labelKey: "datagen.f.surveyParcel", en: `${par.parcelNo} ${par.area} ${par.zoneEn} (${par.ownerType.en})`, ar: `${par.parcelNo} ${toArabicDigits(par.area)} ${par.zoneAr} (${par.ownerType.ar})` });
          out.push({ key: `svbm-${i}`, labelKey: "datagen.f.benchmark", en: `${bm.bm} ${bm.elevation} (${bm.order})`, ar: `${bm.bm} ${toArabicDigits(bm.elevation)} (${bm.order})` });
          out.push({ key: `svts-${i}`, labelKey: "datagen.f.totalStation", en: `${ts.setup} → ${ts.backsight} (${ts.check.en})`, ar: `${ts.setup} ← ${ts.backsight} (${ts.check.ar})` });
          out.push({ key: `svgps-${i}`, labelKey: "datagen.f.gpsSession", en: `${gps.receiver} ${gps.duration} PDOP ${gps.pdop} (${gps.fix.en})`, ar: `${gps.receiver} ${gps.duration} PDOP ${toArabicDigits(gps.pdop)} (${gps.fix.ar})` });
          out.push({ key: `svdrone-${i}`, labelKey: "datagen.f.droneFlight", en: `${drone.areaHa} GSD ${drone.gsdCm} ${drone.overlap} → ${drone.images} imgs`, ar: `${toArabicDigits(drone.areaHa)} GSD ${toArabicDigits(drone.gsdCm)} ${drone.overlap} ← ${toArabicDigits(drone.images)} صورة` });
          out.push({ key: `svlidar-${i}`, labelKey: "datagen.f.lidarTile", en: `${lidar.tile} ${lidar.density} ${lidar.accuracy}`, ar: `${lidar.tile} ${toArabicDigits(lidar.density)} ${lidar.accuracy}` });
          out.push({ key: `svcont-${i}`, labelKey: "datagen.f.contourMap", en: `${cont.interval} ${cont.datum} ${cont.sheet}`, ar: `${cont.interval} ${cont.datum} ${cont.sheet}` });
          out.push({ key: `svset-${i}`, labelKey: "datagen.f.setbackCheck", en: `${setb.parcel}: req ${setb.requiredM}, got ${setb.actualM} — ${setb.verdict.en}`, ar: `${setb.parcel}: المطلوب ${toArabicDigits(setb.requiredM)}، الموجود ${toArabicDigits(setb.actualM)} — ${setb.verdict.ar}` });
          out.push({ key: `sease-${i}`, labelKey: "datagen.f.easement", en: `${ease.width} ${ease.purpose.en} (${ease.registered.en})`, ar: `${toArabicDigits(ease.width)} ${ease.purpose.ar} (${ease.registered.ar})` });
          out.push({ key: `svms-${i}`, labelKey: "datagen.f.mergeSplit", en: `${ms.fromParcels} → ${ms.toParcels} (${ms.deed})`, ar: `${ms.fromParcels} ← ${ms.toParcels} (${ms.deed})` });
          out.push({ key: `svrow-${i}`, labelKey: "datagen.f.rightOfWay", en: `${row.road} ${row.width} (${row.status.en})`, ar: `${row.road} ${toArabicDigits(row.width)} (${row.status.ar})` });
          out.push({ key: `svflood-${i}`, labelKey: "datagen.f.floodZone", en: `${fl.zone} BFE ${fl.bfe} — ${fl.insuranceReq.en}`, ar: `${fl.zone} BFE ${toArabicDigits(fl.bfe)} — ${fl.insuranceReq.ar}` });
          out.push({ key: `svconv-${i}`, labelKey: "datagen.f.coordConvert", en: `${conv.from} → ${conv.to} E${conv.easting} N${conv.northing}`, ar: `${conv.from} ← ${conv.to} E${toArabicDigits(conv.easting)} N${toArabicDigits(conv.northing)}` });
          out.push({ key: `svloop-${i}`, labelKey: "datagen.f.levelLoop", en: `Misclose ${loop.misclosure} tol ${loop.tolerance} (${loop.verdict.en})`, ar: `الخطأ ${toArabicDigits(loop.misclosure)} المسموح ${loop.tolerance} (${loop.verdict.ar})` });
          out.push({ key: `svstake-${i}`, labelKey: "datagen.f.stakeout", en: `${stake.points} offset ${stake.offset} tol ${stake.tolerance}`, ar: `${toArabicDigits(stake.points)} إزاحة ${stake.offset} تسامح ${stake.tolerance}` });
          out.push({ key: `svab-${i}`, labelKey: "datagen.f.asBuilt", en: `${ab.structure} max dev ${ab.deviations} (${ab.status.en})`, ar: `${ab.structure} أقصى انحراف ${toArabicDigits(ab.deviations)} (${ab.status.ar})` });
          out.push({ key: `svgis-${i}`, labelKey: "datagen.f.gisLayer", en: `${gis.layer}: ${gis.features} feats @${gis.updated}`, ar: `${gis.layer}: ${toArabicDigits(gis.features)} معلم @${toArabicDigits(gis.updated)}` });
          out.push({ key: `svmeta-${i}`, labelKey: "datagen.f.gisMetadata", en: `${meta.projection} / ${meta.datum} / ${meta.captured}`, ar: `${meta.projection} / ${meta.datum} / ${toArabicDigits(meta.captured)}` });
          out.push({ key: `svfb-${i}`, labelKey: "datagen.f.fieldBook", en: `${fb.page} ${fb.crew} (${fb.weather.en})`, ar: `${fb.page} ${toArabicDigits(fb.crew)} (${fb.weather.ar})` });
        }
      } else if (cat === "procurement") {
        for (let i = 0; i < n; i++) {
          const pr = generateProcureRequisition();
          const rfq = generateProcureRfq();
          const bid = generateProcureVendorBid(countryObj);
          const tab = generateProcureBidTab();
          const lpo = generateProcureLpo(countryObj);
          const grn = generateProcureGrn();
          const match = generateProcureThreeWayMatch();
          const ven = generateProcureVendorOnboard();
          const fw = generateProcureFramework();
          const cat2 = generateProcureCatalogItem(countryObj);
          const spot = generateProcureSpotBuy(countryObj);
          const save = generateProcureSavings(countryObj);
          const lt = generateProcureLeadTime();
          const exp = generateProcureExpediteFee(countryObj);
          const pen = generateProcurePenalty(countryObj);
          const ret = generateProcureRetention();
          const bond = generateProcurePerformanceBond(countryObj);
          const bl = generateProcureBlacklist();
          const cube = generateProcureSpendCube(countryObj);
          const audit = generateProcureAuditTrail();
          out.push({ key: `ppr-${i}`, labelKey: "datagen.f.requisition", en: `${pr.prNo} ${pr.requesterEn} ${pr.costCenter} (${pr.status.en})`, ar: `${pr.prNo} ${pr.requestAr} ${pr.costCenter} (${pr.status.ar})` });
          out.push({ key: `prfq-${i}`, labelKey: "datagen.f.rfq", en: `${rfq.rfqNo} ${rfq.items} lines due ${rfq.due} (${rfq.bidders})`, ar: `${rfq.rfqNo} ${toArabicDigits(rfq.items)} بندًا حتى ${toArabicDigits(rfq.due)} (${toArabicDigits(rfq.bidders)})` });
          out.push({ key: `pbid-${i}`, labelKey: "datagen.f.vendorBid", en: `${bid.vendorEn} ${bid.amountEn} ${bid.leadTime} score ${bid.score}`, ar: `${bid.vendorAr} ${bid.amountAr} ${toArabicDigits(bid.leadTime)} درجة ${toArabicDigits(bid.score)}` });
          out.push({ key: `ptab-${i}`, labelKey: "datagen.f.bidTab", en: `${tab.rfq}: ${tab.lines} → ${tab.awardedVendor}`, ar: `${tab.rfq}: ${toArabicDigits(tab.lines)} ← ${tab.awardedVendor}` });
          out.push({ key: `plpo-${i}`, labelKey: "datagen.f.lpo", en: `${lpo.lpoNo} ${lpo.vendorEn} ${lpo.amountEn} dlv ${lpo.delivery}`, ar: `${lpo.lpoNo} ${lpo.vendorAr} ${lpo.amountAr} تسليم ${toArabicDigits(lpo.delivery)}` });
          out.push({ key: `pgrn-${i}`, labelKey: "datagen.f.grn", en: `${grn.grn} ← ${grn.lpo} ${grn.qtyReceived} (${grn.discrepancy.en})`, ar: `${grn.grn} ← ${grn.lpo} ${toArabicDigits(grn.qtyReceived)} (${grn.discrepancy.ar})` });
          out.push({ key: `pmatch-${i}`, labelKey: "datagen.f.threeWayMatch", en: `${match.po} + ${match.grn} + ${match.invoice} → ${match.verdict.en}`, ar: `${match.po} + ${match.grn} + ${match.invoice} ← ${match.verdict.ar}` });
          out.push({ key: `pven-${i}`, labelKey: "datagen.f.vendorOnboard", en: `${ven.vendorEn} CR${ven.cr} ${ven.iban} (${ven.approved.en})`, ar: `${ven.vendorAr} سجل${ven.cr} ${ven.iban} (${ven.approved.ar})` });
          out.push({ key: `pfw-${i}`, labelKey: "datagen.f.framework", en: `${fw.agreement} ${fw.categories} till ${fw.expiry}`, ar: `${fw.agreement} ${fw.categories} حتى ${toArabicDigits(fw.expiry)}` });
          out.push({ key: `pcat-${i}`, labelKey: "datagen.f.catalogItem", en: `${cat2.sku} ${cat2.priceEn} MOQ ${cat2.moq}`, ar: `${cat2.sku} ${cat2.priceAr} حد أدنى ${toArabicDigits(cat2.moq)}` });
          out.push({ key: `pspot-${i}`, labelKey: "datagen.f.spotBuy", en: `${spot.item} ${spot.priceEn} (${spot.justification.en})`, ar: `${spot.item} ${spot.priceAr} (${spot.justification.ar})` });
          out.push({ key: `psave-${i}`, labelKey: "datagen.f.savings", en: `${save.baselineEn} → ${save.negotiatedEn} (${save.pct} saved)`, ar: `${save.baselineAr} ← ${save.negotiatedAr} (وفر ${toArabicDigits(save.pct)})` });
          out.push({ key: `plt-${i}`, labelKey: "datagen.f.leadTime", en: `${lt.category}: avg ${lt.avgDays} / SLA ${lt.sla}`, ar: `${lt.category}: متوسط ${toArabicDigits(lt.avgDays)} / اتفاقية ${toArabicDigits(lt.sla)}` });
          out.push({ key: `pexp-${i}`, labelKey: "datagen.f.expediteFee", en: `${exp.order} ${exp.premiumEn} ETA ${exp.eta}`, ar: `${exp.order} ${exp.premiumAr} الوصول ${toArabicDigits(exp.eta)}` });
          out.push({ key: `ppen-${i}`, labelKey: "datagen.f.penalty", en: `${pen.delayDays} @${pen.rate} = ${pen.amountEn}`, ar: `${toArabicDigits(pen.delayDays)} @${pen.rate} = ${pen.amountAr}` });
          out.push({ key: `pret-${i}`, labelKey: "datagen.f.retention", en: `${ret.pct} till ${ret.releaseDate} (${ret.status.en})`, ar: `${toArabicDigits(ret.pct)} حتى ${toArabicDigits(ret.releaseDate)} (${ret.status.ar})` });
          out.push({ key: `pbond-${i}`, labelKey: "datagen.f.performanceBond", en: `${bond.bondPct} ${bond.bankEn} till ${bond.expiry}`, ar: `${toArabicDigits(bond.bondPct)} ${bond.bankAr} حتى ${toArabicDigits(bond.expiry)}` });
          out.push({ key: `pbl-${i}`, labelKey: "datagen.f.blacklist", en: `${bl.vendor} (${bl.reason.en}) till ${bl.till}`, ar: `${bl.vendor} (${bl.reason.ar}) حتى ${toArabicDigits(bl.till)}` });
          out.push({ key: `pcube-${i}`, labelKey: "datagen.f.spendCube", en: `${cube.category}: YTD ${cube.ytdEn} (${cube.budgetPct} of budget)`, ar: `${cube.category}: منذ السنة ${cube.ytdAr} (${toArabicDigits(cube.budgetPct)} من الميزانية)` });
          out.push({ key: `paudit-${i}`, labelKey: "datagen.f.auditTrail", en: `${audit.doc} ${audit.actorEn} ${audit.action.en} ${audit.time}`, ar: `${audit.doc} ${audit.actorAr} ${audit.action.ar} ${toArabicDigits(audit.time)}` });
        }
      } else if (cat === "boardgames") {
        for (let i = 0; i < n; i++) {
          const title = generateBoardGameTitle();
          const cafe = generateBoardGameCafe2(countryObj);
          const night = generateBoardGameNight2();
          const tourn = generateBoardGameTourney();
          const rank = generateBoardGameRanking();
          const club = generateBoardGameClub2();
          const shelf = generateBoardGameShelf();
          const rules = generateBoardGameRulesQuery();
          const exp = generateBoardGameExpansion2(countryObj);
          const ks = generateBoardGameKickstarter2();
          const trade = generateBoardGameTrade();
          const paint = generateBoardGamePaintCommission(countryObj);
          const sleeves = generateBoardGameSleeves(countryObj);
          const timer = generateBoardGameTimer();
          const sheet = generateBoardGameScoreSheet();
          const house = generateBoardGameHouseRule();
          const gift = generateBoardGameGiftPick(countryObj);
          const snack = generateBoardGameSnack2();
          const lost = generateBoardGameLostPiece();
          const photo = generateBoardGameNightPhoto();
          out.push({ key: `btitle-${i}`, labelKey: "datagen.f.boardGame", en: `${title.titleEn} ${title.players} ${title.minutes} ${title.age}`, ar: `${title.titleAr} ${title.players} ${title.minutes} ${title.age}` });
          out.push({ key: `bcafe-${i}`, labelKey: "datagen.f.boardGameCafe", en: `${cafe.cafeEn} ${cafe.table} ${cafe.feeEn} ${cafe.slot}`, ar: `${cafe.cafeAr} ${cafe.table} ${cafe.feeAr} ${toArabicDigits(cafe.slot)}` });
          out.push({ key: `bnight-${i}`, labelKey: "datagen.f.gameNight", en: `${night.group}: ${night.game} ${night.date} (${night.seats})`, ar: `${night.group}: ${night.game} ${toArabicDigits(night.date)} (${toArabicDigits(night.seats)})` });
          out.push({ key: `btourn-${i}`, labelKey: "datagen.f.boardTourney", en: `${tourn.event}: ${tourn.game} ${tourn.rounds} entry ${tourn.entryFeeEn}`, ar: `${tourn.event}: ${tourn.game} ${tourn.rounds} دخول ${tourn.entryFeeAr}` });
          out.push({ key: `brank-${i}`, labelKey: "datagen.f.playerRanking", en: `${rank.player} ${rank.elo} @${rank.club}`, ar: `${rank.player} ${toArabicDigits(rank.elo)} @${rank.club}` });
          out.push({ key: `bclub-${i}`, labelKey: "datagen.f.gameClub", en: `${club.clubEn} ${club.night} (${club.members} members)`, ar: `${club.clubAr} ${toArabicDigits(club.night)} (${toArabicDigits(club.members)} عضو)` });
          out.push({ key: `bshelf-${i}`, labelKey: "datagen.f.gameShelf", en: `${shelf.titles} titles, ${shelf.available} avail, ${shelf.loanDays} loan`, ar: `${toArabicDigits(shelf.titles)} عنوانًا، ${toArabicDigits(shelf.available)} متاح، إعارة ${shelf.loanDays}` });
          out.push({ key: `brules-${i}`, labelKey: "datagen.f.rulesQuery", en: rules.en, ar: rules.ar });
          out.push({ key: `bexp-${i}`, labelKey: "datagen.f.expansion", en: `${exp.base} + ${exp.expansion} = ${exp.priceEn}`, ar: `${exp.base} + ${exp.expansion} = ${exp.priceAr}` });
          out.push({ key: `bks-${i}`, labelKey: "datagen.f.kickstarter", en: `${ks.pledge} → ${ks.goalEn} by ${ks.backers} backers, ends ${ks.ends}`, ar: `${ks.pledge} ← ${ks.goalAr} بواسطة ${toArabicDigits(ks.backers)} داعم، تنتهي ${toArabicDigits(ks.ends)}` });
          out.push({ key: `btrade-${i}`, labelKey: "datagen.f.gameTrade", en: `Have ${trade.have} ↔ want ${trade.want} (${trade.condition.en}) @${trade.meetup}`, ar: `لدي ${trade.have} ↔ أريد ${trade.want} (${trade.condition.ar}) @${trade.meetup}` });
          out.push({ key: `bpaint-${i}`, labelKey: "datagen.f.paintCommission", en: `${paint.minis} minis ${paint.schemeEn} = ${paint.priceEn} ETA ${paint.eta}`, ar: `${toArabicDigits(paint.minis)} مجسمات ${paint.schemeAr} = ${paint.priceAr} الوصول ${toArabicDigits(paint.eta)}` });
          out.push({ key: `bsleeves-${i}`, labelKey: "datagen.f.cardSleeves", en: `${sleeves.cards} cards = ${sleeves.packs} (${sleeves.priceEn})`, ar: `${toArabicDigits(sleeves.cards)} بطاقة = ${sleeves.packs} (${sleeves.priceAr})` });
          out.push({ key: `btimer-${i}`, labelKey: "datagen.f.chessTimer", en: `${timer.app} ${timer.increment} ${timer.flagfall}`, ar: `${timer.app} ${timer.increment} ${timer.flagfall}` });
          out.push({ key: `bsheet-${i}`, labelKey: "datagen.f.scoreSheet", en: `${sheet.game}: ${sheet.winner} ${sheet.margin}`, ar: `${sheet.game}: ${sheet.winner} ${toArabicDigits(sheet.margin)}` });
          out.push({ key: `bhouse-${i}`, labelKey: "datagen.f.houseRule", en: house.en, ar: house.ar });
          out.push({ key: `bgift-${i}`, labelKey: "datagen.f.giftPick", en: `For ${gift.recipient}: ${gift.complexity.en} = ${gift.priceEn}`, ar: `لـ${gift.recipient}: ${gift.complexity.ar} = ${gift.priceAr}` });
          out.push({ key: `bsnack-${i}`, labelKey: "datagen.f.gameSnack", en: snack.en, ar: snack.ar });
          out.push({ key: `blost-${i}`, labelKey: "datagen.f.lostPiece", en: `${lost.game}: ${lost.piece} → ${lost.replacement.en}`, ar: `${lost.game}: ${lost.piece} ← ${lost.replacement.ar}` });
          out.push({ key: `bphoto-${i}`, labelKey: "datagen.f.nightPhoto", en: `${photo.shots} shots (${photo.consent.en}) → ${photo.shared}`, ar: `${toArabicDigits(photo.shots)} لقطات (${photo.consent.ar}) ← ${photo.shared}` });
        }
      } else if (cat === "dental") {
        for (let i = 0; i < n; i++) {
          const chk = generateDentalCheckup();
          const clean = generateDentalCleaning(countryObj);
          const xr = generateDentalXray(countryObj);
          const fill = generateDentalFilling(countryObj);
          const crown = generateDentalCrown(countryObj);
          const imp = generateDentalImplantQuote(countryObj);
          const braces = generateDentalBracesPlan(countryObj);
          const al = generateDentalAlignerStage();
          const wh = generateDentalWhitening(countryObj);
          const ext = generateDentalExtraction();
          const rc = generateDentalRootCanal(countryObj);
          const kid = generateDentalKidsVisit();
          const emg = generateDentalEmergencySlot();
          const ster = generateDentalSterilization();
          const lab = generateDentalLabWork();
          const cons = generateDentalConsent();
          const pre = generateDentalInsurancePredetermination(countryObj);
          const rec = generateDentalRecall();
          const hyg = generateDentalHygienePlan();
          const second = generateDentalSecondOpinion();
          out.push({ key: `dchk-${i}`, labelKey: "datagen.f.dentalCheckup", en: `${chk.clinicEn} — ${chk.dentistEn} ${chk.date} (${chk.finding.en})`, ar: `${chk.clinicAr} — ${chk.dentistAr} ${toArabicDigits(chk.date)} (${chk.finding.ar})` });
          out.push({ key: `dclean-${i}`, labelKey: "datagen.f.cleaning", en: `${clean.session} = ${clean.priceEn} next ${clean.nextDue}`, ar: `${clean.session} = ${clean.priceAr} التالي ${toArabicDigits(clean.nextDue)}` });
          out.push({ key: `dxr-${i}`, labelKey: "datagen.f.dentalXray", en: `${xr.typeEn} = ${xr.priceEn} (${xr.doseNote.en})`, ar: `${xr.typeAr} = ${xr.priceAr} (${xr.doseNote.ar})` });
          out.push({ key: `dfill-${i}`, labelKey: "datagen.f.filling", en: `${fill.tooth} ${fill.materialEn} = ${fill.priceEn}`, ar: `${fill.tooth} ${fill.materialAr} = ${fill.priceAr}` });
          out.push({ key: `dcrown-${i}`, labelKey: "datagen.f.crown", en: `${crown.tooth} ${crown.materialEn} = ${crown.priceEn} (temp ${crown.tempDate})`, ar: `${crown.tooth} ${crown.materialAr} = ${crown.priceAr} (مؤقت ${toArabicDigits(crown.tempDate)})` });
          out.push({ key: `dimp-${i}`, labelKey: "datagen.f.implantQuote", en: `${imp.implant} ${imp.packageEn} = ${imp.priceEn} (${imp.visits})`, ar: `${imp.implant} ${imp.packageAr} = ${imp.priceAr} (${imp.visits})` });
          out.push({ key: `dbraces-${i}`, labelKey: "datagen.f.bracesPlan", en: `${braces.typeEn} ${braces.months} = ${braces.priceEn} (${braces.visits})`, ar: `${braces.typeAr} ${toArabicDigits(braces.months)} = ${braces.priceAr} (${braces.visits})` });
          out.push({ key: `dal-${i}`, labelKey: "datagen.f.alignerStage", en: `${al.stage} ${al.trays} change ${al.changeEvery}, check ${al.checkDate}`, ar: `${al.stage} ${al.trays} تغيير ${al.changeEvery}، مراجعة ${toArabicDigits(al.checkDate)}` });
          out.push({ key: `dwh-${i}`, labelKey: "datagen.f.whitening", en: `${wh.shadeFrom}→${wh.shadeTo} ${wh.sessions} = ${wh.priceEn}`, ar: `${wh.shadeFrom}←${wh.shadeTo} ${wh.sessions} = ${wh.priceAr}` });
          out.push({ key: `dext-${i}`, labelKey: "datagen.f.extraction", en: `${ext.tooth} ${ext.difficulty.en} — ${ext.aftercare.en}`, ar: `${ext.tooth} ${ext.difficulty.ar} — ${ext.aftercare.ar}` });
          out.push({ key: `drc-${i}`, labelKey: "datagen.f.rootCanal", en: `${rc.tooth} ${rc.visits} visits = ${rc.priceEn} (${rc.crownNeeded.en})`, ar: `${rc.tooth} ${toArabicDigits(rc.visits)} زيارات = ${rc.priceAr} (${rc.crownNeeded.ar})` });
          out.push({ key: `dkid-${i}`, labelKey: "datagen.f.kidsVisit", en: `${kid.childEn} (${kid.cooperation.en}) ${kid.fluoride.en} ${kid.sticker}`, ar: `${kid.childAr} (${kid.cooperation.ar}) ${kid.fluoride.ar} ${kid.sticker}` });
          out.push({ key: `demg-${i}`, labelKey: "datagen.f.emergencySlot", en: `Pain ${emg.painScore} → ${emg.slot} (${emg.triage.en})`, ar: `ألم ${toArabicDigits(emg.painScore)} ← ${toArabicDigits(emg.slot)} (${emg.triage.ar})` });
          out.push({ key: `dster-${i}`, labelKey: "datagen.f.sterilization", en: `${ster.pouch} ${ster.indicator.en} till ${ster.expiry}`, ar: `${ster.pouch} ${ster.indicator.ar} حتى ${toArabicDigits(ster.expiry)}` });
          out.push({ key: `dlab-${i}`, labelKey: "datagen.f.labWork", en: `${lab.crownId} ${lab.shade} @${lab.labEn} due ${lab.due}`, ar: `${lab.crownId} ${lab.shade} @${lab.labAr} حتى ${toArabicDigits(lab.due)}` });
          out.push({ key: `dcons-${i}`, labelKey: "datagen.f.consent", en: `${cons.procedure.en} / ${cons.risks.en} (${cons.signed.en})`, ar: `${cons.procedure.ar} / ${cons.risks.ar} (${cons.signed.ar})` });
          out.push({ key: `dpre-${i}`, labelKey: "datagen.f.predetermination", en: `${pre.code}: covered ${pre.coveredEn}, you pay ${pre.patientEn}`, ar: `${pre.code}: المغطى ${pre.coveredAr}، تدفع ${pre.patientAr}` });
          out.push({ key: `drec-${i}`, labelKey: "datagen.f.recall", en: `${rec.patientEn} every ${rec.intervalMo} due ${rec.due} via ${rec.channel.en}`, ar: `${rec.patientAr} كل ${toArabicDigits(rec.intervalMo)} تستحق ${toArabicDigits(rec.due)} عبر ${rec.channel.ar}` });
          out.push({ key: `dhyg-${i}`, labelKey: "datagen.f.hygienePlan", en: `${hyg.routine.en} + ${hyg.interdental.en} + ${hyg.fluoride.en}`, ar: `${hyg.routine.ar} + ${hyg.interdental.ar} + ${hyg.fluoride.ar}` });
          out.push({ key: `dsecond-${i}`, labelKey: "datagen.f.secondOpinion", en: second.en, ar: second.ar });
        }
      } else if (cat === "toys") {
        for (let i = 0; i < n; i++) {
          const prod = generateToyProduct(countryObj);
          const age = generateToyAgeRating();
          const bat = generateToyBattery();
          const rec = generateToyRecall();
          const gift = generateToyGiftBox(countryObj);
          const build = generateToyBuildSet(countryObj);
          const plush = generateToyPlush();
          const rc = generateToyRcCar(countryObj);
          const drone = generateToyDroneKids(countryObj);
          const cards = generateToyCardGame();
          const puz = generateToyPuzzle();
          const art = generateToyArtKit(countryObj);
          const sci = generateToyScienceKit();
          const odToy = generateToyOutdoor(countryObj);
          const swap = generateToySwap();
          const loan = generateToyLibraryLoan();
          const reg = generateToyBirthdayRegistry();
          const safe = generateToySafetyCheck();
          const recy = generateToyBatteryRecycle();
          const dn = generateToyDonationBin();
          out.push({ key: `tprod-${i}`, labelKey: "datagen.f.toyProduct", en: `${prod.nameEn} ${prod.ageRange} ${prod.priceEn} (${prod.batteries.en})`, ar: `${prod.nameAr} ${prod.ageRange} ${prod.priceAr} (${prod.batteries.ar})` });
          out.push({ key: `tage-${i}`, labelKey: "datagen.f.ageRating", en: age.en, ar: age.ar });
          out.push({ key: `tbat-${i}`, labelKey: "datagen.f.toyBatteries", en: `${bat.type} ×${bat.qty} (${bat.included.en})`, ar: `${bat.type} ×${toArabicDigits(bat.qty)} (${bat.included.ar})` });
          out.push({ key: `trec-${i}`, labelKey: "datagen.f.toyRecall", en: `${rec.batch}: ${rec.reason.en} → ${rec.remedy.en}`, ar: `${rec.batch}: ${rec.reason.ar} ← ${rec.remedy.ar}` });
          out.push({ key: `tgift-${i}`, labelKey: "datagen.f.toyGiftBox", en: `${gift.box} + card = ${gift.priceEn}`, ar: `${gift.box} + بطاقة = ${gift.priceAr}` });
          out.push({ key: `tbuild-${i}`, labelKey: "datagen.f.buildSet", en: `${build.pieces} pcs ${build.age} = ${build.priceEn}`, ar: `${toArabicDigits(build.pieces)} قطعة ${build.age} = ${build.priceAr}` });
          out.push({ key: `tplush-${i}`, labelKey: "datagen.f.plushToy", en: `${plush.animalEn} ${plush.size} (${plush.washable.en})`, ar: `${plush.animalAr} ${plush.size} (${plush.washable.ar})` });
          out.push({ key: `trc-${i}`, labelKey: "datagen.f.rcCar", en: `${rc.scale} ${rc.rangeM} range ${rc.batteryMin} = ${rc.priceEn}`, ar: `${rc.scale} مدى ${rc.rangeM} ${rc.batteryMin} = ${rc.priceAr}` });
          out.push({ key: `tdrone-${i}`, labelKey: "datagen.f.kidsDrone", en: `${drone.weight} ${drone.camera.en} = ${drone.priceEn}`, ar: `${drone.weight} ${drone.camera.ar} = ${drone.priceAr}` });
          out.push({ key: `tcards-${i}`, labelKey: "datagen.f.cardGame", en: `${cards.deck} ${cards.players} ${cards.age}`, ar: `${cards.deck} ${cards.players} ${cards.age}` });
          out.push({ key: `tpuz-${i}`, labelKey: "datagen.f.puzzle", en: `${puz.pieces} pcs ${puz.age} ${puz.size}`, ar: `${toArabicDigits(puz.pieces)} قطعة ${puz.age} ${puz.size}` });
          out.push({ key: `tart-${i}`, labelKey: "datagen.f.artKit", en: `${art.kit} (${art.washable.en}) = ${art.priceEn}`, ar: `${art.kit} (${art.washable.ar}) = ${art.priceAr}` });
          out.push({ key: `tsci-${i}`, labelKey: "datagen.f.scienceKit", en: `${sci.kit} ${sci.experiments} exp ${sci.age}`, ar: `${sci.kit} ${toArabicDigits(sci.experiments)} تجربة ${sci.age}` });
          out.push({ key: `tout-${i}`, labelKey: "datagen.f.outdoorToy", en: `${odToy.itemEn} ${odToy.age} = ${odToy.priceEn}`, ar: `${odToy.itemAr} ${odToy.age} = ${odToy.priceAr}` });
          out.push({ key: `tswap-${i}`, labelKey: "datagen.f.toySwap", en: `Have ${swap.have} ↔ want ${swap.want} (${swap.condition.en}) @${swap.meetup}`, ar: `لدي ${swap.have} ↔ أريد ${swap.want} (${swap.condition.ar}) @${swap.meetup}` });
          out.push({ key: `tloan-${i}`, labelKey: "datagen.f.toyLoan", en: `${loan.toy} ${loan.days} dep ${loan.depositEn}`, ar: `${loan.toy} ${loan.days} تأمين ${loan.depositAr}` });
          out.push({ key: `treg-${i}`, labelKey: "datagen.f.birthdayRegistry", en: `${reg.child}: ${reg.items} wishes (${reg.bought} bought)`, ar: `${reg.child}: ${toArabicDigits(reg.items)} أمنيات (${toArabicDigits(reg.bought)} تم)` });
          out.push({ key: `tsafe-${i}`, labelKey: "datagen.f.toySafety", en: safe.en, ar: safe.ar });
          out.push({ key: `trecy-${i}`, labelKey: "datagen.f.batteryRecycle", en: recy.en, ar: recy.ar });
          out.push({ key: `tdn-${i}`, labelKey: "datagen.f.toyDonation", en: `${dn.branchEn}: ${dn.condition.en} (${dn.receipt})`, ar: `${dn.branchAr}: ${dn.condition.ar} (${dn.receipt})` });
        }
      } else if (cat === "camping") {
        for (let i = 0; i < n; i++) {
          const site = generateCampSite();
          const tent = generateCampTent();
          const fire = generateCampFirePermit();
          const bbq = generateCampBbqKit();
          const bag = generateCampSleepingBag();
          const lan = generateCampLantern();
          const cool = generateCampCooler2();
          const stove = generateCampStove2();
          const wat = generateCampWaterJerry2();
          const safe = generateCampSafetyBrief();
          const stars = generateCampStarGazing();
          const route = generateCampDuneRoute();
          const lnt = generateCampLeaveNoTrace2();
          const ranger = generateCampRangerCheck();
          const grp = generateCampGroupSize();
          const trash = generateCampTrashBags2();
          const wind = generateCampWindForecast2();
          const coffee = generateCampMorningCoffee2();
          const co = generateCampCheckout2();
          const photo = generateCampPhotoSpot2();
          out.push({ key: `csite-${i}`, labelKey: "datagen.f.campSite", en: `${site.nameEn} (${site.areaEn}) ${site.feeEn} [${site.permit.en}]`, ar: `${site.nameAr} (${site.areaAr}) ${site.feeAr} [${site.permit.ar}]` });
          out.push({ key: `ctent-${i}`, labelKey: "datagen.f.tent", en: `${tent.size} ${tent.typeEn} = ${tent.priceEn}`, ar: `${tent.size} ${tent.typeAr} = ${tent.priceAr}` });
          out.push({ key: `cfire-${i}`, labelKey: "datagen.f.firePermit", en: `${fire.permit} ${fire.zone} till ${fire.validTill} (${fire.status.en})`, ar: `${fire.permit} ${fire.zone} حتى ${toArabicDigits(fire.validTill)} (${fire.status.ar})` });
          out.push({ key: `cbbq-${i}`, labelKey: "datagen.f.bbqKit", en: `${bbq.grill} ${bbq.coalKg} coal + ${bbq.tools.en}`, ar: `${bbq.grill} فحم ${toArabicDigits(bbq.coalKg)} + ${bbq.tools.ar}` });
          out.push({ key: `cbag-${i}`, labelKey: "datagen.f.sleepingBag", en: `${bag.rating} ${bag.season.en} = ${bag.priceEn}`, ar: `${bag.rating} ${bag.season.ar} = ${bag.priceAr}` });
          out.push({ key: `clan-${i}`, labelKey: "datagen.f.lantern", en: `${lan.lumens} ${lan.batteryHrs} (${lan.charge.en})`, ar: `${lan.lumens} ${lan.batteryHrs} (${lan.charge.ar})` });
          out.push({ key: `ccool-${i}`, labelKey: "datagen.f.cooler", en: `${cool.litres} keeps ${cool.iceDays} = ${cool.priceEn}`, ar: `${cool.litres} يحفظ ${cool.iceDays} = ${cool.priceAr}` });
          out.push({ key: `cstove-${i}`, labelKey: "datagen.f.campStove", en: `${stove.burners} burner ${stove.fuel.en} = ${stove.priceEn}`, ar: `${stove.burners} شعلة ${stove.fuel.ar} = ${stove.priceAr}` });
          out.push({ key: `cwat-${i}`, labelKey: "datagen.f.waterJerry", en: `${wat.litres} ${wat.filled.en} = ${wat.priceEn}`, ar: `${wat.litres} ${wat.filled.ar} = ${wat.priceAr}` });
          out.push({ key: `csafe-${i}`, labelKey: "datagen.f.campSafety", en: safe.en, ar: safe.ar });
          out.push({ key: `cstar-${i}`, labelKey: "datagen.f.stargazing", en: `${stars.moonPhase} best ${stars.bestHour} (${stars.bortle})`, ar: `${stars.moonPhase} أفضل ${toArabicDigits(stars.bestHour)} (${stars.bortle})` });
          out.push({ key: `croute-${i}`, labelKey: "datagen.f.duneRoute", en: `${route.wadi}: ${route.km} (${route.difficulty.en}, ${route.clearance.en})`, ar: `${route.wadi}: ${route.km} (${route.difficulty.ar}، ${route.clearance.ar})` });
          out.push({ key: `clnt-${i}`, labelKey: "datagen.f.leaveNoTrace", en: lnt.en, ar: lnt.ar });
          out.push({ key: `cranger-${i}`, labelKey: "datagen.f.rangerCheckin", en: `${ranger.station}: ${ranger.checkedIn.en}, back ${ranger.etaReturn}`, ar: `${ranger.station}: ${ranger.checkedIn.ar}، عودة ${toArabicDigits(ranger.etaReturn)}` });
          out.push({ key: `cgrp-${i}`, labelKey: "datagen.f.groupSize", en: `${grp.tents} tents, ${grp.persons} persons, ${grp.vehicles}`, ar: `${toArabicDigits(grp.tents)} خيام، ${toArabicDigits(grp.persons)} أشخاص، ${grp.vehicles}` });
          out.push({ key: `ctrash-${i}`, labelKey: "datagen.f.trashBags", en: `${trash.bags} (${trash.sorted.en}) → ${trash.dropPoint}`, ar: `${toArabicDigits(trash.bags)} (${trash.sorted.ar}) ← ${trash.dropPoint}` });
          out.push({ key: `cwind-${i}`, labelKey: "datagen.f.windForecast", en: `${wind.kph} kph gust ${wind.gust} → ${wind.advisory.en}`, ar: `${toArabicDigits(wind.kph)} كم/س هبات ${toArabicDigits(wind.gust)} ← ${wind.advisory.ar}` });
          out.push({ key: `ccoffee-${i}`, labelKey: "datagen.f.morningCoffee", en: `${coffee.dallah} for ${coffee.persons} @${coffee.time}`, ar: `${coffee.dallah} لـ${toArabicDigits(coffee.persons)} @${coffee.time}` });
          out.push({ key: `cco-${i}`, labelKey: "datagen.f.campCheckout", en: `${co.site}: ${co.inspected.en}, back ${co.depositBackEn}`, ar: `${co.site}: ${co.inspected.ar}، استرداد ${co.depositBackAr}` });
          out.push({ key: `cphoto-${i}`, labelKey: "datagen.f.campPhotoSpot", en: `${photo.spot} ${photo.sunriseTime} (${photo.crowd.en})`, ar: `${photo.spot} ${photo.sunriseTime} (${photo.crowd.ar})` });
        }
      } else if (cat === "diving") {
        for (let i = 0; i < n; i++) {
          const center = generateDiveCenter2();
          const cert = generateDiveCertification2();
          const fun = generateDiveFunDive2();
          const tsc = generateDiveTryScuba2();
          const gear = generateDiveGearRental2(countryObj);
          const fill = generateDiveTankFill2();
          const boat = generateDiveBoatTrip2(countryObj);
          const buddy = generateDiveBuddyCheck2();
          const log = generateDiveLogbook2();
          const cov = generateDiveCover2(countryObj);
          const cam = generateDiveCameraHousing2(countryObj);
          const suit = generateDiveWetsuitSize2();
          const season = generateDiveSeasonWindow2();
          const sight = generateDiveMarineSighting2();
          const night = generateDiveNightDive2(countryObj);
          const wreck = generateDiveWreckDive2();
          const ref = generateDiveRefresher2(countryObj);
          const kids = generateDiveKidsBubblemaker2(countryObj);
          const eq = generateDiveEqualizationTip2();
          const fly = generateDiveNoFlyTime2();
          out.push({ key: `dcenter-${i}`, labelKey: "datagen.f.diveCenter", en: `${center.nameEn} (${center.cityEn}) ★${center.rating}`, ar: `${center.nameAr} (${center.cityAr}) ★${toArabicDigits(center.rating)}` });
          out.push({ key: `dcert-${i}`, labelKey: "datagen.f.certification", en: `${cert.agency} ${cert.level} ${cert.dives} = ${cert.priceEn}`, ar: `${cert.agency} ${cert.level} ${cert.dives} = ${cert.priceAr}` });
          out.push({ key: `dfun-${i}`, labelKey: "datagen.f.funDive", en: `${fun.siteEn} ${fun.depthM} 45m = ${fun.priceEn}`, ar: `${fun.siteAr} ${fun.depthM} ٤٥د = ${fun.priceAr}` });
          out.push({ key: `dtry-${i}`, labelKey: "datagen.f.tryScuba", en: `${tsc.pool} ${tsc.hours} ${tsc.minAge} = ${tsc.priceEn}`, ar: `${tsc.pool} ${tsc.hours} ${tsc.minAge} = ${tsc.priceAr}` });
          out.push({ key: `dgear-${i}`, labelKey: "datagen.f.gearRental", en: `${gear.set} ${gear.days} = ${gear.priceEn}`, ar: `${gear.set} ${gear.days} = ${gear.priceAr}` });
          out.push({ key: `dfill-${i}`, labelKey: "datagen.f.tankFill", en: `${fill.bar} ${fill.mix} = ${fill.priceEn}`, ar: `${fill.bar} ${fill.mix} = ${fill.priceAr}` });
          out.push({ key: `dboat-${i}`, labelKey: "datagen.f.diveBoat", en: `${boat.boat} ${boat.sites} ${boat.lunch.en} = ${boat.priceEn}`, ar: `${boat.boat} ${boat.sites} ${boat.lunch.ar} = ${boat.priceAr}` });
          out.push({ key: `dbuddy-${i}`, labelKey: "datagen.f.buddyCheck", en: buddy.en, ar: buddy.ar });
          out.push({ key: `dlog-${i}`, labelKey: "datagen.f.logbook", en: `${log.dives} dives, max ${log.maxDepth}, ${log.totalMin}`, ar: `${toArabicDigits(log.dives)} غوصة، أقصى ${toArabicDigits(log.maxDepth)}، ${toArabicDigits(log.totalMin)}` });
          out.push({ key: `dcov-${i}`, labelKey: "datagen.f.diveCover", en: `${cov.days} to ${cov.depthLimitM} = ${cov.priceEn}`, ar: `${cov.days} حتى ${cov.depthLimitM} = ${cov.priceAr}` });
          out.push({ key: `dcam-${i}`, labelKey: "datagen.f.cameraHousing", en: `${cam.model} ${cam.depthRatingM} rent ${cam.rentalEn}`, ar: `${cam.model} ${cam.depthRatingM} استئجار ${cam.rentalAr}` });
          out.push({ key: `dsuit-${i}`, labelKey: "datagen.f.wetsuitSize", en: `${suit.height} ${suit.weight} → ${suit.size}`, ar: `${toArabicDigits(suit.height)} ${toArabicDigits(suit.weight)} ← ${suit.size}` });
          out.push({ key: `dseason-${i}`, labelKey: "datagen.f.diveSeason", en: season.en, ar: season.ar });
          out.push({ key: `dsight-${i}`, labelKey: "datagen.f.marineSighting", en: sight.en, ar: sight.ar });
          out.push({ key: `dnight-${i}`, labelKey: "datagen.f.nightDive", en: `${night.site} ${night.torch.en} (${night.minLevel}) = ${night.priceEn}`, ar: `${night.site} ${night.torch.ar} (${night.minLevel}) = ${night.priceAr}` });
          out.push({ key: `dwreck-${i}`, labelKey: "datagen.f.wreckDive", en: `${wreck.wreck} ${wreck.depthM} ${wreck.penetration.en} (${wreck.minCert})`, ar: `${wreck.wreck} ${wreck.depthM} ${wreck.penetration.ar} (${wreck.minCert})` });
          out.push({ key: `dref-${i}`, labelKey: "datagen.f.refresher", en: `${ref.poolHours} + ${ref.checkoutDive} = ${ref.priceEn}`, ar: `${ref.poolHours} + ${ref.checkoutDive} = ${ref.priceAr}` });
          out.push({ key: `dkids-${i}`, labelKey: "datagen.f.bubblemaker", en: `${kids.age} to ${kids.depthMaxM} = ${kids.priceEn}`, ar: `${kids.age} حتى ${kids.depthMaxM} = ${kids.priceAr}` });
          out.push({ key: `deq-${i}`, labelKey: "datagen.f.equalizationTip", en: eq.en, ar: eq.ar });
          out.push({ key: `dfly-${i}`, labelKey: "datagen.f.noFlyTime", en: `Last ${fly.lastDive} → fly ${fly.flyAfter} (${fly.status.en})`, ar: `آخر ${toArabicDigits(fly.lastDive)} ← طيران ${toArabicDigits(fly.flyAfter)} (${fly.status.ar})` });
        }
      } else if (cat === "skiing") {
        for (let i = 0; i < n; i++) {
          const day = generateSkiResortDay2();
          const tix = generateSkiLiftTicket2(countryObj);
          const rent = generateSkiRentalPackage2(countryObj);
          const les = generateSkiLesson2(countryObj);
          const slope = generateSkiSlope2();
          const rep = generateSkiSnowReport2();
          const gond = generateSkiGondola2();
          const kids = generateSkiKidsClub2(countryObj);
          const night = generateSkiNightSkiing2(countryObj);
          const apres = generateSkiApresSpot2(countryObj);
          const wax = generateSkiWaxService2(countryObj);
          const boot = generateSkiBootFit2();
          const helm = generateSkiHelmetRental2(countryObj);
          const prog = generateSkiLessonProgress2();
          const race = generateSkiRaceNight2(countryObj);
          const aid = generateSkiFirstAidPost2();
          const hold = generateSkiWeatherHold2();
          const bus = generateSkiShuttleBus2();
          const lock = generateSkiLocker2(countryObj);
          const league = generateSkiSeasonLeague2();
          out.push({ key: `sday-${i}`, labelKey: "datagen.f.resortDay", en: `${day.resortEn} ${day.date} (${day.liftStatus.en})`, ar: `${day.resortAr} ${toArabicDigits(day.date)} (${day.liftStatus.ar})` });
          out.push({ key: `stix-${i}`, labelKey: "datagen.f.liftTicket", en: `${tix.type} ${tix.priceEn} wait ${tix.queue}`, ar: `${tix.type} ${tix.priceAr} انتظار ${toArabicDigits(tix.queue)}` });
          out.push({ key: `srent-${i}`, labelKey: "datagen.f.skiRental", en: `${rent.level}: ${rent.items} = ${rent.priceEn}`, ar: `${rent.level}: ${rent.items} = ${rent.priceAr}` });
          out.push({ key: `sles-${i}`, labelKey: "datagen.f.skiLesson", en: `${les.level} ${les.instructor} ${les.hours} = ${les.priceEn}`, ar: `${les.level} ${les.instructor} ${les.hours} = ${les.priceAr}` });
          out.push({ key: `sslope-${i}`, labelKey: "datagen.f.slope", en: `${slope.name} ${slope.grade.en} ${slope.lengthM} (${slope.open.en})`, ar: `${slope.name} ${slope.grade.ar} ${slope.lengthM} (${slope.open.ar})` });
          out.push({ key: `srep-${i}`, labelKey: "datagen.f.snowReport", en: `Base ${rep.baseCm}, fresh ${rep.freshCm}, groomed ${rep.groomedPct}, ${rep.temp}`, ar: `الأساس ${toArabicDigits(rep.baseCm)}، جديد ${toArabicDigits(rep.freshCm)}، ممهّد ${toArabicDigits(rep.groomedPct)}، ${toArabicDigits(rep.temp)}` });
          out.push({ key: `sgond-${i}`, labelKey: "datagen.f.gondola", en: `${gond.line} wait ${gond.waitMin} (${gond.capacity})`, ar: `${gond.line} انتظار ${toArabicDigits(gond.waitMin)} (${gond.capacity})` });
          out.push({ key: `skids-${i}`, labelKey: "datagen.f.skiKidsClub", en: `${kids.age} ${kids.hours} ${kids.lunch.en} = ${kids.priceEn}`, ar: `${kids.age} ${kids.hours} ${kids.lunch.ar} = ${kids.priceAr}` });
          out.push({ key: `snight-${i}`, labelKey: "datagen.f.nightSkiing", en: `${night.nights}: ${night.litRuns} lit = ${night.priceEn}`, ar: `${night.nights}: ${night.litRuns} مضاءة = ${night.priceAr}` });
          out.push({ key: `sapres-${i}`, labelKey: "datagen.f.apresSpot", en: `${apres.venue} ${apres.hotChocPriceEn} (${apres.view.en})`, ar: `${apres.venue} ${apres.hotChocPriceAr} (${apres.view.ar})` });
          out.push({ key: `swax-${i}`, labelKey: "datagen.f.waxService", en: `${wax.skis} ${wax.wax.en} ${wax.timeMin} = ${wax.priceEn}`, ar: `${wax.skis} ${wax.wax.ar} ${wax.timeMin} = ${wax.priceAr}` });
          out.push({ key: `sboot-${i}`, labelKey: "datagen.f.bootFit", en: `Mondo ${boot.mondoSize} ${boot.footWidth} (${boot.heatMold.en})`, ar: `موندو ${toArabicDigits(boot.mondoSize)} ${boot.footWidth} (${boot.heatMold.ar})` });
          out.push({ key: `shelm-${i}`, labelKey: "datagen.f.helmetRental", en: `${helm.size} ${helm.sanitized.en} = ${helm.priceEn}`, ar: `${helm.size} ${helm.sanitized.ar} = ${helm.priceAr}` });
          out.push({ key: `sprog-${i}`, labelKey: "datagen.f.lessonProgress", en: `${prog.levelFrom} → ${prog.levelTo} (${prog.runs})`, ar: `${prog.levelFrom} ← ${prog.levelTo} (${prog.runs})` });
          out.push({ key: `srace-${i}`, labelKey: "datagen.f.raceNight", en: `${race.format} entry ${race.entryFeeEn} → ${race.prize.en}`, ar: `${race.format} دخول ${race.entryFeeAr} ← ${race.prize.ar}` });
          out.push({ key: `said-${i}`, labelKey: "datagen.f.firstAidPost", en: `${aid.hut}: ${aid.patrollers} on duty, toboggan ${aid.toboggan.en}`, ar: `${aid.hut}: ${toArabicDigits(aid.patrollers)} بالخدمة، زلاجة ${aid.toboggan.ar}` });
          out.push({ key: `shold-${i}`, labelKey: "datagen.f.weatherHold", en: hold.en, ar: hold.ar });
          out.push({ key: `sbus-${i}`, labelKey: "datagen.f.shuttleBus", en: `${bus.route} every ${bus.intervalMin}, last ${bus.lastRide}`, ar: `${bus.route} كل ${toArabicDigits(bus.intervalMin)}، آخر ${bus.lastRide}` });
          out.push({ key: `slock-${i}`, labelKey: "datagen.f.skiLocker", en: `${lock.size} ${lock.dayRateEn} @${lock.location}`, ar: `${lock.size} ${lock.dayRateAr} @${lock.location}` });
          out.push({ key: `sleague-${i}`, labelKey: "datagen.f.seasonLeague", en: `${league.team} ${league.points} pts ${league.rank}`, ar: `${league.team} ${toArabicDigits(league.points)} نقطة ${league.rank}` });
        }
      } else if (cat === "optical") {
        for (let i = 0; i < n; i++) {
          const ex = generateOpticalExam(countryObj);
          const gl = generateOpticalGlasses(countryObj);
          const sun = generateOpticalSunglasses(countryObj);
          const con = generateOpticalContacts(countryObj);
          const kid = generateOpticalKidsMyopia();
          const blue = generateOpticalBlueLight();
          const rd = generateOpticalReading(countryObj);
          const rep = generateOpticalRepair();
          const rx = generateOpticalPrescription();
          const pd = generateOpticalPdMeasure();
          const las = generateOpticalLasikConsult(countryObj);
          const cmp = generateOpticalPrkVsLasik();
          const drop = generateOpticalAftercareDrops();
          const night = generateOpticalNightDriving();
          const sport = generateOpticalSportsGoggles(countryObj);
          const safe = generateOpticalSafetyGlasses();
          const sec = generateOpticalSecondPair(countryObj);
          const bill = generateOpticalDirectBilling(countryObj);
          const rec = generateOpticalRecall();
          const trade = generateOpticalTradeIn(countryObj);
          out.push({ key: `oex-${i}`, labelKey: "datagen.f.eyeExam", en: `${ex.clinicEn} — ${ex.doctorEn} ${ex.date} (${ex.finding.en})`, ar: `${ex.clinicAr} — ${ex.doctorAr} ${toArabicDigits(ex.date)} (${ex.finding.ar})` });
          out.push({ key: `ogl-${i}`, labelKey: "datagen.f.glasses", en: `${gl.frame} ${gl.lens.en} = ${gl.priceEn} (${gl.days})`, ar: `${gl.frame} ${gl.lens.ar} = ${gl.priceAr} (${gl.days})` });
          out.push({ key: `osun-${i}`, labelKey: "datagen.f.sunglasses", en: `${sun.type.en} ${sun.uv} = ${sun.priceEn}`, ar: `${sun.type.ar} ${sun.uv} = ${sun.priceAr}` });
          out.push({ key: `ocon-${i}`, labelKey: "datagen.f.contacts", en: `${con.type} ×${con.boxes} = ${con.priceEn}`, ar: `${con.type} ×${toArabicDigits(con.boxes)} = ${con.priceAr}` });
          out.push({ key: `okid-${i}`, labelKey: "datagen.f.myopiaProgram", en: `${kid.child} ${kid.program.en} (${kid.review})`, ar: `${kid.child} ${kid.program.ar} (${kid.review})` });
          out.push({ key: `oblue-${i}`, labelKey: "datagen.f.blueLight", en: blue.en, ar: blue.ar });
          out.push({ key: `ord-${i}`, labelKey: "datagen.f.readers", en: `${rd.age} ${rd.add} = ${rd.priceEn}`, ar: `${rd.age} ${rd.add} = ${rd.priceAr}` });
          out.push({ key: `orep-${i}`, labelKey: "datagen.f.frameRepair", en: `${rep.fixEn} = ${rep.priceEn} (${rep.timeMin})`, ar: `${rep.fixAr} = ${rep.priceAr} (${rep.timeMin})` });
          out.push({ key: `orx-${i}`, labelKey: "datagen.f.rxDetails", en: `${rx.sphR}/${rx.sphL} cyl ${rx.cylR}/${rx.cylL} ax ${rx.axisR}/${rx.axisL} add ${rx.add} PD ${rx.pdMm} till ${rx.expiry}`, ar: `${rx.sphR}/${rx.sphL} cyl ${rx.cylR}/${rx.cylL} ax ${rx.axisR}/${rx.axisL} add ${rx.add} PD ${rx.pdMm} حتى ${toArabicDigits(rx.expiry)}` });
          out.push({ key: `opd-${i}`, labelKey: "datagen.f.pdMeasure", en: `${pd.pdMm} (${pd.method.en}, ${pd.verified.en})`, ar: `${pd.pdMm} (${pd.method.ar}، ${pd.verified.ar})` });
          out.push({ key: `olas-${i}`, labelKey: "datagen.f.lasikConsult", en: `${las.cornealUm} cornea: ${las.candidacy.en} ${las.priceEn} @${las.clinicEn}`, ar: `${las.cornealUm} قرنية: ${las.candidacy.ar} ${las.priceAr} @${las.clinicAr}` });
          out.push({ key: `ocmp-${i}`, labelKey: "datagen.f.lasikVsPrk", en: cmp.en, ar: cmp.ar });
          out.push({ key: `odrop-${i}`, labelKey: "datagen.f.aftercareDrops", en: `${drop.drops} ${drop.schedule}, review ${drop.followup}`, ar: `${drop.drops} ${drop.schedule}، مراجعة ${toArabicDigits(drop.followup)}` });
          out.push({ key: `onight-${i}`, labelKey: "datagen.f.nightDriving", en: night.en, ar: night.ar });
          out.push({ key: `osport-${i}`, labelKey: "datagen.f.sportsGoggles", en: `${sport.sport} ${sport.strap.en} = ${sport.priceEn}`, ar: `${sport.sport} ${sport.strap.ar} = ${sport.priceAr}` });
          out.push({ key: `osafe-${i}`, labelKey: "datagen.f.safetyGlasses", en: `${safe.site} ${safe.standard} (${safe.sideshield.en})`, ar: `${safe.site} ${safe.standard} (${safe.sideshield.ar})` });
          out.push({ key: `osec-${i}`, labelKey: "datagen.f.secondPair", en: `${sec.discountPct} off ${sec.frame} till ${sec.validTill} (cap ${sec.priceCapEn})`, ar: `خصم ${toArabicDigits(sec.discountPct)} ${sec.frame} حتى ${toArabicDigits(sec.validTill)} (سقف ${sec.priceCapAr})` });
          out.push({ key: `obill-${i}`, labelKey: "datagen.f.directBilling", en: `${bill.insurerEn}: covered ${bill.coveredEn}, you pay ${bill.patientEn}`, ar: `${bill.insurerAr}: المغطى ${bill.coveredAr}، تدفع ${bill.patientAr}` });
          out.push({ key: `orec-${i}`, labelKey: "datagen.f.recallVisit", en: `${rec.patientEn} every ${rec.intervalMo} due ${rec.due} via ${rec.channel.en}`, ar: `${rec.patientAr} كل ${toArabicDigits(rec.intervalMo)} تستحق ${toArabicDigits(rec.due)} عبر ${rec.channel.ar}` });
          out.push({ key: `otrade-${i}`, labelKey: "datagen.f.frameTradeIn", en: `${trade.oldFrames} credit ${trade.creditEn} (min ${trade.newMinEn})`, ar: `${trade.oldFrames} رصيد ${trade.creditAr} (حد أدنى ${trade.newMinAr})` });
        }
      } else if (cat === "furniture") {
        for (let i = 0; i < n; i++) {
          const sh = generateFurnitureShowroom();
          const sofa = generateFurnitureSofaConfig(countryObj);
          const custom = generateFurnitureCustomOrder(countryObj);
          const sw = generateFurnitureFabricSwatch();
          const del = generateFurnitureDeliverySlot();
          const asm = generateFurnitureAssembly(countryObj);
          const old = generateFurnitureOldRemoval(countryObj);
          const war = generateFurnitureWarranty();
          const mea = generateFurnitureRoomMeasure();
          const plan = generateFurniture3dPlan();
          const nur = generateFurnitureNurserySet(countryObj);
          const desk = generateFurnitureOfficeDesk(countryObj);
          const out2 = generateFurnitureOutdoorSet(countryObj);
          const quiz = generateFurnitureMattressQuiz();
          const bed = generateFurnitureBedFrame(countryObj);
          const ward = generateFurnitureWardrobe(countryObj);
          const din = generateFurnitureDiningTable(countryObj);
          const cof = generateFurnitureCoffeeTable(countryObj);
          const tv = generateFurnitureTvUnit(countryObj);
          const rug = generateFurnitureRugGuide();
          out.push({ key: `fsh-${i}`, labelKey: "datagen.f.showroom", en: `${sh.storeEn} (${sh.section}) — ${sh.designerAvail.en}`, ar: `${sh.storeAr} (${sh.section}) — ${sh.designerAvail.ar}` });
          out.push({ key: `fsofa-${i}`, labelKey: "datagen.f.sofaConfig", en: `${sofa.seats} ${sofa.fabricEn} ${sofa.color.en}, ${sofa.recliner.en} = ${sofa.priceEn}`, ar: `${sofa.seats} ${sofa.fabricAr} ${sofa.color.ar}، ${sofa.recliner.ar} = ${sofa.priceAr}` });
          out.push({ key: `fcustom-${i}`, labelKey: "datagen.f.customOrder", en: `${custom.itemEn} ${custom.fabricEn}, ${custom.leadWeeks} → dep ${custom.depositEn}`, ar: `${custom.itemAr} ${custom.fabricAr}، ${toArabicDigits(custom.leadWeeks)} ← عربون ${custom.depositAr}` });
          out.push({ key: `fsw-${i}`, labelKey: "datagen.f.fabricSwatch", en: `${sw.swatches} swatches till ${sw.borrowedTill} (${sw.deposit.en})`, ar: `${toArabicDigits(sw.swatches)} عينات حتى ${toArabicDigits(sw.borrowedTill)} (${sw.deposit.ar})` });
          out.push({ key: `fdel-${i}`, labelKey: "datagen.f.deliverySlot", en: `${del.day} ${del.window}, ${del.floor} (${del.elevator.en})`, ar: `${toArabicDigits(del.day)} ${del.window}، ${del.floor} (${del.elevator.ar})` });
          out.push({ key: `fasm-${i}`, labelKey: "datagen.f.assembly", en: `${asm.items} items, ${asm.techs} techs, ${asm.hours} = ${asm.priceEn}`, ar: `${toArabicDigits(asm.items)} قطع، ${asm.techs} فنيين، ${asm.hours} = ${asm.priceAr}` });
          out.push({ key: `fold-${i}`, labelKey: "datagen.f.oldRemoval", en: `${old.pieces} pcs → ${old.donate.en} ${old.feeEn}`, ar: `${toArabicDigits(old.pieces)} قطع ← ${old.donate.ar} ${old.feeAr}` });
          out.push({ key: `fwar-${i}`, labelKey: "datagen.f.furnitureWarranty", en: `${war.years} ${war.covers.en} (${war.claimNo})`, ar: `${war.years} ${war.covers.ar} (${war.claimNo})` });
          out.push({ key: `fmea-${i}`, labelKey: "datagen.f.roomMeasure", en: `${mea.room} ${mea.lengthM}×${mea.widthM} by ${mea.measurer} ${mea.date}`, ar: `${mea.room} ${mea.lengthM}×${mea.widthM} بواسطة ${mea.measurer} ${toArabicDigits(mea.date)}` });
          out.push({ key: `fplan-${i}`, labelKey: "datagen.f.roomPlan", en: `${plan.rooms} rooms, ${plan.revisions} revisions, ${plan.deliveryDays}`, ar: `${toArabicDigits(plan.rooms)} غرف، ${toArabicDigits(plan.revisions)} مراجعات، ${plan.deliveryDays}` });
          out.push({ key: `fnur-${i}`, labelKey: "datagen.f.nurserySet", en: `${nur.crib} + ${nur.changer} + ${nur.dresser} = ${nur.priceEn}`, ar: `${nur.crib} + ${nur.changer} + ${nur.dresser} = ${nur.priceAr}` });
          out.push({ key: `fdesk-${i}`, labelKey: "datagen.f.officeDesk", en: `${desk.topSize} ${desk.heightAdj.en} ${desk.cableTray.en} = ${desk.priceEn}`, ar: `${desk.topSize} ${desk.heightAdj.ar} ${desk.cableTray.ar} = ${desk.priceAr}` });
          out.push({ key: `fout-${i}`, labelKey: "datagen.f.outdoorSet", en: `${out2.table}, ${out2.chairs} chairs ${out2.weatherproof.en} = ${out2.priceEn}`, ar: `${out2.table}، ${out2.chairs} كراسي ${out2.weatherproof.ar} = ${out2.priceAr}` });
          out.push({ key: `fquiz-${i}`, labelKey: "datagen.f.mattressQuiz", en: `${quiz.sleepStyle.en} → ${quiz.firmness} (${quiz.trialNights} trial)`, ar: `${quiz.sleepStyle.ar} ← ${quiz.firmness} (${quiz.trialNights} تجربة)` });
          out.push({ key: `fbed-${i}`, labelKey: "datagen.f.bedFrame", en: `${bed.size} ${bed.storage.en} = ${bed.priceEn}`, ar: `${bed.size} ${bed.storage.ar} = ${bed.priceAr}` });
          out.push({ key: `fward-${i}`, labelKey: "datagen.f.wardrobe", en: `${ward.doors.en}, ${ward.mirror.en} = ${ward.priceEn}`, ar: `${ward.doors.ar}، ${ward.mirror.ar} = ${ward.priceAr}` });
          out.push({ key: `fdin-${i}`, labelKey: "datagen.f.diningTable", en: `${din.seats} seats ${din.extendable.en} = ${din.priceEn}`, ar: `${din.seats} مقاعد ${din.extendable.ar} = ${din.priceAr}` });
          out.push({ key: `fcof-${i}`, labelKey: "datagen.f.coffeeTable", en: `${cof.shape} ${cof.liftTop.en} = ${cof.priceEn}`, ar: `${cof.shape} ${cof.liftTop.ar} = ${cof.priceAr}` });
          out.push({ key: `ftv-${i}`, labelKey: "datagen.f.tvUnit", en: `${tv.screenInchMax} ${tv.cableMgmt.en} ${tv.floating.en} = ${tv.priceEn}`, ar: `${tv.screenInchMax} ${tv.cableMgmt.ar} ${tv.floating.ar} = ${tv.priceAr}` });
          out.push({ key: `frug-${i}`, labelKey: "datagen.f.rugGuide", en: `Room ${rug.roomM} → rug ${rug.rugM} (${rug.pileLow.en})`, ar: `غرفة ${rug.roomM} ← سجادة ${rug.rugM} (${rug.pileLow.ar})` });
        }
      } else if (cat === "vehiclecare") {
        for (let i = 0; i < n; i++) {
          const wash = generateVehicleWash(countryObj);
          const det = generateVehicleDetail(countryObj);
          const cer = generateVehicleCeramic(countryObj);
          const ppf = generateVehiclePpf(countryObj);
          const tint = generateVehicleTint(countryObj);
          const pol = generateVehiclePolish(countryObj);
          const intr = generateVehicleInterior(countryObj);
          const bay = generateVehicleEngineBay(countryObj);
          const odor = generateVehicleOdor(countryObj);
          const hl = generateVehicleHeadlight(countryObj);
          const mem = generateVehicleMembership(countryObj);
          const mob = generateVehicleMobileWash(countryObj);
          const fleet = generateVehicleFleetWash(countryObj);
          const prep = generateVehicleShowroomPrep();
          const ram = generateVehicleRamadanOffer(countryObj);
          const wl = generateVehicleWaterless();
          const ub = generateVehicleUnderbody();
          const wax = generateVehicleWaxSealant(countryObj);
          const chk = generateVehicleChecklist();
          const ref = generateVehicleReferral(countryObj);
          out.push({ key: `vwash-${i}`, labelKey: "datagen.f.carWash", en: `${wash.packageEn} ${wash.priceEn} (${wash.durationMin})`, ar: `${wash.packageAr} ${wash.priceAr} (${wash.durationMin})` });
          out.push({ key: `vdet-${i}`, labelKey: "datagen.f.detailing", en: `${det.level} ${det.steps} steps ${det.hours} = ${det.priceEn}`, ar: `${det.level} ${det.steps} خطوة ${det.hours} = ${det.priceAr}` });
          out.push({ key: `vcer-${i}`, labelKey: "datagen.f.ceramicCoat", en: `${cer.years} ${cer.hardness} [${cer.warranty.en}] ${cer.priceEn}, cure ${cer.cureHrs}`, ar: `${cer.years} ${cer.hardness} [${cer.warranty.ar}] ${cer.priceAr}، تصلب ${cer.cureHrs}` });
          out.push({ key: `vppf-${i}`, labelKey: "datagen.f.ppf", en: `${ppf.panel.en} ${ppf.film} = ${ppf.priceEn}`, ar: `${ppf.panel.ar} ${ppf.film} = ${ppf.priceAr}` });
          out.push({ key: `vtint-${i}`, labelKey: "datagen.f.windowTint", en: `${tint.vltPct} ${tint.warranty} = ${tint.priceEn}`, ar: `${tint.vltPct} ${tint.warranty} = ${tint.priceAr}` });
          out.push({ key: `vpol-${i}`, labelKey: "datagen.f.paintPolish", en: `${pol.stage} removes ${pol.swirlRemovalPct} = ${pol.priceEn}`, ar: `${pol.stage} يزيل ${toArabicDigits(pol.swirlRemovalPct)} = ${pol.priceAr}` });
          out.push({ key: `vint-${i}`, labelKey: "datagen.f.interiorDetail", en: `${intr.seats.en} + ${intr.shampoo} + ${intr.steam.en} = ${intr.priceEn}`, ar: `${intr.seats.ar} + ${intr.shampoo} + ${intr.steam.ar} = ${intr.priceAr}` });
          out.push({ key: `vbay-${i}`, labelKey: "datagen.f.engineBay", en: `${bay.degrease} + ${bay.dressing.en} = ${bay.priceEn} [${bay.safeWash.en}]`, ar: `${bay.degrease} + ${bay.dressing.ar} = ${bay.priceAr} [${bay.safeWash.ar}]` });
          out.push({ key: `vodor-${i}`, labelKey: "datagen.f.odorRemoval", en: `${odor.sourceEn}: ${odor.ozoneHrs} ozone = ${odor.priceEn}`, ar: `${odor.sourceAr}: ${odor.ozoneHrs} أوزون = ${odor.priceAr}` });
          out.push({ key: `vhl-${i}`, labelKey: "datagen.f.headlightRestore", en: `${hl.restoreVsReplace.en} = ${hl.priceEn} (${hl.warrantyMo})`, ar: `${hl.restoreVsReplace.ar} = ${hl.priceAr} (${hl.warrantyMo})` });
          out.push({ key: `vmem-${i}`, labelKey: "datagen.f.washMembership", en: `${mem.washesPerMo}/mo = ${mem.priceEn} (${mem.rollover.en})`, ar: `${mem.washesPerMo}/شهر = ${mem.priceAr} (${mem.rollover.ar})` });
          out.push({ key: `vmob-${i}`, labelKey: "datagen.f.mobileWash", en: `${mob.location.en} ${mob.waterless.en} ${mob.priceEn} @${mob.slot}`, ar: `${mob.location.ar} ${mob.waterless.ar} ${mob.priceAr} @${toArabicDigits(mob.slot)}` });
          out.push({ key: `vfleet-${i}`, labelKey: "datagen.f.fleetWash", en: `${fleet.vehicles} cars × ${fleet.perUnitEn} ${fleet.frequency.en} (${fleet.contract})`, ar: `${toArabicDigits(fleet.vehicles)} سيارات × ${fleet.perUnitAr} ${fleet.frequency.ar} (${fleet.contract})` });
          out.push({ key: `vprep-${i}`, labelKey: "datagen.f.showroomPrep", en: `${prep.dealership}: ${prep.cars} cars × ${prep.perCar.en} (${prep.checklist.en})`, ar: `${prep.dealership}: ${toArabicDigits(prep.cars)} سيارات × ${prep.perCar.ar} (${prep.checklist.ar})` });
          out.push({ key: `vram-${i}`, labelKey: "datagen.f.ramadanOffer", en: `${ram.packageEn} ${ram.discountPct} off till ${ram.validTill}`, ar: `${ram.packageAr} خصم ${toArabicDigits(ram.discountPct)} حتى ${ram.validTill}` });
          out.push({ key: `vwl-${i}`, labelKey: "datagen.f.waterlessWash", en: `${wl.litersSaved} saved with ${wl.sprayBrand} = ${wl.priceEn}`, ar: `توفير ${wl.litersSaved} مع ${wl.sprayBrand} = ${wl.priceAr}` });
          out.push({ key: `vub-${i}`, labelKey: "datagen.f.underbodyCoat", en: `${ub.rustProof.en} ${ub.warrantyYrs} = ${ub.priceEn}`, ar: `${ub.rustProof.ar} ${ub.warrantyYrs} = ${ub.priceAr}` });
          out.push({ key: `vwax-${i}`, labelKey: "datagen.f.waxSealant", en: `${wax.months} beading = ${wax.priceEn}`, ar: `${wax.months} تخرز = ${wax.priceAr}` });
          out.push({ key: `vchk-${i}`, labelKey: "datagen.f.walkaroundVideo", en: chk.en, ar: chk.ar });
          out.push({ key: `vref-${i}`, labelKey: "datagen.f.referralCredit", en: `Friend ${ref.friendGets}, you ${ref.youGet} [${ref.code}]`, ar: `صديق ${ref.friendGets}، لك ${ref.youGet} [${ref.code}]` });
        }
      } else if (cat === "leisure") {
        for (let i = 0; i < n; i++) {
          const bowl = generateLeisureBowlingLane(countryObj);
          const ice = generateLeisureIceRink(countryObj);
          const tramp = generateLeisureTrampoline(countryObj);
          const laser = generateLeisureLaserTag(countryObj);
          const kart = generateLeisureKarting(countryObj);
          const arc = generateLeisureArcadeCard();
          const vr = generateLeisureVrZone(countryObj);
          const esc = generateLeisureEscapeRoom(countryObj);
          const kar = generateLeisureKaraoke(countryObj);
          const mini = generateLeisureMiniGolf(countryObj);
          const bil = generateLeisureBilliards(countryObj);
          const dart = generateLeisureDarts();
          const tt = generateLeisureTableTennis(countryObj);
          const ah = generateLeisureAirHockey();
          const bday = generateLeisureBirthdayPackage(countryObj);
          const pass = generateLeisureSeasonPass2(countryObj);
          const lock = generateLeisureLockerRental(countryObj);
          const socks = generateLeisureSockRule();
          const score = generateLeisureScoreCard();
          const rain = generateLeisureRainCheck();
          out.push({ key: `lbowl-${i}`, labelKey: "datagen.f.bowlingLane", en: `${bowl.lane}: ${bowl.players} players, ${bowl.games} = ${bowl.priceEn} (shoes ${bowl.shoeSizes})`, ar: `${bowl.lane}: ${bowl.players} لاعبين، ${bowl.games} = ${bowl.priceAr} (أحذية ${bowl.shoeSizes})` });
          out.push({ key: `lice-${i}`, labelKey: "datagen.f.iceRink", en: `${ice.session.en} size ${ice.skateSize} = ${ice.priceEn}`, ar: `${ice.session.ar} مقاس ${ice.skateSize} = ${ice.priceAr}` });
          out.push({ key: `ltramp-${i}`, labelKey: "datagen.f.trampoline", en: `${tramp.minutes} (${tramp.socks.en}, ${tramp.waiver.en}) = ${tramp.priceEn}`, ar: `${tramp.minutes} (${tramp.socks.ar}، ${tramp.waiver.ar}) = ${tramp.priceAr}` });
          out.push({ key: `llaser-${i}`, labelKey: "datagen.f.laserTag", en: `${laser.arena}: ${laser.vests} vests, ${laser.durationMin} = ${laser.priceEn}`, ar: `${laser.arena}: ${laser.vests} سترات، ${laser.durationMin} = ${laser.priceAr}` });
          out.push({ key: `lkart-${i}`, labelKey: "datagen.f.karting", en: `${kart.trackM} × ${kart.laps} laps (${kart.license.en}) = ${kart.priceEn}`, ar: `${kart.trackM} × ${kart.laps} لفات (${kart.license.ar}) = ${kart.priceAr}` });
          out.push({ key: `larc-${i}`, labelKey: "datagen.f.arcadeCard", en: `${arc.cardNo}: ${arc.credits} credits +${arc.bonusPct}`, ar: `${arc.cardNo}: ${toArabicDigits(arc.credits)} رصيد +${arc.bonusPct}` });
          out.push({ key: `lvr-${i}`, labelKey: "datagen.f.vrZone", en: `${vr.title} ${vr.minutes} min ${vr.ageMin}+ = ${vr.priceEn}`, ar: `${vr.title} ${vr.minutes} د ${vr.ageMin}+ = ${vr.priceAr}` });
          out.push({ key: `lesc-${i}`, labelKey: "datagen.f.escapeRoom", en: `${esc.theme.en} 2–${esc.team} best ${esc.bestTime} = ${esc.priceEn}`, ar: `${esc.theme.ar} 2–${esc.team} أفضل ${esc.bestTime} = ${esc.priceAr}` });
          out.push({ key: `lkara-${i}`, labelKey: "datagen.f.karaokeRoom", en: `${kar.room} ${kar.hours} ${kar.mics} mics = ${kar.priceEn}`, ar: `${kar.room} ${kar.hours} ${kar.mics} مايكات = ${kar.priceAr}` });
          out.push({ key: `lmini-${i}`, labelKey: "datagen.f.miniGolf", en: `${mini.holes} holes ${mini.parTotal} = ${mini.priceEn}`, ar: `${mini.holes} حفر ${mini.parTotal} = ${mini.priceAr}` });
          out.push({ key: `lbil-${i}`, labelKey: "datagen.f.billiards", en: `${bil.tableNo} ${bil.type.en} ${bil.perHourEn} (${bil.cueDeposit.en})`, ar: `${bil.tableNo} ${bil.type.ar} ${bil.perHourAr} (${bil.cueDeposit.ar})` });
          out.push({ key: `ldart-${i}`, labelKey: "datagen.f.darts", en: `${dart.ocheM} ${dart.board} (${dart.perGame.en})`, ar: `${dart.ocheM} ${dart.board} (${dart.perGame.ar})` });
          out.push({ key: `ltt-${i}`, labelKey: "datagen.f.tableTennis", en: `${tt.tables} tables, ${tt.batHire.en}, ${tt.perHourEn}`, ar: `${tt.tables} طاولات، ${tt.batHire.ar}، ${tt.perHourAr}` });
          out.push({ key: `lah-${i}`, labelKey: "datagen.f.airHockey", en: `${ah.table}: ${ah.pucks} = ${ah.perGameEn}`, ar: `${ah.table}: ${ah.pucks} = ${ah.perGameAr}` });
          out.push({ key: `lbday-${i}`, labelKey: "datagen.f.venueBirthday", en: `${bday.kids} kids, ${bday.rooms.en}, ${bday.hosts} hosts = ${bday.priceEn}`, ar: `${toArabicDigits(bday.kids)} أطفال، ${bday.rooms.ar}، ${bday.hosts} مشرفين = ${bday.priceAr}` });
          out.push({ key: `lpass-${i}`, labelKey: "datagen.f.seasonPass2", en: `${pass.parks} parks ${pass.blackout.en} = ${pass.priceEn}`, ar: `${pass.parks} حدائق ${pass.blackout.ar} = ${pass.priceAr}` });
          out.push({ key: `llock-${i}`, labelKey: "datagen.f.dayLocker", en: `${lock.size} = ${lock.dayRateEn} (${lock.deposit.en})`, ar: `${lock.size} = ${lock.dayRateAr} (${lock.deposit.ar})` });
          out.push({ key: `lsocks-${i}`, labelKey: "datagen.f.sockRule", en: socks.en, ar: socks.ar });
          out.push({ key: `lscore-${i}`, labelKey: "datagen.f.fecScoreCard", en: `${score.game}: ${score.winner} ${score.margin}`, ar: `${score.game}: ${score.winner} ${toArabicDigits(score.margin)}` });
          out.push({ key: `lrain-${i}`, labelKey: "datagen.f.rainCheck", en: rain.en, ar: rain.ar });
        }
      } else if (cat === "pharmacy") {
        for (let i = 0; i < n; i++) {
          const otc = generatePharmacyOtc();
          const ref = generatePharmacyRefill();
          const nrx = generatePharmacyNewRx();
          const pa = generatePharmacyPriorAuth();
          const comp = generatePharmacyCompounding(countryObj);
          const blis = generatePharmacyBlisterPack();
          const del = generatePharmacyDelivery(countryObj);
          const clm = generatePharmacyInsuranceClaim(countryObj);
          const gen = generatePharmacyGenericSwap(countryObj);
          const intr = generatePharmacyInteractionCheck();
          const vax = generatePharmacyVaccineSlot();
          const bp = generatePharmacyBpCheck();
          const sug = generatePharmacySugarCheck();
          const wt = generatePharmacyWeightScale();
          const con = generatePharmacyConsultation();
          const ret = generatePharmacyReturns();
          const loy = generatePharmacyLoyalty();
          const oncall = generatePharmacyOnCall();
          const shortage = generatePharmacyShortage();
          const audit = generatePharmacyExpiryAudit();
          out.push({ key: `potc-${i}`, labelKey: "datagen.f.otcPick", en: `${otc.symptomEn} -> ${otc.productEn} (${otc.dose})`, ar: `${otc.symptomAr} <- ${otc.productAr} (${otc.dose})` });
          out.push({ key: `pref-${i}`, labelKey: "datagen.f.refillStatus", en: `${ref.rxNo}: ${ref.refillsLeft} left, ready ${ref.readyBy} @${ref.branchEn}`, ar: `${ref.rxNo}: الباقي ${toArabicDigits(ref.refillsLeft)}، جاهز ${toArabicDigits(ref.readyBy)} @${ref.branchAr}` });
          out.push({ key: `pnrx-${i}`, labelKey: "datagen.f.newRx", en: `${nrx.rxNo} ${nrx.doctorEn} wait ${nrx.waitMin} (${nrx.counseling.en})`, ar: `${nrx.rxNo} ${nrx.doctorAr} انتظار ${toArabicDigits(nrx.waitMin)} (${nrx.counseling.ar})` });
          out.push({ key: `ppa-${i}`, labelKey: "datagen.f.priorAuth", en: `${pa.drug}: ${pa.status.en} (${pa.days})`, ar: `${pa.drug}: ${pa.status.ar} (${pa.days})` });
          out.push({ key: `pcomp-${i}`, labelKey: "datagen.f.compounding", en: `${comp.formulaEn} ${comp.daysSupply} = ${comp.priceEn}`, ar: `${comp.formulaAr} ${comp.daysSupply} = ${comp.priceAr}` });
          out.push({ key: `pblis-${i}`, labelKey: "datagen.f.blisterPack", en: `${blis.compartments} from ${blis.startDate}`, ar: `${blis.compartments} من ${toArabicDigits(blis.startDate)}` });
          out.push({ key: `pdel-${i}`, labelKey: "datagen.f.pharmacyDelivery", en: `${del.orderNo} ETA ${del.eta} ${del.feeEn} (${del.coldChain.en})`, ar: `${del.orderNo} الوصول ${toArabicDigits(del.eta)} ${del.feeAr} (${del.coldChain.ar})` });
          out.push({ key: `pclm-${i}`, labelKey: "datagen.f.insuranceClaimRx", en: `${clm.claimNo}: covered ${clm.coveredEn}, you pay ${clm.copayEn} (${clm.status.en})`, ar: `${clm.claimNo}: المغطى ${clm.coveredAr}، تدفع ${clm.copayAr} (${clm.status.ar})` });
          out.push({ key: `pgen-${i}`, labelKey: "datagen.f.genericSwap", en: `${gen.brandEn} -> ${gen.genericEn} (${gen.saveEn})`, ar: `${gen.brandAr} <- ${gen.genericAr} (${gen.saveAr})` });
          out.push({ key: `pint-${i}`, labelKey: "datagen.f.interactionCheck", en: `${intr.drugA} + ${intr.drugB}: ${intr.severity.en} — ${intr.advice.en}`, ar: `${intr.drugA} + ${intr.drugB}: ${intr.severity.ar} — ${intr.advice.ar}` });
          out.push({ key: `pvax-${i}`, labelKey: "datagen.f.vaccineSlot", en: `${vax.vaccineEn} @${vax.branchEn} ${vax.slot} (${vax.cert.en})`, ar: `${vax.vaccineAr} @${vax.branchAr} ${toArabicDigits(vax.slot)} (${vax.cert.ar})` });
          out.push({ key: `pbp-${i}`, labelKey: "datagen.f.bpCheck", en: `${bp.sys}/${bp.dia} — ${bp.flag.en} (${bp.advice.en})`, ar: `${toArabicDigits(bp.sys)}/${toArabicDigits(bp.dia)} — ${bp.flag.ar} (${bp.advice.ar})` });
          out.push({ key: `psug-${i}`, labelKey: "datagen.f.sugarCheck", en: `Fasting ${sug.fasting} [${sug.stripLot}] — ${sug.advice.en}`, ar: `صائم ${toArabicDigits(sug.fasting)} [${sug.stripLot}] — ${sug.advice.ar}` });
          out.push({ key: `pwt-${i}`, labelKey: "datagen.f.weightCheck", en: `${wt.weightKg}, ${wt.heightCm} (${wt.band.en})`, ar: `${toArabicDigits(wt.weightKg)}، ${toArabicDigits(wt.heightCm)} (${wt.band.ar})` });
          out.push({ key: `pcon-${i}`, labelKey: "datagen.f.consultation", en: `${con.topicEn} ${con.minutes} (${con.lang.en})`, ar: `${con.topicAr} ${con.minutes} (${con.lang.ar})` });
          out.push({ key: `pret-${i}`, labelKey: "datagen.f.returnWindow", en: `${ret.windowDays} (${ret.condition.en})`, ar: `${toArabicDigits(ret.windowDays)} (${ret.condition.ar})` });
          out.push({ key: `ploy-${i}`, labelKey: "datagen.f.pharmacyLoyalty", en: `${loy.points} (${loy.tier.en})`, ar: `${toArabicDigits(loy.points)} (${loy.tier.ar})` });
          out.push({ key: `poncall-${i}`, labelKey: "datagen.f.onCallPharmacy", en: `${oncall.branchEn} ${oncall.phone}`, ar: `${oncall.branchAr} ${toArabicDigits(oncall.phone)}` });
          out.push({ key: `pshort-${i}`, labelKey: "datagen.f.shortageAlt", en: `${shortage.drug}: ${shortage.option.en} (ETA ${shortage.eta})`, ar: `${shortage.drug}: ${shortage.option.ar} (الوصول ${toArabicDigits(shortage.eta)})` });
          out.push({ key: `paudit-${i}`, labelKey: "datagen.f.expiryAudit", en: `${audit.monthsLeft} or less: ${audit.discount} off`, ar: `${toArabicDigits(audit.monthsLeft)} أو أقل: خصم ${toArabicDigits(audit.discount)}` });
        }
      } else if (cat === "maternity") {
        for (let i = 0; i < n; i++) {
          const bk = generateMaternityBooking();
          const dd = generateMaternityDueDate();
          const us = generateMaternityUltrasound(countryObj);
          const tri = generateMaternityTrimesterPlan();
          const labs = generateMaternityBloodPanel();
          const ogtt = generateMaternityGlucoseTest();
          const bpl = generateMaternityBirthPlan();
          const bag = generateMaternityHospitalBag();
          const cls = generateMaternityClasses(countryObj);
          const nut = generateMaternityNutrition();
          const leave = generateMaternityLeaveLetter();
          const ped = generateMaternityPediatrician();
          const bvax = generateMaternityBabyVaccine();
          const pv = generateMaternityPostnatalVisit();
          const lact = generateMaternityLactationConsult();
          const mood = generateMaternityMoodCheck();
          const photo = generateMaternityBellyPhoto();
          const mname = generateMaternityNameShortlist();
          const tour = generateMaternityHospitalTour();
          const dis = generateMaternityDischargePack();
          out.push({ key: `mbk-${i}`, labelKey: "datagen.f.antenatalBooking", en: `${bk.hospitalEn} ${bk.week} — ${bk.doctorEn}`, ar: `${bk.hospitalAr} ${toArabicDigits(bk.week)} — ${bk.doctorAr}` });
          out.push({ key: `mdd-${i}`, labelKey: "datagen.f.dueDate", en: `EDD ${dd.edd} (${dd.weeksAlong} along, LMP ${dd.lmp})`, ar: `الموعد ${toArabicDigits(dd.edd)} (${toArabicDigits(dd.weeksAlong)}، آخر دورة ${toArabicDigits(dd.lmp)})` });
          out.push({ key: `mus-${i}`, labelKey: "datagen.f.ultrasound", en: `${us.typeEn} ${us.weeks} = ${us.priceEn}`, ar: `${us.typeAr} ${us.weeks} = ${us.priceAr}` });
          out.push({ key: `mtri-${i}`, labelKey: "datagen.f.trimesterPlan", en: `${tri.trimester}: ${tri.cadence.en}, next ${tri.nextDate}`, ar: `${tri.trimester}: ${tri.cadence.ar}، التالي ${toArabicDigits(tri.nextDate)}` });
          out.push({ key: `mlab-${i}`, labelKey: "datagen.f.maternityLabs", en: `${labs.cbc.en}, group ${labs.group} (${labs.antibody.en})`, ar: `${labs.cbc.ar}، الفصيلة ${labs.group} (${labs.antibody.ar})` });
          out.push({ key: `mogtt-${i}`, labelKey: "datagen.f.glucoseTest", en: `${ogtt.slot} fasting (${ogtt.instructions.en})`, ar: `${toArabicDigits(ogtt.slot)} صائمة (${ogtt.instructions.ar})` });
          out.push({ key: `mbp-${i}`, labelKey: "datagen.f.birthPlan", en: `${bpl.placeEn} + ${bpl.companion.en} + ${bpl.skinToSkin.en}`, ar: `${bpl.placeAr} + ${bpl.companion.ar} + ${bpl.skinToSkin.ar}` });
          out.push({ key: `mbag-${i}`, labelKey: "datagen.f.hospitalBag", en: `${bag.packed}/${bag.total} packed`, ar: `${toArabicDigits(bag.packed)}/${toArabicDigits(bag.total)} محزم` });
          out.push({ key: `mcls-${i}`, labelKey: "datagen.f.birthClass", en: `${cls.sessions} sessions ${cls.partnerTicket.en} = ${cls.priceEn}`, ar: `${toArabicDigits(cls.sessions)} حصص ${cls.partnerTicket.ar} = ${cls.priceAr}` });
          out.push({ key: `mnut-${i}`, labelKey: "datagen.f.pregnancyNutrition", en: `${nut.ironMg} iron, ${nut.folicMcg} folic (${nut.gainRange})`, ar: `حديد ${nut.ironMg}، فوليك ${nut.folicMcg} (${nut.gainRange})` });
          out.push({ key: `mlv-${i}`, labelKey: "datagen.f.leaveLetter", en: `Starts ${leave.startDate}, ${leave.durationWeeks}`, ar: `تبدأ ${toArabicDigits(leave.startDate)}، ${leave.durationWeeks}` });
          out.push({ key: `mped-${i}`, labelKey: "datagen.f.pediatrician", en: `${ped.clinicEn}, first visit ${ped.firstVisit}`, ar: `${ped.clinicAr}، أول زيارة ${ped.firstVisit}` });
          out.push({ key: `mbv-${i}`, labelKey: "datagen.f.babyVaccine", en: `${bvax.vaccine} ${bvax.slot}`, ar: `${bvax.vaccine} ${toArabicDigits(bvax.slot)}` });
          out.push({ key: `mpv-${i}`, labelKey: "datagen.f.postnatalVisit", en: `${pv.day}: mother ${pv.motherCheck.en} / baby ${pv.babyCheck.en}`, ar: `${pv.day}: الأم ${pv.motherCheck.ar} / الطفل ${pv.babyCheck.ar}` });
          out.push({ key: `mlact-${i}`, labelKey: "datagen.f.lactationConsult", en: `${lact.latchScore} latch, next ${lact.nextSession}`, ar: `الالتقام ${lact.latchScore}، التالي ${toArabicDigits(lact.nextSession)}` });
          out.push({ key: `mmood-${i}`, labelKey: "datagen.f.moodCheck", en: `${mood.scoreBand.en} — ${mood.note.en}`, ar: `${mood.scoreBand.ar} — ${mood.note.ar}` });
          out.push({ key: `mphoto-${i}`, labelKey: "datagen.f.bellyPhoto", en: `${photo.week}: ${photo.setting.en} (${photo.theme})`, ar: `${photo.week}: ${photo.setting.ar} (${photo.theme})` });
          out.push({ key: `mnames-${i}`, labelKey: "datagen.f.nameShortlist", en: mname.names, ar: mname.names });
          out.push({ key: `mtour-${i}`, labelKey: "datagen.f.hospitalTour", en: `${tour.slot}: ${tour.wards}`, ar: `${toArabicDigits(tour.slot)}: ${tour.wards}` });
          out.push({ key: `mdis-${i}`, labelKey: "datagen.f.dischargePack", en: `${dis.meds} / follow-ups ${dis.followups} / ${dis.hotline}`, ar: `${dis.meds} / متابعات ${toArabicDigits(dis.followups)} / ${dis.hotline}` });
        }
      } else if (cat === "florist") {
        for (let i = 0; i < n; i++) {
          const bq = generateFloristBouquet(countryObj);
          const occ = generateFloristOccasion();
          const sub = generateFloristSubscription(countryObj);
          const same = generateFloristSameDay();
          const vase = generateFloristVase();
          const card = generateFloristCardMessage();
          const arch = generateFloristWeddingArch(countryObj);
          const car = generateFloristCarDecoration(countryObj);
          const stage = generateFloristStageBackdrop(countryObj);
          const cond = generateFloristCondolenceStand();
          const dried = generateFloristDriedMix();
          const plant = generateFloristPlantGift(countryObj);
          const orch = generateFloristOrchid(countryObj);
          const rose = generateFloristRoseDozen(countryObj);
          const season = generateFloristSeasonal();
          const fphoto = generateFloristPhotoBeforeDelivery();
          const subst = generateFloristSubstitutionPolicy();
          const fstamp = generateFloristLoyaltyStamp();
          const corp = generateFloristCorporateAccount();
          const care = generateFloristCareTips();
          out.push({ key: `fbq-${i}`, labelKey: "datagen.f.bouquet", en: `${bq.styleEn} ${bq.stems} stems, ${bq.wrap.en} = ${bq.priceEn}`, ar: `${bq.styleAr} ${toArabicDigits(bq.stems)} ساقًا، ${bq.wrap.ar} = ${bq.priceAr}` });
          out.push({ key: `focc-${i}`, labelKey: "datagen.f.occasion", en: occ.en, ar: occ.ar });
          out.push({ key: `fsub-${i}`, labelKey: "datagen.f.flowerSubscription", en: `${sub.stems}/week ${sub.day} = ${sub.priceEn}`, ar: `${toArabicDigits(sub.stems)}/أسبوع ${sub.day} = ${sub.priceAr}` });
          out.push({ key: `fsame-${i}`, labelKey: "datagen.f.sameDay", en: `Order by ${same.cutoff} (${same.feeEn}) — ${same.zones}`, ar: `اطلب بحلول ${same.cutoff} (${same.feeAr}) — ${same.zones}` });
          out.push({ key: `fvase-${i}`, labelKey: "datagen.f.vaseOption", en: `${vase.included.en} + ${vase.waterSachet.en}`, ar: `${vase.included.ar} + ${vase.waterSachet.ar}` });
          out.push({ key: `fcard-${i}`, labelKey: "datagen.f.cardMessage", en: `“${card.en}”`, ar: `«${card.ar}»` });
          out.push({ key: `farch-${i}`, labelKey: "datagen.f.weddingArch", en: `${arch.stems} stems ${arch.colors} ${arch.setupHrs} setup = ${arch.priceEn}`, ar: `${toArabicDigits(arch.stems)} ساقًا ${arch.colors} تركيب ${arch.setupHrs} = ${arch.priceAr}` });
          out.push({ key: `fcar-${i}`, labelKey: "datagen.f.carDecoration", en: `${car.ribbons} ${car.fresh.en} (${car.model}) = ${car.priceEn}`, ar: `${car.ribbons} ${car.fresh.ar} (${car.model}) = ${car.priceAr}` });
          out.push({ key: `fstage-${i}`, labelKey: "datagen.f.stageBackdrop", en: `${stage.panels} panels ${stage.standRental.en} = ${stage.priceEn}`, ar: `${toArabicDigits(stage.panels)} ألواح ${stage.standRental.ar} = ${stage.priceAr}` });
          out.push({ key: `fcond-${i}`, labelKey: "datagen.f.condolenceStand", en: `${cond.size.en} (${cond.ribbonText.en})`, ar: `${cond.size.ar} (${cond.ribbonText.ar})` });
          out.push({ key: `fdried-${i}`, labelKey: "datagen.f.driedMix", en: `${dried.mix} — vase life ${dried.vaseLife}`, ar: `${dried.mix} — تدوم ${dried.vaseLife}` });
          out.push({ key: `fplant-${i}`, labelKey: "datagen.f.plantGift", en: `${plant.plantEn} + ${plant.careCard.en} = ${plant.priceEn}`, ar: `${plant.plantAr} + ${plant.careCard.ar} = ${plant.priceAr}` });
          out.push({ key: `forch-${i}`, labelKey: "datagen.f.orchid", en: `${orch.stems} ${orch.grade} = ${orch.priceEn}`, ar: `${toArabicDigits(orch.stems)} ${orch.grade} = ${orch.priceAr}` });
          out.push({ key: `frose-${i}`, labelKey: "datagen.f.roseDozen", en: `${rose.colorEn} ${rose.stemCm} = ${rose.priceEn}`, ar: `${rose.colorAr} ${rose.stemCm} = ${rose.priceAr}` });
          out.push({ key: `fseason-${i}`, labelKey: "datagen.f.seasonalPick", en: season.en, ar: season.ar });
          out.push({ key: `fphoto-${i}`, labelKey: "datagen.f.arrangementPhoto", en: fphoto.en, ar: fphoto.ar });
          out.push({ key: `fsubst-${i}`, labelKey: "datagen.f.substitutionPolicy", en: subst.en, ar: subst.ar });
          out.push({ key: `floy-${i}`, labelKey: "datagen.f.loyaltyStamp", en: `${fstamp.stamps} (${fstamp.reward.en})`, ar: `${toArabicDigits(fstamp.stamps)} (${fstamp.reward.ar})` });
          out.push({ key: `fcorp-${i}`, labelKey: "datagen.f.corporateAccount", en: `${corp.minOrderEn} min, ${corp.invoiceTerms} terms, c/o ${corp.contact}`, ar: `${corp.minOrderAr} حد أدنى، ${corp.invoiceTerms} شروط، عناية ${corp.contact}` });
          out.push({ key: `fcare-${i}`, labelKey: "datagen.f.flowerCare", en: care.en, ar: care.ar });
        }
      } else if (cat === "moving") {
        for (let i = 0; i < n; i++) {
          const sur = generateMovingSurvey();
          const quo = generateMovingQuote(countryObj);
          const pack = generateMovingPacking();
          const box = generateMovingBoxes(countryObj);
          const truck = generateMovingTruck();
          const stairs = generateMovingStairsFee(countryObj);
          const valu = generateMovingValuation(countryObj);
          const unit = generateMovingStorageUnit(countryObj);
          const sin = generateMovingStorageIn();
          const sout = generateMovingStorageOut();
          const dasm = generateMovingDisassembly();
          const unp = generateMovingUnpacking();
          const clean = generateMovingCleaningBundle(countryObj);
          const acc = generateMovingAcCurtains(countryObj);
          const perm = generateMovingParkingPermit(countryObj);
          const elev = generateMovingElevatorBooking();
          const ld = generateMovingLongDistance(countryObj);
          const im = generateMovingInternational();
          const mclaim = generateMovingClaim(countryObj);
          const rev = generateMovingReview();
          out.push({ key: `msurv-${i}`, labelKey: "datagen.f.moveSurvey", en: `${sur.method.en}: ${sur.rooms}, ${sur.volumeM3} on ${sur.date}`, ar: `${sur.method.ar}: ${sur.rooms}، ${sur.volumeM3} بتاريخ ${toArabicDigits(sur.date)}` });
          out.push({ key: `mquo-${i}`, labelKey: "datagen.f.moveQuote", en: `${quo.rooms} ${quo.floor} (${quo.elevator.en}) ${quo.distanceKm} = ${quo.priceEn}`, ar: `${quo.rooms} ${quo.floor} (${quo.elevator.ar}) ${quo.distanceKm} = ${quo.priceAr}` });
          out.push({ key: `mpack-${i}`, labelKey: "datagen.f.packingLevel", en: `${pack.level.en}: ${pack.materials}, ${pack.crew} crew, ${pack.boxes} boxes`, ar: `${pack.level.ar}: ${pack.materials}، ${pack.crew} عمال، ${toArabicDigits(pack.boxes)} كراتين` });
          out.push({ key: `mbox-${i}`, labelKey: "datagen.f.movingBoxes", en: `${box.small}S/${box.med}M/${box.wardrobe}W + ${box.tape} tape = ${box.priceEn}`, ar: `${toArabicDigits(box.small)}ص/${toArabicDigits(box.med)}م/${toArabicDigits(box.wardrobe)}ع + ${toArabicDigits(box.tape)} لاصق = ${box.priceAr}` });
          out.push({ key: `mtrk-${i}`, labelKey: "datagen.f.movingTruck", en: `${truck.size} ${truck.crew} crew x ${truck.trips} trip(s)`, ar: `${truck.size} ${truck.crew} عمال × ${toArabicDigits(truck.trips)} نقلات` });
          out.push({ key: `mstair-${i}`, labelKey: "datagen.f.stairsFee", en: `${stairs.floors}: ${stairs.perFlightEn}/flight`, ar: `${stairs.floors}: ${stairs.perFlightAr}/دور` });
          out.push({ key: `mval-${i}`, labelKey: "datagen.f.moveValuation", en: `Declared ${valu.declaredEn} (${valu.coverage}) → premium ${valu.premiumEn}`, ar: `المصرح ${valu.declaredAr} (${valu.coverage}) ← قسط ${valu.premiumAr}` });
          out.push({ key: `munit-${i}`, labelKey: "datagen.f.storageUnit", en: `${unit.size} ${unit.climate.en} ${unit.priceEn} (${unit.access})`, ar: `${unit.size} ${unit.climate.ar} ${unit.priceAr} (${unit.access})` });
          out.push({ key: `msin-${i}`, labelKey: "datagen.f.storageIn", en: `${sin.items} items, ${sin.sealNo} (${sin.firstMonth.en})`, ar: `${toArabicDigits(sin.items)} قطعة، ${sin.sealNo} (${sin.firstMonth.ar})` });
          out.push({ key: `msout-${i}`, labelKey: "datagen.f.storageOut", en: `${sout.noticeDays} notice (${sout.finalCheck.en})`, ar: `إشعار ${toArabicDigits(sout.noticeDays)} (${sout.finalCheck.ar})` });
          out.push({ key: `mdis-${i}`, labelKey: "datagen.f.disassembly", en: `${dasm.beds} beds + ${dasm.wardrobes} wardrobes, ${dasm.tools} (${dasm.timeHrs})`, ar: `${toArabicDigits(dasm.beds)} أسرة + ${toArabicDigits(dasm.wardrobes)} خزائن، ${dasm.tools} (${dasm.timeHrs})` });
          out.push({ key: `munp-${i}`, labelKey: "datagen.f.unpacking", en: `${unp.rooms} rooms @${unp.boxesPerDay}/day (${unp.debris.en})`, ar: `${unp.rooms} غرف @${toArabicDigits(unp.boxesPerDay)}/يوم (${unp.debris.ar})` });
          out.push({ key: `mclean-${i}`, labelKey: "datagen.f.moveCleaning", en: `${clean.rooms} rooms deep clean ${clean.addons} = ${clean.priceEn}`, ar: `${clean.rooms} غرف تنظيف عميق ${clean.addons} = ${clean.priceAr}` });
          out.push({ key: `macc-${i}`, labelKey: "datagen.f.acCurtains", en: `${acc.units} AC + ${acc.curtains} curtains = ${acc.priceEn}`, ar: `${toArabicDigits(acc.units)} مكيفات + ${acc.curtains} ستائر = ${acc.priceAr}` });
          out.push({ key: `mperm-${i}`, labelKey: "datagen.f.parkingPermit", en: `${perm.zone} ${perm.date} ${perm.feeEn}`, ar: `${perm.zone} ${toArabicDigits(perm.date)} ${perm.feeAr}` });
          out.push({ key: `melev-${i}`, labelKey: "datagen.f.elevatorBooking", en: `${elev.slot} (${elev.depositEn})`, ar: `${toArabicDigits(elev.slot)} (${elev.depositAr})` });
          out.push({ key: `mld-${i}`, labelKey: "datagen.f.longDistance", en: `${ld.fromEn}→${ld.toEn} ${ld.km} ${ld.nights} nights = ${ld.priceEn}`, ar: `${ld.fromAr}←${ld.toAr} ${ld.km} ${ld.nights} ليالٍ = ${ld.priceAr}` });
          out.push({ key: `mintl-${i}`, labelKey: "datagen.f.intlMove", en: `${im.countryEn} ${im.cbm} ${im.mode.en} (${im.customsNote.en})`, ar: `${im.countryAr} ${im.cbm} ${im.mode.ar} (${im.customsNote.ar})` });
          out.push({ key: `mclaim-${i}`, labelKey: "datagen.f.moveClaim", en: `${mclaim.item}: assessed ${mclaim.assessedEn}, paid ${mclaim.payoutEn} (${mclaim.status.en})`, ar: `${mclaim.item}: قُيّم ${mclaim.assessedAr}، دُفع ${mclaim.payoutAr} (${mclaim.status.ar})` });
          out.push({ key: `mrev-${i}`, labelKey: "datagen.f.moverReview", en: `${rev.crew} ${rev.punctual} — ${rev.care} ★${rev.stars}`, ar: `${rev.crew} ${rev.punctual} — ${rev.care} ★${toArabicDigits(rev.stars)}` });
        }
      } else if (cat === "bakery") {
        for (let i = 0; i < n; i++) {
          const bread = generateBakeryDailyBread(countryObj);
          const sour = generateBakerySourdoughPreorder(countryObj);
          const cake = generateBakeryCustomCake(countryObj);
          const taste = generateBakeryCakeTasting(countryObj);
          const wed = generateBakeryWeddingCake(countryObj);
          const cup = generateBakeryCupcakeBox(countryObj);
          const cro = generateBakeryCroissantBox(countryObj);
          const kun = generateBakeryKunafaTray(countryObj);
          const gf = generateBakeryGlutenFree(countryObj);
          const top = generateBakeryCakeTopper();
          const mac = generateBakeryMacaronBox(countryObj);
          const bclass = generateBakeryBakeClass(countryObj);
          const cater = generateBakeryCatering(countryObj);
          const bsub = generateBakerySubscription(countryObj);
          const alg = generateBakeryAllergenInfo();
          const dayold = generateBakeryDayOld();
          const whole = generateBakeryWholesale();
          const cook = generateBakeryCustomCookies(countryObj);
          const maa = generateBakeryMaamoulBox(countryObj);
          const bloy = generateBakeryLoyaltyCard();
          out.push({ key: `bbread-${i}`, labelKey: "datagen.f.dailyBread", en: `${bread.breadEn} baked ${bread.bakeTime} = ${bread.priceEn}`, ar: `${bread.breadAr} خُبز ${bread.bakeTime} = ${bread.priceAr}` });
          out.push({ key: `bsour-${i}`, labelKey: "datagen.f.sourdoughPreorder", en: `${sour.loaf} loaf, pickup ${sour.pickupDay} = ${sour.priceEn}`, ar: `رغيف ${sour.loaf}، الاستلام ${sour.pickupDay} = ${sour.priceAr}` });
          out.push({ key: `bcake-${i}`, labelKey: "datagen.f.customCake", en: `${cake.servings} servings ${cake.flavor.en} + ${cake.filling.en} = ${cake.priceEn}`, ar: `${toArabicDigits(cake.servings)} حصص ${cake.flavor.ar} + ${cake.filling.ar} = ${cake.priceAr}` });
          out.push({ key: `btaste-${i}`, labelKey: "datagen.f.cakeTasting", en: `${taste.slots}, ${taste.flavors} (${taste.feeEn})`, ar: `${taste.slots}، ${taste.flavors} (${taste.feeAr})` });
          out.push({ key: `bwed-${i}`, labelKey: "datagen.f.weddingCake", en: `${wed.tiers} tiers, ${wed.servings} servings = ${wed.priceEn}`, ar: `${toArabicDigits(wed.tiers)} أدوار، ${toArabicDigits(wed.servings)} حصة = ${wed.priceAr}` });
          out.push({ key: `bcup-${i}`, labelKey: "datagen.f.cupcakeBox", en: `${cup.count} pcs ${cup.assortment.en} = ${cup.priceEn}`, ar: `${toArabicDigits(cup.count)} قطع ${cup.assortment.ar} = ${cup.priceAr}` });
          out.push({ key: `bcro-${i}`, labelKey: "datagen.f.croissantBox", en: `${cro.count} pcs ${cro.butter} = ${cro.priceEn}`, ar: `${toArabicDigits(cro.count)} قطع ${cro.butter} = ${cro.priceAr}` });
          out.push({ key: `bkun-${i}`, labelKey: "datagen.f.kunafaTray", en: `${kun.size} ${kun.cheese.en} = ${kun.priceEn}`, ar: `${kun.size} ${kun.cheese.ar} = ${kun.priceAr}` });
          out.push({ key: `bgf-${i}`, labelKey: "datagen.f.glutenFree", en: `${gf.productEn} (${gf.cert.en}) = ${gf.priceEn}`, ar: `${gf.productAr} (${gf.cert.ar}) = ${gf.priceAr}` });
          out.push({ key: `btop-${i}`, labelKey: "datagen.f.cakeTopper", en: `${top.theme.en}: “${top.message}”`, ar: `${top.theme.ar}: «${top.message}»` });
          out.push({ key: `bmac-${i}`, labelKey: "datagen.f.macaronBox", en: `${mac.count} pcs ${mac.flavors} = ${mac.priceEn}`, ar: `${toArabicDigits(mac.count)} قطع ${mac.flavors} = ${mac.priceAr}` });
          out.push({ key: `bclass-${i}`, labelKey: "datagen.f.bakeClass", en: `${bclass.topicEn} ${bclass.seats} seats = ${bclass.priceEn}`, ar: `${bclass.topicAr} ${toArabicDigits(bclass.seats)} مقاعد = ${bclass.priceAr}` });
          out.push({ key: `bcater-${i}`, labelKey: "datagen.f.bakeryCatering", en: `${cater.event.en} ${cater.dozens} dozen ${cater.delivery.en} = ${cater.priceEn}`, ar: `${cater.event.ar} ${toArabicDigits(cater.dozens)} درزن ${cater.delivery.ar} = ${cater.priceAr}` });
          out.push({ key: `bsub-${i}`, labelKey: "datagen.f.bakerySubscription", en: `${bsub.boxEn} ${bsub.day} = ${bsub.priceEn}`, ar: `${bsub.boxAr} ${bsub.day} = ${bsub.priceAr}` });
          out.push({ key: `balg-${i}`, labelKey: "datagen.f.allergenInfo", en: `${alg.item}: ${alg.contains.en} (${alg.note.en})`, ar: `${alg.item}: ${alg.contains.ar} (${alg.note.ar})` });
          out.push({ key: `bday-${i}`, labelKey: "datagen.f.dayOldDiscount", en: `${dayold.discount} off from ${dayold.fromTime}`, ar: `خصم ${toArabicDigits(dayold.discount)} من ${dayold.fromTime}` });
          out.push({ key: `bwhole-${i}`, labelKey: "datagen.f.wholesaleAccount", en: `${whole.minOrderEn} min, ${whole.terms}, c/o ${whole.contact}`, ar: `${whole.minOrderAr} حد أدنى، ${whole.terms}، عناية ${whole.contact}` });
          out.push({ key: `bcook-${i}`, labelKey: "datagen.f.customCookies", en: `${cook.dozens} dozen ${cook.theme.en} = ${cook.priceEn}`, ar: `${toArabicDigits(cook.dozens)} درزن ${cook.theme.ar} = ${cook.priceAr}` });
          out.push({ key: `bmaa-${i}`, labelKey: "datagen.f.maamoulBox", en: `${maa.occasion.en} ${maa.filling.en} = ${maa.priceEn}`, ar: `${maa.occasion.ar} ${maa.filling.ar} = ${maa.priceAr}` });
          out.push({ key: `bloy-${i}`, labelKey: "datagen.f.bakeryLoyalty", en: `${bloy.stamps} (${bloy.reward.en})`, ar: `${toArabicDigits(bloy.stamps)} (${bloy.reward.ar})` });
        }
      } else if (cat === "laundry") {
        for (let i = 0; i < n; i++) {
          const wf = generateLaundryWashFold(countryObj);
          const dc = generateLaundryDryClean(countryObj);
          const pr = generateLaundryPressOnly(countryObj);
          const pk = generateLaundryPickup();
          const dl = generateLaundryDelivery(countryObj);
          const ls = generateLaundrySubscription(countryObj);
          const st = generateLaundryStainTreatment();
          const cur = generateLaundryCurtainClean(countryObj);
          const car = generateLaundryCarpetClean(countryObj);
          const shoe = generateLaundryShoeCare(countryObj);
          const gown = generateLaundryGownPreserve(countryObj);
          const mem = generateLaundryMembership();
          const exp = generateLaundryExpress();
          const tick = generateLaundryTicket();
          const det = generateLaundryDetergent();
          const inv = generateLaundryInvoice(countryObj);
          const ab = generateLaundryAbayaCare(countryObj);
          const th = generateLaundryThobePress(countryObj);
          const bulk = generateLaundryBulkHotel(countryObj);
          const fb = generateLaundryFeedback();
          out.push({ key: `lwf-${i}`, labelKey: "datagen.f.washFold", en: `${wf.kg}kg ${wf.turnaround} = ${wf.priceEn}`, ar: `${toArabicDigits(wf.kg)}كغ ${wf.turnaround} = ${wf.priceAr}` });
          out.push({ key: `ldc-${i}`, labelKey: "datagen.f.laundryDryClean", en: `${dc.itemEn} ${dc.service.en} = ${dc.priceEn}`, ar: `${dc.itemAr} ${dc.service.ar} = ${dc.priceAr}` });
          out.push({ key: `lpr-${i}`, labelKey: "datagen.f.pressOnly", en: `${pr.items} press = ${pr.priceEn}`, ar: `${toArabicDigits(pr.items)} كي = ${pr.priceAr}` });
          out.push({ key: `lpk-${i}`, labelKey: "datagen.f.laundryPickup", en: `${pk.slot} @${pk.area.en} (${pk.driver})`, ar: `${toArabicDigits(pk.slot)} @${pk.area.ar} (${pk.driver})` });
          out.push({ key: `ldl-${i}`, labelKey: "datagen.f.laundryDelivery", en: `ETA ${dl.eta} ${dl.feeEn}`, ar: `الوصول ${toArabicDigits(dl.eta)} ${dl.feeAr}` });
          out.push({ key: `lls-${i}`, labelKey: "datagen.f.laundrySubscription", en: `${ls.bags} bags = ${ls.priceEn}`, ar: `${toArabicDigits(ls.bags)} أكياس = ${ls.priceAr}` });
          out.push({ key: `lst-${i}`, labelKey: "datagen.f.stainTreatment", en: `${st.stain.en}: ${st.method.en} (${st.surcharge})`, ar: `${st.stain.ar}: ${st.method.ar} (${st.surcharge})` });
          out.push({ key: `lcur-${i}`, labelKey: "datagen.f.curtainClean", en: `${cur.panels} panels = ${cur.priceEn}`, ar: `${toArabicDigits(cur.panels)} ستائر = ${cur.priceAr}` });
          out.push({ key: `lcar-${i}`, labelKey: "datagen.f.carpetClean", en: `${car.sqm} sqm = ${car.priceEn}`, ar: `${toArabicDigits(car.sqm)} م٢ = ${car.priceAr}` });
          out.push({ key: `lsho-${i}`, labelKey: "datagen.f.shoeCare", en: `${shoe.pairs} pair(s) = ${shoe.priceEn}`, ar: `${toArabicDigits(shoe.pairs)} أزواج = ${shoe.priceAr}` });
          out.push({ key: `lgow-${i}`, labelKey: "datagen.f.gownPreserve", en: `${gown.gown.en} ${gown.box} = ${gown.priceEn}`, ar: `${gown.gown.ar} ${gown.box} = ${gown.priceAr}` });
          out.push({ key: `lmem-${i}`, labelKey: "datagen.f.laundryMembership", en: `${mem.tier.en} (${mem.discount})`, ar: `${mem.tier.ar} (${toArabicDigits(mem.discount)})` });
          out.push({ key: `lexp-${i}`, labelKey: "datagen.f.expressLaundry", en: `${exp.hours} (${exp.surcharge})`, ar: `${toArabicDigits(exp.hours)} (${exp.surcharge})` });
          out.push({ key: `ltick-${i}`, labelKey: "datagen.f.laundryTicket", en: `${tick.ticketNo} ${tick.item}: ${tick.status.en}`, ar: `${tick.ticketNo} ${tick.item}: ${tick.status.ar}` });
          out.push({ key: `ldet-${i}`, labelKey: "datagen.f.detergentChoice", en: `${det.scent.en} + ${det.free.en}`, ar: `${det.scent.ar} + ${det.free.ar}` });
          out.push({ key: `linv-${i}`, labelKey: "datagen.f.laundryInvoice", en: `${inv.items}: ${inv.totalEn}, pay by ${inv.payBy}`, ar: `${toArabicDigits(inv.items)}: ${inv.totalAr}، الدفع بحلول ${toArabicDigits(inv.payBy)}` });
          out.push({ key: `lab-${i}`, labelKey: "datagen.f.abayaCare", en: `${ab.service.en} = ${ab.priceEn}`, ar: `${ab.service.ar} = ${ab.priceAr}` });
          out.push({ key: `lth-${i}`, labelKey: "datagen.f.thobePress", en: `${th.count}x thobe ${th.starch.en} = ${th.priceEn}`, ar: `${toArabicDigits(th.count)} ثياب ${th.starch.ar} = ${th.priceAr}` });
          out.push({ key: `lbulk-${i}`, labelKey: "datagen.f.bulkLaundry", en: `${bulk.property} ${bulk.kg} @${bulk.rateEn}`, ar: `${bulk.property} ${bulk.kg} @${bulk.rateAr}` });
          out.push({ key: `lfb-${i}`, labelKey: "datagen.f.laundryFeedback", en: `★${fb.stars} — ${fb.note.en}`, ar: `★${toArabicDigits(fb.stars)} — ${fb.note.ar}` });
        }
      } else if (cat === "events") {
        for (let i = 0; i < n; i++) {
          const ven = generateEventVenue(countryObj);
          const ec = generateEventCatering(countryObj);
          const eph = generateEventPhoto(countryObj);
          const dj = generateEventDj(countryObj);
          const dec = generateEventDecor(countryObj);
          const lig = generateEventLighting(countryObj);
          const invt = generateEventInvitation(countryObj);
          const rsvp = generateEventRsvp();
          const seat = generateEventSeating();
          const ag = generateEventAgenda();
          const spk = generateEventSpeaker();
          const spon = generateEventSponsor(countryObj);
          const pass = generateEventEntryPass(countryObj);
          const chk = generateEventChecklist();
          const vend = generateEventVendor();
          const cont = generateEventContract(countryObj);
          const liab = generateEventLiability(countryObj);
          const perm = generateEventPermit(countryObj);
          const tran = generateEventTransport();
          const efb = generateEventFeedback();
          out.push({ key: `evven-${i}`, labelKey: "datagen.f.eventVenue", en: `${ven.hallEn} ${ven.capacity} = ${ven.priceEn}`, ar: `${ven.hallAr} ${toArabicDigits(ven.capacity)} = ${ven.priceAr}` });
          out.push({ key: `evcat-${i}`, labelKey: "datagen.f.eventCatering", en: `${ec.guests} guests ${ec.menu.en} @${ec.priceEn}`, ar: `${toArabicDigits(ec.guests)} ضيوف ${ec.menu.ar} @${ec.priceAr}` });
          out.push({ key: `evph-${i}`, labelKey: "datagen.f.eventPhoto", en: `${eph.hours} ${eph.deliverables.en} = ${eph.priceEn}`, ar: `${toArabicDigits(eph.hours)} ${eph.deliverables.ar} = ${eph.priceAr}` });
          out.push({ key: `evdj-${i}`, labelKey: "datagen.f.eventDj", en: `${dj.hours} ${dj.equipment.en} = ${dj.priceEn}`, ar: `${toArabicDigits(dj.hours)} ${dj.equipment.ar} = ${dj.priceAr}` });
          out.push({ key: `evdec-${i}`, labelKey: "datagen.f.eventDecor", en: `${dec.theme.en} ${dec.items} = ${dec.priceEn}`, ar: `${dec.theme.ar} ${toArabicDigits(dec.items)} = ${dec.priceAr}` });
          out.push({ key: `evlig-${i}`, labelKey: "datagen.f.eventLighting", en: `${lig.package.en} = ${lig.priceEn}`, ar: `${lig.package.ar} = ${lig.priceAr}` });
          out.push({ key: `evinvt-${i}`, labelKey: "datagen.f.eventInvitation", en: `${invt.count} pcs ${invt.design.en} = ${invt.priceEn}`, ar: `${toArabicDigits(invt.count)} ${invt.design.ar} = ${invt.priceAr}` });
          out.push({ key: `evrsvp-${i}`, labelKey: "datagen.f.eventRsvp", en: `${rsvp.attending} attending (of ${rsvp.total})`, ar: `${toArabicDigits(rsvp.attending)} حاضرون (من ${toArabicDigits(rsvp.total)})` });
          out.push({ key: `evseat-${i}`, labelKey: "datagen.f.eventSeating", en: `${seat.tables} tables, ${seat.seats} seats`, ar: `${toArabicDigits(seat.tables)} طاولات، ${toArabicDigits(seat.seats)} مقاعد` });
          out.push({ key: `evag-${i}`, labelKey: "datagen.f.eventAgenda", en: `${ag.sessions}, ${ag.breaks}`, ar: `${toArabicDigits(ag.sessions)}، ${toArabicDigits(ag.breaks)}` });
          out.push({ key: `evspk-${i}`, labelKey: "datagen.f.eventSpeaker", en: `${spk.nameEn} on ${spk.topicEn} @${spk.slot}`, ar: `${spk.nameAr} عن ${spk.topicAr} @${toArabicDigits(spk.slot)}` });
          out.push({ key: `evspon-${i}`, labelKey: "datagen.f.eventSponsor", en: `${spon.tier.en} sponsor ${spon.logo.en} = ${spon.priceEn}`, ar: `راعٍ ${spon.tier.ar} ${spon.logo.ar} = ${spon.priceAr}` });
          out.push({ key: `evpass-${i}`, labelKey: "datagen.f.entryPass", en: `${pass.tier.en}: ${pass.perks.en} = ${pass.priceEn}`, ar: `${pass.tier.ar}: ${pass.perks.ar} = ${pass.priceAr}` });
          out.push({ key: `evchk-${i}`, labelKey: "datagen.f.eventChecklist", en: `${chk.done} done (of ${chk.total})`, ar: `${toArabicDigits(chk.done)} منجز (من ${toArabicDigits(chk.total)})` });
          out.push({ key: `evvend-${i}`, labelKey: "datagen.f.eventVendor", en: `${vend.vendor.en} — ${vend.service.en} (${vend.status.en})`, ar: `${vend.vendor.ar} — ${vend.service.ar} (${vend.status.ar})` });
          out.push({ key: `evcont-${i}`, labelKey: "datagen.f.eventContract", en: `Deposit ${cont.depositEn}, balance ${cont.balanceEn} by ${cont.date}`, ar: `عربون ${cont.depositAr}، الباقي ${cont.balanceAr} بحلول ${toArabicDigits(cont.date)}` });
          out.push({ key: `evliab-${i}`, labelKey: "datagen.f.eventLiability", en: `Cover ${liab.coverageEn} = ${liab.priceEn}`, ar: `تغطية ${liab.coverageAr} = ${liab.priceAr}` });
          out.push({ key: `evperm-${i}`, labelKey: "datagen.f.eventPermit", en: `${perm.type.en} @${perm.authority.en} (${perm.feeEn})`, ar: `${perm.type.ar} @${perm.authority.ar} (${perm.feeAr})` });
          out.push({ key: `evtran-${i}`, labelKey: "datagen.f.eventTransport", en: `${tran.buses} bus(es) for ${tran.guests}`, ar: `${toArabicDigits(tran.buses)} حافلات لـ ${toArabicDigits(tran.guests)}` });
          out.push({ key: `evefb-${i}`, labelKey: "datagen.f.eventFeedback", en: `★${efb.score} — ${efb.highlight.en}`, ar: `★${toArabicDigits(efb.score)} — ${efb.highlight.ar}` });
        }
      } else if (cat === "security") {
        for (let i = 0; i < n; i++) {
          const grd = generateSecurityGuard();
          const pat = generateSecurityPatrol();
          const cctv = generateSecurityCctv(countryObj);
          const alm = generateSecurityAlarm(countryObj);
          const acc = generateSecurityAccessCard();
          const vis = generateSecurityVisitorLog();
          const inc = generateSecurityIncident();
          const esc = generateSecurityEscort();
          const gp = generateSecurityGatePass();
          const cr = generateSecurityControlRoom();
          const k9 = generateSecurityK9();
          const cover = generateSecurityEventCover(countryObj);
          const risk = generateSecurityRiskSurvey();
          const trn = generateSecurityTraining();
          const uni = generateSecurityUniform(countryObj);
          const sinv = generateSecurityInvoice(countryObj);
          const cp = generateSecurityCheckpoint();
          const dr = generateSecurityDroneWatch();
          const fw = generateSecurityFireWatch();
          const grev = generateSecurityReview();
          out.push({ key: `sggrd-${i}`, labelKey: "datagen.f.guardShift", en: `${grd.shift.en} @${grd.site.en} x${grd.count}`, ar: `${grd.shift.ar} @${grd.site.ar} ×${toArabicDigits(grd.count)}` });
          out.push({ key: `sgpat-${i}`, labelKey: "datagen.f.securityPatrol", en: `${pat.route} every ${pat.interval} (${pat.report.en})`, ar: `${pat.route} كل ${toArabicDigits(pat.interval)} (${pat.report.ar})` });
          out.push({ key: `sgcctv-${i}`, labelKey: "datagen.f.cctvKit", en: `${cctv.cameras}, ${cctv.retention} retention = ${cctv.priceEn}`, ar: `${toArabicDigits(cctv.cameras)}، حفظ ${toArabicDigits(cctv.retention)} = ${cctv.priceAr}` });
          out.push({ key: `sgalm-${i}`, labelKey: "datagen.f.alarmSystem", en: `${alm.zones} zones ${alm.monitoring.en} = ${alm.feeEn}`, ar: `${toArabicDigits(alm.zones)} مناطق ${alm.monitoring.ar} = ${alm.feeAr}` });
          out.push({ key: `sgacc-${i}`, labelKey: "datagen.f.accessCard", en: `${acc.holder} (${acc.level.en}), exp ${acc.expiry}`, ar: `${acc.holder} (${acc.level.ar})، تنتهي ${toArabicDigits(acc.expiry)}` });
          out.push({ key: `sgvis-${i}`, labelKey: "datagen.f.visitorLog", en: `${vis.visitor} → ${vis.host} @${vis.time}`, ar: `${vis.visitor} ← ${vis.host} @${toArabicDigits(vis.time)}` });
          out.push({ key: `sginc-${i}`, labelKey: "datagen.f.securityIncident", en: `${inc.type.en} [${inc.severity.en}]: ${inc.action.en}`, ar: `${inc.type.ar} [${inc.severity.ar}]: ${inc.action.ar}` });
          out.push({ key: `sgesc-${i}`, labelKey: "datagen.f.securityEscort", en: `${esc.client}: ${esc.route} (${esc.vehicle})`, ar: `${esc.client}: ${esc.route} (${esc.vehicle})` });
          out.push({ key: `sggp-${i}`, labelKey: "datagen.f.visitorGatePass", en: `${gp.plate} ${gp.purpose.en}, valid ${gp.validity}`, ar: `${gp.plate} ${gp.purpose.ar}، صالح ${toArabicDigits(gp.validity)}` });
          out.push({ key: `sgcr-${i}`, labelKey: "datagen.f.controlRoom", en: `${cr.operators} operator(s), ${cr.screens} screens`, ar: `${toArabicDigits(cr.operators)} مشغلين، ${toArabicDigits(cr.screens)} شاشات` });
          out.push({ key: `sgk9-${i}`, labelKey: "datagen.f.k9Unit", en: `${k9.dogs} dog(s), ${k9.sweeps}`, ar: `${toArabicDigits(k9.dogs)} كلاب، ${toArabicDigits(k9.sweeps)}` });
          out.push({ key: `sgcov-${i}`, labelKey: "datagen.f.eventCover", en: `${cover.event.en}: ${cover.guards} guards ${cover.hours} = ${cover.priceEn}`, ar: `${cover.event.ar}: ${toArabicDigits(cover.guards)} حراس ${cover.hours} = ${cover.priceAr}` });
          out.push({ key: `sgrisk-${i}`, labelKey: "datagen.f.riskSurvey", en: `${risk.site}: ${risk.threats} (${risk.rating})`, ar: `${risk.site}: ${toArabicDigits(risk.threats)} (${risk.rating})` });
          out.push({ key: `sgtrn-${i}`, labelKey: "datagen.f.guardTraining", en: `${trn.course.en} ${trn.hours} (${trn.cert.en})`, ar: `${trn.course.ar} ${toArabicDigits(trn.hours)} (${trn.cert.ar})` });
          out.push({ key: `sguni-${i}`, labelKey: "datagen.f.guardUniform", en: `${uni.sets} = ${uni.priceEn}`, ar: `${toArabicDigits(uni.sets)} = ${uni.priceAr}` });
          out.push({ key: `sginv-${i}`, labelKey: "datagen.f.securityInvoice", en: `${sinv.hours}h @${sinv.rateEn} = ${sinv.totalEn}`, ar: `${toArabicDigits(sinv.hours)}ساعة @${sinv.rateAr} = ${sinv.totalAr}` });
          out.push({ key: `sgcp-${i}`, labelKey: "datagen.f.checkpoint", en: `${cp.location.en} — ${cp.lanes} lane(s)`, ar: `${cp.location.ar} — ${toArabicDigits(cp.lanes)} مسارات` });
          out.push({ key: `sgdr-${i}`, labelKey: "datagen.f.droneWatch", en: `${dr.area} per ${dr.flightTime}`, ar: `${toArabicDigits(dr.area)} لكل ${toArabicDigits(dr.flightTime)}` });
          out.push({ key: `sgfw-${i}`, labelKey: "datagen.f.fireWatch", en: `${fw.site} — ${fw.hours}`, ar: `${fw.site} — ${toArabicDigits(fw.hours)}` });
          out.push({ key: `sgrev-${i}`, labelKey: "datagen.f.guardReview", en: `${grev.site} ${grev.punctual} — ${grev.care} ★${grev.stars}`, ar: `${grev.site} ${grev.punctual} — ${grev.care} ★${toArabicDigits(grev.stars)}` });
        }
      } else if (cat === "coffee") {
        for (let i = 0; i < n; i++) {
          const esp = generateCoffeeEspresso(countryObj);
          const brew = generateCoffeeBrewBar();
          const beans = generateCoffeeBeans(countryObj);
          const csub = generateCoffeeSubscription(countryObj);
          const grind = generateCoffeeGrinder();
          const art = generateCoffeeLatteArt();
          const cold = generateCoffeeColdBrew(countryObj);
          const pour = generateCoffeePourOver();
          const roast = generateCoffeeRoastery(countryObj);
          const bclass = generateCoffeeBaristaClass(countryObj);
          const mach = generateCoffeeMachine(countryObj);
          const cup = generateCoffeeCupping();
          const decaf = generateCoffeeDecaf(countryObj);
          const qahwa = generateCoffeeCardamom(countryObj);
          const dal = generateCoffeeDallahSet(countryObj);
          const cloy = generateCoffeeLoyalty();
          const ccat = generateCoffeeCatering(countryObj);
          const dthru = generateCoffeeDriveThru();
          const alt = generateCoffeeAltMilk(countryObj);
          const flight = generateCoffeeTastingFlight(countryObj);
          out.push({ key: `cesp-${i}`, labelKey: "datagen.f.espressoShot", en: `${esp.drinkEn} ${esp.size} = ${esp.priceEn}`, ar: `${esp.drinkAr} ${esp.size} = ${esp.priceAr}` });
          out.push({ key: `cbrew-${i}`, labelKey: "datagen.f.brewBar", en: `${brew.method.en} ${brew.beans} (${brew.time})`, ar: `${brew.method.ar} ${brew.beans} (${brew.time})` });
          out.push({ key: `cbeans-${i}`, labelKey: "datagen.f.coffeeBeans", en: `${beans.originEn} ${beans.roast.en} ${beans.weight} = ${beans.priceEn}`, ar: `${beans.originAr} ${beans.roast.ar} ${beans.weight} = ${beans.priceAr}` });
          out.push({ key: `csub-${i}`, labelKey: "datagen.f.coffeeSubscription", en: `${csub.bags} ${csub.frequency} = ${csub.priceEn}`, ar: `${toArabicDigits(csub.bags)} ${csub.frequency} = ${csub.priceAr}` });
          out.push({ key: `cgrind-${i}`, labelKey: "datagen.f.grindSetting", en: `${grind.grind.en} @${grind.dose}`, ar: `${grind.grind.ar} @${toArabicDigits(grind.dose)}` });
          out.push({ key: `cart-${i}`, labelKey: "datagen.f.latteArt", en: `${art.pattern.en} + ${art.milk.en}`, ar: `${art.pattern.ar} + ${art.milk.ar}` });
          out.push({ key: `ccold-${i}`, labelKey: "datagen.f.coldBrew", en: `${cold.hours} ${cold.size} = ${cold.priceEn}`, ar: `${toArabicDigits(cold.hours)} ${cold.size} = ${cold.priceAr}` });
          out.push({ key: `cpour-${i}`, labelKey: "datagen.f.pourOver", en: `${pour.dripper} ${pour.ratio} in ${pour.time}`, ar: `${pour.dripper} ${pour.ratio} خلال ${pour.time}` });
          out.push({ key: `croast-${i}`, labelKey: "datagen.f.roasteryBatch", en: `${roast.batch} roasted ${roast.roastDate} = ${roast.priceEn}`, ar: `${roast.batch} حُمّص ${toArabicDigits(roast.roastDate)} = ${roast.priceAr}` });
          out.push({ key: `cbclass-${i}`, labelKey: "datagen.f.baristaClass", en: `${bclass.topicEn} ${bclass.seats} seats = ${bclass.priceEn}`, ar: `${bclass.topicAr} ${toArabicDigits(bclass.seats)} مقاعد = ${bclass.priceAr}` });
          out.push({ key: `cmach-${i}`, labelKey: "datagen.f.espressoMachine", en: `${mach.model} ${mach.warranty} warranty = ${mach.priceEn}`, ar: `${mach.model} ضمان ${mach.warranty} = ${mach.priceAr}` });
          out.push({ key: `ccup-${i}`, labelKey: "datagen.f.cuppingSession", en: `${cup.samples} lots scored ${cup.score} on ${cup.date}`, ar: `${toArabicDigits(cup.samples)} عينات بتقييم ${toArabicDigits(cup.score)} بتاريخ ${toArabicDigits(cup.date)}` });
          out.push({ key: `cdecaf-${i}`, labelKey: "datagen.f.decafOption", en: `${decaf.method.en} decaf = ${decaf.priceEn}`, ar: `منزوع الكافيين ${decaf.method.ar} = ${decaf.priceAr}` });
          out.push({ key: `cqahwa-${i}`, labelKey: "datagen.f.cardamomQahwa", en: `${qahwa.drink.en} = ${qahwa.priceEn}`, ar: `${qahwa.drink.ar} = ${qahwa.priceAr}` });
          out.push({ key: `cdal-${i}`, labelKey: "datagen.f.dallahSet", en: `${dal.pot.en} + ${dal.cups} = ${dal.priceEn}`, ar: `${dal.pot.ar} + ${toArabicDigits(dal.cups)} = ${dal.priceAr}` });
          out.push({ key: `cloy-${i}`, labelKey: "datagen.f.coffeeLoyalty", en: `${cloy.stamps} (${cloy.reward.en})`, ar: `${toArabicDigits(cloy.stamps)} (${cloy.reward.ar})` });
          out.push({ key: `ccat-${i}`, labelKey: "datagen.f.coffeeCatering", en: `${ccat.guests} guests ${ccat.urns} = ${ccat.priceEn}`, ar: `${toArabicDigits(ccat.guests)} ضيوف ${ccat.urns} = ${ccat.priceAr}` });
          out.push({ key: `cdthru-${i}`, labelKey: "datagen.f.driveThruCoffee", en: `${dthru.lane}: ${dthru.order} ready in ${dthru.eta}`, ar: `${dthru.lane}: ${dthru.order} جاهز خلال ${toArabicDigits(dthru.eta)}` });
          out.push({ key: `calt-${i}`, labelKey: "datagen.f.altMilk", en: `${alt.milk.en} milk (${alt.surchargeEn})`, ar: `حليب ${alt.milk.ar} (${alt.surchargeAr})` });
          out.push({ key: `cflight-${i}`, labelKey: "datagen.f.tastingFlight", en: `${flight.shots}: ${flight.notes} = ${flight.priceEn}`, ar: `${flight.shots}: ${flight.notes} = ${flight.priceAr}` });
        }
      } else if (cat === "plumbing") {
        for (let i = 0; i < n; i++) {
          const leak = generatePlumbingLeakRepair(countryObj);
          const drain = generatePlumbingDrainClean(countryObj);
          const heat = generatePlumbingHeaterInstall(countryObj);
          const fix = generatePlumbingFixture(countryObj);
          const emg = generatePlumbingEmergency(countryObj);
          const quo = generatePlumbingQuote(countryObj);
          const insp = generatePlumbingInspection();
          const pipe = generatePlumbingPipeReplace(countryObj);
          const reno = generatePlumbingBathroomReno(countryObj);
          const wtest = generatePlumbingWaterTest();
          const pump = generatePlumbingPumpService(countryObj);
          const trap = generatePlumbingGreaseTrap(countryObj);
          const valve = generatePlumbingValveReplace(countryObj);
          const maint = generatePlumbingMaintenance(countryObj);
          const warr = generatePlumbingWarranty();
          const pinv = generatePlumbingInvoice(countryObj);
          const oncall = generatePlumbingOnCall();
          const save = generatePlumbingWaterSaving();
          const prev = generatePlumbingReview();
          const pre2 = generatePlumbingPreventive();
          out.push({ key: `pleak-${i}`, labelKey: "datagen.f.leakRepair", en: `${leak.location.en} (${leak.severity}) = ${leak.priceEn}`, ar: `${leak.location.ar} (${leak.severity}) = ${leak.priceAr}` });
          out.push({ key: `pdrain-${i}`, labelKey: "datagen.f.drainClean", en: `${drain.line}: ${drain.method} = ${drain.priceEn}`, ar: `${drain.line}: ${drain.method} = ${drain.priceAr}` });
          out.push({ key: `pheat-${i}`, labelKey: "datagen.f.heaterInstall", en: `${heat.liters} heater ${heat.warranty} = ${heat.priceEn}`, ar: `سخان ${heat.liters} ضمان ${heat.warranty} = ${heat.priceAr}` });
          out.push({ key: `pfix-${i}`, labelKey: "datagen.f.plumbingFixture", en: `${fix.itemEn} ${fix.brand} = ${fix.priceEn}`, ar: `${fix.itemAr} ${fix.brand} = ${fix.priceAr}` });
          out.push({ key: `pemg-${i}`, labelKey: "datagen.f.plumbingEmergency", en: `ETA ${emg.eta} ${emg.feeEn} (${emg.phone})`, ar: `الوصول ${toArabicDigits(emg.eta)} ${emg.feeAr} (${toArabicDigits(emg.phone)})` });
          out.push({ key: `pquo-${i}`, labelKey: "datagen.f.plumbingQuote", en: `${quo.job} ${quo.hours} = ${quo.priceEn}`, ar: `${quo.job} ${quo.hours} = ${quo.priceAr}` });
          out.push({ key: `pinsp-${i}`, labelKey: "datagen.f.plumbingInspection", en: `${insp.points} inspection ${insp.report.en} on ${insp.date}`, ar: `فحص ${toArabicDigits(insp.points)} ${insp.report.ar} بتاريخ ${toArabicDigits(insp.date)}` });
          out.push({ key: `ppipe-${i}`, labelKey: "datagen.f.pipeReplace", en: `${pipe.meters} ${pipe.material} = ${pipe.priceEn}`, ar: `${toArabicDigits(pipe.meters)} ${pipe.material} = ${pipe.priceAr}` });
          out.push({ key: `preno-${i}`, labelKey: "datagen.f.bathroomReno", en: `${reno.days}: ${reno.items} = ${reno.priceEn}`, ar: `${toArabicDigits(reno.days)}: ${reno.items} = ${reno.priceAr}` });
          out.push({ key: `pwtest-${i}`, labelKey: "datagen.f.waterTest", en: `${wtest.pressure} ${wtest.quality.en} (${wtest.note.en})`, ar: `${toArabicDigits(wtest.pressure)} ${wtest.quality.ar} (${wtest.note.ar})` });
          out.push({ key: `ppump-${i}`, labelKey: "datagen.f.pumpService", en: `${pump.hp} pump: ${pump.service} = ${pump.priceEn}`, ar: `مضخة ${pump.hp}: ${pump.service} = ${pump.priceAr}` });
          out.push({ key: `ptrap-${i}`, labelKey: "datagen.f.greaseTrap", en: `${trap.size} trap ${trap.schedule} clean = ${trap.priceEn}`, ar: `مصيدة ${trap.size} تنظيف ${trap.schedule} = ${trap.priceAr}` });
          out.push({ key: `pvalve-${i}`, labelKey: "datagen.f.valveReplace", en: `${valve.valves} valve(s) = ${valve.priceEn}`, ar: `${toArabicDigits(valve.valves)} صمامات = ${valve.priceAr}` });
          out.push({ key: `pmaint-${i}`, labelKey: "datagen.f.plumbingMaintenance", en: `${maint.visits} visits ${maint.discount} off = ${maint.priceEn}`, ar: `${toArabicDigits(maint.visits)} زيارات خصم ${maint.discount} = ${maint.priceAr}` });
          out.push({ key: `pwarr-${i}`, labelKey: "datagen.f.plumbingWarranty", en: `${warr.months} (${warr.coverage.en})`, ar: `${toArabicDigits(warr.months)} (${warr.coverage.ar})` });
          out.push({ key: `ppinv-${i}`, labelKey: "datagen.f.plumbingInvoice", en: `${pinv.items}: ${pinv.totalEn}, pay by ${pinv.payBy}`, ar: `${toArabicDigits(pinv.items)}: ${pinv.totalAr}، الدفع بحلول ${toArabicDigits(pinv.payBy)}` });
          out.push({ key: `poncall-${i}`, labelKey: "datagen.f.plumberOnCall", en: `${oncall.area.en} ${oncall.phone}`, ar: `${oncall.area.ar} ${toArabicDigits(oncall.phone)}` });
          out.push({ key: `psave-${i}`, labelKey: "datagen.f.plumbingSaving", en: `${save.devices} saves ${save.savePct}`, ar: `${save.devices} توفر ${toArabicDigits(save.savePct)}` });
          out.push({ key: `pprev-${i}`, labelKey: "datagen.f.plumberReview", en: `${prev.tech} ${prev.punctual} ★${prev.stars}`, ar: `${prev.tech} ${prev.punctual} ★${toArabicDigits(prev.stars)}` });
          out.push({ key: `ppre2-${i}`, labelKey: "datagen.f.preventiveVisit", en: `${pre2.drains} on ${pre2.date}`, ar: `${toArabicDigits(pre2.drains)} بتاريخ ${toArabicDigits(pre2.date)}` });
        }
      } else if (cat === "locksmith") {
        for (let i = 0; i < n; i++) {
          const out2 = generateLocksmithLockout(countryObj);
          const cut = generateLocksmithKeyCut(countryObj);
          const smart = generateLocksmithSmartLock(countryObj);
          const safe = generateLocksmithSafeOpen(countryObj);
          const cark = generateLocksmithCarKey(countryObj);
          const rek = generateLocksmithRekey(countryObj);
          const mast = generateLocksmithMasterKey();
          const clos = generateLocksmithDoorCloser(countryObj);
          const acs = generateLocksmithAccessSystem(countryObj);
          const cyl = generateLocksmithCylinderUpgrade(countryObj);
          const lemg = generateLocksmithEmergency(countryObj);
          const lquo = generateLocksmithQuote(countryObj);
          const linv = generateLocksmithInvoice(countryObj);
          const lwar = generateLocksmithWarranty();
          const aud = generateLocksmithSecurityAudit();
          const mbox = generateLocksmithMailbox(countryObj);
          const shut = generateLocksmithShutter(countryObj);
          const kbox = generateLocksmithKeyBox();
          const lrev = generateLocksmithReview();
          const loncall = generateLocksmithOnCall();
          out.push({ key: `kout-${i}`, labelKey: "datagen.f.lockoutService", en: `${out2.door.en}: ETA ${out2.eta} = ${out2.priceEn}`, ar: `${out2.door.ar}: الوصول ${toArabicDigits(out2.eta)} = ${out2.priceAr}` });
          out.push({ key: `kcut-${i}`, labelKey: "datagen.f.keyCutting", en: `${cut.blanks} key(s) = ${cut.priceEn}`, ar: `${toArabicDigits(cut.blanks)} مفاتيح = ${cut.priceAr}` });
          out.push({ key: `ksmart-${i}`, labelKey: "datagen.f.smartLock", en: `${smart.model} ${smart.install} = ${smart.priceEn}`, ar: `${smart.model} تركيب ${smart.install} = ${smart.priceAr}` });
          out.push({ key: `ksafe-${i}`, labelKey: "datagen.f.safeOpening", en: `${safe.safe.en}: ${safe.method} = ${safe.priceEn}`, ar: `${safe.safe.ar}: ${safe.method} = ${safe.priceAr}` });
          out.push({ key: `kcar-${i}`, labelKey: "datagen.f.carKey", en: `${cark.car} ${cark.chip.en} = ${cark.priceEn}`, ar: `${cark.car} ${cark.chip.ar} = ${cark.priceAr}` });
          out.push({ key: `krek-${i}`, labelKey: "datagen.f.rekeyService", en: `${rek.cylinders} cylinder(s) = ${rek.priceEn}`, ar: `${toArabicDigits(rek.cylinders)} سلندرات = ${rek.priceAr}` });
          out.push({ key: `kmast-${i}`, labelKey: "datagen.f.masterKey", en: `${mast.levels}, ${mast.suites}`, ar: `${toArabicDigits(mast.levels)}، ${toArabicDigits(mast.suites)}` });
          out.push({ key: `kclos-${i}`, labelKey: "datagen.f.doorCloser", en: `${clos.doors} door(s) = ${clos.priceEn}`, ar: `${toArabicDigits(clos.doors)} أبواب = ${clos.priceAr}` });
          out.push({ key: `kacs-${i}`, labelKey: "datagen.f.accessSystem", en: `${acs.doors} + ${acs.credentials} = ${acs.priceEn}`, ar: `${toArabicDigits(acs.doors)} + ${toArabicDigits(acs.credentials)} = ${acs.priceAr}` });
          out.push({ key: `kcyl-${i}`, labelKey: "datagen.f.cylinderUpgrade", en: `${cyl.grade} = ${cyl.priceEn}`, ar: `${cyl.grade} = ${cyl.priceAr}` });
          out.push({ key: `kemg-${i}`, labelKey: "datagen.f.locksmithEmergency", en: `ETA ${lemg.eta} ${lemg.night.en} = ${lemg.feeEn}`, ar: `الوصول ${toArabicDigits(lemg.eta)} ${lemg.night.ar} = ${lemg.feeAr}` });
          out.push({ key: `kquo-${i}`, labelKey: "datagen.f.locksmithQuote", en: `${lquo.job} = ${lquo.priceEn}`, ar: `${lquo.job} = ${lquo.priceAr}` });
          out.push({ key: `kinv-${i}`, labelKey: "datagen.f.locksmithInvoice", en: `${linv.items}: ${linv.totalEn}, pay by ${linv.payBy}`, ar: `${toArabicDigits(linv.items)}: ${linv.totalAr}، الدفع بحلول ${toArabicDigits(linv.payBy)}` });
          out.push({ key: `kwar-${i}`, labelKey: "datagen.f.locksmithWarranty", en: `${lwar.months} (${lwar.parts.en})`, ar: `${toArabicDigits(lwar.months)} (${lwar.parts.ar})` });
          out.push({ key: `kaud-${i}`, labelKey: "datagen.f.lockAudit", en: `${aud.doors}: ${aud.findings} (${aud.rating})`, ar: `${toArabicDigits(aud.doors)}: ${toArabicDigits(aud.findings)} (${aud.rating})` });
          out.push({ key: `kmbox-${i}`, labelKey: "datagen.f.mailboxLock", en: `${mbox.boxes} box(es) = ${mbox.priceEn}`, ar: `${toArabicDigits(mbox.boxes)} صناديق = ${mbox.priceAr}` });
          out.push({ key: `kshut-${i}`, labelKey: "datagen.f.shutterRepair", en: `${shut.shop} ${shut.motor.en} = ${shut.priceEn}`, ar: `${shut.shop} ${shut.motor.ar} = ${shut.priceAr}` });
          out.push({ key: `kkbox-${i}`, labelKey: "datagen.f.keyBox", en: `${kbox.keys}, code ${kbox.code}`, ar: `${toArabicDigits(kbox.keys)}، الرمز ${toArabicDigits(kbox.code)}` });
          out.push({ key: `krev-${i}`, labelKey: "datagen.f.locksmithReview", en: `${lrev.tech} ★${lrev.stars}`, ar: `${lrev.tech} ★${toArabicDigits(lrev.stars)}` });
          out.push({ key: `koncall-${i}`, labelKey: "datagen.f.locksmithOnCall", en: `${loncall.area.en} ${loncall.phone}`, ar: `${loncall.area.ar} ${toArabicDigits(loncall.phone)}` });
        }
      } else if (cat === "perfume") {
        for (let i = 0; i < n; i++) {
          const oud = generatePerfumeOudOil(countryObj);
          const att = generatePerfumeAttar(countryObj);
          const blend = generatePerfumeBlend(countryObj);
          const bot = generatePerfumeBottle(countryObj);
          const gift = generatePerfumeGiftSet(countryObj);
          const lay = generatePerfumeLayering();
          const musk = generatePerfumeMusk(countryObj);
          const bak = generatePerfumeBakhoor(countryObj);
          const samp = generatePerfumeSampleSet(countryObj);
          const pcon = generatePerfumeConsult();
          const ref = generatePerfumeRefill(countryObj);
          const eng = generatePerfumeEngraving(countryObj);
          const fav = generatePerfumeWeddingFavor(countryObj);
          const psub = generatePerfumeSubscription(countryObj);
          const auth = generatePerfumeAuthenticity();
          const pret = generatePerfumeReturn();
          const ploy = generatePerfumeLoyalty();
          const pcorp = generatePerfumeCorporate();
          const sil = generatePerfumeSillage();
          const srev = generatePerfumeReview();
          out.push({ key: `roud-${i}`, labelKey: "datagen.f.oudOil", en: `${oud.grade.en} ${oud.tola} = ${oud.priceEn}`, ar: `${oud.grade.ar} ${oud.tola} = ${oud.priceAr}` });
          out.push({ key: `ratt-${i}`, labelKey: "datagen.f.attarOil", en: `${att.scentEn} ${att.ml} = ${att.priceEn}`, ar: `${att.scentAr} ${att.ml} = ${att.priceAr}` });
          out.push({ key: `rblend-${i}`, labelKey: "datagen.f.scentBlend", en: `${blend.notes} ${blend.sessions} = ${blend.priceEn}`, ar: `${blend.notes} ${toArabicDigits(blend.sessions)} = ${blend.priceAr}` });
          out.push({ key: `rbot-${i}`, labelKey: "datagen.f.perfumeBottle", en: `${bot.ml} ${bot.engraving.en} = ${bot.priceEn}`, ar: `${bot.ml} ${bot.engraving.ar} = ${bot.priceAr}` });
          out.push({ key: `rgift-${i}`, labelKey: "datagen.f.perfumeGiftSet", en: `${gift.pieces} ${gift.wrap} = ${gift.priceEn}`, ar: `${toArabicDigits(gift.pieces)} ${gift.wrap} = ${gift.priceAr}` });
          out.push({ key: `rlay-${i}`, labelKey: "datagen.f.scentLayering", en: `${lay.combo.en} (${lay.advice.en})`, ar: `${lay.combo.ar} (${lay.advice.ar})` });
          out.push({ key: `rmusk-${i}`, labelKey: "datagen.f.muskTahara", en: `${musk.type.en} = ${musk.priceEn}`, ar: `${musk.type.ar} = ${musk.priceAr}` });
          out.push({ key: `rbak-${i}`, labelKey: "datagen.f.bakhoor", en: `${bak.weight} ${bak.scent} = ${bak.priceEn}`, ar: `${toArabicDigits(bak.weight)} ${bak.scent} = ${bak.priceAr}` });
          out.push({ key: `rsamp-${i}`, labelKey: "datagen.f.sampleSet", en: `${samp.vials} vials = ${samp.priceEn}`, ar: `${toArabicDigits(samp.vials)} عينات = ${samp.priceAr}` });
          out.push({ key: `rpcon-${i}`, labelKey: "datagen.f.scentConsult", en: `${pcon.minutes} (${pcon.lang.en})`, ar: `${pcon.minutes} (${pcon.lang.ar})` });
          out.push({ key: `rref-${i}`, labelKey: "datagen.f.perfumeRefill", en: `${ref.bottle} ${ref.ml} = ${ref.priceEn}`, ar: `${ref.bottle} ${ref.ml} = ${ref.priceAr}` });
          out.push({ key: `reng-${i}`, labelKey: "datagen.f.bottleEngraving", en: `“${eng.text}” ${eng.font} (${eng.feeEn})`, ar: `«${eng.text}» ${eng.font} (${eng.feeAr})` });
          out.push({ key: `rfav-${i}`, labelKey: "datagen.f.weddingFavor", en: `${fav.count} ${fav.scent} = ${fav.priceEn}`, ar: `${toArabicDigits(fav.count)} ${fav.scent} = ${fav.priceAr}` });
          out.push({ key: `rsub-${i}`, labelKey: "datagen.f.perfumeSubscription", en: `${psub.vials} ${psub.month} = ${psub.priceEn}`, ar: `${toArabicDigits(psub.vials)} ${psub.month} = ${psub.priceAr}` });
          out.push({ key: `rauth-${i}`, labelKey: "datagen.f.authenticityCert", en: `${auth.batch} (${auth.cert.en})`, ar: `${auth.batch} (${auth.cert.ar})` });
          out.push({ key: `rret-${i}`, labelKey: "datagen.f.perfumeReturn", en: `${pret.days} (${pret.condition.en})`, ar: `${toArabicDigits(pret.days)} (${pret.condition.ar})` });
          out.push({ key: `rloy-${i}`, labelKey: "datagen.f.perfumeLoyalty", en: `${ploy.points} (${ploy.tier.en})`, ar: `${toArabicDigits(ploy.points)} (${ploy.tier.ar})` });
          out.push({ key: `rcorp-${i}`, labelKey: "datagen.f.perfumeCorporate", en: `${pcorp.minOrderEn} min, ${pcorp.terms}, c/o ${pcorp.contact}`, ar: `${pcorp.minOrderAr} حد أدنى، ${pcorp.terms} شروط، عناية ${pcorp.contact}` });
          out.push({ key: `rsil-${i}`, labelKey: "datagen.f.sillageRating", en: `${sil.hours} ${sil.projection.en}`, ar: `${toArabicDigits(sil.hours)} ${sil.projection.ar}` });
          out.push({ key: `rsrev-${i}`, labelKey: "datagen.f.scentReview", en: `${srev.scent} ★${srev.stars} — ${srev.note.en}`, ar: `${srev.scent} ★${toArabicDigits(srev.stars)} — ${srev.note.ar}` });
        }
      } else if (cat === "tailor") {
        for (let i = 0; i < n; i++) {
          const th = generateTailorThobe(countryObj);
          const suit = generateTailorSuit(countryObj);
          const hem = generateTailorHem(countryObj);
          const tap = generateTailorTaper();
          const zip = generateTailorZipper(countryObj);
          const emb = generateTailorEmbroidery(countryObj);
          const bisht = generateTailorBisht(countryObj);
          const ab = generateTailorAbayaAlter(countryObj);
          const ch = generateTailorCurtainHem(countryObj);
          const exp = generateTailorExpress();
          const fab = generateTailorFabric(countryObj);
          const meas = generateTailorMeasurement();
          const wsuit = generateTailorWeddingSuit(countryObj);
          const uni = generateTailorUniformOrder(countryObj);
          const pat2 = generateTailorPatch(countryObj);
          const lin = generateTailorLining(countryObj);
          const but = generateTailorButton(countryObj);
          const tick = generateTailorTicket();
          const tinv = generateTailorInvoice(countryObj);
          const trev = generateTailorReview();
          out.push({ key: `tth-${i}`, labelKey: "datagen.f.tailorThobe", en: `${th.fabricEn} ${th.collar.en} = ${th.priceEn}`, ar: `${th.fabricAr} ${th.collar.ar} = ${th.priceAr}` });
          out.push({ key: `tsuit-${i}`, labelKey: "datagen.f.customSuit", en: `${suit.lapel} lapel ${suit.fittings} = ${suit.priceEn}`, ar: `ياقة ${suit.lapel} ${toArabicDigits(suit.fittings)} = ${suit.priceAr}` });
          out.push({ key: `them-${i}`, labelKey: "datagen.f.hemService", en: `${hem.items} hem = ${hem.priceEn}`, ar: `${toArabicDigits(hem.items)} تقصير = ${hem.priceAr}` });
          out.push({ key: `ttap-${i}`, labelKey: "datagen.f.taperService", en: `${tap.garment} ${tap.inches}`, ar: `${tap.garment} ${tap.inches}` });
          out.push({ key: `tzip-${i}`, labelKey: "datagen.f.zipperReplace", en: `${zip.garment} zipper = ${zip.priceEn}`, ar: `سحاب ${zip.garment} = ${zip.priceAr}` });
          out.push({ key: `temb-${i}`, labelKey: "datagen.f.monogramStitch", en: `${emb.monogram} ${emb.thread} = ${emb.priceEn}`, ar: `${emb.monogram} ${emb.thread} = ${emb.priceAr}` });
          out.push({ key: `tbisht-${i}`, labelKey: "datagen.f.bishtTrim", en: `Bisht ${bisht.trim.en} = ${bisht.priceEn}`, ar: `بشت ${bisht.trim.ar} = ${bisht.priceAr}` });
          out.push({ key: `tab-${i}`, labelKey: "datagen.f.abayaAlteration", en: `${ab.service.en} = ${ab.priceEn}`, ar: `${ab.service.ar} = ${ab.priceAr}` });
          out.push({ key: `tch-${i}`, labelKey: "datagen.f.curtainHemming", en: `${ch.panels} panels = ${ch.priceEn}`, ar: `${toArabicDigits(ch.panels)} ستائر = ${ch.priceAr}` });
          out.push({ key: `texp-${i}`, labelKey: "datagen.f.expressTailor", en: `${exp.hours} (${exp.surcharge})`, ar: `${toArabicDigits(exp.hours)} (${exp.surcharge})` });
          out.push({ key: `tfab-${i}`, labelKey: "datagen.f.fabricMeter", en: `${fab.meters} ${fab.type} = ${fab.priceEn}`, ar: `${toArabicDigits(fab.meters)} ${fab.type} = ${fab.priceAr}` });
          out.push({ key: `tmeas-${i}`, labelKey: "datagen.f.measureProfile", en: `${meas.profileNo} (${meas.stored.en})`, ar: `${meas.profileNo} (${meas.stored.ar})` });
          out.push({ key: `twsuit-${i}`, labelKey: "datagen.f.weddingSuit", en: `${wsuit.fittings} fittings, delivery ${wsuit.delivery} = ${wsuit.priceEn}`, ar: `${toArabicDigits(wsuit.fittings)} بروفات، التسليم ${toArabicDigits(wsuit.delivery)} = ${wsuit.priceAr}` });
          out.push({ key: `tuni-${i}`, labelKey: "datagen.f.uniformStitching", en: `${uni.staff}, ${uni.sets} = ${uni.priceEn}`, ar: `${toArabicDigits(uni.staff)}، ${toArabicDigits(uni.sets)} = ${uni.priceAr}` });
          out.push({ key: `tpat-${i}`, labelKey: "datagen.f.patchWork", en: `${pat2.patch} = ${pat2.priceEn}`, ar: `${pat2.patch} = ${pat2.priceAr}` });
          out.push({ key: `tlin-${i}`, labelKey: "datagen.f.jacketLining", en: `${lin.jacket} reline = ${lin.priceEn}`, ar: `بطانة ${lin.jacket} = ${lin.priceAr}` });
          out.push({ key: `tbut-${i}`, labelKey: "datagen.f.buttonReplace", en: `${but.buttons} = ${but.priceEn}`, ar: `${toArabicDigits(but.buttons)} = ${but.priceAr}` });
          out.push({ key: `ttick-${i}`, labelKey: "datagen.f.tailorTicket", en: `${tick.ticketNo} ${tick.item}: ${tick.status.en}`, ar: `${tick.ticketNo} ${tick.item}: ${tick.status.ar}` });
          out.push({ key: `ttinv-${i}`, labelKey: "datagen.f.tailorInvoice", en: `${tinv.items}: ${tinv.totalEn}, pay by ${tinv.payBy}`, ar: `${toArabicDigits(tinv.items)}: ${tinv.totalAr}، الدفع بحلول ${toArabicDigits(tinv.payBy)}` });
          out.push({ key: `ttrev-${i}`, labelKey: "datagen.f.tailorReview", en: `${trev.tailor} ★${trev.stars}`, ar: `${trev.tailor} ★${toArabicDigits(trev.stars)}` });
        }
      } else if (cat === "gold") {
        for (let i = 0; i < n; i++) {
          const rate = generateGoldRate();
          const bar = generateGoldBar(countryObj);
          const coin = generateGoldCoin(countryObj);
          const neck = generateGoldNecklace(countryObj);
          const ring = generateGoldRing(countryObj);
          const brace = generateGoldBracelet(countryObj);
          const erg = generateGoldEarrings(countryObj);
          const cust = generateGoldCustom(countryObj);
          const resz = generateGoldResize(countryObj);
          const gen2 = generateGoldEngraving(countryObj);
          const trd = generateGoldTradeIn(countryObj);
          const zak = generateGoldZakat(countryObj);
          const assay = generateGoldAssay();
          const wrap = generateGoldGiftWrap(countryObj);
          const lay = generateGoldLayaway();
          const ank = generateGoldAnklet(countryObj);
          const brd = generateGoldBridalSet(countryObj);
          const ginv = generateGoldInvoice(countryObj);
          const buy = generateGoldBuyback(countryObj);
          const grev = generateGoldReview();
          out.push({ key: `grate-${i}`, labelKey: "datagen.f.goldRate", en: `${rate.karat}: ${rate.perGramEn} (${rate.date})`, ar: `${rate.karat}: ${rate.perGramAr} (${toArabicDigits(rate.date)})` });
          out.push({ key: `gbar-${i}`, labelKey: "datagen.f.goldBar", en: `${bar.grams} bar ${bar.premium} = ${bar.priceEn}`, ar: `سبيكة ${bar.grams} ${bar.premium} = ${bar.priceAr}` });
          out.push({ key: `gcoin-${i}`, labelKey: "datagen.f.goldCoin", en: `${coin.coin.en} = ${coin.priceEn}`, ar: `${coin.coin.ar} = ${coin.priceAr}` });
          out.push({ key: `gneck-${i}`, labelKey: "datagen.f.goldNecklace", en: `${neck.grams} making ${neck.making} = ${neck.priceEn}`, ar: `${toArabicDigits(neck.grams)} مصنعية ${neck.making} = ${neck.priceAr}` });
          out.push({ key: `gring-${i}`, labelKey: "datagen.f.goldRing", en: `Size ${ring.size} ${ring.stone.en} = ${ring.priceEn}`, ar: `مقاس ${ring.size} ${ring.stone.ar} = ${ring.priceAr}` });
          out.push({ key: `gbrace-${i}`, labelKey: "datagen.f.goldBracelet", en: `${brace.grams} = ${brace.priceEn}`, ar: `${toArabicDigits(brace.grams)} = ${brace.priceAr}` });
          out.push({ key: `gear-${i}`, labelKey: "datagen.f.goldEarrings", en: `${erg.pair} = ${erg.priceEn}`, ar: `${erg.pair} = ${erg.priceAr}` });
          out.push({ key: `gcust-${i}`, labelKey: "datagen.f.customJewelry", en: `${cust.design} ${cust.days} = ${cust.priceEn}`, ar: `${cust.design} ${toArabicDigits(cust.days)} = ${cust.priceAr}` });
          out.push({ key: `gresz-${i}`, labelKey: "datagen.f.ringResize", en: `${resz.ringSize} = ${resz.priceEn}`, ar: `${resz.ringSize} = ${resz.priceAr}` });
          out.push({ key: `geng-${i}`, labelKey: "datagen.f.jewelryEngraving", en: `“${gen2.text}” (${gen2.feeEn})`, ar: `«${gen2.text}» (${gen2.feeAr})` });
          out.push({ key: `gtrd-${i}`, labelKey: "datagen.f.goldTradeIn", en: `${trd.oldGrams} → ${trd.newGrams}, top up ${trd.topupEn}`, ar: `${trd.oldGrams} ← ${trd.newGrams}، الفرق ${trd.topupAr}` });
          out.push({ key: `gzak-${i}`, labelKey: "datagen.f.goldZakat", en: `Value ${zak.valueEn} → zakat ${zak.dueEn}`, ar: `القيمة ${zak.valueAr} ← الزكاة ${zak.dueAr}` });
          out.push({ key: `gassay-${i}`, labelKey: "datagen.f.goldAssay", en: `${assay.purity} (${assay.cert.en})`, ar: `${assay.purity} (${assay.cert.ar})` });
          out.push({ key: `gwrap-${i}`, labelKey: "datagen.f.giftWrapping", en: `${wrap.box} (${wrap.feeEn})`, ar: `${wrap.box} (${wrap.feeAr})` });
          out.push({ key: `glay-${i}`, labelKey: "datagen.f.goldLayaway", en: `${lay.downPct} down, ${lay.months}`, ar: `دفعة ${toArabicDigits(lay.downPct)}، ${toArabicDigits(lay.months)}` });
          out.push({ key: `gank-${i}`, labelKey: "datagen.f.goldAnklet", en: `${ank.grams} = ${ank.priceEn}`, ar: `${toArabicDigits(ank.grams)} = ${ank.priceAr}` });
          out.push({ key: `gbrd-${i}`, labelKey: "datagen.f.bridalSet", en: `${brd.pieces} = ${brd.priceEn}`, ar: `${brd.pieces} = ${brd.priceAr}` });
          out.push({ key: `gginv-${i}`, labelKey: "datagen.f.goldInvoice", en: `${ginv.items}: ${ginv.totalEn} (${ginv.vat})`, ar: `${toArabicDigits(ginv.items)}: ${ginv.totalAr} (${ginv.vat})` });
          out.push({ key: `gbuy-${i}`, labelKey: "datagen.f.goldBuyback", en: `${buy.ratePct} → ${buy.payoutEn}`, ar: `${buy.ratePct} ← ${buy.payoutAr}` });
          out.push({ key: `ggrev-${i}`, labelKey: "datagen.f.goldReview", en: `${grev.shop} ★${grev.stars}`, ar: `${grev.shop} ★${toArabicDigits(grev.stars)}` });
        }
      } else if (cat === "falconry") {
        for (let i = 0; i < n; i++) {
          const bird = generateFalconBird(countryObj);
          const perm = generateFalconPermit(countryObj);
          const ftr = generateFalconTraining(countryObj);
          const fh = generateFalconHealth();
          const fp = generateFalconPassport();
          const hood = generateFalconHood(countryObj);
          const lure = generateFalconLure(countryObj);
          const perch = generateFalconPerch(countryObj);
          const tel = generateFalconTelemetry(countryObj);
          const hunt = generateFalconHunt(countryObj);
          const feed = generateFalconFeed(countryObj);
          const mew = generateFalconMewing(countryObj);
          const fins = generateFalconInsurance(countryObj);
          const ftran = generateFalconTransport(countryObj);
          const cont = generateFalconContest();
          const vet = generateFalconVet();
          const chip = generateFalconMicrochip();
          const wt = generateFalconWeight();
          const sale = generateFalconSale(countryObj);
          const frev = generateFalconReview();
          out.push({ key: `fbird-${i}`, labelKey: "datagen.f.falconBird", en: `${bird.speciesEn} = ${bird.priceEn}`, ar: `${bird.speciesAr} = ${bird.priceAr}` });
          out.push({ key: `fperm-${i}`, labelKey: "datagen.f.falconPermit", en: `${perm.type.en} @${perm.authority.en} ${perm.feeEn} (${perm.validity})`, ar: `${perm.type.ar} @${perm.authority.ar} ${perm.feeAr} (${perm.validity})` });
          out.push({ key: `ftrain-${i}`, labelKey: "datagen.f.falconTraining", en: `${ftr.stage.en} ${ftr.sessions} sessions = ${ftr.priceEn}`, ar: `${ftr.stage.ar} ${toArabicDigits(ftr.sessions)} حصص = ${ftr.priceAr}` });
          out.push({ key: `fhealth-${i}`, labelKey: "datagen.f.falconHealth", en: `${fh.check.en} @${fh.clinic} on ${fh.date}`, ar: `${fh.check.ar} @${fh.clinic} بتاريخ ${toArabicDigits(fh.date)}` });
          out.push({ key: `fpass-${i}`, labelKey: "datagen.f.falconPassport", en: `${fp.ringNo} issued ${fp.issued}`, ar: `${fp.ringNo} أُصدر ${toArabicDigits(fp.issued)}` });
          out.push({ key: `fhood-${i}`, labelKey: "datagen.f.falconHood", en: `Size ${hood.size} = ${hood.priceEn}`, ar: `مقاس ${hood.size} = ${hood.priceAr}` });
          out.push({ key: `flure-${i}`, labelKey: "datagen.f.falconLure", en: `${lure.type} = ${lure.priceEn}`, ar: `${lure.type} = ${lure.priceAr}` });
          out.push({ key: `fperch-${i}`, labelKey: "datagen.f.falconPerch", en: `${perch.stand} = ${perch.priceEn}`, ar: `${perch.stand} = ${perch.priceAr}` });
          out.push({ key: `ftel-${i}`, labelKey: "datagen.f.falconTelemetry", en: `${tel.range} range, ${tel.battery} battery = ${tel.priceEn}`, ar: `مدى ${tel.range}، بطارية ${tel.battery} = ${tel.priceAr}` });
          out.push({ key: `fhunt-${i}`, labelKey: "datagen.f.falconHunt", en: `${hunt.season}: ${hunt.area} ${hunt.days} = ${hunt.priceEn}`, ar: `${hunt.season}: ${hunt.area} ${hunt.days} = ${hunt.priceAr}` });
          out.push({ key: `ffeed-${i}`, labelKey: "datagen.f.falconFeed", en: `${feed.daily} = ${feed.priceEn}`, ar: `${feed.daily} = ${feed.priceAr}` });
          out.push({ key: `fmew-${i}`, labelKey: "datagen.f.falconMewing", en: `${mew.service.en} = ${mew.priceEn}`, ar: `${mew.service.ar} = ${mew.priceAr}` });
          out.push({ key: `fins-${i}`, labelKey: "datagen.f.falconInsurance", en: `Value ${fins.valueEn} → ${fins.premiumEn}`, ar: `القيمة ${fins.valueAr} ← ${fins.premiumAr}` });
          out.push({ key: `ftran-${i}`, labelKey: "datagen.f.falconTransport", en: `${ftran.crate}: ${ftran.route} = ${ftran.priceEn}`, ar: `${ftran.crate}: ${ftran.route} = ${ftran.priceAr}` });
          out.push({ key: `fcont-${i}`, labelKey: "datagen.f.falconContest", en: `${cont.name}: ${cont.prize} on ${cont.date}`, ar: `${cont.name}: ${cont.prize} بتاريخ ${toArabicDigits(cont.date)}` });
          out.push({ key: `fvet-${i}`, labelKey: "datagen.f.falconVet", en: `${vet.vaccine} on ${vet.date}`, ar: `${vet.vaccine} بتاريخ ${toArabicDigits(vet.date)}` });
          out.push({ key: `fchip-${i}`, labelKey: "datagen.f.falconChip", en: `${chip.chipNo} (${chip.registry.en})`, ar: `${chip.chipNo} (${chip.registry.ar})` });
          out.push({ key: `fwt-${i}`, labelKey: "datagen.f.falconWeight", en: `${wt.grams} (${wt.band.en})`, ar: `${toArabicDigits(wt.grams)} (${wt.band.ar})` });
          out.push({ key: `fsale-${i}`, labelKey: "datagen.f.falconSale", en: `${sale.bird} ${sale.papers.en} = ${sale.priceEn}`, ar: `${sale.bird} ${sale.papers.ar} = ${sale.priceAr}` });
          out.push({ key: `ffrev-${i}`, labelKey: "datagen.f.falconReview", en: `${frev.trainer} ★${frev.stars}`, ar: `${frev.trainer} ★${toArabicDigits(frev.stars)}` });
        }
      } else if (cat === "audiology") {
        for (let i = 0; i < n; i++) {
          const at = generateAudioTest(countryObj);
          const ha = generateAudioHearingAid(countryObj);
          const mold = generateAudioMold();
          const bat = generateAudioBattery(countryObj);
          const fit = generateAudioFitting();
          const tin = generateAudioTinnitus(countryObj);
          const wax = generateAudioEarwax(countryObj);
          const swim = generateAudioSwimPlug(countryObj);
          const kid = generateAudioKidsScreen();
          const coch = generateAudioCochlear();
          const rep = generateAudioRepair(countryObj);
          const trial = generateAudioTrial(countryObj);
          const fol = generateAudioFollowup();
          const ains = generateAudioInsurance(countryObj);
          const awar = generateAudioWarranty();
          const atrd = generateAudioTradeIn(countryObj);
          const arec = generateAudioRecall();
          const abil = generateAudioDirectBilling();
          const asec = generateAudioSecondOpinion(countryObj);
          const arev = generateAudioReview();
          out.push({ key: `atest-${i}`, labelKey: "datagen.f.hearingTest", en: `${at.typeEn} (${at.booth}) = ${at.priceEn}`, ar: `${at.typeAr} (${at.booth}) = ${at.priceAr}` });
          out.push({ key: `ahaid-${i}`, labelKey: "datagen.f.hearingAid", en: `${ha.style} = ${ha.priceEn}`, ar: `${ha.style} = ${ha.priceAr}` });
          out.push({ key: `amold-${i}`, labelKey: "datagen.f.earMold", en: `${mold.ear.en}, ready in ${mold.days}`, ar: `${mold.ear.ar}، جاهز خلال ${toArabicDigits(mold.days)}` });
          out.push({ key: `abat-${i}`, labelKey: "datagen.f.aidBattery", en: `${bat.size} ${bat.pack} = ${bat.priceEn}`, ar: `${bat.size} ${toArabicDigits(bat.pack)} = ${bat.priceAr}` });
          out.push({ key: `afit-${i}`, labelKey: "datagen.f.aidFitting", en: `${fit.appointment} (${fit.adjustments})`, ar: `${toArabicDigits(fit.appointment)} (${fit.adjustments})` });
          out.push({ key: `atin-${i}`, labelKey: "datagen.f.tinnitusProgram", en: `${tin.program} ${tin.sessions} sessions = ${tin.priceEn}`, ar: `${tin.program} ${toArabicDigits(tin.sessions)} جلسات = ${tin.priceAr}` });
          out.push({ key: `awax-${i}`, labelKey: "datagen.f.earwaxRemoval", en: `${wax.method} = ${wax.priceEn}`, ar: `${wax.method} = ${wax.priceAr}` });
          out.push({ key: `aswim-${i}`, labelKey: "datagen.f.swimPlug", en: `${swim.custom.en} = ${swim.priceEn}`, ar: `${swim.custom.ar} = ${swim.priceAr}` });
          out.push({ key: `akid-${i}`, labelKey: "datagen.f.kidsHearing", en: `Age ${kid.age}: ${kid.result.en}`, ar: `العمر ${toArabicDigits(kid.age)}: ${kid.result.ar}` });
          out.push({ key: `acoch-${i}`, labelKey: "datagen.f.cochlearConsult", en: `${coch.consult} (${coch.candidacy.en})`, ar: `${toArabicDigits(coch.consult)} (${coch.candidacy.ar})` });
          out.push({ key: `arep-${i}`, labelKey: "datagen.f.aidRepair", en: `${rep.device}: ${rep.days} = ${rep.priceEn}`, ar: `${rep.device}: ${rep.days} = ${rep.priceAr}` });
          out.push({ key: `atrial-${i}`, labelKey: "datagen.f.aidTrial", en: `${trial.days} trial (${trial.depositEn})`, ar: `تجربة ${toArabicDigits(trial.days)} (${trial.depositAr})` });
          out.push({ key: `afol-${i}`, labelKey: "datagen.f.aidFollowup", en: `${fol.visit} (${fol.tuning.en})`, ar: `${toArabicDigits(fol.visit)} (${fol.tuning.ar})` });
          out.push({ key: `ains-${i}`, labelKey: "datagen.f.aidInsurance", en: `${ains.claimNo}: covered ${ains.coveredEn} (${ains.status.en})`, ar: `${ains.claimNo}: المغطى ${ains.coveredAr} (${ains.status.ar})` });
          out.push({ key: `awar-${i}`, labelKey: "datagen.f.aidWarranty", en: `${awar.years} (${awar.coverage.en})`, ar: `${toArabicDigits(awar.years)} (${awar.coverage.ar})` });
          out.push({ key: `atrd-${i}`, labelKey: "datagen.f.aidTradeIn", en: `${atrd.oldModel} → credit ${atrd.creditEn}`, ar: `${atrd.oldModel} ← رصيد ${atrd.creditAr}` });
          out.push({ key: `arec-${i}`, labelKey: "datagen.f.aidRecall", en: `${arec.date} (${arec.reminder.en})`, ar: `${toArabicDigits(arec.date)} (${arec.reminder.ar})` });
          out.push({ key: `abil-${i}`, labelKey: "datagen.f.aidBilling", en: `${abil.insurer} (${abil.status.en})`, ar: `${abil.insurer} (${abil.status.ar})` });
          out.push({ key: `asec-${i}`, labelKey: "datagen.f.aidSecondOpinion", en: `${asec.clinic} (${asec.feeEn})`, ar: `${asec.clinic} (${asec.feeAr})` });
          out.push({ key: `arev-${i}`, labelKey: "datagen.f.aidReview", en: `${arev.clinic} ★${arev.stars}`, ar: `${arev.clinic} ★${toArabicDigits(arev.stars)}` });
        }

      } else if (cat === "barber") {
        for (let i = 0; i < n; i++) {
          const fade = generateBarberFade(countryObj);
          const beard = generateBarberBeard(countryObj);
          const bk = generateBarberBooking();
          const kid = generateBarberKidsCut(countryObj);
          const towel = generateBarberHotTowel();
          const wash = generateBarberHairWash();
          const col = generateBarberColor(countryObj);
          const smo = generateBarberSmooth(countryObj);
          const shave = generateBarberHeadShave(countryObj);
          const line = generateBarberLineup(countryObj);
          const pack = generateBarberPackage(countryObj);
          const mem = generateBarberMembership();
          const walk = generateBarberWalkin();
          const tools = generateBarberTools();
          const after = generateBarberAftershave(countryObj);
          const gift = generateBarberGiftCard(countryObj);
          const brev = generateBarberReview();
          const binv = generateBarberInvoice(countryObj);
          const home = generateBarberHomeService(countryObj);
          const bloy = generateBarberLoyalty();
          out.push({ key: `bfade-${i}`, labelKey: "datagen.f.skinFade", en: `${fade.grade} ${fade.finish.en} = ${fade.priceEn}`, ar: `درجة ${toArabicDigits(fade.grade)} ${fade.finish.ar} = ${fade.priceAr}` });
          out.push({ key: `bbeard-${i}`, labelKey: "datagen.f.barberBeard", en: `${beard.style.en} (${beard.hotTowel.en}) = ${beard.priceEn}`, ar: `${beard.style.ar} (${beard.hotTowel.ar}) = ${beard.priceAr}` });
          out.push({ key: `bbk-${i}`, labelKey: "datagen.f.barberBooking", en: `${bk.slot} with ${bk.barber} (${bk.chair})`, ar: `${toArabicDigits(bk.slot)} مع ${bk.barber} (${bk.chair})` });
          out.push({ key: `bkid-${i}`, labelKey: "datagen.f.kidsCut", en: `${kid.age} = ${kid.priceEn}`, ar: `أقل من ${toArabicDigits(kid.age)} = ${kid.priceAr}` });
          out.push({ key: `btowel-${i}`, labelKey: "datagen.f.hotTowel", en: `${towel.oils.en} ${towel.minutes}`, ar: `${towel.oils.ar} ${toArabicDigits(towel.minutes)}` });
          out.push({ key: `bwash-${i}`, labelKey: "datagen.f.hairWash", en: `${wash.wash.en} + ${wash.massage.en}`, ar: `${wash.wash.ar} + ${wash.massage.ar}` });
          out.push({ key: `bcol-${i}`, labelKey: "datagen.f.barberColor", en: `${col.shade} = ${col.priceEn}`, ar: `${col.shade} = ${col.priceAr}` });
          out.push({ key: `bsmo-${i}`, labelKey: "datagen.f.smoothTreatment", en: `${smo.treatment} = ${smo.priceEn}`, ar: `${smo.treatment} = ${smo.priceAr}` });
          out.push({ key: `bshave-${i}`, labelKey: "datagen.f.headShave", en: `${shave.razor.en} = ${shave.priceEn}`, ar: `${shave.razor.ar} = ${shave.priceAr}` });
          out.push({ key: `bline-${i}`, labelKey: "datagen.f.lineupTrim", en: `${line.crisp.en} = ${line.priceEn}`, ar: `${line.crisp.ar} = ${line.priceAr}` });
          out.push({ key: `bpack-${i}`, labelKey: "datagen.f.cutPackage", en: `${pack.cuts} valid ${pack.validity} = ${pack.priceEn}`, ar: `${toArabicDigits(pack.cuts)} صالحة ${toArabicDigits(pack.validity)} = ${pack.priceAr}` });
          out.push({ key: `bmem-${i}`, labelKey: "datagen.f.barberMembership", en: `${mem.tier.en} (${mem.discount})`, ar: `${mem.tier.ar} (${toArabicDigits(mem.discount)})` });
          out.push({ key: `bwalk-${i}`, labelKey: "datagen.f.walkinWait", en: `${walk.wait} wait, ${walk.chairs}`, ar: `انتظار ${toArabicDigits(walk.wait)}، ${toArabicDigits(walk.chairs)}` });
          out.push({ key: `btools-${i}`, labelKey: "datagen.f.clipperTools", en: `${tools.clipper} (${tools.sanitized.en})`, ar: `${tools.clipper} (${tools.sanitized.ar})` });
          out.push({ key: `bafter-${i}`, labelKey: "datagen.f.aftershaveScent", en: `${after.scent.en} = ${after.priceEn}`, ar: `${after.scent.ar} = ${after.priceAr}` });
          out.push({ key: `bgift-${i}`, labelKey: "datagen.f.barberGiftCard", en: `${gift.valueEn} (${gift.code})`, ar: `${gift.valueAr} (${gift.code})` });
          out.push({ key: `bbrev-${i}`, labelKey: "datagen.f.barberReview", en: `${brev.barber} ★${brev.stars}`, ar: `${brev.barber} ★${toArabicDigits(brev.stars)}` });
          out.push({ key: `bbinv-${i}`, labelKey: "datagen.f.barberInvoice", en: `${binv.items}: ${binv.totalEn}, pay by ${binv.payBy}`, ar: `${toArabicDigits(binv.items)}: ${binv.totalAr}، الدفع بحلول ${toArabicDigits(binv.payBy)}` });
          out.push({ key: `bhome-${i}`, labelKey: "datagen.f.homeBarber", en: `${home.area.en} home visit ${home.feeEn}`, ar: `${home.area.ar} زيارة منزلية ${home.feeAr}` });
          out.push({ key: `bbloy-${i}`, labelKey: "datagen.f.barberLoyalty", en: `${bloy.stamps} (${bloy.reward.en})`, ar: `${toArabicDigits(bloy.stamps)} (${bloy.reward.ar})` });
        }
      } else if (cat === "driving") {
        for (let i = 0; i < n; i++) {
          const les = generateDrivingLesson(countryObj);
          const dpk = generateDrivingPackage(countryObj);
          const ins = generateDrivingInstructor();
          const sim = generateDrivingSimulator();
          const exm = generateDrivingExamSlot();
          const fee = generateDrivingLicenseFee(countryObj);
          const pup = generateDrivingPickup();
          const thr = generateDrivingTheory();
          const mock = generateDrivingMockTest();
          const car = generateDrivingCarModel();
          const ngt = generateDrivingNightLesson(countryObj);
          const hwy = generateDrivingHighwayLesson(countryObj);
          const prk = generateDrivingParkingDrill();
          const rfd = generateDrivingRefund(countryObj);
          const cert = generateDrivingCertificate();
          const lc = generateDrivingInsurance(countryObj);
          const drev = generateDrivingReview();
          const dinv = generateDrivingInvoice(countryObj);
          const ren = generateDrivingRenewal(countryObj);
          const lad = generateDrivingLadiesBatch(countryObj);
          out.push({ key: `dlsn-${i}`, labelKey: "datagen.f.drivingLesson", en: `${les.type.en} ${les.duration} = ${les.priceEn}`, ar: `${les.type.ar} ${les.duration} = ${les.priceAr}` });
          out.push({ key: `dpk-${i}`, labelKey: "datagen.f.drivingPackage", en: `${dpk.lessons} lessons + ${dpk.testFee} test = ${dpk.priceEn}`, ar: `${toArabicDigits(dpk.lessons)} حصص + اختبار ${dpk.testFee} = ${dpk.priceAr}` });
          out.push({ key: `dins-${i}`, labelKey: "datagen.f.drivingInstructor", en: `${ins.nameEn} (${ins.lang.en}) in ${ins.car}`, ar: `${ins.nameAr} (${ins.lang.ar}) في ${ins.car}` });
          out.push({ key: `dsim-${i}`, labelKey: "datagen.f.drivingSim", en: `${sim.hours}: ${sim.scenarios}`, ar: `${toArabicDigits(sim.hours)}: ${sim.scenarios}` });
          out.push({ key: `dexm-${i}`, labelKey: "datagen.f.examSlot", en: `${exm.date} @${exm.center}`, ar: `${toArabicDigits(exm.date)} @${exm.center}` });
          out.push({ key: `dfee-${i}`, labelKey: "datagen.f.licenseFee", en: `${fee.class}: ${fee.feeEn}`, ar: `${fee.class}: ${fee.feeAr}` });
          out.push({ key: `dpup-${i}`, labelKey: "datagen.f.lessonPickup", en: `${pup.area.en} @${pup.time}`, ar: `${pup.area.ar} @${pup.time}` });
          out.push({ key: `dthr-${i}`, labelKey: "datagen.f.theoryTest", en: `${thr.modules}, scored ${thr.score}`, ar: `${toArabicDigits(thr.modules)}، الدرجة ${toArabicDigits(thr.score)}` });
          out.push({ key: `dmock-${i}`, labelKey: "datagen.f.mockDriveTest", en: `${mock.mistakes} mistakes: ${mock.result.en}`, ar: `${toArabicDigits(mock.mistakes)} أخطاء: ${mock.result.ar}` });
          out.push({ key: `dcar-${i}`, labelKey: "datagen.f.trainingCar", en: `${car.car} (${car.dual.en})`, ar: `${car.car} (${car.dual.ar})` });
          out.push({ key: `dngt-${i}`, labelKey: "datagen.f.nightDrive", en: `${ngt.hours} night = ${ngt.priceEn}`, ar: `${toArabicDigits(ngt.hours)} ليلي = ${ngt.priceAr}` });
          out.push({ key: `dhwy-${i}`, labelKey: "datagen.f.highwayDrive", en: `${hwy.km} highway = ${hwy.priceEn}`, ar: `${toArabicDigits(hwy.km)} طريق سريع = ${hwy.priceAr}` });
          out.push({ key: `dprk-${i}`, labelKey: "datagen.f.parkingDrill", en: `${prk.type.en} x${prk.attempts}`, ar: `${prk.type.ar} ×${toArabicDigits(prk.attempts)}` });
          out.push({ key: `drfd-${i}`, labelKey: "datagen.f.lessonRefund", en: `${rfd.left} left → ${rfd.amountEn}`, ar: `المتبقي ${toArabicDigits(rfd.left)} ← ${rfd.amountAr}` });
          out.push({ key: `dcert-${i}`, labelKey: "datagen.f.trainingCert", en: `${cert.hours} issued ${cert.issued}`, ar: `${toArabicDigits(cert.hours)} أُصدرت ${toArabicDigits(cert.issued)}` });
          out.push({ key: `dlc-${i}`, labelKey: "datagen.f.learnerCover", en: `${lc.learner.en} = ${lc.priceEn}`, ar: `${lc.learner.ar} = ${lc.priceAr}` });
          out.push({ key: `ddrev-${i}`, labelKey: "datagen.f.drivingReview", en: `${drev.instructor} ★${drev.stars}`, ar: `${drev.instructor} ★${toArabicDigits(drev.stars)}` });
          out.push({ key: `ddinv-${i}`, labelKey: "datagen.f.drivingInvoice", en: `${dinv.items}: ${dinv.totalEn}, pay by ${dinv.payBy}`, ar: `${toArabicDigits(dinv.items)}: ${dinv.totalAr}، الدفع بحلول ${toArabicDigits(dinv.payBy)}` });
          out.push({ key: `dren-${i}`, labelKey: "datagen.f.licenseRenewal", en: `${ren.years} → ${ren.feeEn}`, ar: `${toArabicDigits(ren.years)} ← ${ren.feeAr}` });
          out.push({ key: `dlad-${i}`, labelKey: "datagen.f.ladiesBatch", en: `${lad.timing} = ${lad.priceEn}`, ar: `${lad.timing} = ${lad.priceAr}` });
        }
      } else if (cat === "phonerepair") {
        for (let i = 0; i < n; i++) {
          const scr = generatePhoneRepairScreen(countryObj);
          const bat = generatePhoneRepairBattery(countryObj);
          const wat = generatePhoneRepairWater();
          const back = generatePhoneRepairBack(countryObj);
          const cam = generatePhoneRepairCamera(countryObj);
          const chg = generatePhoneRepairCharging(countryObj);
          const dat = generatePhoneRepairData();
          const dia = generatePhoneRepairDiagnostic();
          const war = generatePhoneRepairWarranty();
          const tck = generatePhoneRepairTicket();
          const loan = generatePhoneRepairLoaner(countryObj);
          const ppk = generatePhoneRepairPickup();
          const quo = generatePhoneRepairQuote(countryObj);
          const piv = generatePhoneRepairInvoice(countryObj);
          const trd = generatePhoneRepairTradeIn(countryObj);
          const unl = generatePhoneRepairUnlock(countryObj);
          const grd = generatePhoneRepairGuard(countryObj);
          const bun = generatePhoneRepairBundle(countryObj);
          const exp = generatePhoneRepairExpress();
          const prv = generatePhoneRepairReview();
          out.push({ key: `pscr-${i}`, labelKey: "datagen.f.screenFix", en: `${scr.model} ${scr.quality.en} = ${scr.priceEn}`, ar: `${scr.model} ${scr.quality.ar} = ${scr.priceAr}` });
          out.push({ key: `pbat-${i}`, labelKey: "datagen.f.batteryFix", en: `${bat.model} ${bat.health} = ${bat.priceEn}`, ar: `${bat.model} ${bat.health} = ${bat.priceAr}` });
          out.push({ key: `pwat-${i}`, labelKey: "datagen.f.waterDamage", en: `${wat.level}: ${wat.days}`, ar: `${wat.level}: ${toArabicDigits(wat.days)}` });
          out.push({ key: `pback-${i}`, labelKey: "datagen.f.backGlass", en: `${back.model} = ${back.priceEn}`, ar: `${back.model} = ${back.priceAr}` });
          out.push({ key: `pcam-${i}`, labelKey: "datagen.f.cameraFix", en: `${cam.lens} = ${cam.priceEn}`, ar: `${cam.lens} = ${cam.priceAr}` });
          out.push({ key: `pchg-${i}`, labelKey: "datagen.f.chargingFix", en: `${chg.fault.en} = ${chg.priceEn}`, ar: `${chg.fault.ar} = ${chg.priceAr}` });
          out.push({ key: `pdat-${i}`, labelKey: "datagen.f.dataRecovery", en: `${dat.gb} (${dat.success.en})`, ar: `${toArabicDigits(dat.gb)} (${dat.success.ar})` });
          out.push({ key: `pdia-${i}`, labelKey: "datagen.f.freeDiagnosis", en: `${dia.free.en} ${dia.minutes}`, ar: `${dia.free.ar} ${toArabicDigits(dia.minutes)}` });
          out.push({ key: `pwar-${i}`, labelKey: "datagen.f.repairWarranty", en: `${war.days} (${war.coverage.en})`, ar: `${toArabicDigits(war.days)} (${war.coverage.ar})` });
          out.push({ key: `ptck-${i}`, labelKey: "datagen.f.phoneTicket", en: `${tck.ticketNo} ${tck.device}: ${tck.status.en}`, ar: `${tck.ticketNo} ${tck.device}: ${tck.status.ar}` });
          out.push({ key: `ploan-${i}`, labelKey: "datagen.f.loanerPhone", en: `${loan.model} (${loan.depositEn})`, ar: `${loan.model} (${loan.depositAr})` });
          out.push({ key: `pppk-${i}`, labelKey: "datagen.f.doorstepPickup", en: `${ppk.courier.en} in ${ppk.eta}`, ar: `${ppk.courier.ar} خلال ${toArabicDigits(ppk.eta)}` });
          out.push({ key: `pquo-${i}`, labelKey: "datagen.f.phoneQuote", en: `${quo.issue} = ${quo.priceEn}`, ar: `${quo.issue} = ${quo.priceAr}` });
          out.push({ key: `ppiv-${i}`, labelKey: "datagen.f.phoneInvoice", en: `${piv.items}: ${piv.totalEn}, pay by ${piv.payBy}`, ar: `${toArabicDigits(piv.items)}: ${piv.totalAr}، الدفع بحلول ${toArabicDigits(piv.payBy)}` });
          out.push({ key: `ptrd-${i}`, labelKey: "datagen.f.tradeinCredit", en: `${trd.oldModel} → credit ${trd.creditEn}`, ar: `${trd.oldModel} ← رصيد ${trd.creditAr}` });
          out.push({ key: `punl-${i}`, labelKey: "datagen.f.carrierUnlock", en: `${unl.carrier} unlock = ${unl.priceEn}`, ar: `فك قفل ${unl.carrier} = ${unl.priceAr}` });
          out.push({ key: `pgrd-${i}`, labelKey: "datagen.f.screenGuard", en: `${grd.type} guard = ${grd.priceEn}`, ar: `لاصق ${grd.type} = ${grd.priceAr}` });
          out.push({ key: `pbun-${i}`, labelKey: "datagen.f.bundleFit", en: `${bun.bundle} = ${bun.priceEn}`, ar: `${bun.bundle} = ${bun.priceAr}` });
          out.push({ key: `pexp-${i}`, labelKey: "datagen.f.expressRepair", en: `${exp.minutes} (${exp.surcharge})`, ar: `${toArabicDigits(exp.minutes)} (${exp.surcharge})` });
          out.push({ key: `pprv-${i}`, labelKey: "datagen.f.repairReview", en: `${prv.tech} ★${prv.stars}`, ar: `${prv.tech} ★${toArabicDigits(prv.stars)}` });
        }
      } else if (cat === "daycare") {
        for (let i = 0; i < n; i++) {
          const fees = generateDaycareFees(countryObj);
          const tour = generateDaycareTour();
          const naps = generateDaycareNaps();
          const meals = generateDaycareMeals();
          const ratio = generateDaycareRatio();
          const auth = generateDaycarePickupAuth();
          const vacc = generateDaycareVaccines();
          const inc = generateDaycareIncident();
          const act = generateDaycareActivity();
          const pot = generateDaycarePotty();
          const wait = generateDaycareWaitlist();
          const sib = generateDaycareSibling();
          const cam2 = generateDaycareCam();
          const rep = generateDaycareReport();
          const hol = generateDaycareHoliday();
          const late = generateDaycareLateFee(countryObj);
          const enr = generateDaycareEnrollment(countryObj);
          const tea = generateDaycareTeacher();
          const nrev = generateDaycareReview();
          const ninv = generateDaycareInvoice(countryObj);
          out.push({ key: `nfees-${i}`, labelKey: "datagen.f.nurseryFees", en: `${fees.age.en} = ${fees.priceEn}`, ar: `${fees.age.ar} = ${fees.priceAr}` });
          out.push({ key: `ntour-${i}`, labelKey: "datagen.f.nurseryTour", en: `${tour.slot}: ${tour.rooms}`, ar: `${toArabicDigits(tour.slot)}: ${toArabicDigits(tour.rooms)}` });
          out.push({ key: `nnap-${i}`, labelKey: "datagen.f.napTime", en: `${naps.hours}, ${naps.cots}`, ar: `${naps.hours}، ${toArabicDigits(naps.cots)}` });
          out.push({ key: `nmeal-${i}`, labelKey: "datagen.f.nurseryMeals", en: `${meals.meals.en} (${meals.allergy.en})`, ar: `${meals.meals.ar} (${meals.allergy.ar})` });
          out.push({ key: `nratio-${i}`, labelKey: "datagen.f.staffRatio", en: `${ratio.staff} : ${ratio.kids}`, ar: `${toArabicDigits(ratio.staff)} : ${toArabicDigits(ratio.kids)}` });
          out.push({ key: `nauth-${i}`, labelKey: "datagen.f.nurseryPickupAuth", en: `${auth.names}, ${auth.ids}`, ar: `${toArabicDigits(auth.names)}، ${auth.ids}` });
          out.push({ key: `nvacc-${i}`, labelKey: "datagen.f.nurseryVaccineCard", en: `${vacc.card.en}, next due ${vacc.due}`, ar: `${vacc.card.ar}، التالي ${toArabicDigits(vacc.due)}` });
          out.push({ key: `ninc-${i}`, labelKey: "datagen.f.kidIncident", en: `${inc.type.en} [${inc.severity.en}]: ${inc.action.en}`, ar: `${inc.type.ar} [${inc.severity.ar}]: ${inc.action.ar}` });
          out.push({ key: `nact-${i}`, labelKey: "datagen.f.kidActivity", en: `${act.activity.en} ${act.minutes}`, ar: `${act.activity.ar} ${toArabicDigits(act.minutes)}` });
          out.push({ key: `npot-${i}`, labelKey: "datagen.f.pottyStage", en: `${pot.stage} (${pot.note.en})`, ar: `${pot.stage} (${pot.note.ar})` });
          out.push({ key: `nwait-${i}`, labelKey: "datagen.f.waitlistPosition", en: `${wait.position}, ETA ${wait.eta}`, ar: `${toArabicDigits(wait.position)}، الموعد ${toArabicDigits(wait.eta)}` });
          out.push({ key: `nsib-${i}`, labelKey: "datagen.f.siblingDiscount", en: `${sib.discount} off 2nd child`, ar: `خصم ${toArabicDigits(sib.discount)} للطفل الثاني` });
          out.push({ key: `ncam-${i}`, labelKey: "datagen.f.liveCam", en: `${cam2.access.en} ${cam2.hours}`, ar: `${cam2.access.ar} ${cam2.hours}` });
          out.push({ key: `nrep-${i}`, labelKey: "datagen.f.nurseryDailyReport", en: `${rep.summary} (${rep.date})`, ar: `${rep.summary} (${toArabicDigits(rep.date)})` });
          out.push({ key: `nhol-${i}`, labelKey: "datagen.f.nurseryHoliday", en: `${hol.dates}: ${hol.open.en}`, ar: `${hol.dates}: ${hol.open.ar}` });
          out.push({ key: `nlate-${i}`, labelKey: "datagen.f.latePickupFee", en: `${late.per15En}`, ar: `${late.per15Ar}` });
          out.push({ key: `nenr-${i}`, labelKey: "datagen.f.enrollmentSeat", en: `Starts ${enr.startDate}, deposit ${enr.depositEn}`, ar: `تبدأ ${toArabicDigits(enr.startDate)}، العربون ${enr.depositAr}` });
          out.push({ key: `ntea-${i}`, labelKey: "datagen.f.classTeacher", en: `${tea.nameEn} (${tea.class})`, ar: `${tea.nameAr} (${tea.class})` });
          out.push({ key: `nnrev-${i}`, labelKey: "datagen.f.nurseryReview", en: `${nrev.center} ★${nrev.stars}`, ar: `${nrev.center} ★${toArabicDigits(nrev.stars)}` });
          out.push({ key: `nninv-${i}`, labelKey: "datagen.f.nurseryInvoice", en: `${ninv.items}: ${ninv.totalEn}, pay by ${ninv.payBy}`, ar: `${ninv.items}: ${ninv.totalAr}، الدفع بحلول ${toArabicDigits(ninv.payBy)}` });
        }

      }
    return out;
    // NOTE: `mode` is intentionally NOT a dep — switching EN/AR/PAIRED only
    // re-renders the same records, it must never regenerate them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, nonce, count, intMin, intMax, decimals, strLen, dateFormat, sentences, wordCount, cardBrand,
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

  function mappedRows(): { field: string; en: string; ar: string; value: string }[] {
    return rows.map((r) => ({ field: t(r.labelKey as never), en: r.en, ar: r.ar, value: dv(r) }));
  }

  function jsonText(): string {
    return JSON.stringify(mappedRows(), null, 2);
  }

  function csvText(): string {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    return ["field,en,ar,value", ...mappedRows().map((r) => [r.field, r.en, r.ar, r.value].map(esc).join(","))].join("\n");
  }

  function pyText(): string {
    return toPythonDict(mappedRows());
  }

  function defaultVarName(r: Row, idx: number): string {
    // Variable names come from the actual field (cell) name shown in the
    // table, run through the RF variable convention (UPPER_SNAKE).
    let base = "";
    try {
      const en = makeT("en")(r.labelKey as never);
      if (typeof en === "string" && en && en !== r.labelKey && !en.includes("datagen.")) base = en;
    } catch { /* fall back to the key tail */ }
    if (!base) {
      const tail = r.labelKey.split(".").pop() ?? "";
      base = tail.replace(/([a-z0-9])([A-Z])/g, "$1_$2");
    }
    return sanitizeRobotName(base || `FIELD_${idx + 1}`);
  }

  function varNameFor(r: Row, idx: number): string {
    const o = varNames[r.key];
    if (o != null && o.trim()) return sanitizeRobotName(o);
    return defaultVarName(r, idx);
  }

  function uniqueVarNames(): string[] {
    const seen = new Map<string, number>();
    return rows.map((r, i) => {
      let n = varNameFor(r, i);
      const c = seen.get(n) ?? 0;
      seen.set(n, c + 1);
      if (c > 0) n = `${n}_${c + 1}`;
      return n;
    });
  }

  function rfText(): string {
    const names = uniqueVarNames();
    const items = rows.map((r, i) => ({ r, i })).filter(({ r }) => !excluded.includes(r.key));
    let body: string;
    if (robotKind === "@" || robotKind === "&") {
      // One collection for the whole output — not one variable per value.
      const coll = sanitizeRobotName(collName.trim() || "RECORD");
      if (robotKind === "@") {
        const vals = items.map(({ r }) => dv(r));
        const lines = vals.length
          ? [`@{${coll}}    ${vals[0]}`, ...vals.slice(1).map((v) => `...    ${v}`)]
          : [`@{${coll}}`];
        body = lines.join("\n");
      } else {
        const ents = items.map(({ r, i }) => `${names[i] ?? `FIELD_${i + 1}`}=${dv(r)}`);
        const lines = ents.length
          ? [`&{${coll}}    ${ents[0]}`, ...ents.slice(1).map((e) => `...    ${e}`)]
          : [`&{${coll}}`];
        body = lines.join("\n");
      }
    } else {
      const rr = items.map(({ r, i }) => ({ key: names[i] ?? `FIELD_${i + 1}`, en: r.en, ar: r.ar }));
      body = toRobotVars(rr, mode, pairSep, robotKind);
    }
    return robotHeader ? `*** Variables ***\n${body}` : body;
  }

  function robotLineFor(r: Row, idx: number, uniq?: string[]): string {
    if (robotKind === "@") return dv(r);
    const key = uniq?.[idx] ?? varNameFor(r, idx);
    if (robotKind === "&") return `${key}=${dv(r)}`;
    return toRobotVars([{ key, en: r.en, ar: r.ar }], mode, pairSep, robotKind);
  }

  function viewText(): string {
    if (view === "json") return jsonText();
    if (view === "python") return pyText();
    if (view === "csv") return csvText();
    if (view === "rf") return rfText();
    return exportText();
  }

  function exportText(): string {
    if (format === "json") return jsonText();
    if (format === "csv") return csvText();
    if (format === "robot") return rfText();
    return rows.map((r) => dv(r)).join("\n");
  }

  const isRobotTable = view === "table" && format === "robot";
  const isRobotActive = isRobotTable || view === "rf";
  // Deduped variable names, parallel to `rows` — shared by dict keys + members.
  const uniqNames: string[] = useMemo(() => uniqueVarNames(), [rows, varNames]);
  const allIn = rows.length > 0 && rows.every((r) => !excluded.includes(r.key));
  const someIn = rows.some((r) => !excluded.includes(r.key));
  const toggleRow = (key: string) =>
    setExcluded((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key]));
  const toggleAllRows = () => setExcluded(allIn ? rows.map((r) => r.key) : []);

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <div className="dg-seg" role="group" aria-label={t("datagen.mode")}>
          {(["en", "ar", "pair"] as LocaleMode[]).map((m) => (
            <button key={m} className={mode === m ? "dg-chip active" : "dg-chip"} onClick={() => setMode(m)} aria-pressed={mode === m}>
              {t(`datagen.mode.${m}` as never)}
            </button>
          ))}
        </div>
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

      <div className="panel-card dg-gen">
        <div className="dg-gen-head">
          <strong><Shapes size={13} aria-hidden /> {t("datagen.generators")}</strong>
          <span className="dg-count">{CATS.filter((c) => t(`datagen.cat.${c}` as never).toLowerCase().includes(catFilter.trim().toLowerCase())).length}/{CATS.length}</span>
          <span style={{ flex: 1 }} />
          <span className="res-search dg-filter">
            <Search size={13} aria-hidden />
            <input
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              placeholder={t("datagen.filterCats")}
              aria-label={t("datagen.filterCats")}
            />
          </span>
        </div>
        <div className="dg-cats" role="group" aria-label={t("datagen.generators")}>
          {CATS.filter((c) => t(`datagen.cat.${c}` as never).toLowerCase().includes(catFilter.trim().toLowerCase())).map((c) => (
            <button key={c} className={cat === c ? "dg-chip active" : "dg-chip"} onClick={() => setCat(c)} aria-pressed={cat === c}>
              {t(`datagen.cat.${c}` as never)}
            </button>
          ))}
          {CATS.filter((c) => t(`datagen.cat.${c}` as never).toLowerCase().includes(catFilter.trim().toLowerCase())).length === 0 && (
            <span className="muted" style={{ fontSize: 12 }}>{t("datagen.noCats")}</span>
          )}
        </div>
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

      <div className="dg-hint" dir="auto"><Info size={13} aria-hidden /><span>{t("datagen.hint")}</span></div>

      <div className="panel-card dg-export">
        <div className="dg-export-top">
          <div className="dg-export-opts">
          {view === "table" && (
            <label className="dg-opt"><span>{t("datagen.format")}</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
                <option value="plain">{t("datagen.format.plain")}</option>
                <option value="robot">{t("datagen.format.robot")}</option>
                <option value="json">{t("datagen.format.json")}</option>
                <option value="csv">{t("datagen.format.csv")}</option>
              </select>
            </label>
          )}
          {isRobotActive && (
            <label className="dg-check">
              <input type="checkbox" checked={robotHeader} onChange={(e) => setRobotHeader(e.target.checked)} />
              {t("datagen.robotHeader")}
            </label>
          )}
          {isRobotActive && (
            <div className="dg-seg" role="group" aria-label={t("datagen.varKind")}>
              {(["$", "@", "&"] as RobotVarKind[]).map((k) => (
                <button
                  key={k}
                  className={robotKind === k ? "dg-chip active" : "dg-chip"}
                  onClick={() => setRobotKind(k)}
                  title={k === "$" ? t("datagen.varScalar") : k === "@" ? t("datagen.varList") : t("datagen.varDict")}
                  aria-pressed={robotKind === k}
                >
                  {k === "$" ? "${}" : k === "@" ? "@{}" : "&{}"}
                </button>
              ))}
            </div>
          )}
          {(view === "table" || view === "rf") && mode === "pair" && (
            <label className="dg-opt"><span>{t("datagen.pairSep")}</span>
              <select value={pairSep} onChange={(e) => setPairSep(e.target.value)}>
                <option value=" / ">EN / AR</option>
                <option value=" | ">EN | AR</option>
                <option value=" — ">EN — AR</option>
              </select>
            </label>
          )}
          {isRobotActive && (robotKind === "@" || robotKind === "&") && (
            <>
              <label className="dg-opt"><span>{t("datagen.collName")}</span>
                <span className="dg-coll">
                  <span className="dg-coll-sig" aria-hidden>{robotKind}{"{}"}</span>
                  <input
                    value={collName}
                    onChange={(e) => setCollName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_").slice(0, 64))}
                    spellCheck={false}
                    aria-label={t("datagen.collName")}
                  />
                </span>
              </label>
              <span className="dg-count">{t("datagen.included", { n: rows.filter((r) => !excluded.includes(r.key)).length, m: rows.length })}</span>
            </>
          )}
        </div>
        <div className="dg-actionbar" role="group" aria-label={`${t("datagen.copyAll")} / ${t("datagen.insertAll")}`}>
          <button className="icon-btn dg-act" onClick={() => void copy(viewText(), "__all")} title={t("datagen.copyAll")} aria-label={t("datagen.copyAll")}>
            {copied === "__all" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          </button>
          <button className="icon-btn primary dg-act" onClick={() => onInsert(viewText())} title={t("datagen.insertAll")} aria-label={t("datagen.insertAll")}>
            <Plus size={15} aria-hidden />
          </button>
        </div>
        </div>
        <div className="dg-export-views">
          <div className="dg-seg" role="group" aria-label={t("datagen.view")}>
            {(["table", "json", "python", "csv", "rf"] as DataView[]).map((v) => (
              <button key={v} className={view === v ? "dg-chip active" : "dg-chip"} onClick={() => setView(v)} aria-pressed={view === v}>
                {t(`datagen.view.${v}` as never)}
              </button>
            ))}
          </div>
          <span style={{ flex: 1 }} />
          <span className="dg-count">{t("datagen.viewRows", { n: rows.length })}</span>
        </div>
      </div>

      {view === "table" ? (
      <div className="panel-card dg-card">
        <table className="dg-table">
          <thead>
            <tr>
              {isRobotTable && (
                <th className="dg-th dg-th-check">
                  <input
                    type="checkbox"
                    checked={allIn}
                    ref={(el) => { if (el) el.indeterminate = someIn && !allIn; }}
                    onChange={toggleAllRows}
                    title={t("datagen.toggleAll")}
                    aria-label={t("datagen.toggleAll")}
                  />
                </th>
              )}
              <th className="dg-th dg-th-num" aria-label="#">#</th>
              <th className="dg-th">{t("datagen.colField")}</th>
              {mode === "pair" ? (
                <>
                  <th className="dg-th"><span className="dg-dot en" aria-hidden /> {t("datagen.colEn")}</th>
                  <th className="dg-th"><span className="dg-dot ar" aria-hidden /> {t("datagen.colAr")}</th>
                </>
              ) : (
                <th className="dg-th">{t("datagen.colValue")}</th>
              )}
              {isRobotTable && robotKind !== "@" && (
                <th className="dg-th">{t("datagen.colVar")}</th>
              )}
              <th className="dg-th dg-th-act" aria-label={t("datagen.copy")} />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 600).map((r, idx) => {
              const single = dv(r);
              const robotLine = robotLineFor(r, idx, uniqNames);
              const insertText = isRobotTable ? robotLine : single;
              const copyText = isRobotTable ? robotLine : single;
              const defName = defaultVarName(r, idx);
              const isOut = isRobotTable && excluded.includes(r.key);
              return (
                <tr key={r.key} className={isOut ? "dg-row is-out" : "dg-row"}>
                  {isRobotTable && (
                    <td className="dg-td dg-td-check">
                      <input
                        type="checkbox"
                        checked={!excluded.includes(r.key)}
                        onChange={() => toggleRow(r.key)}
                        title={t("datagen.includeTip")}
                        aria-label={`${t("datagen.includeTip")}: ${t(r.labelKey as never)}`}
                      />
                    </td>
                  )}
                  <td className="dg-td dg-td-num" aria-hidden>{idx + 1}</td>
                  <td className="dg-td"><span className="dg-field">{t(r.labelKey as never)}</span></td>
                  {mode === "pair" ? (
                    <>
                      <td className="dg-td dg-val" dir="auto">{r.en}</td>
                      <td className="dg-td dg-val" dir="auto">{r.ar}</td>
                    </>
                  ) : (
                    <td className="dg-td dg-val" dir="auto">{single}</td>
                  )}
                  {isRobotTable && robotKind !== "@" && (
                    <td className="dg-td">
                      <input
                        value={varNames[r.key] ?? defName}
                        placeholder={defName}
                        onChange={(e) => {
                          const v = e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_").slice(0, 64);
                          setVarNames((p) => ({ ...p, [r.key]: v }));
                        }}
                        title={t("datagen.varName")}
                        aria-label={t("datagen.varName")}
                        spellCheck={false}
                        className="dg-var"
                      />
                    </td>
                  )}
                  <td className="dg-td dg-td-act">
                    <div className="dg-actions" role="group" aria-label={t(r.labelKey as never)}>
                      <button className="icon-btn sm" onClick={() => void copy(copyText, r.key)} title={t("datagen.copy")} aria-label={t("datagen.copy")}>
                        {copied === r.key ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                      </button>
                      <button className="icon-btn primary sm" onClick={() => onInsert(insertText)} title={t("datagen.insert")} aria-label={t("datagen.insert")}>
                        <Plus size={13} aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      ) : view === "csv" ? (
      <div className="panel-card dg-card">
        <div className="dg-codehead">
          <span className="dg-count">{t("datagen.viewRows", { n: rows.length })}</span>
          <span style={{ flex: 1 }} />
          <button className="icon-btn sm" onClick={() => void copy(viewText(), "__view")} title={t("datagen.copy")} aria-label={t("datagen.copy")}>
            {copied === "__view" ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          </button>
        </div>
        <table className="dg-table">
          <thead>
            <tr>
              <th className="dg-th dg-th-num" aria-label="#">#</th>
              <th className="dg-th">{t("datagen.colField")}</th>
              <th className="dg-th"><span className="dg-dot en" aria-hidden /> {t("datagen.colEn")}</th>
              <th className="dg-th"><span className="dg-dot ar" aria-hidden /> {t("datagen.colAr")}</th>
              <th className="dg-th">{t("datagen.colValue")}</th>
            </tr>
          </thead>
          <tbody>
            {mappedRows().slice(0, 600).map((m, idx) => (
              <tr key={idx} className="dg-row">
                <td className="dg-td dg-td-num" aria-hidden>{idx + 1}</td>
                <td className="dg-td"><span className="dg-field">{m.field}</span></td>
                <td className="dg-td dg-val" dir="auto">{m.en}</td>
                <td className="dg-td dg-val" dir="auto">{m.ar}</td>
                <td className="dg-td dg-val" dir="auto">{m.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      ) : (
      <div className="panel-card dg-card">
        <div className="dg-codehead">
          <span className="dg-count">{t("datagen.viewRows", { n: rows.length })}</span>
          <span style={{ flex: 1 }} />
          <button className="icon-btn sm" onClick={() => void copy(viewText(), "__view")} title={t("datagen.copy")} aria-label={t("datagen.copy")}>
            {copied === "__view" ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          </button>
        </div>
        <pre
          dir="auto"
          className="dg-code"
          dangerouslySetInnerHTML={{ __html: highlightHtml(viewText(), view === "json" ? "json" : view === "python" ? "python" : "robot") }}
        />
      </div>
      )}
      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
        {seedLocked ? t("datagen.seedOn", { n: seedNum }) : t("datagen.noEditor")}
      </div>
    </div>
  );
}

function pickGender(g: Gender | "any"): Gender {
  return g === "any" ? (rand() < 0.5 ? "m" : "f") : g;
}
