import random
from typing import List
from robot.api.deco import keyword, library
from Libraries.Variables.Names import english_first_names, arabic_first_names


@library(doc_format='ROBOT')
class EventDataGenerator:
    """
    Robot Framework library for generating event/ticketing test data
    (Riyadh-Season style): concerts and football matches at real Saudi
    venues, tiered pricing and reconciled bookings.

    Booking totals reconcile: total = qty x tier price + fee + 15% VAT.

    Examples:
    | ${event}= | Generate Event |
    | ${booking}= | Generate Event Booking | event_type=Match |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    VENUES = {
        "Riyadh": ["Boulevard Riyadh City", "Kingdom Arena", "King Fahd Stadium"],
        "Jeddah": ["Jeddah Superdome", "Al Jawhara Stadium"],
        "AlUla": ["Maraya Hall"],
    }
    MATCHES = [("Al Hilal", "Al Nassr"), ("Al Hilal", "Al Ahli"),
               ("Al Nassr", "Al Ittihad"), ("Al Ahli", "Al Ittihad")]
    TIERS = {
        "Standard": (50.0, 150.0),
        "Gold": (150.0, 400.0),
        "VIP": (400.0, 900.0),
        "Platinum": (900.0, 2000.0),
    }
    SERVICE_FEE = 10.0
    VAT_RATE = 15.0

    def __init__(self):
        self.english_first_names = english_first_names
        self.arabic_first_names = arabic_first_names

    @keyword("Generate Event")
    def generate_event(self, event_type: str = None) -> dict:
        """
        Generates an event (concert or football match) with tier prices.

        Args:
            event_type: ``Concert`` or ``Match`` (random when omitted).

        Returns:
            Dictionary with event_id, type, title, venue, city and tiers
            (tier -> price mapping).

        Example:
        | ${event}= | Generate Event | event_type=Concert |
        """
        kind = event_type or random.choice(["Concert", "Match"])
        if kind not in ("Concert", "Match"):
            raise ValueError(f"Unsupported event_type '{event_type}'. Use Concert or Match.")
        city = random.choice(list(self.VENUES.keys()))
        if kind == "Concert":
            artist = f"{random.choice(self.english_first_names)} {random.choice(self.arabic_first_names)}"
            title = f"{artist} Live in Concert"
        else:
            home, away = random.choice(self.MATCHES)
            title = f"{home} vs {away}"
        tiers = {tier: round(random.uniform(low, high), 2)
                 for tier, (low, high) in self.TIERS.items()}
        return {
            "event_id": f"EVT-{''.join(random.choices('0123456789', k=6))}",
            "type": kind,
            "title": title,
            "venue": random.choice(self.VENUES[city]),
            "city": city,
            "tiers": tiers,
            "currency": "SAR",
        }

    @keyword("Generate Event Booking")
    def generate_event_booking(self, event_type: str = None,
                               tier: str = None, quantity: int = 2) -> dict:
        """
        Generates an event booking with reconciled totals.

        Args:
            event_type: ``Concert`` or ``Match`` (random when omitted).
            tier: Ticket tier (random when omitted).
            quantity: Number of tickets.

        Returns:
            Dictionary with booking_reference, event, tier, quantity,
            subtotal, service_fee, vat_amount and total.

        Example:
        | ${booking}= | Generate Event Booking | tier=VIP | quantity=4 |
        """
        event = self.generate_event(event_type=event_type)
        chosen_tier = tier or random.choice(list(self.TIERS.keys()))
        if chosen_tier not in self.TIERS:
            raise ValueError(f"Unknown tier '{tier}'. Valid: {', '.join(self.TIERS.keys())}.")
        qty = max(int(quantity), 1)
        subtotal = round(event["tiers"][chosen_tier] * qty, 2)
        vat_amount = round((subtotal + self.SERVICE_FEE) * self.VAT_RATE / 100.0, 2)
        return {
            "booking_reference": f"EVB-{''.join(random.choices('0123456789', k=8))}",
            "event": event,
            "tier": chosen_tier,
            "quantity": qty,
            "subtotal": subtotal,
            "service_fee": self.SERVICE_FEE,
            "vat_amount": vat_amount,
            "total": round(subtotal + self.SERVICE_FEE + vat_amount, 2),
            "currency": "SAR",
        }

    @keyword("Get Event Tiers")
    def get_event_tiers(self) -> List[str]:
        """
        Returns the supported ticket tier names.

        Returns:
            List of tier names.

        Example:
        | @{tiers}= | Get Event Tiers |
        """
        return list(self.TIERS.keys())
