import random
import re
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class PostalDataGenerator:
    """
    Robot Framework library for generating postal/ZIP code test data:
    UK postcodes, US ZIPs and Canadian postal codes (all format-valid),
    plus Saudi 5-digit postal codes.

    UK outward codes come from a curated list of real outward codes;
    inward codes follow the standard pattern (digit + 2 letters,
    excluding C, I, K, M, O, V).

    Examples:
    | ${uk}= | Generate UK Postcode |
    | ${zip}= | Generate US ZIP Code |
    | ${ca}= | Generate Canadian Postal Code |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    UK_PATTERN = re.compile(r"^[A-Z]{1,2}[0-9][A-Z0-9]?\s?[0-9][A-BD-HJLNP-UW-Z]{2}$")
    US_PATTERN = re.compile(r"^\d{5}(-\d{4})?$")
    CA_PATTERN = re.compile(
        r"^[ABCEGHJ-NPRSTVXYZ]\d[ABCEGHJ-NPRSTVWXYZ] ?\d[ABCEGHJ-NPRSTVWXYZ]\d$")
    SA_PATTERN = re.compile(r"^\d{5}$")
    AU_PATTERN = re.compile(r"^(0[289]\d{2}|[1-9]\d{3})$")
    DE_PATTERN = re.compile(r"^(0[1-9]\d{3}|[1-9]\d{4})$")
    FR_PATTERN = re.compile(r"^(0[1-9]\d{3}|[1-9]\d{4}|2[AB]\d{3})$")
    NL_PATTERN = re.compile(r"^[1-9]\d{3} ?(?!SA|SD|SS)[A-Z]{2}$")
    JP_PATTERN = re.compile(r"^\d{3}-\d{4}$")

    # Real UK outward codes (area + district).
    UK_OUTWARDS = [
        "SW1A", "EC1A", "EC2A", "W1A", "E1", "SE1", "N1", "NW1",
        "M1", "M60", "B33", "B1", "LS1", "S1", "NE1", "NG1",
        "LE1", "CV1", "OX1", "CB2", "BN1", "BS1", "CF10", "SA1",
        "EH1", "G1", "AB10", "BT1", "PO1", "SO14", "RG1", "SL6",
        "TW9", "KT1", "CR2", "BR1", "DA1", "EN1", "HA1", "UB1",
        "WD1", "AL1", "LU1", "MK9", "NN1", "PE1", "IP1", "NR1",
        "CO1", "CM1", "SS1", "RM1", "IG1", "E17", "N19", "SE27",
    ]
    # Inward-code letters exclude C, I, K, M, O, V.
    UK_INWARD_LETTERS = "ABDEFGHJLNPQRSTUWXYZ"
    CA_FIRST_LETTERS = "ABCEGHJKLMNPRSTVXYZ"
    CA_OTHER_LETTERS = "ABCEGHJKLMNPRSTVWXYZ"

    @keyword("Generate UK Postcode")
    def generate_uk_postcode(self) -> str:
        """
        Generates a format-valid UK postcode (e.g. ``SW1A 1AA``).

        Returns:
            Postcode string.

        Example:
        | ${pc}= | Generate UK Postcode |
        """
        inward = f"{random.randint(0, 9)}{random.choice(self.UK_INWARD_LETTERS)}{random.choice(self.UK_INWARD_LETTERS)}"
        return f"{random.choice(self.UK_OUTWARDS)} {inward}"

    @keyword("Validate UK Postcode")
    def validate_uk_postcode(self, postcode) -> bool:
        """
        Validates UK postcode structure.

        Args:
            postcode: Postcode string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate UK Postcode | ${pc} |
        """
        return bool(self.UK_PATTERN.match(str(postcode).strip().upper()))

    @keyword("Generate US ZIP Code")
    def generate_us_zip_code(self, extended: bool = False) -> str:
        """
        Generates a US ZIP code, optionally ZIP+4.

        Args:
            extended: Append the 4-digit extension (``12345-6789``).

        Returns:
            ZIP code string.

        Example:
        | ${zip}= | Generate US ZIP Code | extended=${True} |
        """
        base = f"{random.randint(10000, 99999)}"
        if extended:
            return f"{base}-{random.randint(0, 9999):04d}"
        return base

    @keyword("Validate US ZIP Code")
    def validate_us_zip_code(self, zip_code) -> bool:
        """
        Validates US ZIP / ZIP+4 format.

        Args:
            zip_code: ZIP string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate US ZIP Code | ${zip} |
        """
        return bool(self.US_PATTERN.match(str(zip_code).strip()))

    @keyword("Generate Canadian Postal Code")
    def generate_canadian_postal_code(self) -> str:
        """
        Generates a format-valid Canadian postal code (``K1A 0B1`` style).

        Returns:
            Postal code string.

        Example:
        | ${pc}= | Generate Canadian Postal Code |
        """
        letters = self.CA_OTHER_LETTERS
        return (f"{random.choice(self.CA_FIRST_LETTERS)}{random.randint(0, 9)}"
                f"{random.choice(letters)} {random.randint(0, 9)}"
                f"{random.choice(letters)}{random.randint(0, 9)}")

    @keyword("Validate Canadian Postal Code")
    def validate_canadian_postal_code(self, postal_code) -> bool:
        """
        Validates Canadian postal code format (letter/digit alternating).

        Args:
            postal_code: Code string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate Canadian Postal Code | ${pc} |
        """
        return bool(self.CA_PATTERN.match(str(postal_code).strip().upper()))

    @keyword("Generate International Postal Code")
    def generate_postal_code(self, country: str = "SA") -> str:
        """
        Generates a postal code for a supported country.

        Args:
            country: ``UK``, ``US``, ``CA``, ``SA`` (5 digits), ``AU``
                (4 digits), ``DE``/``FR`` (5 digits), ``NL``, ``JP``.

        Returns:
            Postal code string.

        Example:
        | ${pc}= | Generate International Postal Code | country=UK |
        """
        key = str(country).strip().upper()
        if key == "UK":
            return self.generate_uk_postcode()
        if key == "US":
            return self.generate_us_zip_code()
        if key == "CA":
            return self.generate_canadian_postal_code()
        if key == "SA":
            return f"{random.randint(10000, 99999)}"
        if key == "AU":
            return f"{random.randint(800, 9999):04d}"
        if key in ("DE", "FR"):
            return f"{random.randint(1000, 99999):05d}"
        if key == "NL":
            letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
            first = random.choice(letters)
            second_pool = [c for c in letters if not (first == "S" and c in "ADS")]
            return f"{random.randint(1000, 9999)} {first}{random.choice(second_pool)}"
        if key == "JP":
            return f"{random.randint(100, 999)}-{random.randint(1000, 9999):04d}"
        raise ValueError(f"Unsupported country '{country}'. Use UK, US, CA, SA, AU, DE, FR, NL or JP.")

    @keyword("Validate Postal Code")
    def validate_postal_code(self, code, country: str = "SA") -> bool:
        """
        Validates a postal code for a supported country.

        Args:
            code: Code string to validate.
            country: ``UK``, ``US``, ``CA``, ``SA``, ``AU``, ``DE``, ``FR``,
                ``NL`` or ``JP``.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate Postal Code | ${pc} | country=UK |
        """
        key = str(country).strip().upper()
        if key == "UK":
            return self.validate_uk_postcode(code)
        if key == "US":
            return self.validate_us_zip_code(code)
        if key == "CA":
            return self.validate_canadian_postal_code(code)
        if key == "SA":
            return bool(self.SA_PATTERN.match(str(code).strip()))
        if key == "AU":
            return bool(self.AU_PATTERN.match(str(code).strip()))
        if key == "DE":
            return bool(self.DE_PATTERN.match(str(code).strip()))
        if key == "FR":
            return bool(self.FR_PATTERN.match(str(code).strip()))
        if key == "NL":
            return bool(self.NL_PATTERN.match(str(code).strip().upper()))
        if key == "JP":
            return bool(self.JP_PATTERN.match(str(code).strip()))
        raise ValueError(f"Unsupported country '{country}'. Use UK, US, CA, SA, AU, DE, FR, NL or JP.")

    @keyword("Get Supported Postal Countries")
    def get_supported_postal_countries(self) -> List[str]:
        """
        Returns the country keys supported by this library.

        Returns:
            List of country keys.

        Example:
        | @{countries}= | Get Supported Postal Countries |
        """
        return ["UK", "US", "CA", "SA", "AU", "DE", "FR", "NL", "JP"]

    @keyword("Generate PO Box")
    def generate_po_box(self, city: str = "Dubai") -> str:
        """
        Generates a Gulf-style PO box (the UAE has no postcode system;
        PO boxes like ``P.O. Box 12345, Dubai`` are the mailing address).

        Args:
            city: City name on the box.

        Returns:
            PO box string.

        Example:
        | ${box}= | Generate PO Box | city=Abu Dhabi |
        """
        return f"P.O. Box {random.randint(1000, 999999)}, {city}"
