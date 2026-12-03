import random
import time
import uuid
from typing import List
from robot.api.deco import keyword, library
from Libraries.Variables.Names import (
    arabic_first_names,
    english_first_names,
    arabic_last_names,
    english_last_names,
)
from Libraries.Utilities.EmailGenerator import EmailGenerator
from Libraries.Utilities.SaudiPhoneNumberGenerator import SaudiPhoneNumberGenerator
from Libraries.Utilities.NationalIdGenerator import NationalIdGenerator
from Libraries.Utilities.NationalityGenerator import NationalityGenerator
from Libraries.Utilities.BirthdateGenerator import BirthdateGenerator
from Libraries.Utilities.SaudiAddressGenerator import SaudiAddressGenerator


@library(doc_format='ROBOT')
class IdentityGenerator:
    """
    Robot Framework library for generating test identities:
    unique IDs, OTP codes and complete random person profiles
    composed from the other data generators.

    Examples:
    | ${uuid}= | Generate UUID |
    | ${otp}= | Generate OTP Code |
    | ${person}= | Generate Random Person | language=ar |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    def __init__(self):
        self.arabic_first_names = arabic_first_names
        self.english_first_names = english_first_names
        self.arabic_last_names = arabic_last_names
        self.english_last_names = english_last_names
        self.email_generator = EmailGenerator()
        self.phone_generator = SaudiPhoneNumberGenerator()
        self.id_generator = NationalIdGenerator()
        self.nationality_generator = NationalityGenerator()
        self.birthdate_generator = BirthdateGenerator()
        self.address_generator = SaudiAddressGenerator()

    @keyword("Generate UUID")
    def generate_uuid(self) -> str:
        """
        Generates a random UUID4 string.

        Returns:
            UUID string.

        Example:
        | ${uuid}= | Generate UUID |
        """
        return str(uuid.uuid4())

    @keyword("Generate Unique ID")
    def generate_unique_id(self, prefix: str = "id") -> str:
        """
        Generates a timestamp-based unique ID, safe for test-run isolation.

        Args:
            prefix: Prefix for the generated ID.

        Returns:
            Unique ID string.

        Example:
        | ${uid}= | Generate Unique ID | prefix=order |
        """
        micros = int(time.time() * 1000000)
        rand = "".join(random.choices("0123456789", k=4))
        return f"{prefix}_{micros}_{rand}"

    @keyword("Generate OTP Code")
    def generate_otp_code(self, digits=6) -> str:
        """
        Generates a numeric one-time-passcode string.

        Args:
            digits: Number of digits (default 6).

        Returns:
            OTP string (kept as string to preserve leading zeros).

        Example:
        | ${otp}= | Generate OTP Code | digits=4 |
        """
        length = int(digits)
        if length < 1:
            raise ValueError("digits must be at least 1.")
        return "".join(random.choices("0123456789", k=length))

    @keyword("Generate Random Full Name")
    def generate_random_full_name(self, language: str = "en") -> str:
        """
        Generates a random full name.

        Args:
            language: ``en`` for English, ``ar`` for Arabic.

        Returns:
            Full name string.

        Example:
        | ${name}= | Generate Random Full Name | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            return f"{random.choice(self.arabic_first_names)} {random.choice(self.arabic_last_names)}"
        if normalized == "en":
            return f"{random.choice(self.english_first_names)} {random.choice(self.english_last_names)}"
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate Random Person")
    def generate_random_person(self, language: str = "en",
                               id_type: str = "national_id") -> dict:
        """
        Generates a complete random person profile for form testing.

        Args:
            language: ``en`` or ``ar`` name language.
            id_type: ``national_id`` or ``iqama`` for the identity number.

        Returns:
            Dictionary with first_name, last_name, full_name, email,
            mobile, id_number, birthdate, nationality and address.

        Example:
        | ${person}= | Generate Random Person | language=ar | id_type=iqama |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            first_name = random.choice(self.arabic_first_names)
            last_name = random.choice(self.arabic_last_names)
        elif normalized == "en":
            first_name = random.choice(self.english_first_names)
            last_name = random.choice(self.english_last_names)
        else:
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

        email = (
            self.email_generator.generate_email_with_pattern(first_name, last_name)
            if normalized == "en"
            else self.email_generator.generate_random_email()
        )

        return {
            "first_name": first_name,
            "last_name": last_name,
            "full_name": f"{first_name} {last_name}",
            "email": email,
            "mobile": self.phone_generator.generate_mobile_number(),
            "id_number": self.id_generator.generate_saudi_id_number(id_type=id_type),
            "birthdate": self.birthdate_generator.generate_adult_birthdate(),
            "nationality": self.nationality_generator.generate_random_nationality(),
            "address": self.address_generator.generate_complete_address(),
        }

    @keyword("Generate Multiple Random Persons")
    def generate_multiple_random_persons(self, count=3, language: str = "en") -> List[dict]:
        """
        Generates multiple random person profiles.

        Args:
            count: How many profiles to generate.
            language: ``en`` or ``ar`` name language.

        Returns:
            List of person dictionaries.

        Example:
        | @{people}= | Generate Multiple Random Persons | count=5 |
        """
        return [self.generate_random_person(language=language) for _ in range(int(count))]

    @keyword("Generate Backup Codes")
    def generate_backup_codes(self, count: int = 10, groups: int = 2,
                              group_length: int = 4) -> List[str]:
        """
        Generates 2FA-style backup/recovery codes (e.g. ``X7K2-Q9MD``).

        Args:
            count: How many codes to generate.
            groups: Dash-separated groups per code.
            group_length: Characters per group.

        Returns:
            List of backup code strings.

        Example:
        | @{codes}= | Generate Backup Codes |
        """
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        codes = set()
        attempts = 0
        target = int(count)
        while len(codes) < target:
            code = "-".join("".join(random.choices(alphabet, k=int(group_length)))
                            for _ in range(int(groups)))
            codes.add(code)
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique backup codes.")
        return list(codes)

    @keyword("Generate VCard")
    def generate_vcard(self, language: str = "en") -> dict:
        """
        Generates a vCard 3.0 contact card for a random person
        (QR business-card / contact-import testing).

        Args:
            language: ``en`` or ``ar`` name language.

        Returns:
            Dictionary with person and vcard (multi-line string).

        Example:
        | ${card}= | Generate VCard |
        """
        import re
        person = self.generate_random_person(language=language)
        address = person["address"]
        birth_digits = re.sub(r"\D", "", str(person["birthdate"]))
        lines = [
            "BEGIN:VCARD",
            "VERSION:3.0",
            f"N:{person['last_name']};{person['first_name']};;;",
            f"FN:{person['full_name']}",
            f"TEL;TYPE=CELL:{person['mobile']}",
            f"EMAIL:{person['email']}",
            f"ADR:;;{address['street_name']} {address['building_number']};"
            f"{address['city']};;{address['postal_code']};Saudi Arabia",
            f"BDAY:{birth_digits}",
            "END:VCARD",
        ]
        return {"person": person, "vcard": "\n".join(lines)}

    @staticmethod
    def _totp_code(secret_base32: str, at: float = None, digits: int = 6,
                   period: int = 30) -> str:
        """Compute an RFC 6238 TOTP code (SHA1) for a Unix timestamp."""
        import base64
        import hashlib
        import hmac
        import struct
        import time
        key = base64.b32decode(str(secret_base32).strip().upper())
        counter = int((time.time() if at is None else at) / int(period))
        digest = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
        offset = digest[-1] & 0x0F
        code = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
        return str(code % (10 ** int(digits))).zfill(int(digits))

    @keyword("Generate TOTP Secret")
    def generate_totp_secret(self) -> str:
        """
        Generates a random Base32 TOTP secret (160-bit, authenticator-ready).

        Returns:
            Base32 secret string.

        Example:
        | ${secret}= | Generate TOTP Secret |
        """
        import base64
        return base64.b32encode(random.randbytes(20)).decode("ascii")

    @keyword("Get Current TOTP Code")
    def get_current_totp_code(self, secret, digits: int = 6, period: int = 30) -> str:
        """
        Computes the current RFC 6238 TOTP code for a secret.

        Args:
            secret: Base32 TOTP secret.
            digits: Code digits (usually 6).
            period: Time-step seconds (usually 30).

        Returns:
            OTP code string.

        Example:
        | ${code}= | Get Current TOTP Code | ${secret} |
        """
        return self._totp_code(secret, digits=digits, period=period)

    @keyword("Validate TOTP Code")
    def validate_totp_code(self, secret, code, digits: int = 6,
                           period: int = 30, window: int = 1) -> bool:
        """
        Validates a TOTP code against adjacent time windows (clock drift).

        Args:
            secret: Base32 TOTP secret.
            code: Code to validate.
            digits: Code digits.
            period: Time-step seconds.
            window: Steps checked before/after now.

        Returns:
            True if the code matches any window, False otherwise.

        Example:
        | ${valid}= | Validate TOTP Code | ${secret} | ${code} |
        """
        import time
        now = time.time()
        for step in range(-int(window), int(window) + 1):
            if self._totp_code(secret, at=now + step * int(period),
                               digits=digits, period=period) == str(code).strip():
                return True
        return False

    @keyword("Generate Emergency Contact")
    def generate_emergency_contact(self) -> dict:
        """
        Generates an emergency-contact dictionary (name + relation + mobile).

        Returns:
            Dictionary with name, relationship and mobile keys.

        Example:
        | ${contact}= | Generate Emergency Contact |
        """
        return {
            "name": f"{random.choice(self.english_first_names)} {random.choice(self.english_last_names)}",
            "relationship": random.choice(["Mother", "Father", "Spouse", "Brother", "Sister", "Friend"]),
            "mobile": self.phone_generator.generate_mobile_number(),
        }

    @staticmethod
    def _hotp_code(secret_base32: str, counter: int, digits: int = 6) -> str:
        """Compute an RFC 4226 HOTP code (SHA1) for a counter value."""
        import base64
        import hashlib
        import hmac
        import struct
        key = base64.b32decode(str(secret_base32).strip().upper())
        digest = hmac.new(key, struct.pack(">Q", int(counter)), hashlib.sha1).digest()
        offset = digest[-1] & 0x0F
        code = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
        return str(code % (10 ** int(digits))).zfill(int(digits))

    @keyword("Get HOTP Code")
    def get_hotp_code(self, secret, counter: int, digits: int = 6) -> str:
        """
        Computes an RFC 4226 HOTP code for a counter value
        (hardware-token style, no clock involved).

        Args:
            secret: Base32 secret (see Generate TOTP Secret).
            counter: Counter value.
            digits: Code digits (usually 6).

        Returns:
            OTP code string.

        Example:
        | ${code}= | Get HOTP Code | ${secret} | counter=1 |
        """
        return self._hotp_code(secret, counter=counter, digits=digits)

    @keyword("Validate HOTP Code")
    def validate_hotp_code(self, secret, code, counter: int,
                           window: int = 3) -> dict:
        """
        Validates an HOTP code against a forward counter window.

        Args:
            secret: Base32 secret.
            code: Code to validate.
            counter: Last known counter value.
            window: How many counters ahead to accept.

        Returns:
            Dictionary with valid (bool) and matched_counter (or None).

        Example:
        | ${res}= | Validate HOTP Code | ${secret} | ${code} | 41 |
        """
        target = str(code).strip()
        for step in range(int(window) + 1):
            candidate = int(counter) + step
            if self._hotp_code(secret, counter=candidate) == target:
                return {"valid": True, "matched_counter": candidate}
        return {"valid": False, "matched_counter": None}

    @staticmethod
    def _uuidv7_int(timestamp_ms: int, rand_a: int, rand_b: int) -> int:
        """Assemble a UUIDv7 (RFC 9562 section 5.7) 128-bit integer."""
        return ((int(timestamp_ms) & 0xFFFFFFFFFFFF) << 80) | (0x7 << 76) | ((int(rand_a) & 0xFFF) << 64) | (0x2 << 62) | (int(rand_b) & 0x3FFFFFFFFFFFFFFF)

    @keyword("Generate UUIDv7")
    def generate_uuid_v7(self) -> str:
        """
        Generates a time-ordered UUIDv7 (RFC 9562): 48-bit millisecond
        timestamp, version nibble 0111, variant bits 10, 74 random bits.

        Returns:
            UUIDv7 string (xxxxxxxx-xxxx-7xxx-yxxx-xxxxxxxxxxxx).

        Example:
        | ${uuid7}= | Generate UUIDv7 |
        """
        import secrets as _secrets
        import time as _time
        import uuid as _uuid
        value = self._uuidv7_int(int(_time.time() * 1000),
                                 _secrets.randbits(12), _secrets.randbits(62))
        return str(_uuid.UUID(int=value))

    @keyword("Validate UUIDv7")
    def validate_uuid_v7(self, value) -> bool:
        """
        Validates UUIDv7 structure (parseable, version nibble 7,
        RFC 4122 variant).

        Args:
            value: UUID string to validate.

        Returns:
            True if it is a structurally valid v7 UUID, False otherwise.

        Example:
        | ${valid}= | Validate UUIDv7 | ${uuid7} |
        """
        import uuid as _uuid
        try:
            parsed = _uuid.UUID(str(value).strip())
        except (ValueError, AttributeError):
            return False
        return parsed.version == 7 and parsed.variant == _uuid.RFC_4122

    @keyword("Validate UUID")
    def validate_uuid(self, value) -> bool:
        """
        Validates any RFC 4122 UUID version (1-8) by parsing it.

        Args:
            value: UUID string to validate.

        Returns:
            True if parseable with a version nibble of 1-8, False otherwise.

        Example:
        | ${valid}= | Validate UUID | ${uuid} |
        """
        import uuid as _uuid
        try:
            parsed = _uuid.UUID(str(value).strip())
        except (ValueError, AttributeError):
            return False
        return parsed.version in (1, 2, 3, 4, 5, 6, 7, 8)

    ULID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

    @keyword("Generate ULID")
    def generate_ulid(self, timestamp_ms: int = None) -> str:
        """
        Generates a ULID (48-bit millisecond timestamp + 80 random
        bits, Crockford base32): lexicographically sortable, e.g.
        ``01ARZ3NDEKTSV4RRFFQ69G5FAV`` shaped.

        Args:
            timestamp_ms: Millisecond timestamp (now when omitted).

        Returns:
            26-character ULID string.

        Example:
        | ${ulid}= | Generate ULID |
        """
        import time as _time
        moment = int(timestamp_ms) if timestamp_ms is not None else int(_time.time() * 1000)
        if not 0 <= moment < 2 ** 48:
            raise ValueError("timestamp_ms must fit in 48 bits.")
        import secrets as _secrets
        randomness = int.from_bytes(_secrets.token_bytes(10), "big")
        chars = []
        time_part, rand_part = moment, randomness
        for _ in range(16):
            chars.append(self.ULID_ALPHABET[rand_part & 31])
            rand_part >>= 5
        for _ in range(10):
            chars.append(self.ULID_ALPHABET[time_part & 31])
            time_part >>= 5
        return "".join(reversed(chars))

    @keyword("Decode ULID")
    def decode_ulid(self, ulid: str) -> dict:
        """
        Decodes a ULID to its millisecond timestamp (UTC ISO-8601
        included) and randomness hex.

        Args:
            ulid: ULID string to decode.

        Returns:
            Dictionary with ulid, timestamp_ms, timestamp_utc and
            randomness_hex keys.

        Example:
        | ${dec}= | Decode ULID | ${ulid} |
        """
        text = str(ulid).strip().upper()
        if len(text) != 26 or any(c not in self.ULID_ALPHABET for c in text):
            raise ValueError(f"Invalid ULID '{ulid}'.")
        from datetime import datetime as _dt, timezone as _tz
        timestamp_ms, randomness = 0, 0
        for char in text[:10]:
            timestamp_ms = timestamp_ms * 32 + self.ULID_ALPHABET.index(char)
        for char in text[10:]:
            randomness = randomness * 32 + self.ULID_ALPHABET.index(char)
        moment = _dt.fromtimestamp(timestamp_ms / 1000.0, tz=_tz.utc)
        return {"ulid": text, "timestamp_ms": timestamp_ms,
                "timestamp_utc": moment.strftime("%Y-%m-%dT%H:%M:%S.") + f"{timestamp_ms % 1000:03d}Z",
                "randomness_hex": f"{randomness:020x}"}

    @keyword("Validate ULID")
    def validate_ulid(self, value) -> bool:
        """
        Validates ULID structure (26 Crockford base32 chars).

        Args:
            value: ULID string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ULID | ${ulid} |
        """
        try:
            self.decode_ulid(value)
            return True
        except ValueError:
            return False

    @keyword("Generate UUID v5")
    def generate_uuid_v5(self, name: str, namespace: str = "dns") -> str:
        """
        Generates a deterministic RFC 4122 version-5 UUID (SHA-1 of
        namespace + name), e.g. the DNS/python.org UUID is
        ``886313e1-3b8a-5372-9b90-0c9aee199e5d``.

        Args:
            name: Name string (e.g. ``python.org``).
            namespace: ``dns``, ``url``, ``oid`` or ``x500`` (default dns).

        Returns:
            UUID string (same inputs always give the same UUID).

        Example:
        | ${uuid5}= | Generate UUID v5 | python.org |
        """
        import uuid as _uuid
        spaces = {"dns": _uuid.NAMESPACE_DNS, "url": _uuid.NAMESPACE_URL,
                  "oid": _uuid.NAMESPACE_OID, "x500": _uuid.NAMESPACE_X500}
        key = str(namespace).strip().lower()
        if key not in spaces:
            raise ValueError("namespace must be dns, url, oid or x500.")
        return str(_uuid.uuid5(spaces[key], str(name)))

    @keyword("Mask Name")
    def mask_name(self, full_name: str) -> str:
        """
        Masks a personal name for safe logs (keeps the first and
        last characters, e.g. ``Mohammed`` becomes ``M*******d``).

        Args:
            full_name: Name to mask (each whitespace-separated part
                masked separately).

        Returns:
            Masked name string.

        Example:
        | ${masked}= | Mask Name | Mohammed Ali |
        """
        text = str(full_name).strip()
        if not text:
            raise ValueError("full_name must not be empty.")
        masked = []
        for part in text.split():
            if len(part) <= 2:
                masked.append("*" * len(part))
            else:
                masked.append(part[0] + "*" * (len(part) - 2) + part[-1])
        return " ".join(masked)

    @keyword("Generate TOTP URI")
    def generate_totp_uri(self, account: str, issuer: str = "EasyRF",
                          secret: str = None, digits: int = 6,
                          period: int = 30) -> str:
        """
        Builds an ``otpauth://`` TOTP URI for authenticator apps
        (label ``issuer:account``, secret/issuer/digits/period params).

        Args:
            account: Account name (e.g. user email).
            issuer: Provider name (default EasyRF).
            secret: Base32 secret (random when omitted).
            digits: Code digits 6 or 8 (default 6).
            period: Time step seconds (default 30).

        Returns:
            otpauth URI string.

        Example:
        | ${uri}= | Generate TOTP URI | user@example.com |
        """
        from urllib.parse import quote as _quote
        name = str(account).strip()
        provider = str(issuer).strip()
        if not name or not provider:
            raise ValueError("account and issuer must not be empty.")
        code = self.generate_totp_secret() if secret is None else str(secret).strip().upper()
        import re as _re
        if not _re.fullmatch(r"[A-Z2-7]+=*", code):
            raise ValueError("secret must be Base32.")
        if int(digits) not in (6, 8):
            raise ValueError("digits must be 6 or 8.")
        if int(period) < 1:
            raise ValueError("period must be >= 1.")
        label = f"{_quote(provider, safe='')}:{_quote(name, safe='')}"
        return (f"otpauth://totp/{label}?secret={code}"
                f"&issuer={_quote(provider, safe='')}&digits={int(digits)}&period={int(period)}")
