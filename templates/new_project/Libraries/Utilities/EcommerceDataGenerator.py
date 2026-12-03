import random
from robot.api.deco import keyword, library
from Libraries.Utilities.FinancialDataGenerator import FinancialDataGenerator
from Libraries.Utilities.CheckoutDataGenerator import CheckoutDataGenerator


@library(doc_format='ROBOT')
class EcommerceDataGenerator:
    """
    Robot Framework library for e-commerce program test data:
    gift-card payments, coupon stacking rules, loyalty earn/redeem,
    split shipments, BNPL schedules and RMA inspections.

    Money always reconciles; stacking and redemption follow the
    documented sample rules.

    Examples:
    | ${pay}= | Generate Gift Card Payment |
    | ${split}= | Split Order Into Shipments |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # Sample program rules (documented, adjust to the program under test).
    POINTS_PER_SAR = 0.1  # 1 pt per 10 SAR
    REDEEM_BLOCK_POINTS = 100
    REDEEM_BLOCK_SAR = 5.0
    BNPL_LATE_FEE = 15.0

    def __init__(self):
        self.financial = FinancialDataGenerator()
        self.checkout = CheckoutDataGenerator()

    @keyword("Generate Gift Card Payment")
    def generate_gift_card_payment(self, amount=None) -> dict:
        """
        Charges a gift card (partial redemption supported).

        Args:
            amount: Amount to charge (random affordable amount when omitted).

        Returns:
            Dictionary with card_number, charged, new_balance, approved
            and currency.

        Example:
        | ${pay}= | Generate Gift Card Payment |
        """
        gift = self.financial.generate_gift_card()
        charge = round(float(amount), 2) if amount is not None else round(random.uniform(10.0, gift["balance"]), 2)
        approved = charge <= gift["balance"]
        return {
            "card_number": gift["number"],
            "charged": charge,
            "new_balance": round(gift["balance"] - charge, 2) if approved else gift["balance"],
            "approved": approved,
            "currency": "SAR",
        }

    @keyword("Validate Coupon Stack")
    def validate_coupon_stack(self, coupons: list) -> dict:
        """
        Validates a coupon stack under the sample rule: at most one
        percent coupon per order (fixed-amount coupons stack freely).

        Args:
            coupons: List of coupon dicts with a ``type`` key
                (``percent`` or ``fixed``).

        Returns:
            Dictionary with valid and reason keys.

        Example:
        | ${ok}= | Validate Coupon Stack | ${coupons} |
        """
        if not coupons:
            return {"valid": False, "reason": "No coupons provided."}
        percent_count = sum(1 for c in coupons if str(c.get("type", "")).lower() == "percent")
        if percent_count > 1:
            return {"valid": False, "reason": "Only one percent coupon per order."}
        return {"valid": True, "reason": f"{len(coupons)} coupon(s) can be combined."}

    @keyword("Generate Loyalty Account")
    def generate_loyalty_account(self) -> dict:
        """
        Generates a loyalty account (sample tiers by balance).

        Returns:
            Dictionary with member_id, points, tier and program rule text.

        Example:
        | ${acct}= | Generate Loyalty Account |
        """
        points = random.randint(0, 2000)
        tier = "Gold" if points >= 1500 else ("Silver" if points >= 500 else "Bronze")
        return {
            "member_id": f"LOY-{''.join(random.choices('0123456789', k=6))}",
            "points": points,
            "tier": tier,
            "program": "1 pt per 10 SAR, 100 pts = 5 SAR",
        }

    @keyword("Earn Loyalty Points")
    def earn_loyalty_points(self, account: dict, order_total) -> dict:
        """
        Earns points on an order total and returns the updated account.

        Args:
            account: Loyalty account dictionary.
            order_total: Order total in SAR.

        Returns:
            Dictionary with account (updated) and earned keys.

        Example:
        | ${res}= | Earn Loyalty Points | ${acct} | 350 |
        """
        updated = dict(account)
        earned = int(float(order_total) * self.POINTS_PER_SAR)
        updated["points"] = int(updated.get("points", 0)) + earned
        return {"account": updated, "earned": earned}

    @keyword("Redeem Loyalty Points")
    def redeem_loyalty_points(self, account: dict, points: int) -> dict:
        """
        Redeems points in 100-pt blocks (5 SAR each) against the balance.

        Args:
            account: Loyalty account dictionary.
            points: Points requested.

        Returns:
            Dictionary with account (updated), redeemed_points and discount_sar.

        Example:
        | ${res}= | Redeem Loyalty Points | ${acct} | 250 |
        """
        updated = dict(account)
        balance = int(updated.get("points", 0))
        usable = min(int(points), balance)
        blocks = usable // self.REDEEM_BLOCK_POINTS
        redeemed = blocks * self.REDEEM_BLOCK_POINTS
        updated["points"] = balance - redeemed
        return {"account": updated, "redeemed_points": redeemed,
                "discount_sar": round(blocks * self.REDEEM_BLOCK_SAR, 2)}

    @keyword("Split Order Into Shipments")
    def split_order_into_shipments(self, item_count: int = 4, parcels: int = 2) -> dict:
        """
        Splits cart items round-robin into parcels with per-parcel tracking.

        Args:
            item_count: Number of distinct cart items.
            parcels: Number of parcels.

        Returns:
            Dictionary with parcels (parcel_id, items, tracking, status)
            and parcel_count.

        Example:
        | ${split}= | Split Order Into Shipments |
        """
        items = [self.checkout.generate_cart_item() for _ in range(max(int(item_count), 1))]
        count = max(min(int(parcels), len(items)), 1)
        buckets = [[] for _ in range(count)]
        for i, item in enumerate(items):
            buckets[i % count].append(item)
        result = []
        for i, bucket in enumerate(buckets, start=1):
            result.append({
                "parcel_id": f"PCL-{''.join(random.choices('0123456789', k=6))}-{i}",
                "items": bucket,
                "item_count": len(bucket),
                "tracking": self.checkout.generate_tracking_number(),
                "status": "Packed",
            })
        return {"parcels": result, "parcel_count": len(result)}

    @keyword("Generate BNPL Schedule")
    def generate_bnpl_schedule(self, total=None, payments: int = 4) -> dict:
        """
        Generates a Tabby/Tamara-style schedule with a past start so the
        oldest due installment is paid and the next one is overdue
        (+15 SAR sample late fee).

        Args:
            total: Order total (random 200-3000 when omitted).
            payments: Number of monthly installments.

        Returns:
            Dictionary with schedule rows (due_date, amount, status, late_fee),
            paid_sum, remaining_sum and fees_total.

        Example:
        | ${plan}= | Generate BNPL Schedule |
        """
        from datetime import datetime as _dt
        amount = round(float(total), 2) if total is not None else round(random.uniform(200.0, 3000.0), 2)
        count = max(int(payments), 2)
        base = round(amount / count, 2)
        today = _dt.now().replace(hour=0, minute=0, second=0, microsecond=0)
        import calendar as _cal
        rows = []
        for i in range(count):
            # Start two months back so the book shows Paid, Overdue and Upcoming rows.
            total_months = today.year * 12 + (today.month - 1) + (i - 2)
            year, month0 = divmod(total_months, 12)
            month = month0 + 1
            due = _dt(year, month, min(today.day, _cal.monthrange(year, month)[1]))
            installment_amount = base if i < count - 1 else round(amount - base * (count - 1), 2)
            if i == 0:
                status, fee = "Paid", 0.0
            elif due < today:
                status, fee = "Overdue", self.BNPL_LATE_FEE
            else:
                status, fee = "Upcoming", 0.0
            rows.append({"installment": i + 1, "due_date": due.strftime("%Y-%m-%d"),
                         "amount": installment_amount, "status": status, "late_fee": fee})
        paid = round(sum(r["amount"] for r in rows if r["status"] == "Paid"), 2)
        remaining = round(sum(r["amount"] for r in rows if r["status"] != "Paid"), 2)
        fees = round(sum(r["late_fee"] for r in rows), 2)
        return {"total": amount, "payment_count": count, "schedule": rows,
                "paid_sum": paid, "remaining_sum": remaining, "fees_total": fees,
                "currency": "SAR"}

    @keyword("Inspect Return")
    def inspect_return(self, refund_amount, condition: str = None) -> dict:
        """
        Inspects a returned item (full/partial refund or rejection).

        Args:
            refund_amount: Requested refund.
            condition: Unopened, Opened or Damaged (random when omitted).

        Returns:
            Dictionary with outcome, refund_amount, restocking_fee and reason.

        Example:
        | ${insp}= | Inspect Return | 500 | condition=Opened |
        """
        conditions = ["Unopened", "Opened", "Damaged"]
        chosen = condition or random.choice(conditions)
        if chosen not in conditions:
            raise ValueError(f"Invalid condition '{condition}'.")
        amount = round(float(refund_amount), 2)
        if chosen == "Unopened":
            return {"outcome": "Accept - Full Refund", "refund_amount": amount,
                    "restocking_fee": 0.0, "reason": "Item resalable.", "currency": "SAR"}
        if chosen == "Opened":
            fee = round(amount * 0.15, 2)
            return {"outcome": "Accept - Partial Refund", "refund_amount": round(amount - fee, 2),
                    "restocking_fee": fee, "reason": "15% restocking fee applied.", "currency": "SAR"}
        return {"outcome": "Reject", "refund_amount": 0.0,
                "restocking_fee": 0.0, "reason": "Physical damage.", "currency": "SAR"}
