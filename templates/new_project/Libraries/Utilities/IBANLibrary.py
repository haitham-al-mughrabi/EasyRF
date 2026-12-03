import random
import re
from typing import List, Optional
from robot.api.deco import keyword, library
from Libraries.Variables.Bank import SAUDI_BANK_CODES


@library(doc_format='ROBOT')
class IBANLibrary:

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.2.0'

    def __init__(self):
        self.saudi_bank_codes = SAUDI_BANK_CODES

    # Country -> IBAN structure (ISO 13616). Bank/account charset rules
    # follow the national registry formats (format-valid test data).
    # Account charset: registry 'n' = digits only, 'c' = alphanumeric.
    IBAN_SPECS = {
        "SA": {"length": 24, "bank_length": 2, "bank_alpha": False, "account_alpha": False},
        "AE": {"length": 23, "bank_length": 3, "bank_alpha": False, "account_alpha": False},
        "BH": {"length": 22, "bank_length": 4, "bank_alpha": True, "account_alpha": False},
        "QA": {"length": 29, "bank_length": 4, "bank_alpha": True, "account_alpha": True},
        "KW": {"length": 30, "bank_length": 4, "bank_alpha": True, "account_alpha": True},
        "OM": {"length": 23, "bank_length": 3, "bank_alpha": False, "account_alpha": True},
    }

    def _calculate_check_digits(self, country_code: str, bank_code: str, account_number: str) -> str:
        """Calculate the two ISO 13616 check digits for a country IBAN."""
        initial_iban = f'{country_code}00{bank_code}{account_number}'
        rearranged_iban = initial_iban[4:] + initial_iban[:4]
        numeric_iban = ''.join(str(ord(char) - 55) if char.isalpha() else char
                               for char in rearranged_iban)
        return f'{98 - (int(numeric_iban) % 97):02}'

    def _build_iban(self, country_code: str, bank_code: str, account_digits: int) -> str:
        """Build a valid IBAN for a country with a random account number."""
        account_number = ''.join(random.choices('0123456789', k=account_digits))
        check_digits = self._calculate_check_digits(country_code, bank_code, account_number)
        return f'{country_code}{check_digits}{bank_code}{account_number}'

    @keyword("Generate Saudi IBAN")
    def generate_saudi_iban(self, bank_code: Optional[str] = None,
                            prefix: str = 'SA') -> str:
        """
        Generate a valid Saudi IBAN for the given bank code.

        Args:
            bank_code: A 2-digit string representing the Saudi bank code.
                A random bank is picked when omitted.
            prefix: Country prefix (default 'SA').

        Returns:
            str: A valid Saudi IBAN (e.g. SA0380000000608010167519).

        Example:
        | ${iban}= | Generate Saudi IBAN |
        | ${iban}= | Generate Saudi IBAN | bank_code=08 |
        """
        if bank_code is None:
            bank_code = random.choice(list(self.saudi_bank_codes.keys()))
        bank_code = str(bank_code).strip()
        if bank_code not in self.saudi_bank_codes:
            valid = ', '.join(sorted(self.saudi_bank_codes.keys()))
            raise ValueError(f"Invalid bank code '{bank_code}'. Valid codes: {valid}.")

        # 18-digit account number -> 24-char SA IBAN.
        return self._build_iban(prefix or 'SA', bank_code, 18)

    @keyword("Generate UAE IBAN")
    def generate_uae_iban(self, bank_code: Optional[str] = None) -> str:
        """
        Generate a valid UAE IBAN (23 chars: AE + check + 3-digit bank + 16-digit account).

        Args:
            bank_code: 3-digit bank code (random when omitted).

        Returns:
            str: A valid UAE IBAN.

        Example:
        | ${iban}= | Generate UAE IBAN |
        """
        bank = str(bank_code).strip() if bank_code is not None else ''.join(random.choices('0123456789', k=3))
        if len(bank) != 3 or not bank.isdigit():
            raise ValueError(f"Invalid UAE bank code '{bank_code}'. Use 3 digits.")
        return self._build_iban('AE', bank, 16)

    @keyword("Generate Bahrain IBAN")
    def generate_bahrain_iban(self, bank_code: Optional[str] = None) -> str:
        """
        Generate a valid Bahrain IBAN (22 chars: BH + check + 4-char bank + 14-digit account).

        Args:
            bank_code: 4-character alphanumeric bank code (random when omitted).

        Returns:
            str: A valid Bahrain IBAN.

        Example:
        | ${iban}= | Generate Bahrain IBAN |
        """
        import string as _string
        bank = str(bank_code).strip().upper() if bank_code is not None else ''.join(
            random.choices(_string.ascii_uppercase + _string.digits, k=4))
        if len(bank) != 4 or not bank.isalnum():
            raise ValueError(f"Invalid Bahrain bank code '{bank_code}'. Use 4 alphanumeric characters.")
        return self._build_iban('BH', bank, 14)

    @keyword("Generate Qatar IBAN")
    def generate_qatar_iban(self, bank_code: Optional[str] = None) -> str:
        """
        Generate a valid Qatar IBAN (29 chars: QA + check + 4-letter bank + 21-digit account).

        Args:
            bank_code: 4-letter bank code (random letters when omitted).

        Returns:
            str: A valid Qatar IBAN.

        Example:
        | ${iban}= | Generate Qatar IBAN |
        """
        import string as _string
        bank = str(bank_code).strip().upper() if bank_code is not None else ''.join(
            random.choices(_string.ascii_uppercase, k=4))
        if len(bank) != 4 or not bank.isalpha():
            raise ValueError(f"Invalid Qatar bank code '{bank_code}'. Use 4 letters.")
        return self._build_iban('QA', bank, 21)

    @keyword("Generate Kuwait IBAN")
    def generate_kuwait_iban(self, bank_code: Optional[str] = None) -> str:
        """
        Generate a valid Kuwait IBAN (30 chars: KW + check + 4-letter bank + 22-digit account).

        Args:
            bank_code: 4-letter bank code (random letters when omitted).

        Returns:
            str: A valid Kuwait IBAN.

        Example:
        | ${iban}= | Generate Kuwait IBAN |
        """
        import string as _string
        bank = str(bank_code).strip().upper() if bank_code is not None else ''.join(
            random.choices(_string.ascii_uppercase, k=4))
        if len(bank) != 4 or not bank.isalpha():
            raise ValueError(f"Invalid Kuwait bank code '{bank_code}'. Use 4 letters.")
        return self._build_iban('KW', bank, 22)

    @keyword("Generate Oman IBAN")
    def generate_oman_iban(self, bank_code: Optional[str] = None) -> str:
        """
        Generate a valid Oman IBAN (23 chars: OM + check + 3-digit bank + 16-digit account).

        Args:
            bank_code: 3-digit bank code (random when omitted).

        Returns:
            str: A valid Oman IBAN.

        Example:
        | ${iban}= | Generate Oman IBAN |
        """
        bank = str(bank_code).strip() if bank_code is not None else ''.join(random.choices('0123456789', k=3))
        if len(bank) != 3 or not bank.isdigit():
            raise ValueError(f"Invalid Oman bank code '{bank_code}'. Use 3 digits.")
        return self._build_iban('OM', bank, 16)

    @keyword("Validate Saudi IBAN")
    def validate_saudi_iban(self, iban) -> bool:
        """
        Validate a Saudi IBAN (structure, bank code and mod-97 checksum).

        Args:
            iban: IBAN string to validate.

        Returns:
            True if the IBAN is valid, False otherwise.

        Example:
        | ${valid}= | Validate Saudi IBAN | ${iban} |
        """
        return self.validate_iban(iban, country="SA")

    @keyword("Validate IBAN")
    def validate_iban(self, iban, country: str = "any") -> bool:
        """
        Validate an IBAN for a supported Gulf country (structure + mod-97 checksum).

        Args:
            iban: IBAN string to validate.
            country: ``SA``, ``AE``, ``BH``, ``QA``, ``KW``, ``OM`` or ``any`` (detects from prefix).

        Returns:
            True if the IBAN is valid, False otherwise.

        Example:
        | ${valid}= | Validate IBAN | ${iban} | country=AE |
        """
        text = str(iban).strip().replace(' ', '').upper()
        detected = text[:2]
        wanted = str(country).strip().upper()
        if wanted == "ANY":
            wanted = detected
        if wanted != detected or wanted not in self.IBAN_SPECS:
            return False
        spec = self.IBAN_SPECS[wanted]
        if len(text) != spec["length"]:
            return False
        bank = text[4:4 + spec["bank_length"]]
        account = text[4 + spec["bank_length"]:]
        if spec["bank_alpha"]:
            if not bank.isalnum():
                return False
        elif not bank.isdigit():
            return False
        if spec.get("account_alpha", False):
            if not account.isalnum():
                return False
        elif not account.isdigit():
            return False
        if wanted == "SA" and bank not in self.saudi_bank_codes:
            return False
        expected = self._calculate_check_digits(wanted, bank, account)
        if text[2:4] != expected:
            return False
        # Full mod-97 check: rearranged numeric IBAN must equal 1.
        rearranged = text[4:] + text[:4]
        numeric = ''.join(str(ord(c) - 55) if c.isalpha() else c for c in rearranged)
        return int(numeric) % 97 == 1

    @keyword("Get Saudi Bank Name")
    def get_saudi_bank_name(self, bank_code) -> str:
        """
        Return the bank name for a Saudi bank code.

        Args:
            bank_code: A 2-digit Saudi bank code.

        Returns:
            Bank name string.

        Example:
        | ${bank}= | Get Saudi Bank Name | bank_code=08 |
        """
        code = str(bank_code).strip()
        if code not in self.saudi_bank_codes:
            raise ValueError(f"Invalid bank code '{code}'.")
        return self.saudi_bank_codes[code]

    @keyword("Generate Multiple Saudi IBANs")
    def generate_multiple_saudi_ibans(self, count=5, bank_code: Optional[str] = None) -> List[str]:
        """
        Generate multiple Saudi IBANs.

        Args:
            count: How many IBANs to generate.
            bank_code: Optional 2-digit bank code (random banks when omitted).

        Returns:
            List of IBAN strings.

        Example:
        | @{ibans}= | Generate Multiple Saudi IBANs | count=10 |
        """
        return [self.generate_saudi_iban(bank_code=bank_code) for _ in range(int(count))]

    @keyword("Format IBAN")
    def format_iban(self, iban) -> str:
        """
        Formats an IBAN in print groups of 4 (ISO 13616 presentation).

        Args:
            iban: IBAN string (spaces allowed).

        Returns:
            Grouped string (e.g. ``SA03 8000 0000 6080 1675 19``).

        Example:
        | ${pretty}= | Format IBAN | ${iban} |
        """
        text = re.sub(r"\s+", "", str(iban).strip().upper())
        return " ".join(text[i:i + 4] for i in range(0, len(text), 4))

    def _rf_check_digits(self, reference_body: str) -> str:
        """ISO 11649 check digits: mod-97 over the rearranged expanded value
        (body + "RF" + "00"), mirroring the verified IBAN procedure."""
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c
                          for c in (str(reference_body).upper() + "RF00"))
        return f"{98 - (int(numeric) % 97):02d}"

    @keyword("Generate RF Creditor Reference")
    def generate_rf_creditor_reference(self, length: int = 16) -> str:
        """
        Generates an ISO 11649 RF creditor reference (RF + 2 check digits
        + up to 21 alphanumerics; mod-97 validated like an IBAN).

        Args:
            length: Random part length 1-21 (default 16).

        Returns:
            RF reference string (e.g. ``RF4112345678901234``).

        Example:
        | ${ref}= | Generate RF Creditor Reference |
        """
        count = int(length)
        if not 1 <= count <= 21:
            raise ValueError("length must be between 1 and 21.")
        import random as _random
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        body = "".join(_random.choices(alphabet, k=count))
        return f"RF{self._rf_check_digits(body)}{body}"

    @keyword("Validate RF Creditor Reference")
    def validate_rf_creditor_reference(self, reference) -> bool:
        """
        Validates an RF creditor reference (structure + rearranged mod-97 == 1,
        same procedure as IBAN validation).

        Args:
            reference: RF reference string.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate RF Creditor Reference | ${ref} |
        """
        text = re.sub(r"\s+", "", str(reference).strip().upper())
        if not text.startswith("RF") or not (4 <= len(text) <= 25):
            return False
        rearranged = text[4:] + text[:4]
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in rearranged)
        if not numeric.isdigit():
            return False
        return int(numeric) % 97 == 1
