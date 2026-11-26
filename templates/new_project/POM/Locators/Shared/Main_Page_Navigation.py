MAIN_PAGE_NAVIGATION_CURRENT_LAGNUAGE_BUTTON = """
//button[@data-testid="language-switcher"]
"""
MAIN_PAGE_NAVIGATION_CURRENT_LAGNUAGE_TEXT = f"""
{MAIN_PAGE_NAVIGATION_CURRENT_LAGNUAGE_BUTTON}//span
"""
MAIN_PAGE_NAVIGATION_SELECT_ARABIC_LANGUAGE_BUTTON = """
//span[normalize-space(text())='العربية (AR)']/ancestor::button[//p[@data-testid="language-switch-item"]]
"""
MAIN_PAGE_NAVIGATION_SELECT_ENGLISH_LANGUAGE_BUTTON = """
//span[normalize-space(text())='(EN) English']/ancestor::button[//p[@data-testid="language-switch-item"]]"""
MAIN_PAGE_NAVIGATION_TEACH_ON_MUSANED_BUTTON = """
//button[normalize-space(text())='Teach on Musaned' or normalize-space(text())='انضم كمزود تدريب' ]
"""
MAIN_PAGE_NAVIGATION_SIGN_IN_BUTTON = """
//button[normalize-space(text())='Sign In' or normalize-space(text())='تسجيل الدخول' ]
"""
