import random
from datetime import datetime, timedelta
from typing import Optional
from robot.api.deco import keyword, library
from Libraries.Variables.Date import FORMATS, HIJRI_MONTHS_TO_NUMBER

try:
    from hijri_converter import Hijri, Gregorian
    _HIJRI_AVAILABLE = True
except ImportError:  # pragma: no cover - optional dependency
    _HIJRI_AVAILABLE = False


@library(doc_format='ROBOT')
class HijriDateGenerator:
    """
    Robot Framework library for Hijri (Islamic calendar) test data:
    Gregorian<->Hijri conversion, Hijri today, random Hijri dates
    and Ramadan period lookup.

    Requires the ``hijri-converter`` package (Umm al-Qura calendar):
    ``pip install hijri-converter`` — it is listed in requirements.txt.
    Keywords fail with an install hint when the package is missing,
    but importing this library stays safe.

    Examples:
    | ${h}= | Convert Gregorian To Hijri | 2024-03-15 |
    | ${today}= | Get Hijri Today |
    | ${ramadan}= | Get Ramadan Period | hijri_year=1447 |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    INSTALL_HINT = ("hijri-converter is not installed. "
                    "Run: pip install hijri-converter")

    def __init__(self):
        self.date_formats = FORMATS
        # Insertion-ordered month names (Muharram..Dhul-Hijjah).
        self.hijri_month_names = list(HIJRI_MONTHS_TO_NUMBER.keys())

    def _require_lib(self) -> None:
        """Fail with an install hint when hijri-converter is missing."""
        if not _HIJRI_AVAILABLE:
            raise RuntimeError(self.INSTALL_HINT)

    def _parse_gregorian(self, date_str: str) -> datetime:
        """Parse a Gregorian date in any supported format."""
        text = str(date_str).strip()
        for fmt in self.date_formats.values():
            try:
                return datetime.strptime(text, fmt)
            except ValueError:
                continue
        raise ValueError(f"Unsupported date '{date_str}'. Use one of: {', '.join(self.date_formats.keys())}.")

    def _format_gregorian(self, date_obj: datetime, format: str) -> str:
        """Format a Gregorian date with one of the supported format names."""
        fmt = str(format).lower()
        if fmt not in self.date_formats:
            raise ValueError(f"Invalid format '{format}'. Valid: {', '.join(self.date_formats.keys())}.")
        return date_obj.strftime(self.date_formats[fmt])

    def _hijri_dict(self, year: int, month: int, day: int) -> dict:
        """Build the standard Hijri result dictionary."""
        return {
            "year": int(year),
            "month": int(month),
            "day": int(day),
            "formatted": f"{int(year):04d}-{int(month):02d}-{int(day):02d}",
            "month_name": self.hijri_month_names[int(month) - 1],
        }

    @keyword("Convert Gregorian To Hijri")
    def convert_gregorian_to_hijri(self, gregorian_date: str) -> dict:
        """
        Converts a Gregorian date to its Hijri equivalent.

        Args:
            gregorian_date: Date in any supported format.

        Returns:
            Dictionary with year, month, day, formatted (YYYY-MM-DD)
            and Arabic month_name.

        Example:
        | ${h}= | Convert Gregorian To Hijri | 2024-03-15 |
        """
        self._require_lib()
        parsed = self._parse_gregorian(gregorian_date)
        hijri = Gregorian(parsed.year, parsed.month, parsed.day).to_hijri()
        return self._hijri_dict(hijri.year, hijri.month, hijri.day)

    @keyword("Convert Hijri To Gregorian")
    def convert_hijri_to_gregorian(self, hijri_year, hijri_month, hijri_day,
                                   format: str = 'yyyy-mm-dd') -> str:
        """
        Converts a Hijri date to its Gregorian equivalent.

        Args:
            hijri_year: Hijri year.
            hijri_month: Hijri month (1-12).
            hijri_day: Hijri day.
            format: Output format for the Gregorian date.

        Returns:
            Gregorian date string.

        Example:
        | ${g}= | Convert Hijri To Gregorian | 1447 | 2 | 15 |
        """
        self._require_lib()
        try:
            gregorian = Hijri(int(hijri_year), int(hijri_month), int(hijri_day)).to_gregorian()
        except Exception as exc:
            raise ValueError(f"Invalid Hijri date {hijri_year}-{hijri_month}-{hijri_day}.") from exc
        return self._format_gregorian(datetime(gregorian.year, gregorian.month, gregorian.day), format)

    @keyword("Get Hijri Today")
    def get_hijri_today(self) -> dict:
        """
        Returns today's Hijri date.

        Returns:
            Dictionary with year, month, day, formatted and month_name.

        Example:
        | ${today}= | Get Hijri Today |
        """
        self._require_lib()
        today = Hijri.today()
        return self._hijri_dict(today.year, today.month, today.day)

    @keyword("Generate Random Hijri Date")
    def generate_random_hijri_date(self, days_back=3650, days_forward: int = 365) -> dict:
        """
        Generates a random Hijri date by converting a random Gregorian
        date around today.

        Args:
            days_back: How far back the Gregorian range extends.
            days_forward: How far forward the range extends.

        Returns:
            Hijri dictionary (year, month, day, formatted, month_name).

        Example:
        | ${h}= | Generate Random Hijri Date |
        """
        self._require_lib()
        now = datetime.now()
        start = now - timedelta(days=int(days_back))
        span = int(days_back) + int(days_forward)
        picked = start + timedelta(days=random.randint(0, span))
        hijri = Gregorian(picked.year, picked.month, picked.day).to_hijri()
        return self._hijri_dict(hijri.year, hijri.month, hijri.day)

    @keyword("Validate Hijri Date")
    def validate_hijri_date(self, hijri_year, hijri_month, hijri_day) -> bool:
        """
        Checks whether a Hijri date exists on the calendar.

        Args:
            hijri_year: Hijri year.
            hijri_month: Hijri month (1-12).
            hijri_day: Hijri day.

        Returns:
            True if the date is valid, False otherwise.

        Example:
        | ${valid}= | Validate Hijri Date | 1447 | 9 | 30 |
        """
        self._require_lib()
        try:
            Hijri(int(hijri_year), int(hijri_month), int(hijri_day))
            return True
        except Exception:
            return False

    @keyword("Get Ramadan Period")
    def get_ramadan_period(self, hijri_year: Optional[int] = None,
                           format: str = 'yyyy-mm-dd') -> dict:
        """
        Returns the Gregorian start/end dates of Ramadan for a Hijri year.

        Args:
            hijri_year: Hijri year (current Hijri year when omitted).
            format: Output format for the Gregorian dates.

        Returns:
            Dictionary with hijri_year, start_date and end_date.

        Example:
        | ${ramadan}= | Get Ramadan Period | hijri_year=1447 |
        """
        self._require_lib()
        year = int(hijri_year) if hijri_year is not None else Hijri.today().year
        start = Hijri(year, 9, 1).to_gregorian()
        last_day = 30 if self.validate_hijri_date(year, 9, 30) else 29
        end = Hijri(year, 9, last_day).to_gregorian()
        return {
            "hijri_year": year,
            "start_date": self._format_gregorian(datetime(start.year, start.month, start.day), format),
            "end_date": self._format_gregorian(datetime(end.year, end.month, end.day), format),
        }

    @keyword("Get Hajj Period")
    def get_hajj_period(self, hijri_year: Optional[int] = None,
                        format: str = 'yyyy-mm-dd') -> dict:
        """
        Returns the Gregorian dates of the Hajj days (8-13 Dhul-Hijjah)
        for a Hijri year.

        Args:
            hijri_year: Hijri year (current Hijri year when omitted).
            format: Output format for the Gregorian dates.

        Returns:
            Dictionary with hijri_year, start_date (8th) and end_date (13th).

        Example:
        | ${hajj}= | Get Hajj Period | hijri_year=1447 |
        """
        self._require_lib()
        year = int(hijri_year) if hijri_year is not None else Hijri.today().year
        start = Hijri(year, 12, 8).to_gregorian()
        end = Hijri(year, 12, 13).to_gregorian()
        return {
            "hijri_year": year,
            "start_date": self._format_gregorian(datetime(start.year, start.month, start.day), format),
            "end_date": self._format_gregorian(datetime(end.year, end.month, end.day), format),
        }

    @keyword("Get Islamic New Year")
    def get_islamic_new_year(self, hijri_year: Optional[int] = None,
                             format: str = 'yyyy-mm-dd') -> dict:
        """
        Returns the Gregorian date of 1 Muharram (Islamic New Year).

        Args:
            hijri_year: Hijri year (current Hijri year when omitted).
            format: Output format for the Gregorian date.

        Returns:
            Dictionary with hijri_year and gregorian_date.

        Example:
        | ${ny}= | Get Islamic New Year | hijri_year=1447 |
        """
        self._require_lib()
        year = int(hijri_year) if hijri_year is not None else Hijri.today().year
        gregorian = Hijri(year, 1, 1).to_gregorian()
        return {
            "hijri_year": year,
            "gregorian_date": self._format_gregorian(
                datetime(gregorian.year, gregorian.month, gregorian.day), format),
        }

    @keyword("Get Hijri Month Length")
    def get_hijri_month_length(self, hijri_year, hijri_month: int) -> int:
        """
        Returns the Umm al-Qura month length (29 or 30 days).

        Args:
            hijri_year: Hijri year.
            hijri_month: Hijri month (1-12).

        Returns:
            Month length integer (29 or 30).

        Example:
        | ${days}= | Get Hijri Month Length | 1447 | 9 |
        """
        self._require_lib()
        year, month = int(hijri_year), int(hijri_month)
        if not 1 <= month <= 12:
            raise ValueError("hijri_month must be 1-12.")
        return 30 if self.validate_hijri_date(year, month, 30) else 29

    @keyword("Is Hijri Leap Year")
    def is_hijri_leap_year(self, hijri_year) -> bool:
        """
        Checks the tabular (civil) 30-year leap cycle: years
        2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29 have 355 days.
        Note: the astronomical Umm al-Qura calendar may differ by a day.

        Args:
            hijri_year: Hijri year.

        Returns:
            True for tabular leap years, False otherwise.

        Example:
        | ${leap}= | Is Hijri Leap Year | 1447 |
        """
        return int(hijri_year) % 30 in (2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29)
