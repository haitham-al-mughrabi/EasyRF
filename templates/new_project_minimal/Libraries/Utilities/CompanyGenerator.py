import random
from typing import List, Optional
from robot.api.deco import keyword, library
from Libraries.Variables.Names import (
    arabic_first_names,
    english_first_names,
    arabic_last_names,
    english_last_names,
    arabic_org_prefixes,
    english_org_prefixes,
    arabic_org_domains,
    english_org_domains,
)


@library(doc_format='ROBOT')
class CompanyGenerator:
    """
    Robot Framework library for generating Saudi company test data:
    company names (English + Arabic), Commercial Registration (CR) numbers,
    VAT numbers and Unified National Numbers.

    Identifier formats generated here are *format-valid* for testing
    (correct length/prefix structure), not government-issued numbers.

    Examples:
    | ${name}= | Generate Company Name | language=en |
    | ${cr}= | Generate Saudi CR Number |
    | ${vat}= | Generate Saudi VAT Number |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    EN_SUFFIXES = ["LLC", "Ltd", "Group", "Holding", "Est.", "Corp"]
    AR_SUFFIXES = [
        "ذات مسؤولية محدودة",
        "للمساهمة المقفلة",
        "القابضة",
        "التضامنية",
    ]

    def __init__(self):
        self.arabic_first_names = arabic_first_names
        self.english_first_names = english_first_names
        self.arabic_last_names = arabic_last_names
        self.english_last_names = english_last_names
        self.arabic_org_prefixes = arabic_org_prefixes
        self.english_org_prefixes = english_org_prefixes
        self.arabic_org_domains = arabic_org_domains
        self.english_org_domains = english_org_domains

    @keyword("Generate Company Name")
    def generate_company_name(self, language: str = "en") -> str:
        """
        Generates a random company name.

        Args:
            language: ``en`` for English, ``ar`` for Arabic.

        Returns:
            Company name string.

        Example:
        | ${name}= | Generate Company Name | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            pattern = random.choice(["prefix_name_domain", "prefix_domain", "name_prefix_domain"])
            name = random.choice(self.arabic_first_names)
            prefix = random.choice(self.arabic_org_prefixes)
            domain = random.choice(self.arabic_org_domains)
            if pattern == "prefix_name_domain":
                company = f"{prefix} {name} {domain}"
            elif pattern == "prefix_domain":
                company = f"{prefix} {domain}"
            else:
                company = f"{prefix} {name} {domain}"
            if random.choice([True, False]):
                company = f"{company} {random.choice(self.AR_SUFFIXES)}"
            return company
        if normalized == "en":
            name = random.choice(self.english_first_names + self.english_last_names)
            prefix = random.choice(self.english_org_prefixes)
            domain = random.choice(self.english_org_domains)
            company = random.choice([
                f"{name} {prefix} for {domain}",
                f"{name} {domain} {prefix}",
                f"{prefix} {domain}",
            ])
            if random.choice([True, False]):
                company = f"{company} {random.choice(self.EN_SUFFIXES)}"
            return company
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate Saudi CR Number")
    def generate_saudi_cr_number(self) -> str:
        """
        Generates a format-valid 10-digit Saudi Commercial Registration (CR) number.

        Returns:
            10-digit CR number string starting with 1.

        Example:
        | ${cr}= | Generate Saudi CR Number |
        """
        return "1" + "".join(random.choices("0123456789", k=9))

    @keyword("Generate Saudi VAT Number")
    def generate_saudi_vat_number(self) -> str:
        """
        Generates a format-valid 15-digit Saudi VAT number
        (starts and ends with 3, e.g. 300122939500003).

        Returns:
            15-digit VAT number string.

        Example:
        | ${vat}= | Generate Saudi VAT Number |
        """
        return "3" + "".join(random.choices("0123456789", k=13)) + "3"

    @keyword("Generate Saudi Unified Number")
    def generate_saudi_unified_number(self) -> str:
        """
        Generates a format-valid 10-digit Saudi Unified National Number
        for establishments (starts with 7).

        Returns:
            10-digit unified number string.

        Example:
        | ${unified}= | Generate Saudi Unified Number |
        """
        return "7" + "".join(random.choices("0123456789", k=9))

    @keyword("Validate Saudi VAT Number")
    def validate_saudi_vat_number(self, vat_number) -> bool:
        """
        Validates the format of a Saudi VAT number
        (15 digits, starts and ends with 3).

        Args:
            vat_number: VAT number to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate Saudi VAT Number | ${vat} |
        """
        digits = str(vat_number).strip()
        return len(digits) == 15 and digits.isdigit() and digits.startswith("3") and digits.endswith("3")

    @keyword("Generate Company Profile")
    def generate_company_profile(self, language: str = "en") -> dict:
        """
        Generates a complete company profile dictionary.

        Args:
            language: ``en`` or ``ar`` company name language.

        Returns:
            Dictionary with name, cr_number, vat_number and unified_number.

        Example:
        | ${company}= | Generate Company Profile | language=en |
        """
        normalized = str(language).strip().lower()
        profile = {
            "name": self.generate_company_name(language=normalized),
            "cr_number": self.generate_saudi_cr_number(),
            "vat_number": self.generate_saudi_vat_number(),
            "unified_number": self.generate_saudi_unified_number(),
        }
        if normalized == "ar":
            profile["name_en"] = self.generate_company_name(language="en")
        return profile

    @keyword("Generate Multiple Company Names")
    def generate_multiple_company_names(self, count=5, language: str = "en") -> List[str]:
        """
        Generates multiple company names.

        Args:
            count: How many names to generate.
            language: ``en`` or ``ar``.

        Returns:
            List of company name strings.

        Example:
        | @{names}= | Generate Multiple Company Names | count=10 | language=ar |
        """
        return [self.generate_company_name(language=language) for _ in range(int(count))]

    @keyword("Generate Email For Company")
    def generate_email_for_company(self, company_name: Optional[str] = None,
                                   domain: Optional[str] = None) -> str:
        """
        Generates an email address derived from a company name.

        Args:
            company_name: Company name (a random one is generated if omitted).
            domain: Email domain (derived from the company name if omitted).

        Returns:
            Email address string.

        Example:
        | ${email}= | Generate Email For Company | company_name=Acme Trade Company |
        """
        import re
        name = company_name or self.generate_company_name(language="en")
        if domain is None:
            base = re.sub(r"[^a-zA-Z0-9]", "", name.split()[0]).lower() or "company"
            domain = f"{base}.com"
        local = "".join(random.choices("abcdefghijklmnopqrstuvwxyz0123456789", k=8))
        return f"{local}@{domain}"

    @staticmethod
    def _lei_check_digits(base: str) -> str:
        """ISO 17442 check digits for an 18-character LEI base."""
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in base.upper())
        return f"{98 - (int(numeric + '00') % 97):02d}"

    @keyword("Generate LEI")
    def generate_lei(self) -> str:
        """
        Generates a 20-character Legal Entity Identifier (ISO 17442)
        with valid mod-97 check digits (format-valid test value,
        not a registered entity).

        Returns:
            LEI string.

        Example:
        | ${lei}= | Generate LEI |
        """
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        base = "".join(random.choices(alphabet, k=18))
        return base + self._lei_check_digits(base)

    @keyword("Validate LEI")
    def validate_lei(self, lei) -> bool:
        """
        Validates LEI structure (20 alphanumerics) and mod-97 checksum.

        Args:
            lei: LEI string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate LEI | ${lei} |
        """
        text = str(lei).strip().upper().replace(" ", "")
        if len(text) != 20 or not text.isalnum():
            return False
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in text)
        return int(numeric) % 97 == 1

    @keyword("Generate DUNS")
    def generate_duns(self) -> str:
        """
        Generates a 9-digit D-U-N-S number (format-plausible test value;
        DUNS carries no public checksum).

        Returns:
            9-digit DUNS string.

        Example:
        | ${duns}= | Generate DUNS |
        """
        return "".join(random.choices("0123456789", k=9))

    @keyword("Validate DUNS")
    def validate_duns(self, duns) -> bool:
        """
        Validates DUNS structure (9 digits).

        Args:
            duns: DUNS string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate DUNS | ${duns} |
        """
        return len(str(duns).strip()) == 9 and str(duns).strip().isdigit()
