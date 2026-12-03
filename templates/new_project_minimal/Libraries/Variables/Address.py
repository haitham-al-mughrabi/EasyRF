from Libraries.Variables.Regions_Cities.Riyadh_Region import RIYADH_REGION
from Libraries.Variables.Regions_Cities.Makka_Region import MAKKA_REGION
from Libraries.Variables.Regions_Cities.Madina_Region import MADINA_REGION
from Libraries.Variables.Regions_Cities.Qassiem_Region import QASSIEM_REGION
from Libraries.Variables.Regions_Cities.Eastern_Region import EASTRERN_REGION
from Libraries.Variables.Regions_Cities.Asir_Region import ASIR_REGION
from Libraries.Variables.Regions_Cities.Tabuk_Region import TABUK_REGION
from Libraries.Variables.Regions_Cities.Hail_Region import HAIL_REGION
from Libraries.Variables.Regions_Cities.Northern_Borders_Region import NORTHERN_BORDERS_REGION
from Libraries.Variables.Regions_Cities.Jazan_Region import JAZAN_REGION
from Libraries.Variables.Regions_Cities.Najran_Region import NAJRAN_REGION
from Libraries.Variables.Regions_Cities.Al_Bahah_Region import AL_BAHAB_REGION
from Libraries.Variables.Regions_Cities.Al_Jawf_Region import AL_JAWF_REGION

administrative_areas = {
    "منطقة الرياض": "Riyadh Region",
    "منطقة مكة المكرمة": "Makkah Region",
    "منطقة المدينة المنورة": "Madinah Region",
    "منطقة القصيم": "Qassim Region",
    "المنطقة الشرقية": "Eastern Region",
    "منطقة عسير": "Asir Region",
    "منطقة تبوك": "Tabuk Region",
    "منطقة حائل": "Hail Region",
    "منطقة الحدود الشمالية": "Northern Borders Region",
    "منطقة جازان": "Jazan Region",
    "منطقة نجران": "Najran Region",
    "منطقة الباحة": "Al Bahah Region",
    "منطقة الجوف": "Al Jawf Region",
}

administrative_areas_list = list(administrative_areas.values())

administrative_areas_dict = {
    "Riyadh Region": "1",
    "Makkah Region": "2",
    "Madinah Region": "3",
    "Qassim Region": "4",
    "Eastern Region": "5",
    "Asir Region": "6",
    "Tabuk Region": "7",
    "Hail Region": "8",
    "Northern Borders Region": "9",
    "Jazan Region": "10",
    "Najran Region": "11",
    "Al Bahah Region": "12",
    "Al Jawf Region": "13",
}

en_ar_administrative_areas = {
  "Riyadh Region": {
    "id": "1",
    "nameAr": "منطقة الرياض",
    "nameEn": "Riyadh Region"
  },
  "Makkah Region": {
    "id": "2",
    "nameAr": "منطقة مكة المكرمة",
    "nameEn": "Makkah Region"
  },
  "Madinah Region": {
    "id": "3",
    "nameAr": "منطقة المدينة المنورة",
    "nameEn": "Madinah Region"
  },
  "Qassim Region": {
    "id": "4",
    "nameAr": "منطقة القصيم",
    "nameEn": "Qassim Region"
  },
  "Eastern Region": {
    "id": "5",
    "nameAr": "المنطقة الشرقية",
    "nameEn": "Eastern Region"
  },
  "Asir Region": {
    "id": "6",
    "nameAr": "منطقة عسير",
    "nameEn": "Asir Region"
  },
  "Tabuk Region": {
    "id": "7",
    "nameAr": "منطقة تبوك",
    "nameEn": "Tabuk Region"
  },
  "Hail Region": {
    "id": "8",
    "nameAr": "منطقة حائل",
    "nameEn": "Hail Region"
  },
  "Northern Borders Region": {
    "id": "9",
    "nameAr": "منطقة الحدود الشمالية",
    "nameEn": "Northern Borders Region"
  },
  "Jazan Region": {
    "id": "10",
    "nameAr": "منطقة جازان",
    "nameEn": "Jazan Region"
  },
  "Najran Region": {
    "id": "11",
    "nameAr": "منطقة نجران",
    "nameEn": "Najran Region"
  },
  "Al Bahah Region": {
    "id": "12",
    "nameAr": "منطقة الباحة",
    "nameEn": "Al Bahah Region"
  },
  "Al Jawf Region": {
    "id": "13",
    "nameAr": "منطقة الجوف",
    "nameEn": "Al Jawf Region"
  }
}

