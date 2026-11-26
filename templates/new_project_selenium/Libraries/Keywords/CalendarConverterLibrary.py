from robot.api.deco import keyword
from Libraries.Variables.Date import *


class CalendarConverterLibrary:
    """
    A Robot Framework Library that provides keywords for converting month names 
    to numbers (1-12) and vice-versa across various Arabic and Gregorian calendars.
    
    This library is entirely self-contained and requires no external libraries.
    """

    @staticmethod
    def _reverse_dictionary(input_dict):
        """Helper method to reverse the keys and values of a dictionary."""
        return {v: k for k, v in input_dict.items()}

    # --- 2. Reversed Dictionaries (Number -> Name) ---

    NUMBER_TO_HIJRI_MONTHS = _reverse_dictionary(HIJRI_MONTHS_TO_NUMBER)
    NUMBER_TO_LEVANTINE_GREGORIAN_MONTHS = _reverse_dictionary(LEVANTINE_GREGORIAN_MONTHS)
    NUMBER_TO_LEVANTINE_TRANSLITERATED = _reverse_dictionary(LEVANTINE_GREGORIAN_MONTHS_TRANSLITERATED)
    NUMBER_TO_ARABIC_STANDARD_GREGORIAN = _reverse_dictionary(ARABIC_STANDARD_GREGORIAN_MONTHS)
    NUMBER_TO_ENGLISH_STANDARD_GREGORIAN = _reverse_dictionary(ENGLISH_STANDARD_GREGORIAN_MONTHS)

    # --- 3. Public Lookup Methods (Robot Framework Keywords) ---

    @keyword("Get Month Number From Name")
    def get_number_from_name(self, month_name, calendar_name):
        """
        Keyword to look up the month number (1-12) given a month name and calendar type.

        Available calendar_name values (case-insensitive):
        'hijri_arabic', 'levantine_arabic', 'levantine_transliterated',
        'standard_arabic', 'standard_english'.
        
        Example:
        | ${Number}= | Get Month Number From Name | رمضان | hijri_arabic |
        | Should Be Equal | ${Number} | 9 |
        """
        calendar_maps = {
            "hijri_arabic": HIJRI_MONTHS_TO_NUMBER,
            "levantine_arabic": LEVANTINE_GREGORIAN_MONTHS,
            "levantine_transliterated": LEVANTINE_GREGORIAN_MONTHS_TRANSLITERATED,
            "standard_arabic": ARABIC_STANDARD_GREGORIAN_MONTHS,
            "standard_english": ENGLISH_STANDARD_GREGORIAN_MONTHS
        }
        
        target_dict = calendar_maps.get(calendar_name.lower())
        
        if target_dict is None:
            # Raise an AssertionError, which is the standard way to fail a Robot keyword
            raise AssertionError(f"Error: Calendar type '{calendar_name}' is invalid.")
        
        number = target_dict.get(month_name)
        
        if number is None:
            raise AssertionError(f"Error: Month '{month_name}' not found in the {calendar_name} calendar.")
        
        # In Robot Framework, returning a string representation of an integer is often cleaner
        return str(number)

    @keyword("Get Month Name From Number")
    def get_name_from_number(self, month_number, calendar_name):
        """
        Keyword to look up the month name given a month number (1-12) and calendar type.

        Available calendar_name values (case-insensitive):
        'hijri_arabic', 'levantine_arabic', 'levantine_transliterated',
        'standard_arabic', 'standard_english'.
        
        Example:
        | ${Name}= | Get Month Name From Number | 7 | standard_english |
        | Should Be Equal | ${Name} | July |
        """
        calendar_maps = {
            "hijri_arabic": self.NUMBER_TO_HIJRI_MONTHS,
            "levantine_arabic": self.NUMBER_TO_LEVANTINE_GREGORIAN_MONTHS,
            "levantine_transliterated": self.NUMBER_TO_LEVANTINE_TRANSLITERATED,
            "standard_arabic": self.NUMBER_TO_ARABIC_STANDARD_GREGORIAN,
            "standard_english": self.NUMBER_TO_ENGLISH_STANDARD_GREGORIAN
        }
        
        target_dict = calendar_maps.get(calendar_name.lower())
        
        if target_dict is None:
            raise AssertionError(f"Error: Calendar type '{calendar_name}' is invalid.")
        
        # Ensure input is an integer for lookup
        try:
            month_number = int(month_number)
        except ValueError:
            raise AssertionError("Error: Month number must be an integer.")

        name = target_dict.get(month_number)
        
        if name is None:
            raise AssertionError(f"Error: Month number {month_number} is out of range (1-12) for the {calendar_name} calendar.")
        
        return name
    