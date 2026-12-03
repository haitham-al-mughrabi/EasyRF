import random
from math import asin, cos, radians, sin, sqrt
from robot.api.deco import keyword, library
from Libraries.Utilities.GeoDataGenerator import GeoDataGenerator
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.VehicleDataGenerator import VehicleDataGenerator
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator


@library(doc_format='ROBOT')
class RideDataGenerator:
    """
    Robot Framework library for generating ride-hailing test data:
    pickup/dropoff coordinates, haversine-based fares, ETAs and
    driver details.

    Fares are computed from real great-circle distance with documented
    sample rates (base 5 SAR + 1.5 SAR/km), so totals always reconcile.

    Examples:
    | ${ride}= | Generate Ride | city=Riyadh |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    BASE_FARE = 5.0
    PER_KM_RATE = 1.5
    AVG_SPEED_KMH = 30.0

    def __init__(self):
        self.geo = GeoDataGenerator()
        self.identity = IdentityGenerator()
        self.vehicles = VehicleDataGenerator()

    @staticmethod
    def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Great-circle distance in kilometres between two points."""
        radius = 6371.0
        dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
        a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
        return 2 * radius * asin(sqrt(a))

    @keyword("Generate Ride")
    def generate_ride(self, city: str = None) -> dict:
        """
        Generates a complete ride with distance-derived fare and ETA.

        Args:
            city: Saudi city for pickup/dropoff (random when omitted).

        Returns:
            Dictionary with ride_id, pickup, dropoff, distance_km,
            fare, eta_minutes, driver and vehicle.

        Example:
        | ${ride}= | Generate Ride | city=Riyadh |
        """
        pickup = self.geo.generate_saudi_coordinates(city=city)
        dropoff = self.geo.generate_saudi_coordinates(city=pickup["city"])
        distance = round(self._haversine_km(
            pickup["latitude"], pickup["longitude"],
            dropoff["latitude"], dropoff["longitude"]), 2)
        fare = round(self.BASE_FARE + distance * self.PER_KM_RATE, 2)
        eta = max(3, int(distance / self.AVG_SPEED_KMH * 60) + random.randint(2, 8))
        driver = self.identity.generate_random_person(language="ar")
        car = self.vehicles.generate_car_details()
        return {
            "ride_id": self.identity.generate_unique_id(prefix="ride"),
            "city": pickup["city"],
            "pickup": {"latitude": pickup["latitude"], "longitude": pickup["longitude"]},
            "dropoff": {"latitude": dropoff["latitude"], "longitude": dropoff["longitude"]},
            "distance_km": distance,
            "fare": fare,
            "currency": "SAR",
            "eta_minutes": eta,
            "driver": {
                "name": driver["full_name"],
                "mobile": driver["mobile"],
                "rating": round(random.uniform(4.0, 5.0), 1),
                "trips_completed": random.randint(50, 5000),
            },
            "vehicle": {
                "make": car["make"],
                "model": car["model"],
                "color": car["color"],
                "plate_number": car["plate_number"],
            },
        }

    @keyword("Calculate Fare")
    def calculate_fare(self, distance_km) -> float:
        """
        Calculates a fare from distance using the sample rate card
        (5 SAR base + 1.5 SAR/km).

        Args:
            distance_km: Trip distance in kilometres.

        Returns:
            Fare float.

        Example:
        | ${fare}= | Calculate Fare | 12.5 |
        """
        distance = max(float(distance_km), 0.0)
        return round(self.BASE_FARE + distance * self.PER_KM_RATE, 2)

    @keyword("Generate Scheduled Ride")
    def generate_scheduled_ride(self, city: str = None) -> dict:
        """
        Generates a scheduled (future pickup) ride based on Generate Ride.

        Args:
            city: Saudi city for pickup/dropoff (random when omitted).

        Returns:
            Ride dictionary plus pickup_datetime (``YYYY-MM-DD HH:MM``).

        Example:
        | ${ride}= | Generate Scheduled Ride | city=Jeddah |
        """
        ride = self.generate_ride(city=city)
        dates = FutureDateGenerator()
        ride["pickup_datetime"] = (
            f"{dates.generate_future_date(unit='days', amount=random.randint(0, 7))} "
            f"{random.randint(0, 23):02d}:{random.choice(['00', '15', '30', '45'])}"
        )
        ride["status"] = "Scheduled"
        return ride