# Major cities by administrative area - UPDATED with new data
cities_by_area = {
    "منطقة الرياض": RIYADH_REGION,
    "منطقة مكة المكرمة": MAKKA_REGION,
    "منطقة المدينة المنورة": MADINA_REGION,
    "منطقة القصيم": QASSIEM_REGION,
    "المنطقة الشرقية": EASTRERN_REGION,
    "منطقة عسير": ASIR_REGION,
    "منطقة تبوك": TABUK_REGION,
    "منطقة حائل": HAIL_REGION,
    "منطقة الحدود الشمالية": NORTHERN_BORDERS_REGION,
    "منطقة الباحة": AL_BAHAB_REGION,
    "منطقة الجوف": AL_JAWF_REGION,
    "منطقة جازان": JAZAN_REGION,
    "منطقة نجران": NAJRAN_REGION,
}

# Streets by city (focusing on major cities - using Arabic names)
streets_by_city = {
    "الرياض": [
        "طريق الملك فهد",
        "شارع العليا",
        "شارع التحلية",
        "طريق الملك عبدالله",
        "طريق الأمير محمد بن عبدالعزيز",
        "طريق مكة المكرمة",
        "شارع التخصصي",
        "طريق العروبة",
        "طريق الملك خالد",
        "طريق الأمير سلطان",
        "طريق الإمام سعود بن عبدالعزيز",
        "طريق الأمير تركي",
        "شارع المعذر",
        "طريق صلاح الدين الأيوبي",
        "طريق الملك عبدالعزيز",
        "طريق المطار",
        "الطريق الدائري الشمالي",
        "الطريق الدائري الشرقي",
        "الطريق الدائري الغربي",
        "الطريق الدائري الجنوبي",
    ],
    "جدة": [
        "شارع فلسطين",
        "شارع التحلية",
        "شارع الأمير محمد بن عبدالعزيز",
        "طريق الملك عبدالله",
        "طريق المدينة",
        "شارع حراء",
        "شارع الأمير فهد",
        "طريق الملك عبدالعزيز",
        "شارع الأندلس",
        "طريق الملك فهد",
        "طريق الكورنيش",
        "شارع الروضة",
        "شارع السلام",
        "شارع الجامعة",
        "شارع الأمير سلطان",
        "شارع ساري",
        "طريق المدينة المنورة",
        "شارع الفلاح",
    ],
    "مكة المكرمة": [
        "شارع إبراهيم الخليل",
        "شارع أجياد",
        "شارع الحرم",
        "طريق الملك عبدالله",
        "طريق الهجرة",
        "شارع أم القرى",
        "شارع المنصور",
        "شارع المسجد الحرام",
        "شارع عبدالله عارف",
        "طريق الملك عبدالعزيز",
        "طريق الملك فهد",
        "شارع التنعيم",
    ],
    "المدينة المنورة": [
        "طريق الملك فيصل",
        "طريق أبو بكر الصديق",
        "طريق عمر بن الخطاب",
        "طريق عثمان بن عفان",
        "طريق علي بن أبي طالب",
        "طريق قباء",
        "طريق الملك عبدالله",
        "طريق الأمير محمد بن عبدالعزيز",
        "طريق المطار",
        "طريق السلام",
        "شارع النخيل",
        "شارع الأمير",
    ],
    "الدمام": [
        "شارع الملك خالد",
        "شارع الملك سعود",
        "طريق الملك فهد",
        "طريق الأمير محمد بن فهد",
        "الشارع الأول",
        "طريق الخبر-الدمام السريع",
        "طريق الساحل",
        "شارع الأمير نايف",
        "شارع الظهران",
        "طريق الملك عبدالعزيز",
        "شارع الأمير",
    ],
    "أبها": [
        "طريق الملك خالد",
        "طريق الملك فهد",
        "طريق الملك عبدالله",
        "شارع الأمير سلطان",
        "شارع السد",
        "طريق أبها",
        "طريق المدينة",
    ],
}

