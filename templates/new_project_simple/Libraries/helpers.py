"""Small example helpers. Import with: Library    Libraries/helpers.py"""
from robot.api.deco import keyword


@keyword("Greeting Word Count")
def greeting_word_count(greeting: str) -> int:
    """Count the words in a greeting string."""
    return len(greeting.split())
