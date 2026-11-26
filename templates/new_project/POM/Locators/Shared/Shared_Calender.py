SHARED_CALENDER_CURRENT_SELECTED_DAY_BUTTON = """
//div[@role="dialog"]//button[@aria-selected="true"]
"""
SHARED_CALENDER_CURRENT_SELECTED_MOTH_YEAR_TXT = """
//div[contains(@class,"MuiPickersCalendarHeader-label") and text()]
"""
SHARED_CALENDER_CURRENT_SELECTED_MONTH_YEAR_BUTTON = f"""
{SHARED_CALENDER_CURRENT_SELECTED_MOTH_YEAR_TXT}/following-sibling::button
"""
SHARED_CALENDER_NAVIGATE_BACK_TO_PREVIOUS_MONTH_BUTTON = """
//*[*[@data-name="arrowRight"]]
"""
SHARED_CALENDER_NAVIGATE_TO_NEXT_MONTH_BUTTON = """
//*[*[@data-name="arrowRight"]]
"""
# Dynamic locators
SHARED_CALENDER_CURRENT_SELECTED_YEAR_BUTTON = (
    lambda year: f"""
//button[normalize-space(text())='{year}']
"""
)
SHARED_CALENDER_PICK_DESIRED_DAY_BUTTON = lambda day: f"""
//button[normalize-space(text())='{day}']
"""
