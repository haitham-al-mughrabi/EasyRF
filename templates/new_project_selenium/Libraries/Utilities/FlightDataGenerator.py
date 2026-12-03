import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class FlightDataGenerator:
    """
    Robot Framework library for generating flight/booking test data:
    airport codes, flight numbers, PNRs, seats and trip dictionaries.

    PNRs use the airline-style alphabet (no I/O/0/1 confusion).
    Codes and references are format-plausible, not real bookings.

    Examples:
    | ${flight}= | Generate Flight Number | airline=SV |
    | ${pnr}= | Generate PNR |
    | ${trip}= | Generate Trip |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    SAUDI_AIRPORTS = {
        "RUH": "Riyadh",
        "JED": "Jeddah",
        "DMM": "Dammam",
        "MED": "Medina",
        "AHB": "Abha",
        "TIF": "Taif",
        "TUU": "Tabuk",
        "URY": "Gurayat",
        "HOF": "Al Ahsa",
        "ELQ": "Buraidah",
        "YNB": "Yanbu",
        "NJZ": "Najran",
    }
    INTERNATIONAL_HUBS = {
        "DXB": "Dubai",
        "DOH": "Doha",
        "AUH": "Abu Dhabi",
        "KWI": "Kuwait",
        "BAH": "Bahrain",
        "CAI": "Cairo",
        "IST": "Istanbul",
        "LHR": "London",
        "CDG": "Paris",
        "JFK": "New York",
    }
    AIRLINES = ["SV", "XY", "F3", "EK", "QR", "EY", "TK", "LH", "BA", "MS"]
    # PNR alphabet avoids visually ambiguous characters.
    PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    SEAT_LETTERS = ["A", "B", "C", "D", "E", "F"]

    @keyword("Generate Airport Code")
    def generate_airport_code(self, saudi_only: bool = False) -> str:
        """
        Generates a random IATA airport code.

        Args:
            saudi_only: Restrict to Saudi airports.

        Returns:
            3-letter airport code.

        Example:
        | ${code}= | Generate Airport Code | saudi_only=${True} |
        """
        pool = self.SAUDI_AIRPORTS if saudi_only else {**self.SAUDI_AIRPORTS, **self.INTERNATIONAL_HUBS}
        return random.choice(list(pool.keys()))

    @keyword("Get Airport City")
    def get_airport_city(self, airport_code: str) -> str:
        """
        Returns the city for an airport code known to this library.

        Args:
            airport_code: 3-letter IATA code.

        Returns:
            City name.

        Example:
        | ${city}= | Get Airport City | RUH |
        """
        code = str(airport_code).strip().upper()
        cities = {**self.SAUDI_AIRPORTS, **self.INTERNATIONAL_HUBS}
        if code not in cities:
            raise ValueError(f"Unknown airport code '{airport_code}'.")
        return cities[code]

    @keyword("Generate Flight Number")
    def generate_flight_number(self, airline: str = None) -> str:
        """
        Generates a flight number (airline code + 1-4 digits).

        Args:
            airline: Airline code (random one when omitted).

        Returns:
            Flight number string (e.g. ``SV1024``).

        Example:
        | ${flight}= | Generate Flight Number | airline=SV |
        """
        carrier = airline or random.choice(self.AIRLINES)
        if str(carrier).upper() not in self.AIRLINES:
            raise ValueError(f"Unknown airline '{airline}'. Valid: {', '.join(self.AIRLINES)}.")
        return f"{str(carrier).upper()}{random.randint(1, 3999)}"

    @keyword("Generate PNR")
    def generate_pnr(self) -> str:
        """
        Generates a 6-character booking PNR.

        Returns:
            PNR string.

        Example:
        | ${pnr}= | Generate PNR |
        """
        return "".join(random.choices(self.PNR_ALPHABET, k=6))

    @keyword("Validate PNR")
    def validate_pnr(self, pnr) -> bool:
        """
        Validates PNR format (6 chars from the PNR alphabet).

        Args:
            pnr: PNR string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate PNR | ${pnr} |
        """
        text = str(pnr).strip().upper()
        return len(text) == 6 and all(c in self.PNR_ALPHABET for c in text)

    @keyword("Generate Seat Number")
    def generate_seat_number(self, max_row: int = 60) -> str:
        """
        Generates a random economy seat (row + A-F letter).

        Args:
            max_row: Highest row number.

        Returns:
            Seat string (e.g. ``23C``).

        Example:
        | ${seat}= | Generate Seat Number |
        """
        return f"{random.randint(1, int(max_row))}{random.choice(self.SEAT_LETTERS)}"

    @keyword("Generate Booking Reference")
    def generate_booking_reference(self) -> str:
        """
        Generates an 8-character booking reference.

        Returns:
            Booking reference string.

        Example:
        | ${ref}= | Generate Booking Reference |
        """
        return "".join(random.choices(self.PNR_ALPHABET, k=8))

    @keyword("Generate Trip")
    def generate_trip(self, saudi_only: bool = False) -> dict:
        """
        Generates a one-way trip dictionary with distinct origin/destination.

        Args:
            saudi_only: Domestic Saudi trip only.

        Returns:
            Dictionary with origin, destination, flight_number, seat and pnr.

        Example:
        | ${trip}= | Generate Trip | saudi_only=${True} |
        """
        origin = self.generate_airport_code(saudi_only=saudi_only)
        destination = self.generate_airport_code(saudi_only=saudi_only)
        while destination == origin:
            destination = self.generate_airport_code(saudi_only=saudi_only)
        return {
            "origin": origin,
            "origin_city": self.get_airport_city(origin),
            "destination": destination,
            "destination_city": self.get_airport_city(destination),
            "flight_number": self.generate_flight_number(),
            "seat": self.generate_seat_number(),
            "pnr": self.generate_pnr(),
        }

    @keyword("Generate Multiple PNRs")
    def generate_multiple_pnrs(self, count=5) -> List[str]:
        """
        Generates multiple unique PNRs.

        Args:
            count: How many PNRs to generate.

        Returns:
            List of PNR strings.

        Example:
        | @{pnrs}= | Generate Multiple PNRs | count=10 |
        """
        generated = set()
        target = int(count)
        attempts = 0
        while len(generated) < target:
            generated.add(self.generate_pnr())
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique PNRs.")
        return list(generated)

    @keyword("Generate Multi City Itinerary")
    def generate_multi_city_itinerary(self, legs: int = 3, saudi_only: bool = False) -> dict:
        """
        Generates a chained multi-city itinerary where each leg departs
        from the previous leg's destination.

        Args:
            legs: Number of flight legs (minimum 2).
            saudi_only: Domestic Saudi legs only.

        Returns:
            Dictionary with legs (trip dicts) and confirmation_code.

        Example:
        | ${trip}= | Generate Multi City Itinerary | legs=3 |
        """
        count = max(int(legs), 2)
        itinerary = [self.generate_trip(saudi_only=saudi_only)]
        for _ in range(count - 1):
            nxt = self.generate_trip(saudi_only=saudi_only)
            nxt["origin"] = itinerary[-1]["destination"]
            nxt["origin_city"] = itinerary[-1]["destination_city"]
            while nxt["destination"] == nxt["origin"]:
                nxt["destination"] = self.generate_airport_code(saudi_only=saudi_only)
                cities = {**self.SAUDI_AIRPORTS, **self.INTERNATIONAL_HUBS}
                nxt["destination_city"] = cities[nxt["destination"]]
            itinerary.append(nxt)
        return {
            "legs": itinerary,
            "confirmation_code": self.generate_booking_reference(),
        }

    @keyword("Generate SSR Code")
    def generate_ssr_code(self) -> dict:
        """
        Generates a random IATA Special Service Request code
        (meals, assistance, extras).

        Returns:
            Dictionary with code and description keys.

        Example:
        | ${ssr}= | Generate SSR Code |
        """
        codes = {
            "VGML": "Vegetarian Meal", "MOML": "Muslim Meal",
            "HNML": "Hindu Meal", "KSML": "Kosher Meal",
            "GFML": "Gluten-Free Meal", "DBML": "Diabetic Meal",
            "CHML": "Child Meal", "WCHR": "Wheelchair Ramp",
            "WCHS": "Wheelchair Steps", "UMNR": "Unaccompanied Minor",
            "PETC": "Pet in Cabin", "EXST": "Extra Seat",
            "BLND": "Blind Assistance",
        }
        code = random.choice(list(codes.keys()))
        return {"code": code, "description": codes[code]}

    @keyword("Generate Seat Map")
    def generate_seat_map(self, rows: int = 30, occupied_ratio: float = 0.6) -> dict:
        """
        Generates a single-aisle seat map (ABC-DEF, exit rows 10-11).

        Args:
            rows: Number of rows.
            occupied_ratio: Fraction of seats marked occupied (0-1).

        Returns:
            Dictionary with rows (seat, type, exit_row, occupied) and counts.

        Example:
        | ${cabin}= | Generate Seat Map |
        """
        letters = ["A", "B", "C", "D", "E", "F"]
        seat_types = {"A": "Window", "F": "Window", "B": "Middle", "E": "Middle",
                      "C": "Aisle", "D": "Aisle"}
        total_rows = max(int(rows), 1)
        ratio = min(max(float(occupied_ratio), 0.0), 1.0)
        layout = []
        for row in range(1, total_rows + 1):
            for letter in letters:
                layout.append({
                    "seat": f"{row}{letter}",
                    "type": seat_types[letter],
                    "exit_row": row in (10, 11),
                    "occupied": random.random() < ratio,
                })
        occupied = sum(1 for s in layout if s["occupied"])
        return {"rows": total_rows, "seats": layout, "total_seats": len(layout),
                "occupied_seats": occupied, "free_seats": len(layout) - occupied}
