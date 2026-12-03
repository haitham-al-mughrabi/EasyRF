import random
import re
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class FinancialDataGenerator:
    """
    Robot Framework library for generating financial test data:
    amounts, prices, salaries, currency codes and discounts,
    with SAR-aware formatting.

    Stdlib only, no extra dependencies.

    Examples:
    | ${amount}= | Generate Amount | min=100 | max=5000 |
    | ${salary}= | Generate Salary |
    | ${price}= | Format Amount | 1299.5 | currency=SAR |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    CURRENCIES = [
        "SAR", "USD", "EUR", "AED", "KWD", "BHD", "QAR",
        "OMR", "JOD", "EGP", "USD", "GBP", "INR", "PKR", "PHP", "TRY",
    ]
    CURRENCY_SYMBOLS = {
        "SAR": "ر.س",
        "USD": "$",
        "EUR": "€",
        "GBP": "£",
        "AED": "د.إ",
        "KWD": "د.ك",
        "EGP": "ج.م",
    }

    @keyword("Generate Amount")
    def generate_amount(self, min_value=1, max_value=10000, decimals: int = 2) -> float:
        """
        Generates a random monetary amount.

        Args:
            min_value: Lower bound (inclusive).
            max_value: Upper bound (inclusive).
            decimals: Decimal places.

        Returns:
            Amount float.

        Example:
        | ${amount}= | Generate Amount | min_value=100 | max_value=5000 |
        """
        low, high = float(min_value), float(max_value)
        if low > high:
            low, high = high, low
        return round(random.uniform(low, high), int(decimals))

    @keyword("Generate Price")
    def generate_price(self, min_value=10, max_value=1000, decimals: int = 2,
                       psychological: bool = False) -> float:
        """
        Generates a random product price.

        Args:
            min_value: Lower bound.
            max_value: Upper bound.
            decimals: Decimal places.
            psychological: End the price with .99/.95 style endings.

        Returns:
            Price float.

        Example:
        | ${price}= | Generate Price | psychological=${True} |
        """
        price = self.generate_amount(min_value, max_value, decimals)
        if psychological:
            base = int(price)
            price = base + random.choice([0.99, 0.95, 0.90, 0.50])
            if price > float(max_value):
                price = float(max_value)
        return round(price, int(decimals))

    @keyword("Generate Salary")
    def generate_salary(self, min_value=5000, max_value=40000,
                        monthly: bool = True) -> int:
        """
        Generates a random salary figure (whole number, no halalas).

        Args:
            min_value: Lower bound.
            max_value: Upper bound.
            monthly: Monthly salary (False gives an annual figure
                derived from a random monthly base).

        Returns:
            Salary integer.

        Example:
        | ${salary}= | Generate Salary |
        """
        monthly_value = random.randint(int(min_value), int(max_value))
        return monthly_value if monthly else monthly_value * 12

    @keyword("Generate Currency Code")
    def generate_currency_code(self, gulf_only: bool = False) -> str:
        """
        Generates a random ISO currency code.

        Args:
            gulf_only: Restrict to Gulf currencies (SAR/AED/KWD/BHD/QAR/OMR).

        Returns:
            Currency code string.

        Example:
        | ${currency}= | Generate Currency Code | gulf_only=${True} |
        """
        if gulf_only:
            return random.choice(["SAR", "AED", "KWD", "BHD", "QAR", "OMR"])
        return random.choice(self.CURRENCIES)

    @keyword("Generate Discount Percentage")
    def generate_discount_percentage(self, min_value=5, max_value=50) -> int:
        """
        Generates a random discount percentage.

        Args:
            min_value: Lower bound.
            max_value: Upper bound.

        Returns:
            Discount integer.

        Example:
        | ${discount}= | Generate Discount Percentage |
        """
        return random.randint(int(min_value), int(max_value))

    @keyword("Format Amount")
    def format_amount(self, amount, currency: str = "SAR",
                      symbol: bool = False) -> str:
        """
        Formats an amount with thousands separators and currency.

        Args:
            amount: Numeric amount.
            currency: Currency code appended to the result.
            symbol: Use the currency symbol instead of the code
                (falls back to the code when unknown).

        Returns:
            Formatted string (e.g. ``1,299.50 SAR``).

        Example:
        | ${text}= | Format Amount | 1299.5 | currency=SAR |
        """
        formatted = f"{float(amount):,.2f}"
        suffix = self.CURRENCY_SYMBOLS.get(str(currency).upper(), str(currency)) if symbol else str(currency)
        return f"{formatted} {suffix}"

    @keyword("Generate Invoice Totals")
    def generate_invoice_totals(self, min_value=100, max_value=10000,
                                vat_rate: float = 15.0) -> dict:
        """
        Generates a consistent subtotal/VAT/total triple for invoice testing.

        Args:
            min_value: Subtotal lower bound.
            max_value: Subtotal upper bound.
            vat_rate: VAT percent applied.

        Returns:
            Dictionary with subtotal, vat_amount and total (rounded to 2 decimals).

        Example:
        | ${invoice}= | Generate Invoice Totals |
        """
        subtotal = self.generate_amount(min_value, max_value, decimals=2)
        vat_amount = round(subtotal * float(vat_rate) / 100.0, 2)
        return {
            "subtotal": subtotal,
            "vat_rate": float(vat_rate),
            "vat_amount": vat_amount,
            "total": round(subtotal + vat_amount, 2),
            "currency": "SAR",
        }

    @keyword("Generate Multiple Amounts")
    def generate_multiple_amounts(self, count=5, min_value=1,
                                  max_value=10000) -> List[float]:
        """
        Generates multiple random amounts.

        Args:
            count: How many amounts to generate.
            min_value: Lower bound.
            max_value: Upper bound.

        Returns:
            List of amount floats.

        Example:
        | @{amounts}= | Generate Multiple Amounts | count=10 |
        """
        return [self.generate_amount(min_value, max_value) for _ in range(int(count))]

    @keyword("Generate Installment Plan")
    def generate_installment_plan(self, total, payments: int = 4) -> dict:
        """
        Splits a total into equal installments (Tabby/Tamara style),
        fixing rounding on the last payment.

        Args:
            total: Total amount to split.
            payments: Number of installments.

        Returns:
            Dictionary with total, payment_count and installments list.
            Installments always sum back to the total.

        Example:
        | ${plan}= | Generate Installment Plan | total=1000 | payments=4 |
        """
        count = int(payments)
        if count < 1:
            raise ValueError("payments must be at least 1.")
        amount = round(float(total), 2)
        base = round(amount / count, 2)
        installments = [base] * (count - 1)
        installments.append(round(amount - sum(installments), 2))
        return {
            "total": amount,
            "payment_count": count,
            "installments": installments,
            "currency": "SAR",
        }

    @keyword("Generate Coupon Code")
    def generate_coupon_code(self, prefix: str = "SAVE", coupon_type: str = "percent") -> dict:
        """
        Generates a coupon/promo code dictionary.

        Args:
            prefix: Code prefix.
            coupon_type: ``percent`` (5-50%) or ``fixed`` (10-500 SAR off).

        Returns:
            Dictionary with code, type and value.

        Example:
        | ${coupon}= | Generate Coupon Code | prefix=SAVE | coupon_type=percent |
        """
        kind = str(coupon_type).strip().lower()
        if kind == "percent":
            value = random.randint(5, 50)
        elif kind == "fixed":
            value = random.randint(10, 500)
        else:
            raise ValueError(f"Unsupported coupon_type '{coupon_type}'. Use percent or fixed.")
        suffix = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=4))
        return {
            "code": f"{prefix}{value}-{suffix}",
            "type": kind,
            "value": value,
            "currency": "SAR" if kind == "fixed" else None,
        }

    @keyword("Generate Invoice Number")
    def generate_invoice_number(self, kind: str = "invoice") -> str:
        """
        Generates an invoice/credit-note number (INV-YYYY-XXXXXX).

        Args:
            kind: ``invoice`` or ``credit`` (CN- prefix).

        Returns:
            Document number string.

        Example:
        | ${inv}= | Generate Invoice Number |
        """
        from datetime import datetime
        normalized = str(kind).strip().lower()
        if normalized == "invoice":
            tag = "INV"
        elif normalized == "credit":
            tag = "CN"
        else:
            raise ValueError(f"Unsupported kind '{kind}'. Use invoice or credit.")
        year = datetime.now().year
        return f"{tag}-{year}-{''.join(random.choices('0123456789', k=6))}"

    @keyword("Generate Loan Offer")
    def generate_loan_offer(self, amount=None, annual_rate: float = None,
                            years: int = None) -> dict:
        """
        Generates a loan offer with amortized monthly payment
        (M = P*r / (1 - (1+r)^-n)).

        Args:
            amount: Principal (random 50k-1M SAR when omitted).
            annual_rate: Annual rate percent (random 3-9% when omitted).
            years: Term in years (random 1-7 for personal, 15-25 mortgage-style
                when omitted use 5).

        Returns:
            Dictionary with amount, annual_rate, years, months,
            monthly_payment, total_paid and total_interest.

        Example:
        | ${loan}= | Generate Loan Offer | amount=200000 | years=5 |
        """
        principal = round(float(amount), 2) if amount is not None else float(random.randint(50000, 1000000))
        rate = float(annual_rate) if annual_rate is not None else round(random.uniform(3.0, 9.0), 2)
        term_years = int(years) if years is not None else 5
        months = term_years * 12
        monthly_rate = rate / 12.0 / 100.0
        if monthly_rate > 0:
            payment = principal * monthly_rate / (1.0 - (1.0 + monthly_rate) ** -months)
        else:
            payment = principal / months
        payment = round(payment, 2)
        total_paid = round(payment * months, 2)
        return {
            "amount": principal,
            "annual_rate": rate,
            "years": term_years,
            "months": months,
            "monthly_payment": payment,
            "total_paid": total_paid,
            "total_interest": round(total_paid - principal, 2),
            "currency": "SAR",
        }

    @keyword("Generate Loan Schedule")
    def generate_loan_schedule(self, amount, annual_rate: float, years: int) -> dict:
        """
        Builds the month-by-month amortization schedule for a loan
        (payment split into principal/interest, balances reconcile).

        Args:
            amount: Principal.
            annual_rate: Annual rate percent.
            years: Term in years.

        Returns:
            Dictionary with monthly_payment and schedule rows
            (month, payment, principal, interest, balance).

        Example:
        | ${sched}= | Generate Loan Schedule | amount=120000 | annual_rate=5.5 | years=3 |
        """
        offer = self.generate_loan_offer(amount=amount, annual_rate=annual_rate, years=years)
        balance = offer["amount"]
        monthly_rate = offer["annual_rate"] / 12.0 / 100.0
        schedule = []
        for month in range(1, offer["months"] + 1):
            interest = round(balance * monthly_rate, 2)
            if month == offer["months"]:
                principal = round(balance, 2)
                payment = round(principal + interest, 2)
                balance = 0.0
            else:
                payment = offer["monthly_payment"]
                principal = round(payment - interest, 2)
                balance = round(balance - principal, 2)
            schedule.append({"month": month, "payment": payment, "principal": principal,
                             "interest": interest, "balance": balance})
        offer["schedule"] = schedule
        offer["total_interest"] = round(sum(r["interest"] for r in schedule), 2)
        return offer

    @keyword("Generate Gift Card")
    def generate_gift_card(self, balance=None) -> dict:
        """
        Generates a gift-card dictionary (16-digit number + 4-digit PIN).

        Numbers are format-plausible test values, not issued cards.

        Args:
            balance: Card balance (random 25-1000 SAR when omitted).

        Returns:
            Dictionary with number, pin, balance and currency.

        Example:
        | ${gift}= | Generate Gift Card |
        """
        return {
            "number": "".join(random.choices("0123456789", k=16)),
            "pin": "".join(random.choices("0123456789", k=4)),
            "balance": round(float(balance), 2) if balance is not None else round(random.uniform(25.0, 1000.0), 2),
            "currency": "SAR",
        }

    @keyword("Calculate Zakat")
    def calculate_zakat(self, zakatable_wealth) -> float:
        """
        Calculates Zakat at the standard 2.5% rate.

        Args:
            zakatable_wealth: Zakatable amount.

        Returns:
            Zakat amount float rounded to 2 decimals.

        Example:
        | ${zakat}= | Calculate Zakat | 100000 |
        """
        wealth = float(zakatable_wealth)
        if wealth < 0:
            raise ValueError("zakatable_wealth must not be negative.")
        return round(wealth * 0.025, 2)

    @keyword("Generate Budget")
    def generate_budget(self, monthly_income=None) -> dict:
        """
        Splits monthly income by the 50/30/20 rule (needs/wants/savings).

        Args:
            monthly_income: Income figure (random 8000-40000 when omitted).

        Returns:
            Dictionary with income, needs, wants, savings and currency —
            always reconciles to the income.

        Example:
        | ${budget}= | Generate Budget |
        """
        income = round(float(monthly_income), 2) if monthly_income is not None else float(random.randint(8000, 40000))
        needs = round(income * 0.50, 2)
        wants = round(income * 0.30, 2)
        savings = round(income - needs - wants, 2)
        return {"income": income, "needs": needs, "wants": wants,
                "savings": savings, "currency": "SAR"}

    @keyword("Split Bill")
    def split_bill(self, total, people: int = 2) -> dict:
        """
        Splits a bill evenly with rounding fixed on the last share.

        Args:
            total: Bill total.
            people: Number of shares.

        Returns:
            Dictionary with total, people and shares list summing back
            to the total.

        Example:
        | ${split}= | Split Bill | total=345.50 | people=3 |
        """
        count = max(int(people), 1)
        amount = round(float(total), 2)
        base = round(amount / count, 2)
        shares = [base] * (count - 1)
        shares.append(round(amount - sum(shares), 2))
        return {"total": amount, "people": count, "shares": shares,
                "currency": "SAR"}

    @keyword("Break Into Cash")
    def break_into_cash(self, amount) -> dict:
        """
        Breaks an amount into Saudi bills and coins (greedy, exact in halalas).

        Args:
            amount: Amount in SAR.

        Returns:
            Dictionary of denomination labels to counts, plus remainder (0).

        Example:
        | ${cash}= | Break Into Cash | 1375.75 |
        """
        remaining = int(round(float(amount) * 100.0))
        if remaining < 0:
            raise ValueError("amount must not be negative.")
        denoms = [(50000, "500 SAR"), (10000, "100 SAR"), (5000, "50 SAR"),
                  (1000, "10 SAR"), (500, "5 SAR"), (200, "2 SAR"),
                  (100, "1 SAR"), (50, "50 halala"), (25, "25 halala"),
                  (10, "10 halala"), (5, "5 halala"), (1, "1 halala")]
        breakdown = {}
        for value, label in denoms:
            count, remaining = divmod(remaining, value)
            if count:
                breakdown[label] = count
        return {"breakdown": breakdown, "remainder_halalas": remaining}

    @keyword("Calculate Down Payment")
    def calculate_down_payment(self, price, percent: float = 10.0) -> dict:
        """
        Splits a price into down payment and financed remainder.

        Args:
            price: Total price.
            percent: Down-payment percent.

        Returns:
            Dictionary with price, percent, down_payment and financed keys.

        Example:
        | ${dp}= | Calculate Down Payment | price=85000 | percent=10 |
        """
        total = round(float(price), 2)
        rate = float(percent)
        if not 0 <= rate <= 100:
            raise ValueError("percent must be between 0 and 100.")
        down = round(total * rate / 100.0, 2)
        return {"price": total, "percent": rate, "down_payment": down,
                "financed": round(total - down, 2), "currency": "SAR"}

    @keyword("Calculate Excise Tax")
    def calculate_excise_tax(self, price, category: str) -> dict:
        """
        Calculates Saudi excise tax (ZATCA headline schedule:
        tobacco/energy drinks 100%, sweetened drinks 50%).

        Args:
            price: Pre-tax price.
            category: ``tobacco``, ``energy_drink`` or ``sweetened_drink``.

        Returns:
            Dictionary with price, rate, tax and total keys.

        Example:
        | ${excise}= | Calculate Excise Tax | 100 | category=tobacco |
        """
        rates = {"tobacco": 100.0, "energy_drink": 100.0, "sweetened_drink": 50.0}
        key = str(category).strip().lower().replace(" ", "_").replace("-", "_")
        if key not in rates:
            raise ValueError(f"Unknown category '{category}'. Valid: {', '.join(sorted(rates.keys()))}.")
        base = round(float(price), 2)
        tax = round(base * rates[key] / 100.0, 2)
        return {"price": base, "category": key, "rate_percent": rates[key],
                "tax": tax, "total": round(base + tax, 2), "currency": "SAR"}

    @keyword("Calculate Markup")
    def calculate_markup(self, cost, percent: float) -> dict:
        """
        Applies a markup on cost (price = cost x (1 + percent/100)).

        Args:
            cost: Cost amount.
            percent: Markup percent.

        Returns:
            Dictionary with cost, percent and price keys.

        Example:
        | ${m}= | Calculate Markup | 80 | percent=25 |
        """
        base = round(float(cost), 2)
        price = round(base * (1.0 + float(percent) / 100.0), 2)
        return {"cost": base, "percent": float(percent), "price": price,
                "currency": "SAR"}

    @keyword("Calculate Margin")
    def calculate_margin(self, price, cost) -> dict:
        """
        Calculates margin on price ((price - cost) / price).

        Args:
            price: Selling price.
            cost: Cost amount.

        Returns:
            Dictionary with price, cost and margin_percent keys.

        Example:
        | ${m}= | Calculate Margin | 100 | 80 |
        """
        total = round(float(price), 2)
        base = round(float(cost), 2)
        if total == 0:
            raise ValueError("price must not be zero.")
        return {"price": total, "cost": base,
                "margin_percent": round((total - base) / total * 100.0, 2),
                "currency": "SAR"}

    @keyword("Extract VAT")
    def extract_vat(self, gross, rate: float = 15.0) -> dict:
        """
        Backs VAT out of a VAT-inclusive total (receipt testing).

        Args:
            gross: VAT-inclusive total.
            rate: VAT percent.

        Returns:
            Dictionary with gross, net and vat keys (net + vat == gross).

        Example:
        | ${v}= | Extract VAT | 115 |
        """
        total = round(float(gross), 2)
        divisor = 1.0 + float(rate) / 100.0
        net = round(total / divisor, 2)
        return {"gross": total, "rate_percent": float(rate),
                "net": net, "vat": round(total - net, 2), "currency": "SAR"}

    @staticmethod
    def _tlv(tag: int, value: str) -> bytes:
        """Encode one ZATCA TLV field (tag byte, length byte, UTF-8 value)."""
        raw = str(value).encode("utf-8")
        if len(raw) > 255:
            raise ValueError("ZATCA TLV values are limited to 255 bytes.")
        return bytes([int(tag), len(raw)]) + raw

    @keyword("Generate ZATCA QR Payload")
    def generate_zatca_qr_payload(self, seller_name: str, vat_number,
                                  timestamp: str, total_with_vat,
                                  vat_total) -> str:
        """
        Builds a ZATCA e-invoice QR payload: TLV fields
        (1 seller, 2 VAT number, 3 timestamp, 4 total, 5 VAT total),
        concatenated and base64-encoded per the published spec.

        Args:
            seller_name: Seller name.
            vat_number: 15-digit VAT registration number.
            timestamp: ISO-8601 timestamp string.
            total_with_vat: Invoice total including VAT.
            vat_total: VAT amount.

        Returns:
            Base64 QR payload string.

        Example:
        | ${qr}= | Generate ZATCA QR Payload | Acme | 300000000000003 | 2026-01-01T10:00:00Z | 115.00 | 15.00 |
        """
        import base64
        vat_digits = "".join(c for c in str(vat_number) if c.isdigit())
        if len(vat_digits) != 15:
            raise ValueError("vat_number must contain exactly 15 digits.")
        payload = b"".join([
            self._tlv(1, seller_name),
            self._tlv(2, vat_digits),
            self._tlv(3, str(timestamp).strip()),
            self._tlv(4, f"{round(float(total_with_vat), 2):.2f}"),
            self._tlv(5, f"{round(float(vat_total), 2):.2f}"),
        ])
        return base64.b64encode(payload).decode("ascii")

    @keyword("Decode ZATCA QR Payload")
    def decode_zatca_qr_payload(self, payload: str) -> dict:
        """
        Decodes a ZATCA e-invoice QR payload back into its TLV fields.

        Args:
            payload: Base64 QR payload string.

        Returns:
            Dictionary with seller_name, vat_number, timestamp,
            total_with_vat and vat_total keys.

        Example:
        | ${data}= | Decode ZATCA QR Payload | ${qr} |
        """
        import base64
        try:
            raw = base64.b64decode(str(payload).strip(), validate=True)
        except Exception as exc:
            raise ValueError("payload is not valid base64.") from exc
        fields = {}
        pos = 0
        names = {1: "seller_name", 2: "vat_number", 3: "timestamp",
                 4: "total_with_vat", 5: "vat_total"}
        while pos + 2 <= len(raw):
            tag, length = raw[pos], raw[pos + 1]
            value = raw[pos + 2:pos + 2 + length]
            if len(value) != length or tag not in names:
                raise ValueError("Malformed ZATCA TLV payload.")
            fields[names[tag]] = value.decode("utf-8")
            pos += 2 + length
        if pos != len(raw) or set(fields) != set(names.values()):
            raise ValueError("Incomplete ZATCA TLV payload (need tags 1-5).")
        return fields

    # ISO 4217 minor units (digits after the decimal point).
    CURRENCY_DECIMALS = {
        "SAR": 2, "USD": 2, "EUR": 2, "GBP": 2, "AED": 2, "QAR": 2,
        "EGP": 2, "PKR": 2, "INR": 2, "PHP": 2, "TRY": 2,
        "KWD": 3, "BHD": 3, "OMR": 3, "JOD": 3, "JPY": 0,
    }

    @keyword("Get Currency Decimals")
    def get_currency_decimals(self, currency: str) -> int:
        """
        Returns the ISO 4217 minor-unit digits for a currency.

        Args:
            currency: ISO currency code (e.g. SAR, KWD, JPY).

        Returns:
            Number of decimal places.

        Example:
        | ${digits}= | Get Currency Decimals | KWD |
        """
        code = str(currency).strip().upper()
        if code not in self.CURRENCY_DECIMALS:
            raise ValueError(f"Unsupported currency '{currency}'. Valid: {', '.join(sorted(self.CURRENCY_DECIMALS.keys()))}.")
        return self.CURRENCY_DECIMALS[code]

    CURRENCY_NUMERIC = {
        "SAR": 682, "AED": 784, "KWD": 414, "BHD": 48, "QAR": 634,
        "OMR": 512, "JOD": 400, "EGP": 818, "USD": 840, "EUR": 978,
        "GBP": 826, "JPY": 392, "INR": 356, "PKR": 586, "PHP": 608,
    }

    @keyword("Get Currency Numeric Code")
    def get_currency_numeric_code(self, currency: str) -> int:
        """
        Returns the ISO 4217 numeric code for a currency
        (e.g. SAR 682, USD 840, KWD 414).

        Args:
            currency: ISO currency code.

        Returns:
            Numeric code integer.

        Example:
        | ${num}= | Get Currency Numeric Code | SAR |
        """
        code = str(currency).strip().upper()
        if code not in self.CURRENCY_NUMERIC:
            raise ValueError(f"Unsupported currency '{currency}'. Valid: {', '.join(sorted(self.CURRENCY_NUMERIC.keys()))}.")
        return self.CURRENCY_NUMERIC[code]

    @keyword("Generate EPC QR Payload")
    def generate_epc_qr_payload(self, beneficiary: str, iban: str, amount,
                                bic: str = "", purpose: str = "",
                                reference: str = "", message: str = "") -> str:
        """
        Builds a European Payments Council QR payload (EPC069-12:
        BCD/002/1/SCT + BIC + beneficiary + IBAN + EUR amount +
        purpose/reference/message lines). Supply a valid IBAN
        (see ``Validate IBAN``); only structure is checked here.

        Args:
            beneficiary: Beneficiary name (1-70 chars).
            iban: IBAN without spaces (15-34 alphanumerics).
            amount: Amount 0.01-999999999.99 (rendered EUR with 2 decimals).
            bic: BIC 8/11 alphanumerics (empty when unused).
            purpose: 4-char purpose code (empty when unused).
            reference: RF creditor reference, max 25 chars (empty when unused).
            message: Unstructured message, max 140 chars (empty when unused).

        Returns:
            Newline-joined EPC payload string.

        Example:
        | ${epc}= | Generate EPC QR Payload | ACME Ltd | DE89370400440532013000 | 12.50 |
        """
        name = str(beneficiary).strip()
        clean_iban = re.sub(r"\s+", "", str(iban).strip().upper())
        code = str(bic).strip().upper()
        if not 1 <= len(name) <= 70:
            raise ValueError("beneficiary must be 1-70 characters.")
        if not 15 <= len(clean_iban) <= 34 or not clean_iban.isalnum():
            raise ValueError("iban must be 15-34 alphanumerics (spaces allowed, stripped).")
        if code and (len(code) not in (8, 11) or not code.isalnum()):
            raise ValueError("bic must be 8 or 11 alphanumerics when given.")
        value = round(float(amount), 2)
        if not 0.01 <= value <= 999999999.99:
            raise ValueError("amount must be 0.01-999999999.99.")
        if purpose and len(str(purpose).strip()) != 4:
            raise ValueError("purpose must be empty or exactly 4 characters.")
        if len(str(reference)) > 25:
            raise ValueError("reference must be at most 25 characters.")
        if len(str(message)) > 140:
            raise ValueError("message must be at most 140 characters.")
        lines = ["BCD", "002", "1", "SCT", code, name, clean_iban,
                 f"EUR{value:.2f}", str(purpose).strip(), str(reference).strip(),
                 str(message).strip()]
        if lines[9] and lines[10]:
            raise ValueError("reference and message are mutually exclusive (EPC069-12).")
        return "\n".join(lines)

    @keyword("Parse EPC QR Payload")
    def parse_epc_qr_payload(self, payload: str) -> dict:
        """
        Parses a European Payments Council QR payload into its fields,
        checking the header (BCD/002/1/SCT) and amount format.

        Args:
            payload: EPC payload string to parse.

        Returns:
            Dictionary with version, bic, beneficiary, iban, currency,
            amount, purpose, reference and message keys.

        Example:
        | ${epc}= | Parse EPC QR Payload | ${payload} |
        """
        lines = str(payload).split("\n")
        if len(lines) == 12 and lines[-1] == "":
            lines = lines[:-1]  # tolerate a single trailing newline
        if len(lines) != 11 or lines[0] != "BCD" or lines[1] != "002" \
                or lines[2] != "1" or lines[3] != "SCT":
            raise ValueError("Not an EPC QR payload (need BCD/002/1/SCT header, 11 lines).")
        bic, name, clean_iban, amount_field = lines[4], lines[5], lines[6], lines[7]
        if not re.fullmatch(r"EUR\d+\.\d{2}", amount_field):
            raise ValueError(f"Invalid EPC amount '{amount_field}'. Use EUR with 2 decimals.")
        return {"service": lines[0], "version": lines[1], "charset": lines[2],
                "bic": bic, "beneficiary": name, "iban": clean_iban,
                "currency": "EUR", "amount": float(amount_field[3:]),
                "purpose": lines[8], "reference": lines[9], "message": lines[10]}

    _ONES = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
             "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
             "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"]
    _TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy",
             "Eighty", "Ninety"]

    @classmethod
    def _words_under_thousand(cls, number: int) -> str:
        """English words for 0-999."""
        if number < 20:
            return cls._ONES[number]
        if number < 100:
            return cls._TENS[number // 10] + (("-" + cls._ONES[number % 10]) if number % 10 else "")
        rest = number % 100
        return cls._ONES[number // 100] + " Hundred" + ((" " + cls._words_under_thousand(rest)) if rest else "")

    @classmethod
    def _words_integer(cls, number: int) -> str:
        """English words for 0..999,999,999,999."""
        if number == 0:
            return "Zero"
        parts = []
        for scale, name in ((10 ** 9, "Billion"), (10 ** 6, "Million"), (10 ** 3, "Thousand")):
            if number >= scale:
                parts.append(cls._words_under_thousand(number // scale) + f" {name}")
                number %= scale
        if number:
            parts.append(cls._words_under_thousand(number))
        return " ".join(parts)

    @keyword("Amount In Words")
    def amount_in_words(self, amount, currency: str = "SAR") -> str:
        """
        Spells out an amount check-style (``X and NN/100 CUR``).

        Args:
            amount: Non-negative numeric amount.
            currency: Currency code appended to the text.

        Returns:
            Words string (e.g. ``One Thousand One Hundred and 50/100 SAR``).

        Example:
        | ${text}= | Amount In Words | 1100.50 |
        """
        value = round(float(amount), 2)
        if value < 0:
            raise ValueError("amount must not be negative.")
        whole = int(value)
        cents = int(round((value - whole) * 100))
        text = f"{self._words_integer(whole)} and {cents:02d}/100"
        suffix = str(currency).strip().upper()
        return f"{text} {suffix}" if suffix else text

    @keyword("Generate Micro Deposits")
    def generate_micro_deposits(self, count: int = 2) -> list:
        """
        Generates Plaid-style micro-deposit amounts for bank-account
        verification (each 0.01-0.99 SAR).

        Args:
            count: Number of deposits (default 2).

        Returns:
            List of amount floats.

        Example:
        | @{deposits}= | Generate Micro Deposits |
        """
        return [round(random.uniform(0.01, 0.99), 2) for _ in range(max(int(count), 1))]

    @keyword("Validate Micro Deposits")
    def validate_micro_deposits(self, expected, provided) -> bool:
        """
        Compares expected vs user-entered micro-deposit amounts
        (order-insensitive exact cent match).

        Args:
            expected: List of expected amounts.
            provided: List of entered amounts.

        Returns:
            True if multisets match exactly, False otherwise.

        Example:
        | ${ok}= | Validate Micro Deposits | ${expected} | ${entered} |
        """
        try:
            exp = sorted(round(float(x), 2) for x in list(expected))
            got = sorted(round(float(x), 2) for x in list(provided))
        except (TypeError, ValueError):
            return False
        return exp == got and len(exp) > 0

    @keyword("Calculate VAT")
    def calculate_vat(self, net, rate: float = 15.0) -> dict:
        """
        Adds VAT to a net amount (forward direction; pairs with
        ``Extract VAT`` which backs VAT out of a gross total).

        Args:
            net: Net amount before VAT.
            rate: VAT percent (default 15.0).

        Returns:
            Dictionary with net, rate_percent, vat and gross keys
            (net + vat == gross).

        Example:
        | ${v}= | Calculate VAT | 100 |
        """
        base = round(float(net), 2)
        percent = float(rate)
        if base < 0 or percent < 0:
            raise ValueError("net and rate must not be negative.")
        tax = round(base * percent / 100.0, 2)
        return {"net": base, "rate_percent": percent, "vat": tax,
                "gross": round(base + tax, 2), "currency": "SAR"}

    @keyword("Calculate Compound Interest")
    def calculate_compound_interest(self, principal, annual_rate_percent,
                                    years, compounds_per_year: int = 12) -> dict:
        """
        Compounds a principal (A = P x (1 + r/n)^(n x t)).

        Args:
            principal: Starting amount.
            annual_rate_percent: Nominal annual rate percent.
            years: Number of years.
            compounds_per_year: Compounding frequency (default 12).

        Returns:
            Dictionary with principal, amount and interest keys.

        Example:
        | ${c}= | Calculate Compound Interest | 1000 | 5 | 1 |
        """
        amount_p = round(float(principal), 2)
        rate = float(annual_rate_percent) / 100.0
        term = float(years)
        frequency = int(compounds_per_year)
        if amount_p < 0 or rate < 0 or term < 0 or frequency < 1:
            raise ValueError("principal/rate/years must be >= 0 and compounds_per_year >= 1.")
        total = round(amount_p * (1 + rate / frequency) ** (frequency * term), 2)
        return {"principal": amount_p, "annual_rate_percent": float(annual_rate_percent),
                "years": term, "compounds_per_year": frequency,
                "amount": total, "interest": round(total - amount_p, 2),
                "currency": "SAR"}

    @keyword("Generate Credit Score")
    def generate_credit_score(self, min_score: int = 300, max_score: int = 850) -> dict:
        """
        Generates a FICO-range credit score (300-850) with its band.

        Args:
            min_score: Score floor (default 300).
            max_score: Score ceiling (default 850).

        Returns:
            Dictionary with score and band keys.

        Example:
        | ${credit}= | Generate Credit Score |
        """
        low, high = int(min_score), int(max_score)
        if not 300 <= low <= high <= 850:
            raise ValueError("scores must satisfy 300 <= min <= max <= 850.")
        score = random.randint(low, high)
        return {"score": score, "band": self.get_credit_band(score)["band"]}

    @keyword("Get Credit Band")
    def get_credit_band(self, score) -> dict:
        """
        Bands a FICO credit score (Poor <580, Fair 580-669,
        Good 670-739, Very Good 740-799, Exceptional 800+).

        Args:
            score: Credit score 300-850.

        Returns:
            Dictionary with score and band keys.

        Example:
        | ${band}= | Get Credit Band | 720 |
        """
        value = int(score)
        if not 300 <= value <= 850:
            raise ValueError("score must be 300-850.")
        if value < 580:
            band = "Poor"
        elif value < 670:
            band = "Fair"
        elif value < 740:
            band = "Good"
        elif value < 800:
            band = "Very Good"
        else:
            band = "Exceptional"
        return {"score": value, "band": band}

    @keyword("Calculate Depreciation")
    def calculate_depreciation(self, cost, salvage, life_years, method: str = "straight-line") -> dict:
        """
        Depreciates an asset: straight-line (equal annual charge) or
        double-declining-balance schedule ending at salvage value.

        Args:
            cost: Initial asset cost.
            salvage: Residual value at end of life.
            life_years: Useful life in whole years (>= 1).
            method: ``straight-line`` (default) or ``double-declining``.

        Returns:
            Dictionary with method, annual charge (straight-line) or
            yearly schedule (double-declining) keys.

        Example:
        | ${dep}= | Calculate Depreciation | 10000 | 1000 | 9 |
        """
        asset_cost = round(float(cost), 2)
        residual = round(float(salvage), 2)
        life = int(life_years)
        kind = str(method).strip().lower()
        if asset_cost < 0 or residual < 0 or residual > asset_cost or life < 1:
            raise ValueError("Require 0 <= salvage <= cost and life_years >= 1.")
        if kind == "straight-line":
            annual = round((asset_cost - residual) / life, 2)
            return {"method": kind, "cost": asset_cost, "salvage": residual,
                    "life_years": life, "annual_depreciation": annual, "currency": "SAR"}
        if kind == "double-declining":
            rate = 2.0 / life
            book, schedule = asset_cost, []
            for year in range(1, life + 1):
                charge = book * rate if year < life else book - residual
                charge = round(min(charge, book - residual), 2)
                book = round(book - charge, 2)
                schedule.append({"year": year, "depreciation": charge, "book_value": book})
            return {"method": kind, "cost": asset_cost, "salvage": residual,
                    "life_years": life, "rate": round(rate, 6), "schedule": schedule,
                    "currency": "SAR"}
        raise ValueError("method must be 'straight-line' or 'double-declining'.")

    @keyword("Calculate Zakat On Gold")
    def calculate_zakat_on_gold(self, grams, price_per_gram) -> dict:
        """
        Zakat on gold (nisab 85 g: below nisab no zakat is due,
        otherwise 2.5% of market value).

        Args:
            grams: Gold weight in grams.
            price_per_gram: Market price per gram.

        Returns:
            Dictionary with grams, nisab_met, zakatable and zakat keys.

        Example:
        | ${z}= | Calculate Zakat On Gold | 100 | 300 |
        """
        weight, price = float(grams), float(price_per_gram)
        if weight < 0 or price < 0:
            raise ValueError("grams and price_per_gram must not be negative.")
        if weight < 85.0:
            return {"grams": weight, "price_per_gram": round(price, 2),
                    "nisab_met": False, "zakatable": 0.0, "zakat": 0.0,
                    "currency": "SAR"}
        zakatable = round(weight * price, 2)
        return {"grams": weight, "price_per_gram": round(price, 2),
                "nisab_met": True, "zakatable": zakatable,
                "zakat": round(zakatable * 0.025, 2), "currency": "SAR"}

    @keyword("Calculate Break Even")
    def calculate_break_even(self, fixed_costs, price_per_unit,
                             variable_cost_per_unit) -> dict:
        """
        Break-even units (fixed costs / (price - variable cost));
        unit margin must be positive.

        Args:
            fixed_costs: Total fixed costs.
            price_per_unit: Selling price per unit.
            variable_cost_per_unit: Variable cost per unit.

        Returns:
            Dictionary with units, margin and break_even_revenue keys.

        Example:
        | ${be}= | Calculate Break Even | 10000 | 50 | 30 |
        """
        fixed = round(float(fixed_costs), 2)
        price = round(float(price_per_unit), 2)
        variable = round(float(variable_cost_per_unit), 2)
        if fixed < 0 or price < 0 or variable < 0:
            raise ValueError("costs and price must not be negative.")
        margin = round(price - variable, 2)
        if margin <= 0:
            raise ValueError("price must exceed variable cost per unit.")
        import math as _math
        units = _math.ceil(fixed / margin)
        return {"fixed_costs": fixed, "price_per_unit": price,
                "variable_cost_per_unit": variable, "unit_margin": margin,
                "break_even_units": units,
                "break_even_revenue": round(units * price, 2),
                "currency": "SAR"}

    @keyword("Calculate NPV")
    def calculate_npv(self, initial_cost, cash_flows, discount_rate_percent) -> dict:
        """
        Net present value (discounted cash flows minus initial cost;
        positive means the project earns above the discount rate).

        Args:
            initial_cost: Upfront cost C0.
            cash_flows: List of per-period inflows.
            discount_rate_percent: Discount rate per period.

        Returns:
            Dictionary with npv, present_value and profitable keys.

        Example:
        | ${npv}= | Calculate NPV | 200 | 100,100,100 | 10 |
        """
        cost = round(float(initial_cost), 2)
        rate = float(discount_rate_percent) / 100.0
        flows = [float(x) for x in (cash_flows.split(",") if isinstance(cash_flows, str) else list(cash_flows))]
        if cost < 0 or rate < 0 or not flows or any(v < 0 for v in flows):
            raise ValueError("Require cost/rate >= 0 and at least one non-negative cash flow.")
        present = round(sum(v / (1 + rate) ** t for t, v in enumerate(flows, start=1)), 2)
        net = round(present - cost, 2)
        return {"initial_cost": cost, "cash_flows": flows,
                "discount_rate_percent": float(discount_rate_percent),
                "present_value": present, "npv": net,
                "profitable": net > 0, "currency": "SAR"}
