"""Validators for data-driven suites. Import with: Library    Libraries/validators.py"""
from robot.api.deco import keyword


@keyword("Password Meets Policy")
def password_meets_policy(password: str) -> bool:
    """A password is valid when it is not empty."""
    return bool(password and password.strip())
