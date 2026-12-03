import random
import re
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class SocialDataGenerator:
    """
    Robot Framework library for social-media test data:
    platform handles with per-platform rules, profile URLs
    and video links.

    Handle rules follow the public platform formats; URLs are the
    standard profile URL shapes.

    Examples:
    | ${handle}= | Generate Handle | platform=X |
    | ${url}= | Generate Profile URL | platform=LinkedIn | handle=john-doe |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # platform -> (handle_pattern, url_template)
    PLATFORMS = {
        "X": (re.compile(r"^[A-Za-z0-9_]{1,15}$"), "https://x.com/{}"),
        "Instagram": (re.compile(r"^[A-Za-z0-9_.]{1,30}$"), "https://instagram.com/{}"),
        "LinkedIn": (re.compile(r"^[A-Za-z0-9-]{3,100}$"), "https://linkedin.com/in/{}"),
        "TikTok": (re.compile(r"^[A-Za-z0-9_.]{1,24}$"), "https://tiktok.com/@{}"),
    }
    YOUTUBE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{11}$")

    @keyword("Generate Handle")
    def generate_handle(self, platform: str = "X") -> str:
        """
        Generates a valid handle for a platform.

        Args:
            platform: X, Instagram, LinkedIn or TikTok.

        Returns:
            Handle string (without @).

        Example:
        | ${handle}= | Generate Handle | platform=Instagram |
        """
        name = str(platform).strip()
        if name not in self.PLATFORMS:
            raise ValueError(f"Unsupported platform '{platform}'. Valid: {', '.join(self.PLATFORMS.keys())}.")
        if name == "X":
            pool, length = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_", random.randint(4, 15)
            return "".join(random.choices(pool, k=length))
        if name == "Instagram":
            pool = "abcdefghijklmnopqrstuvwxyz0123456789_."
            handle = "".join(random.choices(pool, k=random.randint(5, 30)))
            return handle.strip(".")
        if name == "LinkedIn":
            pool = "abcdefghijklmnopqrstuvwxyz0123456789-"
            return "".join(random.choices(pool, k=random.randint(5, 20)))
        pool = "abcdefghijklmnopqrstuvwxyz0123456789_."
        return "".join(random.choices(pool, k=random.randint(4, 24)))

    @keyword("Validate Handle")
    def validate_handle(self, handle, platform: str = "X") -> bool:
        """
        Validates a handle against a platform's rules.

        Args:
            handle: Handle string to validate (leading @ allowed).
            platform: X, Instagram, LinkedIn or TikTok.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Handle | john_doe | platform=X |
        """
        name = str(platform).strip()
        if name not in self.PLATFORMS:
            raise ValueError(f"Unsupported platform '{platform}'.")
        pattern = self.PLATFORMS[name][0]
        return bool(pattern.match(str(handle).strip().lstrip("@")))

    @keyword("Generate Profile URL")
    def generate_profile_url(self, platform: str = "X", handle: str = None) -> str:
        """
        Generates a profile URL, optionally for a given handle.

        Args:
            platform: X, Instagram, LinkedIn or TikTok.
            handle: Handle to embed (random valid one when omitted).

        Returns:
            Profile URL string.

        Example:
        | ${url}= | Generate Profile URL | platform=LinkedIn |
        """
        name = str(platform).strip()
        if name not in self.PLATFORMS:
            raise ValueError(f"Unsupported platform '{platform}'.")
        clean = str(handle).strip().lstrip("@") if handle else self.generate_handle(platform=name)
        if not self.validate_handle(clean, platform=name):
            raise ValueError(f"Invalid handle '{handle}' for {name}.")
        return self.PLATFORMS[name][1].format(clean)

    @keyword("Generate Video Link")
    def generate_video_link(self, platform: str = "youtube") -> str:
        """
        Generates a video link (YouTube watch URL or TikTok video URL).

        Args:
            platform: ``youtube`` or ``tiktok``.

        Returns:
            Video URL string.

        Example:
        | ${link}= | Generate Video Link |
        """
        normalized = str(platform).strip().lower()
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
        if normalized == "youtube":
            return f"https://www.youtube.com/watch?v={''.join(random.choices(alphabet, k=11))}"
        if normalized == "tiktok":
            user = self.generate_handle(platform="TikTok")
            return f"https://www.tiktok.com/@{user}/video/{random.randint(10**18, 10**19 - 1)}"
        raise ValueError(f"Unsupported platform '{platform}'. Use youtube or tiktok.")

    @keyword("Get Supported Platforms")
    def get_supported_platforms(self) -> List[str]:
        """
        Returns the supported social platform names.

        Returns:
            List of platform names.

        Example:
        | @{platforms}= | Get Supported Platforms |
        """
        return list(self.PLATFORMS.keys())
