import hashlib
import random
import re
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class CryptoDataGenerator:
    """
    Robot Framework library for generating crypto test data:
    Bitcoin addresses (P2PKH Base58Check and native SegWit Bech32),
    Ethereum addresses
    (format-valid, EIP-55 checksum not applied) and transaction hashes.

    Addresses are structurally valid for testing, not funded wallets.

    Examples:
    | ${btc}= | Generate BTC Address |
    | ${eth}= | Generate ETH Address |
    | ${tx}= | Generate Transaction Hash |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
    BTC_PATTERN = re.compile(r"^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$")
    ETH_PATTERN = re.compile(r"^0x[0-9a-fA-F]{40}$")
    TX_PATTERN = re.compile(r"^[0-9a-f]{64}$")

    @staticmethod
    def _base58_encode(payload: bytes, alphabet: str = None) -> str:
        """Encode bytes with Base58 (Bitcoin flavor by default; leading zeros -> first char)."""
        table = alphabet or CryptoDataGenerator.BASE58_ALPHABET
        value = int.from_bytes(payload, "big")
        encoded = ""
        while value > 0:
            value, remainder = divmod(value, 58)
            encoded = table[remainder] + encoded
        leading_ones = len(payload) - len(payload.lstrip(b"\x00"))
        return table[0] * leading_ones + encoded

    @staticmethod
    def _base58_decode(text: str, alphabet: str = None) -> bytes:
        """Decode a Base58 string back to bytes (Bitcoin flavor by default)."""
        table = alphabet or CryptoDataGenerator.BASE58_ALPHABET
        value = 0
        for char in text:
            value = value * 58 + table.index(char)
        raw = value.to_bytes((value.bit_length() + 7) // 8, "big") if value else b""
        leading_ones = len(text) - len(text.lstrip(table[0]))
        return b"\x00" * leading_ones + raw

    @keyword("Generate BTC Address")
    def generate_btc_address(self) -> str:
        """
        Generates a P2PKH Bitcoin address with a valid Base58Check checksum
        (version 0x00, starts with ``1``).

        Returns:
            BTC address string.

        Example:
        | ${btc}= | Generate BTC Address |
        """
        payload = b"\x00" + random.randbytes(20)
        checksum = hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
        return self._base58_encode(payload + checksum)

    @keyword("Validate BTC Address")
    def validate_btc_address(self, address) -> bool:
        """
        Validates a P2PKH Bitcoin address (charset, version, checksum).

        Args:
            address: BTC address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate BTC Address | ${btc} |
        """
        text = str(address).strip()
        if not self.BTC_PATTERN.match(text):
            return False
        try:
            decoded = self._base58_decode(text)
        except ValueError:
            return False
        if len(decoded) != 25 or decoded[0] != 0x00:
            return False
        checksum = hashlib.sha256(hashlib.sha256(decoded[:-4]).digest()).digest()[:4]
        return decoded[-4:] == checksum

    @keyword("Generate ETH Address")
    def generate_eth_address(self, checksummed: bool = False) -> str:
        """
        Generates an Ethereum address (``0x`` + 40 hex chars).

        Args:
            checksummed: Accepted for API compatibility; EIP-55 mixed-case
                checksums need Keccak (not in stdlib), so output is lowercase
                and documented as format-valid only.

        Returns:
            ETH address string.

        Example:
        | ${eth}= | Generate ETH Address |
        """
        return "0x" + "".join(random.choices("0123456789abcdef", k=40))

    @keyword("Validate ETH Address")
    def validate_eth_address(self, address) -> bool:
        """
        Validates Ethereum address format (``0x`` + 40 hex chars).

        Args:
            address: ETH address to validate.

        Returns:
            True if format-valid, False otherwise.

        Example:
        | ${valid}= | Validate ETH Address | ${eth} |
        """
        return bool(self.ETH_PATTERN.match(str(address).strip()))

    @keyword("Generate Transaction Hash")
    def generate_transaction_hash(self, prefix: str = "0x") -> str:
        """
        Generates a random transaction-hash shaped hex string.

        Args:
            prefix: Prefix prepended to the hash (``0x`` or empty).

        Returns:
            64-hex-char hash string.

        Example:
        | ${tx}= | Generate Transaction Hash |
        """
        return f"{prefix}{''.join(random.choices('0123456789abcdef', k=64))}"

    @keyword("Validate Transaction Hash")
    def validate_transaction_hash(self, tx_hash) -> bool:
        """
        Validates a transaction hash (64 lowercase hex chars, ``0x`` allowed).

        Args:
            tx_hash: Hash string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Transaction Hash | ${tx} |
        """
        text = str(tx_hash).strip().lower()
        if text.startswith("0x"):
            text = text[2:]
        return bool(self.TX_PATTERN.match(text))

    @keyword("Generate SOL Address")
    def generate_sol_address(self) -> str:
        """
        Generates a Solana address (Base58, 32 bytes, no checksum involved).

        Returns:
            Solana address string.

        Example:
        | ${sol}= | Generate SOL Address |
        """
        return self._base58_encode(random.randbytes(32))

    @keyword("Validate SOL Address")
    def validate_sol_address(self, address) -> bool:
        """
        Validates a Solana address (Base58 charset, decodes to 32 bytes).

        Args:
            address: Solana address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate SOL Address | ${sol} |
        """
        text = str(address).strip()
        if not text or any(c not in self.BASE58_ALPHABET for c in text):
            return False
        try:
            return len(self._base58_decode(text)) == 32
        except ValueError:
            return False

    @keyword("Detect Crypto Network")
    def detect_crypto_network(self, address) -> str:
        """
        Detects the network of a crypto address by shape
        (0x + 40 hex = ethereum, bc1/tb1 = bitcoin bech32, 1/3 = bitcoin,
        43-44 char Base58 = solana heuristic).

        Args:
            address: Address string to identify.

        Returns:
            ``ethereum``, ``bitcoin``, ``solana`` or ``Unknown``.

        Example:
        | ${net}= | Detect Crypto Network | ${address} |
        """
        text = str(address).strip()
        if self.ETH_PATTERN.match(text):
            return "ethereum"
        if text.lower().startswith(("bc1", "tb1")):
            return "bitcoin"
        if self.BTC_PATTERN.match(text):
            return "bitcoin"
        if re.fullmatch(r"[LM][a-km-zA-HJ-NP-Z1-9]{25,34}", text):
            return "litecoin"
        if re.fullmatch(r"D[a-km-zA-HJ-NP-Z1-9]{25,34}", text):
            return "dogecoin"
        if (text.startswith("r") and len(text) in range(25, 36)
                and all(c in self.XRP_ALPHABET for c in text)):
            return "ripple"
        if text and all(c in self.BASE58_ALPHABET for c in text) and len(text) in (43, 44):
            return "solana"
        return "Unknown"

    @keyword("Calculate Gas Fee")
    def calculate_gas_fee(self, gas_used: int = 21000, gas_price_gwei: float = 20.0) -> dict:
        """
        Calculates an EVM gas fee (fee = gas_used x gas_price).

        Args:
            gas_used: Gas units (21000 = standard transfer).
            gas_price_gwei: Gas price in gwei.

        Returns:
            Dictionary with gas_used, gas_price_gwei, fee_gwei and fee_eth.

        Example:
        | ${fee}= | Calculate Gas Fee | gas_used=21000 | gas_price_gwei=20 |
        """
        units = int(gas_used)
        price = float(gas_price_gwei)
        fee_gwei = units * price
        return {
            "gas_used": units,
            "gas_price_gwei": price,
            "fee_gwei": fee_gwei,
            "fee_eth": fee_gwei / 1e9,
        }

    BECH32_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"

    @staticmethod
    def _bech32_polymod(values) -> int:
        """BIP-173 checksum polymod over 5-bit values."""
        generator = [0x3B6A57B2, 0x26508E6D, 0x1EA119FA, 0x3D4233DD, 0x2A1462B3]
        check = 1
        for value in values:
            top = check >> 25
            check = ((check & 0x1FFFFFF) << 5) ^ value
            for i in range(5):
                if (top >> i) & 1:
                    check ^= generator[i]
        return check

    @staticmethod
    def _bech32_hrp_expand(hrp: str) -> list:
        """BIP-173 human-readable-part expansion for checksum input."""
        return [ord(c) >> 5 for c in hrp] + [0] + [ord(c) & 31 for c in hrp]

    @classmethod
    def _bech32_create_checksum(cls, hrp: str, data: list) -> list:
        """BIP-173 6-character checksum for an hrp + data payload."""
        polymod = cls._bech32_polymod(cls._bech32_hrp_expand(hrp) + list(data) + [0] * 6) ^ 1
        return [(polymod >> 5 * (5 - i)) & 31 for i in range(6)]

    @staticmethod
    def _convertbits(data, frombits: int, tobits: int, pad: bool = True):
        """BIP-173 power-of-two base conversion (returns None when invalid)."""
        accumulator, bits, result = 0, 0, []
        maxv = (1 << tobits) - 1
        for value in data:
            if value < 0 or (value >> frombits):
                return None
            accumulator = (accumulator << frombits) | value
            bits += frombits
            while bits >= tobits:
                bits -= tobits
                result.append((accumulator >> bits) & maxv)
        if pad:
            if bits:
                result.append((accumulator << (tobits - bits)) & maxv)
        elif bits >= frombits or ((accumulator << (tobits - bits)) & maxv):
            return None
        return result

    @keyword("Generate Segwit Address")
    def generate_segwit_address(self, hrp: str = "bc", witness_version: int = 0) -> str:
        """
        Generates a native SegWit (Bech32, BIP-173) address: random
        version-0 witness program (20 bytes) or 32 bytes for versions 1-16.

        Args:
            hrp: Human-readable part (``bc`` mainnet or ``tb`` testnet).
            witness_version: Witness version 0-16 (default 0).

        Returns:
            Bech32 address string (structurally valid test value,
            not a funded wallet).

        Example:
        | ${addr}= | Generate Segwit Address |
        """
        part = str(hrp).strip().lower()
        if part not in ("bc", "tb"):
            raise ValueError("hrp must be 'bc' (mainnet) or 'tb' (testnet).")
        version = int(witness_version)
        if not 0 <= version <= 16:
            raise ValueError("witness_version must be 0-16.")
        program = random.randbytes(20 if version == 0 else 32)
        data = [version] + self._convertbits(list(program), 8, 5)
        combined = data + self._bech32_create_checksum(part, data)
        return part + "1" + "".join(self.BECH32_CHARSET[d] for d in combined)

    @keyword("Decode Segwit Address")
    def decode_segwit_address(self, address: str) -> dict:
        """
        Decodes a native SegWit (Bech32, BIP-173) address into its
        human-readable part, witness version and witness program.

        Args:
            address: Bech32 address to decode.

        Returns:
            Dictionary with hrp, witness_version and program_hex keys.

        Example:
        | ${dec}= | Decode Segwit Address | bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4 |
        """
        text = str(address).strip()
        if not text or text.lower() != text and text.upper() != text:
            raise ValueError("Bech32 addresses must be all-lowercase or all-uppercase.")
        text = text.lower()
        if len(text) < 11 or len(text) > 90:
            raise ValueError("Bech32 address length must be 11-90 characters.")
        if any(c not in self.BECH32_CHARSET for c in text.split("1", 1)[-1]):
            raise ValueError("Invalid Bech32 data characters.")
        position = text.rfind("1")
        if position < 1 or position + 7 > len(text) or len(text) - position < 7:
            raise ValueError("Missing Bech32 separator or checksum.")
        hrp, payload = text[:position], text[position + 1:]
        if not hrp or any(ord(c) < 33 or ord(c) > 126 for c in hrp):
            raise ValueError("Invalid human-readable part.")
        try:
            data = [self.BECH32_CHARSET.index(c) for c in payload]
        except ValueError as exc:
            raise ValueError("Invalid Bech32 data characters.") from exc
        if self._bech32_polymod(self._bech32_hrp_expand(hrp) + data) != 1:
            raise ValueError("Invalid Bech32 checksum.")
        version, program = data[0], self._convertbits(data[1:-6], 5, 8, False)
        if version > 16 or program is None or not 2 <= len(program) <= 40:
            raise ValueError("Invalid witness program.")
        if version == 0 and len(program) not in (20, 32):
            raise ValueError("Version-0 program must be 20 or 32 bytes.")
        return {"hrp": hrp, "witness_version": version,
                "program_hex": bytes(program).hex()}

    @keyword("Validate Segwit Address")
    def validate_segwit_address(self, address, hrp: str = None) -> bool:
        """
        Validates a native SegWit (Bech32, BIP-173) address
        (charset, checksum, witness program rules). Without ``hrp``
        only ``bc``/``tb`` (Bitcoin) addresses pass; pass another
        hrp explicitly for other chains' test data.

        Args:
            address: Bech32 address to validate.
            hrp: Required human-readable part (default: bc or tb).

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Segwit Address | ${addr} |
        """
        try:
            decoded = self.decode_segwit_address(address)
        except ValueError:
            return False
        if hrp is not None:
            return decoded["hrp"] == str(hrp).strip().lower()
        return decoded["hrp"] in ("bc", "tb")

    @keyword("Generate WIF")
    def generate_wif(self, compressed: bool = True) -> str:
        """
        Generates a Wallet Import Format private key (0x80 prefix +
        32 random bytes, 0x01 suffix when compressed, 4-byte
        double-SHA256 checksum, Base58Check). Uncompressed keys start
        with ``5``; compressed keys start with ``K`` or ``L``.

        Args:
            compressed: Whether to use the compressed-key form (default True).

        Returns:
            WIF string (random test key, not a funded wallet;
            never import sample keys).

        Example:
        | ${wif}= | Generate WIF |
        """
        payload = b"\x80" + random.randbytes(32)
        if compressed:
            payload += b"\x01"
        checksum = hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
        return self._base58_encode(payload + checksum)

    @keyword("Validate WIF")
    def validate_wif(self, wif) -> bool:
        """
        Validates a Wallet Import Format key (Base58 charset, 0x80
        prefix, 32-byte key, 0x01 suffix exactly when 38 bytes,
        double-SHA256 checksum).

        Args:
            wif: WIF string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate WIF | ${wif} |
        """
        text = str(wif).strip()
        if not text or any(c not in self.BASE58_ALPHABET for c in text):
            return False
        try:
            decoded = self._base58_decode(text)
        except ValueError:
            return False
        if len(decoded) not in (37, 38) or decoded[0] != 0x80:
            return False
        if len(decoded) == 38 and decoded[-5] != 0x01:
            return False
        checksum = hashlib.sha256(hashlib.sha256(decoded[:-4]).digest()).digest()[:4]
        return decoded[-4:] == checksum

    XRP_ALPHABET = "rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz"

    @keyword("Generate XRP Address")
    def generate_xrp_address(self) -> str:
        """
        Generates a Ripple XRP address (version 0x00, starts with
        ``r``) with a valid Base58Check checksum (XRP alphabet).

        Returns:
            XRP address string (structurally valid test value,
            not a funded wallet).

        Example:
        | ${xrp}= | Generate XRP Address |
        """
        body = b"\x00" + random.randbytes(20)
        checksum = hashlib.sha256(hashlib.sha256(body).digest()).digest()[:4]
        return self._base58_encode(body + checksum, self.XRP_ALPHABET)

    @keyword("Validate XRP Address")
    def validate_xrp_address(self, address) -> bool:
        """
        Validates a Ripple XRP address (XRP alphabet, 0x00 version,
        25 bytes, checksum).

        Args:
            address: XRP address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate XRP Address | ${xrp} |
        """
        text = str(address).strip()
        if not text or any(c not in self.XRP_ALPHABET for c in text):
            return False
        try:
            decoded = self._base58_decode(text, self.XRP_ALPHABET)
        except ValueError:
            return False
        if len(decoded) != 25 or decoded[0] != 0x00:
            return False
        checksum = hashlib.sha256(hashlib.sha256(decoded[:-4]).digest()).digest()[:4]
        return decoded[-4:] == checksum

    @keyword("Generate BTC Testnet Address")
    def generate_btc_testnet_address(self) -> str:
        """
        Generates a Bitcoin testnet P2PKH address (version 0x6F,
        starts with ``m`` or ``n``) with a valid Base58Check checksum.

        Returns:
            Testnet address string (structurally valid test value).

        Example:
        | ${tbtc}= | Generate BTC Testnet Address |
        """
        return self._base58check_p2pkh(0x6F)

    @keyword("Validate BTC Testnet Address")
    def validate_btc_testnet_address(self, address) -> bool:
        """
        Validates a Bitcoin testnet P2PKH address (0x6F version, checksum).

        Args:
            address: Testnet address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate BTC Testnet Address | ${tbtc} |
        """
        return self._validate_base58check_p2pkh(address, 0x6F)

    @keyword("Generate BTC P2SH Address")
    def generate_btc_p2sh_address(self) -> str:
        """
        Generates a Bitcoin P2SH address (version 0x05, starts with
        ``3``) with a valid Base58Check checksum.

        Returns:
            P2SH address string (structurally valid test value,
            not a funded wallet).

        Example:
        | ${p2sh}= | Generate BTC P2SH Address |
        """
        return self._base58check_p2pkh(0x05)

    @keyword("Validate BTC P2SH Address")
    def validate_btc_p2sh_address(self, address) -> bool:
        """
        Validates a Bitcoin P2SH address (0x05 version, checksum).

        Args:
            address: P2SH address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate BTC P2SH Address | ${p2sh} |
        """
        return self._validate_base58check_p2pkh(address, 0x05)

    @classmethod
    def _base58check_p2pkh(cls, version: int, payload20: bytes = None) -> str:
        """Build a versioned Base58Check P2PKH address (Bitcoin-family)."""
        body = bytes([version]) + (payload20 if payload20 is not None else random.randbytes(20))
        checksum = hashlib.sha256(hashlib.sha256(body).digest()).digest()[:4]
        return cls._base58_encode(body + checksum)

    @classmethod
    def _validate_base58check_p2pkh(cls, address, version: int) -> bool:
        """Validate a versioned Base58Check P2PKH address."""
        text = str(address).strip()
        if not text or any(c not in cls.BASE58_ALPHABET for c in text):
            return False
        try:
            decoded = cls._base58_decode(text)
        except ValueError:
            return False
        if len(decoded) != 25 or decoded[0] != version:
            return False
        checksum = hashlib.sha256(hashlib.sha256(decoded[:-4]).digest()).digest()[:4]
        return decoded[-4:] == checksum

    @keyword("Generate LTC Address")
    def generate_ltc_address(self) -> str:
        """
        Generates a Litecoin P2PKH address (version 0x30, starts
        with ``L``) with a valid Base58Check checksum.

        Returns:
            LTC address string (structurally valid test value,
            not a funded wallet).

        Example:
        | ${ltc}= | Generate LTC Address |
        """
        return self._base58check_p2pkh(0x30)

    @keyword("Validate LTC Address")
    def validate_ltc_address(self, address) -> bool:
        """
        Validates a Litecoin P2PKH address (charset, 0x30 version, checksum).

        Args:
            address: LTC address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate LTC Address | ${ltc} |
        """
        return self._validate_base58check_p2pkh(address, 0x30)

    @keyword("Generate DOGE Address")
    def generate_doge_address(self) -> str:
        """
        Generates a Dogecoin P2PKH address (version 0x1E, starts
        with ``D``) with a valid Base58Check checksum.

        Returns:
            DOGE address string (structurally valid test value,
            not a funded wallet).

        Example:
        | ${doge}= | Generate DOGE Address |
        """
        return self._base58check_p2pkh(0x1E)

    @keyword("Validate DOGE Address")
    def validate_doge_address(self, address) -> bool:
        """
        Validates a Dogecoin P2PKH address (charset, 0x1E version, checksum).

        Args:
            address: DOGE address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate DOGE Address | ${doge} |
        """
        return self._validate_base58check_p2pkh(address, 0x1E)
