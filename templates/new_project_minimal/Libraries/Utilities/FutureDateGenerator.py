# date_generator.py
from robot.api.deco import keyword, library
from datetime import datetime, timedelta
from dateutil import parser
from dateutil.relativedelta import relativedelta
import random

@library(scope="GLOBAL", auto_keywords=False)
class FutureDateGenerator:
    """
    Simplified future date generator for Robot Framework.
    Days/months/years ahead + all formats. Dict optional.
    """

    def __init__(self):
        self.today = datetime.now()
    
    @keyword("Generate Future Date")
    def generate_future_date(self, unit="days", amount=30, as_dict=False):
        """
        Generate future date by days/months/years.
        
        | unit: days/months/years | amount: number | as_dict: True/False |
        """
        amount = int(amount)
        date_obj = self._calculate_future_date(unit, amount)
        return self._return_date(date_obj, as_dict)
    
    @keyword("Parse And Add Days")
    def parse_and_add_days(self, input_date, days=30, as_dict=False):
        """Parse any date format + add days. Dict optional."""
        base_date = parser.parse(input_date)
        future_date = base_date + timedelta(days=int(days))
        return self._return_date(future_date, as_dict)
    
    @keyword("Random Future Date")
    def random_future_date(self, max_days=365, as_dict=False):
        """Random future date (1-max_days). Dict optional."""
        days = random.randint(1, int(max_days))
        future_date = self.today + timedelta(days=days)
        return self._return_date(future_date, as_dict)
    
    def _calculate_future_date(self, unit, amount):
        """Calculate future date based on unit."""
        if unit == "months":
            return self.today + relativedelta(months=amount)
        elif unit == "years":
            return self.today + relativedelta(years=amount)
        else:  # days
            return self.today + timedelta(days=amount)
    
    def _return_date(self, date_obj, as_dict):
        """Return string or full dict based on flag."""
        if not as_dict:
            return date_obj.strftime("%d/%m/%Y")
        
        return {
            "iso": date_obj.strftime("%Y-%m-%d"),
            "dd_mm_yyyy": date_obj.strftime("%d/%m/%Y"),
            "mm_dd_yyyy": date_obj.strftime("%m/%d/%Y"),
            "weekday": date_obj.strftime("%A"),
            "full": date_obj.strftime("%d %B %Y")
        }

# Install: pip install python-dateutil
