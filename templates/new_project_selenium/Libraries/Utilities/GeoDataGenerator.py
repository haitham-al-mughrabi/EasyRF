import random
from typing import List, Tuple
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class GeoDataGenerator:
    """
    Robot Framework library for generating geographic test data:
    latitudes, longitudes, coordinates and Saudi bounding-box locations.

    Stdlib only, no extra dependencies.

    Examples:
    | ${lat}= | Generate Latitude |
    | ${coords}= | Generate Saudi Coordinates |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # Approximate bounding box of Saudi Arabia.
    SAUDI_BOUNDS = {
        "min_lat": 16.0,
        "max_lat": 32.2,
        "min_lon": 34.5,
        "max_lon": 55.7,
    }

    # Major Saudi cities with approximate centers (lat, lon).
    SAUDI_CITIES = {
        "Riyadh": (24.7136, 46.6753),
        "Jeddah": (21.4858, 39.1925),
        "Mecca": (21.3891, 39.8579),
        "Medina": (24.5247, 39.5692),
        "Dammam": (26.4207, 50.0888),
        "Khobar": (26.2172, 50.1971),
        "Abha": (18.2164, 42.5053),
        "Tabuk": (28.3998, 36.5715),
        "Buraidah": (26.3259, 43.9747),
        "Najran": (17.4924, 44.1277),
    }

    @keyword("Generate Latitude")
    def generate_latitude(self, precision: int = 6) -> float:
        """
        Generates a random latitude (-90 to 90).

        Args:
            precision: Decimal places.

        Returns:
            Latitude float.

        Example:
        | ${lat}= | Generate Latitude |
        """
        return round(random.uniform(-90.0, 90.0), int(precision))

    @keyword("Generate Longitude")
    def generate_longitude(self, precision: int = 6) -> float:
        """
        Generates a random longitude (-180 to 180).

        Args:
            precision: Decimal places.

        Returns:
            Longitude float.

        Example:
        | ${lon}= | Generate Longitude |
        """
        return round(random.uniform(-180.0, 180.0), int(precision))

    @keyword("Generate Coordinates")
    def generate_coordinates(self, precision: int = 6) -> dict:
        """
        Generates a random latitude/longitude pair.

        Args:
            precision: Decimal places.

        Returns:
            Dictionary with latitude and longitude.

        Example:
        | ${coords}= | Generate Coordinates |
        """
        return {
            "latitude": self.generate_latitude(precision=precision),
            "longitude": self.generate_longitude(precision=precision),
        }

    @keyword("Generate Saudi Coordinates")
    def generate_saudi_coordinates(self, city=None, radius_km: float = 25.0,
                                   precision: int = 6) -> dict:
        """
        Generates coordinates inside Saudi Arabia, optionally near a city.

        Args:
            city: Saudi city name (random city when omitted). Use
                ``Get Saudi Cities With Coordinates`` for valid names.
            radius_km: Approximate spread around the city center.
            precision: Decimal places.

        Returns:
            Dictionary with latitude, longitude and city.

        Example:
        | ${coords}= | Generate Saudi Coordinates | city=Riyadh |
        """
        if city is None:
            city = random.choice(list(self.SAUDI_CITIES.keys()))
        if city not in self.SAUDI_CITIES:
            valid = ", ".join(sorted(self.SAUDI_CITIES.keys()))
            raise ValueError(f"Unknown city '{city}'. Valid cities: {valid}.")
        center_lat, center_lon = self.SAUDI_CITIES[city]
        # ~111 km per degree; spread points around the center.
        spread = float(radius_km) / 111.0
        lat = round(min(max(center_lat + random.uniform(-spread, spread),
                            self.SAUDI_BOUNDS["min_lat"]),
                        self.SAUDI_BOUNDS["max_lat"]), int(precision))
        lon = round(min(max(center_lon + random.uniform(-spread, spread),
                            self.SAUDI_BOUNDS["min_lon"]),
                        self.SAUDI_BOUNDS["max_lon"]), int(precision))
        return {"latitude": lat, "longitude": lon, "city": city}

    @keyword("Get Saudi Cities With Coordinates")
    def get_saudi_cities_with_coordinates(self) -> List[str]:
        """
        Returns the Saudi city names supported by Generate Saudi Coordinates.

        Returns:
            List of city names.

        Example:
        | @{cities}= | Get Saudi Cities With Coordinates |
        """
        return sorted(self.SAUDI_CITIES.keys())

    @keyword("Format Coordinates")
    def format_coordinates(self, latitude, longitude, precision: int = 6) -> str:
        """
        Formats a coordinate pair as a ``lat,lon`` string (maps-friendly).

        Args:
            latitude: Latitude value.
            longitude: Longitude value.
            precision: Decimal places.

        Returns:
            Formatted ``lat,lon`` string.

        Example:
        | ${point}= | Format Coordinates | 24.7136 | 46.6753 |
        """
        return f"{round(float(latitude), int(precision))},{round(float(longitude), int(precision))}"

    @keyword("Generate Multiple Coordinates")
    def generate_multiple_coordinates(self, count=5, saudi_only: bool = False) -> List[dict]:
        """
        Generates multiple coordinate pairs.

        Args:
            count: How many pairs to generate.
            saudi_only: Restrict to the Saudi bounding box.

        Returns:
            List of coordinate dictionaries.

        Example:
        | @{points}= | Generate Multiple Coordinates | count=10 | saudi_only=${True} |
        """
        results: List[dict] = []
        for _ in range(int(count)):
            if saudi_only:
                point = self.generate_saudi_coordinates()
            else:
                point = self.generate_coordinates()
            results.append(point)
        return results

    @keyword("Coordinates Within Saudi Arabia")
    def coordinates_within_saudi_arabia(self, latitude, longitude) -> bool:
        """
        Checks whether coordinates fall inside the Saudi bounding box.

        Args:
            latitude: Latitude value.
            longitude: Longitude value.

        Returns:
            True if inside the bounding box, False otherwise.

        Example:
        | ${inside}= | Coordinates Within Saudi Arabia | 24.7 | 46.6 |
        """
        lat, lon = float(latitude), float(longitude)
        bounds = self.SAUDI_BOUNDS
        return (bounds["min_lat"] <= lat <= bounds["max_lat"]
                and bounds["min_lon"] <= lon <= bounds["max_lon"])

    @staticmethod
    def _to_dms(value: float, positive: str, negative: str) -> str:
        """Format one coordinate in degrees/minutes/seconds."""
        direction = positive if value >= 0 else negative
        absolute = abs(float(value))
        degrees = int(absolute)
        minutes_full = (absolute - degrees) * 60.0
        minutes = int(minutes_full)
        seconds = round((minutes_full - minutes) * 60.0, 1)
        return f"{degrees}\u00b0{minutes:02d}'{seconds:04.1f}\"{direction}"

    @keyword("Format DMS")
    def format_dms(self, latitude, longitude) -> str:
        """
        Formats coordinates as degrees/minutes/seconds (map display).

        Args:
            latitude: Latitude value.
            longitude: Longitude value.

        Returns:
            String like ``24\u00b042'49.0"N, 46\u00b040'32.0"E``.

        Example:
        | ${dms}= | Format DMS | 24.7136 | 46.6753 |
        """
        return f"{self._to_dms(latitude, 'N', 'S')}, {self._to_dms(longitude, 'E', 'W')}"

    GEOHASH_ALPHABET = "0123456789bcdefghjkmnpqrstuvwxyz"

    @keyword("Encode Geohash")
    def encode_geohash(self, latitude, longitude, precision: int = 9) -> str:
        """
        Encodes coordinates as a geohash (interleaved longitude/latitude
        bits in base32), e.g. (42.6, -5.6) at precision 5 is ``ezs42``.

        Args:
            latitude: Latitude in -90..90.
            longitude: Longitude in -180..180.
            precision: Geohash length 1-12 (default 9).

        Returns:
            Geohash string.

        Example:
        | ${hash}= | Encode Geohash | 24.7136 | 46.6753 |
        """
        lat, lon = float(latitude), float(longitude)
        chars = int(precision)
        if not -90.0 <= lat <= 90.0 or not -180.0 <= lon <= 180.0:
            raise ValueError("latitude must be -90..90, longitude -180..180.")
        if not 1 <= chars <= 12:
            raise ValueError("precision must be 1-12.")
        lat_range, lon_range = [-90.0, 90.0], [-180.0, 180.0]
        bits, code = 0, 0
        out = []
        even = True
        while len(out) < chars:
            if even:
                mid = sum(lon_range) / 2.0
                if lon >= mid:
                    code = (code << 1) | 1
                    lon_range[0] = mid
                else:
                    code <<= 1
                    lon_range[1] = mid
            else:
                mid = sum(lat_range) / 2.0
                if lat >= mid:
                    code = (code << 1) | 1
                    lat_range[0] = mid
                else:
                    code <<= 1
                    lat_range[1] = mid
            even = not even
            bits += 1
            if bits == 5:
                out.append(self.GEOHASH_ALPHABET[code])
                bits, code = 0, 0
        return "".join(out)

    @keyword("Decode Geohash")
    def decode_geohash(self, geohash: str) -> dict:
        """
        Decodes a geohash to its cell center and error bounds.

        Args:
            geohash: Geohash string to decode.

        Returns:
            Dictionary with latitude, longitude, lat_error and lon_error.

        Example:
        | ${cell}= | Decode Geohash | ezs42 |
        """
        text = str(geohash).strip().lower()
        if not text or any(c not in self.GEOHASH_ALPHABET for c in text):
            raise ValueError(f"Invalid geohash '{geohash}'.")
        lat_range, lon_range = [-90.0, 90.0], [-180.0, 180.0]
        even = True
        for char in text:
            value = self.GEOHASH_ALPHABET.index(char)
            for mask in (16, 8, 4, 2, 1):
                if even:
                    mid = sum(lon_range) / 2.0
                    if value & mask:
                        lon_range[0] = mid
                    else:
                        lon_range[1] = mid
                else:
                    mid = sum(lat_range) / 2.0
                    if value & mask:
                        lat_range[0] = mid
                    else:
                        lat_range[1] = mid
                even = not even
        return {"latitude": sum(lat_range) / 2.0, "longitude": sum(lon_range) / 2.0,
                "lat_error": (lat_range[1] - lat_range[0]) / 2.0,
                "lon_error": (lon_range[1] - lon_range[0]) / 2.0}

    @keyword("Calculate Distance KM")
    def calculate_distance_km(self, latitude1, longitude1, latitude2, longitude2) -> float:
        """
        Great-circle distance via the haversine formula (mean Earth
        radius 6371.0 km; one equator degree is ~111.195 km).

        Args:
            latitude1: First point latitude.
            longitude1: First point longitude.
            latitude2: Second point latitude.
            longitude2: Second point longitude.

        Returns:
            Distance in kilometres (float).

        Example:
        | ${km}= | Calculate Distance KM | 24.7136 | 46.6753 | 21.4858 | 39.1925 |
        """
        import math as _math
        lat1, lon1 = _math.radians(float(latitude1)), _math.radians(float(longitude1))
        lat2, lon2 = _math.radians(float(latitude2)), _math.radians(float(longitude2))
        delta_lat, delta_lon = lat2 - lat1, lon2 - lon1
        angle = (_math.sin(delta_lat / 2.0) ** 2
                 + _math.cos(lat1) * _math.cos(lat2) * _math.sin(delta_lon / 2.0) ** 2)
        return round(2 * 6371.0 * _math.asin(_math.sqrt(angle)), 4)

    @staticmethod
    def _nmea_checksum(body: str) -> str:
        """NMEA XOR checksum (all bytes between ``$`` and ``*``)."""
        check = 0
        for char in body:
            check ^= ord(char)
        return f"{check:02X}"

    @staticmethod
    def _to_nmea_degrees(value: float, lat: bool) -> str:
        """Decimal degrees to NMEA ddmm.mmmm (latitude) / dddmm.mmmm (longitude)."""
        magnitude = abs(float(value))
        degrees = int(magnitude)
        minutes = (magnitude - degrees) * 60.0
        width = 2 if lat else 3
        return f"{degrees:0{width}d}{minutes:07.4f}"

    @keyword("Generate NMEA GPGGA")
    def generate_nmea_gpgga(self, latitude, longitude, utc_time: str = "120000.00",
                            fix_quality: int = 1, satellites: int = 8) -> str:
        """
        Builds an NMEA GPGGA fix sentence with a valid XOR checksum,
        e.g. ``$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47``.

        Args:
            latitude: Latitude in -90..90.
            longitude: Longitude in -180..180.
            utc_time: Fix time ``hhmmss.ss`` (default noon).
            fix_quality: 0 invalid, 1 GPS, 2 DGPS (default 1).
            satellites: Satellites in use 0-12 (default 8).

        Returns:
            NMEA sentence string.

        Example:
        | ${nmea}= | Generate NMEA GPGGA | 48.1173 | 11.5167 |
        """
        import re as _re
        lat, lon = float(latitude), float(longitude)
        if not -90.0 <= lat <= 90.0 or not -180.0 <= lon <= 180.0:
            raise ValueError("latitude must be -90..90, longitude -180..180.")
        if not _re.fullmatch(r"\d{6}(\.\d{1,2})?", str(utc_time)):
            raise ValueError("utc_time must be hhmmss.ss.")
        if int(fix_quality) not in (0, 1, 2):
            raise ValueError("fix_quality must be 0, 1 or 2.")
        if not 0 <= int(satellites) <= 12:
            raise ValueError("satellites must be 0-12.")
        body = (f"GPGGA,{utc_time},{self._to_nmea_degrees(lat, True)},{'N' if lat >= 0 else 'S'},"
                f"{self._to_nmea_degrees(lon, False)},{'E' if lon >= 0 else 'W'},"
                f"{int(fix_quality)},{int(satellites):02d},0.9,545.4,M,46.9,M,,")
        return f"${body}*{self._nmea_checksum(body)}"

    @keyword("Parse NMEA GPGGA")
    def parse_nmea_gpgga(self, sentence: str) -> dict:
        """
        Parses an NMEA GPGGA sentence, verifying the XOR checksum.

        Args:
            sentence: NMEA sentence (``$GPGGA,...*HH``).

        Returns:
            Dictionary with utc_time, latitude, longitude, fix_quality,
            satellites, hdop and altitude_m keys.

        Example:
        | ${fix}= | Parse NMEA GPGGA | ${nmea} |
        """
        text = str(sentence).strip()
        if not text.startswith("$") or "*" not in text:
            raise ValueError("Not an NMEA sentence (need $BODY*HH).")
        body, transmitted = text[1:].rsplit("*", 1)
        if self._nmea_checksum(body) != transmitted.strip().upper():
            raise ValueError("Invalid NMEA checksum.")
        fields = body.split(",")
        if fields[0] not in ("GPGGA", "GNGGA", "GLGGA") or len(fields) < 15:
            raise ValueError("Not a GPGGA sentence.")
        try:
            lat = int(fields[2][:2]) + float(fields[2][2:]) / 60.0
            if fields[3] == "S":
                lat = -lat
            lon = int(fields[4][:3]) + float(fields[4][3:]) / 60.0
            if fields[5] == "W":
                lon = -lon
        except (ValueError, IndexError) as exc:
            raise ValueError("Invalid GPGGA coordinates.") from exc
        if fields[3] not in ("N", "S") or fields[5] not in ("E", "W"):
            raise ValueError("Invalid GPGGA hemisphere.")
        return {"utc_time": fields[1], "latitude": round(lat, 6), "longitude": round(lon, 6),
                "fix_quality": int(fields[6]), "satellites": int(fields[7]),
                "hdop": float(fields[8]), "altitude_m": float(fields[9])}

    @keyword("Calculate Qibla Direction")
    def calculate_qibla_direction(self, latitude, longitude) -> dict:
        """
        Initial great-circle bearing from a point to the Kaaba
        (21.4225 N, 39.8262 E) plus the 8-wind compass label
        (due north on the meridian gives exactly 180.0/S).

        Args:
            latitude: Observer latitude.
            longitude: Observer longitude.

        Returns:
            Dictionary with bearing_degrees and compass keys.

        Example:
        | ${qibla}= | Calculate Qibla Direction | 24.7136 | 46.6753 |
        """
        import math as _math
        lat1 = _math.radians(float(latitude))
        lon1 = _math.radians(float(longitude))
        lat2, lon2 = _math.radians(21.4225), _math.radians(39.8262)
        delta = lon2 - lon1
        angle = _math.atan2(_math.sin(delta) * _math.cos(lat2),
                            _math.cos(lat1) * _math.sin(lat2)
                            - _math.sin(lat1) * _math.cos(lat2) * _math.cos(delta))
        bearing = round(((_math.degrees(angle) + 360.0) % 360.0), 1)
        winds = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
        return {"bearing_degrees": bearing,
                "compass": winds[int((bearing + 22.5) // 45) % 8]}

    @keyword("Degrees To Compass")
    def degrees_to_compass(self, degrees, points: int = 8) -> dict:
        """
        Maps a bearing to a compass label (8-wind sectors of 45
        degrees, or 16-wind sectors of 22.5 degrees).

        Args:
            degrees: Bearing 0-360.
            points: 8 (default) or 16 compass points.

        Returns:
            Dictionary with bearing and compass keys.

        Example:
        | ${c}= | Degrees To Compass | 96 |
        """
        value = float(degrees) % 360.0
        sectors = int(points)
        if sectors == 8:
            winds = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
            label = winds[int((value + 22.5) // 45) % 8]
        elif sectors == 16:
            winds = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                     "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
            label = winds[int((value + 11.25) // 22.5) % 16]
        else:
            raise ValueError("points must be 8 or 16.")
        return {"bearing": round(value, 1), "compass": label}

    @keyword("Parse DMS")
    def parse_dms(self, dms: str) -> dict:
        """
        Parses degrees/minutes/seconds (``24°42'49.0"N``) to decimal
        degrees (round-trips with ``Format DMS``).

        Args:
            dms: DMS string with N/S/E/W hemisphere suffix.

        Returns:
            Dictionary with decimal and hemisphere keys.

        Example:
        | ${dec}= | Parse DMS | 24°42'49.0"N |
        """
        import re as _re
        text = str(dms).strip()
        match = _re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*°\s*(\d+(?:\.\d+)?)\s*'\s*(\d+(?:\.\d+)?)\s*\"\s*([NSEW])\s*", text)
        if not match:
            raise ValueError(f"Invalid DMS '{dms}'. Use DD°MM'SS.s\"H form.")
        degrees, minutes, seconds, hemi = match.groups()
        minutes_f, seconds_f = float(minutes), float(seconds)
        if not minutes_f < 60.0 or not seconds_f < 60.0:
            raise ValueError(f"Invalid DMS '{dms}' (minutes/seconds < 60).")
        decimal = float(degrees) + minutes_f / 60.0 + seconds_f / 3600.0
        if hemi in ("S", "W"):
            decimal = -decimal
        return {"decimal": round(decimal, 6), "hemisphere": hemi}

    @keyword("Generate NMEA RMC")
    def generate_nmea_rmc(self, latitude, longitude, speed_knots: float = 5.5,
                          course: float = 84.4, date_str: str = "230394",
                          utc_time: str = "123519") -> str:
        """
        Builds an NMEA RMC (recommended minimum) sentence with a valid
        XOR checksum (position + speed over ground + course + date).

        Args:
            latitude: Latitude in -90..90.
            longitude: Longitude in -180..180.
            speed_knots: Speed over ground in knots (default 5.5).
            course: Course over ground degrees (default 84.4).
            date_str: Date DDMMYY (default 230394).
            utc_time: Fix time hhmmss (default 123519).

        Returns:
            NMEA sentence string.

        Example:
        | ${rmc}= | Generate NMEA RMC | 48.1173 | 11.5167 |
        """
        import re as _re
        lat, lon = float(latitude), float(longitude)
        if not -90.0 <= lat <= 90.0 or not -180.0 <= lon <= 180.0:
            raise ValueError("latitude must be -90..90, longitude -180..180.")
        if not _re.fullmatch(r"\d{6}", str(date_str)):
            raise ValueError("date_str must be DDMMYY.")
        if not _re.fullmatch(r"\d{6}(\.\d{1,2})?", str(utc_time)):
            raise ValueError("utc_time must be hhmmss[.ss].")
        if float(speed_knots) < 0 or not 0.0 <= float(course) < 360.0:
            raise ValueError("speed_knots must be >= 0 and course 0-360.")
        body = (f"GPRMC,{utc_time},A,{self._to_nmea_degrees(lat, True)},{'N' if lat >= 0 else 'S'},"
                f"{self._to_nmea_degrees(lon, False)},{'E' if lon >= 0 else 'W'},"
                f"{float(speed_knots):05.1f},{float(course):05.1f},{date_str},,,A")
        return f"${body}*{self._nmea_checksum(body)}"

    @keyword("Parse NMEA RMC")
    def parse_nmea_rmc(self, sentence: str) -> dict:
        """
        Parses an NMEA RMC sentence, verifying the XOR checksum.

        Args:
            sentence: NMEA sentence (``$GPRMC,...*HH``).

        Returns:
            Dictionary with utc_time, status, latitude, longitude,
            speed_knots, course and date keys.

        Example:
        | ${rmc}= | Parse NMEA RMC | ${sentence} |
        """
        text = str(sentence).strip()
        if not text.startswith("$") or "*" not in text:
            raise ValueError("Not an NMEA sentence (need $BODY*HH).")
        body, transmitted = text[1:].rsplit("*", 1)
        if self._nmea_checksum(body) != transmitted.strip().upper():
            raise ValueError("Invalid NMEA checksum.")
        fields = body.split(",")
        if fields[0] not in ("GPRMC", "GNRMC", "GLRMC") or len(fields) < 12:
            raise ValueError("Not an RMC sentence.")
        try:
            lat = int(fields[3][:2]) + float(fields[3][2:]) / 60.0
            if fields[4] == "S":
                lat = -lat
            lon = int(fields[5][:3]) + float(fields[5][3:]) / 60.0
            if fields[6] == "W":
                lon = -lon
        except (ValueError, IndexError) as exc:
            raise ValueError("Invalid RMC coordinates.") from exc
        if fields[4] not in ("N", "S") or fields[6] not in ("E", "W"):
            raise ValueError("Invalid RMC hemisphere.")
        return {"utc_time": fields[1], "status": fields[2],
                "latitude": round(lat, 6), "longitude": round(lon, 6),
                "speed_knots": float(fields[7]), "course": float(fields[8]),
                "date": fields[9]}

    @keyword("Get Geohash Neighbors")
    def get_geohash_neighbors(self, geohash: str) -> dict:
        """
        Returns the 8 neighboring geohash cells (n, s, e, w, ne, nw,
        se, sw) by decoding the cell and re-encoding shifted centers.

        Args:
            geohash: Geohash string to expand.

        Returns:
            Dictionary with the 8 neighbor geohashes.

        Example:
        | ${near}= | Get Geohash Neighbors | ezs42 |
        """
        cell = self.decode_geohash(geohash)
        precision = len(str(geohash).strip())
        lat, lon = cell["latitude"], cell["longitude"]
        dlat, dlon = cell["lat_error"] * 2.0, cell["lon_error"] * 2.0
        shifts = {"n": (dlat, 0.0), "s": (-dlat, 0.0),
                  "e": (0.0, dlon), "w": (0.0, -dlon),
                  "ne": (dlat, dlon), "nw": (dlat, -dlon),
                  "se": (-dlat, dlon), "sw": (-dlat, -dlon)}
        out = {}
        for key, (dla, dlo) in shifts.items():
            new_lat = min(max(lat + dla, -90.0), 90.0)
            new_lon = ((lon + dlo + 180.0) % 360.0) - 180.0
            out[key] = self.encode_geohash(new_lat, new_lon, precision=precision)
        return out

    @keyword("Calculate Bearing")
    def calculate_bearing(self, latitude1, longitude1,
                          latitude2, longitude2) -> dict:
        """
        Initial great-circle bearing from point 1 to point 2
        (due north gives 0.0, due east on the equator gives 90.0).

        Args:
            latitude1: Start latitude.
            longitude1: Start longitude.
            latitude2: Target latitude.
            longitude2: Target longitude.

        Returns:
            Dictionary with bearing_degrees and compass keys.

        Example:
        | ${b}= | Calculate Bearing | 24.7136 | 46.6753 | 21.4225 | 39.8262 |
        """
        import math as _math
        lat1 = _math.radians(float(latitude1))
        lon1 = _math.radians(float(longitude1))
        lat2 = _math.radians(float(latitude2))
        lon2 = _math.radians(float(longitude2))
        delta = lon2 - lon1
        angle = _math.atan2(_math.sin(delta) * _math.cos(lat2),
                            _math.cos(lat1) * _math.sin(lat2)
                            - _math.sin(lat1) * _math.cos(lat2) * _math.cos(delta))
        bearing = round(((_math.degrees(angle) + 360.0) % 360.0), 1)
        winds = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
        return {"bearing_degrees": bearing,
                "compass": self.degrees_to_compass(bearing)["compass"]}

    @keyword("Calculate Destination Point")
    def calculate_destination_point(self, latitude, longitude,
                                    bearing_degrees, distance_km) -> dict:
        """
        Destination from a start point along a great-circle bearing
        (inverse of haversine: equator eastward by a quarter meridian
        lands exactly on longitude +90).

        Args:
            latitude: Start latitude.
            longitude: Start longitude.
            bearing_degrees: Initial bearing 0-360.
            distance_km: Travel distance (mean Earth radius 6371.0 km).

        Returns:
            Dictionary with latitude and longitude keys.

        Example:
        | ${dest}= | Calculate Destination Point | 0 | 0 | 90 | 10007.5434 |
        """
        import math as _math
        lat1 = _math.radians(float(latitude))
        lon1 = _math.radians(float(longitude))
        theta = _math.radians(float(bearing_degrees))
        delta = float(distance_km) / 6371.0
        lat2 = _math.asin(_math.sin(lat1) * _math.cos(delta)
                          + _math.cos(lat1) * _math.sin(delta) * _math.cos(theta))
        lon2 = lon1 + _math.atan2(_math.sin(theta) * _math.sin(delta) * _math.cos(lat1),
                                  _math.cos(delta) - _math.sin(lat1) * _math.sin(lat2))
        lon2 = ((_math.degrees(lon2) + 540.0) % 360.0) - 180.0
        return {"latitude": round(_math.degrees(lat2), 6),
                "longitude": round(lon2, 6)}
