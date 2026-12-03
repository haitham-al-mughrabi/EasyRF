import random
import re
from typing import List, Optional
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class CountryDataGenerator:
    """
    Robot Framework library for country/locale test data:
    countries (English + Arabic names, ISO codes, dial codes)
    and language codes.

    The curated list covers the Gulf, wider MENA and the most common
    expatriate/visitor nationalities in Saudi Arabia.

    Examples:
    | ${c}= | Generate Country |
    | ${code}= | Generate Dial Code | country=EG |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    COUNTRIES = [
        {"iso2": "SA", "iso3": "SAU", "en": "Saudi Arabia", "ar": "المملكة العربية السعودية", "dial": "966"},
        {"iso2": "AE", "iso3": "ARE", "en": "United Arab Emirates", "ar": "الإمارات", "dial": "971"},
        {"iso2": "KW", "iso3": "KWT", "en": "Kuwait", "ar": "الكويت", "dial": "965"},
        {"iso2": "BH", "iso3": "BHR", "en": "Bahrain", "ar": "البحرين", "dial": "973"},
        {"iso2": "QA", "iso3": "QAT", "en": "Qatar", "ar": "قطر", "dial": "974"},
        {"iso2": "OM", "iso3": "OMN", "en": "Oman", "ar": "عُمان", "dial": "968"},
        {"iso2": "JO", "iso3": "JOR", "en": "Jordan", "ar": "الأردن", "dial": "962"},
        {"iso2": "EG", "iso3": "EGY", "en": "Egypt", "ar": "مصر", "dial": "20"},
        {"iso2": "SD", "iso3": "SDN", "en": "Sudan", "ar": "السودان", "dial": "249"},
        {"iso2": "YE", "iso3": "YEM", "en": "Yemen", "ar": "اليمن", "dial": "967"},
        {"iso2": "TR", "iso3": "TUR", "en": "Turkiye", "ar": "تركيا", "dial": "90"},
        {"iso2": "IN", "iso3": "IND", "en": "India", "ar": "الهند", "dial": "91"},
        {"iso2": "PK", "iso3": "PAK", "en": "Pakistan", "ar": "باكستان", "dial": "92"},
        {"iso2": "PH", "iso3": "PHL", "en": "Philippines", "ar": "الفلبين", "dial": "63"},
        {"iso2": "BD", "iso3": "BGD", "en": "Bangladesh", "ar": "بنغلاديش", "dial": "880"},
        {"iso2": "LK", "iso3": "LKA", "en": "Sri Lanka", "ar": "سريلانكا", "dial": "94"},
        {"iso2": "ID", "iso3": "IDN", "en": "Indonesia", "ar": "إندونيسيا", "dial": "62"},
        {"iso2": "MY", "iso3": "MYS", "en": "Malaysia", "ar": "ماليزيا", "dial": "60"},
        {"iso2": "US", "iso3": "USA", "en": "United States", "ar": "الولايات المتحدة", "dial": "1"},
        {"iso2": "GB", "iso3": "GBR", "en": "United Kingdom", "ar": "بريطانيا", "dial": "44"},
        {"iso2": "FR", "iso3": "FRA", "en": "France", "ar": "فرنسا", "dial": "33"},
        {"iso2": "DE", "iso3": "DEU", "en": "Germany", "ar": "ألمانيا", "dial": "49"},
        {"iso2": "CA", "iso3": "CAN", "en": "Canada", "ar": "كندا", "dial": "1"},
        {"iso2": "AU", "iso3": "AUS", "en": "Australia", "ar": "أستراليا", "dial": "61"},
    ]

    LANGUAGES = [
        {"code": "ar", "name": "Arabic"},
        {"code": "en", "name": "English"},
        {"code": "fr", "name": "French"},
        {"code": "es", "name": "Spanish"},
        {"code": "de", "name": "German"},
        {"code": "tr", "name": "Turkish"},
        {"code": "hi", "name": "Hindi"},
        {"code": "ur", "name": "Urdu"},
        {"code": "tl", "name": "Tagalog"},
        {"code": "bn", "name": "Bengali"},
        {"code": "fa", "name": "Persian"},
        {"code": "id", "name": "Indonesian"},
        {"code": "ms", "name": "Malay"},
    ]

    @keyword("Generate Country")
    def generate_country(self) -> dict:
        """
        Generates a random country dictionary.

        Returns:
            Dictionary with iso2, iso3, en, ar and dial keys.

        Example:
        | ${c}= | Generate Country |
        """
        return dict(random.choice(self.COUNTRIES))

    @keyword("Get Country By Code")
    def get_country_by_code(self, code: str) -> dict:
        """
        Looks up a country by ISO2 or ISO3 code.

        Args:
            code: 2- or 3-letter ISO code.

        Returns:
            Country dictionary.

        Example:
        | ${c}= | Get Country By Code | EG |
        """
        key = str(code).strip().upper()
        for country in self.COUNTRIES:
            if key in (country["iso2"], country["iso3"]):
                return dict(country)
        valid = ", ".join(c["iso2"] for c in self.COUNTRIES)
        raise ValueError(f"Unknown country code '{code}'. Valid: {valid}.")

    @keyword("Generate Dial Code")
    def generate_dial_code(self, country: Optional[str] = None) -> str:
        """
        Generates a dialing code, optionally for a specific country.

        Args:
            country: ISO2/ISO3 code (random country when omitted).

        Returns:
            Dial code string (without ``+``).

        Example:
        | ${dial}= | Generate Dial Code | country=EG |
        """
        if country is None:
            return random.choice(self.COUNTRIES)["dial"]
        return self.get_country_by_code(country)["dial"]

    @keyword("Validate ISO Country Code")
    def validate_iso_country_code(self, code) -> bool:
        """
        Checks whether a code is a known ISO2/ISO3 country code.

        Args:
            code: Code string to validate.

        Returns:
            True if known, False otherwise.

        Example:
        | ${valid}= | Validate ISO Country Code | SA |
        """
        key = str(code).strip().upper()
        return any(key in (c["iso2"], c["iso3"]) for c in self.COUNTRIES)

    @keyword("Generate Language")
    def generate_language(self) -> dict:
        """
        Generates a random language dictionary.

        Returns:
            Dictionary with code and name keys.

        Example:
        | ${lang}= | Generate Language |
        """
        return dict(random.choice(self.LANGUAGES))

    @keyword("Generate Locale")
    def generate_locale(self) -> str:
        """
        Generates a random locale tag (e.g. ``ar-SA``, ``en-US``).

        Returns:
            Locale string.

        Example:
        | ${locale}= | Generate Locale |
        """
        pairs = [("ar", "SA"), ("ar", "EG"), ("en", "US"), ("en", "SA"),
                 ("ur", "PK"), ("hi", "IN"), ("tl", "PH"), ("fr", "FR")]
        language, region = random.choice(pairs)
        return f"{language}-{region}"

    @keyword("Get Supported Countries")
    def get_supported_countries(self) -> List[str]:
        """
        Returns the supported ISO2 country codes.

        Returns:
            List of ISO2 codes.

        Example:
        | @{codes}= | Get Supported Countries |
        """
        return [c["iso2"] for c in self.COUNTRIES]

    CONTINENT_BY_ISO2 = {
        "SA": "Asia", "AE": "Asia", "KW": "Asia", "BH": "Asia",
        "QA": "Asia", "OM": "Asia", "JO": "Asia", "EG": "Africa",
        "SD": "Africa", "YE": "Asia", "TR": "Asia", "IN": "Asia",
        "PK": "Asia", "PH": "Asia", "BD": "Asia", "LK": "Asia",
        "ID": "Asia", "MY": "Asia", "US": "North America",
        "GB": "Europe", "FR": "Europe", "DE": "Europe",
        "CA": "North America", "AU": "Oceania",
    }
    RTL_LANGUAGES = {"ar", "he", "fa", "ur", "ps", "ku", "yi", "dv"}

    @keyword("Get Continent")
    def get_continent(self, code: str) -> str:
        """
        Returns the continent for a supported ISO2/ISO3 country code.

        Args:
            code: ISO country code.

        Returns:
            Continent name.

        Example:
        | ${continent}= | Get Continent | SA |
        """
        key = str(code).strip().upper()
        for country in self.COUNTRIES:
            if key in (country["iso2"], country["iso3"]):
                return self.CONTINENT_BY_ISO2[country["iso2"]]
        raise ValueError(f"Unknown country code '{code}'.")

    @keyword("Get Countries By Continent")
    def get_countries_by_continent(self, continent: str) -> List[dict]:
        """
        Returns supported countries on a continent.

        Args:
            continent: Continent name (e.g. Asia, Europe, Africa).

        Returns:
            List of country dictionaries.

        Example:
        | @{countries}= | Get Countries By Continent | Asia |
        """
        wanted = str(continent).strip().lower()
        return [dict(c) for c in self.COUNTRIES
                if self.CONTINENT_BY_ISO2.get(c["iso2"], "").lower() == wanted]

    @keyword("Is RTL Language")
    def is_rtl_language(self, language_code: str) -> bool:
        """
        Checks whether a language code is right-to-left (ar, he, fa,
        ur, ps, ku, yi, dv).

        Args:
            language_code: ISO 639-1 code.

        Returns:
            True for RTL languages, False otherwise.

        Example:
        | ${rtl}= | Is RTL Language | ar |
        """
        return str(language_code).strip().lower() in self.RTL_LANGUAGES

    @keyword("Get Flag Emoji")
    def get_flag_emoji(self, code: str) -> str:
        """
        Builds the flag emoji for a supported ISO2 country code
        (regional indicator symbols).

        Args:
            code: ISO2 country code (e.g. SA).

        Returns:
            Flag emoji string.

        Example:
        | ${flag}= | Get Flag Emoji | SA |
        """
        key = str(code).strip().upper()
        if not any(key == c["iso2"] for c in self.COUNTRIES):
            raise ValueError(f"Unknown country code '{code}'.")
        return "".join(chr(0x1F1E6 + ord(c) - ord("A")) for c in key)

    @keyword("Detect Country By Dial Code")
    def detect_country_by_dial_code(self, phone_number) -> list:
        """
        Matches dial-code prefixes against the country list
        (returns every match — e.g. +1 maps to US and CA).

        Args:
            phone_number: Number with country code (``+`` optional).

        Returns:
            List of matching country dictionaries (empty when unknown).

        Example:
        | @{matches}= | Detect Country By Dial Code | +441632960961 |
        """
        digits = re.sub(r"\D", "", str(phone_number))
        matches = [dict(c) for c in self.COUNTRIES
                   if digits.startswith(c["dial"]) and (len(digits) == len(c["dial"]) or digits[len(c["dial"]):])]
        # Longest dial code first so +1 NANP-style overlaps sort deterministically.
        matches.sort(key=lambda c: -len(c["dial"]))
        return matches
