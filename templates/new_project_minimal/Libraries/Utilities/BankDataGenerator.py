import random
import re
from typing import List
from robot.api.deco import keyword, library
from Libraries.Variables.Names import english_first_names, english_last_names
from Libraries.Utilities.IBANLibrary import IBANLibrary
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator
from Libraries.Utilities.DateTimeGenerator import DateTimeGenerator


@library(doc_format='ROBOT')
class BankDataGenerator:
    """
    Robot Framework library for generating banking identifier test data:
    SWIFT/BIC codes and US ABA routing numbers (valid checksum).

    SWIFT codes are format-valid for testing (correct structure, real
    country codes), not registered bank identifiers. ABA routing numbers
    carry a valid checksum digit.

    Examples:
    | ${swift}= | Generate SWIFT Code | country=SA |
    | ${routing}= | Generate ABA Routing Number |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    SWIFT_PATTERN = re.compile(r"^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$")
    # Common ISO country codes accepted by Validate SWIFT Code.
    SWIFT_COUNTRIES = [
        "SA", "AE", "KW", "BH", "QA", "OM", "JO", "EG", "US", "GB",
        "DE", "FR", "TR", "IN", "PK", "PH", "MY", "SG", "CH", "NL",
    ]
    # Real-world SWIFT bank-code samples (4-letter head of published BICs).
    SAMPLE_BANK_CODES = ["RJHI", "NCBK", "SABB", "RIBL", "BSFR", "INMA",
                         "ANBB", "BJAZ", "EXIM", "CITI", "HSBC", "DEUT"]

    @keyword("Generate SWIFT Code")
    def generate_swift_code(self, country: str = "SA", bank_code: str = None,
                            with_branch: bool = False) -> str:
        """
        Generates a format-valid SWIFT/BIC code.

        Args:
            country: 2-letter country code.
            bank_code: 4-letter bank code (random sample when omitted).
            with_branch: Append a 3-character branch code (11-char BIC).

        Returns:
            SWIFT/BIC string.

        Example:
        | ${swift}= | Generate SWIFT Code | country=SA | with_branch=${True} |
        """
        country_code = str(country).strip().upper()
        if country_code not in self.SWIFT_COUNTRIES:
            raise ValueError(f"Unsupported country '{country}'. Valid: {', '.join(self.SWIFT_COUNTRIES)}.")
        bank = str(bank_code).strip().upper() if bank_code else random.choice(self.SAMPLE_BANK_CODES)
        if len(bank) != 4 or not bank.isalpha():
            raise ValueError("bank_code must be 4 letters.")
        location = random.choice("ABCDEFGHIJKLMNOPQRSTUVWXYZ") + random.choice("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")
        code = f"{bank}{country_code}{location}"
        if with_branch:
            code += "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=3))
        return code

    @keyword("Validate SWIFT Code")
    def validate_swift_code(self, code) -> bool:
        """
        Validates SWIFT/BIC structure (length, charset, known country code).

        Args:
            code: SWIFT string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate SWIFT Code | ${swift} |
        """
        text = str(code).strip().upper()
        if not self.SWIFT_PATTERN.match(text):
            return False
        return text[4:6] in self.SWIFT_COUNTRIES

    @keyword("Generate ABA Routing Number")
    def generate_aba_routing_number(self) -> str:
        """
        Generates a 9-digit US ABA routing number with a valid checksum.

        Checksum: (3*(d1+d4+d7) + 7*(d2+d5+d8) + (d3+d6+d9)) mod 10 == 0.

        Returns:
            9-digit routing number string.

        Example:
        | ${routing}= | Generate ABA Routing Number |
        """
        digits = [random.choice("0123")] + [random.choice("0123456789") for _ in range(7)]
        weights = [3, 7, 1, 3, 7, 1, 3, 7]
        total = sum(int(d) * w for d, w in zip(digits, weights))
        digits.append(str((10 - (total % 10)) % 10))
        return "".join(digits)

    @keyword("Validate ABA Routing Number")
    def validate_aba_routing_number(self, routing_number) -> bool:
        """
        Validates a US ABA routing number (9 digits + checksum).

        Args:
            routing_number: Routing number to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ABA Routing Number | ${routing} |
        """
        text = str(routing_number).strip()
        if len(text) != 9 or not text.isdigit():
            return False
        weights = [3, 7, 1, 3, 7, 1, 3, 7, 1]
        return sum(int(d) * w for d, w in zip(text, weights)) % 10 == 0

    @keyword("Get Supported SWIFT Countries")
    def get_supported_swift_countries(self) -> List[str]:
        """
        Returns the country codes supported by Generate SWIFT Code.

        Returns:
            List of 2-letter country codes.

        Example:
        | @{countries}= | Get Supported SWIFT Countries |
        """
        return list(self.SWIFT_COUNTRIES)

    @keyword("Generate UK Sort Code")
    def generate_uk_sort_code(self) -> str:
        """
        Generates a UK sort code in ``12-34-56`` format.

        Returns:
            Sort code string.

        Example:
        | ${sort}= | Generate UK Sort Code |
        """
        return "-".join(f"{random.randint(0, 99):02d}" for _ in range(3))

    @keyword("Validate UK Sort Code")
    def validate_uk_sort_code(self, sort_code) -> bool:
        """
        Validates a UK sort code (``12-34-56`` or ``123456``).

        Args:
            sort_code: Sort code string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate UK Sort Code | ${sort} |
        """
        text = str(sort_code).strip().replace("-", "").replace(" ", "")
        return len(text) == 6 and text.isdigit()

    @keyword("Generate Beneficiary")
    def generate_beneficiary(self, relationship: str = None) -> dict:
        """
        Generates a bank-transfer beneficiary (alias + name + valid
        Saudi IBAN + relationship).

        Args:
            relationship: Force a relationship (Self, Mother, Father,
                Brother, Sister, Friend, Employer, Landlord or
                Business Partner) or omit for random.

        Returns:
            Dictionary with alias, full_name, iban, bank and relationship.

        Example:
        | ${ben}= | Generate Beneficiary |
        """
        relations = ["Self", "Mother", "Father", "Brother", "Sister",
                     "Friend", "Employer", "Landlord", "Business Partner"]
        chosen = relationship or random.choice(relations)
        if chosen not in relations:
            raise ValueError(f"Invalid relationship '{relationship}'.")
        iban_lib = IBANLibrary()
        iban = iban_lib.generate_saudi_iban()
        return {
            "alias": random.choice(english_first_names),
            "full_name": f"{random.choice(english_first_names)} {random.choice(english_last_names)}",
            "iban": iban,
            "bank": iban_lib.get_saudi_bank_name(iban[4:6]),
            "relationship": chosen,
        }

    @keyword("Generate Standing Order")
    def generate_standing_order(self, amount=None, frequency: str = None) -> dict:
        """
        Generates a recurring-transfer standing order (SARIE-style).

        Args:
            amount: Amount per execution (random 100-5000 when omitted).
            frequency: Weekly, Monthly or Quarterly (random when omitted).

        Returns:
            Dictionary with order_id, iban, bank, amount, frequency,
            start_date, next_execution and status.

        Example:
        | ${so}= | Generate Standing Order | frequency=Monthly |
        """
        frequencies = ["Weekly", "Monthly", "Quarterly"]
        chosen = frequency or random.choice(frequencies)
        if chosen not in frequencies:
            raise ValueError(f"Invalid frequency '{frequency}'. Valid: {', '.join(frequencies)}.")
        iban_lib = IBANLibrary()
        iban = iban_lib.generate_saudi_iban()
        dates = FutureDateGenerator()
        start = dates.generate_future_date(unit="days", amount=random.randint(1, 30))
        return {
            "order_id": f"SO-{''.join(random.choices('0123456789', k=6))}",
            "iban": iban,
            "bank": iban_lib.get_saudi_bank_name(iban[4:6]),
            "amount": round(float(amount), 2) if amount is not None else round(random.uniform(100.0, 5000.0), 2),
            "currency": "SAR",
            "frequency": chosen,
            "start_date": start,
            "next_execution": start,
            "status": "Active",
        }

    @keyword("Generate Bank Statement")
    def generate_bank_statement(self, transaction_count: int = 10) -> dict:
        """
        Generates a bank statement with a reconciled running balance
        (closing = opening + sum of signed transactions).

        Args:
            transaction_count: Number of transactions.

        Returns:
            Dictionary with iban, opening_balance, transactions
            (date, description, type, amount, balance), closing_balance,
            count and currency.

        Example:
        | ${stmt}= | Generate Bank Statement |
        """
        dates = DateTimeGenerator()
        merchants = ["STC Bill Payment", "Al Baik", "Carrefour", "Netflix Subscription",
                     "Salary Deposit", "ATM Withdrawal", "Uber Trip", "Noon Order",
                     "Tamara Installment", "Fund Transfer", "Mobile Top-up",
                     "Pharmacy Purchase"]
        count = max(int(transaction_count), 1)
        raw_dates = sorted(dates.generate_past_date(days_back=1, max_days_back=30)
                           for _ in range(count))
        txns = []
        for i in range(count):
            is_credit = random.random() < 0.25
            amount = round(random.uniform(5000.0, 15000.0) if is_credit and random.random() < 0.3 else random.uniform(10.0, 2000.0), 2)
            txns.append({
                "date": raw_dates[i],
                "description": random.choice(merchants),
                "type": "credit" if is_credit else "debit",
                "amount": amount,
            })
        txns.sort(key=lambda t: t["date"])
        balance = round(random.uniform(1000.0, 50000.0), 2)
        opening = balance
        for txn in txns:
            balance = round(balance + txn["amount"] if txn["type"] == "credit" else balance - txn["amount"], 2)
            txn["balance"] = balance
        iban_lib = IBANLibrary()
        iban = iban_lib.generate_saudi_iban()
        return {
            "iban": iban,
            "bank": iban_lib.get_saudi_bank_name(iban[4:6]),
            "opening_balance": opening,
            "transactions": txns,
            "closing_balance": balance,
            "count": len(txns),
            "currency": "SAR",
        }

    @keyword("Generate Instant Transfer")
    def generate_instant_transfer(self, amount=None) -> dict:
        """
        Generates a Sarie-style instant transfer (IBAN or mobile alias).

        Args:
            amount: Transfer amount (random 10-5000 when omitted).

        Returns:
            Dictionary with reference, sender_iban, receiver (iban or
            mobile), amount, currency and status.

        Example:
        | ${transfer}= | Generate Instant Transfer |
        """
        from Libraries.Utilities.SaudiPhoneNumberGenerator import SaudiPhoneNumberGenerator
        iban_lib = IBANLibrary()
        sender = iban_lib.generate_saudi_iban()
        if random.choice([True, False]):
            receiver = iban_lib.generate_saudi_iban()
            receiver_type = "iban"
        else:
            receiver = SaudiPhoneNumberGenerator().generate_mobile_number(number_format="5")
            receiver_type = "mobile"
        return {
            "reference": f"SARIE-{''.join(random.choices('0123456789', k=10))}",
            "sender_iban": sender,
            "sender_bank": iban_lib.get_saudi_bank_name(sender[4:6]),
            "receiver": receiver,
            "receiver_type": receiver_type,
            "amount": round(float(amount), 2) if amount is not None else round(random.uniform(10.0, 5000.0), 2),
            "currency": "SAR",
            "status": "Completed",
        }

    @keyword("Generate IFSC")
    def generate_ifsc(self, bank_code: str = None) -> str:
        """
        Generates an Indian IFSC (11 chars: 4-letter bank code + ``0``
        + 6-char branch code, RBI format).

        Args:
            bank_code: 4-letter bank code (random letters when omitted).

        Returns:
            IFSC string (format-valid test value, not a real branch).

        Example:
        | ${ifsc}= | Generate IFSC |
        """
        import string as _string
        bank = str(bank_code).strip().upper() if bank_code else "".join(random.choices(_string.ascii_uppercase, k=4))
        if len(bank) != 4 or not bank.isalpha():
            raise ValueError("bank_code must be 4 letters.")
        branch = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=6))
        return f"{bank}0{branch}"

    @keyword("Validate IFSC")
    def validate_ifsc(self, ifsc) -> bool:
        """
        Validates Indian IFSC structure (4 letters + ``0`` + 6 alphanumerics).

        Args:
            ifsc: IFSC string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate IFSC | ${ifsc} |
        """
        import re as _re
        return bool(_re.fullmatch(r"[A-Z]{4}0[A-Z0-9]{6}", str(ifsc).strip().upper()))
