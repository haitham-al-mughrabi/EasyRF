import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class BarcodeDataGenerator:
    """
    Robot Framework library for generating retail identifier test data:
    EAN-13, UPC-A and ISBN-13 barcodes (all with valid check digits),
    plus SKU codes.

    Check digits follow the real GS1/ISBN algorithms; values are
    structurally valid for testing, not registered products.

    Examples:
    | ${ean}= | Generate EAN13 |
    | ${isbn}= | Generate ISBN13 |
    | ${sku}= | Generate SKU | category=ELEC |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    @staticmethod
    def _ean_check_digit(body: str) -> str:
        """GS1 mod-10 check digit (weights 3-1 alternating from the rightmost body digit)."""
        total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
        return str((10 - (total % 10)) % 10)

    @keyword("Generate EAN13")
    def generate_ean13(self, prefix: str = None) -> str:
        """
        Generates a 13-digit EAN with a valid check digit.

        Args:
            prefix: Optional leading digits (e.g. country code ``628`` for Saudi).

        Returns:
            13-digit EAN string.

        Example:
        | ${ean}= | Generate EAN13 | prefix=628 |
        """
        head = str(prefix).strip() if prefix else ""
        if head and (not head.isdigit() or len(head) >= 12):
            raise ValueError("prefix must be fewer than 12 digits.")
        body = head + "".join(random.choices("0123456789", k=12 - len(head)))
        return body + self._ean_check_digit(body)

    @keyword("Generate UPCA")
    def generate_upca(self) -> str:
        """
        Generates a 12-digit UPC-A code with a valid check digit.

        Returns:
            12-digit UPC-A string.

        Example:
        | ${upc}= | Generate UPCA |
        """
        body = "".join(random.choices("0123456789", k=11))
        return body + self._ean_check_digit(body)

    @keyword("Generate ISBN13")
    def generate_isbn13(self, prefix: str = "978") -> str:
        """
        Generates a 13-digit ISBN with a valid check digit.

        Args:
            prefix: Bookland prefix (``978`` or ``979``).

        Returns:
            13-digit ISBN string.

        Example:
        | ${isbn}= | Generate ISBN13 |
        """
        if str(prefix) not in ("978", "979"):
            raise ValueError("ISBN-13 prefix must be '978' or '979'.")
        body = str(prefix) + "".join(random.choices("0123456789", k=9))
        return body + self._ean_check_digit(body)

    @keyword("Validate Barcode")
    def validate_barcode(self, code) -> bool:
        """
        Validates EAN-13/UPC-A/ISBN-13 structure and check digit.

        Args:
            code: Barcode string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Barcode | ${ean} |
        """
        text = str(code).strip().replace(" ", "").replace("-", "")
        if len(text) == 13 and text.isdigit():  # EAN-13 / ISBN-13
            return self._ean_check_digit(text[:12]) == text[12]
        if len(text) == 12 and text.isdigit():  # UPC-A
            return self._ean_check_digit(text[:11]) == text[11]
        if len(text) == 8 and text.isdigit():  # GTIN-8
            return self._ean_check_digit(text[:7]) == text[7]
        if len(text) == 14 and text.isdigit():  # GTIN-14
            return self._ean_check_digit(text[:13]) == text[13]
        return False

    @keyword("Generate SKU")
    def generate_sku(self, category: str = "GEN", separator: str = "-",
                     digits: int = 6) -> str:
        """
        Generates a stock-keeping-unit code (CATEGORY-XXXXXX).

        Args:
            category: Category prefix (uppercased, non-alphanumeric stripped).
            separator: Separator between parts.
            digits: Random digit count.

        Returns:
            SKU string.

        Example:
        | ${sku}= | Generate SKU | category=ELEC |
        """
        import re
        clean = re.sub(r"[^A-Z0-9]", "", str(category).upper()) or "GEN"
        return f"{clean}{separator}{''.join(random.choices('0123456789', k=int(digits)))}"

    @keyword("Generate Multiple EAN13 Codes")
    def generate_multiple_ean13_codes(self, count=5, prefix: str = None) -> List[str]:
        """
        Generates multiple unique EAN-13 codes.

        Args:
            count: How many codes to generate.
            prefix: Optional leading digits.

        Returns:
            List of EAN strings.

        Example:
        | @{codes}= | Generate Multiple EAN13 Codes | count=10 | prefix=628 |
        """
        generated = set()
        target = int(count)
        attempts = 0
        while len(generated) < target:
            generated.add(self.generate_ean13(prefix=prefix))
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique codes.")
        return list(generated)

    @keyword("Generate ISBN10")
    def generate_isbn10(self) -> str:
        """
        Generates a 10-digit ISBN with a valid mod-11 check digit
        (``X`` when the check value is 10).

        Returns:
            10-character ISBN string.

        Example:
        | ${isbn10}= | Generate ISBN10 |
        """
        body = "".join(random.choices("0123456789", k=9))
        total = sum((10 - i) * int(d) for i, d in enumerate(body))
        check = (11 - (total % 11)) % 11
        return body + ("X" if check == 10 else str(check))

    @keyword("Validate ISBN10")
    def validate_isbn10(self, isbn) -> bool:
        """
        Validates ISBN-10 structure and mod-11 check digit.

        Args:
            isbn: ISBN string to validate (hyphens allowed).

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ISBN10 | ${isbn10} |
        """
        text = str(isbn).strip().replace("-", "").replace(" ", "").upper()
        if len(text) != 10 or not text[:9].isdigit() or text[9] not in "0123456789X":
            return False
        total = sum((10 - i) * (10 if c == "X" else int(c)) for i, c in enumerate(text))
        return total % 11 == 0

    @keyword("Generate GTIN8")
    def generate_gtin8(self) -> str:
        """
        Generates an 8-digit GTIN with a valid GS1 check digit.

        Returns:
            8-digit GTIN string.

        Example:
        | ${gtin}= | Generate GTIN8 |
        """
        body = "".join(random.choices("0123456789", k=7))
        return body + self._ean_check_digit(body)

    @keyword("Generate GTIN14")
    def generate_gtin14(self, indicator: int = None) -> str:
        """
        Generates a 14-digit GTIN (shipping container) with a valid
        GS1 check digit. Indicator digit 1-8 denotes packaging level.

        Args:
            indicator: Leading digit 1-8 (random when omitted).

        Returns:
            14-digit GTIN string.

        Example:
        | ${gtin}= | Generate GTIN14 |
        """
        head = str(indicator).strip() if indicator is not None else str(random.randint(1, 8))
        if len(head) != 1 or head not in "12345678":
            raise ValueError("indicator must be a single digit 1-8.")
        body = head + "".join(random.choices("0123456789", k=12))
        return body + self._ean_check_digit(body)

    @staticmethod
    def _issn_check_digit(base: str) -> str:
        """ISSN (ISO 3297) mod-11 check: weights 8-2 over 7 digits, X for 10."""
        total = sum((8 - i) * int(d) for i, d in enumerate(base))
        check = (11 - (total % 11)) % 11
        return "X" if check == 10 else str(check)

    @keyword("Generate ISSN")
    def generate_issn(self) -> str:
        """
        Generates an ISSN (ISO 3297, 8 chars, mod-11 check digit),
        e.g. ``0317-8471``.

        Returns:
            Hyphenated ISSN string (format-valid test value,
            not a registered serial).

        Example:
        | ${issn}= | Generate ISSN |
        """
        body = "".join(random.choices("0123456789", k=7))
        return f"{body[:4]}-{body[4:]}{self._issn_check_digit(body)}"

    @keyword("Validate ISSN")
    def validate_issn(self, issn) -> bool:
        """
        Validates ISSN structure and ISO 3297 mod-11 check digit
        (hyphens and spaces allowed).

        Args:
            issn: ISSN string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ISSN | 0317-8471 |
        """
        text = str(issn).strip().replace("-", "").replace(" ", "").upper()
        if len(text) != 8 or not text[:7].isdigit() or text[7] not in "0123456789X":
            return False
        return self._issn_check_digit(text[:7]) == text[7]

    @staticmethod
    def _upce_expand(number_system: str, code6: str) -> str:
        """Expand a 6-digit UPC-E body to its 11-digit UPC-A base (GS1 table)."""
        last = code6[5]
        if last in "012":
            body = code6[0:2] + last + "0000" + code6[2:5]
        elif last == "3":
            body = code6[0:3] + "00000" + code6[3:5]
        elif last == "4":
            body = code6[0:4] + "00000" + code6[4]
        else:
            body = code6[0:5] + "0000" + last
        return number_system + body

    @keyword("Generate UPCE")
    def generate_upce(self, number_system: int = 0) -> str:
        """
        Generates an 8-digit UPC-E (number system + 6-digit body +
        check digit of the expanded 12-digit UPC-A, GS1 rules),
        e.g. ``06543217`` expands to ``065100004327``.

        Args:
            number_system: 0 or 1 (only systems compressible to UPC-E).

        Returns:
            8-digit UPC-E string (format-valid test value).

        Example:
        | ${upce}= | Generate UPCE |
        """
        ns = str(number_system).strip()
        if ns not in ("0", "1"):
            raise ValueError("number_system must be 0 or 1.")
        last = str(random.randint(0, 9))
        if last in "012":
            code6 = "".join(random.choices("0123456789", k=2)) + "".join(random.choices("0123456789", k=3)) + last
        elif last == "3":
            code6 = "".join(random.choices("0123456789", k=3)) + "".join(random.choices("0123456789", k=2)) + last
        elif last == "4":
            code6 = "".join(random.choices("0123456789", k=4)) + random.choice("0123456789") + last
        else:
            code6 = "".join(random.choices("0123456789", k=5)) + last
        base11 = self._upce_expand(ns, code6)
        return ns + code6 + self._ean_check_digit("0" + base11)

    @keyword("Expand UPCE")
    def expand_upce(self, upce: str) -> str:
        """
        Expands an 8-digit UPC-E to its equivalent 12-digit UPC-A.

        Args:
            upce: 8-digit UPC-E string.

        Returns:
            12-digit UPC-A string.

        Example:
        | ${upca}= | Expand UPCE | 06543217 |
        """
        text = str(upce).strip()
        if len(text) != 8 or not text.isdigit() or text[0] not in ("0", "1"):
            raise ValueError("UPC-E must be 8 digits starting with 0 or 1.")
        if not self.validate_upce(text):
            raise ValueError(f"Invalid UPC-E '{upce}' (check digit mismatch).")
        return self._upce_expand(text[0], text[1:7]) + text[7]

    @keyword("Validate UPCE")
    def validate_upce(self, upce) -> bool:
        """
        Validates an 8-digit UPC-E (number system 0/1 plus the check
        digit of the expanded UPC-A).

        Args:
            upce: UPC-E string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate UPCE | 06543217 |
        """
        text = str(upce).strip()
        if len(text) != 8 or not text.isdigit() or text[0] not in ("0", "1"):
            return False
        base11 = self._upce_expand(text[0], text[1:7])
        return self._ean_check_digit("0" + base11) == text[7]
