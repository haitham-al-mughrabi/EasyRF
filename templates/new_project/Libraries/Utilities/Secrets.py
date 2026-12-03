import random
import string
from robot.api.deco import keyword, library
from robot.libraries.BuiltIn import BuiltIn
from Libraries.Variables.Names import *
from Libraries.Variables.Cities import CITIES


@library(doc_format='ROBOT')
class Secrets:
    def __init__(self):
        self.builtin = BuiltIn()
        self.matched_index = -1
        self.arabic_first_names = arabic_first_names
        self.english_first_names = english_first_names
        self.arabic_last_names = arabic_last_names
        self.english_last_names = english_last_names

        # Organization name components
        self.arabic_org_prefixes = arabic_org_prefixes

        self.english_org_prefixes = english_org_prefixes

        self.arabic_org_domains = arabic_org_domains

        self.english_org_domains = english_org_domains

        # Generate organization full names lists
        self.english_charity_names, self.arabic_charity_names = self._generate_org_names()

    def _generate_org_names(self):
        """Generate parallel lists of English and Arabic organization names"""
        eng_names = []
        ar_names = []
        
        # Determine limits to ensure parallel lists match
        # We use a fixed subset for names to keep list size manageable, matching original code logic
        name_limit = 10
        prefix_limit = min(len(self.english_org_prefixes), len(self.arabic_org_prefixes))
        domain_limit = min(len(self.english_org_domains), len(self.arabic_org_domains))
        
        # 1. Base pattern with First Names
        # Loop limit: Prefix (Full), Domain (Full), Names (First 10)
        for i in range(prefix_limit):
            eng_prefix = self.english_org_prefixes[i]
            ar_prefix = self.arabic_org_prefixes[i]
            
            for j in range(domain_limit):
                eng_domain = self.english_org_domains[j]
                ar_domain = self.arabic_org_domains[j]
                
                # Use strict limit to avoid index errors if lists differ in length
                current_name_limit = min(name_limit, len(self.english_first_names), len(self.arabic_first_names))
                for k in range(current_name_limit):
                    eng_name = self.english_first_names[k]
                    ar_name = self.arabic_first_names[k]
                    
                    # Variation 1
                    eng_names.append(f"{eng_name} {eng_prefix} for {eng_domain}")
                    ar_names.append(f"{ar_prefix} {ar_name} {ar_domain}")
                    
                    # Variation 2
                    eng_names.append(f"{eng_name} {eng_domain} {eng_prefix}")
                    ar_names.append(f"{ar_prefix} {ar_domain} {ar_name}")
                    
                    # Variation 3
                    eng_names.append(f"International {eng_name} {eng_prefix} for {eng_domain}")
                    ar_names.append(f"{ar_prefix} {ar_name} {ar_domain} الدولية")

        # 2. Base pattern with Last Names
        # Use smaller subset to limit size, similar to original code
        sub_prefix_limit = min(8, prefix_limit)
        sub_domain_limit = min(8, domain_limit)
        sub_name_limit = min(8, len(self.english_last_names), len(self.arabic_last_names))
        
        for i in range(sub_prefix_limit):
            eng_prefix = self.english_org_prefixes[i]
            ar_prefix = self.arabic_org_prefixes[i]
            
            for j in range(sub_domain_limit):
                eng_domain = self.english_org_domains[j]
                ar_domain = self.arabic_org_domains[j]
                
                for k in range(sub_name_limit):
                    eng_name = self.english_last_names[k]
                    ar_name = self.arabic_last_names[k]
                    
                    # Variation 1
                    eng_names.append(f"{eng_name} {eng_prefix} for {eng_domain}")
                    ar_names.append(f"{ar_prefix} {ar_name} {ar_domain}")
                    
                    # Variation 2
                    eng_names.append(f"The {eng_name} {eng_domain} {eng_prefix}")
                    ar_names.append(f"{ar_prefix} {ar_domain} {ar_name}")

        # 3. Generic patterns without names
        for i in range(prefix_limit):
            eng_prefix = self.english_org_prefixes[i]
            ar_prefix = self.arabic_org_prefixes[i]
            
            for j in range(domain_limit):
                eng_domain = self.english_org_domains[j]
                ar_domain = self.arabic_org_domains[j]
                
                eng_names.append(f"International {eng_prefix} for {eng_domain}")
                ar_names.append(f"{ar_prefix} الدولية {ar_domain}")
                
                eng_names.append(f"The {eng_domain} {eng_prefix}")
                ar_names.append(f"{ar_prefix} {ar_domain}")
                
                eng_names.append(f"United {eng_domain} {eng_prefix}")
                ar_names.append(f"{ar_prefix} {ar_domain} المتحدة")

        return eng_names, ar_names

    @keyword("Generate A Conditional Random Word")
    def generate_word(self, **kwargs):
        length = kwargs.get('length', 8)
        prefix = kwargs.get('prefix', '')

        use_upper = kwargs.get('use_upper', False)
        use_lower = kwargs.get('use_lower', True)
        use_digits = kwargs.get('use_digits', False)
        use_arabic = kwargs.get('use_arabic', False)
        use_special = kwargs.get('use_special', False)
        use_spaces = kwargs.get('use_spaces', False)

        lower = string.ascii_lowercase if use_lower else ''
        upper = string.ascii_uppercase if use_upper else ''
        digits = string.digits if use_digits else ''
        arabic = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي' if use_arabic else ''
        special = '!@#$%^&*()_+-=[]{}|;:,.<>/?' if use_special else ''
        spaces = ' ' if use_spaces else ''

        all_chars = f"{lower}{upper}{digits}{arabic}{special}{spaces}"

        if not all_chars:
            self.builtin.fail("At least one character set must be enabled")

        required_chars = ''
        if use_lower:
            required_chars += random.choice(lower)
        if use_upper:
            required_chars += random.choice(upper)
        if use_digits:
            required_chars += random.choice(digits)
        if use_arabic:
            required_chars += random.choice(arabic)
        if use_special:
            required_chars += random.choice(special)
        if use_spaces:
            required_chars += random.choice(spaces)

        remaining_length = length - len(required_chars)
        if remaining_length < 0:
            self.builtin.fail("Length is too short to include all required character sets")

        result = ''.join(random.choice(all_chars) for _ in range(remaining_length))
        result += required_chars
        result = ''.join(random.sample(result, len(result)))  # Shuffle the result to randomize positions
        return prefix + result if prefix else result

    @keyword("Generate A Conditional Random Password")
    def generate_password(self, **kwargs):
        """
        Generate a password with optional complexity requirements.

        This method creates a password of specified length with optional enforcement
        of complexity rules including uppercase letters, lowercase letters, digits,
        and special characters.

        Args:
            **kwargs: Arbitrary keyword arguments including:
                length (int, optional): The desired length of the password.
                    Defaults to 10. Must be at least 10 and at most 128 if correct_password is True.
                correct_password (bool, optional): If True, enforces password complexity
                    requirements (at least one uppercase, lowercase, digit, and special char,
                    no consecutive identical characters).
                    Defaults to False.

        Returns:
            str: A randomly generated password meeting specified requirements.

        Raises:
            ValueError: If correct_password is True and length is less than 10 or greater than 128.

        Examples:
            >>> pwd = generate_password(length=12, correct_password=True)
            >>> len(pwd)
            12
            >>> pwd = generate_password(length=10)
            >>> isinstance(pwd, str)
            True
        """
        length = kwargs.pop('length', 10)
        correct_password = kwargs.pop('correct_password', False)

        if correct_password:
            if length < 10:
                raise ValueError("Length must be at least 10 to meet the condition requirements")
            if length > 128:
                raise ValueError("Length must not exceed 128 characters")
            
            # Define character sets
            special_chars = '!@#$%^&*()_+-=[]{}|;:,.<>/?'
            all_chars = string.ascii_uppercase + string.ascii_lowercase + string.digits + special_chars
            
            # Generate password ensuring no consecutive identical characters
            max_attempts = 100
            for attempt in range(max_attempts):
                # Start with required character types
                password = [
                    random.choice(string.ascii_uppercase),
                    random.choice(string.ascii_lowercase),
                    random.choice(string.digits),
                    random.choice(special_chars)
                ]
                
                # Fill remaining length
                remaining_length = length - len(password)
                for _ in range(remaining_length):
                    password.append(random.choice(all_chars))
                
                # Shuffle the password
                random.shuffle(password)
                
                # Check for consecutive identical characters
                has_consecutive = False
                for i in range(len(password) - 1):
                    if password[i] == password[i + 1]:
                        has_consecutive = True
                        break
                
                if not has_consecutive:
                    password = ''.join(password)
                    break
            else:
                # If we couldn't generate a valid password after max_attempts, use a fallback approach
                password = self._generate_password_without_consecutive(length, special_chars, all_chars)
        else:
            password = self.generate_word(length=length, **kwargs)

        return password
    
    def _generate_password_without_consecutive(self, length, special_chars, all_chars):
        """
        Helper method to generate a password without consecutive identical characters.
        Uses a deterministic approach to ensure success.
        """
        password = []
        
        # Add required characters
        required = [
            random.choice(string.ascii_uppercase),
            random.choice(string.ascii_lowercase),
            random.choice(string.digits),
            random.choice(special_chars)
        ]
        random.shuffle(required)
        
        # Build password character by character, avoiding consecutive duplicates
        for char in required:
            if not password or password[-1] != char:
                password.append(char)
            else:
                # Find a different character
                alternative = random.choice([c for c in all_chars if c != char])
                password.append(alternative)
                password.append(char)
        
        # Fill remaining length
        while len(password) < length:
            char = random.choice(all_chars)
            if password[-1] != char:
                password.append(char)
        
        return ''.join(password)

    @keyword("Generate Random Number")
    def generate_random_number(self, min_value: int = 0, max_value: int = 10):
        """
        Generates a random number between the specified minimum and maximum values.

        Args:
            min_value: The minimum value (inclusive) for the random number.
            max_value: The maximum value (inclusive) for the random number.

        Returns:
            The generated random number.
        """
        try:
            if min_value >= max_value:
                self.builtin.log("Minimum value must be less than the maximum value. Please try again.")
            else:
                random_number = random.randint(min_value, max_value)
                self.builtin.log(f"The generated random number is: {random_number}")
                return random_number  # Return the generated number

        except ValueError:
            self.builtin.fail("Invalid input. Please enter integers only.")

    def _pick(self, name_list, indexed=False):
        """
        Helper method to pick an item from a list based on the class-stored index.
        """
        if indexed and self.matched_index is not None:
            # If indexed is True and a class-stored index exists, use it
            if 0 <= self.matched_index < len(name_list):
                return name_list[self.matched_index]
            else:
                raise ValueError("Stored index is invalid.")
        else:
            # Otherwise, pick a random item and store the index
            self.matched_index = random.randint(0, len(name_list) - 1)
            return name_list[self.matched_index]

    @keyword("Pick English Charity Names")
    def pick_english_charity_names(self, indexed=False):
        return self._pick(self.english_charity_names, indexed)

    @keyword("Pick Arabic Charity Names")
    def pick_arabic_charity_names(self, indexed=False):
        return self._pick(self.arabic_charity_names, indexed)

    @keyword("Pick English Last Names")
    def pick_english_last_names(self, indexed=False):
        return self._pick(self.english_last_names, indexed)

    @keyword("Pick English First Names")
    def pick_english_first_names(self, indexed=False):
        return self._pick(self.english_first_names, indexed)

    @keyword("Pick Arabic Last Names")
    def pick_arabic_last_names(self, indexed=False):
        return self._pick(self.arabic_last_names, indexed)

    @keyword("Pick Arabic First Names")
    def pick_arabic_first_names(self, indexed=False):
        return self._pick(self.arabic_first_names, indexed)

    @keyword("Generate Title")
    def generate_title(self, language: str = "en"):
        """
        Generates a random personal title for form dropdown testing.

        Args:
            language: ``en`` (Mr/Mrs/Ms/Dr) or ``ar``
                (السيد/السيدة/الآنسة/الدكتور).

        Returns:
            Title string.

        Example:
        | ${title}= | Generate Title | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            return random.choice(["السيد", "السيدة", "الآنسة", "الدكتور"])
        if normalized == "en":
            return random.choice(["Mr", "Mrs", "Ms", "Dr"])
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate Security Question")
    def generate_security_question(self) -> dict:
        """
        Generates a security question with a matching answer
        (password-reset flow testing).

        Returns:
            Dictionary with question and answer keys.

        Example:
        | ${qa}= | Generate Security Question |
        """
        options = [
            ("What is your mother's maiden name?",
             lambda: random.choice(self.english_last_names)),
            ("In which city were you born?",
             lambda: random.choice(CITIES)),
            ("What was your first car?",
             lambda: random.choice(["Toyota", "Hyundai", "Nissan", "Ford", "Honda"])),
            ("What is your favorite color?",
             lambda: random.choice(["Blue", "Green", "Red", "Black", "White"])),
        ]
        question, answer_fn = random.choice(options)
        return {"question": question, "answer": answer_fn()}

    @keyword("Check Password Strength")
    def check_password_strength(self, password: str) -> dict:
        """
        Scores a password 0-5 (length >= 8/12, upper, lower, digit, special).

        Args:
            password: Password to score.

        Returns:
            Dictionary with score (0-5) and label
            (Very Weak/Weak/Fair/Strong/Very Strong).

        Example:
        | ${strength}= | Check Password Strength | ${password} |
        """
        text = str(password)
        length_points = 2 if len(text) >= 12 else (1 if len(text) >= 8 else 0)
        classes = [any(c.isupper() for c in text), any(c.islower() for c in text),
                   any(c.isdigit() for c in text),
                   any(c in "!@#$%^&*()_+-=[]{}|;:,.<>/?" for c in text)]
        score = min(length_points + sum(classes), 5)
        labels = {0: "Very Weak", 1: "Very Weak", 2: "Weak", 3: "Fair",
                  4: "Strong", 5: "Very Strong"}
        return {"score": score, "label": labels[score]}
