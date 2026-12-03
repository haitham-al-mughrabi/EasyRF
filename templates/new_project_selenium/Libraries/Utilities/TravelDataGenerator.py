import random
from datetime import datetime, timedelta
from robot.api.deco import keyword, library
from Libraries.Utilities.FlightDataGenerator import FlightDataGenerator
from Libraries.Utilities.IdentityGenerator import IdentityGenerator


@library(doc_format='ROBOT')
class TravelDataGenerator:
    """
    Robot Framework library for travel test data:
    multi-passenger bookings with distinct seats, ancillary pricing,
    disruption rebooking, hotel rate plans and car-damage claims.

    Ancillary prices follow a documented sample rate card.

    Examples:
    | ${booking}= | Generate Multi Passenger Booking | passenger_count=3 |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # Sample ancillary rate card (documented test values).
    BAG_FEE = 95.0
    EXIT_ROW_FEE = 75.0
    PREFERRED_SEAT_FEE = 35.0
    MEAL_FEE = 45.0

    def __init__(self):
        self.flights = FlightDataGenerator()
        self.identity = IdentityGenerator()

    def _distinct_seats(self, count: int):
        """Generate distinct seat codes (row + A-F letter)."""
        seats = set()
        while len(seats) < count:
            seats.add(f"{random.randint(1, 60)}{random.choice(['A', 'B', 'C', 'D', 'E', 'F'])}")
        return sorted(seats)

    @keyword("Generate Multi Passenger Booking")
    def generate_multi_passenger_booking(self, passenger_count: int = 2,
                                         saudi_only: bool = False) -> dict:
        """
        Generates one PNR shared by multiple passengers with distinct seats.

        Args:
            passenger_count: Number of passengers.
            saudi_only: Domestic Saudi trip only.

        Returns:
            Dictionary with booking_reference, pnr, trip, passengers
            (person + seat) and contact.

        Example:
        | ${booking}= | Generate Multi Passenger Booking | passenger_count=3 |
        """
        total = max(int(passenger_count), 1)
        trip = self.flights.generate_trip(saudi_only=saudi_only)
        seats = self._distinct_seats(total)
        passengers = []
        for i in range(total):
            person = self.identity.generate_random_person()
            person["seat"] = seats[i]
            passengers.append(person)
        return {
            "booking_reference": self.flights.generate_booking_reference(),
            "pnr": trip["pnr"],
            "trip": trip,
            "passengers": passengers,
            "passenger_count": total,
            "contact": {"email": passengers[0]["email"], "mobile": passengers[0]["mobile"]},
        }

    @keyword("Price Ancillaries")
    def price_ancillaries(self, passenger_count: int = 1, bags_per_passenger: int = 1,
                          seat_type: str = "Standard", meals: int = 0) -> dict:
        """
        Prices bags, seats and meals from the sample rate card.

        Args:
            passenger_count: Number of passengers.
            bags_per_passenger: Checked bags each.
            seat_type: Standard (free), Extra Legroom or Preferred.
            meals: Total prepaid meals.

        Returns:
            Dictionary with bags_total, seats_total, meals_total,
            grand_total and currency.

        Example:
        | ${fees}= | Price Ancillaries | passenger_count=2 | seat_type=Preferred |
        """
        seat_fees = {"Standard": 0.0, "Extra Legroom": self.EXIT_ROW_FEE, "Preferred": self.PREFERRED_SEAT_FEE}
        if seat_type not in seat_fees:
            raise ValueError(f"Unknown seat_type '{seat_type}'. Valid: {', '.join(seat_fees.keys())}.")
        bags_total = round(int(passenger_count) * int(bags_per_passenger) * self.BAG_FEE, 2)
        seats_total = round(int(passenger_count) * seat_fees[seat_type], 2)
        meals_total = round(int(meals) * self.MEAL_FEE, 2)
        return {
            "bags_total": bags_total,
            "seats_total": seats_total,
            "meals_total": meals_total,
            "grand_total": round(bags_total + seats_total + meals_total, 2),
            "currency": "SAR",
        }

    @keyword("Rebook Disrupted Flight")
    def rebook_disrupted_flight(self, saudi_only: bool = False) -> dict:
        """
        Rebooks a trip onto a new flight with delay categorization
        (minor <2h, major 2-6h, severe 6h+; voucher flags are documented samples).

        Args:
            saudi_only: Domestic Saudi trip only.

        Returns:
            Dictionary with original trip, new flight/seat, delay hours,
            category, voucher flags and status.

        Example:
        | ${rebook}= | Rebook Disrupted Flight |
        """
        original = self.flights.generate_trip(saudi_only=saudi_only)
        delay_hours = random.randint(1, 12)
        category = "Minor" if delay_hours < 2 else ("Major" if delay_hours < 6 else "Severe")
        return {
            "original_trip": original,
            "new_flight_number": self.flights.generate_flight_number(),
            "new_seat": self.flights.generate_seat_number(),
            "delay_hours": delay_hours,
            "delay_category": category,
            "meal_voucher": delay_hours >= 3,
            "hotel_voucher": delay_hours >= 6,
            "status": "Rebooked",
        }

    @keyword("Generate Hotel Rate")
    def generate_hotel_rate(self, check_in: str, nights: int, refundable: bool = True) -> dict:
        """
        Generates a hotel rate with total and cancellation deadline.

        Args:
            check_in: Check-in date YYYY-MM-DD.
            nights: Number of nights.
            refundable: Refundable rate (deadline = check-in minus 2 days)
                or non-refundable.

        Returns:
            Dictionary with nightly_rate, nights, total, refundable,
            cancellation_deadline and currency.

        Example:
        | ${rate}= | Generate Hotel Rate | 2026-03-01 | nights=3 |
        """
        try:
            arrival = datetime.strptime(str(check_in).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for check_in.") from exc
        count = max(int(nights), 1)
        nightly = round(random.uniform(250.0, 1200.0), 2)
        deadline = (arrival - timedelta(days=2)).strftime("%Y-%m-%d") if refundable else "Non-refundable"
        return {
            "check_in": arrival.strftime("%Y-%m-%d"),
            "nights": count,
            "nightly_rate": nightly,
            "total": round(nightly * count, 2),
            "refundable": bool(refundable),
            "cancellation_deadline": deadline,
            "currency": "SAR",
        }

    @keyword("Generate Car Damage Claim")
    def generate_car_damage_claim(self) -> dict:
        """
        Generates a rental car damage claim (no monetary estimate —
        assessment is an adjuster's job).

        Returns:
            Dictionary with claim_id, panel, severity, photo_count and status.

        Example:
        | ${claim}= | Generate Car Damage Claim |
        """
        return {
            "claim_id": f"CLM-{''.join(random.choices('0123456789', k=6))}",
            "panel": random.choice(["Front bumper", "Rear bumper", "Left door",
                                    "Right door", "Windshield", "Side mirror",
                                    "Headlight", "Fender"]),
            "severity": random.choice(["Minor", "Moderate", "Severe"]),
            "photo_count": random.randint(2, 8),
            "status": "Filed",
        }
