from robot.api.deco import keyword, library
from dateutil import parser
from datetime import datetime
from typing import Union, Optional


@library(scope="GLOBAL", auto_keywords=False)
class DateFormatter:
    """
    Robot Framework library for parsing and formatting dates.
    Supports multiple date format specifications to handle ambiguity.
    """

    def __init__(self):
        self.dayfirst = False  # Default to mm/dd/yyyy
        self.yearfirst = False

    @keyword("Set Date Format Preference")
    def set_date_format_preference(
        self, 
        dayfirst: bool = False, 
        yearfirst: bool = False
    ):
        """
        Sets the default parsing preference for ambiguous dates.
        
        Arguments:
        - dayfirst: If True, assumes dd/mm/yyyy for ambiguous dates
        - yearfirst: If True, assumes yyyy as first component
        
        Examples:
        | Set Date Format Preference | dayfirst=True |
        """
        self.dayfirst = dayfirst
        self.yearfirst = yearfirst

    @keyword("Parse Date To Day Month Year")
    def parse_date_to_day_month_year(
        self, 
        date_input: str, 
        separator: str = "/",
        dayfirst: Optional[bool] = None,
        yearfirst: Optional[bool] = None
    ) -> str:
        """
        Parses any date format and returns it in day/month/year format.
        
        Arguments:
        - date_input: Date string in any common format
        - separator: Character to separate day, month, year (default: /)
        - dayfirst: Override instance setting for this call
        - yearfirst: Override instance setting for this call
        
        Returns:
        - Formatted date string in day/month/year format
        
        Examples:
        | ${formatted} = | Parse Date To Day Month Year | 23/05/2024 | dayfirst=True |
        """
        df = dayfirst if dayfirst is not None else self.dayfirst
        yf = yearfirst if yearfirst is not None else self.yearfirst
        
        try:
            parsed_date = parser.parse(date_input, dayfirst=df, yearfirst=yf)
            return f"{parsed_date.day:02d}{separator}{parsed_date.month:02d}{separator}{parsed_date.year}"
        except Exception as e:
            raise ValueError(f"Unable to parse date '{date_input}': {str(e)}")

    @keyword("Parse Date With Format")
    def parse_date_with_format(
        self,
        date_input: str,
        input_format: str,
        separator: str = "/",
        return_as_dict: bool = False
    ) -> Union[str, dict]:
        """
        Parses date with explicit format string to avoid ambiguity.
        
        Arguments:
        - date_input: Date string to parse
        - input_format: Python strptime format (e.g., '%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d')
        - separator: Output separator (only used if return_as_dict=False)
        - return_as_dict: If True, returns dictionary; if False, returns formatted string
        
        Returns:
        - Either formatted date string or dictionary based on return_as_dict parameter
        
        Examples:
        | ${formatted} = | Parse Date With Format | 01/05/2024 | %d/%m/%Y |
        | ${date_dict} = | Parse Date With Format | 01/05/2024 | %d/%m/%Y | return_as_dict=True |
        | ${formatted} = | Parse Date With Format | 2024/05/01 | %Y/%m/%d | - |
        """
        try:
            parsed_date = datetime.strptime(date_input, input_format)
            
            if return_as_dict:
                return {
                    "day": parsed_date.day,
                    "month": parsed_date.month,
                    "year": parsed_date.year
                }
            else:
                return f"{parsed_date.day:02d}{separator}{parsed_date.month:02d}{separator}{parsed_date.year}"
        except Exception as e:
            raise ValueError(f"Unable to parse date '{date_input}' with format '{input_format}': {str(e)}")

    @keyword("Parse Date To Dictionary")
    def parse_date_to_dictionary(
        self, 
        date_input: str,
        dayfirst: Optional[bool] = None,
        yearfirst: Optional[bool] = None
    ) -> dict:
        """
        Parses any date format and returns it as a dictionary.
        
        Arguments:
        - date_input: Date string in any common format
        - dayfirst: Override instance setting for this call
        - yearfirst: Override instance setting for this call
        
        Returns:
        - Dictionary with keys: day, month, year
        
        Examples:
        | ${date_dict} = | Parse Date To Dictionary | 23/05/2024 | dayfirst=True |
        | Log | ${date_dict}[day] |
        """
        df = dayfirst if dayfirst is not None else self.dayfirst
        yf = yearfirst if yearfirst is not None else self.yearfirst
        
        try:
            parsed_date = parser.parse(date_input, dayfirst=df, yearfirst=yf)
            return {
                "day": parsed_date.day,
                "month": parsed_date.month,
                "year": parsed_date.year
            }
        except Exception as e:
            raise ValueError(f"Unable to parse date '{date_input}': {str(e)}")

    @keyword("Parse Date To Format")
    def parse_date_to_format(
        self, 
        date_input: str, 
        return_as_dict: bool = False,
        separator: str = "/",
        dayfirst: Optional[bool] = None,
        yearfirst: Optional[bool] = None
    ) -> Union[str, dict]:
        """
        Unified keyword that parses date and returns it in specified format.
        
        Arguments:
        - date_input: Date string in any common format
        - return_as_dict: If True, returns dictionary; if False, returns formatted string
        - separator: Character to separate day, month, year when returning string
        - dayfirst: Override instance setting for this call
        - yearfirst: Override instance setting for this call
        
        Returns:
        - Either formatted date string or dictionary
        
        Examples:
        | ${formatted} = | Parse Date To Format | 2024-11-23 |
        | ${date_dict} = | Parse Date To Format | 2024-11-23 | return_as_dict=True |
        """
        if return_as_dict:
            return self.parse_date_to_dictionary(date_input, dayfirst, yearfirst)
        else:
            return self.parse_date_to_day_month_year(date_input, separator, dayfirst, yearfirst)

    @keyword("Convert Date Format")
    def convert_date_format(
        self,
        date_input: str,
        input_format: str,
        output_format: str,
        dayfirst: Optional[bool] = None,
        yearfirst: Optional[bool] = None
    ) -> str:
        """
        Generic method to convert date from one format to another.
        Supports date-only, datetime, and time-only conversions.
        
        Arguments:
        - date_input: Date string to convert
        - input_format: Python strptime format for parsing input (e.g., '%d/%m/%Y', '%Y-%m-%d')
                       Use 'auto' to let the parser automatically detect the format
        - output_format: Python strftime format for output
                        Common formats:
                        - '%Y-%m-%d' for date only (e.g., 2024-11-23)
                        - '%Y-%m-%dT%H:%M:%S' for ISO datetime (e.g., 2024-11-23T00:00:00)
                        - '%Y-%m-%dT%H:%M:%S.%f' for ISO datetime with microseconds
                        - '%H:%M:%S' for time only (e.g., 14:30:00)
                        - '%d/%m/%Y' for day/month/year (e.g., 23/11/2024)
                        - '%B %d, %Y' for long format (e.g., November 23, 2024)
        - dayfirst: Only used when input_format='auto'. Override instance setting
        - yearfirst: Only used when input_format='auto'. Override instance setting
        
        Returns:
        - Formatted date string in the specified output format
        
        Examples:
        | ${iso_date} = | Convert Date Format | 23/11/2024 | %d/%m/%Y | %Y-%m-%d |
        | # Result: 2024-11-23
        
        | ${iso_datetime} = | Convert Date Format | 23/11/2024 | %d/%m/%Y | %Y-%m-%dT%H:%M:%S |
        | # Result: 2024-11-23T00:00:00
        
        | ${time_only} = | Convert Date Format | 2024-11-23 14:30:00 | %Y-%m-%d %H:%M:%S | %H:%M:%S |
        | # Result: 14:30:00
        
        | ${auto_parse} = | Convert Date Format | 23/11/2024 | auto | %Y-%m-%dT%H:%M:%S | dayfirst=True |
        | # Result: 2024-11-23T00:00:00
        """
        try:
            # Parse the input date
            if input_format.lower() == 'auto':
                df = dayfirst if dayfirst is not None else self.dayfirst
                yf = yearfirst if yearfirst is not None else self.yearfirst
                parsed_date = parser.parse(date_input, dayfirst=df, yearfirst=yf)
            else:
                parsed_date = datetime.strptime(date_input, input_format)
            
            # Format the output
            return parsed_date.strftime(output_format)
        except Exception as e:
            raise ValueError(
                f"Unable to convert date '{date_input}' from format '{input_format}' "
                f"to format '{output_format}': {str(e)}"
            )
