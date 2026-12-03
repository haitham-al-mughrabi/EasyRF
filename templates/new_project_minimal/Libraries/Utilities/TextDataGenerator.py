import random
import re
import string
from typing import List, Optional
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class TextDataGenerator:
    """
    Robot Framework library for generating text test data:
    random strings, usernames, slugs and lorem ipsum (English + Arabic).

    Stdlib only, no extra dependencies.

    Examples:
    | ${text}= | Generate Random Text | length=12 | use_digits=${True} |
    | ${user}= | Generate Username | prefix=tester |
    | ${para}= | Generate Lorem Paragraph | language=ar | sentences=3 |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    EN_WORDS = [
        "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing",
        "elit", "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore",
        "et", "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam",
        "quis", "nostrud", "exercitation", "ullamco", "laboris", "nisi",
        "aliquip", "ex", "ea", "commodo", "consequat", "duis", "aute",
        "irure", "in", "reprehenderit", "voluptate", "velit", "esse",
        "cillum", "fugiat", "nulla", "pariatur", "excepteur", "sint",
        "occaecat", "cupidatat", "non", "proident", "sunt", "culpa",
        "qui", "officia", "deserunt", "mollit", "anim", "id", "est",
        "laborum", "perspiciatis", "unde", "omnis", "iste", "natus",
        "error", "veritatis", "etiam", "finibus", "placerat", "varius",
    ]

    AR_WORDS = [
        "هذا", "نص", "تجريبي", "يستخدم", "لاختبار", "الأنظمة", "والتطبيقات",
        "يتم", "توليد", "هذه", "البيانات", "بشكل", "عشوائي", "لأغراض",
        "الاختبار", "فقط", "يمكن", "استخدام", "المحتوى", "للتحقق",
        "من", "صحة", "العرض", "والتنسيق", "في", "الواجهات", "العربية",
        "مع", "دعم", "كامل", "لاتجاه", "النص", "من", "اليمين", "إلى",
        "اليسار", "والتأكد", "من", "سلامة", "التخزين", "والاسترجاع",
        "عبر", "مختلف", "الحقول", "والنماذج", "دون", "التأثير", "على",
        "البيانات", "الحقيقية", "للمستخدمين",
    ]

    @keyword("Generate Random Text")
    def generate_random_text(self, length=12, use_lower: bool = True,
                             use_upper: bool = False, use_digits: bool = False,
                             use_special: bool = False, prefix: str = "") -> str:
        """
        Generates a random text string from the selected character sets.

        At least one character set must be enabled. When several sets are
        enabled, the result is guaranteed to contain each of them.

        Args:
            length: Total length of the generated text.
            use_lower: Include lowercase letters.
            use_upper: Include uppercase letters.
            use_digits: Include digits.
            use_special: Include special characters (!@#$...).
            prefix: Optional string prepended to the result.

        Returns:
            Random text string.

        Example:
        | ${text}= | Generate Random Text | length=12 | use_digits=${True} |
        """
        length = int(length)
        pool = ""
        required = []
        if use_lower:
            pool += string.ascii_lowercase
            required.append(random.choice(string.ascii_lowercase))
        if use_upper:
            pool += string.ascii_uppercase
            required.append(random.choice(string.ascii_uppercase))
        if use_digits:
            pool += string.digits
            required.append(random.choice(string.digits))
        if use_special:
            specials = "!@#$%^&*()_+-=[]{}|;:,.<>/?"
            pool += specials
            required.append(random.choice(specials))
        if not pool:
            raise ValueError("Enable at least one character set.")
        if length < len(required):
            raise ValueError("Length is too short for the enabled character sets.")
        chars = required + [random.choice(pool) for _ in range(length - len(required))]
        random.shuffle(chars)
        return f"{prefix}{''.join(chars)}"

    @keyword("Generate Username")
    def generate_username(self, prefix: str = "user", separator: str = "_",
                          unique: bool = True, max_length: Optional[int] = None) -> str:
        """
        Generates a username safe for registration forms.

        Args:
            prefix: Username prefix.
            separator: Separator between prefix and the random suffix.
            unique: Append a timestamp suffix to avoid collisions.
            max_length: Optionally truncate the result to this length.

        Returns:
            Username string.

        Example:
        | ${user}= | Generate Username | prefix=tester |
        """
        import time
        suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))
        username = f"{prefix}{separator}{suffix}"
        if unique:
            username = f"{username}{separator}{int(time.time() * 1000) % 1000000}"
        if max_length is not None and len(username) > int(max_length):
            username = username[:int(max_length)]
        return username

    @keyword("Generate Slug")
    def generate_slug(self, text: Optional[str] = None, word_count: int = 3) -> str:
        """
        Generates a URL-friendly slug, either from the given text or randomly.

        Args:
            text: Optional source text (Arabic letters are stripped).
            word_count: Words used when generating a random slug.

        Returns:
            Lowercase slug with words joined by dashes.

        Example:
        | ${slug}= | Generate Slug | text=Hello World Test |
        """
        if text:
            slug = re.sub(r"[^a-zA-Z0-9\s-]", "", str(text)).strip().lower()
            slug = re.sub(r"[\s_-]+", "-", slug)
            return slug.strip("-") or self.generate_slug(word_count=int(word_count))
        words = random.sample(self.EN_WORDS, min(int(word_count), len(self.EN_WORDS)))
        return "-".join(words)

    def _random_sentence(self, language: str) -> str:
        """Build one random sentence in the requested language."""
        words = self.AR_WORDS if language == "ar" else self.EN_WORDS
        sentence = " ".join(random.choices(words, k=random.randint(6, 14)))
        if language == "ar":
            return sentence + "."
        return sentence.capitalize() + "."

    @keyword("Generate Lorem Sentence")
    def generate_lorem_sentence(self, language: str = "en") -> str:
        """
        Generates one random lorem ipsum sentence.

        Args:
            language: ``en`` for English, ``ar`` for Arabic.

        Returns:
            Random sentence string.

        Example:
        | ${sentence}= | Generate Lorem Sentence | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized not in ("en", "ar"):
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        return self._random_sentence(normalized)

    @keyword("Generate Lorem Paragraph")
    def generate_lorem_paragraph(self, language: str = "en", sentences=3) -> str:
        """
        Generates a paragraph of random lorem ipsum sentences.

        Args:
            language: ``en`` for English, ``ar`` for Arabic.
            sentences: Number of sentences in the paragraph.

        Returns:
            Paragraph string.

        Example:
        | ${para}= | Generate Lorem Paragraph | language=en | sentences=5 |
        """
        normalized = str(language).strip().lower()
        if normalized not in ("en", "ar"):
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        return " ".join(self._random_sentence(normalized) for _ in range(int(sentences)))

    @keyword("Generate Multiple Usernames")
    def generate_multiple_usernames(self, count=5, prefix: str = "user") -> List[str]:
        """
        Generates multiple unique usernames.

        Args:
            count: How many usernames to generate.
            prefix: Username prefix.

        Returns:
            List of username strings.

        Example:
        | @{users}= | Generate Multiple Usernames | count=10 |
        """
        return [self.generate_username(prefix=prefix) for _ in range(int(count))]

    @keyword("Generate Text With Byte Length")
    def generate_text_with_byte_length(self, max_bytes: int = 255,
                                       language: str = "en") -> str:
        """
        Generates random text that fits within a byte budget — useful for
        varchar/column boundary testing (Arabic chars take 2 bytes in UTF-8).

        Args:
            max_bytes: Maximum UTF-8 byte length.
            language: ``en`` for Latin, ``ar`` for Arabic characters.

        Returns:
            Text string within the byte budget (never empty).

        Example:
        | ${text}= | Generate Text With Byte Length | max_bytes=10 | language=ar |
        """
        budget = int(max_bytes)
        if budget < 1:
            raise ValueError("max_bytes must be at least 1.")
        normalized = str(language).strip().lower()
        if normalized == "en":
            pool = string.ascii_letters + string.digits
        elif normalized == "ar":
            pool = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"
        else:
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        result = ""
        while True:
            char = random.choice(pool)
            if len((result + char).encode("utf-8")) > budget:
                break
            result += char
        return result or random.choice(pool)

    @keyword("Generate Sentence With Word Count")
    def generate_sentence_with_word_count(self, word_count: int = 10,
                                         language: str = "en") -> str:
        """
        Generates a sentence with an exact word count — useful for
        min/max length form validation testing.

        Args:
            word_count: Exact number of words.
            language: ``en`` for English, ``ar`` for Arabic.

        Returns:
            Sentence string with exactly word_count words.

        Example:
        | ${s}= | Generate Sentence With Word Count | word_count=25 |
        """
        total = int(word_count)
        if total < 1:
            raise ValueError("word_count must be at least 1.")
        normalized = str(language).strip().lower()
        if normalized == "en":
            words = random.choices(self.EN_WORDS, k=total)
            sentence = " ".join(words).capitalize() + "."
        elif normalized == "ar":
            sentence = " ".join(random.choices(self.AR_WORDS, k=total)) + "."
        else:
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        return sentence

    @keyword("Generate Passphrase")
    def generate_passphrase(self, word_count: int = 4, separator: str = "-") -> str:
        """
        Generates a memorable diceware-style passphrase from English words.

        Args:
            word_count: Number of words.
            separator: Word separator.

        Returns:
            Passphrase string.

        Example:
        | ${phrase}= | Generate Passphrase |
        """
        words = random.sample(self.EN_WORDS, min(int(word_count), len(self.EN_WORDS)))
        return separator.join(words)

    @keyword("Generate Filename")
    def generate_filename(self, extension: str = None, separator: str = "_") -> str:
        """
        Generates an upload-safe filename (slug + allowed extension).

        Args:
            extension: File extension (random common one when omitted).
            separator: Word separator.

        Returns:
            Filename string (e.g. ``quarterly_report_v2.pdf``).

        Example:
        | ${file}= | Generate Filename | extension=pdf |
        """
        from Resources.Variables.Constants.Files import EXTENSIONS_TO_MIMETYPE
        ext = str(extension).strip().lower().lstrip(".") if extension else random.choice(sorted(EXTENSIONS_TO_MIMETYPE.keys()))
        if ext not in EXTENSIONS_TO_MIMETYPE:
            raise ValueError(f"Unsupported extension '{extension}'.")
        stem = separator.join(random.sample(self.EN_WORDS, 3))
        if random.choice([True, False]):
            stem += f"{separator}v{random.randint(1, 9)}"
        return f"{stem}.{ext}"

    @keyword("Generate SMS Message")
    def generate_sms_message(self, max_segments: int = 1,
                             language: str = "en") -> dict:
        """
        Generates an SMS fitting in N segments (GSM-7 approx: ASCII text
        is 160/153 chars per segment; other scripts use UCS-2 70/67).

        Args:
            max_segments: Maximum concatenated segments.
            language: ``en`` (GSM-7) or ``ar`` (UCS-2).

        Returns:
            Dictionary with message, chars, segments and encoding.

        Example:
        | ${sms}= | Generate SMS Message | max_segments=2 |
        """
        normalized = str(language).strip().lower()
        if normalized == "en":
            encoding, single, concat = "GSM-7", 160, 153
            pool = self.EN_WORDS
        elif normalized == "ar":
            encoding, single, concat = "UCS-2", 70, 67
            pool = self.AR_WORDS
        else:
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        budget = single if int(max_segments) <= 1 else concat * int(max_segments)
        words = []
        length = 0
        for word in random.choices(pool, k=budget):
            piece = ("" if not words else " ") + word
            if length + len(piece) > budget:
                break
            words.append(word)
            length += len(piece)
        message = " ".join(words) if normalized == "en" else " ".join(words)
        if normalized == "en":
            message = message.capitalize() + "."
        else:
            message = message + "."
        chars = len(message)
        segments = 1 if chars <= single else -(-chars // concat)
        return {"message": message, "chars": chars, "segments": segments,
                "encoding": encoding}

    @keyword("Truncate Text")
    def truncate_text(self, text: str, max_length: int = 100,
                      suffix: str = "...") -> str:
        """
        Truncates text for max-length UI display testing.

        Args:
            text: Source text.
            max_length: Maximum characters including the suffix.
            suffix: Ellipsis appended when truncated.

        Returns:
            Possibly truncated string.

        Example:
        | ${short}= | Truncate Text | ${long} | max_length=50 |
        """
        budget = int(max_length)
        if budget < 1:
            raise ValueError("max_length must be at least 1.")
        value = str(text)
        if len(value) <= budget:
            return value
        if budget <= len(suffix):
            return value[:budget]
        return value[:budget - len(suffix)] + suffix

    @keyword("Detect Text Script")
    def detect_text_script(self, text) -> str:
        """
        Detects the script of a text (arabic, latin, mixed or other).

        Args:
            text: Text string to inspect.

        Returns:
            Script name string.

        Example:
        | ${script}= | Detect Text Script | مرحبا Hello |
        """
        value = str(text)
        has_arabic = any(
            0x0600 <= ord(c) <= 0x06FF or 0x0750 <= ord(c) <= 0x077F
            or 0xFB50 <= ord(c) <= 0xFDFF or 0xFE70 <= ord(c) <= 0xFEFF
            for c in value)
        has_latin = any("A" <= c <= "Z" or "a" <= c <= "z" for c in value)
        if has_arabic and has_latin:
            return "mixed"
        if has_arabic:
            return "arabic"
        if has_latin:
            return "latin"
        return "other"

    @keyword("Generate Acronym")
    def generate_acronym(self, phrase: str, length: int = None) -> str:
        """
        Builds an acronym from a phrase's initial letters.

        Args:
            phrase: Source phrase (e.g. ``Saudi Arabia``).
            length: Max letters (all initials when omitted).

        Returns:
            Uppercase acronym string.

        Example:
        | ${acronym}= | Generate Acronym | Saudi Arabia |
        """
        import re
        initials = [m[0].upper() for m in re.findall(r"[A-Za-z0-9][A-Za-z0-9]*", str(phrase))]
        if not initials:
            raise ValueError("Phrase contains no alphanumeric words.")
        if length is not None:
            initials = initials[:max(int(length), 1)]
        return "".join(initials)

    @keyword("Detect Text Language")
    def detect_text_language(self, text: str) -> dict:
        """
        Guesses the language from script detection. Latin script maps to
        English as a documented heuristic (it cannot distinguish other
        Latin-script languages); Arabic script maps to Arabic.

        Args:
            text: Text string to inspect.

        Returns:
            Dictionary with script, likely_language (ar/en/None) and note.

        Example:
        | ${lang}= | Detect Text Language | مرحبا |
        """
        script = self.detect_text_script(text)
        if script == "arabic":
            likely, note = "ar", "Arabic script implies Arabic."
        elif script == "latin":
            likely, note = "en", "Heuristic: Latin script assumed English."
        else:
            likely, note = None, "No dominant Latin or Arabic script found."
        return {"script": script, "likely_language": likely, "note": note}

    @keyword("Mask Email")
    def mask_email(self, email: str) -> str:
        """
        Masks an email's local part for safe logs (keeps the first
        character, e.g. ``user@example.com`` becomes ``u***@example.com``).

        Args:
            email: Email address to mask.

        Returns:
            Masked email string.

        Example:
        | ${masked}= | Mask Email | user@example.com |
        """
        address = str(email).strip()
        import re as _re
        if not _re.match(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$", address):
            raise ValueError(f"Invalid email '{email}'.")
        local, domain = address.split("@", 1)
        head = (local[0] + "***") if len(local) > 1 else "***"
        return f"{head}@{domain}"

    @keyword("Strip Arabic Diacritics")
    def strip_arabic_diacritics(self, text: str) -> str:
        """
        Removes Arabic diacritics (tashkeel U+064B-U+065F, superscript
        alef U+0670) and tatweel (U+0640), e.g. ``مَرْحَبًا`` becomes
        ``مرحبا``.

        Args:
            text: Arabic text to clean.

        Returns:
            Text without diacritics/tatweel.

        Example:
        | ${clean}= | Strip Arabic Diacritics | مَرْحَبًا |
        """
        import re as _re
        return _re.sub(r"[ً-ٰٟـ]", "", str(text))

    @keyword("Estimate Reading Time")
    def estimate_reading_time(self, text: str, wpm: int = 200) -> dict:
        """
        Estimates reading time at words-per-minute pace
        (minutes rounded up, minimum 1).

        Args:
            text: Text to measure.
            wpm: Reading speed (default 200).

        Returns:
            Dictionary with words, wpm and minutes keys.

        Example:
        | ${rt}= | Estimate Reading Time | ${article} |
        """
        import math as _math
        words = len(str(text).split())
        speed = int(wpm)
        if speed < 1:
            raise ValueError("wpm must be >= 1.")
        return {"words": words, "wpm": speed,
                "minutes": max(_math.ceil(words / speed), 1)}

    @keyword("Validate Slug")
    def validate_slug(self, slug) -> bool:
        """
        Validates a URL slug (lowercase alphanumerics joined by
        single dashes, no leading/trailing dash).

        Args:
            slug: Slug string to validate.

        Returns:
            True if valid, False otherwise.

        Example:
        | ${valid}= | Validate Slug | hello-world-test |
        """
        import re
        return bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", str(slug)))
