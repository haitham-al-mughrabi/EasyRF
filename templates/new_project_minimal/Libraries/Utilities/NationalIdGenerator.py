import random
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class NationalIdGenerator:
    """
    Robot Framework library for generating Saudi National IDs (citizens)
    and Iqama numbers (residents).

    Both are 10-digit numbers validated with the Luhn checksum:
    - National ID starts with ``1``
    - Iqama starts with ``2``

    Examples:
    | ${id}= | Generate Saudi National ID |
    | ${iqama}= | Generate Saudi Iqama Number |
    | ${valid}= | Validate Saudi ID Number | ${id} |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    NATIONAL_ID_PREFIX = '1'
    IQAMA_PREFIX = '2'
    ID_LENGTH = 10

    @staticmethod
    def _luhn_check_digit(number_without_check: str) -> str:
        """Calculate the Luhn check digit for the given numeric string."""
        total = 0
        # When the check digit is appended, the rightmost body digit is doubled.
        for i, digit in enumerate(reversed(number_without_check)):
            value = int(digit)
            if i % 2 == 0:
                value *= 2
                if value > 9:
                    value -= 9
            total += value
        return str((10 - (total % 10)) % 10)

    @classmethod
    def _build_id(cls, prefix: str) -> str:
        """Build a full Luhn-valid 10-digit ID with the given prefix."""
        body = prefix + ''.join(random.choices('0123456789', k=cls.ID_LENGTH - len(prefix) - 1))
        return body + cls._luhn_check_digit(body)

    @keyword("Generate Saudi National ID")
    def generate_saudi_national_id(self) -> str:
        """
        Generates a Luhn-valid 10-digit Saudi National ID (starts with 1).

        Returns:
            National ID string.

        Example:
        | ${id}= | Generate Saudi National ID |
        """
        return self._build_id(self.NATIONAL_ID_PREFIX)

    @keyword("Generate Saudi Iqama Number")
    def generate_saudi_iqama_number(self) -> str:
        """
        Generates a Luhn-valid 10-digit Saudi Iqama number (starts with 2).

        Returns:
            Iqama number string.

        Example:
        | ${iqama}= | Generate Saudi Iqama Number |
        """
        return self._build_id(self.IQAMA_PREFIX)

    @keyword("Generate Saudi ID Number")
    def generate_saudi_id_number(self, id_type: str = 'national_id') -> str:
        """
        Generates a Saudi ID number of the requested type.

        Args:
            id_type: ``national_id`` (starts with 1) or ``iqama`` (starts with 2).

        Returns:
            Luhn-valid 10-digit ID string.

        Example:
        | ${id}= | Generate Saudi ID Number | iqama |
        """
        normalized = str(id_type).strip().lower()
        if normalized in ('national_id', 'national', 'citizen', '1'):
            return self.generate_saudi_national_id()
        if normalized in ('iqama', 'resident', '2'):
            return self.generate_saudi_iqama_number()
        raise ValueError(f"Invalid id_type '{id_type}'. Use 'national_id' or 'iqama'.")

    @keyword("Generate Multiple Saudi ID Numbers")
    def generate_multiple_saudi_id_numbers(self, count=5, id_type: str = 'national_id'):
        """
        Generates multiple unique Saudi ID numbers.

        Args:
            count: How many IDs to generate.
            id_type: ``national_id`` or ``iqama``.

        Returns:
            List of ID strings.

        Example:
        | @{ids}= | Generate Multiple Saudi ID Numbers | count=10 | id_type=national_id |
        """
        generated = set()
        attempts = 0
        target = int(count)
        while len(generated) < target:
            generated.add(self.generate_saudi_id_number(id_type))
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique IDs.")
        return list(generated)

    @keyword("Validate Saudi ID Number")
    def validate_saudi_id_number(self, id_number, id_type: str = 'any') -> bool:
        """
        Validates format and Luhn checksum of a Saudi ID number.

        Args:
            id_number: The 10-digit ID to validate.
            id_type: ``national_id``, ``iqama``, or ``any``.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Saudi ID Number | ${id} |
        """
        digits = str(id_number).strip()
        if len(digits) != self.ID_LENGTH or not digits.isdigit():
            return False
        normalized = str(id_type).strip().lower()
        if normalized in ('national_id', 'national', 'citizen', '1') and not digits.startswith('1'):
            return False
        if normalized in ('iqama', 'resident', '2') and not digits.startswith('2'):
            return False
        return self._luhn_check_digit(digits[:-1]) == digits[-1]
