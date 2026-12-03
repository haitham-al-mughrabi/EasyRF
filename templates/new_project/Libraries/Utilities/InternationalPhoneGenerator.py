import random
import re
from typing import List, Optional
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class InternationalPhoneGenerator:
    """
    Robot Framework library for generating international phone numbers
    in E.164 format (``+<country><national>``).

    Numbers are format-plausible for testing (correct country code,
    length and mobile-prefix structure), not assigned subscriber numbers.
    For Saudi numbers with carrier/region formats, use SaudiPhoneNumberGenerator.

    Examples:
    | ${phone}= | Generate International Phone Number | country=EG |
    | ${e164}= | Generate E164 Phone Number | country_code=44 |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # country -> (country_code, national_length, mobile_prefixes)
    COUNTRY_PLANS = {
        "US": ("1", 10, ["201", "212", "310", "415", "650"]),
        "UK": ("44", 10, ["71", "72", "73", "74", "75", "77", "78", "79"]),
        "EG": ("20", 10, ["10", "11", "12", "15"]),
        "AE": ("971", 9, ["50", "52", "54", "55", "56", "58"]),
        "IN": ("91", 10, ["6", "7", "8", "9"]),
        "PK": ("92", 10, ["30", "31", "32", "33", "34", "35"]),
        "PH": ("63", 10, ["90", "91", "92", "93", "94", "95", "96", "97"]),
        "SA": ("966", 9, ["50", "53", "54", "55", "56", "58", "59"]),
        "KW": ("965", 8, ["55", "60", "65", "66", "94", "95", "96", "97", "98", "99"]),
        "QA": ("974", 8, ["33", "55", "66", "77", "99"]),
        "BH": ("973", 8, ["32", "33", "34", "35", "36", "37", "38", "39"]),
        "OM": ("968", 8, ["71", "72", "73", "79", "91", "92", "93", "94", "95", "96", "97", "98", "99"]),
        "JO": ("962", 9, ["77", "78", "79"]),
        "TR": ("90", 10, ["53", "54", "55", "56", "57"]),
        "FR": ("33", 9, ["6", "7"]),
        "DE": ("49", 11, ["151", "152", "157", "159", "170", "171", "175"]),
    }

    E164_PATTERN = re.compile(r"^\+\d{7,15}$")

    @keyword("Generate International Phone Number")
    def generate_international_phone_number(self, country: str = "US",
                                            with_plus: bool = True) -> str:
        """
        Generates an international mobile number for a country.

        Args:
            country: ISO country key (see Get Supported Country Codes).
            with_plus: Include the leading ``+`` (E.164 style).

        Returns:
            Phone number string.

        Example:
        | ${phone}= | Generate International Phone Number | country=EG |
        """
        key = str(country).strip().upper()
        if key not in self.COUNTRY_PLANS:
            valid = ", ".join(sorted(self.COUNTRY_PLANS.keys()))
            raise ValueError(f"Unsupported country '{country}'. Valid: {valid}.")
        country_code, national_length, prefixes = self.COUNTRY_PLANS[key]
        prefix = random.choice(prefixes)
        rest = "".join(random.choices("0123456789", k=national_length - len(prefix)))
        number = f"{country_code}{prefix}{rest}"
        return f"+{number}" if with_plus else number

    @keyword("Generate E164 Phone Number")
    def generate_e164_phone_number(self, country_code=None) -> str:
        """
        Generates a generic E.164 number for any country code.

        Args:
            country_code: Numeric country code (random common one if omitted).

        Returns:
            E.164 phone number string.

        Example:
        | ${phone}= | Generate E164 Phone Number | country_code=44 |
        """
        if country_code is None:
            country_code = random.choice([plan[0] for plan in self.COUNTRY_PLANS.values()])
        code = str(country_code).strip().lstrip("+")
        if not code.isdigit():
            raise ValueError(f"Invalid country code '{country_code}'.")
        total_length = random.randint(7, 15)
        rest_length = max(total_length - len(code), 4)
        return f"+{code}{''.join(random.choices('0123456789', k=rest_length))}"[:16]

    @keyword("Get Supported Country Codes")
    def get_supported_country_codes(self) -> dict:
        """
        Returns the supported countries with their calling codes.

        Returns:
            Dictionary mapping country key to calling code.

        Example:
        | ${codes}= | Get Supported Country Codes |
        """
        return {key: plan[0] for key, plan in self.COUNTRY_PLANS.items()}

    @keyword("Validate E164 Format")
    def validate_e164_format(self, phone_number) -> bool:
        """
        Validates the E.164 format (``+`` followed by 7-15 digits).

        Args:
            phone_number: Number string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate E164 Format | +201012345678 |
        """
        return bool(self.E164_PATTERN.match(str(phone_number).strip().replace(" ", "")))

    @keyword("Generate Multiple International Numbers")
    def generate_multiple_international_numbers(self, count=5, country: str = "US") -> List[str]:
        """
        Generates multiple international phone numbers.

        Args:
            count: How many numbers to generate.
            country: ISO country key.

        Returns:
            List of phone number strings.

        Example:
        | @{phones}= | Generate Multiple International Numbers | count=10 | country=AE |
        """
        return [self.generate_international_phone_number(country=country)
                for _ in range(int(count))]

    @keyword("Generate Extension Number")
    def generate_extension_number(self, digits: int = 4) -> str:
        """
        Generates a random PBX extension number.

        Args:
            digits: Number of digits (3-6).

        Returns:
            Extension digits string.

        Example:
        | ${ext}= | Generate Extension Number |
        """
        length = int(digits)
        if not 3 <= length <= 6:
            raise ValueError("digits must be between 3 and 6.")
        first = random.choice("123456789")
        return first + "".join(random.choices("0123456789", k=length - 1))

    @keyword("Convert Vanity Number")
    def convert_vanity_number(self, vanity: str) -> str:
        """
        Converts letters to telephone digits (ABC2 .. WXYZ9),
        keeping existing digits (e.g. ``1-800-FLOWERS``).

        Args:
            vanity: Vanity string (letters, digits, separators).

        Returns:
            Digit string.

        Example:
        | ${number}= | Convert Vanity Number | 1-800-FLOWERS |
        """
        mapping = {letter: digit for digit, letters in
                   {"2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL",
                    "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ"}.items()
                   for letter in letters}
        converted = "".join(mapping.get(c, c) if c.isalpha() else c
                            for c in str(vanity).upper())
        return "".join(c for c in converted if c.isdigit())
