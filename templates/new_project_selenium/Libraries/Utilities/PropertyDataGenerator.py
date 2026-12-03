import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class PropertyDataGenerator:
    """
    Robot Framework library for generating real-estate listing test data
    (Aqar-style): type + city district + area + reconciled price.

    Total price always reconciles: total = area_sqm x price_per_sqm.

    Examples:
    | ${listing}= | Generate Property Listing | city=Riyadh |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    DISTRICTS = {
        "Riyadh": ["Al Olaya", "Al Malaz", "Al Naseem", "Al Rawdah", "Al Yasmin",
                   "Al Nakheel", "Hittin", "Al Aqiq", "Al Sahafa", "Al Qirawan",
                   "Al Hamra", "Al Rayan", "Al Wurud", "Al Taawun", "Al Izdihar"],
        "Jeddah": ["Al Hamra", "Al Rawdah", "Al Khalidiyah", "Al Faisaliyah",
                   "Al Mohammadiyah", "Al Naeem", "Al Bawadi", "Al Safa",
                   "Al Marwah", "Al Aziziyah", "Al Rehab", "Al Samer"],
    }
    # property_type -> (min_area, max_area, min_ppsm, max_ppsm, bedrooms?)
    TYPE_SPECS = {
        "Apartment": (80, 300, 4000, 12000, True),
        "Villa": (200, 800, 3500, 9000, True),
        "Townhouse": (150, 400, 3500, 8000, True),
        "Floor": (100, 350, 3000, 7000, True),
        "Duplex": (180, 500, 3500, 8500, True),
        "Office": (50, 500, 5000, 15000, False),
        "Land": (400, 2000, 1500, 6000, False),
    }

    @keyword("Generate Property Listing")
    def generate_property_listing(self, city: str = None, property_type: str = None) -> dict:
        """
        Generates a complete property listing with reconciled pricing.

        Args:
            city: Riyadh or Jeddah (random when omitted).
            property_type: Apartment, Villa, Townhouse, Floor, Duplex,
                Office or Land (random when omitted).

        Returns:
            Dictionary with listing_id, type, city, district, area_sqm,
            price_per_sqm, total_price, bedrooms, bathrooms, age_years
            and furnished.

        Example:
        | ${listing}= | Generate Property Listing | city=Riyadh | property_type=Villa |
        """
        chosen_city = city or random.choice(list(self.DISTRICTS.keys()))
        if chosen_city not in self.DISTRICTS:
            raise ValueError(f"Unsupported city '{city}'. Valid: Riyadh, Jeddah.")
        chosen_type = property_type or random.choice(list(self.TYPE_SPECS.keys()))
        if chosen_type not in self.TYPE_SPECS:
            raise ValueError(f"Unknown type '{property_type}'.")
        min_area, max_area, min_ppsm, max_ppsm, residential = self.TYPE_SPECS[chosen_type]
        area = random.randint(min_area, max_area)
        price_per_sqm = round(random.uniform(min_ppsm, max_ppsm), 2)
        bedrooms = random.randint(1, 6) if residential else 0
        return {
            "listing_id": f"AQR-{''.join(random.choices('0123456789', k=6))}",
            "type": chosen_type,
            "city": chosen_city,
            "district": random.choice(self.DISTRICTS[chosen_city]),
            "area_sqm": area,
            "price_per_sqm": price_per_sqm,
            "total_price": round(area * price_per_sqm, 2),
            "bedrooms": bedrooms,
            "bathrooms": max(bedrooms - 1, 1) if residential else random.randint(1, 2),
            "age_years": random.randint(0, 20),
            "furnished": random.choice([True, False]) if residential else False,
            "currency": "SAR",
        }

    @keyword("Get Property Types")
    def get_property_types(self) -> List[str]:
        """
        Returns the supported property types.

        Returns:
            List of type names.

        Example:
        | @{types}= | Get Property Types |
        """
        return list(self.TYPE_SPECS.keys())
