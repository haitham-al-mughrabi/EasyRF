import random
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.FlightDataGenerator import FlightDataGenerator
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator
from Libraries.Utilities.GeoDataGenerator import GeoDataGenerator
from Libraries.Utilities.VehicleDataGenerator import VehicleDataGenerator


@library(doc_format='ROBOT')
class BookingDataGenerator:
    """
    Robot Framework library for generating travel-booking test data:
    flight bookings (passenger + trip + contact) and hotel bookings
    (hotel + dates + guests) in one call each.

    Examples:
    | ${booking}= | Generate Flight Booking |
    | ${stay}= | Generate Hotel Booking | city=Jeddah | nights=3 |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    HOTEL_BRANDS = ["Grand", "Royal", "Plaza", "Palace", "Crown", "Pearl", "Oasis"]
    ROOM_TYPES = ["Standard", "Deluxe", "Suite", "Family"]

    def __init__(self):
        self.identity = IdentityGenerator()
        self.flights = FlightDataGenerator()
        self.dates = FutureDateGenerator()
        self.geo = GeoDataGenerator()

    @keyword("Generate Flight Booking")
    def generate_flight_booking(self, saudi_only: bool = False) -> dict:
        """
        Generates a complete flight booking with passenger, trip and contact.

        Args:
            saudi_only: Domestic Saudi trip only.

        Returns:
            Dictionary with booking_reference, passenger, trip, contact_email,
            contact_phone and seat.

        Example:
        | ${booking}= | Generate Flight Booking | saudi_only=${True} |
        """
        passenger = self.identity.generate_random_person()
        trip = self.flights.generate_trip(saudi_only=saudi_only)
        return {
            "booking_reference": self.flights.generate_booking_reference(),
            "passenger": {
                "first_name": passenger["first_name"],
                "last_name": passenger["last_name"],
                "birthdate": passenger["birthdate"],
                "id_number": passenger["id_number"],
                "nationality": passenger["nationality"],
            },
            "trip": trip,
            "contact_email": passenger["email"],
            "contact_phone": passenger["mobile"],
            "seat": trip["seat"],
            "pnr": trip["pnr"],
        }

    @keyword("Generate Hotel Booking")
    def generate_hotel_booking(self, city: str = None, nights: int = 2) -> dict:
        """
        Generates a complete hotel booking with hotel, dates and guests.

        Args:
            city: Saudi city (random when omitted).
            nights: Length of stay.

        Returns:
            Dictionary with confirmation_code, hotel_name, city, coordinates,
            check_in, check_out, nights, guests, rooms and room_type.

        Example:
        | ${stay}= | Generate Hotel Booking | city=Jeddah | nights=3 |
        """
        location = self.geo.generate_saudi_coordinates(city=city)
        check_in = self.dates.generate_future_date(unit="days", amount=random.randint(7, 60))
        check_out = self.dates.parse_and_add_days(check_in, days=int(nights))
        guests = random.randint(1, 4)
        return {
            "confirmation_code": self.flights.generate_booking_reference(),
            "hotel_name": f"{location['city']} {random.choice(self.HOTEL_BRANDS)} Hotel",
            "city": location["city"],
            "coordinates": {
                "latitude": location["latitude"],
                "longitude": location["longitude"],
            },
            "check_in": check_in,
            "check_out": check_out,
            "nights": int(nights),
            "guests": guests,
            "rooms": 1 if guests <= 2 else 2,
            "room_type": random.choice(self.ROOM_TYPES),
            "guest": self.identity.generate_random_person(),
        }

    @keyword("Generate Round Trip")
    def generate_round_trip(self, saudi_only: bool = False) -> dict:
        """
        Generates an outbound + return trip pair between the same
        two cities (swapped direction, fresh flight/seat/PNR each leg).

        Args:
            saudi_only: Domestic Saudi trip only.

        Returns:
            Dictionary with outbound and return trip dictionaries.

        Example:
        | ${rt}= | Generate Round Trip | saudi_only=${True} |
        """
        outbound = self.flights.generate_trip(saudi_only=saudi_only)
        inbound = self.flights.generate_trip(saudi_only=saudi_only)
        inbound["origin"] = outbound["destination"]
        inbound["origin_city"] = outbound["destination_city"]
        inbound["destination"] = outbound["origin"]
        inbound["destination_city"] = outbound["origin_city"]
        return {"outbound": outbound, "return": inbound}

    @keyword("Generate Car Rental")
    def generate_car_rental(self, rental_days: int = None) -> dict:
        """
        Generates a car-rental booking with reconciled totals
        (total = days x daily_rate).

        Args:
            rental_days: Rental length in days (random 1-14 when omitted).

        Returns:
            Dictionary with booking_reference, car, pickup_city,
            pickup_date, return_date, rental_days, daily_rate, total
            and renter.

        Example:
        | ${rental}= | Generate Car Rental | rental_days=3 |
        """
        vehicles = VehicleDataGenerator()
        days = int(rental_days) if rental_days is not None else random.randint(1, 14)
        if days < 1:
            raise ValueError("rental_days must be at least 1.")
        car = vehicles.generate_car_details()
        daily_rate = round(random.uniform(100.0, 400.0), 2)
        pickup_date = self.dates.generate_future_date(unit="days", amount=random.randint(1, 30))
        return {
            "booking_reference": self.flights.generate_booking_reference(),
            "car": car,
            "pickup_city": random.choice(["Riyadh", "Jeddah", "Dammam"]),
            "pickup_date": pickup_date,
            "return_date": self.dates.parse_and_add_days(pickup_date, days=days),
            "rental_days": days,
            "daily_rate": daily_rate,
            "total": round(daily_rate * days, 2),
            "currency": "SAR",
            "renter": self.identity.generate_random_person(),
        }
