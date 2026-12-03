from robot.api.deco import keyword, library
import re
from Libraries.Utilities.Generators import *
from Libraries.Variables.Payments import *
from Libraries.Variables.Cities import *
from Resources.Variables.Constants.Cards import AVAILABLE_CARD_TYPES


@library(doc_format='ROBOT')
class PaymentCard:
    def __init__(self):
        self.mada_bins = MADA_BINS
        self.cities = CITIES
        self.card = ''
        self.expiry_date = ''
        self.cvv = ''
        self.city = ''
        self.address = ''
        self.postal_code = ''
        self.generators_instance = Generators()
        self.card_type = ''
        self.last_four_digits= ''

    @staticmethod
    def luhn_checksum(card_number):
        """
        Calculate the Luhn checksum of a card number.
        :param card_number:
        :return:
        """
        digits_of = lambda n: [int(d) for d in str(n)]
        digits = digits_of(card_number)
        odd_digits = digits[-1::-2]
        even_digits = digits[-2::-2]
        checksum = sum(odd_digits)
        for d in even_digits:
            checksum += sum(digits_of(d * 2))
        return checksum % 10

    def generate_luhn_valid_card(self, bin_prefix: str, length: int) -> str:
        """
        Generate a valid card number using the Luhn algorithm, keeping the BIN unchanged.
        :param bin_prefix:
        :param length:
        :return:
        """
        # Ensure the BIN is not altered
        number = bin_prefix + ''.join([str(random.randint(0, 9)) for _ in range(length - len(bin_prefix) - 1)])
        # Calculate the check digit
        checksum_digit = str((10 - self.luhn_checksum(number + '0')) % 10)
        return number + checksum_digit

    @keyword("Generate ${card_name} Card Information")
    def generate_card(self, card_name, card_type: str) -> dict:
        """
        Generate a valid card number based on the card type (Mada, Visa, MasterCard).
        :param card_name:
        :param card_type:
        :return:
        """
        if card_type == "random_card":
            card_type = random.choice(AVAILABLE_CARD_TYPES)

        if card_type.capitalize() == "Mada":
            bin_prefix = random.choice(self.mada_bins)
        elif card_type.capitalize() == "Visa":
            bin_prefix = "4" + ''.join(random.choices("0123456789", k=5))
        elif card_type.capitalize() == "Mastercard":
            # MasterCard can start with 51-55 or 2221-2720
            if random.choice([True, False]):
                bin_prefix = str(random.randint(51, 55)) + ''.join(random.choices("0123456789", k=4))
            else:
                bin_prefix = str(random.randint(2221, 2720))
        elif card_type.capitalize() == "Amex":
            bin_prefix = random.choice(["34", "37"])
            return self._build_card(card_name, "amex", bin_prefix, 15)
        elif card_type.capitalize() == "Discover":
            bin_prefix = random.choice(["6011", "65"])
            return self._build_card(card_name, "discover", bin_prefix, 16)
        elif card_type.capitalize() == "Diners":
            bin_prefix = random.choice(["300", "301", "302", "303", "304", "305", "36", "38"])
            return self._build_card(card_name, "diners", bin_prefix, 14)
        elif card_type.capitalize() == "Jcb":
            bin_prefix = str(random.randint(3528, 3589))
            return self._build_card(card_name, "jcb", bin_prefix, 16)
        elif card_type.capitalize() == "Unionpay":
            bin_prefix = "62"
            return self._build_card(card_name, "unionpay", bin_prefix, 16)
        else:
            raise ValueError("Unsupported card type. Choose 'mada', 'visa', 'mastercard', 'amex', 'discover', 'diners', 'jcb' or 'unionpay'.")

        # Generate and return the card number
        return self._build_card(card_name, card_type.lower(), bin_prefix, 16)

    def _build_card(self, card_name, card_type: str, bin_prefix: str, length: int) -> dict:
        """Build the card data dictionary for a Luhn-valid card number."""
        self.card_type = card_type.lower()
        self.card = self.generate_luhn_valid_card(bin_prefix, length)
        self.last_four_digits = self.card[-4:]
        self.city, self.address, self.postal_code = self.generators_instance.generate_random_address()
        self.expiry_date = self.generators_instance.generate_expiry_date()
        self.cvv = self.generators_instance.generate_cvv()
        card_data = {
            'card_number': self.card,
            'expiry_date': self.expiry_date,
            'cvv': self.cvv,
            'name': 'AQA Tester',
            'city': self.city,
            'address': self.address,
            'postal_code': self.postal_code,
            'card_type': self.card_type,
            'last_four_digits': self.last_four_digits
        }
        return card_data

    @keyword("Generate Card Expiry Date")
    def generate_card_expiry_date(self) -> str:
        """
        Generates a future card expiry date (MM/YY, up to 5 years out).

        Returns:
            Expiry string (e.g. ``01/30``).

        Example:
        | ${exp}= | Generate Card Expiry Date |
        """
        return self.generators_instance.generate_expiry_date()

    @keyword("Generate Expired Card Date")
    def generate_expired_card_date(self) -> str:
        """
        Generates a past card expiry date (MM/YY) for negative testing.

        Returns:
            Expiry string guaranteed in the past.

        Example:
        | ${exp}= | Generate Expired Card Date |
        """
        from datetime import datetime as _dt
        year = random.randint(_dt.now().year - 5, _dt.now().year - 1)
        month = random.randint(1, 12)
        return f"{month:02d}/{str(year)[-2:]}"

    @keyword("Mask Card Number")
    def mask_card_number(self, card_number) -> str:
        """
        Masks a card number for display (all but last 4 as stars,
        grouped in fours).

        Args:
            card_number: Card number string.

        Returns:
            Masked string (e.g. ``**** **** **** 1234``).

        Example:
        | ${masked}= | Mask Card Number | ${card_number} |
        """
        digits = re.sub(r"\D", "", str(card_number))
        if len(digits) < 4:
            raise ValueError("card_number must have at least 4 digits.")
        masked = "*" * (len(digits) - 4) + digits[-4:]
        return " ".join(masked[i:i + 4] for i in range(0, len(masked), 4))

    @keyword("Generate CVV")
    def generate_cvv(self, digits: int = 3) -> str:
        """
        Generates a random CVV/CVC code.

        Args:
            digits: 3 (default) or 4 for Amex-style codes.

        Returns:
            CVV string (kept as string to preserve leading zeros).

        Example:
        | ${cvv}= | Generate CVV | digits=4 |
        """
        length = int(digits)
        if length not in (3, 4):
            raise ValueError("digits must be 3 or 4.")
        if length == 3:
            return self.generators_instance.generate_cvv()
        return ''.join(random.choices("0123456789", k=4))

    @keyword("Detect Card Brand")
    def detect_card_brand(self, card_number) -> str:
        """
        Detects the card brand from BIN prefixes (mada bins checked first,
        longest-prefix-wins for overlaps).

        Args:
            card_number: Card number string.

        Returns:
            Brand string (mada, visa, mastercard, amex, discover, diners,
            jcb, unionpay or Unknown).

        Example:
        | ${brand}= | Detect Card Brand | ${card_number} |
        """
        digits = re.sub(r"\D", "", str(card_number))
        if any(digits.startswith(b) for b in self.mada_bins):
            return "mada"
        if digits.startswith("4"):
            return "visa"
        if re.match(r"^(51|52|53|54|55)", digits) or (len(digits) >= 4 and 2221 <= int(digits[:4]) <= 2720):
            return "mastercard"
        if re.match(r"^3[47]", digits):
            return "amex"
        if digits.startswith("6011") or digits.startswith("65"):
            return "discover"
        if re.match(r"^(300|301|302|303|304|305|36|38)", digits):
            return "diners"
        if digits.startswith("35"):
            return "jcb"
        if digits.startswith("62"):
            return "unionpay"
        return "Unknown"

    @keyword("Validate Card Number")
    def validate_card_number(self, card_number) -> bool:
        """
        Validates any card number with the Luhn checksum
        (structure-agnostic: BIN-agnostic, any length).

        Args:
            card_number: Card number string (spaces/dashes allowed).

        Returns:
            True if Luhn-valid, False otherwise.

        Example:
        | ${valid}= | Validate Card Number | ${card_number} |
        """
        digits = re.sub(r"\D", "", str(card_number))
        if len(digits) < 13 or len(digits) > 19:
            return False
        return self.luhn_checksum(digits) == 0

    @keyword("Generate Test Card PAN")
    def generate_test_card_pan(self, brand: str = "visa") -> dict:
        """
        Returns an industry-standard sandbox PAN for a brand
        (gateway-recognized test numbers, all Luhn-valid).

        Args:
            brand: visa, mastercard, amex, discover, diners or jcb.

        Returns:
            Dictionary with pan, brand, last_four and note keys.

        Example:
        | ${card}= | Generate Test Card PAN | brand=amex |
        """
        pans = {
            "visa": ["4111111111111111", "4012888888881881", "4242424242424242"],
            "mastercard": ["5555555555554444", "5105105105105100", "2223000048400011"],
            "amex": ["378282246310005", "371449635398431"],
            "discover": ["6011111111111117", "6011000990139424"],
            "diners": ["30569309025904"],
            "jcb": ["3530111333300000"],
        }
        key = str(brand).strip().lower()
        if key not in pans:
            raise ValueError(f"Unsupported brand '{brand}'. Valid: {', '.join(sorted(pans.keys()))}.")
        number = random.choice(pans[key])
        return {"pan": number, "brand": key, "last_four": number[-4:],
                "note": "Industry-standard sandbox test number"}
