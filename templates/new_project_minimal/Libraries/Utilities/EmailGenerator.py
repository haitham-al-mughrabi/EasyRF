import random
import string
import time
from datetime import datetime
from typing import List, Optional
from robot.api.deco import keyword, library


@library(scope='GLOBAL', auto_keywords=True)
class EmailGenerator:
    """
    Robot Framework library for generating valid email addresses with dynamic options.
    
    This library provides keywords to generate random, sequential, or custom-pattern
    email addresses for testing purposes.
    
    Examples:
    | Library | EmailGenerator |
    | ${email} = | Generate Random Email |
    | ${email} = | Generate Email With Domain | example.com |
    | ${emails} = | Generate Multiple Emails | count=5 | domain=test.com |
    """
    
    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'
    
    def __init__(self, default_domain: str = "example.com"):
        """
        Initialize EmailGenerator with optional default domain.
        
        Args:
            default_domain: Default domain to use for email generation
        """
        self.default_domain = default_domain
        self.counter = 0
        self.generated_emails = []
    
    @keyword("Generate Random Email")
    def generate_random_email(self, domain: Optional[str] = None, 
                             length: int = 10) -> str:
        """
        Generates a random email address with alphanumeric characters.
        
        Args:
            domain: Email domain (uses default if not specified)
            length: Length of the local part (default: 10)
            
        Returns:
            Valid email address string
            
        Example:
        | ${email} = | Generate Random Email | domain=test.com | length=8 |
        """
        domain = domain or self.default_domain
        local_part = ''.join(random.choices(
            string.ascii_lowercase + string.digits, 
            k=length
        ))
        email = f"{local_part}@{domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Generate Email With Domain")
    def generate_email_with_domain(self, domain: str, 
                                   username: Optional[str] = None) -> str:
        """
        Generates an email with specified domain and optional username.
        
        Args:
            domain: Email domain
            username: Optional username (generates random if not provided)
            
        Returns:
            Valid email address string
            
        Example:
        | ${email} = | Generate Email With Domain | mycompany.com | john.doe |
        """
        if not username:
            username = self.generate_random_email(domain).split('@')[0]
        email = f"{username}@{domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Generate Sequential Email")
    def generate_sequential_email(self, prefix: str = "user", 
                                  domain: Optional[str] = None) -> str:
        """
        Generates sequential email addresses with incrementing counter.
        
        Args:
            prefix: Prefix for the email local part
            domain: Email domain (uses default if not specified)
            
        Returns:
            Sequential email address string
            
        Example:
        | ${email1} = | Generate Sequential Email | tester |
        | ${email2} = | Generate Sequential Email | tester |
        """
        domain = domain or self.default_domain
        self.counter += 1
        email = f"{prefix}{self.counter}@{domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Generate Email With Pattern")
    def generate_email_with_pattern(self, first_name: str, last_name: str,
                                   pattern: str = "first.last",
                                   domain: Optional[str] = None) -> str:
        """
        Generates email based on naming pattern.
        
        Args:
            first_name: First name
            last_name: Last name
            pattern: Pattern to use (first.last, firstlast, first_last, flast, first)
            domain: Email domain (uses default if not specified)
            
        Returns:
            Email address following the specified pattern
            
        Example:
        | ${email} = | Generate Email With Pattern | John | Doe | first.last | company.com |
        """
        domain = domain or self.default_domain
        first = first_name.lower().strip()
        last = last_name.lower().strip()
        
        patterns = {
            "first.last": f"{first}.{last}",
            "firstlast": f"{first}{last}",
            "first_last": f"{first}_{last}",
            "flast": f"{first[0]}{last}",
            "first": f"{first}",
            "lastfirst": f"{last}{first}",
            "last.first": f"{last}.{first}"
        }
        
        local_part = patterns.get(pattern, f"{first}.{last}")
        email = f"{local_part}@{domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Generate Timestamped Email")
    def generate_timestamped_email(self, prefix: str = "test",
                                  domain: Optional[str] = None) -> str:
        """
        Generates email with timestamp for uniqueness.
        
        Args:
            prefix: Prefix for the email
            domain: Email domain (uses default if not specified)
            
        Returns:
            Timestamped email address
            
        Example:
        | ${email} = | Generate Timestamped Email | automation |
        """
        domain = domain or self.default_domain
        timestamp = int(time.time())
        email = f"{prefix}_{timestamp}@{domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Generate Multiple Emails")
    def generate_multiple_emails(self, count: int = 5,
                                domain: Optional[str] = None,
                                prefix: str = "user") -> List[str]:
        """
        Generates multiple unique email addresses.
        
        Args:
            count: Number of emails to generate
            domain: Email domain (uses default if not specified)
            prefix: Prefix for email addresses
            
        Returns:
            List of email addresses
            
        Example:
        | @{emails} = | Generate Multiple Emails | count=10 | domain=test.com | prefix=tester |
        """
        domain = domain or self.default_domain
        emails = []
        for i in range(count):
            email = f"{prefix}_{i+1}_{int(time.time()*1000000) % 1000000}@{domain}"
            emails.append(email)
            self.generated_emails.append(email)
        return emails
    
    @keyword("Generate Email With Subdomain")
    def generate_email_with_subdomain(self, username: Optional[str] = None,
                                     subdomain: str = "mail",
                                     domain: str = "example.com") -> str:
        """
        Generates email with subdomain support.
        
        Args:
            username: Username for email (generates random if not provided)
            subdomain: Subdomain to include
            domain: Base domain
            
        Returns:
            Email with subdomain
            
        Example:
        | ${email} = | Generate Email With Subdomain | john | corp | company.com |
        """
        if not username:
            username = ''.join(random.choices(string.ascii_lowercase, k=8))
        full_domain = f"{subdomain}.{domain}"
        email = f"{username}@{full_domain}"
        self.generated_emails.append(email)
        return email
    
    @keyword("Get All Generated Emails")
    def get_all_generated_emails(self) -> List[str]:
        """
        Returns all emails generated in the current session.
        
        Returns:
            List of all generated email addresses
            
        Example:
        | @{all_emails} = | Get All Generated Emails |
        """
        return self.generated_emails.copy()
    
    @keyword("Clear Generated Emails")
    def clear_generated_emails(self) -> None:
        """
        Clears the list of generated emails and resets counter.
        
        Example:
        | Clear Generated Emails |
        """
        self.generated_emails.clear()
        self.counter = 0
    
    @keyword("Validate Email Format")
    def validate_email_format(self, email: str) -> bool:
        """
        Validates basic email format.
        
        Args:
            email: Email address to validate
            
        Returns:
            True if email format is valid, False otherwise
            
        Example:
        | ${is_valid} = | Validate Email Format | test@example.com |
        """
        import re
        pattern = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
        return bool(re.match(pattern, email))
    
    @keyword("Set Default Domain")
    def set_default_domain(self, domain: str) -> None:
        """
        Sets the default domain for email generation.
        
        Args:
            domain: New default domain
            
        Example:
        | Set Default Domain | newcompany.com |
        """
        self.default_domain = domain
