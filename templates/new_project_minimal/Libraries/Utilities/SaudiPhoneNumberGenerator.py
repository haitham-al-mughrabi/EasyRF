import random
from robot.api.deco import keyword


class SaudiPhoneNumberGenerator:
    """
    Robot Framework library for generating Saudi Arabian phone numbers.
    Supports both mobile and landline phone number generation in multiple formats.
    
    Country code: +966
    Mobile format: 05X XXX XXXX (9 digits after country code)
    Landline format: 01X XXX XXXX (9 digits after country code)
    """
    
    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '2.0'
    
    # Mobile network prefixes by carrier
    MOBILE_PREFIXES = {
        'stc': ['050', '053', '055'],
        'mobily': ['054', '056'],
        'zain': ['058', '059'],
        'virgin': ['0570', '0571', '0572'],
        'redbull': ['0574', '0575'],
        'lebara': ['0576', '0578'],
        'salam': ['051'],
        'random': ['050', '053', '054', '055', '056', '058', '059']
    }
    
    # Landline area codes by city/region
    LANDLINE_AREA_CODES = {
        'riyadh': '011',
        'jeddah': '012',
        'mecca': '012',
        'eastern': '013',
        'qassim': '014',
        'hail': '014',
        'madinah': '016',
        'tabuk': '017',
        'random': ['011', '012', '013', '014', '016', '017']
    }
    
    COUNTRY_CODE = '966'
    
    # Valid format options
    VALID_FORMATS = ['0', '5', '+966', '00966']
    
    def __init__(self):
        """Initialize the Saudi Phone Number Generator."""
        random.seed()
    
    def _format_number(self, prefix, subscriber_number, number_format):
        """
        Internal method to format phone number according to specified format.
        
        Arguments:
            - prefix: The prefix (e.g., '050', '011')
            - subscriber_number: The subscriber digits
            - number_format: Format type ('0', '5', '+966', '00966')
        
        Returns:
            Formatted phone number
        """
        # Ensure prefix starts with 0
        if not prefix.startswith('0'):
            prefix = '0' + prefix
        
        # Format subscriber number with spacing
        if len(subscriber_number) == 7:
            formatted_sub = f"{subscriber_number[:3]} {subscriber_number[3:]}"
        else:  # 6 digits for Virgin Mobile
            formatted_sub = f"{subscriber_number[:3]} {subscriber_number[3:]}"
        
        if number_format == '0':
            # Domestic format with leading 0: 050 123 4567
            return f"{prefix} {formatted_sub}"
        
        elif number_format == '5':
            # Without leading 0: 50 123 4567
            clean_prefix = prefix[1:]
            return f"{clean_prefix} {formatted_sub}"
        
        elif number_format == '+966':
            # International format with +: +966 50 123 4567
            clean_prefix = prefix[1:]
            return f"+{self.COUNTRY_CODE} {clean_prefix} {formatted_sub}"
        
        elif number_format == '00966':
            # International format with 00: 00966 50 123 4567
            clean_prefix = prefix[1:]
            return f"00{self.COUNTRY_CODE} {clean_prefix} {formatted_sub}"
        
        else:
            raise ValueError(f"Invalid format. Choose from: {', '.join(self.VALID_FORMATS)}")
    
    @keyword("Generate Saudi Mobile Number")
    def generate_mobile_number(self, carrier='random', number_format='+966'):
        """
        Generates a Saudi Arabian mobile phone number.
        
        Arguments:
            - carrier: Mobile carrier name (stc, mobily, zain, virgin, redbull, lebara, salam, random)
            - number_format: Format type:
                * '0' - Domestic with leading 0 (050 123 4567)
                * '5' - Without leading 0 (50 123 4567)
                * '+966' - International with + prefix (+966 50 123 4567)
                * '00966' - International with 00 prefix (00966 50 123 4567)
        
        Returns:
            Generated mobile phone number
            
        Examples:
            | ${mobile} = | Generate Saudi Mobile Number | stc | +966 |
            | ${mobile} = | Generate Saudi Mobile Number | random | 0 |
            | ${mobile} = | Generate Saudi Mobile Number | mobily | 00966 |
            | ${mobile} = | Generate Saudi Mobile Number | zain | 5 |
        """
        carrier = carrier.lower()
        
        if carrier not in self.MOBILE_PREFIXES:
            raise ValueError(f"Invalid carrier. Choose from: {', '.join(self.MOBILE_PREFIXES.keys())}")
        
        if number_format not in self.VALID_FORMATS:
            raise ValueError(f"Invalid format. Choose from: {', '.join(self.VALID_FORMATS)}")
        
        # Get prefix based on carrier
        prefix_options = self.MOBILE_PREFIXES[carrier]
        prefix = random.choice(prefix_options)
        
        # Generate remaining digits
        if len(prefix) == 3:
            remaining_digits = 7
        else:  # 4-digit prefix
            remaining_digits = 6
        
        subscriber_number = ''.join([str(random.randint(0, 9)) for _ in range(remaining_digits)])
        
        return self._format_number(prefix, subscriber_number, number_format)
    
    @keyword("Generate Saudi Landline Number")
    def generate_landline_number(self, region='random', number_format='+966'):
        """
        Generates a Saudi Arabian landline phone number.
        
        Arguments:
            - region: Region/city name (riyadh, jeddah, mecca, eastern, qassim, hail, madinah, tabuk, random)
            - number_format: Format type:
                * '0' - Domestic with leading 0 (011 123 4567)
                * '5' - Without leading 0 (11 123 4567)
                * '+966' - International with + prefix (+966 11 123 4567)
                * '00966' - International with 00 prefix (00966 11 123 4567)
        
        Returns:
            Generated landline phone number
            
        Examples:
            | ${landline} = | Generate Saudi Landline Number | riyadh | +966 |
            | ${landline} = | Generate Saudi Landline Number | random | 0 |
            | ${landline} = | Generate Saudi Landline Number | jeddah | 00966 |
        """
        region = region.lower()
        
        if region not in self.LANDLINE_AREA_CODES:
            raise ValueError(f"Invalid region. Choose from: {', '.join(self.LANDLINE_AREA_CODES.keys())}")
        
        if number_format not in self.VALID_FORMATS:
            raise ValueError(f"Invalid format. Choose from: {', '.join(self.VALID_FORMATS)}")
        
        # Get area code based on region
        area_code_options = self.LANDLINE_AREA_CODES[region]
        if isinstance(area_code_options, list):
            area_code = random.choice(area_code_options)
        else:
            area_code = area_code_options
        
        # Generate subscriber number (7 digits)
        subscriber_number = ''.join([str(random.randint(0, 9)) for _ in range(7)])
        
        return self._format_number(area_code, subscriber_number, number_format)
    
    @keyword("Generate Saudi Phone Number")
    def generate_phone_number(self, phone_type='mobile', **kwargs):
        """
        Generates a Saudi Arabian phone number (mobile or landline).
        
        Arguments:
            - phone_type: Type of phone number ('mobile' or 'landline')
            - **kwargs: Additional arguments passed to specific generators
        
        Returns:
            Generated phone number
            
        Examples:
            | ${phone} = | Generate Saudi Phone Number | mobile | carrier=stc | number_format=0 |
            | ${phone} = | Generate Saudi Phone Number | landline | region=riyadh | number_format=00966 |
        """
        phone_type = phone_type.lower()
        
        if phone_type == 'mobile':
            return self.generate_mobile_number(**kwargs)
        elif phone_type == 'landline':
            return self.generate_landline_number(**kwargs)
        else:
            raise ValueError("phone_type must be 'mobile' or 'landline'")
    
    @keyword("Generate Multiple Saudi Mobile Numbers")
    def generate_multiple_mobile_numbers(self, count=5, carrier='random', number_format='+966'):
        """
        Generates multiple Saudi Arabian mobile phone numbers.
        
        Arguments:
            - count: Number of phone numbers to generate
            - carrier: Mobile carrier name
            - number_format: Format type ('0', '5', '+966', '00966')
        
        Returns:
            List of generated mobile phone numbers
            
        Examples:
            | @{mobiles} = | Generate Multiple Saudi Mobile Numbers | 10 | random | 0 |
        """
        return [self.generate_mobile_number(carrier, number_format) for _ in range(int(count))]
    
    @keyword("Generate Multiple Saudi Landline Numbers")
    def generate_multiple_landline_numbers(self, count=5, region='random', number_format='+966'):
        """
        Generates multiple Saudi Arabian landline phone numbers.
        
        Arguments:
            - count: Number of phone numbers to generate
            - region: Region/city name
            - number_format: Format type ('0', '5', '+966', '00966')
        
        Returns:
            List of generated landline phone numbers
            
        Examples:
            | @{landlines} = | Generate Multiple Saudi Landline Numbers | 10 | riyadh | 00966 |
        """
        return [self.generate_landline_number(region, number_format) for _ in range(int(count))]
    
    @keyword("Validate Saudi Mobile Number Format")
    def validate_mobile_format(self, phone_number):
        """
        Validates if a phone number matches Saudi mobile number format.
        
        Arguments:
            - phone_number: Phone number to validate
        
        Returns:
            True if valid, False otherwise
            
        Examples:
            | ${is_valid} = | Validate Saudi Mobile Number Format | +966 50 123 4567 |
        """
        clean_number = phone_number.replace(' ', '').replace('-', '')
        
        # Check international formats
        if clean_number.startswith('+966') or clean_number.startswith('00966'):
            clean_number = clean_number.replace('+966', '').replace('00966', '')
            return len(clean_number) == 9 and clean_number[0] == '5'
        
        # Check domestic format
        if clean_number.startswith('05'):
            return len(clean_number) == 10
        
        # Check format without leading 0
        if clean_number.startswith('5') and not clean_number.startswith('966'):
            return len(clean_number) == 9
        
        return False
    
    @keyword("Validate Saudi Landline Number Format")
    def validate_landline_format(self, phone_number):
        """
        Validates if a phone number matches Saudi landline number format.
        
        Arguments:
            - phone_number: Phone number to validate
        
        Returns:
            True if valid, False otherwise
            
        Examples:
            | ${is_valid} = | Validate Saudi Landline Number Format | +966 11 123 4567 |
        """
        clean_number = phone_number.replace(' ', '').replace('-', '')
        
        # Check international formats
        if clean_number.startswith('+966') or clean_number.startswith('00966'):
            clean_number = clean_number.replace('+966', '').replace('00966', '')
            return len(clean_number) == 9 and clean_number[0] == '1'
        
        # Check domestic format
        if clean_number.startswith('01'):
            return len(clean_number) == 10
        
        # Check format without leading 0
        if clean_number.startswith('1') and not clean_number.startswith('966'):
            return len(clean_number) == 9
        
        return False
    
    @keyword("Format Saudi Phone Number")
    def format_saudi_phone_number(self, phone_number, number_format='+966', spacing_pattern='default'):
        """
        Formats a Saudi phone number to various standardized formats with proper spacing.
        
        Arguments:
            - phone_number: The phone number to format (can be in any format)
            - number_format: Format type:
                * '0' - Domestic with leading 0 (050 123 4567)
                * '5' - Without leading 0 (50 123 4567)
                * '+966' - International with + prefix (+966 50 123 4567)
                * '00966' - International with 00 prefix (00966 50 123 4567)
            - spacing_pattern: Spacing pattern to use:
                * 'default' - Standard spacing (XX XXX XXXX for mobile, XXX XXX XXXX for 4-digit prefix)
                * 'compact' - No spacing (XXXXXXXXXX)
                * 'custom' - Custom spacing based on the format provided
        
        Returns:
            Formatted phone number
            
        Examples:
            | ${formatted} = | Format Saudi Phone Number | 0599434456 | +966 |
            | # Result: +966 59 943 4456
            
            | ${formatted} = | Format Saudi Phone Number | +966500503506 | 5 |
            | # Result: 50 050 3506
            
            | ${formatted} = | Format Saudi Phone Number | 00966560065053 | 0 |
            | # Result: 056 006 5053
            
            | ${formatted} = | Format Saudi Phone Number | 599434456 | 00966 |
            | # Result: 00966 59 943 4456
        """
        if number_format not in self.VALID_FORMATS:
            raise ValueError(f"Invalid format. Choose from: {', '.join(self.VALID_FORMATS)}")
        
        # Clean the phone number - remove all spaces, dashes, and formatting
        clean_number = phone_number.replace(' ', '').replace('-', '').replace('(', '').replace(')', '')
        
        # Remove country code prefixes to get the core number
        if clean_number.startswith('+966'):
            clean_number = clean_number[4:]
        elif clean_number.startswith('00966'):
            clean_number = clean_number[5:]
        elif clean_number.startswith('966'):
            clean_number = clean_number[3:]
        
        # Ensure it starts with 0 if it's just 9 digits
        if len(clean_number) == 9 and not clean_number.startswith('0'):
            clean_number = '0' + clean_number
        
        # Validate the cleaned number
        if not clean_number.startswith('0'):
            raise ValueError(f"Invalid Saudi phone number: {phone_number}")
        
        # Determine if it's a 3-digit or 4-digit prefix
        if len(clean_number) == 10:
            # Standard 3-digit prefix (e.g., 050, 011)
            prefix = clean_number[:3]
            middle = clean_number[3:6]
            last = clean_number[6:10]
        elif len(clean_number) == 11:
            # 4-digit prefix (e.g., 0570 for Virgin Mobile)
            prefix = clean_number[:4]
            middle = clean_number[4:7]
            last = clean_number[7:11]
        else:
            raise ValueError(f"Invalid Saudi phone number length: {phone_number}")
        
        # Apply spacing pattern
        if spacing_pattern == 'compact':
            formatted_sub = f"{middle}{last}"
        else:  # default or custom
            formatted_sub = f"{middle} {last}"

        # Apply number format
        if number_format == '0':
            # Domestic format with leading 0: 050 123 4567
            return f"{prefix} {formatted_sub}"

        elif number_format == '5':
            # Without leading 0: 50 123 4567
            clean_prefix = prefix[1:]
            return f"{clean_prefix} {formatted_sub}"

        elif number_format == '+966':
            # International format with +: +966 50 123 4567
            clean_prefix = prefix[1:]
            return f"+{self.COUNTRY_CODE} {clean_prefix} {formatted_sub}"

        elif number_format == '00966':
            # International format with 00: 00966 50 123 4567
            clean_prefix = prefix[1:]
            return f"00{self.COUNTRY_CODE} {clean_prefix} {formatted_sub}"

    @keyword("Detect Saudi Carrier")
    def detect_saudi_carrier(self, phone_number):
        """
        Detects the carrier (mobile) or region (landline) of a Saudi number
        from its prefix.

        Arguments:
            - phone_number: Saudi phone number in any supported format.

        Returns:
            Dictionary with type (mobile/landline) and carrier or region
            (Unknown when the prefix is not recognized).

        Examples:
            | ${info} = | Detect Saudi Carrier | +966 50 123 4567 |
        """
        clean = str(phone_number).replace(' ', '').replace('-', '').replace('(', '').replace(')', '')
        if clean.startswith('+966'):
            clean = clean[4:]
        elif clean.startswith('00966'):
            clean = clean[5:]
        elif clean.startswith('966'):
            clean = clean[3:]
        if len(clean) == 9 and clean[0] in ('5', '1'):
            clean = '0' + clean

        if len(clean) >= 10 and clean.startswith('05'):
            for carrier, prefixes in self.MOBILE_PREFIXES.items():
                if carrier == 'random':
                    continue
                if any(clean.startswith(p) for p in prefixes):
                    return {"type": "mobile", "carrier": carrier}
            return {"type": "mobile", "carrier": "Unknown"}
        if len(clean) >= 10 and clean.startswith('01'):
            for region, codes in self.LANDLINE_AREA_CODES.items():
                options = codes if isinstance(codes, list) else [codes]
                if any(clean.startswith(c) for c in options):
                    return {"type": "landline", "region": region}
            return {"type": "landline", "region": "Unknown"}
        return {"type": "Unknown", "carrier": "Unknown"}

    @keyword("Generate Toll Free Number")
    def generate_toll_free_number(self, number_format: str = '0') -> str:
        """
        Generates a Saudi toll-free number (800 + 7 digits).

        Arguments:
            - number_format: '0' (0800...), '+966' or '00966' prefix style.

        Returns:
            Toll-free number string.

        Examples:
            | ${free} = | Generate Toll Free Number |
        """
        subscriber = ''.join([str(random.randint(0, 9)) for _ in range(7)])
        return self._format_number('0800', subscriber, number_format)

    @keyword("Generate Universal Number")
    def generate_universal_number(self, number_format: str = '0') -> str:
        """
        Generates a Saudi universal access number (920 + 6 digits).

        Arguments:
            - number_format: '0' (0920...), '+966' or '00966' prefix style.

        Returns:
            Universal number string.

        Examples:
            | ${uni} = | Generate Universal Number |
        """
        subscriber = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        return self._format_number('0920', subscriber, number_format)