# General streets for cities not explicitly listed
general_streets = [
    "طريق الملك فهد",
    "طريق الملك عبدالله",
    "طريق الملك عبدالعزيز",
    "طريق الملك خالد",
    "طريق الأمير سلطان",
    "طريق الأمير محمد",
    "شارع السلام",
    "شارع النور",
    "طريق المدينة",
    "طريق المطار",
    "طريق الكورنيش",
    "شارع الجامعة",
    "شارع فلسطين",
    "الشارع الرئيسي",
    "شارع القصر",
    "شارع الجوهرة",
]

# Neighborhoods by city (using Arabic names)
neighborhoods_by_city = {
    "الرياض": [
        "العليا",
        "الملز",
        "المربع",
        "الحي الدبلوماسي",
        "المعيف",
        "المروج",
        "السليمانية",
        "النخيل",
        "الياسمين",
        "الربوة",
        "الوادي",
        "الغدير",
        "الحمراء",
        "حطين",
        "قرطبة",
        "الصحافة",
        "حي الملك عبدالله المالي",
        "الرائد",
        "الرمال",
        "الإزدهار",
        "المعذر",
        "النهضة",
        "التعاون",
        "الروابي",
    ],
    "جدة": [
        "الحمراء",
        "الروضة",
        "الزهراء",
        "الخالدية",
        "الصفا",
        "النهضة",
        "الفيصلية",
        "السلامة",
        "الشاطئ",
        "الأندلس",
        "الرحاب",
        "النهضة",
        "العزيزية",
        "الربوة",
        "بريمان",
        "الورود",
        "المنار",
        "المروة",
        "النزهة",
        "المحمدية",
    ],
    "مكة المكرمة": [
        "أجياد",
        "العزيزية",
        "الغسالة",
        "الهجلة",
        "الهنداوية",
        "النزهة",
        "الرصيفة",
        "الشوقية",
        "الزاهر",
        "الزهراء",
        "جبل النور",
        "جبل عمر",
        "كدي",
        "مسفلة",
        "التنعيم",
    ],
    "المدينة المنورة": [
        "قباء",
        "العريض",
        "الفتح",
        "الخالدية",
        "الإسكان",
        "الروابي",
        "السلام",
        "الشهداء",
        "الأزهري",
        "الرانوناء",
        "العنابس",
        "المبعوث",
        "النخيل",
        "الوبرة",
    ],
    "الدمام": [
        "الفيصلية",
        "البادية",
        "العدامة",
        "العنود",
        "الجامعيين",
        "الناصرية",
        "الريان",
        "الشاطئ",
        "الطبيشي",
        "العزيزية",
        "حي الملك فهد",
        "حي الأمير محمد بن سعود",
    ],
}

# General neighborhoods for cities not explicitly listed
general_neighborhoods = [
    "النزهة",
    "الفيصلية",
    "السلامة",
    "العزيزية",
    "الروضة",
    "النهضة",
    "السلام",
    "حي الملك فهد",
    "الواحة",
    "الشاطئ",
    "الخالدية",
    "النعيم",
    "النسيم",
    "الأندلس",
    "الزهراء",
    "المنار",
    "الورود",
    "حي المدينة",
    "الحي المركزي",
]

# Postal code information by region
postal_code_by_region = {
    "منطقة الرياض": (11000, 13999),
    "منطقة مكة المكرمة": (21000, 25999),
    "منطقة المدينة المنورة": (41000, 42999),
    "منطقة القصيم": (51000, 52999),
    "المنطقة الشرقية": (31000, 34999),
    "منطقة عسير": (61000, 62999),
    "منطقة تبوك": (47000, 47999),
    "منطقة حائل": (55000, 55999),
    "منطقة الحدود الشمالية": (75000, 75999),
    "منطقة جازان": (45000, 45999),
    "منطقة نجران": (66000, 66999),
    "منطقة الباحة": (65000, 65999),
    "منطقة الجوف": (72000, 72999),
}

# Default postal code range for regions not explicitly listed
default_postal_range = (10000, 99999)

# Arabic building number formats
building_formats = [
    "مبنى {number}",
    "عمارة {number}",
    "بناية {number}",
    "رقم {number}",
    "مبنى {number} {letter}",
    "رقم {number} وحدة {unit}",
]
