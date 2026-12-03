import random
import string
from typing import List, Optional
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class NetworkDataGenerator:
    """
    Robot Framework library for generating network test data:
    IPv4/IPv6 addresses, MAC addresses, domain names, URLs and ports.

    Stdlib only, no extra dependencies.

    Examples:
    | ${ip}= | Generate Random IPv4 Address |
    | ${mac}= | Generate Random MAC Address |
    | ${url}= | Generate Random URL |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    DOMAIN_TLDS = ["com", "net", "org", "io", "sa", "com.sa", "dev", "test"]
    URL_PATHS = ["api", "users", "login", "search", "files", "v1", "v2", "data", "profile"]
    PRIVATE_RANGES = ["10", "172", "192"]

    @keyword("Generate Random IPv4 Address")
    def generate_random_ipv4_address(self, private: bool = False) -> str:
        """
        Generates a random IPv4 address.

        Args:
            private: If True, generate a private-network address
                (10.x.x.x, 172.16.x.x or 192.168.x.x).

        Returns:
            IPv4 address string.

        Example:
        | ${ip}= | Generate Random IPv4 Address | private=${True} |
        """
        if private:
            choice = random.choice(self.PRIVATE_RANGES)
            if choice == "10":
                return f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
            if choice == "172":
                return f"172.{random.randint(16, 31)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
            return f"192.168.{random.randint(0, 255)}.{random.randint(1, 254)}"
        return ".".join(str(random.randint(1 if i == 0 else 0, 254 if i == 3 else 255))
                         for i in range(4))

    @keyword("Generate Random IPv6 Address")
    def generate_random_ipv6_address(self) -> str:
        """
        Generates a random full (non-compressed) IPv6 address.

        Returns:
            IPv6 address string.

        Example:
        | ${ip}= | Generate Random IPv6 Address |
        """
        return ":".join(f"{random.randint(0, 0xFFFF):04x}" for _ in range(8))

    @keyword("Generate Random MAC Address")
    def generate_random_mac_address(self, separator: str = ":") -> str:
        """
        Generates a random unicast MAC address (locally administered bit set).

        Args:
            separator: Separator between octets (``:`` or ``-``).

        Returns:
            MAC address string.

        Example:
        | ${mac}= | Generate Random MAC Address |
        """
        octets = [random.randint(0x00, 0xFF) for _ in range(6)]
        # Set locally-administered bit, clear multicast bit on first octet.
        octets[0] = (octets[0] | 0x02) & 0xFE
        return separator.join(f"{b:02X}" for b in octets)

    @keyword("Generate Random Domain Name")
    def generate_random_domain_name(self, tld: Optional[str] = None,
                                    prefix: str = "test") -> str:
        """
        Generates a random domain name.

        Args:
            tld: Top-level domain (random one is picked if omitted).
            prefix: Label prefix.

        Returns:
            Domain name string.

        Example:
        | ${domain}= | Generate Random Domain Name | tld=sa |
        """
        suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))
        chosen_tld = tld or random.choice(self.DOMAIN_TLDS)
        return f"{prefix}-{suffix}.{chosen_tld}"

    @keyword("Generate Random URL")
    def generate_random_url(self, protocol: str = "https",
                            domain: Optional[str] = None,
                            path_segments: int = 2) -> str:
        """
        Generates a random URL with optional path segments and query string.

        Args:
            protocol: ``http`` or ``https``.
            domain: Custom domain (a random one is generated if omitted).
            path_segments: Number of random path segments.

        Returns:
            URL string.

        Example:
        | ${url}= | Generate Random URL | protocol=https | path_segments=3 |
        """
        if protocol not in ("http", "https"):
            raise ValueError(f"Unsupported protocol '{protocol}'. Use 'http' or 'https'.")
        host = domain or self.generate_random_domain_name()
        path = "/".join(random.choice(self.URL_PATHS) for _ in range(int(path_segments)))
        url = f"{protocol}://{host}/{path}" if path else f"{protocol}://{host}"
        if random.choice([True, False]):
            url += f"?id={random.randint(1, 99999)}"
        return url

    @keyword("Generate Random Port Number")
    def generate_random_port_number(self, registered_only: bool = True) -> int:
        """
        Generates a random port number.

        Args:
            registered_only: If True, use 1024-49151; otherwise 1-65535.

        Returns:
            Port number.

        Example:
        | ${port}= | Generate Random Port Number |
        """
        if registered_only:
            return random.randint(1024, 49151)
        return random.randint(1, 65535)

    @keyword("Validate IP Address")
    def validate_ip_address(self, ip_address, version: int = 4) -> bool:
        """
        Validates an IPv4 or IPv6 address format (no DNS lookups).

        Args:
            ip_address: Address string to validate.
            version: ``4`` or ``6``.

        Returns:
            True if the format is valid, False otherwise.

        Example:
        | ${valid}= | Validate IP Address | ${ip} | version=4 |
        """
        import ipaddress
        try:
            parsed = ipaddress.ip_address(str(ip_address).strip())
            return parsed.version == int(version)
        except ValueError:
            return False

    @keyword("Generate Multiple IPv4 Addresses")
    def generate_multiple_ipv4_addresses(self, count=5, private: bool = False) -> List[str]:
        """
        Generates multiple unique IPv4 addresses.

        Args:
            count: How many addresses to generate.
            private: Generate private-network addresses only.

        Returns:
            List of IPv4 address strings.

        Example:
        | @{ips}= | Generate Multiple IPv4 Addresses | count=10 |
        """
        generated = set()
        target = int(count)
        attempts = 0
        while len(generated) < target:
            generated.add(self.generate_random_ipv4_address(private=private))
            attempts += 1
            if attempts > target * 100:
                raise RuntimeError("Could not generate enough unique IPs.")
        return list(generated)

    @keyword("Generate Subnet")
    def generate_subnet(self, private: bool = True) -> str:
        """
        Generates a random CIDR subnet.

        Args:
            private: Restrict to private ranges (10/172.16/192.168).

        Returns:
            CIDR string (e.g. ``192.168.4.0/24``).

        Example:
        | ${subnet}= | Generate Subnet |
        """
        import ipaddress
        if private:
            base = random.choice(["10", "172.16", "192.168"])
            octets = base.split(".") + [str(random.randint(0, 255)) for _ in range(4 - len(base.split(".")))]
            address = ".".join(octets[:4])
            mask = random.randint(16, 28)
        else:
            address = ".".join(str(random.randint(1 if i == 0 else 0, 254)) for i in range(4))
            mask = random.randint(8, 30)
        return str(ipaddress.ip_network(f"{address}/{mask}", strict=False))

    @keyword("Get Subnet Info")
    def get_subnet_info(self, cidr: str) -> dict:
        """
        Calculates subnet details with the stdlib ipaddress module.

        Args:
            cidr: CIDR string (e.g. ``192.168.1.0/24``).

        Returns:
            Dictionary with cidr, network, broadcast, netmask,
            total_addresses, usable_hosts, first_usable and last_usable.

        Example:
        | ${info}= | Get Subnet Info | 192.168.1.0/24 |
        """
        import ipaddress
        try:
            net = ipaddress.ip_network(str(cidr).strip(), strict=False)
        except ValueError as exc:
            raise ValueError(f"Invalid CIDR '{cidr}'.") from exc
        total = net.num_addresses
        if total <= 2:
            hosts, first, last = total, str(net.network_address), str(net.broadcast_address)
        else:
            hosts = total - 2
            first = str(net.network_address + 1)
            last = str(net.broadcast_address - 1)
        return {
            "cidr": str(net),
            "network": str(net.network_address),
            "broadcast": str(net.broadcast_address),
            "netmask": str(net.netmask),
            "total_addresses": total,
            "usable_hosts": hosts,
            "first_usable": first,
            "last_usable": last,
        }

    @keyword("Generate QR Content")
    def generate_qr_content(self, content_type: str = "url", **kwargs) -> str:
        """
        Generates QR-encodable payload strings (no image rendering).

        Args:
            content_type: ``wifi`` (WIFI:..), ``url``, ``sms`` (SMSTO:..)
                or ``text``.
            **kwargs: wifi ssid/password, url, sms phone/message, text value.

        Returns:
            Payload string ready for a QR encoder.

        Example:
        | ${qr}= | Generate QR Content | content_type=wifi |
        """
        kind = str(content_type).strip().lower()
        if kind == "wifi":
            creds = self.generate_wifi_credentials(prefix=kwargs.get("prefix", "Guest"))
            ssid = kwargs.get("ssid", creds["ssid"])
            password = kwargs.get("password", creds["password"])
            return f"WIFI:T:WPA;S:{ssid};P:{password};;"
        if kind == "url":
            return kwargs.get("url", self.generate_random_url())
        if kind == "sms":
            phone = kwargs.get("phone", "+9665" + "".join(random.choices("0123456789", k=8)))
            return f"SMSTO:{phone}:{kwargs.get('message', 'Hello')}"
        if kind == "text":
            return kwargs.get("text", self.generate_random_url().split("://", 1)[1])
        raise ValueError(f"Unsupported content_type '{content_type}'. Use wifi, url, sms or text.")

    @keyword("Generate HTTP Status")
    def generate_http_status(self) -> dict:
        """
        Generates a weighted HTTP status (mostly 2xx, some 4xx/5xx)
        for API negative-testing.

        Returns:
            Dictionary with code and reason keys.

        Example:
        | ${status}= | Generate HTTP Status |
        """
        codes = {200: "OK", 201: "Created", 204: "No Content",
                 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden",
                 404: "Not Found", 422: "Unprocessable Entity",
                 500: "Internal Server Error", 503: "Service Unavailable"}
        weights = [60, 10, 5, 8, 5, 3, 5, 2, 1, 1]
        code = random.choices(list(codes.keys()), weights=weights, k=1)[0]
        return {"code": code, "reason": codes[code]}

    @keyword("Generate Content Type Header")
    def generate_content_type_header(self) -> str:
        """
        Generates a random HTTP Content-Type header value.

        Returns:
            Header value string.

        Example:
        | ${ct}= | Generate Content Type Header |
        """
        choice = random.choice(["json", "form", "multipart", "xml", "text"])
        if choice == "json":
            return "application/json"
        if choice == "form":
            return "application/x-www-form-urlencoded"
        if choice == "xml":
            return "application/xml"
        if choice == "text":
            return "text/plain; charset=utf-8"
        boundary = "".join(random.choices("0123456789abcdef", k=24))
        return f"multipart/form-data; boundary=----{boundary}"

    @keyword("Generate Service Port")
    def generate_service_port(self) -> dict:
        """
        Generates a well-known service port (IANA assignments).

        Returns:
            Dictionary with port and service keys.

        Example:
        | ${svc}= | Generate Service Port |
        """
        services = {21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP",
                    53: "DNS", 80: "HTTP", 110: "POP3", 143: "IMAP",
                    443: "HTTPS", 993: "IMAPS", 995: "POP3S",
                    3306: "MySQL", 5432: "PostgreSQL", 6379: "Redis",
                    27017: "MongoDB"}
        port = random.choice(list(services.keys()))
        return {"port": port, "service": services[port]}

    @keyword("Generate WiFi Credentials")
    def generate_wifi_credentials(self, prefix: str = "Home") -> dict:
        """
        Generates WiFi credentials for device-setup testing.

        Args:
            prefix: SSID prefix.

        Returns:
            Dictionary with ssid, password (12 chars) and security (WPA2).

        Example:
        | ${wifi}= | Generate WiFi Credentials | prefix=Majlis |
        """
        suffix = "".join(random.choices(string.ascii_letters + string.digits, k=4))
        password = "".join(random.choices(string.ascii_letters + string.digits, k=12))
        return {
            "ssid": f"{prefix}-{suffix}",
            "password": password,
            "security": "WPA2",
        }

    @keyword("Is Private IP")
    def is_private_ip(self, ip_address) -> bool:
        """
        Checks RFC 1918 private ranges (10/8, 172.16/12, 192.168/16).

        Args:
            ip_address: IPv4 string to check.

        Returns:
            True for private addresses, False otherwise.

        Example:
        | ${private}= | Is Private IP | 192.168.1.10 |
        """
        import ipaddress
        try:
            ip = ipaddress.ip_address(str(ip_address).strip())
        except ValueError:
            return False
        if ip.version != 4:
            return False
        first = int(str(ip).split(".")[0])
        second = int(str(ip).split(".")[1])
        return (first == 10
                or (first == 172 and 16 <= second <= 31)
                or (first == 192 and second == 168))

    @keyword("Is IP In Subnet")
    def is_ip_in_subnet(self, ip_address, cidr: str) -> bool:
        """
        Checks subnet membership with the stdlib ipaddress module.

        Args:
            ip_address: IP string to test.
            cidr: CIDR string (e.g. ``192.168.1.0/24``).

        Returns:
            True if the IP is in the subnet, False otherwise.

        Example:
        | ${inside}= | Is IP In Subnet | 192.168.1.10 | 192.168.1.0/24 |
        """
        import ipaddress
        try:
            return ipaddress.ip_address(str(ip_address).strip()) in ipaddress.ip_network(
                str(cidr).strip(), strict=False)
        except ValueError:
            return False

    @keyword("Generate IPs In Subnet")
    def generate_ips_in_subnet(self, cidr: str, count: int = 5) -> list:
        """
        Generates the first N usable host addresses of a subnet
        (DHCP-pool style testing).

        Args:
            cidr: CIDR string (e.g. ``192.168.1.0/24``).
            count: How many addresses (capped by usable hosts).

        Returns:
            List of IP strings.

        Example:
        | @{ips}= | Generate IPs In Subnet | 10.0.0.0/29 | count=3 |
        """
        import ipaddress
        try:
            net = ipaddress.ip_network(str(cidr).strip(), strict=False)
        except ValueError as exc:
            raise ValueError(f"Invalid CIDR '{cidr}'.") from exc
        hosts = list(net.hosts())
        if not hosts:
            raise ValueError(f"Subnet '{cidr}' has no usable hosts.")
        return [str(ip) for ip in hosts[:max(int(count), 1)]]

    @keyword("Generate VLAN ID")
    def generate_vlan_id(self) -> int:
        """
        Generates a VLAN ID (1-4094; 0 and 4095 are reserved).

        Returns:
            VLAN ID integer.

        Example:
        | ${vlan}= | Generate VLAN ID |
        """
        return random.randint(1, 4094)

    @keyword("To Punycode")
    def to_punycode(self, domain: str) -> str:
        """
        Encodes an internationalized domain to Punycode (IDNA).

        Args:
            domain: Unicode domain (e.g. ``münchen.de``).

        Returns:
            ASCII Punycode string (e.g. ``xn--mnchen-3ya.de``).

        Example:
        | ${ascii}= | To Punycode | münchen.de |
        """
        try:
            return str(domain).strip().encode("idna").decode("ascii")
        except Exception as exc:
            raise ValueError(f"Cannot encode '{domain}' as IDNA.") from exc

    @keyword("From Punycode")
    def from_punycode(self, domain: str) -> str:
        """
        Decodes a Punycode domain back to Unicode.

        Args:
            domain: ASCII Punycode string.

        Returns:
            Unicode domain string.

        Example:
        | ${unicode}= | From Punycode | xn--mnchen-3ya.de |
        """
        try:
            return str(domain).strip().encode("ascii").decode("idna")
        except Exception as exc:
            raise ValueError(f"Cannot decode '{domain}' as IDNA.") from exc

    @keyword("Build Query String")
    def build_query_string(self, params: dict) -> str:
        """
        Builds a URL-encoded query string from a dictionary.

        Args:
            params: Dictionary of query parameters.

        Returns:
            Query string starting with ``?`` (empty string when no params).

        Example:
        | ${qs}= | Build Query String | ${params} |
        """
        from urllib.parse import urlencode
        if not params:
            return ""
        return "?" + urlencode({str(k): str(v) for k, v in dict(params).items()})

    @keyword("Generate Link Local IPv6")
    def generate_link_local_ipv6(self, mac: str = None) -> str:
        """
        Builds an RFC 4291 link-local address from a MAC (EUI-64:
        split OUI/NIC, insert FF:FE, flip the U/L bit, fe80::/64).

        Args:
            mac: MAC address (random when omitted).

        Returns:
            Compressed IPv6 string (e.g. ``fe80::211:22ff:fe33:4455``).

        Example:
        | ${ip}= | Generate Link Local IPv6 | 00:11:22:33:44:55 |
        """
        import ipaddress
        import re as _re
        source = mac if mac is not None else self.generate_random_mac_address(separator=":")
        clean = _re.sub(r"[^0-9A-Fa-f]", "", str(source))
        if len(clean) != 12 or any(c not in "0123456789ABCDEFabcdef" for c in clean):
            raise ValueError(f"Invalid MAC address '{mac}'.")
        first = int(clean[0:2], 16) ^ 0x02
        eui = f"{first:02x}{clean[2:6]}fffe{clean[6:]}".lower()
        groups = ":".join([eui[i:i + 4] for i in range(0, 16, 4)])
        return ipaddress.IPv6Address(f"fe80:0000:0000:0000:{groups}").compressed

    @keyword("Expand IPv6")
    def expand_ipv6(self, address: str) -> str:
        """
        Expands a compressed IPv6 address to full 8-group form.

        Args:
            address: IPv6 string in any valid form.

        Returns:
            Fully expanded lowercase IPv6 string.

        Example:
        | ${full}= | Expand IPv6 | fe80::1 |
        """
        import ipaddress
        try:
            return ipaddress.IPv6Address(str(address).strip()).exploded
        except Exception as exc:
            raise ValueError(f"Invalid IPv6 address '{address}'.") from exc

    @keyword("Compress IPv6")
    def compress_ipv6(self, address: str) -> str:
        """
        Compresses an IPv6 address to canonical short form.

        Args:
            address: IPv6 string in any valid form.

        Returns:
            Compressed lowercase IPv6 string.

        Example:
        | ${short}= | Compress IPv6 | fe80:0:0:0:0:0:0:1 |
        """
        import ipaddress
        try:
            return ipaddress.IPv6Address(str(address).strip()).compressed
        except Exception as exc:
            raise ValueError(f"Invalid IPv6 address '{address}'.") from exc

    @keyword("Generate DNS Record")
    def generate_dns_record(self, record_type: str = None, domain: str = None) -> dict:
        """
        Generates a DNS zone-file style record with a type-plausible value.

        Args:
            record_type: A, AAAA, CNAME, MX, NS, TXT or SRV (random when omitted).
            domain: Owner name (random subdomain when omitted).

        Returns:
            Dictionary with name, type, value and ttl keys.

        Example:
        | ${rec}= | Generate DNS Record | type=MX |
        """
        import random as _random
        host = str(domain).strip().rstrip(".") if domain else self.generate_random_domain_name()
        name = host if "." in host else f"{host}.{self.generate_random_domain_name()}"
        kind = str(record_type).strip().upper() if record_type else _random.choice(
            ["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SRV"])
        if kind == "A":
            value = self.generate_random_ipv4_address()
        elif kind == "AAAA":
            value = self.generate_random_ipv6_address()
        elif kind in ("CNAME", "NS"):
            value = self.generate_random_domain_name() + "."
        elif kind == "MX":
            value = f"{_random.randint(0, 50)} {self.generate_random_domain_name()}."
        elif kind == "TXT":
            value = f"\"v=spf1 include:{self.generate_random_domain_name()} ~all\""
        elif kind == "SRV":
            value = (f"{_random.randint(0, 100)} {_random.randint(0, 100)} "
                     f"{_random.choice([80, 443, 5060, 5222])} {self.generate_random_domain_name()}.")
        else:
            raise ValueError(f"Unsupported record type '{record_type}'. Use A, AAAA, CNAME, MX, NS, TXT or SRV.")
        return {"name": name, "type": kind, "value": value,
                "ttl": _random.choice([300, 3600, 86400])}

    @keyword("Generate ULA Prefix")
    def generate_ula_prefix(self) -> str:
        """
        Generates a random IPv6 Unique Local Address /48 prefix
        (RFC 4193: fd + 40 random bits; L bit set by construction).

        Returns:
            ULA prefix string (e.g. ``fd12:3456:789a::/48``).

        Example:
        | ${prefix}= | Generate ULA Prefix |
        """
        import secrets as _secrets
        import ipaddress as _ip
        rand40 = _secrets.randbits(40)
        full = (0xFD << 120) | (rand40 << 80)
        return str(_ip.IPv6Network((full, 48), strict=False))

    @keyword("Validate MAC Address")
    def validate_mac_address(self, mac) -> bool:
        """
        Validates a MAC address (6 hex octets, ``:`` or ``-`` separated
        with a consistent separator).

        Args:
            mac: MAC address to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate MAC Address | 00:1A:2B:3C:4D:5E |
        """
        import re as _re
        return bool(_re.fullmatch(
            r"[0-9A-Fa-f]{2}([:\-])(?:[0-9A-Fa-f]{2}\1){4}[0-9A-Fa-f]{2}",
            str(mac).strip()))

    @keyword("Validate Domain Name")
    def validate_domain_name(self, domain) -> bool:
        """
        Validates a DNS domain/host name (RFC 1035 labels: alphanumerics
        and hyphens, no leading/trailing hyphen, total <= 253 chars,
        non-numeric TLD; single labels like ``localhost`` pass).

        Args:
            domain: Domain name to validate (Unicode OK, checked via IDNA).

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Domain Name | example.com |
        """
        import re as _re
        text = str(domain).strip().rstrip(".")
        if not text:
            return False
        try:
            ascii_form = text.encode("idna").decode("ascii")
        except Exception:
            return False
        if len(ascii_form) > 253:
            return False
        label = _re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$")
        parts = ascii_form.split(".")
        if any(not label.match(part) for part in parts):
            return False
        return not parts[-1].isdigit()

    @keyword("Validate URL")
    def validate_url(self, url, schemes: str = "http,https") -> bool:
        """
        Validates a URL (allowed scheme, reachable-looking host:
        valid domain, ``localhost`` or IP address; no whitespace).

        Args:
            url: URL string to validate.
            schemes: Comma-separated allowed schemes (default http,https).

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate URL | https://example.com/path?q=1 |
        """
        from urllib.parse import urlparse as _urlparse
        text = str(url).strip()
        if not text or any(c.isspace() for c in text):
            return False
        try:
            parsed = _urlparse(text)
        except Exception:
            return False
        allowed = {s.strip().lower() for s in str(schemes).split(",") if s.strip()}
        if parsed.scheme.lower() not in allowed or not parsed.hostname:
            return False
        host = parsed.hostname
        try:
            import ipaddress as _ip
            _ip.ip_address(host)
            return True
        except ValueError:
            pass
        return self.validate_domain_name(host)

    @keyword("Generate PTR Record")
    def generate_ptr_record(self, ip_address: str) -> str:
        """
        Builds the reverse-DNS (PTR) name for an IP: IPv4 octets
        reversed under ``in-addr.arpa``, IPv6 nibbles reversed
        under ``ip6.arpa`` (e.g. 8.8.8.8 -> ``8.8.8.8.in-addr.arpa``).

        Args:
            ip_address: IPv4 or IPv6 address.

        Returns:
            PTR domain string.

        Example:
        | ${ptr}= | Generate PTR Record | 8.8.8.8 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.ip_address(str(ip_address).strip())
        except ValueError as exc:
            raise ValueError(f"Invalid IP address '{ip_address}'.") from exc
        if isinstance(parsed, _ip.IPv4Address):
            return ".".join(reversed(str(parsed).split("."))) + ".in-addr.arpa"
        nibbles = parsed.exploded.replace(":", "")
        return ".".join(reversed(nibbles)) + ".ip6.arpa"

    @keyword("Validate PTR Record")
    def validate_ptr_record(self, ptr) -> bool:
        """
        Validates a reverse-DNS name (4 reversed IPv4 octets +
        ``in-addr.arpa``, or 32 hex nibbles + ``ip6.arpa``).

        Args:
            ptr: PTR domain string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate PTR Record | 8.8.8.8.in-addr.arpa |
        """
        import re as _re
        text = str(ptr).strip().rstrip(".").lower()
        if text.endswith(".in-addr.arpa"):
            octets = text[: -len(".in-addr.arpa")].split(".")
            if len(octets) != 4:
                return False
            return all(o.isdigit() and 0 <= int(o) <= 255 and str(int(o)) == o for o in octets)
        if text.endswith(".ip6.arpa"):
            nibbles = text[: -len(".ip6.arpa")].split(".")
            return len(nibbles) == 32 and all(_re.fullmatch(r"[0-9a-f]", n) for n in nibbles)
        return False

    @keyword("Generate Solicited Node Multicast")
    def generate_solicited_node_multicast(self, ipv6_address: str) -> str:
        """
        Derives the RFC 4291 solicited-node multicast address
        (FF02::1:FF00:0000 + low 24 bits, shown as FF02::1:FFxx:xxxx).

        Args:
            ipv6_address: Unicast IPv6 address.

        Returns:
            Solicited-node multicast address string.

        Example:
        | ${mc}= | Generate Solicited Node Multicast | fe80::211:22ff:fe33:4455 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.IPv6Address(str(ipv6_address).strip())
        except ValueError as exc:
            raise ValueError(f"Invalid IPv6 address '{ipv6_address}'.") from exc
        low24 = int(parsed) & 0xFFFFFF
        return str(_ip.IPv6Address(f"ff02::1:ff{(low24 >> 16):02x}:{(low24 & 0xFFFF):04x}"))

    @keyword("Classify IP Address")
    def classify_ip_address(self, ip_address: str) -> dict:
        """
        Classifies an IP address via stdlib properties (version and
        private/loopback/multicast/reserved/global/link-local flags).

        Args:
            ip_address: IPv4 or IPv6 address.

        Returns:
            Dictionary with address, version and boolean flags.

        Example:
        | ${info}= | Classify IP Address | 10.0.0.1 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.ip_address(str(ip_address).strip())
        except ValueError as exc:
            raise ValueError(f"Invalid IP address '{ip_address}'.") from exc
        return {"address": str(parsed), "version": parsed.version,
                "is_private": parsed.is_private, "is_loopback": parsed.is_loopback,
                "is_multicast": parsed.is_multicast, "is_reserved": parsed.is_reserved,
                "is_global": parsed.is_global, "is_link_local": parsed.is_link_local}

    @keyword("Parse URL")
    def parse_url(self, url: str) -> dict:
        """
        Splits a URL into scheme, host, port, path, query and fragment.

        Args:
            url: URL string to parse.

        Returns:
            Dictionary with scheme, host, port (None when absent),
            path, query and fragment keys.

        Example:
        | ${parts}= | Parse URL | https://example.com:8080/p?q=1#f |
        """
        from urllib.parse import urlsplit as _urlsplit
        try:
            parsed = _urlsplit(str(url).strip())
        except Exception as exc:
            raise ValueError(f"Cannot parse URL '{url}'.") from exc
        if not parsed.scheme or not parsed.hostname:
            raise ValueError(f"Cannot parse URL '{url}' (need scheme and host).")
        return {"scheme": parsed.scheme.lower(), "host": parsed.hostname,
                "port": parsed.port, "path": parsed.path,
                "query": parsed.query, "fragment": parsed.fragment}

    @staticmethod
    def _wifi_escape(text: str) -> str:
        """Escape ZXing WiFi field separators (``;``, ``,``, ``:``, ``\\``, quotes)."""
        return "".join(f"\\{c}" if c in ";,:\\\"'" else c for c in str(text))

    @keyword("Generate WIFI QR String")
    def generate_wifi_qr_string(self, ssid: str, password: str = None,
                               auth: str = "WPA", hidden: bool = False) -> str:
        """
        Builds a ZXing WiFi QR string (``WIFI:T:...;S:...;P:...;H:...;;``),
        e.g. ``WIFI:T:WPA;S:Home;P:secret123;;``.

        Args:
            ssid: Network name.
            password: Password (omit for open networks with auth ``nopass``).
            auth: ``WPA``, ``WEP`` or ``nopass``.
            hidden: Whether the network is hidden.

        Returns:
            WiFi QR string.

        Example:
        | ${qr}= | Generate WIFI QR String | Home | secret123 |
        """
        name = str(ssid)
        if not name:
            raise ValueError("ssid must not be empty.")
        kind = str(auth).strip().upper()
        if kind not in ("WPA", "WEP", "NOPASS"):
            raise ValueError("auth must be 'WPA', 'WEP' or 'nopass'.")
        if kind == "NOPASS" and password:
            raise ValueError("nopass networks must not carry a password.")
        if kind != "NOPASS" and not password:
            raise ValueError(f"{kind} networks need a password.")
        parts = [f"WIFI:T:{'nopass' if kind == 'NOPASS' else kind}",
                 f"S:{self._wifi_escape(name)}"]
        if password:
            parts.append(f"P:{self._wifi_escape(password)}")
        if bool(hidden):
            parts.append("H:true")
        return ";".join(parts) + ";;"

    @keyword("Parse WIFI QR String")
    def parse_wifi_qr_string(self, qr: str) -> dict:
        """
        Parses a ZXing WiFi QR string back into its fields.

        Args:
            qr: WiFi QR string to parse.

        Returns:
            Dictionary with auth, ssid, password (None when absent)
            and hidden keys.

        Example:
        | ${wifi}= | Parse WIFI QR String | WIFI:T:WPA;S:Home;P:secret123;; |
        """
        import re as _re
        text = str(qr).strip()
        if not text.startswith("WIFI:") or not text.endswith(";;"):
            raise ValueError("Not a WiFi QR string (need WIFI:...;;).")
        fields, current, escaped = {}, "", False
        for char in text[len("WIFI:"):]:
            if escaped:
                current += char
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == ";":
                if ":" in current:
                    key, _, value = current.partition(":")
                    fields[key] = fields.get(key, value)
                current = ""
            else:
                current += char
        auth = fields.get("T", "")
        if auth not in ("WPA", "WEP", "nopass"):
            raise ValueError(f"Unknown WiFi auth '{auth}'.")
        if "S" not in fields or not fields["S"]:
            raise ValueError("WiFi QR string needs an SSID (S:).")
        return {"auth": auth, "ssid": fields["S"],
                "password": fields.get("P"), "hidden": fields.get("H") == "true"}

    @keyword("Normalize URL")
    def normalize_url(self, url: str) -> str:
        """
        Normalizes a URL for comparison (lowercase scheme/host,
        drop default ports, strip a trailing slash off the path).

        Args:
            url: URL string to normalize.

        Returns:
            Normalized URL string.

        Example:
        | ${norm}= | Normalize URL | HTTPS://Example.COM:443/a/ |
        """
        from urllib.parse import urlsplit as _urlsplit, urlunsplit as _urlunsplit
        try:
            parsed = _urlsplit(str(url).strip())
        except Exception as exc:
            raise ValueError(f"Cannot parse URL '{url}'.") from exc
        if not parsed.scheme or not parsed.hostname:
            raise ValueError(f"Cannot parse URL '{url}' (need scheme and host).")
        scheme, host = parsed.scheme.lower(), parsed.hostname.lower()
        default_ports = {"http": 80, "https": 443, "ws": 80, "wss": 443, "ftp": 21}
        port = parsed.port
        netloc = host
        if parsed.username:
            credentials = parsed.username
            if parsed.password:
                credentials += f":{parsed.password}"
            netloc = f"{credentials}@{netloc}"
        if port and port != default_ports.get(scheme):
            netloc = f"{netloc}:{port}"
        path = parsed.path
        if len(path) > 1 and path.endswith("/"):
            path = path.rstrip("/")
        return _urlunsplit((scheme, netloc, path or "", parsed.query, parsed.fragment))

    @keyword("Is CGNAT IP")
    def is_cgnat_ip(self, ip_address: str) -> bool:
        """
        Checks RFC 6598 carrier-grade NAT space (100.64.0.0/10,
        i.e. 100.64.0.0 through 100.127.255.255).

        Args:
            ip_address: IPv4 address to check.

        Returns:
            True when inside 100.64.0.0/10, False otherwise.

        Example:
        | ${cgn}= | Is CGNAT IP | 100.64.0.1 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.ip_address(str(ip_address).strip())
        except ValueError:
            return False
        return (isinstance(parsed, _ip.IPv4Address)
                and _ip.IPv4Address("100.64.0.0") <= parsed <= _ip.IPv4Address("100.127.255.255"))

    @keyword("Generate NAT64 Address")
    def generate_nat64_address(self, ipv4_address: str) -> str:
        """
        Embeds an IPv4 address in the RFC 6052 well-known prefix
        (``64:ff9b::/96``); 8.8.8.8 becomes ``64:ff9b::808:808``.

        Args:
            ipv4_address: IPv4 address to embed.

        Returns:
            NAT64 IPv6 address string.

        Example:
        | ${nat64}= | Generate NAT64 Address | 8.8.8.8 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.IPv4Address(str(ipv4_address).strip())
        except ValueError as exc:
            raise ValueError(f"Invalid IPv4 address '{ipv4_address}'.") from exc
        return str(_ip.IPv6Address(0x0064FF9B00000000 << 64 | int(parsed)))

    @keyword("Generate 6to4 Address")
    def generate_6to4_address(self, ipv4_address: str) -> str:
        """
        Builds an RFC 3056 6to4 address (``2002:V4ADDR::/48``);
        8.8.8.8 becomes ``2002:808:808::``.

        Args:
            ipv4_address: IPv4 address to embed.

        Returns:
            6to4 IPv6 address string.

        Example:
        | ${addr}= | Generate 6to4 Address | 8.8.8.8 |
        """
        import ipaddress as _ip
        try:
            parsed = _ip.IPv4Address(str(ipv4_address).strip())
        except ValueError as exc:
            raise ValueError(f"Invalid IPv4 address '{ipv4_address}'.") from exc
        return str(_ip.IPv6Address(0x2002 << 112 | int(parsed) << 80))

    @keyword("Extract URLs")
    def extract_urls(self, text: str, schemes: str = "http,https") -> list:
        """
        Extracts URLs from free text (deduplicated, order-preserving;
        trailing punctuation stripped).

        Args:
            text: Text to scan.
            schemes: Comma-separated schemes to accept (default http,https).

        Returns:
            List of URL strings found.

        Example:
        | @{urls}= | Extract URLs | See https://example.com/a and http://x.co. |
        """
        import re as _re
        allowed = {s.strip().lower() for s in str(schemes).split(",") if s.strip()}
        found = _re.findall(r"[a-zA-Z][a-zA-Z0-9+.-]*://[^\s\"'<>]+", str(text))
        cleaned = [u.rstrip(".,;:!?)]}") for u in found]
        unique = list(dict.fromkeys(cleaned))
        return [u for u in unique
                if u.split("://", 1)[0].lower() in allowed and self.validate_url(u, schemes=",".join(sorted(allowed)))]
