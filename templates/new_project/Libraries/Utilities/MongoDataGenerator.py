import random
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class MongoDataGenerator:
    """
    Robot Framework library for MongoDB ObjectId test data:
    12-byte identifiers (4-byte big-endian Unix timestamp +
    5 random bytes + 3 random counter bytes), hex-encoded.

    Note: the counter segment is random per ID (real drivers use an
    incrementing counter); timestamps are exact.

    Examples:
    | ${oid}= | Generate ObjectId |
    | ${ts}= | Get ObjectId Timestamp | ${oid} |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    @keyword("Generate ObjectId")
    def generate_object_id(self) -> str:
        """
        Generates a 24-hex-character ObjectId string.

        Returns:
            ObjectId string.

        Example:
        | ${oid}= | Generate ObjectId |
        """
        import secrets as _secrets
        import time as _time
        raw = (int(_time.time()).to_bytes(4, "big") + _secrets.token_bytes(5)
               + _secrets.randbits(24).to_bytes(3, "big"))
        return raw.hex()

    @keyword("Get ObjectId Timestamp")
    def get_object_id_timestamp(self, object_id: str) -> int:
        """
        Extracts the embedded Unix timestamp from an ObjectId.

        Args:
            object_id: 24-hex-character ObjectId string.

        Returns:
            Unix timestamp integer (seconds).

        Example:
        | ${ts}= | Get ObjectId Timestamp | ${oid} |
        """
        text = str(object_id).strip().lower()
        if len(text) != 24 or any(c not in "0123456789abcdef" for c in text):
            raise ValueError("ObjectId must be 24 hex characters.")
        return int.from_bytes(bytes.fromhex(text[:8]), "big")

    @keyword("Validate ObjectId")
    def validate_object_id(self, object_id) -> bool:
        """
        Validates ObjectId shape (24 lowercase/uppercase hex chars).

        Args:
            object_id: Value to validate.

        Returns:
            True if well-formed, False otherwise.

        Example:
        | ${valid}= | Validate ObjectId | ${oid} |
        """
        text = str(object_id).strip()
        return len(text) == 24 and all(c in "0123456789abcdefABCDEF" for c in text)
