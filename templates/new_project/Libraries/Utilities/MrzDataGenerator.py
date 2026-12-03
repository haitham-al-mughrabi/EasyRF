import random
from datetime import datetime
from robot.api.deco import keyword, library
from Libraries.Variables.Names import english_first_names, english_last_names


@library(doc_format='ROBOT')
class MrzDataGenerator:
    """
    Robot Framework library for generating ICAO Doc 9303 TD3
    Machine Readable Zone data (2 x 44 characters) with valid
    check digits (weights 7-3-1, composite check included).

    Field values are caller-supplied (use Latin transliteration for names);
    ``Generate Sample MRZ`` builds a random sample for smoke testing.

    Examples:
    | ${mrz}= | Generate MRZ TD3 | ALOTAIBI | MOHAMMED | A12345678 | SAU | 900101 | M | 350101 |
    | ${ok}= | Validate MRZ TD3 | ${mrz}[line1] | ${mrz}[line2] |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    WEIGHTS = [7, 3, 1]

    def __init__(self):
        self.first_names = english_first_names
        self.last_names = english_last_names

    @classmethod
    def _char_value(cls, char: str) -> int:
        """ICAO check-digit character value (digits, A-Z, '<' filler)."""
        if char == "<":
            return 0
        if char.isdigit():
            return int(char)
        return ord(char.upper()) - 55  # A=10 .. Z=35

    @classmethod
    def _check_digit(cls, text: str) -> str:
        """ICAO 7-3-1 check digit for a data field."""
        total = sum(cls._char_value(c) * cls.WEIGHTS[i % 3] for i, c in enumerate(text))
        return str(total % 10)

    @staticmethod
    def _clean_field(text: str, length: int) -> str:
        """Uppercase, map non A-Z0-9 to filler, then fit to length."""
        import re
        cleaned = re.sub(r"[^A-Z0-9]", "<", str(text).upper().replace(" ", "<"))
        if len(cleaned) > length:
            return cleaned[:length]
        return cleaned.ljust(length, "<")

    @keyword("Generate MRZ TD3")
    def generate_mrz_td3(self, surname: str, given_names: str, passport_number: str,
                         nationality: str, birth_date: str, sex: str,
                         expiry_date: str, personal_number: str = "") -> dict:
        """
        Builds TD3 MRZ lines (44 + 44 chars) with valid check digits.

        Args:
            surname: Surname in Latin letters.
            given_names: Given names in Latin letters.
            passport_number: Up to 9 alphanumeric chars.
            nationality: 3-letter nationality code (e.g. SAU).
            birth_date: Date of birth as YYMMDD.
            sex: ``M``, ``F`` or ``X``.
            expiry_date: Expiry date as YYMMDD.
            personal_number: Optional up to 14 chars (empty when unused).

        Returns:
            Dictionary with line1 and line2.

        Example:
        | ${mrz}= | Generate MRZ TD3 | ALOTAIBI | MOHAMMED | A12345678 | SAU | 900101 | M | 350101 |
        """
        if str(sex).upper() not in ("M", "F", "X"):
            raise ValueError("sex must be M, F or X.")
        for label, value in (("birth_date", birth_date), ("expiry_date", expiry_date)):
            if len(str(value)) != 6 or not str(value).isdigit():
                raise ValueError(f"{label} must be YYMMDD digits.")
        if len(str(passport_number)) > 9:
            raise ValueError("passport_number must be at most 9 characters.")

        name_field = self._clean_field(f"{surname}<<{given_names}", 39)
        line1 = f"P<{str(nationality).upper()[:3].ljust(3, '<')}{name_field}"
        assert len(line1) == 44, line1

        doc_no = self._clean_field(passport_number, 9)
        personal = self._clean_field(personal_number, 14) if personal_number else "<" * 14
        personal_check = self._check_digit(personal) if personal_number else "<"
        line2 = (
            f"{doc_no}{self._check_digit(doc_no)}"
            f"{str(nationality).upper()[:3].ljust(3, '<')}"
            f"{birth_date}{self._check_digit(str(birth_date))}"
            f"{str(sex).upper()}"
            f"{expiry_date}{self._check_digit(str(expiry_date))}"
            f"{personal}{personal_check}"
        )
        composite = self._check_digit(line2[0:10] + line2[13:20] + line2[21:43])
        line2 = line2 + composite
        assert len(line2) == 44, line2
        return {"line1": line1, "line2": line2}

    @keyword("Validate MRZ TD3")
    def validate_mrz_td3(self, line1, line2) -> bool:
        """
        Validates TD3 MRZ lines (lengths, format, all check digits
        including the composite check).

        Args:
            line1: First MRZ line (44 chars).
            line2: Second MRZ line (44 chars).

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate MRZ TD3 | ${mrz}[line1] | ${mrz}[line2] |
        """
        first, second = str(line1).strip().upper(), str(line2).strip().upper()
        if len(first) != 44 or len(second) != 44:
            return False
        if not first.startswith("P<"):
            return False
        allowed = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<")
        if any(c not in allowed for c in first + second):
            return False
        if second[9] != self._check_digit(second[0:9]):
            return False
        if second[19] != self._check_digit(second[13:19]):
            return False
        if second[27] != self._check_digit(second[21:27]):
            return False
        personal, personal_check = second[28:42], second[42]
        if personal.strip("<"):
            if personal_check != self._check_digit(personal):
                return False
        elif personal_check != "<":
            return False
        composite = self._check_digit(second[0:10] + second[13:20] + second[21:43])
        return second[43] == composite

    @keyword("Generate Sample MRZ")
    def generate_sample_mrz(self, nationality: str = "SAU") -> dict:
        """
        Builds a random TD3 sample (random names, adult birth date,
        future expiry) for smoke testing MRZ readers/validators.

        Args:
            nationality: 3-letter nationality code.

        Returns:
            Dictionary with line1, line2 and the source fields.

        Example:
        | ${mrz}= | Generate Sample MRZ |
        """
        surname = random.choice(self.last_names)
        given = random.choice(self.first_names)
        passport_number = random.choice("ABCDEFGHJKLMNPQRSTUVWXYZ") + "".join(random.choices("0123456789", k=8))
        today = datetime.now()
        birth_year = random.randint(today.year - 60, today.year - 18)
        birth = datetime(birth_year, random.randint(1, 12), 1)
        # Clamp day to a valid day of the chosen month.
        next_month = datetime(birth.year + (birth.month == 12), birth.month % 12 + 1, 1)
        last_day = (next_month - datetime(birth.year, birth.month, 1)).days
        birth = birth.replace(day=random.randint(1, last_day))
        expiry = datetime(today.year + random.randint(5, 10), birth.month, min(birth.day, 28))
        mrz = self.generate_mrz_td3(
            surname=surname,
            given_names=given,
            passport_number=passport_number,
            nationality=nationality,
            birth_date=birth.strftime("%y%m%d"),
            sex=random.choice(["M", "F"]),
            expiry_date=expiry.strftime("%y%m%d"),
        )
        mrz.update({
            "surname": surname,
            "given_names": given,
            "passport_number": passport_number,
        })
        return mrz

    @keyword("Calculate MRZ Check Digit")
    def calculate_mrz_check_digit(self, field: str) -> str:
        """
        Calculates the ICAO Doc 9303 check digit (weights 7-3-1) for
        a single MRZ data field, e.g. ``L898902C`` gives ``3``.

        Args:
            field: MRZ field using A-Z, 0-9 and ``<`` filler.

        Returns:
            Single check digit string.

        Example:
        | ${digit}= | Calculate MRZ Check Digit | L898902C |
        """
        text = str(field).strip().upper()
        if not text or any(c not in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<" for c in text):
            raise ValueError("field must use A-Z, 0-9 and '<' only.")
        return self._check_digit(text)
