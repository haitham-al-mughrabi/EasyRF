import random
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.SaudiAddressGenerator import SaudiAddressGenerator
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator


@library(doc_format='ROBOT')
class FoodOrderDataGenerator:
    """
    Robot Framework library for generating food-delivery order test data
    (HungerStation/Jahez/ToYou style): restaurant + menu items + fees +
    reconciled totals + rider.

    Totals reconcile: total = subtotal + delivery_fee + 15% VAT on both.

    Examples:
    | ${order}= | Generate Food Order | cuisine=Burgers |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    RESTAURANTS = [
        ("Al Baik", "Saudi"), ("Kudu", "Burgers"), ("Herfy", "Burgers"),
        ("Al Tazaj", "Saudi"), ("Shawarma House", "Shawarma"),
        ("Mama Noura", "Shawarma"), ("Najd Village", "Saudi"),
        ("Romansiah", "Saudi"), ("Burj Al Hamam", "Lebanese"),
        ("Chili's", "American"), ("Pizza Hut", "Pizza"),
        ("Domino's", "Pizza"), ("Sushi Yoshi", "Japanese"),
        ("Chopsticks", "Chinese"), ("Tandoori Nights", "Indian"),
        ("Ocean Basket", "Seafood"), ("Salad Boutique", "Healthy"),
        ("Dip 'N Dip", "Desserts"), ("Cinnabon", "Desserts"),
    ]
    MENU = {
        "Appetizer": [("Hummus Plate", 18.0), ("French Fries", 14.0),
                      ("Mozzarella Sticks", 22.0), ("Lentil Soup", 16.0)],
        "Main": [("Chicken Shawarma Meal", 28.0), ("Double Burger", 34.0),
                 ("Margherita Pizza", 42.0), ("Kabsa Plate", 38.0),
                 ("Grilled Salmon", 65.0), ("Pasta Alfredo", 45.0)],
        "Dessert": [("Molten Cake", 26.0), ("Ice Cream Sundae", 20.0),
                    ("Umm Ali", 24.0), ("Cheesecake Slice", 22.0)],
        "Drink": [("Soft Drink", 8.0), ("Fresh Orange Juice", 16.0),
                  ("Mint Lemonade", 14.0), ("Water", 4.0)],
    }
    VAT_RATE = 15.0
    # Plausible calorie bands per category (documented sample ranges).
    CALORIE_BANDS = {
        "Appetizer": (150, 350),
        "Main": (400, 900),
        "Dessert": (250, 600),
        "Drink": (0, 200),
    }

    def __init__(self):
        self.identity = IdentityGenerator()
        self.addresses = SaudiAddressGenerator()

    @keyword("Generate Restaurant")
    def generate_restaurant(self, cuisine: str = None) -> dict:
        """
        Generates a random restaurant dictionary.

        Args:
            cuisine: Filter by cuisine (random when omitted).

        Returns:
            Dictionary with name, cuisine, rating and delivery_time_minutes.

        Example:
        | ${r}= | Generate Restaurant | cuisine=Pizza |
        """
        pool = self.RESTAURANTS
        if cuisine is not None:
            pool = [r for r in self.RESTAURANTS if r[1].lower() == str(cuisine).lower()]
            if not pool:
                valid = sorted({c for _, c in self.RESTAURANTS})
                raise ValueError(f"Unknown cuisine '{cuisine}'. Valid: {', '.join(valid)}.")
        name, kind = random.choice(pool)
        return {
            "name": name,
            "cuisine": kind,
            "rating": round(random.uniform(3.5, 5.0), 1),
            "delivery_time_minutes": random.randint(25, 60),
        }

    @keyword("Generate Menu Item")
    def generate_menu_item(self, category: str = None) -> dict:
        """
        Generates a menu item with price jitter around the base price.

        Args:
            category: Appetizer, Main, Dessert or Drink (random when omitted).

        Returns:
            Dictionary with name, category, price and quantity (1-2).

        Example:
        | ${item}= | Generate Menu Item | category=Main |
        """
        chosen = category or random.choice(list(self.MENU.keys()))
        if chosen not in self.MENU:
            raise ValueError(f"Unknown category '{category}'.")
        name, base = random.choice(self.MENU[chosen])
        price = round(base + random.uniform(-3.0, 5.0), 2)
        quantity = random.randint(1, 2)
        low, high = self.CALORIE_BANDS[chosen]
        return {"name": name, "category": chosen, "price": price,
                "quantity": quantity, "line_total": round(price * quantity, 2),
                "calories_kcal": random.randint(low, high)}

    @keyword("Generate Food Order")
    def generate_food_order(self, cuisine: str = None, item_count: int = 3) -> dict:
        """
        Generates a complete food order with reconciled totals.

        Args:
            cuisine: Restaurant cuisine filter.
            item_count: Number of distinct menu items.

        Returns:
            Dictionary with order_id, restaurant, items, subtotal,
            delivery_fee, vat_amount, total, address, rider and status.

        Example:
        | ${order}= | Generate Food Order | cuisine=Burgers |
        """
        customer = self.identity.generate_random_person()
        items = [self.generate_menu_item() for _ in range(max(int(item_count), 1))]
        subtotal = round(sum(i["line_total"] for i in items), 2)
        delivery_fee = 0.0 if random.choice([True, False]) else round(random.uniform(5.0, 25.0), 2)
        vat_amount = round((subtotal + delivery_fee) * self.VAT_RATE / 100.0, 2)
        rider = self.identity.generate_random_person(language="ar")
        return {
            "order_id": self.identity.generate_unique_id(prefix="food"),
            "restaurant": self.generate_restaurant(cuisine=cuisine),
            "items": items,
            "subtotal": subtotal,
            "delivery_fee": delivery_fee,
            "vat_amount": vat_amount,
            "total": round(subtotal + delivery_fee + vat_amount, 2),
            "currency": "SAR",
            "address": customer["address"],
            "customer_mobile": customer["mobile"],
            "rider": {"name": rider["full_name"], "mobile": rider["mobile"],
                      "rating": round(random.uniform(4.0, 5.0), 1)},
            "status": "Preparing",
        }

    @keyword("Generate Table Reservation")
    def generate_table_reservation(self, cuisine: str = None, party_size: int = None) -> dict:
        """
        Generates a restaurant table reservation.

        Args:
            cuisine: Restaurant cuisine filter.
            party_size: Guests (random 1-8 when omitted).

        Returns:
            Dictionary with reservation_id, restaurant, date, time,
            party_size, table_number and status.

        Example:
        | ${res}= | Generate Table Reservation | party_size=4 |
        """
        dates = FutureDateGenerator()
        guests = int(party_size) if party_size is not None else random.randint(1, 8)
        if guests < 1:
            raise ValueError("party_size must be at least 1.")
        return {
            "reservation_id": f"RSV-{''.join(random.choices('0123456789', k=6))}",
            "restaurant": self.generate_restaurant(cuisine=cuisine),
            "date": dates.generate_future_date(unit="days", amount=random.randint(0, 14)),
            "time": f"{random.randint(12, 23):02d}:{random.choice(['00', '30'])}",
            "party_size": guests,
            "table_number": f"T{random.randint(1, 40)}",
            "status": "Confirmed",
        }
