import random
from datetime import datetime
from typing import List
from robot.api.deco import keyword, library

try:
    from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
    _ZONEINFO_AVAILABLE = True
except ImportError:  # pragma: no cover - Python < 3.9
    _ZONEINFO_AVAILABLE = False


@library(doc_format='ROBOT')
class TimezoneDataGenerator:
    """
    Robot Framework library for generating timezone test data using the
    stdlib ``zoneinfo`` database (no extra dependencies).

    Examples:
    | ${zone}= | Generate Timezone Name |
    | ${now}= | Get Current Time In Timezone | Asia/Riyadh |
    | ${offset}= | Get UTC Offset Hours | Asia/Riyadh |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    COMMON_ZONES = [
        "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Qatar",
        "Asia/Bahrain", "Asia/Muscat", "Asia/Amman", "Asia/Cairo",
        "Asia/Istanbul", "Asia/Karachi", "Asia/Kolkata", "Asia/Manila",
        "Asia/Tokyo", "Asia/Singapore", "Asia/Jakarta",
        "Europe/London", "Europe/Paris", "Europe/Berlin",
        "America/New_York", "America/Chicago", "America/Los_Angeles",
        "Australia/Sydney", "Africa/Cairo", "UTC",
    ]

    def _zone(self, name: str):
        """Return a ZoneInfo, raising a helpful error when unavailable."""
        if not _ZONEINFO_AVAILABLE:
            raise RuntimeError("zoneinfo requires Python 3.9+.")
        try:
            return ZoneInfo(str(name).strip())
        except Exception as exc:
            raise ValueError(
                f"Unknown timezone '{name}'. Install OS tzdata or use a valid IANA name."
            ) from exc

    @keyword("Generate Timezone Name")
    def generate_timezone_name(self, gulf_only: bool = False) -> str:
        """
        Generates a random IANA timezone name.

        Args:
            gulf_only: Restrict to Gulf timezones.

        Returns:
            Timezone name string.

        Example:
        | ${zone}= | Generate Timezone Name |
        """
        pool = [z for z in self.COMMON_ZONES if z.startswith("Asia/") and z in (
            "Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Qatar",
            "Asia/Bahrain", "Asia/Muscat")] if gulf_only else self.COMMON_ZONES
        return random.choice(pool)

    @keyword("Get Current Time In Timezone")
    def get_current_time_in_timezone(self, timezone_name: str,
                                     result_format: str = "%Y-%m-%d %H:%M:%S") -> str:
        """
        Returns the current time in the given timezone.

        Args:
            timezone_name: IANA timezone name.
            result_format: strftime format for the result.

        Returns:
            Formatted local time string.

        Example:
        | ${now}= | Get Current Time In Timezone | Asia/Riyadh |
        """
        return datetime.now(self._zone(timezone_name)).strftime(result_format)

    @keyword("Get UTC Offset Hours")
    def get_utc_offset_hours(self, timezone_name: str) -> float:
        """
        Returns the current UTC offset of a timezone in hours
        (DST-aware, based on right now).

        Args:
            timezone_name: IANA timezone name.

        Returns:
            Offset float (e.g. 3.0 for Asia/Riyadh).

        Example:
        | ${offset}= | Get UTC Offset Hours | Asia/Riyadh |
        """
        now = datetime.now(self._zone(timezone_name))
        offset = now.utcoffset()
        if offset is None:
            raise RuntimeError(f"Could not determine offset for '{timezone_name}'.")
        return round(offset.total_seconds() / 3600.0, 2)

    @keyword("Get Supported Timezones")
    def get_supported_timezones(self) -> List[str]:
        """
        Returns the timezone names supported by this library.

        Returns:
            List of IANA timezone names.

        Example:
        | @{zones}= | Get Supported Timezones |
        """
        return list(self.COMMON_ZONES)

    @keyword("Uses DST")
    def uses_dst(self, timezone_name: str) -> bool:
        """
        Checks whether a timezone observes daylight saving time
        (compares January vs July UTC offsets).

        Args:
            timezone_name: IANA timezone name.

        Returns:
            True if DST is observed, False otherwise.

        Example:
        | ${dst}= | Uses DST | Europe/London |
        """
        from datetime import datetime
        zone = self._zone(timezone_name)
        jan = datetime(2026, 1, 15, tzinfo=zone).utcoffset()
        jul = datetime(2026, 7, 15, tzinfo=zone).utcoffset()
        return jan != jul

    @keyword("Get DST Transitions")
    def get_dst_transitions(self, timezone_name: str, year: int) -> list:
        """
        Finds daylight-saving changeover dates by walking the year and
        comparing noon UTC offsets (computed from system tzdata).

        Args:
            timezone_name: IANA timezone name.
            year: Year to scan.

        Returns:
            List of dicts with date (YYYY-MM-DD), from_offset_hours and
            to_offset_hours keys (empty when no DST).

        Example:
        | @{changes}= | Get DST Transitions | Europe/London | 2026 |
        """
        from datetime import datetime as _dt, timedelta as _td, timezone as _tz
        utc = _tz.utc
        zone = self._zone(timezone_name)
        changes = []
        previous = None
        day = _dt(int(year), 1, 1, 12, 0, tzinfo=utc)
        end_of_year = _dt(int(year) + 1, 1, 1, tzinfo=utc)
        while day < end_of_year:
            offset = day.astimezone(zone).utcoffset()
            if previous is not None and offset != previous[1]:
                changes.append({
                    "date": day.date().isoformat(),
                    "from_offset_hours": previous[1].total_seconds() / 3600.0,
                    "to_offset_hours": offset.total_seconds() / 3600.0,
                })
            previous = (day.date().isoformat(), offset)
            day += _td(days=1)
        return changes

    @keyword("Find Meeting Overlap")
    def find_meeting_overlap(self, timezone_one: str, timezone_two: str,
                             date_str: str, start_hour: int = 9,
                             end_hour: int = 17) -> dict:
        """
        Intersects two local business-day windows converted to UTC.

        Args:
            timezone_one: First IANA timezone.
            timezone_two: Second IANA timezone.
            date_str: Date YYYY-MM-DD (evaluated in each zone's local day).
            start_hour: Business day start (local, default 9).
            end_hour: Business day end (local, default 17).

        Returns:
            Dictionary with overlap (bool), overlap_start_utc,
            overlap_end_utc and overlap_minutes keys.

        Example:
        | ${slot}= | Find Meeting Overlap | Asia/Riyadh | Europe/London | 2026-01-15 |
        """
        from datetime import datetime as _dt, timedelta as _td, timezone as _tz
        try:
            day = _dt.strptime(str(date_str).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for date.") from exc
        start = max(int(start_hour), 0)
        end = min(int(end_hour), 24)
        if start >= end:
            raise ValueError("start_hour must be before end_hour.")
        zone_one = self._zone(timezone_one)
        zone_two = self._zone(timezone_two)
        utc = _tz.utc
        window_one = (day.replace(hour=start, tzinfo=zone_one).astimezone(utc),
                      day.replace(hour=end, tzinfo=zone_one).astimezone(utc))
        window_two = (day.replace(hour=start, tzinfo=zone_two).astimezone(utc),
                      day.replace(hour=end, tzinfo=zone_two).astimezone(utc))
        latest_start = max(window_one[0], window_two[0])
        earliest_end = min(window_one[1], window_two[1])
        if earliest_end <= latest_start:
            return {"overlap": False, "overlap_start_utc": None,
                    "overlap_end_utc": None, "overlap_minutes": 0}
        return {
            "overlap": True,
            "overlap_start_utc": latest_start.strftime("%H:%M"),
            "overlap_end_utc": earliest_end.strftime("%H:%M"),
            "overlap_minutes": int((earliest_end - latest_start).total_seconds() // 60),
        }

    @keyword("Convert Time Between Zones")
    def convert_time_between_zones(self, datetime_str: str, from_timezone: str,
                                   to_timezone: str) -> dict:
        """
        Converts ``YYYY-MM-DD HH:MM`` between IANA timezones
        (e.g. ``2026-01-01 12:00`` Asia/Riyadh becomes ``09:00`` UTC).

        Args:
            datetime_str: Local datetime in the source zone.
            from_timezone: Source IANA timezone.
            to_timezone: Target IANA timezone.

        Returns:
            Dictionary with source, target, source_zone, target_zone
            and utc_offset_hours keys.

        Example:
        | ${conv}= | Convert Time Between Zones | 2026-01-01 12:00 | Asia/Riyadh | UTC |
        """
        from datetime import datetime as _dt
        try:
            naive = _dt.strptime(str(datetime_str).strip(), "%Y-%m-%d %H:%M")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD HH:MM' for datetime_str.") from exc
        source = naive.replace(tzinfo=self._zone(from_timezone))
        target = source.astimezone(self._zone(to_timezone))
        return {"source": source.strftime("%Y-%m-%d %H:%M"),
                "source_zone": str(from_timezone),
                "target": target.strftime("%Y-%m-%d %H:%M"),
                "target_zone": str(to_timezone),
                "utc_offset_hours": (target.utcoffset().total_seconds() / 3600.0
                                     if target.utcoffset() is not None else 0.0)}
