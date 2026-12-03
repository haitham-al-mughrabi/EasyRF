import random
from robot.api.deco import keyword, library
from Libraries.Utilities.TextDataGenerator import TextDataGenerator
from Libraries.Utilities.EmailGenerator import EmailGenerator
from Libraries.Utilities.Secrets import Secrets
from Libraries.Utilities.SaudiPhoneNumberGenerator import SaudiPhoneNumberGenerator
from Libraries.Utilities.NationalIdGenerator import NationalIdGenerator
from Libraries.Utilities.BirthdateGenerator import BirthdateGenerator
from Libraries.Utilities.NationalityGenerator import NationalityGenerator


@library(doc_format='ROBOT')
class RegistrationDataGenerator:
    """
    Robot Framework library for generating complete user-registration
    payloads: credentials + contact + identity + profile in one call.

    Examples:
    | ${reg}= | Generate Registration Data |
    | ${login}= | Generate Login Credentials |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    def __init__(self):
        self.text = TextDataGenerator()
        self.email = EmailGenerator()
        self.secrets = Secrets()
        self.phones = SaudiPhoneNumberGenerator()
        self.ids = NationalIdGenerator()
        self.birthdates = BirthdateGenerator()
        self.nationalities = NationalityGenerator()

    @keyword("Generate Login Credentials")
    def generate_login_credentials(self, prefix: str = "user") -> dict:
        """
        Generates a username + strong password pair.

        Args:
            prefix: Username prefix.

        Returns:
            Dictionary with username and password.

        Example:
        | ${login}= | Generate Login Credentials |
        """
        return {
            "username": self.text.generate_username(prefix=prefix),
            "password": self.secrets.generate_password(length=12, correct_password=True),
        }

    @keyword("Generate Registration Data")
    def generate_registration_data(self, id_type: str = "national_id",
                                   prefix: str = "user") -> dict:
        """
        Generates a complete registration payload with a matching
        username/email pair.

        Args:
            id_type: ``national_id`` or ``iqama``.
            prefix: Username prefix.

        Returns:
            Dictionary with username, email, password, mobile, id_number,
            birthdate, nationality and terms_accepted.

        Example:
        | ${reg}= | Generate Registration Data | id_type=iqama |
        """
        credentials = self.generate_login_credentials(prefix=prefix)
        username = credentials["username"]
        return {
            "username": username,
            "email": self.email.generate_plus_addressed_email(
                username=username.split("_")[0], tag="reg"),
            "password": credentials["password"],
            "confirm_password": credentials["password"],
            "mobile": self.phones.generate_mobile_number(),
            "id_number": self.ids.generate_saudi_id_number(id_type=id_type),
            "birthdate": self.birthdates.generate_adult_birthdate(min_age=18, max_age=65),
            "nationality": self.nationalities.generate_random_nationality(),
            "preferred_language": random.choice(["en", "ar"]),
            "terms_accepted": True,
        }

    @keyword("Generate Referral Code")
    def generate_referral_code(self, prefix: str = "REF") -> str:
        """
        Generates a user referral code (REF-XXXXXX) for growth testing.

        Args:
            prefix: Code prefix.

        Returns:
            Referral code string.

        Example:
        | ${ref}= | Generate Referral Code |
        """
        return f"{prefix}-{''.join(random.choices('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', k=6))}"
