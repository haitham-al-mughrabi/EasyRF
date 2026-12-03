from robot.api.deco import keyword, library
import random
import json
from Libraries.Variables.Countries import NATIONALITIES


@library(scope="GLOBAL", auto_keywords=False, doc_format = 'ROBOT')
class NationalityGenerator:
    """
    Robot Framework library for generating random nationalities 
    from complete 195+ countries list (English + Arabic).
    Uses external countries_data.py for easy maintenance.
    """

    def __init__(self):
        self.nationalities = NATIONALITIES
    
    @keyword("Generate Random Nationality")
    def generate_random_nationality(self):
        """Generates random nationality from 195+ countries (English + Arabic dict)."""
        nationality = random.choice(self.nationalities)
        return {"english": nationality["en"], "arabic": nationality["ar"]}
    
    @keyword("Get All Nationalities Count")
    def get_all_nationalities_count(self):
        """Returns total count of available nationalities."""
        return len(self.nationalities)
    
    @keyword("Get Nationality By Index")
    def get_nationality_by_index(self, index):
        """Get specific nationality by 0-based index."""
        idx = int(index) % len(self.nationalities)
        nationality = self.nationalities[idx]
        return {"english": nationality["en"], "arabic": nationality["ar"]}

    @keyword("Generate Dual Nationality")
    def generate_dual_nationality(self) -> list:
        """
        Generates two distinct nationalities (dual-citizen form testing).

        Returns:
            List of two nationality dictionaries.

        Example:
        | @{nats}= | Generate Dual Nationality |
        """
        first, second = random.sample(self.nationalities, 2)
        return [{"english": first["en"], "arabic": first["ar"]},
                {"english": second["en"], "arabic": second["ar"]}]
