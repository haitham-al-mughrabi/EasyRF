import random
from datetime import datetime, timedelta
from typing import List, Optional
from robot.api.deco import keyword, library
from Libraries.Variables.Date import FORMATS


@library(doc_format='ROBOT')
class DateTimeGenerator:
    """
    Robot Framework library for generating date/time test data:
    past dates, dates in a range, random times, datetimes, timestamps,
    and weekday/weekend dates.

    Stdlib only, no extra dependencies.

    Examples:
    | ${past}= | Generate Past Date | days_back=30 |
    | ${time}= | Generate Random Time |
    | ${ts}= | Generate Timestamp | unit=milliseconds |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    def __init__(self):
        self.date_formats = FORMATS

    def _format(self, date_obj: datetime, format: str) -> str:
        """Format a datetime with one of the supported format names."""
        fmt = str(format).lower()
        if fmt not in self.date_formats:
            valid = ', '.join(self.date_formats.keys())
            raise ValueError(f"Invalid format '{format}'. Valid formats: {valid}.")
        return date_obj.strftime(self.date_formats[fmt])

    @keyword("Generate Past Date")
    def generate_past_date(self, days_back=30, max_days_back: Optional[int] = None,
                           format: str = 'yyyy-mm-dd') -> str:
        """
        Generates a random past date.

        Args:
            days_back: Exact days back, or upper bound when max_days_back is omitted.
                A random 1..days_back range is used when max_days_back is omitted.
            max_days_back: Optional upper bound; a random date between
                days_back and max_days_back days ago is picked.
            format: One of the supported date formats.

        Returns:
            Date string.

        Example:
        | ${date}= | Generate Past Date | days_back=7 | max_days_back=60 |
        """
        lower = int(days_back)
        upper = int(max_days_back) if max_days_back is not None else lower
        if lower > upper:
            lower, upper = upper, lower
        days = random.randint(max(lower, 0), max(upper, 0))
        return self._format(datetime.now() - timedelta(days=days), format)

    @keyword("Generate Random Date In Range")
    def generate_random_date_in_range(self, start_date: str, end_date: str,
                                      format: str = 'yyyy-mm-dd') -> str:
        """
        Generates a random date between two dates (inclusive).

        Args:
            start_date: Range start (any of the supported formats).
            end_date: Range end (any of the supported formats).
            format: Output format.

        Returns:
            Date string.

        Example:
        | ${date}= | Generate Random Date In Range | 2020-01-01 | 2024-12-31 |
        """
        start = self._parse(start_date)
        end = self._parse(end_date)
        if start > end:
            start, end = end, start
        delta_days = (end - start).days
        picked = start + timedelta(days=random.randint(0, delta_days))
        return self._format(picked, format)

    def _parse(self, date_str: str) -> datetime:
        """Parse a date string in any supported format."""
        text = str(date_str).strip()
        for fmt in self.date_formats.values():
            try:
                return datetime.strptime(text, fmt)
            except ValueError:
                continue
        raise ValueError(f"Unsupported date '{date_str}'. Use one of: {', '.join(self.date_formats.keys())}.")

    @keyword("Generate Random Time")
    def generate_random_time(self, with_seconds: bool = True, hour_24: bool = True) -> str:
        """
        Generates a random time of day.

        Args:
            with_seconds: Include seconds.
            hour_24: 24-hour clock (False gives 12-hour with AM/PM).

        Returns:
            Time string (HH:MM:SS, HH:MM, or hh:MM:SS AM/PM).

        Example:
        | ${time}= | Generate Random Time |
        """
        hour = random.randint(0, 23)
        minute = random.randint(0, 59)
        second = random.randint(0, 59)
        if hour_24:
            return f"{hour:02d}:{minute:02d}:{second:02d}" if with_seconds else f"{hour:02d}:{minute:02d}"
        suffix = "AM" if hour < 12 else "PM"
        hour12 = hour % 12 or 12
        base = f"{hour12:02d}:{minute:02d}"
        return f"{base}:{second:02d} {suffix}" if with_seconds else f"{base} {suffix}"

    @keyword("Generate Random DateTime")
    def generate_random_datetime(self, days_back=365, days_forward=365,
                                 format: str = 'yyyy-mm-dd') -> str:
        """
        Generates a random datetime around today.

        Args:
            days_back: How far back the range extends.
            days_forward: How far forward the range extends.
            format: Date part format (time is appended as HH:MM:SS).

        Returns:
            Datetime string (date + space + HH:MM:SS).

        Example:
        | ${dt}= | Generate Random DateTime |
        """
        now = datetime.now()
        start = now - timedelta(days=int(days_back))
        end = now + timedelta(days=int(days_forward))
        span_seconds = int((end - start).total_seconds())
        picked = start + timedelta(seconds=random.randint(0, span_seconds))
        return f"{self._format(picked, format)} {picked.strftime('%H:%M:%S')}"

    @keyword("Generate Timestamp")
    def generate_timestamp(self, unit: str = "seconds") -> int:
        """
        Generates the current timestamp, optionally shifted randomly.

        Args:
            unit: ``seconds``, ``milliseconds`` or ``microseconds``.

        Returns:
            Timestamp integer.

        Example:
        | ${ts}= | Generate Timestamp | unit=milliseconds |
        """
        now = datetime.now().timestamp()
        normalized = str(unit).strip().lower()
        if normalized in ("seconds", "sec", "s"):
            return int(now)
        if normalized in ("milliseconds", "millis", "ms"):
            return int(now * 1000)
        if normalized in ("microseconds", "micros", "us"):
            return int(now * 1000000)
        raise ValueError(f"Unsupported unit '{unit}'. Use seconds, milliseconds or microseconds.")

    @keyword("Generate Weekday Date")
    def generate_weekday_date(self, days_forward=30, format: str = 'yyyy-mm-dd') -> str:
        """
        Generates a random upcoming Monday-Friday date.

        Args:
            days_forward: Search window in days.
            format: Output format.

        Returns:
            Date string falling on a weekday.

        Example:
        | ${date}= | Generate Weekday Date |
        """
        candidates = [datetime.now() + timedelta(days=i)
                      for i in range(1, int(days_forward) + 1)
                      if (datetime.now() + timedelta(days=i)).weekday() < 5]
        if not candidates:
            raise ValueError("days_forward is too small to contain a weekday.")
        return self._format(random.choice(candidates), format)

    @keyword("Generate Weekend Date")
    def generate_weekend_date(self, days_forward=30, format: str = 'yyyy-mm-dd') -> str:
        """
        Generates a random upcoming Saturday/Sunday date.

        Args:
            days_forward: Search window in days.
            format: Output format.

        Returns:
            Date string falling on a weekend.

        Example:
        | ${date}= | Generate Weekend Date |
        """
        candidates = [datetime.now() + timedelta(days=i)
                      for i in range(1, int(days_forward) + 1)
                      if (datetime.now() + timedelta(days=i)).weekday() >= 5]
        if not candidates:
            raise ValueError("days_forward is too small to contain a weekend day.")
        return self._format(random.choice(candidates), format)

    @keyword("Get Day Of Week")
    def get_day_of_week(self, date_str: str, language: str = "en") -> str:
        """
        Returns the weekday name for a date string.

        Args:
            date_str: Date in any supported format.
            language: ``en`` or ``ar`` weekday name.

        Returns:
            Weekday name.

        Example:
        | ${day}= | Get Day Of Week | 2024-03-15 | language=ar |
        """
        weekday = self._parse(date_str).weekday()
        en_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        ar_days = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
        normalized = str(language).strip().lower()
        if normalized == "ar":
            return ar_days[weekday]
        if normalized == "en":
            return en_days[weekday]
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate Multiple Dates In Range")
    def generate_multiple_dates_in_range(self, start_date: str, end_date: str,
                                         count=5, format: str = 'yyyy-mm-dd') -> List[str]:
        """
        Generates multiple random dates within a range (duplicates allowed).

        Args:
            start_date: Range start.
            end_date: Range end.
            count: How many dates to generate.
            format: Output format.

        Returns:
            List of date strings.

        Example:
        | @{dates}= | Generate Multiple Dates In Range | 2024-01-01 | 2024-12-31 | count=10 |
        """
        return [self.generate_random_date_in_range(start_date, end_date, format)
                for _ in range(int(count))]

    @keyword("Generate Random Duration")
    def generate_random_duration(self, min_seconds: int = 60,
                                 max_seconds: int = 7200) -> dict:
        """
        Generates a random duration (e.g. for timeouts, SLAs, token TTLs).

        Args:
            min_seconds: Lower bound in seconds.
            max_seconds: Upper bound in seconds.

        Returns:
            Dictionary with seconds, human (``2h 15m 30s``) and
            iso8601 (``PT2H15M30S``) representations.

        Example:
        | ${ttl}= | Generate Random Duration | min_seconds=300 | max_seconds=3600 |
        """
        low, high = int(min_seconds), int(max_seconds)
        if low > high:
            low, high = high, low
        total = random.randint(max(low, 0), max(high, 0))
        hours, remainder = divmod(total, 3600)
        minutes, seconds = divmod(remainder, 60)
        human_parts = []
        if hours:
            human_parts.append(f"{hours}h")
        if minutes:
            human_parts.append(f"{minutes}m")
        if seconds or not human_parts:
            human_parts.append(f"{seconds}s")
        iso_parts = []
        if hours:
            iso_parts.append(f"{hours}H")
        if minutes:
            iso_parts.append(f"{minutes}M")
        if seconds or not iso_parts:
            iso_parts.append(f"{seconds}S")
        return {
            "seconds": total,
            "human": " ".join(human_parts),
            "iso8601": "PT" + "".join(iso_parts),
        }

    @keyword("Generate ISO Timestamp")
    def generate_iso_timestamp(self, with_millis: bool = True, utc_offset: str = "Z") -> str:
        """
        Generates an ISO-8601 timestamp for API payloads/assertions.

        Args:
            with_millis: Include milliseconds.
            utc_offset: ``Z`` for UTC or ``+03:00`` style offset.

        Returns:
            ISO-8601 timestamp string.

        Example:
        | ${ts}= | Generate ISO Timestamp | utc_offset=+03:00 |
        """
        from datetime import datetime, timedelta, timezone
        offset = str(utc_offset).strip().upper()
        if offset == "Z":
            now = datetime.now(timezone.utc)
            suffix = "Z"
        else:
            sign = 1 if offset.startswith("+") else -1
            hours, _, minutes = offset[1:].partition(":")
            delta = timedelta(hours=int(hours or 0), minutes=int(minutes or 0))
            now = datetime.now(timezone.utc).astimezone(timezone(sign * delta))
            suffix = offset
        base = now.strftime("%Y-%m-%dT%H:%M:%S")
        if with_millis:
            base += f".{now.microsecond // 1000:03d}"
        return base + suffix

    @keyword("Generate Cron Expression")
    def generate_cron_expression(self) -> str:
        """
        Generates a valid 5-field cron expression (day-of-month capped
        at 28 to stay valid in every month).

        Returns:
            Cron string (minute hour dom month dow).

        Example:
        | ${cron}= | Generate Cron Expression |
        """
        return (f"{random.randint(0, 59)} {random.randint(0, 23)} "
                f"{random.randint(1, 28)} {random.randint(1, 12)} {random.randint(0, 6)}")

    @keyword("Is Business Time")
    def is_business_time(self, datetime_str: str) -> bool:
        """
        Checks Saudi business time: Sunday-Thursday, 08:00-18:00.

        Args:
            datetime_str: ``YYYY-MM-DD HH:MM`` (24h) datetime string.

        Returns:
            True if within business time, False otherwise.

        Example:
        | ${open}= | Is Business Time | 2026-03-15 10:30 |
        """
        from datetime import datetime as _dt
        try:
            moment = _dt.strptime(str(datetime_str).strip(), "%Y-%m-%d %H:%M")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD HH:MM' format.") from exc
        if moment.weekday() in (4, 5):  # Friday, Saturday
            return False
        return 8 <= moment.hour < 18 or (moment.hour == 18 and moment.minute == 0)

    @keyword("Get Weekend Days")
    def get_weekend_days(self, country: str = "SA") -> list:
        """
        Returns the weekend days for a country (Saudi/Gulf: Friday-Saturday,
        most others: Saturday-Sunday) for calendar-logic testing.

        Args:
            country: ISO2 country code.

        Returns:
            List of weekday names.

        Example:
        | @{weekend}= | Get Weekend Days | country=US |
        """
        gulf = {"SA", "AE", "KW", "BH", "QA", "OM", "JO", "EG", "SD", "YE"}
        if str(country).strip().upper() in gulf:
            return ["Friday", "Saturday"]
        return ["Saturday", "Sunday"]

    @keyword("Get ISO Week")
    def get_iso_week(self, date_str: str) -> dict:
        """
        Returns the ISO-8601 week date (year can differ near January 1st).

        Args:
            date_str: Date in any supported format.

        Returns:
            Dictionary with iso_year, iso_week and iso_day (1=Monday).

        Example:
        | ${week}= | Get ISO Week | 2021-01-01 |
        """
        parsed = self._parse(date_str)
        iso_year, iso_week, iso_day = parsed.isocalendar()
        return {"iso_year": iso_year, "iso_week": iso_week, "iso_day": iso_day}

    @keyword("Days Until")
    def days_until(self, target_date: str) -> int:
        """
        Days from today until a date (negative when past).

        Args:
            target_date: Date in any supported format.

        Returns:
            Signed day count integer.

        Example:
        | ${days}= | Days Until | 2026-12-31 |
        """
        return (self._parse(target_date).date() - datetime.now().date()).days

    @keyword("Is Leap Year")
    def is_leap_year(self, year: int) -> bool:
        """
        Checks Gregorian leap-year rules (divisible by 4, except
        centuries unless divisible by 400).

        Args:
            year: Year integer.

        Returns:
            True for leap years, False otherwise.

        Example:
        | ${leap}= | Is Leap Year | 2028 |
        """
        year = int(year)
        return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)

    @keyword("Generate Quarter")
    def generate_quarter(self, year: int = None) -> dict:
        """
        Generates a calendar quarter with exact start/end dates.

        Args:
            year: Year (current year when omitted).

        Returns:
            Dictionary with quarter (Q1-Q4), year, start_date and end_date.

        Example:
        | ${q}= | Generate Quarter |
        """
        from datetime import datetime as _dt
        chosen_year = int(year) if year is not None else _dt.now().year
        quarter = random.randint(1, 4)
        starts = {1: (1, 1), 2: (4, 1), 3: (7, 1), 4: (10, 1)}
        ends = {1: (3, 31), 2: (6, 30), 3: (9, 30), 4: (12, 31)}
        start_month, start_day = starts[quarter]
        end_month, end_day = ends[quarter]
        return {
            "quarter": f"Q{quarter}",
            "year": chosen_year,
            "start_date": f"{chosen_year}-{start_month:02d}-{start_day:02d}",
            "end_date": f"{chosen_year}-{end_month:02d}-{end_day:02d}",
        }

    @keyword("Get Fiscal Quarter")
    def get_fiscal_quarter(self, year: int, month: int, start_month: int = 1) -> dict:
        """
        Fiscal quarter for a year/month given the fiscal year start month
        (e.g. April for UK/Japan-style fiscal years).

        Args:
            year: Calendar year.
            month: Calendar month 1-12.
            start_month: Fiscal year start month (1-12).

        Returns:
            Dictionary with quarter (Q1-Q4), fiscal_year, start_date
            and end_date keys.

        Example:
        | ${q}= | Get Fiscal Quarter | 2026 | 5 | start_month=4 |
        """
        import calendar as _cal
        year, month, start = int(year), int(month), int(start_month)
        if not 1 <= month <= 12:
            raise ValueError("month must be 1-12.")
        if (not 1 <= start <= 12):
            raise ValueError("start_month must be 1-12.")
        offset = (month - start) % 12
        quarter = offset // 3 + 1
        fiscal_year = year if month >= start else year - 1
        start_month_actual = (start - 1 + (quarter - 1) * 3) % 12 + 1
        start_year_actual = fiscal_year + (1 if (start > 1 and start_month_actual < start) else 0)
        if start == 1:
            start_year_actual = year
        end_month_actual = (start_month_actual + 2 - 1) % 12 + 1
        end_year_actual = start_year_actual + (1 if end_month_actual < start_month_actual else 0)
        last_day = _cal.monthrange(end_year_actual, end_month_actual)[1]
        return {
            "quarter": f"Q{quarter}",
            "fiscal_year": fiscal_year,
            "start_date": f"{start_year_actual}-{start_month_actual:02d}-01",
            "end_date": f"{end_year_actual}-{end_month_actual:02d}-{last_day:02d}",
        }

    @keyword("Get Nth Weekday")
    def get_nth_weekday(self, year: int, month: int, weekday: int, occurrence: int) -> dict:
        """
        Finds the nth weekday of a month (e.g. 3rd Friday; Monday=0).

        Args:
            year: Year integer.
            month: Month 1-12.
            weekday: Weekday 0=Monday .. 6=Sunday.
            occurrence: 1-5 (which occurrence within the month).

        Returns:
            Dictionary with date (YYYY-MM-DD) and found keys
            (found False when the month has no such day).

        Example:
        | ${d}= | Get Nth Weekday | 2026 | 11 | 4 | 3 |
        """
        import calendar as _cal
        year, month, weekday, occurrence = int(year), int(month), int(weekday), int(occurrence)
        if not 1 <= month <= 12:
            raise ValueError("month must be 1-12.")
        if not 0 <= weekday <= 6:
            raise ValueError("weekday must be 0 (Monday) - 6 (Sunday).")
        if occurrence < 1:
            raise ValueError("occurrence must be at least 1.")
        days = [week[weekday] for week in _cal.monthcalendar(year, month) if week[weekday] != 0]
        if occurrence > len(days):
            return {"date": None, "found": False, "weekday": weekday, "occurrence": occurrence}
        return {"date": f"{year}-{month:02d}-{days[occurrence - 1]:02d}",
                "found": True, "weekday": weekday, "occurrence": occurrence}

    @keyword("Parse Duration")
    def parse_duration(self, duration: str) -> int:
        """
        Parses an ISO-8601 duration (``PT#H#M#S``) into total seconds.

        Args:
            duration: Duration string (e.g. ``PT2H15M30S``).

        Returns:
            Total seconds integer.

        Example:
        | ${secs}= | Parse Duration | PT1H30M |
        """
        import re as _re
        match = _re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", str(duration).strip().upper())
        if not match or not any(match.groups()):
            raise ValueError(f"Invalid duration '{duration}'. Use PT#H#M#S form.")
        hours, minutes, seconds = (int(g) if g else 0 for g in match.groups())
        return hours * 3600 + minutes * 60 + seconds

    @staticmethod
    def _is_business_day(moment) -> bool:
        """Monday-Thursday and Sunday are business days (Fri/Sat weekend)."""
        return moment.weekday() not in (4, 5)

    @keyword("Count Business Days")
    def count_business_days(self, start_date: str, end_date: str) -> int:
        """
        Counts business days in [start_date, end_date], skipping
        Friday/Saturday weekends.

        Args:
            start_date: Range start (YYYY-MM-DD).
            end_date: Range end (YYYY-MM-DD).

        Returns:
            Business day count integer.

        Example:
        | ${days}= | Count Business Days | 2026-01-04 | 2026-01-08 |
        """
        from datetime import datetime as _dt, timedelta as _td
        try:
            start = _dt.strptime(str(start_date).strip(), "%Y-%m-%d")
            end = _dt.strptime(str(end_date).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' dates.") from exc
        if end < start:
            raise ValueError("end_date must not precede start_date.")
        count, day = 0, start
        while day <= end:
            count += 1 if self._is_business_day(day) else 0
            day += _td(days=1)
        return count

    @keyword("Add Business Days")
    def add_business_days(self, start_date: str, days: int) -> str:
        """
        Adds N business days to a date, skipping Friday/Saturday weekends.

        Args:
            start_date: Start date (YYYY-MM-DD).
            days: Number of business days to add (>= 0).

        Returns:
            Resulting date string (YYYY-MM-DD).

        Example:
        | ${date}= | Add Business Days | 2026-01-04 | 3 |
        """
        from datetime import datetime as _dt, timedelta as _td
        try:
            day = _dt.strptime(str(start_date).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for start_date.") from exc
        remaining = int(days)
        if remaining < 0:
            raise ValueError("days must not be negative.")
        while remaining > 0:
            day += _td(days=1)
            if self._is_business_day(day):
                remaining -= 1
        return day.strftime("%Y-%m-%d")

    @keyword("Validate Cron Expression")
    def validate_cron_expression(self, expression: str) -> bool:
        """
        Validates a 5-field cron expression (minute hour dom month dow):
        ``*``, steps (``*/15``), ranges (``1-5``), range steps
        (``0-30/5``) and comma lists, with month/day names accepted.

        Args:
            expression: Cron expression string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Cron Expression | 0 9 * * 1-5 |
        """
        month_names = {"JAN": 1, "FEB": 2, "MAR": 3, "APR": 4, "MAY": 5, "JUN": 6,
                       "JUL": 7, "AUG": 8, "SEP": 9, "OCT": 10, "NOV": 11, "DEC": 12}
        dow_names = {"SUN": 0, "MON": 1, "TUE": 2, "WED": 3, "THU": 4, "FRI": 5, "SAT": 6}

        def value_ok(token: str, minimum: int, maximum: int, names: dict) -> bool:
            token = token.strip().upper()
            if token in names:
                return True
            return token.isdigit() and minimum <= int(token) <= maximum

        def numeric(token: str, names: dict) -> int:
            token = token.strip().upper()
            return names.get(token, int(token))

        def range_ok(token: str, minimum: int, maximum: int, names: dict) -> bool:
            if "-" in token:
                start, end = token.split("-", 1)
                if not value_ok(start, minimum, maximum, names):
                    return False
                if not value_ok(end, minimum, maximum, names):
                    return False
                return numeric(start, names) <= numeric(end, names)
            return value_ok(token, minimum, maximum, names)

        def field_ok(field: str, minimum: int, maximum: int, names: dict) -> bool:
            text = str(field).strip()
            if not text:
                return False
            for part in text.split(","):
                part = part.strip()
                if not part:
                    return False
                if "/" in part:
                    base, step = part.split("/", 1)
                    base = base.strip()
                    if not step.strip().isdigit():
                        return False
                    if not 1 <= int(step.strip()) <= (maximum - minimum + 1):
                        return False
                    if base != "*" and not range_ok(base, minimum, maximum, names):
                        return False
                elif part == "*":
                    continue
                elif not range_ok(part, minimum, maximum, names):
                    return False
            return True

        fields = str(expression).strip().split()
        if len(fields) != 5:
            return False
        bounds = [(0, 59, {}), (0, 23, {}), (1, 31, {}),
                  (1, 12, month_names), (0, 7, dow_names)]
        return all(field_ok(f, lo, hi, names) for f, (lo, hi, names) in zip(fields, bounds))

    @keyword("Get Easter Date")
    def get_easter_date(self, year: int) -> str:
        """
        Computes Western Easter Sunday (Anonymous Gregorian computus,
        valid for all Gregorian years).

        Args:
            year: Year integer (e.g. 2026 gives ``2026-04-05``).

        Returns:
            Easter Sunday date string (YYYY-MM-DD).

        Example:
        | ${easter}= | Get Easter Date | 2026 |
        """
        y = int(year)
        if y < 1583:
            raise ValueError("year must be a Gregorian year (>= 1583).")
        a = y % 19
        b, c = divmod(y, 100)
        d, e = divmod(b, 4)
        f = (b + 8) // 25
        g = (b - f + 1) // 3
        h = (19 * a + b - d - g + 15) % 30
        i, k = divmod(c, 4)
        l = (32 + 2 * e + 2 * i - h - k) % 7
        m = (a + 11 * h + 22 * l) // 451
        month, day = divmod(h + l - 7 * m + 114, 31)
        from datetime import date as _date
        return _date(y, month, day + 1).strftime("%Y-%m-%d")

    @keyword("Get Last Business Day")
    def get_last_business_day(self, year: int, month: int) -> str:
        """
        Finds the last business day of a month, skipping
        Friday/Saturday weekends (e.g. January 2026 gives ``2026-01-29``).

        Args:
            year: Year integer.
            month: Month 1-12.

        Returns:
            Date string (YYYY-MM-DD).

        Example:
        | ${date}= | Get Last Business Day | 2026 | 1 |
        """
        import calendar as _calendar
        from datetime import datetime as _dt
        y, m = int(year), int(month)
        if not 1 <= m <= 12:
            raise ValueError("month must be 1-12.")
        day = _dt(y, m, _calendar.monthrange(y, m)[1])
        while day.weekday() in (4, 5):
            from datetime import timedelta as _td
            day -= _td(days=1)
        return day.strftime("%Y-%m-%d")

    @keyword("Get Next Business Day")
    def get_next_business_day(self, date_str: str) -> str:
        """
        Finds the next business day after a date, skipping
        Friday/Saturday weekends (e.g. Thursday gives Sunday).

        Args:
            date_str: Date in YYYY-MM-DD format.

        Returns:
            Next business day string (YYYY-MM-DD).

        Example:
        | ${next}= | Get Next Business Day | 2026-01-01 |
        """
        from datetime import datetime as _dt, timedelta as _td
        try:
            day = _dt.strptime(str(date_str).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for date_str.") from exc
        while True:
            day += _td(days=1)
            if day.weekday() not in (4, 5):
                return day.strftime("%Y-%m-%d")

    @keyword("Add Months")
    def add_months(self, date_str: str, months: int) -> str:
        """
        Adds calendar months, clamping the day to the target month
        (e.g. Jan 31 + 1 month gives Feb 28/29).

        Args:
            date_str: Date in YYYY-MM-DD format.
            months: Months to add (may be negative).

        Returns:
            Resulting date string (YYYY-MM-DD).

        Example:
        | ${date}= | Add Months | 2026-01-31 | 1 |
        """
        import calendar as _calendar
        from datetime import datetime as _dt
        try:
            day = _dt.strptime(str(date_str).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for date_str.") from exc
        total = day.year * 12 + (day.month - 1) + int(months)
        year, month0 = divmod(total, 12)
        month = month0 + 1
        last = _calendar.monthrange(year, month)[1]
        return _dt(year, month, min(day.day, last)).strftime("%Y-%m-%d")

    @keyword("Diff In Months")
    def diff_in_months(self, start_date: str, end_date: str) -> int:
        """
        Counts full calendar months from start to end
        (partial months do not count; negative when reversed).

        Args:
            start_date: Range start (YYYY-MM-DD).
            end_date: Range end (YYYY-MM-DD).

        Returns:
            Signed whole-month count integer.

        Example:
        | ${m}= | Diff In Months | 2026-01-15 | 2026-04-14 |
        """
        from datetime import datetime as _dt
        try:
            start = _dt.strptime(str(start_date).strip(), "%Y-%m-%d")
            end = _dt.strptime(str(end_date).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' dates.") from exc
        sign = 1
        if end < start:
            start, end, sign = end, start, -1
        months = (end.year - start.year) * 12 + (end.month - start.month)
        if end.day < start.day:
            months -= 1
        return sign * months

    @keyword("Add Years")
    def add_years(self, date_str: str, years: int) -> str:
        """
        Adds calendar years, clamping Feb 29 to Feb 28 outside
        leap years (e.g. 2024-02-29 + 1 year gives 2025-02-28).

        Args:
            date_str: Date in YYYY-MM-DD format.
            years: Years to add (may be negative).

        Returns:
            Resulting date string (YYYY-MM-DD).

        Example:
        | ${date}= | Add Years | 2024-02-29 | 1 |
        """
        import calendar as _calendar
        from datetime import datetime as _dt
        try:
            day = _dt.strptime(str(date_str).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for date_str.") from exc
        year = day.year + int(years)
        last = _calendar.monthrange(year, day.month)[1]
        return _dt(year, day.month, min(day.day, last)).strftime("%Y-%m-%d")

    @keyword("Format Time Ago")
    def format_time_ago(self, past: str, now: str = None) -> str:
        """
        Humanizes a past timestamp relative to now
        (just now / N minutes / N hours / N days / N weeks /
        N months / N years, e.g. ``3 days ago``).

        Args:
            past: Past datetime ``YYYY-MM-DD HH:MM``.
            now: Reference datetime (defaults to current time).

        Returns:
            Human-readable relative string.

        Example:
        | ${ago}= | Format Time Ago | 2026-11-30 10:00 | now=2026-12-02 10:00 |
        """
        from datetime import datetime as _dt
        try:
            before = _dt.strptime(str(past).strip(), "%Y-%m-%d %H:%M")
            ref = _dt.strptime(str(now).strip(), "%Y-%m-%d %H:%M") if now else _dt.now()
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD HH:MM' datetimes.") from exc
        seconds = int((ref - before).total_seconds())
        if seconds < 0:
            raise ValueError("past must not be after now.")
        if seconds < 60:
            return "just now"
        minutes = seconds // 60
        if minutes < 60:
            return f"{minutes} minute{'s' if minutes != 1 else ''} ago"
        hours = minutes // 60
        if hours < 24:
            return f"{hours} hour{'s' if hours != 1 else ''} ago"
        days = hours // 24
        if days < 7:
            return f"{days} day{'s' if days != 1 else ''} ago"
        if days < 30:
            weeks = days // 7
            return f"{weeks} week{'s' if weeks != 1 else ''} ago"
        if days < 365:
            months = days // 30
            return f"{months} month{'s' if months != 1 else ''} ago"
        years = days // 365
        return f"{years} year{'s' if years != 1 else ''} ago"

    @keyword("Diff In Years")
    def diff_in_years(self, start_date: str, end_date: str) -> int:
        """
        Counts full calendar years from start to end (partial
        years do not count; negative when reversed).

        Args:
            start_date: Range start (YYYY-MM-DD).
            end_date: Range end (YYYY-MM-DD).

        Returns:
            Signed whole-year count integer.

        Example:
        | ${y}= | Diff In Years | 2020-06-15 | 2026-06-14 |
        """
        from datetime import datetime as _dt
        try:
            start = _dt.strptime(str(start_date).strip(), "%Y-%m-%d")
            end = _dt.strptime(str(end_date).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' dates.") from exc
        sign = 1
        if end < start:
            start, end, sign = end, start, -1
        years = end.year - start.year
        if (end.month, end.day) < (start.month, start.day):
            years -= 1
        return sign * years
