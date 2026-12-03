import random
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class UserAgentGenerator:
    """
    Robot Framework library for generating realistic browser user-agent
    strings for web testing (headers, logging, analytics fixtures).

    Versions are randomized within current release ranges; formats follow
    real Chrome/Edge/Firefox/Safari/iOS/Android patterns.

    Examples:
    | ${ua}= | Generate User Agent |
    | ${mobile}= | Generate Mobile User Agent |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    BROWSERS = ["chrome", "edge", "firefox", "safari"]
    WINDOWS_PLATFORMS = [
        "Windows NT 10.0; Win64; x64",
        "Windows NT 11.0; Win64; x64",
    ]
    MAC_PLATFORM = "Macintosh; Intel Mac OS X 10_15_7"
    ANDROID_DEVICES = ["SM-A546B", "SM-S921B", "Pixel 8", "Pixel 7a", "OnePlus 12"]

    def _chrome_version(self) -> str:
        """Random recent Chrome version (major.minor.build.patch)."""
        return f"{random.randint(120, 131)}.0.{random.randint(1000, 6600)}.{random.randint(10, 200)}"

    def _firefox_version(self) -> str:
        """Random recent Firefox major version."""
        return str(random.randint(120, 133))

    @keyword("Generate User Agent")
    def generate_user_agent(self, browser: str = "any", device: str = "any") -> str:
        """
        Generates a random user-agent string.

        Args:
            browser: ``chrome``, ``edge``, ``firefox``, ``safari`` or ``any``.
            device: ``desktop``, ``mobile`` or ``any`` (safari desktop only pairs
                with desktop; mobile forces a mobile browser).

        Returns:
            User-agent string.

        Example:
        | ${ua}= | Generate User Agent | browser=chrome | device=desktop |
        """
        wanted_browser = str(browser).strip().lower()
        wanted_device = str(device).strip().lower()
        if wanted_browser not in (*self.BROWSERS, "any"):
            raise ValueError(f"Unsupported browser '{browser}'. Use chrome, edge, firefox, safari or any.")
        if wanted_device not in ("desktop", "mobile", "any"):
            raise ValueError(f"Unsupported device '{device}'. Use desktop, mobile or any.")

        name = wanted_browser if wanted_browser != "any" else random.choice(self.BROWSERS)
        is_mobile = (wanted_device == "mobile") or (wanted_device == "any" and random.choice([True, False]))

        if is_mobile:
            return self.generate_mobile_user_agent(browser=name if name in ("chrome", "safari") else "any")
        if name == "firefox":
            platform = random.choice([*self.WINDOWS_PLATFORMS, self.MAC_PLATFORM])
            version = self._firefox_version()
            return (f"Mozilla/5.0 ({platform}; rv:{version}.0) "
                    f"Gecko/20100101 Firefox/{version}.0")
        if name == "safari":
            version = f"{random.randint(16, 18)}.{random.randint(0, 6)}"
            return (f"Mozilla/5.0 ({self.MAC_PLATFORM}) AppleWebKit/605.1.15 "
                    f"(KHTML, like Gecko) Version/{version} Safari/605.1.15")
        platform = random.choice([*self.WINDOWS_PLATFORMS, self.MAC_PLATFORM])
        chrome = self._chrome_version()
        base = (f"Mozilla/5.0 ({platform}) AppleWebKit/537.36 "
                f"(KHTML, like Gecko) Chrome/{chrome} Safari/537.36")
        if name == "edge":
            major = chrome.split(".")[0]
            base += f" Edg/{major}.0.0.0"
        return base

    @keyword("Generate Desktop User Agent")
    def generate_desktop_user_agent(self, browser: str = "any") -> str:
        """
        Generates a random desktop user-agent string.

        Args:
            browser: ``chrome``, ``edge``, ``firefox``, ``safari`` or ``any``.

        Returns:
            User-agent string.

        Example:
        | ${ua}= | Generate Desktop User Agent |
        """
        return self.generate_user_agent(browser=browser, device="desktop")

    @keyword("Generate Mobile User Agent")
    def generate_mobile_user_agent(self, browser: str = "any") -> str:
        """
        Generates a random mobile (iOS/Android) user-agent string.

        Args:
            browser: ``chrome``, ``safari`` or ``any``.

        Returns:
            User-agent string.

        Example:
        | ${ua}= | Generate Mobile User Agent |
        """
        wanted = str(browser).strip().lower()
        if wanted not in ("chrome", "safari", "any"):
            raise ValueError(f"Unsupported mobile browser '{browser}'. Use chrome, safari or any.")
        name = wanted if wanted != "any" else random.choice(["chrome", "safari"])
        if name == "safari" or (name == "chrome" and random.choice([True, False])):
            ios = f"{random.randint(16, 18)}_{random.randint(0, 6)}"
            minor = random.randint(0, 6)
            return (f"Mozilla/5.0 (iPhone; CPU iPhone OS {ios} like Mac OS X) "
                    f"AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.{minor} "
                    f"Mobile/15E148 Safari/604.1")
        chrome = self._chrome_version()
        return (f"Mozilla/5.0 (Linux; Android {random.randint(12, 15)}; "
                f"{random.choice(self.ANDROID_DEVICES)}) AppleWebKit/537.36 "
                f"(KHTML, like Gecko) Chrome/{chrome} Mobile Safari/537.36")

    @keyword("Get Supported Browsers")
    def get_supported_browsers(self) -> list:
        """
        Returns the browser names supported by this library.

        Returns:
            List of browser names.

        Example:
        | @{browsers}= | Get Supported Browsers |
        """
        return list(self.BROWSERS)

    @keyword("Generate Tablet User Agent")
    def generate_tablet_user_agent(self) -> str:
        """
        Generates a random iPad tablet user-agent string.

        Returns:
            User-agent string.

        Example:
        | ${ua}= | Generate Tablet User Agent |
        """
        ios = f"{random.randint(16, 18)}_{random.randint(0, 6)}"
        minor = random.randint(0, 6)
        return (f"Mozilla/5.0 (iPad; CPU OS {ios} like Mac OS X) "
                f"AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.{minor} "
                f"Mobile/15E148 Safari/604.1")

    @keyword("Generate Bot User Agent")
    def generate_bot_user_agent(self, bot: str = "googlebot") -> str:
        """
        Generates a crawler user-agent string for bot-detection testing.

        Args:
            bot: ``googlebot`` or ``bingbot``.

        Returns:
            User-agent string.

        Example:
        | ${ua}= | Generate Bot User Agent |
        """
        normalized = str(bot).strip().lower()
        if normalized == "googlebot":
            return ("Mozilla/5.0 (compatible; Googlebot/2.1; "
                    "+http://www.google.com/bot.html)")
        if normalized == "bingbot":
            return ("Mozilla/5.0 (compatible; bingbot/2.0; "
                    "+http://www.bing.com/bingbot.htm)")
        raise ValueError(f"Unsupported bot '{bot}'. Use googlebot or bingbot.")

    @keyword("Is Bot User Agent")
    def is_bot_user_agent(self, user_agent: str) -> bool:
        """
        Heuristic bot check (bot/crawl/spider/slurp and known crawler names).

        Args:
            user_agent: User-agent string to inspect.

        Returns:
            True when it looks like a crawler, False otherwise.

        Example:
        | ${bot}= | Is Bot User Agent | ${ua} |
        """
        text = str(user_agent).lower()
        markers = ["bot", "crawl", "spider", "slurp", "mediapartners",
                   "baidu", "yandex", "sogou", "exabot", "facebot", "ia_archiver"]
        return any(marker in text for marker in markers)
