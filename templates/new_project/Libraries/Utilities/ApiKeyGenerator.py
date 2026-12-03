import base64
import random
import secrets
import string
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class ApiKeyGenerator:
    """
    Robot Framework library for generating API test credentials:
    API keys, bearer tokens, hex tokens, basic-auth headers and
    OAuth-style client credential pairs.

    All values are random test data (not signed/registered tokens).

    Examples:
    | ${key}= | Generate API Key | env=test |
    | ${token}= | Generate Bearer Token |
    | ${header}= | Generate Basic Auth Header | admin | secret |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    @keyword("Generate API Key")
    def generate_api_key(self, prefix: str = "sk", env: str = "test",
                         length: int = 32) -> str:
        """
        Generates an API key in the style ``sk_test_<random>``.

        Args:
            prefix: Key prefix (e.g. ``sk``, ``pk``, ``api``).
            env: Environment segment (``test`` or ``live``).
            length: Random part length.

        Returns:
            API key string.

        Example:
        | ${key}= | Generate API Key | prefix=pk | env=live |
        """
        alphabet = string.ascii_letters + string.digits
        token = "".join(secrets.choice(alphabet) for _ in range(int(length)))
        return f"{prefix}_{env}_{token}"

    @keyword("Generate Bearer Token")
    def generate_bearer_token(self, with_scheme: bool = True, length: int = 32) -> str:
        """
        Generates a random URL-safe bearer token.

        Args:
            with_scheme: Prepend the ``Bearer `` scheme.
            length: Approximate random part length.

        Returns:
            Token string.

        Example:
        | ${token}= | Generate Bearer Token |
        """
        token = secrets.token_urlsafe(int(length))
        return f"Bearer {token}" if with_scheme else token

    @keyword("Generate Hex Token")
    def generate_hex_token(self, bytes_length: int = 16) -> str:
        """
        Generates a random hex token (e.g. webhook secrets, salts).

        Args:
            bytes_length: Random bytes (hex string is twice as long).

        Returns:
            Hex string.

        Example:
        | ${secret}= | Generate Hex Token |
        """
        return secrets.token_hex(int(bytes_length))

    @keyword("Generate Basic Auth Header")
    def generate_basic_auth_header(self, username: str = "admin",
                                   password: str = None) -> str:
        """
        Builds a ``Basic base64(user:pass)`` authorization header value.

        Args:
            username: Basic-auth username.
            password: Password (random one is generated if omitted).

        Returns:
            Authorization header value.

        Example:
        | ${header}= | Generate Basic Auth Header | tester |
        """
        pwd = password if password is not None else self.generate_hex_token(bytes_length=12)
        raw = f"{username}:{pwd}".encode("utf-8")
        return "Basic " + base64.b64encode(raw).decode("ascii")

    @keyword("Generate Client Credentials")
    def generate_client_credentials(self, client_id_prefix: str = "client") -> dict:
        """
        Generates an OAuth-style client id/secret pair.

        Args:
            client_id_prefix: Prefix for the client id.

        Returns:
            Dictionary with client_id and client_secret.

        Example:
        | ${creds}= | Generate Client Credentials |
        """
        suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
        return {
            "client_id": f"{client_id_prefix}_{suffix}",
            "client_secret": self.generate_hex_token(bytes_length=24),
        }

    @keyword("Generate JWT Like Token")
    def generate_jwt_like_token(self) -> str:
        """
        Generates a structurally JWT-shaped (header.payload.signature)
        unsigned test token. The payload is NOT signed — test use only.

        Returns:
            JWT-shaped string.

        Example:
        | ${jwt}= | Generate JWT Like Token |
        """
        import json
        import time

        def segment(payload: dict) -> str:
            raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")

        header = segment({"alg": "HS256", "typ": "JWT"})
        payload = segment({
            "sub": "".join(random.choices(string.ascii_lowercase + string.digits, k=12)),
            "iat": int(time.time()),
            "exp": int(time.time()) + 3600,
        })
        signature = secrets.token_urlsafe(32).replace("-", "a").replace("_", "b")
        return f"{header}.{payload}.{signature}"

    @keyword("Generate Test JWT")
    def generate_test_jwt(self, subject: str = None, roles=None,
                          expiry_hours: int = 1) -> str:
        """
        Generates an unsigned JWT-shaped test token with custom claims
        for RBAC testing (NOT signed — test use only).

        Args:
            subject: Subject claim (random id when omitted).
            roles: Role list or single role (random subset when omitted).
            expiry_hours: Hours until exp claim.

        Returns:
            JWT-shaped string.

        Example:
        | ${jwt}= | Generate Test JWT | roles=admin |
        """
        import json
        import time

        def segment(payload: dict) -> str:
            raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")

        if roles is None:
            pool = ["admin", "manager", "user", "auditor"]
            roles = random.sample(pool, random.randint(1, 2))
        elif isinstance(roles, str):
            roles = [roles]
        header = segment({"alg": "HS256", "typ": "JWT"})
        payload = segment({
            "sub": subject or "".join(random.choices(string.ascii_lowercase + string.digits, k=12)),
            "roles": list(roles),
            "iat": int(time.time()),
            "exp": int(time.time()) + int(expiry_hours) * 3600,
        })
        signature = secrets.token_urlsafe(32).replace("-", "a").replace("_", "b")
        return f"{header}.{payload}.{signature}"

    @keyword("Generate License Key")
    def generate_license_key(self, segments: int = 5, segment_length: int = 5) -> str:
        """
        Generates a software license key (XXXXX-XXXXX-... groups).

        Args:
            segments: Number of dash-separated groups.
            segment_length: Characters per group.

        Returns:
            License key string.

        Example:
        | ${key}= | Generate License Key |
        """
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        return "-".join("".join(random.choices(alphabet, k=int(segment_length)))
                        for _ in range(int(segments)))

    @keyword("Sign Webhook Payload")
    def sign_webhook_payload(self, secret: str, payload) -> str:
        """
        Signs a webhook payload with HMAC-SHA256 (hex digest).

        Args:
            secret: Shared webhook secret.
            payload: Payload string (or bytes).

        Returns:
            Lowercase hex signature string.

        Example:
        | ${sig}= | Sign Webhook Payload | ${secret} | ${body} |
        """
        import hashlib as _hashlib
        import hmac as _hmac
        body = payload if isinstance(payload, (bytes, bytearray)) else str(payload).encode("utf-8")
        return _hmac.new(str(secret).encode("utf-8"), body, _hashlib.sha256).hexdigest()

    @keyword("Verify Webhook Signature")
    def verify_webhook_signature(self, secret: str, payload, signature: str) -> bool:
        """
        Verifies a webhook HMAC-SHA256 signature with a timing-safe compare.

        Args:
            secret: Shared webhook secret.
            payload: Payload string (or bytes) as received.
            signature: Presented hex signature.

        Returns:
            True on match, False otherwise.

        Example:
        | ${ok}= | Verify Webhook Signature | ${secret} | ${body} | ${sig} |
        """
        import hmac as _hmac
        expected = self.sign_webhook_payload(secret, payload)
        return _hmac.compare_digest(expected, str(signature).strip().lower())
