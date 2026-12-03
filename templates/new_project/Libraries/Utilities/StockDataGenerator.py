import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class StockDataGenerator:
    """
    Robot Framework library for Saudi stock (Tadawul) test data:
    tickers from a curated list of real listings, random quotes and
    reconciled portfolios.

    Prices are random test values, NOT live market data.

    Examples:
    | ${quote}= | Generate Stock Quote | ticker=2222 |
    | ${portfolio}= | Generate Portfolio |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # Sample of real Tadawul listings (ticker -> company).
    LISTINGS = {
        "2222": "Saudi Aramco",
        "1120": "Al Rajhi Bank",
        "1180": "Saudi National Bank",
        "7010": "stc Group",
        "2010": "SABIC",
        "1150": "Alinma Bank",
        "1010": "Riyad Bank",
        "1020": "Bank Aljazira",
        "1060": "Arab National Bank",
        "1050": "Banque Saudi Fransi",
        "1140": "Bank Albilad",
        "1211": "Maaden",
        "2380": "Petro Rabigh",
        "4001": "Al Othaim Markets",
    }

    @keyword("Generate Ticker")
    def generate_ticker(self) -> dict:
        """
        Generates a random Tadawul ticker dictionary.

        Returns:
            Dictionary with ticker and company keys.

        Example:
        | ${t}= | Generate Ticker |
        """
        ticker = random.choice(list(self.LISTINGS.keys()))
        return {"ticker": ticker, "company": self.LISTINGS[ticker]}

    @keyword("Get Company By Ticker")
    def get_company_by_ticker(self, ticker) -> str:
        """
        Returns the company name for a listed ticker.

        Args:
            ticker: 4-digit ticker string.

        Returns:
            Company name.

        Example:
        | ${name}= | Get Company By Ticker | 2222 |
        """
        code = str(ticker).strip()
        if code not in self.LISTINGS:
            raise ValueError(f"Unknown ticker '{ticker}'.")
        return self.LISTINGS[code]

    @keyword("Generate Stock Quote")
    def generate_stock_quote(self, ticker: str = None) -> dict:
        """
        Generates a random stock quote (test values, not market data).

        Args:
            ticker: Ticker code (random listing when omitted).

        Returns:
            Dictionary with ticker, company, price, change_percent,
            change_amount and volume.

        Example:
        | ${quote}= | Generate Stock Quote | ticker=2222 |
        """
        code = str(ticker).strip() if ticker is not None else random.choice(list(self.LISTINGS.keys()))
        if code not in self.LISTINGS:
            raise ValueError(f"Unknown ticker '{ticker}'.")
        price = round(random.uniform(10.0, 400.0), 2)
        change_percent = round(random.uniform(-5.0, 5.0), 2)
        return {
            "ticker": code,
            "company": self.LISTINGS[code],
            "price": price,
            "change_percent": change_percent,
            "change_amount": round(price * change_percent / 100.0, 2),
            "volume": random.randint(10000, 5000000),
            "currency": "SAR",
        }

    @keyword("Generate Portfolio")
    def generate_portfolio(self, holdings_count: int = 3) -> dict:
        """
        Generates a portfolio whose total reconciles with live quotes
        (total = sum of shares x quote price).

        Args:
            holdings_count: Number of distinct holdings.

        Returns:
            Dictionary with holdings (ticker, company, shares, avg_price,
            quote_price, market_value) and total_value.

        Example:
        | ${portfolio}= | Generate Portfolio |
        """
        tickers = random.sample(list(self.LISTINGS.keys()), min(int(holdings_count), len(self.LISTINGS)))
        holdings = []
        for code in tickers:
            quote = self.generate_stock_quote(ticker=code)
            shares = random.randint(10, 1000)
            holdings.append({
                "ticker": code,
                "company": quote["company"],
                "shares": shares,
                "avg_price": round(quote["price"] * random.uniform(0.8, 1.2), 2),
                "quote_price": quote["price"],
                "market_value": round(shares * quote["price"], 2),
            })
        return {
            "holdings": holdings,
            "total_value": round(sum(h["market_value"] for h in holdings), 2),
            "currency": "SAR",
        }

    @keyword("Get Listed Tickers")
    def get_listed_tickers(self) -> List[str]:
        """
        Returns the sample Tadawul tickers in this library.

        Returns:
            List of ticker strings.

        Example:
        | @{tickers}= | Get Listed Tickers |
        """
        return sorted(self.LISTINGS.keys())

    @keyword("Generate Dividend")
    def generate_dividend(self, ticker: str = None) -> dict:
        """
        Generates a dividend announcement with reconciled yield
        (yield = annual per-share payout / quote price).

        Args:
            ticker: Ticker code (random listing when omitted).

        Returns:
            Dictionary with ticker, company, per_share, pay_date and
            dividend_yield_percent.

        Example:
        | ${div}= | Generate Dividend | ticker=2222 |
        """
        from datetime import datetime, timedelta
        quote = self.generate_stock_quote(ticker=ticker)
        per_share = round(random.uniform(0.5, 8.0), 2)
        pay_date = (datetime.now() + timedelta(days=random.randint(30, 180))).strftime("%Y-%m-%d")
        return {
            "ticker": quote["ticker"],
            "company": quote["company"],
            "per_share": per_share,
            "pay_date": pay_date,
            "currency": "SAR",
            "dividend_yield_percent": round(per_share / quote["price"] * 100.0, 2),
        }

    @keyword("Apply Stock Split")
    def apply_stock_split(self, ticker: str, shares, price=None, ratio: str = "2:1") -> dict:
        """
        Applies a stock split (totals reconcile within rounding).

        Args:
            ticker: Ticker code.
            shares: Pre-split share count.
            price: Pre-split price (fresh quote when omitted).
            ratio: Split ratio (e.g. ``2:1``, ``3:2``, ``4:1``).

        Returns:
            Dictionary with ticker, ratio, old/new shares, old/new price
            and unchanged total_value.

        Example:
        | ${split}= | Apply Stock Split | 2222 | 100 | ratio=2:1 |
        """
        try:
            num, den = (int(part) for part in str(ratio).split(":"))
        except ValueError as exc:
            raise ValueError("ratio must look like '2:1'.") from exc
        if num <= 0 or den <= 0:
            raise ValueError("ratio parts must be positive.")
        old_shares = float(shares)
        old_price = round(float(price), 2) if price is not None else self.generate_stock_quote(ticker=ticker)["price"]
        new_shares = round(old_shares * num / den, 4)
        new_price = round(old_price * den / num, 2)
        return {
            "ticker": ticker,
            "ratio": f"{num}:{den}",
            "old_shares": old_shares,
            "old_price": old_price,
            "new_shares": new_shares,
            "new_price": new_price,
            "total_value": round(old_shares * old_price, 2),
            "new_total_value": round(new_shares * new_price, 2),
            "currency": "SAR",
        }

    @keyword("Is Market Open")
    def is_market_open(self) -> dict:
        """
        Reports Tadawul status (Sunday-Thursday, 10:00-15:00 Asia/Riyadh).

        Returns:
            Dictionary with open (bool), weekday, local_time and reason keys.

        Example:
        | ${mkt}= | Is Market Open |
        """
        from datetime import datetime as _dt
        try:
            from zoneinfo import ZoneInfo
            now = _dt.now(ZoneInfo("Asia/Riyadh"))
        except Exception as exc:
            raise RuntimeError("Asia/Riyadh timezone is unavailable (missing tzdata?).") from exc
        trading_day = now.weekday() in (6, 0, 1, 2, 3)
        trading_hours = 10 <= now.hour < 15 or (now.hour == 15 and now.minute == 0 and now.second == 0)
        is_open = trading_day and trading_hours
        if not trading_day:
            reason = "Weekend (Friday-Saturday)"
        elif not trading_hours:
            reason = "Outside 10:00-15:00 trading hours"
        else:
            reason = "Trading session"
        return {"open": is_open, "weekday": now.strftime("%A"),
                "local_time": now.strftime("%H:%M"), "reason": reason}

    @keyword("Get Saudi Public Holidays")
    def get_saudi_public_holidays(self, year: int) -> list:
        """
        Lists core Saudi public holidays for a Gregorian year: fixed
        Founding Day (Feb 22) and National Day (Sep 23), plus Eid al-Fitr
        (1 Shawwal), Arafat Day (9 Dhul-Hijjah) and Eid al-Adha
        (10 Dhul-Hijjah) computed via the Umm al-Qura calendar.
        Multi-day public-sector observances vary and are not expanded.

        Args:
            year: Gregorian year.

        Returns:
            List of dicts with date (YYYY-MM-DD), name_en, name_ar and
            kind (fixed/lunar) keys, sorted by date.

        Example:
        | @{holidays}= | Get Saudi Public Holidays | 2026 |
        """
        from Libraries.Utilities.HijriDateGenerator import HijriDateGenerator
        target = int(year)
        converter = HijriDateGenerator()
        days = [
            {"date": f"{target:04d}-02-22", "name_en": "Founding Day",
             "name_ar": "يوم التأسيس", "kind": "fixed"},
            {"date": f"{target:04d}-09-23", "name_en": "Saudi National Day",
             "name_ar": "اليوم الوطني السعودي", "kind": "fixed"},
        ]
        for hijri_year in (target - 579, target - 578):
            try:
                eid_fitr = converter.convert_hijri_to_gregorian(hijri_year, 10, 1)
                arafat = converter.convert_hijri_to_gregorian(hijri_year, 12, 9)
                eid_adha = converter.convert_hijri_to_gregorian(hijri_year, 12, 10)
            except ValueError:
                continue
            for date_value, en_name, ar_name in (
                    (eid_fitr, "Eid al-Fitr", "عيد الفطر"),
                    (arafat, "Arafat Day", "يوم عرفة"),
                    (eid_adha, "Eid al-Adha", "عيد الأضحى")):
                if date_value.startswith(f"{target:04d}-"):
                    days.append({"date": date_value, "name_en": en_name,
                                 "name_ar": ar_name, "kind": "lunar"})
        days.sort(key=lambda entry: entry["date"])
        return days

    @keyword("Is Trading Day")
    def is_trading_day(self, date_str: str) -> dict:
        """
        Checks whether a date is a Saudi trading day: Sunday-Thursday and
        not a core public holiday (Founding Day, National Day, Eid al-Fitr,
        Arafat Day, Eid al-Adha).

        Args:
            date_str: Date YYYY-MM-DD.

        Returns:
            Dictionary with tradable (bool) and reason keys.

        Example:
        | ${day}= | Is Trading Day | 2026-01-04 |
        """
        from datetime import datetime as _dt
        try:
            day = _dt.strptime(str(date_str).strip(), "%Y-%m-%d").date()
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for date.") from exc
        if day.weekday() in (4, 5):
            return {"tradable": False, "reason": "Weekend (Friday/Saturday)"}
        holidays = {entry["date"] for entry in self.get_saudi_public_holidays(day.year)}
        if day.isoformat() in holidays:
            return {"tradable": False, "reason": "Public holiday"}
        return {"tradable": True, "reason": "Trading day"}

    @staticmethod
    def _isin_check_digit(base: str) -> str:
        """ISO 6166 check digit: textbook Luhn over the expanded alphanumerics."""
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in base.upper())
        total = 0
        for i, digit in enumerate(reversed(numeric)):
            value = int(digit)
            if i % 2 == 0:
                value *= 2
                if value > 9:
                    value -= 9
            total += value
        return str((10 - (total % 10)) % 10)

    @keyword("Generate ISIN")
    def generate_isin(self, country: str = "SA") -> str:
        """
        Generates a 12-character ISIN (country + 9-char NSIN + check digit).
        The check digit is computed directly with the Luhn formula over the
        expanded number, so generated values always validate by construction.

        Args:
            country: 2-letter country code (default SA).

        Returns:
            ISIN string (format-valid test value, not a registered issue).

        Example:
        | ${isin}= | Generate ISIN |
        """
        code = str(country).strip().upper()
        if len(code) != 2 or not code.isalpha():
            raise ValueError("country must be a 2-letter code.")
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        body = code + "".join(random.choices(alphabet, k=9))
        return body + self._isin_check_digit(body)

    @keyword("Validate ISIN")
    def validate_isin(self, isin) -> bool:
        """
        Validates ISIN structure (12 alphanumerics) and Luhn checksum
        over the expanded number.

        Args:
            isin: ISIN string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ISIN | ${isin} |
        """
        text = str(isin).strip().upper().replace(" ", "").replace("-", "")
        if len(text) != 12 or not text[:2].isalpha() or not text[2:].isalnum():
            return False
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in text)
        total = 0
        for i, digit in enumerate(reversed(numeric)):
            value = int(digit)
            if i % 2 == 1:
                value *= 2
                if value > 9:
                    value -= 9
            total += value
        return total % 10 == 0

    @keyword("Generate OCC Option Symbol")
    def generate_occ_option_symbol(self, root: str = None, option_type: str = None) -> str:
        """
        Generates a 21-character OCC option symbol: 6-char root
        (space-padded), YYMMDD expiry, C/P type, 8-digit strike
        (price x 1000, zero-padded), e.g. ``AAPL  240119C00150000``.

        Args:
            root: Underlying symbol, up to 6 alphanumerics
                (random real ticker when omitted).
            option_type: ``C`` for call or ``P`` for put (random when omitted).

        Returns:
            21-character OCC option symbol.

        Example:
        | ${sym}= | Generate OCC Option Symbol | root=AAPL |
        """
        from datetime import datetime as _dt, timedelta as _td
        base = (str(root).strip().upper() if root else random.choice(list(self.LISTINGS.keys())))[:6]
        if not base.isalnum():
            raise ValueError("root must be alphanumeric, max 6 characters.")
        root_field = base.ljust(6)
        expiry = _dt.now() + _td(days=random.randint(30, 730))
        kind = str(option_type).strip().upper() if option_type else random.choice(["C", "P"])
        if kind not in ("C", "P"):
            raise ValueError("option_type must be 'C' or 'P'.")
        strike = round(random.uniform(20.0, 1000.0), 3)
        return f"{root_field}{expiry.strftime('%y%m%d')}{kind}{int(round(strike * 1000)):08d}"

    @keyword("Parse OCC Option Symbol")
    def parse_occ_option_symbol(self, symbol: str) -> dict:
        """
        Parses a 21-character OCC option symbol into its components.

        Args:
            symbol: OCC option symbol string.

        Returns:
            Dictionary with root, expiry_date (YYYY-MM-DD), option_type
            (Call/Put), strike (float), is_call and is_put keys.

        Example:
        | ${opt}= | Parse OCC Option Symbol | AAPL  240119C00150000 |
        """
        from datetime import datetime as _dt
        text = str(symbol)
        if len(text) != 21:
            raise ValueError("OCC option symbol must be exactly 21 characters.")
        root, date_part, kind, strike_part = text[0:6].strip(), text[6:12], text[12], text[13:21]
        if not root.isalnum():
            raise ValueError("Invalid root symbol field.")
        try:
            expiry = _dt.strptime(date_part, "%y%m%d")
        except ValueError as exc:
            raise ValueError(f"Invalid expiry segment '{date_part}'. Expected YYMMDD.") from exc
        if kind not in ("C", "P"):
            raise ValueError("Option type must be 'C' or 'P'.")
        if not strike_part.isdigit():
            raise ValueError("Strike segment must be 8 digits.")
        return {
            "root": root,
            "expiry_date": expiry.strftime("%Y-%m-%d"),
            "option_type": "Call" if kind == "C" else "Put",
            "strike": int(strike_part) / 1000.0,
            "is_call": kind == "C",
            "is_put": kind == "P",
        }

    @staticmethod
    def _cusip_value(char: str) -> int:
        """CUSIP character value (digits face, A-Z = 10-35, *=36, @=37, #=38)."""
        if char.isdigit():
            return int(char)
        if char.isalpha():
            return ord(char.upper()) - 55
        mapping = {"*": 36, "@": 37, "#": 38}
        if char in mapping:
            return mapping[char]
        raise ValueError(f"Invalid CUSIP character '{char}'.")

    @classmethod
    def _cusip_check_digit(cls, base: str) -> str:
        """CUSIP mod-10 check: double every second value from the left, sum digits."""
        total = 0
        for i, char in enumerate(base.upper()):
            value = cls._cusip_value(char)
            if i % 2 == 1:
                value *= 2
            total += value // 10 + value % 10
        return str((10 - (total % 10)) % 10)

    @keyword("Generate CUSIP")
    def generate_cusip(self) -> str:
        """
        Generates a 9-character CUSIP (6-char issuer + 2-char issue
        + mod-10 check digit), e.g. Apple is ``037833100``.

        Returns:
            CUSIP string (format-valid test value, not a registered issue).

        Example:
        | ${cusip}= | Generate CUSIP |
        """
        alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        body = "".join(random.choices(alphabet, k=8))
        return body + self._cusip_check_digit(body)

    @keyword("Validate CUSIP")
    def validate_cusip(self, cusip) -> bool:
        """
        Validates CUSIP structure and mod-10 check digit.

        Args:
            cusip: CUSIP string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate CUSIP | 037833100 |
        """
        text = str(cusip).strip().upper()
        if len(text) != 9 or any(c not in "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*@#" for c in text):
            return False
        try:
            return self._cusip_check_digit(text[:8]) == text[8]
        except ValueError:
            return False

    @staticmethod
    def _sedol_check_digit(base: str) -> str:
        """SEDOL mod-10 check: weights 1-3-1-7-3-9 over 6 digits."""
        weights = (1, 3, 1, 7, 3, 9)
        total = sum(int(d) * w for d, w in zip(base, weights))
        return str((10 - (total % 10)) % 10)

    @keyword("Generate SEDOL")
    def generate_sedol(self) -> str:
        """
        Generates a 7-digit SEDOL (6 digits + mod-10 check),
        e.g. BAE Systems is ``0263494``.

        Returns:
            SEDOL string (digits-only test value, not a registered issue).

        Example:
        | ${sedol}= | Generate SEDOL |
        """
        body = "".join(random.choices("0123456789", k=6))
        return body + self._sedol_check_digit(body)

    @keyword("Validate SEDOL")
    def validate_sedol(self, sedol) -> bool:
        """
        Validates SEDOL structure (7 digits) and mod-10 check digit.

        Args:
            sedol: SEDOL string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate SEDOL | 0263494 |
        """
        text = str(sedol).strip()
        if len(text) != 7 or not text.isdigit():
            return False
        return self._sedol_check_digit(text[:6]) == text[6]

    @staticmethod
    def _lei_check_digits(base18: str) -> str:
        """ISO 17442 check digits: 98 minus mod-97 of the expanded base + '00'."""
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in base18.upper()) + "00"
        return f"{98 - (int(numeric) % 97):02d}"

    @keyword("Generate LEI")
    def generate_lei(self) -> str:
        """
        Generates a 20-character LEI (18 alphanumerics + 2 ISO 17442
        mod-97 check digits, same construction as IBAN/RF references).

        Returns:
            LEI string (format-valid test value, not a registered entity).

        Example:
        | ${lei}= | Generate LEI |
        """
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        body = "".join(random.choices(alphabet, k=18))
        return body + self._lei_check_digits(body)

    @keyword("Validate LEI")
    def validate_lei(self, lei) -> bool:
        """
        Validates LEI structure (20 alphanumerics) and ISO 17442
        check digits (whole expanded value mod 97 must equal 1).

        Args:
            lei: LEI string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate LEI | ${lei} |
        """
        text = str(lei).strip().upper()
        if len(text) != 20 or not text.isalnum():
            return False
        numeric = "".join(str(ord(c) - 55) if c.isalpha() else c for c in text)
        return int(numeric) % 97 == 1

    @keyword("Calculate Dividend Yield")
    def calculate_dividend_yield(self, annual_dividend_per_share, price) -> dict:
        """
        Yields annual dividends over price ((DPS / price) x 100).

        Args:
            annual_dividend_per_share: Annual dividend per share.
            price: Current share price (must be positive).

        Returns:
            Dictionary with dividend, price and yield_percent keys.

        Example:
        | ${y}= | Calculate Dividend Yield | 2.5 | 50 |
        """
        dividend = round(float(annual_dividend_per_share), 4)
        share_price = round(float(price), 2)
        if dividend < 0 or share_price <= 0:
            raise ValueError("dividend must be >= 0 and price must be positive.")
        return {"annual_dividend_per_share": dividend, "price": share_price,
                "yield_percent": round(dividend / share_price * 100.0, 2),
                "currency": "SAR"}

    @keyword("Calculate Option Payoff")
    def calculate_option_payoff(self, option_type: str, strike, spot, premium) -> dict:
        """
        European option payoff at expiry (call max(S-K,0),
        put max(K-S,0); net subtracts the premium paid).

        Args:
            option_type: ``call`` or ``put``.
            strike: Strike price K.
            spot: Underlying price S at expiry.
            premium: Premium paid per share.

        Returns:
            Dictionary with intrinsic, premium and net keys.

        Example:
        | ${payoff}= | Calculate Option Payoff | call | 100 | 120 | 5 |
        """
        kind = str(option_type).strip().lower()
        strike_price, spot_price = float(strike), float(spot)
        paid = float(premium)
        if kind not in ("call", "put"):
            raise ValueError("option_type must be 'call' or 'put'.")
        if strike_price < 0 or spot_price < 0 or paid < 0:
            raise ValueError("strike/spot/premium must not be negative.")
        if kind == "call":
            intrinsic = max(spot_price - strike_price, 0.0)
        else:
            intrinsic = max(strike_price - spot_price, 0.0)
        return {"option_type": kind, "strike": strike_price, "spot": spot_price,
                "premium": paid, "intrinsic": round(intrinsic, 2),
                "net": round(intrinsic - paid, 2), "currency": "SAR"}

    @keyword("Calculate Bond Price")
    def calculate_bond_price(self, face_value, coupon_rate_percent, years,
                             yield_percent, payments_per_year: int = 1) -> dict:
        """
        Bond price as present value of coupons plus redemption
        (a par bond with coupon == yield prices exactly at face value).

        Args:
            face_value: Redemption (face) value F.
            coupon_rate_percent: Annual coupon rate percent.
            years: Years to maturity.
            yield_percent: Yield to maturity percent.
            payments_per_year: Coupon frequency (default 1).

        Returns:
            Dictionary with price, coupon_payment and yield keys.

        Example:
        | ${bond}= | Calculate Bond Price | 1000 | 5 | 10 | 5 |
        """
        face = float(face_value)
        coupon_rate = float(coupon_rate_percent) / 100.0
        term = int(years)
        frequency = int(payments_per_year)
        rate = float(yield_percent) / 100.0 / frequency if float(yield_percent) else 0.0
        if face <= 0 or coupon_rate < 0 or term < 1 or frequency < 1 or rate < 0:
            raise ValueError("Require face > 0, term/frequency >= 1, rates >= 0.")
        periods = term * frequency
        payment = round(face * coupon_rate / frequency, 2)
        if rate == 0:
            price = round(payment * periods + face, 2)
        else:
            price = round(payment * (1 - (1 + rate) ** -periods) / rate
                          + face / (1 + rate) ** periods, 2)
        return {"face_value": face, "coupon_rate_percent": float(coupon_rate_percent),
                "years": term, "yield_percent": float(yield_percent),
                "payments_per_year": frequency, "coupon_payment": payment,
                "price": price, "currency": "SAR"}

    @keyword("Calculate Sharpe Ratio")
    def calculate_sharpe_ratio(self, return_percent, risk_free_percent,
                               volatility_percent) -> dict:
        """
        Sharpe ratio ((return - risk-free) / volatility); higher
        means better risk-adjusted performance.

        Args:
            return_percent: Portfolio return percent.
            risk_free_percent: Risk-free rate percent.
            volatility_percent: Return volatility percent (must be > 0).

        Returns:
            Dictionary with excess_return, volatility and sharpe keys.

        Example:
        | ${sharpe}= | Calculate Sharpe Ratio | 12 | 4 | 10 |
        """
        ret, risk_free, vol = (float(return_percent), float(risk_free_percent),
                              float(volatility_percent))
        if vol <= 0:
            raise ValueError("volatility must be positive.")
        excess = round(ret - risk_free, 4)
        return {"return_percent": ret, "risk_free_percent": risk_free,
                "volatility_percent": vol, "excess_return": excess,
                "sharpe": round(excess / vol, 4)}
