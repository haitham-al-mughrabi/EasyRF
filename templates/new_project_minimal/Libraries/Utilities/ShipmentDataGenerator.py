import random
from robot.api.deco import keyword, library
from Libraries.Utilities.SaudiAddressGenerator import SaudiAddressGenerator


@library(doc_format='ROBOT')
class ShipmentDataGenerator:
    """
    Robot Framework library for generating shipment test data:
    packages (real volumetric-weight math), service levels and
    cash-on-delivery shipments.

    Volumetric divisor is the standard 5000 (cm).

    Examples:
    | ${shipment}= | Generate Shipment |
    | ${package}= | Generate Package |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    VOLUMETRIC_DIVISOR = 5000
    SERVICES = {
        "Standard": {"transit_days": (3, 5), "base_cost": 25.0, "per_kg": 5.0},
        "Express": {"transit_days": (1, 2), "base_cost": 45.0, "per_kg": 8.0},
        "Same-day": {"transit_days": (0, 0), "base_cost": 60.0, "per_kg": 10.0},
    }

    def __init__(self):
        self.addresses = SaudiAddressGenerator()

    @keyword("Generate Package")
    def generate_package(self) -> dict:
        """
        Generates a package with dimensions, actual/volumetric/chargeable weight.

        Returns:
            Dictionary with length_cm, width_cm, height_cm, actual_kg,
            volumetric_kg and chargeable_kg (max of the two).

        Example:
        | ${package}= | Generate Package |
        """
        length = round(random.uniform(10.0, 80.0), 1)
        width = round(random.uniform(10.0, 60.0), 1)
        height = round(random.uniform(5.0, 50.0), 1)
        actual = round(random.uniform(0.5, 30.0), 2)
        volumetric = round(length * width * height / self.VOLUMETRIC_DIVISOR, 2)
        return {
            "length_cm": length,
            "width_cm": width,
            "height_cm": height,
            "actual_kg": actual,
            "volumetric_kg": volumetric,
            "chargeable_kg": max(actual, volumetric),
        }

    @keyword("Generate Tracking Number")
    def generate_tracking_number(self, carrier: str = "SMSA") -> str:
        """
        Generates a format-plausible carrier tracking number.

        Args:
            carrier: Carrier code (SMSA, ARAMEX, DHL, FEDEX, UPS, SPL).

        Returns:
            Tracking number string.

        Example:
        | ${tracking}= | Generate Tracking Number | carrier=DHL |
        """
        code = str(carrier).strip().upper()
        if code not in ("SMSA", "ARAMEX", "DHL", "FEDEX", "UPS", "SPL"):
            raise ValueError(f"Unsupported carrier '{carrier}'.")
        return f"{code}-{''.join(random.choices('0123456789', k=10))}"

    @keyword("Generate Shipment")
    def generate_shipment(self, service: str = None, cod: bool = False) -> dict:
        """
        Generates a complete shipment with cost derived from the package
        chargeable weight and the service rate card.

        Args:
            service: Standard, Express or Same-day (random when omitted).
            cod: Include a cash-on-delivery amount.

        Returns:
            Dictionary with tracking_number, service, transit_days,
            package, shipping_cost, cod_amount, sender, receiver, currency
            and status.

        Example:
        | ${shipment}= | Generate Shipment | service=Express | cod=${True} |
        """
        chosen = service or random.choice(list(self.SERVICES.keys()))
        if chosen not in self.SERVICES:
            raise ValueError(f"Invalid service '{service}'. Valid: {', '.join(self.SERVICES.keys())}.")
        rate = self.SERVICES[chosen]
        package = self.generate_package()
        cost = round(rate["base_cost"] + package["chargeable_kg"] * rate["per_kg"], 2)
        transit = rate["transit_days"]
        return {
            "tracking_number": self.generate_tracking_number(),
            "service": chosen,
            "transit_days": random.randint(transit[0], transit[1]) if transit[1] else 0,
            "package": package,
            "shipping_cost": cost,
            "cod_amount": round(random.uniform(50.0, 2000.0), 2) if cod else 0.0,
            "sender": self.addresses.generate_complete_address(),
            "receiver": self.addresses.generate_complete_address(),
            "currency": "SAR",
            "status": "Created",
        }

    @keyword("Get Shipping Services")
    def get_shipping_services(self) -> list:
        """
        Returns the supported shipping service names.

        Returns:
            List of service names.

        Example:
        | @{services}= | Get Shipping Services |
        """
        return list(self.SERVICES.keys())

    @keyword("Calculate Volumetric Weight")
    def calculate_volumetric_weight(self, length_cm, width_cm, height_cm,
                                    divisor: float = 5000.0) -> dict:
        """
        Dimensional (volumetric) weight per IATA practice
        (L x W x H / divisor, divisor 5000 for centimetres).

        Args:
            length_cm: Parcel length in centimetres.
            width_cm: Parcel width in centimetres.
            height_cm: Parcel height in centimetres.
            divisor: Volumetric divisor (default 5000.0).

        Returns:
            Dictionary with dimensions, divisor and volumetric_kg keys.

        Example:
        | ${vw}= | Calculate Volumetric Weight | 50 | 40 | 30 |
        """
        dims = [float(length_cm), float(width_cm), float(height_cm)]
        factor = float(divisor)
        if any(d <= 0 for d in dims) or factor <= 0:
            raise ValueError("dimensions and divisor must be positive.")
        return {"length_cm": dims[0], "width_cm": dims[1], "height_cm": dims[2],
                "divisor": factor,
                "volumetric_kg": round(dims[0] * dims[1] * dims[2] / factor, 2)}

    @keyword("Calculate CIF Value")
    def calculate_cif_value(self, fob_value, freight, insurance) -> dict:
        """
        CIF import value (cost + insurance + freight).

        Args:
            fob_value: Free-on-board goods value.
            freight: Freight charges.
            insurance: Insurance charges.

        Returns:
            Dictionary with fob, freight, insurance and cif keys.

        Example:
        | ${cif}= | Calculate CIF Value | 10000 | 800 | 200 |
        """
        fob, freight_cost, cover = (round(float(fob_value), 2),
                                    round(float(freight), 2), round(float(insurance), 2))
        if fob < 0 or freight_cost < 0 or cover < 0:
            raise ValueError("fob/freight/insurance must not be negative.")
        return {"fob": fob, "freight": freight_cost, "insurance": cover,
                "cif": round(fob + freight_cost + cover, 2), "currency": "SAR"}
