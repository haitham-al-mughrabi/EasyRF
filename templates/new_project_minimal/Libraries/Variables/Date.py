FORMATS = {
        'yyyy-mm-dd': '%Y-%m-%d',
        'mm/dd/yyyy': '%m/%d/%Y',
        'dd/mm/yyyy': '%d/%m/%Y',
        'dd-mm-yyyy': '%d-%m-%Y',
        'mm-dd-yyyy': '%m-%d-%Y',
        'yyyy/mm/dd': '%Y/%m/%d',
        'mmddyyyy': '%m%d%Y',
        'yyyymmdd': '%Y%m%d',
    }

HIJRI_MONTHS_TO_NUMBER = {
        "المحرم": 1, "صفر": 2, "ربيع الأول": 3, "ربيع الآخر": 4,
        "جمادى الأولى": 5, "جمادى الآخرة": 6, "رجب": 7, "شعبان": 8,
        "رمضان": 9, "شوال": 10, "ذو القعدة": 11, "ذو الحجة": 12
    }

    # Gregorian Levantine Calendar (Arabic Name -> Number)
LEVANTINE_GREGORIAN_MONTHS = {
        "كانون الثاني": 1, "شباط": 2, "آذار": 3, "نيسان": 4,
        "أيار": 5, "حزيران": 6, "تموز": 7, "آب": 8,
        "أيلول": 9, "تشرين الأول": 10, "تشرين الثاني": 11, "كانون الأول": 12
    }

    # Gregorian Levantine Calendar (English Transliterated Name -> Number)
LEVANTINE_GREGORIAN_MONTHS_TRANSLITERATED = {
        "Kanun Ath-Thani": 1, "Shubat": 2, "Adhar": 3, "Nisan": 4,
        "Ayyar": 5, "Haziran": 6, "Tammuz": 7, "Ab": 8,
        "Aylul": 9, "Tishrin Al-Awwal": 10, "Tishrin Ath-Thani": 11, "Kanun Al-Awwal": 12
    }

    # Standard Gregorian Calendar (Arabic Name -> Number)
ARABIC_STANDARD_GREGORIAN_MONTHS = {
        "يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4,
        "مايو": 5, "يونيو": 6, "يوليو": 7, "أغسطس": 8,
        "سبتمبر": 9, "أكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12
    }

    # Standard Gregorian Calendar (English Name -> Number)
ENGLISH_STANDARD_GREGORIAN_MONTHS = {
        "January": 1, "February": 2, "March": 3, "April": 4,
        "May": 5, "June": 6, "July": 7, "August": 8,
        "September": 9, "October": 10, "November": 11, "December": 12
    }
