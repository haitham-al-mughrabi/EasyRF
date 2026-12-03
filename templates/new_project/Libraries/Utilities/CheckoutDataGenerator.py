import random
from typing import List
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.BarcodeDataGenerator import BarcodeDataGenerator
from Libraries.Utilities.TextDataGenerator import TextDataGenerator
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator
from Libraries.Keywords.PaymentCard import PaymentCard


@library(doc_format='ROBOT')
class CheckoutDataGenerator:
    """
    Robot Framework library for generating complete, internally consistent
    checkout orders: customer + cart + totals + payment in one call.

    Totals are computed from the cart (subtotal + VAT = total), so the
    payload can be asserted against directly.

    Examples:
    | ${order}= | Generate Checkout Order |
    | ${order}= | Generate Checkout Order | item_count=3 | card_type=mada |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    PRODUCT_CATALOG = {
        "Electronics": ["Wireless Headphones", "Smart Watch", "Bluetooth Speaker",
                        "USB-C Charger", "Power Bank", "HDMI Cable"],
        "Fashion": ["Cotton T-Shirt", "Denim Jeans", "Running Shoes",
                    "Leather Wallet", "Sunglasses", "Backpack"],
        "Home": ["Table Lamp", "Coffee Maker", "Air Freshener",
                 "Bed Sheet Set", "Cookware Set", "Vacuum Flask"],
        "Grocery": ["Arabic Coffee Beans", "Dates Box", "Olive Oil",
                    "Honey Jar", "Rice Bag", "Tea Box"],
    }
    VAT_RATE = 15.0
    MALLS = ["Kingdom Centre", "Al Nakheel Mall", "Riyadh Park", "Granada Mall",
             "Red Sea Mall", "Mall of Arabia", "Al Rashid Mall", "Dhahran Mall"]

    def __init__(self):
        self.identity = IdentityGenerator()
        self.barcodes = BarcodeDataGenerator()
        self.payment_card = PaymentCard()

    @keyword("Generate Cart Item")
    def generate_cart_item(self, category: str = None) -> dict:
        """
        Generates a single cart item with SKU, EAN, price and quantity.

        Args:
            category: Catalog category (random when omitted).

        Returns:
            Dictionary with name, category, sku, ean, price, quantity
            and line_total.

        Example:
        | ${item}= | Generate Cart Item | category=Electronics |
        """
        chosen = category or random.choice(list(self.PRODUCT_CATALOG.keys()))
        if chosen not in self.PRODUCT_CATALOG:
            raise ValueError(f"Unknown category '{category}'. Valid: {', '.join(self.PRODUCT_CATALOG.keys())}.")
        name = random.choice(self.PRODUCT_CATALOG[chosen])
        price = round(random.uniform(10.0, 2000.0), 2)
        quantity = random.randint(1, 3)
        return {
            "name": name,
            "category": chosen,
            "sku": self.barcodes.generate_sku(category=chosen[:4]),
            "ean": self.barcodes.generate_ean13(prefix="628"),
            "price": price,
            "quantity": quantity,
            "line_total": round(price * quantity, 2),
        }

    @keyword("Generate Checkout Order")
    def generate_checkout_order(self, item_count: int = 2, card_type: str = "random_card",
                                vat_rate: float = VAT_RATE) -> dict:
        """
        Generates a complete checkout order with consistent totals.

        Args:
            item_count: Number of distinct cart items.
            card_type: ``mada``, ``visa``, ``mastercard`` or ``random_card``.
            vat_rate: VAT percent applied to the subtotal.

        Returns:
            Dictionary with order_id, customer, shipping_address, items,
            subtotal, vat_amount, total, currency and payment.

        Example:
        | ${order}= | Generate Checkout Order | item_count=3 | card_type=mada |
        """
        count = max(int(item_count), 1)
        customer = self.identity.generate_random_person()
        items = [self.generate_cart_item() for _ in range(count)]
        subtotal = round(sum(item["line_total"] for item in items), 2)
        vat_amount = round(subtotal * float(vat_rate) / 100.0, 2)
        return {
            "order_id": self.identity.generate_unique_id(prefix="order"),
            "customer": customer,
            "shipping_address": customer["address"],
            "items": items,
            "subtotal": subtotal,
            "vat_rate": float(vat_rate),
            "vat_amount": vat_amount,
            "total": round(subtotal + vat_amount, 2),
            "currency": "SAR",
            "payment": self.payment_card.generate_card("test", card_type),
        }

    @keyword("Get Product Categories")
    def get_product_categories(self) -> List[str]:
        """
        Returns the product catalog categories.

        Returns:
            List of category names.

        Example:
        | @{cats}= | Get Product Categories |
        """
        return list(self.PRODUCT_CATALOG.keys())

    @keyword("Generate Order Tracking Number")
    def generate_tracking_number(self, carrier: str = "SMSA") -> str:
        """
        Generates a format-plausible carrier tracking number for an order.

        Args:
            carrier: Carrier code (SMSA, ARAMEX, DHL, FEDEX, UPS, SPL).

        Returns:
            Tracking number string.

        Example:
        | ${tracking}= | Generate Order Tracking Number | carrier=DHL |
        """
        code = str(carrier).strip().upper()
        if code not in ("SMSA", "ARAMEX", "DHL", "FEDEX", "UPS", "SPL"):
            raise ValueError(f"Unsupported carrier '{carrier}'.")
        return f"{code}-{''.join(random.choices('0123456789', k=10))}"

    @keyword("Generate Product Review")
    def generate_product_review(self) -> dict:
        """
        Generates a product review (weighted 4-5 stars, title, body,
        verified flag, helpful votes).

        Returns:
            Dictionary with stars, title, body, verified_purchase
            and helpful_votes.

        Example:
        | ${review}= | Generate Product Review |
        """
        text = TextDataGenerator()
        stars = random.choices([1, 2, 3, 4, 5], weights=[3, 5, 12, 30, 50], k=1)[0]
        titles = {5: ["Excellent!", "Highly recommended", "Exceeded expectations"],
                  4: ["Very good", "Good value", "Satisfied"],
                  3: ["Average", "Okay for the price", "Mixed feelings"],
                  2: ["Disappointing", "Below expectations", "Not great"],
                  1: ["Terrible", "Do not buy", "Waste of money"]}
        return {
            "stars": stars,
            "title": random.choice(titles[stars]),
            "body": text.generate_lorem_paragraph(sentences=random.randint(1, 3)),
            "verified_purchase": random.choice([True, True, False]),
            "helpful_votes": random.randint(0, 150),
        }

    @keyword("Generate Return Request")
    def generate_return_request(self, reason: str = None) -> dict:
        """
        Generates a product return/RMA request dictionary.

        Args:
            reason: Force a reason (Defective, Wrong item, Damaged in
                shipping, Changed mind, Late delivery) or omit for random.

        Returns:
            Dictionary with rma_id, order_id, reason, condition,
            refund_amount and status.

        Example:
        | ${rma}= | Generate Return Request |
        """
        reasons = ["Defective", "Wrong item", "Damaged in shipping",
                   "Changed mind", "Late delivery"]
        chosen = reason or random.choice(reasons)
        if chosen not in reasons:
            raise ValueError(f"Invalid reason '{reason}'.")
        return {
            "rma_id": f"RMA-{''.join(random.choices('0123456789', k=6))}",
            "order_id": self.identity.generate_unique_id(prefix="order"),
            "reason": chosen,
            "condition": random.choice(["Unopened", "Opened", "Damaged"]),
            "refund_amount": round(random.uniform(10.0, 1000.0), 2),
            "currency": "SAR",
            "status": "Requested",
        }

    @keyword("Generate Pickup Order")
    def generate_pickup_order(self, item_count: int = 2) -> dict:
        """
        Generates a buy-online-pickup-in-store (BOPIS) order: cart +
        totals + pickup store, slot and code.

        Args:
            item_count: Number of distinct cart items.

        Returns:
            Dictionary with order_id, items, subtotal, vat_amount, total,
            store, pickup_slot, pickup_code and status.

        Example:
        | ${order}= | Generate Pickup Order |
        """
        dates = FutureDateGenerator()
        items = [self.generate_cart_item() for _ in range(max(int(item_count), 1))]
        subtotal = round(sum(item["line_total"] for item in items), 2)
        vat_amount = round(subtotal * 0.15, 2)
        return {
            "order_id": self.identity.generate_unique_id(prefix="pickup"),
            "items": items,
            "subtotal": subtotal,
            "vat_amount": vat_amount,
            "total": round(subtotal + vat_amount, 2),
            "currency": "SAR",
            "store": random.choice(self.MALLS),
            "pickup_slot": f"{dates.generate_future_date(unit='days', amount=random.randint(0, 2))} "
                           f"{random.randint(10, 21):02d}:{random.choice(['00', '30'])}",
            "pickup_code": "".join(random.choices("0123456789", k=4)),
            "status": "Ready for pickup",
        }
