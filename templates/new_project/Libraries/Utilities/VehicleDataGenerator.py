import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class VehicleDataGenerator:
    """
    Robot Framework library for generating vehicle test data:
    VINs (ISO 3779 with a valid check digit), Saudi license plates,
    and car make/model/color/year combinations.

    VINs generated here are *structurally valid* (correct check digit)
    for testing; plate numbers are format-plausible, not issued numbers.

    Examples:
    | ${vin}= | Generate VIN |
    | ${plate}= | Generate Saudi Plate Number |
    | ${car}= | Generate Car Details |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # ISO 3779 transliteration (I, O, Q are never used in VINs).
    TRANSLITERATION = {
        **{str(i): i for i in range(10)},
        'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6, 'G': 7, 'H': 8,
        'J': 1, 'K': 2, 'L': 3, 'M': 4, 'N': 5, 'P': 7, 'R': 9,
        'S': 2, 'T': 3, 'U': 4, 'V': 5, 'W': 6, 'X': 7, 'Y': 8, 'Z': 9,
    }
    WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]
    VIN_ALPHABET = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789"
    # Common World Manufacturer Identifiers (region + manufacturer sample).
    SAMPLE_WMI = ["1HG", "2HG", "JHM", "WBA", "WDB", "VF1", "JTJ", "5TD", "3FA", "KL1"]
    # Model-year codes (2010-2039 cycle: ABCDEFGHJKLMNPRSTVWXY123456789;
    # I, O, Q, U, Z and 0 are never used).
    YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY123456789"

    # Arabic letters commonly appearing on Saudi plates.
    SAUDI_PLATE_LETTERS = [
        "أ", "ب", "ج", "د", "ه", "و", "ز", "ح", "ط", "ي",
        "ك", "ل", "م", "ن", "س", "ع", "ص", "ق", "ر", "ش", "ت",
    ]

    MAKES_AND_MODELS = {
        "Toyota": ["Camry", "Corolla", "Land Cruiser", "Hilux", "RAV4"],
        "Hyundai": ["Elantra", "Sonata", "Tucson", "Accent", "Santa Fe"],
        "Nissan": ["Altima", "Patrol", "Sunny", "X-Trail", "Navara"],
        "Ford": ["F-150", "Explorer", "Mustang", "Escape", "Ranger"],
        "Honda": ["Accord", "Civic", "CR-V", "Pilot", "City"],
        "Kia": ["K5", "Sorento", "Sportage", "Cerato", "Telluride"],
        "Chevrolet": ["Tahoe", "Silverado", "Malibu", "Captiva", "Traverse"],
        "Mazda": ["Mazda 3", "Mazda 6", "CX-5", "CX-9", "CX-30"],
        "Lexus": ["ES", "RX", "LX", "NX", "IS"],
        "Mercedes-Benz": ["C-Class", "E-Class", "S-Class", "GLC", "G-Class"],
    }
    COLORS = [
        "White", "Black", "Silver", "Gray", "Red", "Blue",
        "Green", "Brown", "Beige", "Gold", "أبيض", "أسود", "فضي",
    ]
    FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"]

    @classmethod
    def _vin_check_digit(cls, vin_without_check: str) -> str:
        """Compute the ISO 3779 check digit for a 17-char VIN body (pos 9 ignored)."""
        total = sum(cls.TRANSLITERATION[c] * w
                    for c, w in zip(vin_without_check, cls.WEIGHTS))
        remainder = total % 11
        return "X" if remainder == 10 else str(remainder)

    @keyword("Generate VIN")
    def generate_vin(self) -> str:
        """
        Generates a 17-character VIN with a valid ISO 3779 check digit.

        Returns:
            VIN string.

        Example:
        | ${vin}= | Generate VIN |
        """
        wmi = random.choice(self.SAMPLE_WMI)
        vds = "".join(random.choices(self.VIN_ALPHABET, k=5))
        year = random.choice(self.YEAR_CODES)
        plant = random.choice(self.VIN_ALPHABET)
        serial = "".join(random.choices("0123456789", k=6))
        body = f"{wmi}{vds}0{year}{plant}{serial}"
        return body[:8] + self._vin_check_digit(body) + body[9:]

    @keyword("Validate VIN")
    def validate_vin(self, vin) -> bool:
        """
        Validates VIN structure and ISO 3779 check digit.

        Args:
            vin: VIN string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate VIN | ${vin} |
        """
        text = str(vin).strip().upper()
        if len(text) != 17 or any(c not in self.TRANSLITERATION for c in text):
            return False
        return self._vin_check_digit(text) == text[8]

    @keyword("Generate Saudi Plate Number")
    def generate_saudi_plate_number(self, digits: int = 4) -> str:
        """
        Generates a format-plausible Saudi private plate number:
        3 Arabic letters + Western digits (e.g. ``ح م ر 4821``).

        Args:
            digits: Number of digits on the plate (1-4).

        Returns:
            Plate number string.

        Example:
        | ${plate}= | Generate Saudi Plate Number |
        """
        count = int(digits)
        if not 1 <= count <= 4:
            raise ValueError("digits must be between 1 and 4.")
        letters = " ".join(random.choices(self.SAUDI_PLATE_LETTERS, k=3))
        numbers = "".join(random.choices("0123456789", k=count))
        return f"{letters} {numbers}"

    @keyword("Generate Car Details")
    def generate_car_details(self) -> dict:
        """
        Generates a random car make/model/color/year/fuel combination.

        Returns:
            Dictionary with make, model, year, color, fuel_type, vin and plate_number.

        Example:
        | ${car}= | Generate Car Details |
        """
        make = random.choice(list(self.MAKES_AND_MODELS.keys()))
        return {
            "make": make,
            "model": random.choice(self.MAKES_AND_MODELS[make]),
            "year": random.randint(2005, 2026),
            "color": random.choice(self.COLORS),
            "fuel_type": random.choice(self.FUEL_TYPES),
            "vin": self.generate_vin(),
            "plate_number": self.generate_saudi_plate_number(),
        }

    @keyword("Generate Multiple VINs")
    def generate_multiple_vins(self, count=5) -> List[str]:
        """
        Generates multiple unique VINs.

        Args:
            count: How many VINs to generate.

        Returns:
            List of VIN strings.

        Example:
        | @{vins}= | Generate Multiple VINs | count=10 |
        """
        generated = set()
        target = int(count)
        attempts = 0
        while len(generated) < target:
            generated.add(self.generate_vin())
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique VINs.")
        return list(generated)

    @keyword("Decode VIN Year")
    def decode_vin_year(self, vin) -> dict:
        """
        Decodes the model year from a VIN's 10th character using the
        documented 2010-2039 cycle (ABCDEFGHJKLMNPRSTVWXY123456789;
        I, O, Q, U, Z and 0 are never used).

        Note: year codes repeat every 30 years in the real world, so a
        code like ``3`` means 2003 in the 1980-2009 cycle and 2033 here —
        pick the cycle from the vehicle's context.

        Args:
            vin: 17-character VIN string.

        Returns:
            Dictionary with year_code and model_year keys.

        Example:
        | ${year}= | Decode VIN Year | ${vin} |
        """
        text = str(vin).strip().upper()
        if len(text) != 17:
            raise ValueError("VIN must be 17 characters.")
        code = text[9]
        if code not in self.YEAR_CODES:
            raise ValueError(f"Invalid model-year code '{code}'.")
        return {"year_code": code, "model_year": 2010 + self.YEAR_CODES.index(code)}

    @keyword("Convert Speed")
    def convert_speed(self, value, from_unit: str, to_unit: str) -> dict:
        """
        Converts speeds between km/h, knots, mph and m/s
        (1 knot = 1.852 km/h exactly).

        Args:
            value: Speed value.
            from_unit: ``kmh``, ``knots``, ``mph`` or ``ms``.
            to_unit: ``kmh``, ``knots``, ``mph`` or ``ms``.

        Returns:
            Dictionary with value, from, to and converted keys.

        Example:
        | ${s}= | Convert Speed | 100 | knots | kmh |
        """
        factors = {"kmh": 1.0, "knots": 1.852, "mph": 1.609344, "ms": 3.6}
        source, target = str(from_unit).strip().lower(), str(to_unit).strip().lower()
        if source not in factors or target not in factors:
            raise ValueError("units must be kmh, knots, mph or ms.")
        converted = round(float(value) * factors[source] / factors[target], 4)
        return {"value": float(value), "from": source, "to": target,
                "converted": converted}

    @keyword("Calculate Fuel Cost")
    def calculate_fuel_cost(self, distance_km, consumption_l_per_100km,
                            price_per_liter) -> dict:
        """
        Prices a road trip (litres = distance/100 x consumption).

        Args:
            distance_km: Trip distance in kilometres.
            consumption_l_per_100km: Vehicle consumption.
            price_per_liter: Fuel price (e.g. 2.18 SAR).

        Returns:
            Dictionary with litres, distance_km and total_cost keys.

        Example:
        | ${trip}= | Calculate Fuel Cost | 500 | 8 | 2.18 |
        """
        distance = float(distance_km)
        consumption = float(consumption_l_per_100km)
        price = float(price_per_liter)
        if distance < 0 or consumption < 0 or price < 0:
            raise ValueError("distance/consumption/price must not be negative.")
        litres = round(distance / 100.0 * consumption, 2)
        return {"distance_km": distance, "consumption_l_per_100km": consumption,
                "litres": litres, "price_per_liter": round(price, 2),
                "total_cost": round(litres * price, 2), "currency": "SAR"}
