import random
from typing import List
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class ColorDataGenerator:
    """
    Robot Framework library for generating color test data:
    HEX, RGB(A), HSL and CSS color names — handy for UI/theme assertions.

    Stdlib only, no extra dependencies.

    Examples:
    | ${hex}= | Generate HEX Color |
    | ${rgb}= | Generate RGB Color |
    | ${name}= | Generate CSS Color Name |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    CSS_COLORS = [
        "red", "green", "blue", "black", "white", "gray", "silver",
        "maroon", "olive", "lime", "aqua", "teal", "navy", "fuchsia",
        "purple", "orange", "yellow", "pink", "brown", "cyan", "magenta",
        "turquoise", "gold", "beige", "indigo", "violet", "coral",
    ]

    @staticmethod
    def _channels(brightness: str) -> List[int]:
        """Random RGB channels constrained by a brightness band."""
        band = str(brightness).strip().lower()
        if band == "light":
            return [random.randint(180, 255) for _ in range(3)]
        if band == "dark":
            return [random.randint(0, 75) for _ in range(3)]
        if band in ("any", "random"):
            return [random.randint(0, 255) for _ in range(3)]
        raise ValueError(f"Unsupported brightness '{brightness}'. Use light, dark or any.")

    @keyword("Generate HEX Color")
    def generate_hex_color(self, brightness: str = "any", with_hash: bool = True) -> str:
        """
        Generates a random HEX color.

        Args:
            brightness: ``light``, ``dark`` or ``any``.
            with_hash: Include the leading ``#``.

        Returns:
            HEX color string.

        Example:
        | ${hex}= | Generate HEX Color | brightness=light |
        """
        hex_color = "".join(f"{c:02X}" for c in self._channels(brightness))
        return f"#{hex_color}" if with_hash else hex_color

    @keyword("Generate RGB Color")
    def generate_rgb_color(self, brightness: str = "any") -> str:
        """
        Generates a random CSS ``rgb(r, g, b)`` color string.

        Args:
            brightness: ``light``, ``dark`` or ``any``.

        Returns:
            RGB color string.

        Example:
        | ${rgb}= | Generate RGB Color |
        """
        r, g, b = self._channels(brightness)
        return f"rgb({r}, {g}, {b})"

    @keyword("Generate RGBA Color")
    def generate_rgba_color(self, brightness: str = "any") -> str:
        """
        Generates a random CSS ``rgba(r, g, b, a)`` color string.

        Args:
            brightness: ``light``, ``dark`` or ``any``.

        Returns:
            RGBA color string.

        Example:
        | ${rgba}= | Generate RGBA Color |
        """
        r, g, b = self._channels(brightness)
        return f"rgba({r}, {g}, {b}, {round(random.uniform(0.1, 1.0), 2)})"

    @keyword("Generate HSL Color")
    def generate_hsl_color(self) -> str:
        """
        Generates a random CSS ``hsl(h, s%, l%)`` color string.

        Returns:
            HSL color string.

        Example:
        | ${hsl}= | Generate HSL Color |
        """
        return f"hsl({random.randint(0, 360)}, {random.randint(20, 100)}%, {random.randint(20, 90)}%)"

    @keyword("Generate CSS Color Name")
    def generate_css_color_name(self) -> str:
        """
        Generates a random CSS color name.

        Returns:
            Color name string.

        Example:
        | ${name}= | Generate CSS Color Name |
        """
        return random.choice(self.CSS_COLORS)

    @keyword("Generate Contrasting Color Pair")
    def generate_contrasting_color_pair(self) -> dict:
        """
        Generates a light background + dark foreground HEX pair
        for readability/theme testing.

        Returns:
            Dictionary with background and foreground HEX colors.

        Example:
        | ${pair}= | Generate Contrasting Color Pair |
        """
        return {
            "background": self.generate_hex_color(brightness="light"),
            "foreground": self.generate_hex_color(brightness="dark"),
        }

    @staticmethod
    def _relative_luminance(hex_color: str) -> float:
        """WCAG relative luminance of a HEX color."""
        text = str(hex_color).strip().lstrip("#")
        channels = [int(text[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
        linear = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
                  for c in channels]
        return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]

    @keyword("Calculate Contrast Ratio")
    def calculate_contrast_ratio(self, foreground: str, background: str) -> float:
        """
        Calculates the WCAG contrast ratio between two HEX colors
        (1.0 = no contrast, 21.0 = maximum).

        Args:
            foreground: Foreground HEX color.
            background: Background HEX color.

        Returns:
            Contrast ratio float rounded to 2 decimals.

        Example:
        | ${ratio}= | Calculate Contrast Ratio | \\#000000 | \\#FFFFFF |
        """
        lighter = max(self._relative_luminance(foreground), self._relative_luminance(background))
        darker = min(self._relative_luminance(foreground), self._relative_luminance(background))
        return round((lighter + 0.05) / (darker + 0.05), 2)

    @keyword("Meets WCAG AA")
    def meets_wcag_aa(self, foreground: str, background: str,
                      large_text: bool = False) -> bool:
        """
        Checks WCAG 2.x AA contrast (4.5:1 normal text, 3:1 large text).

        Args:
            foreground: Foreground HEX color.
            background: Background HEX color.
            large_text: Apply the large-text threshold.

        Returns:
            True if the pair meets AA, False otherwise.

        Example:
        | ${ok}= | Meets WCAG AA | \\#000000 | \\#FFFFFF |
        """
        threshold = 3.0 if large_text else 4.5
        return self.calculate_contrast_ratio(foreground, background) >= threshold

    @staticmethod
    def _hsl_to_hex(h: float, s: float, light: float) -> str:
        """Convert HSL (h 0-360, s/l 0-1) to a HEX color string."""
        c = (1 - abs(2 * light - 1)) * s
        x = c * (1 - abs((h / 60.0) % 2 - 1))
        m = light - c / 2.0
        if h < 60:
            r, g, b = c, x, 0.0
        elif h < 120:
            r, g, b = x, c, 0.0
        elif h < 180:
            r, g, b = 0.0, c, x
        elif h < 240:
            r, g, b = 0.0, x, c
        elif h < 300:
            r, g, b = x, 0.0, c
        else:
            r, g, b = c, 0.0, x
        return "#{:02X}{:02X}{:02X}".format(*[int(round((v + m) * 255)) for v in (r, g, b)])

    @staticmethod
    def _parse_hex(hex_color: str):
        """Parse a HEX color to an (r, g, b) 0-255 tuple."""
        text = str(hex_color).strip().lstrip("#")
        if len(text) != 6 or any(c not in "0123456789ABCDEFabcdef" for c in text):
            raise ValueError(f"Invalid HEX color '{hex_color}'. Use RRGGBB.")
        return tuple(int(text[i:i + 2], 16) for i in (0, 2, 4))

    @keyword("To Grayscale")
    def to_grayscale(self, hex_color: str) -> str:
        """
        Converts a HEX color to grayscale (Rec. 601 luma).

        Args:
            hex_color: HEX color string.

        Returns:
            Gray HEX string.

        Example:
        | ${gray}= | To Grayscale | \\#FF0000 |
        """
        r, g, b = self._parse_hex(hex_color)
        y = int(round(0.299 * r + 0.587 * g + 0.114 * b))
        return f"#{y:02X}{y:02X}{y:02X}"

    @keyword("Shade Color")
    def shade_color(self, hex_color: str, percent: float = -10.0) -> str:
        """
        Darkens (negative) or lightens (positive) a HEX color by mixing
        toward black/white.

        Args:
            hex_color: HEX color string.
            percent: -100 (black) to 100 (white).

        Returns:
            Shaded HEX string.

        Example:
        | ${hover}= | Shade Color | \\#336699 | percent=-10 |
        """
        amount = float(percent)
        if not -100.0 <= amount <= 100.0:
            raise ValueError("percent must be between -100 and 100.")
        target = 255.0 if amount >= 0 else 0.0
        ratio = abs(amount) / 100.0
        shaded = [int(round(c + (target - c) * ratio)) for c in self._parse_hex(hex_color)]
        return "#{:02X}{:02X}{:02X}".format(*shaded)

    @keyword("Mix Hex Colors")
    def mix_hex_colors(self, hex_first: str, hex_second: str, ratio: float = 0.5) -> str:
        """
        Blends two HEX colors (linear channel interpolation;
        ratio 0 gives the first color, 1 the second).

        Args:
            hex_first: First HEX color.
            hex_second: Second HEX color.
            ratio: Blend ratio 0-1 (default 0.5).

        Returns:
            Mixed HEX string.

        Example:
        | ${mix}= | Mix Hex Colors | \\#000000 | \\#FFFFFF |
        """
        blend = float(ratio)
        if not 0.0 <= blend <= 1.0:
            raise ValueError("ratio must be between 0 and 1.")
        first, second = self._parse_hex(hex_first), self._parse_hex(hex_second)
        mixed = [int(round(a + (b - a) * blend)) for a, b in zip(first, second)]
        return "#{:02X}{:02X}{:02X}".format(*mixed)

    @keyword("Generate Color Palette")
    def generate_color_palette(self, count: int = 5) -> list:
        """
        Generates an analogous color palette (base hue +/- 30 degrees)
        for theme testing.

        Args:
            count: Number of colors (uses even spread when not 5).

        Returns:
            List of HEX color strings.

        Example:
        | @{palette}= | Generate Color Palette |
        """
        total = max(int(count), 1)
        base_hue = random.uniform(0, 360)
        saturation = random.uniform(0.5, 0.8)
        lightness = random.uniform(0.4, 0.6)
        if total == 5:
            offsets = [-30, -15, 0, 15, 30]
        else:
            offsets = [(i * 60.0 / total) - 30.0 for i in range(total)]
        return [self._hsl_to_hex((base_hue + offset) % 360.0, saturation, lightness)
                for offset in offsets]
