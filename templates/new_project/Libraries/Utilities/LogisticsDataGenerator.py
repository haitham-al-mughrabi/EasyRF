import random
from math import asin, cos, radians, sin, sqrt
from datetime import datetime, timedelta
from robot.api.deco import keyword, library
from Libraries.Utilities.GeoDataGenerator import GeoDataGenerator
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.ShipmentDataGenerator import ShipmentDataGenerator


@library(doc_format='ROBOT')
class LogisticsDataGenerator:
    """
    Robot Framework library for logistics test data:
    optimized multi-stop routes, delivery attempts, COD reconciliation,
    handoff scans and cold-chain checks.

    Distances use the haversine formula; ETAs assume 40 km/h plus
    10 minutes service time per stop.

    Examples:
    | ${route}= | Generate Multi Stop Route | city=Riyadh |
    | ${attempt}= | Generate Delivery Attempt |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    AVG_SPEED_KMH = 40.0
    SERVICE_MINUTES = 10
    FACILITIES = ["Riyadh Hub", "Jeddah Gateway", "Dammam Depot",
                  "Medina Cross-Dock", "Abha Station", "Tabuk Terminal"]

    def __init__(self):
        self.geo = GeoDataGenerator()
        self.identity = IdentityGenerator()
        self.shipment = ShipmentDataGenerator()

    @staticmethod
    def _haversine_km(lat1, lon1, lat2, lon2) -> float:
        """Great-circle distance in kilometres."""
        radius = 6371.0
        dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
        a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
        return 2 * radius * asin(sqrt(a))

    @keyword("Generate Multi Stop Route")
    def generate_multi_stop_route(self, city: str = None, stops: int = 4) -> dict:
        """
        Generates a depot-based route ordered by greedy nearest-neighbor.

        Args:
            city: Saudi city (random when omitted).
            stops: Number of delivery stops.

        Returns:
            Dictionary with city, depot, stops (lat/lon/sequence), legs
            (from/to/distance/eta), total distance and ETA.

        Example:
        | ${route}= | Generate Multi Stop Route | city=Riyadh |
        """
        count = max(int(stops), 1)
        depot = self.geo.generate_saudi_coordinates(city=city)
        points = [self.geo.generate_saudi_coordinates(city=depot["city"]) for _ in range(count)]
        ordered = [{"latitude": depot["latitude"], "longitude": depot["longitude"],
                    "sequence": 0, "kind": "depot"}]
        remaining = [{"latitude": p["latitude"], "longitude": p["longitude"]} for p in points]
        while remaining:
            last = ordered[-1]
            nxt = min(remaining, key=lambda p: self._haversine_km(
                last["latitude"], last["longitude"], p["latitude"], p["longitude"]))
            remaining.remove(nxt)
            ordered.append({**nxt, "sequence": len(ordered), "kind": "stop"})
        legs = []
        for a, b in zip(ordered, ordered[1:]):
            distance = round(self._haversine_km(
                a["latitude"], a["longitude"], b["latitude"], b["longitude"]), 2)
            legs.append({
                "from_sequence": a["sequence"],
                "to_sequence": b["sequence"],
                "distance_km": distance,
                "eta_minutes": round(distance / self.AVG_SPEED_KMH * 60.0 + self.SERVICE_MINUTES, 1),
            })
        return {
            "route_id": f"RTE-{''.join(random.choices('0123456789', k=6))}",
            "city": depot["city"],
            "stops": ordered,
            "legs": legs,
            "total_distance_km": round(sum(leg["distance_km"] for leg in legs), 2),
            "total_eta_minutes": round(sum(leg["eta_minutes"] for leg in legs), 1),
            "driver": self.identity.generate_random_person(language="ar")["full_name"],
        }

    @keyword("Generate Delivery Attempt")
    def generate_delivery_attempt(self, tracking: str = None) -> dict:
        """
        Generates a delivery attempt with workflow-consistent status
        (Delivered / In Transit + next attempt / Returned to Sender).

        Args:
            tracking: Tracking number (random when omitted).

        Returns:
            Dictionary with tracking, attempt_no, outcome, next_attempt_date
            and status.

        Example:
        | ${attempt}= | Generate Delivery Attempt |
        """
        code = tracking or self.shipment.generate_tracking_number()
        attempt_no = random.randint(1, 3)
        outcome = random.choices(
            ["Delivered", "Failed - Recipient Absent", "Failed - Address Issue", "Failed - Refused"],
            weights=[55, 20, 15, 10], k=1)[0]
        if outcome == "Delivered":
            return {"tracking": code, "attempt_no": attempt_no, "outcome": outcome,
                    "next_attempt_date": None, "status": "Delivered"}
        if attempt_no < 3:
            nxt = (datetime.now() + timedelta(days=random.randint(1, 3))).strftime("%Y-%m-%d")
            return {"tracking": code, "attempt_no": attempt_no, "outcome": outcome,
                    "next_attempt_date": nxt, "status": "In Transit"}
        return {"tracking": code, "attempt_no": attempt_no, "outcome": outcome,
                "next_attempt_date": None, "status": "Returned to Sender"}

    @keyword("Reconcile COD")
    def reconcile_cod(self, expected, collected) -> dict:
        """
        Reconciles cash-on-delivery collection against the expected amount.

        Args:
            expected: Expected COD amount.
            collected: Actually collected amount.

        Returns:
            Dictionary with expected, collected, shortfall and status
            (Complete / Short / Over).

        Example:
        | ${cod}= | Reconcile COD | 500 | 480 |
        """
        exp = round(float(expected), 2)
        got = round(float(collected), 2)
        shortfall = round(exp - got, 2)
        if shortfall == 0:
            status = "Complete"
        elif shortfall > 0:
            status = "Short"
        else:
            status = "Over"
        return {"expected": exp, "collected": got, "shortfall": shortfall, "status": status,
                "currency": "SAR"}

    @keyword("Generate Handoff Scans")
    def generate_handoff_scans(self, tracking: str = None, count: int = 5) -> dict:
        """
        Generates an ascending tracking timeline across facilities.

        Args:
            tracking: Tracking number (random when omitted).
            count: Number of scan events (minimum 3).

        Returns:
            Dictionary with tracking, scans (time/facility/event) and status.

        Example:
        | ${timeline}= | Generate Handoff Scans |
        """
        code = tracking or self.shipment.generate_tracking_number()
        total = max(int(count), 3)
        facilities = random.sample(self.FACILITIES, min(total - 1, len(self.FACILITIES)))
        events = ["Picked up"] + ["Arrived at hub", "Departed hub"] * ((total) // 2)
        events = events[:total - 1]
        final = random.choices(["Delivered", "Delivery Attempted"], weights=[70, 30], k=1)[0]
        moment = datetime.now() - timedelta(hours=total * 2)
        scans = []
        for i, event in enumerate(events + [final]):
            moment = moment + timedelta(hours=random.randint(1, 3))
            scans.append({
                "time": moment.strftime("%Y-%m-%d %H:%M"),
                "facility": facilities[i % len(facilities)],
                "event": event,
            })
        return {"tracking": code, "scans": scans,
                "status": "Delivered" if final == "Delivered" else "In Transit"}

    @keyword("Check Cold Chain")
    def check_cold_chain(self, readings: list, min_temp: float = 2.0,
                         max_temp: float = 8.0) -> dict:
        """
        Checks temperature readings against a cold-chain window
        (default pharma 2-8 C).

        Args:
            readings: List of temperature readings.
            min_temp: Minimum allowed temperature.
            max_temp: Maximum allowed temperature.

        Returns:
            Dictionary with breached, excursion_count, min_reading and max_reading.

        Example:
        | ${cc}= | Check Cold Chain | ${readings} |
        """
        values = [float(r) for r in readings]
        if not values:
            raise ValueError("readings must not be empty.")
        excursions = sum(1 for v in values if v < float(min_temp) or v > float(max_temp))
        return {"breached": excursions > 0, "excursion_count": excursions,
                "min_reading": min(values), "max_reading": max(values)}
