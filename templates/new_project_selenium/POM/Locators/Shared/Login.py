# Main Login Page 
LOGIN_LOGIN_AS_COORDINATOR_DIV = """
//*[normalize-space(text())='Coordinator' or normalize-space(text())='منسق']/parent::*/parent::*
"""
LOGIN_LOGIN_AS_TRAINING_PROVIDER_DIV = """
//*[normalize-space(text())='Training Provider' or normalize-space(text())='مزود تدريب']/parent::*/parent::*
"""

# Training Provider
LOGIN_TRAINING_PROVIDER_LOGIN_EMAIL_INPUT = """
//*[@name="email"]
"""
LOGIN_TRAINING_PROVIDER_LOGIN_PASSWORD_INPUT = """
//*[@name="password"]
"""
LOGIN_TRAINING_PROVIDER_LOGIN_BUTTON= """
//*[@data-testid="signInLabel"]
"""
LOGIN_TRAINING_PROVIDER_CREATE_ACCOUNT_ANCHOR= """
//*[normalize-space(text())='Create Account' or normalize-space(text())='إنشاء حساب']
"""
LOGIN_TRAINING_PROVIER_OTP_INPUT = lambda index: f"""
//*[@aria-label="Please enter OTP character {index}"]//input
"""
LOGIN_TRAINING_PROVIDER_SUBMIT_OTP_BUTTON = """
//button[@data-testid="submit-btn"]
"""

# Coordinator
LOGIN_COORDINATOR_LOGIN_EMAIL_INPUT = """
//*[@name="email"]
"""
LOGIN_COORDINATOR_LOGIN_PASSWORD_INPUT = """
//*[@name="password"]
"""
LOGIN_COORDINATOR_LOGIN_BUTTON= """
//*[@data-testid="signInLabel"]
"""
LOGIN_COORDINATOR_OTP_INPUT = lambda index: f"""
//*[@aria-label="Please enter OTP character {index}"]//input
"""
LOGIN_COORDINATOR_SUBMIT_OTP_BUTTON = """
//button[@data-testid="submit-btn"]
"""
