import random
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.CountryDataGenerator import CountryDataGenerator


@library(doc_format='ROBOT')
class VisaDataGenerator:
    """
    Robot Framework library for Saudi visa-application test data:
    application numbers, visa types, entries and durations.

    Visa types are the standard Saudi categories; durations are
    plausible test values, not consulate rules.

    Examples:
    | ${visa}= | Generate Visa Application | visa_type=Tourist |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    VISA_TYPES = ["Tourist", "Business", "Work", "Family Visit", "Umrah", "Transit"]
    ENTRIES = ["Single", "Multiple"]
    DURATIONS_DAYS = [30, 90, 180, 365]
    STATUSES = ["Submitted", "Under Review", "Approved"]

    def __init__(self):
        self.identity = IdentityGenerator()
        self.countries = CountryDataGenerator()

    @keyword("Generate Visa Application")
    def generate_visa_application(self, visa_type: str = None) -> dict:
        """
        Generates a complete visa application dictionary.

        Args:
            visa_type: Force a type or omit for random.

        Returns:
            Dictionary with application_no, applicant, destination,
            visa_type, entries, duration_days, purpose and status.

        Example:
        | ${visa}= | Generate Visa Application | visa_type=Business |
        """
        chosen = visa_type or random.choice(self.VISA_TYPES)
        if chosen not in self.VISA_TYPES:
            raise ValueError(f"Invalid visa_type '{visa_type}'. Valid: {', '.join(self.VISA_TYPES)}.")
        applicant = self.identity.generate_random_person()
        nationality = applicant["nationality"]["english"]
        return {
            "application_no": f"VSA-{''.join(random.choices('0123456789', k=8))}",
            "applicant": applicant,
            "destination": "Saudi Arabia",
            "nationality": nationality,
            "visa_type": chosen,
            "entries": random.choice(self.ENTRIES),
            "duration_days": random.choice(self.DURATIONS_DAYS),
            "purpose": f"{chosen} visit to Saudi Arabia",
            "status": random.choice(self.STATUSES),
        }

    @keyword("Get Visa Types")
    def get_visa_types(self) -> list:
        """
        Returns the supported Saudi visa types.

        Returns:
            List of visa type names.

        Example:
        | @{types}= | Get Visa Types |
        """
        return list(self.VISA_TYPES)
