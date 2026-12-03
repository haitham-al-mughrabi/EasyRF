import random
import uuid
from typing import List
from robot.api.deco import keyword, library
from Libraries.Utilities.TextDataGenerator import TextDataGenerator


@library(doc_format='ROBOT')
class DeviceDataGenerator:
    """
    Robot Framework library for generating mobile-device test data:
    IMEI numbers (valid Luhn check digit), serial numbers,
    advertising IDs and device models.

    IMEIs are structurally valid for testing (correct check digit),
    not assigned hardware identifiers.

    Examples:
    | ${imei}= | Generate IMEI |
    | ${device}= | Generate Device Details |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    ANDROID_MODELS = [
        "Samsung Galaxy S24", "Samsung Galaxy A54", "Xiaomi Redmi Note 13",
        "Xiaomi 14", "OnePlus 12", "Huawei Nova 12", "Honor Magic 6",
        "Google Pixel 8", "Infinix Note 40", "Tecno Spark 20",
    ]
    IOS_MODELS = ["iPhone 15", "iPhone 15 Pro", "iPhone 14", "iPhone 13"]
    # Sample Type Allocation Codes by vendor (format-plausible).
    SAMPLE_TACS = ["35000000", "35111111", "35209999", "35391805", "35824005",
                   "35925407", "86000000", "86111111"]

    @staticmethod
    def _luhn_check_digit(body: str) -> str:
        """Luhn check digit for the given numeric body."""
        total = 0
        for i, digit in enumerate(reversed(body)):
            value = int(digit)
            if i % 2 == 0:
                value *= 2
                if value > 9:
                    value -= 9
            total += value
        return str((10 - (total % 10)) % 10)

    @keyword("Generate IMEI")
    def generate_imei(self, tac: str = None) -> str:
        """
        Generates a 15-digit IMEI with a valid Luhn check digit.

        Args:
            tac: Optional 8-digit Type Allocation Code (random sample when omitted).

        Returns:
            15-digit IMEI string.

        Example:
        | ${imei}= | Generate IMEI |
        """
        code = str(tac).strip() if tac else random.choice(self.SAMPLE_TACS)
        if len(code) != 8 or not code.isdigit():
            raise ValueError("tac must be an 8-digit string.")
        body = code + "".join(random.choices("0123456789", k=6))
        return body + self._luhn_check_digit(body)

    @keyword("Validate IMEI")
    def validate_imei(self, imei) -> bool:
        """
        Validates IMEI structure (15 digits) and Luhn check digit.

        Args:
            imei: IMEI string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate IMEI | ${imei} |
        """
        text = str(imei).strip()
        return (len(text) == 15 and text.isdigit()
                and self._luhn_check_digit(text[:14]) == text[14])

    @keyword("Generate Serial Number")
    def generate_serial_number(self, prefix: str = "SN", length: int = 10) -> str:
        """
        Generates an alphanumeric device serial number.

        Args:
            prefix: Serial prefix.
            length: Random part length.

        Returns:
            Serial number string.

        Example:
        | ${sn}= | Generate Serial Number |
        """
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return f"{prefix}{''.join(random.choices(alphabet, k=int(length)))}"

    @keyword("Generate Advertising ID")
    def generate_advertising_id(self) -> str:
        """
        Generates a random advertising-ID shaped UUID (lowercase).

        Returns:
            Advertising ID string.

        Example:
        | ${adid}= | Generate Advertising ID |
        """
        import uuid
        return str(uuid.uuid4())

    @keyword("Generate Device Model")
    def generate_device_model(self, platform: str = "any") -> str:
        """
        Generates a random device model name.

        Args:
            platform: ``android``, ``ios`` or ``any``.

        Returns:
            Device model string.

        Example:
        | ${model}= | Generate Device Model | platform=ios |
        """
        normalized = str(platform).strip().lower()
        if normalized == "android":
            return random.choice(self.ANDROID_MODELS)
        if normalized == "ios":
            return random.choice(self.IOS_MODELS)
        if normalized == "any":
            return random.choice(self.ANDROID_MODELS + self.IOS_MODELS)
        raise ValueError(f"Unsupported platform '{platform}'. Use android, ios or any.")

    @keyword("Generate Device Details")
    def generate_device_details(self, platform: str = "any") -> dict:
        """
        Generates a complete device details dictionary.

        Args:
            platform: ``android``, ``ios`` or ``any``.

        Returns:
            Dictionary with platform, model, imei, serial_number
            and advertising_id.

        Example:
        | ${device}= | Generate Device Details |
        """
        normalized = str(platform).strip().lower()
        if normalized == "any":
            normalized = random.choice(["android", "ios"])
        return {
            "platform": normalized,
            "model": self.generate_device_model(platform=normalized),
            "imei": self.generate_imei(),
            "serial_number": self.generate_serial_number(),
            "advertising_id": self.generate_advertising_id(),
        }

    @keyword("Generate Multiple IMEIs")
    def generate_multiple_imeis(self, count=5) -> List[str]:
        """
        Generates multiple unique IMEIs.

        Args:
            count: How many IMEIs to generate.

        Returns:
            List of IMEI strings.

        Example:
        | @{imeis}= | Generate Multiple IMEIs | count=10 |
        """
        generated = set()
        target = int(count)
        attempts = 0
        while len(generated) < target:
            generated.add(self.generate_imei())
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique IMEIs.")
        return list(generated)

    @keyword("Generate ICCID")
    def generate_iccid(self) -> str:
        """
        Generates a 19-digit SIM ICCID (89 + 966 + serial + Luhn check).

        Returns:
            19-digit ICCID string.

        Example:
        | ${iccid}= | Generate ICCID |
        """
        body = "89966" + "".join(random.choices("0123456789", k=13))
        return body + self._luhn_check_digit(body)

    @keyword("Validate ICCID")
    def validate_iccid(self, iccid) -> bool:
        """
        Validates ICCID structure (19-20 digits, starts with 89)
        and Luhn check digit.

        Args:
            iccid: ICCID string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate ICCID | ${iccid} |
        """
        text = str(iccid).strip()
        if len(text) not in (19, 20) or not text.isdigit() or not text.startswith("89"):
            return False
        return self._luhn_check_digit(text[:-1]) == text[-1]

    @keyword("Generate IMSI")
    def generate_imsi(self) -> str:
        """
        Generates a 15-digit IMSI starting with Saudi MCC 420
        (MNC digits are format-plausible samples).

        Returns:
            15-digit IMSI string.

        Example:
        | ${imsi}= | Generate IMSI |
        """
        return "420" + "".join(random.choices("0123456789", k=12))

    @keyword("Validate IMSI")
    def validate_imsi(self, imsi) -> bool:
        """
        Validates IMSI structure (15 digits, Saudi MCC 420).

        Args:
            imsi: IMSI string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate IMSI | ${imsi} |
        """
        text = str(imsi).strip()
        return len(text) == 15 and text.isdigit() and text.startswith("420")

    @keyword("Generate OS Version")
    def generate_os_version(self, platform: str = "android") -> dict:
        """
        Generates a mobile OS version (Android with API level, or iOS).

        Args:
            platform: ``android`` or ``ios``.

        Returns:
            Dictionary with platform, version and api_level (Android only).

        Example:
        | ${os}= | Generate OS Version | platform=ios |
        """
        normalized = str(platform).strip().lower()
        if normalized == "android":
            version, api = random.choice([(12, 31), (13, 33), (14, 34), (15, 35)])
            return {"platform": "android", "version": str(version), "api_level": api}
        if normalized == "ios":
            return {"platform": "ios",
                    "version": f"{random.randint(16, 18)}.{random.randint(0, 6)}"}
        raise ValueError(f"Unsupported platform '{platform}'. Use android or ios.")

    @keyword("Generate Push Payload")
    def generate_push_payload(self) -> dict:
        """
        Generates a push-notification payload dictionary for mobile testing.

        Returns:
            Dictionary with title, body, badge, sound and data
            (screen + ref).

        Example:
        | ${push}= | Generate Push Payload |
        """
        text = TextDataGenerator()
        return {
            "title": random.choice(["New message", "Order shipped", "Payment received",
                                    "Appointment reminder", "Offer unlocked"]),
            "body": text.generate_lorem_sentence(),
            "badge": random.randint(1, 99),
            "sound": "default",
            "data": {
                "screen": random.choice(["orders", "inbox", "offers", "home"]),
                "ref": uuid.uuid4().hex[:8],
            },
        }

    @keyword("Generate PUK")
    def generate_puk(self) -> str:
        """
        Generates an 8-digit SIM PUK test value (no checksum exists for PUKs).

        Returns:
            8-digit PUK string.

        Example:
        | ${puk}= | Generate PUK |
        """
        return "".join(random.choices("0123456789", k=8))

    @keyword("Validate PUK")
    def validate_puk(self, puk) -> bool:
        """
        Validates PUK format (8 digits).

        Args:
            puk: PUK string to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate PUK | ${puk} |
        """
        return len(str(puk).strip()) == 8 and str(puk).strip().isdigit()

    @keyword("Generate Battery Status")
    def generate_battery_status(self) -> dict:
        """
        Generates a mobile battery status dictionary for device testing.

        Returns:
            Dictionary with level (0-100), charging and low_power_mode
            (on when not charging and level <= 20).

        Example:
        | ${battery}= | Generate Battery Status |
        """
        level = random.randint(0, 100)
        charging = random.choice([True, False])
        return {
            "level": level,
            "charging": charging,
            "low_power_mode": not charging and level <= 20,
        }

    @keyword("Generate Storage Info")
    def generate_storage_info(self) -> dict:
        """
        Generates device storage figures with reconciled free space.

        Returns:
            Dictionary with total_gb, used_gb and free_gb keys.

        Example:
        | ${storage}= | Generate Storage Info |
        """
        total = random.choice([64, 128, 256, 512])
        used = round(random.uniform(1, total - 1), 1)
        return {"total_gb": total, "used_gb": used,
                "free_gb": round(total - used, 1)}

    @keyword("Generate App Version")
    def generate_app_version(self) -> str:
        """
        Generates a semantic app version (major.minor.patch).

        Returns:
            Version string (e.g. ``4.12.3``).

        Example:
        | ${v}= | Generate App Version |
        """
        return (f"{random.randint(1, 9)}.{random.randint(0, 20)}."
                f"{random.randint(0, 20)}")

    @keyword("Is Newer Version")
    def is_newer_version(self, first: str, second: str) -> bool:
        """
        Compares semantic versions (for force-update testing).

        Args:
            first: Version string (e.g. ``4.12.3``).
            second: Version string to compare against.

        Returns:
            True if first is newer than second, False otherwise.

        Example:
        | ${update}= | Is Newer Version | 4.13.0 | 4.12.3 |
        """
        def parts(version: str):
            chunks = str(version).strip().split(".")
            if len(chunks) != 3 or not all(c.isdigit() for c in chunks):
                raise ValueError(f"Invalid version '{version}'. Use X.Y.Z.")
            return tuple(int(c) for c in chunks)
        return parts(first) > parts(second)

    @keyword("Generate Screen Resolution")
    def generate_screen_resolution(self) -> dict:
        """
        Generates a common mobile/tablet test viewport.

        Returns:
            Dictionary with width, height and device keys.

        Example:
        | ${screen}= | Generate Screen Resolution |
        """
        viewports = [
            (375, 667, "iPhone SE"), (390, 844, "iPhone 14"),
            (393, 852, "iPhone 15 Pro"), (360, 800, "Galaxy S23"),
            (412, 915, "Pixel 7"), (412, 892, "Pixel 6"),
            (360, 740, "Galaxy A32"), (768, 1024, "iPad"),
            (820, 1180, "iPad Air"), (1024, 1366, "iPad Pro"),
        ]
        width, height, device = random.choice(viewports)
        return {"width": width, "height": height, "device": device}
