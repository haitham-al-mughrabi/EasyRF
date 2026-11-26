from robot.api.deco import keyword
from Browser import Browser


class StorageManager:
    """Library for managing browser localStorage and sessionStorage.
    
    This library provides keywords to interact with browser's web storage APIs
    including localStorage and sessionStorage. All output values are automatically
    stripped of single and double quotes.
    """
    
    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    
    def __init__(self):
        self.browser = None
    
    def _get_browser(self):
        """Get Browser library instance."""
        if self.browser is None:
            from robot.libraries.BuiltIn import BuiltIn
            self.browser = BuiltIn().get_library_instance('Browser')
        return self.browser
    
    def _clean_output(self, value):
        """Remove single and double quotes from the output value."""
        if value is None:
            return None
        if isinstance(value, str):
            # Strip single and double quotes from start and end
            return value.strip('\'"')
        return value
    
    # LocalStorage Keywords
    
    @keyword("Set Local Storage Item")
    def set_local_storage_item(self, key: str, value: str):
        """Sets an item in localStorage.
        
        Arguments:
            key: The storage key name
            value: The value to store
            
        Example:
            | Set Local Storage Item | username | john_doe |
        """
        browser = self._get_browser()
        js_code = f"localStorage.setItem('{key}', '{value}')"
        browser.evaluate_javascript(None, js_code)
    
    @keyword("Get Local Storage Item")
    def get_local_storage_item(self, key: str) -> str:
        """Gets an item from localStorage with stripped output.
        
        Arguments:
            key: The storage key name
            
        Returns:
            The value stored for the key (stripped of quotes), or None if not found
            
        Example:
            | ${value}= | Get Local Storage Item | username |
        """
        browser = self._get_browser()
        js_code = f"localStorage.getItem('{key}')"
        result = browser.evaluate_javascript(None, js_code)
        return self._clean_output(result)
    
    @keyword("Remove Local Storage Item")
    def remove_local_storage_item(self, key: str):
        """Removes an item from localStorage.
        
        Arguments:
            key: The storage key name
            
        Example:
            | Remove Local Storage Item | username |
        """
        browser = self._get_browser()
        js_code = f"localStorage.removeItem('{key}')"
        browser.evaluate_javascript(None, js_code)
    
    @keyword("Clear Local Storage")
    def clear_local_storage(self):
        """Clears all items from localStorage.
        
        Example:
            | Clear Local Storage |
        """
        browser = self._get_browser()
        browser.evaluate_javascript(None, "localStorage.clear()")
    
    @keyword("Get Local Storage Length")
    def get_local_storage_length(self) -> int:
        """Returns the number of items in localStorage.
        
        Returns:
            Number of items stored
            
        Example:
            | ${count}= | Get Local Storage Length |
        """
        browser = self._get_browser()
        return browser.evaluate_javascript(None, "localStorage.length")
    
    @keyword("Get Local Storage Key")
    def get_local_storage_key(self, index: int) -> str:
        """Gets the key name at the specified index in localStorage.
        
        Arguments:
            index: The index position
            
        Returns:
            The key name at the given index (stripped of quotes)
            
        Example:
            | ${key}= | Get Local Storage Key | 0 |
        """
        browser = self._get_browser()
        js_code = f"localStorage.key({index})"
        result = browser.evaluate_javascript(None, js_code)
        return self._clean_output(result)
    
    # SessionStorage Keywords
    
    @keyword("Set Session Storage Item")
    def set_session_storage_item(self, key: str, value: str):
        """Sets an item in sessionStorage.
        
        Arguments:
            key: The storage key name
            value: The value to store
            
        Example:
            | Set Session Storage Item | token | abc123 |
        """
        browser = self._get_browser()
        js_code = f"sessionStorage.setItem('{key}', '{value}')"
        browser.evaluate_javascript(None, js_code)
    
    @keyword("Get Session Storage Item")
    def get_session_storage_item(self, key: str) -> str:
        """Gets an item from sessionStorage with stripped output.
        
        Arguments:
            key: The storage key name
            
        Returns:
            The value stored for the key (stripped of quotes), or None if not found
            
        Example:
            | ${value}= | Get Session Storage Item | token |
        """
        browser = self._get_browser()
        js_code = f"sessionStorage.getItem('{key}')"
        result = browser.evaluate_javascript(None, js_code)
        return self._clean_output(result)
    
    @keyword("Remove Session Storage Item")
    def remove_session_storage_item(self, key: str):
        """Removes an item from sessionStorage.
        
        Arguments:
            key: The storage key name
            
        Example:
            | Remove Session Storage Item | token |
        """
        browser = self._get_browser()
        js_code = f"sessionStorage.removeItem('{key}')"
        browser.evaluate_javascript(None, js_code)
    
    @keyword("Clear Session Storage")
    def clear_session_storage(self):
        """Clears all items from sessionStorage.
        
        Example:
            | Clear Session Storage |
        """
        browser = self._get_browser()
        browser.evaluate_javascript(None, "sessionStorage.clear()")
    
    @keyword("Get Session Storage Length")
    def get_session_storage_length(self) -> int:
        """Returns the number of items in sessionStorage.
        
        Returns:
            Number of items stored
            
        Example:
            | ${count}= | Get Session Storage Length |
        """
        browser = self._get_browser()
        return browser.evaluate_javascript(None, "sessionStorage.length")
    
    @keyword("Get Session Storage Key")
    def get_session_storage_key(self, index: int) -> str:
        """Gets the key name at the specified index in sessionStorage.
        
        Arguments:
            index: The index position
            
        Returns:
            The key name at the given index (stripped of quotes)
            
        Example:
            | ${key}= | Get Session Storage Key | 0 |
        """
        browser = self._get_browser()
        js_code = f"sessionStorage.key({index})"
        result = browser.evaluate_javascript(None, js_code)
        return self._clean_output(result)
    
    # Utility Keywords
    
    @keyword("Get All Local Storage Items")
    def get_all_local_storage_items(self) -> dict:
        """Returns all localStorage items as a dictionary with stripped values.
        
        Returns:
            Dictionary containing all key-value pairs (values stripped of quotes)
            
        Example:
            | ${items}= | Get All Local Storage Items |
        """
        browser = self._get_browser()
        js_code = "JSON.stringify(localStorage)"
        result = browser.evaluate_javascript(None, js_code)
        import json
        if result:
            data = json.loads(result)
            # Clean all values in the dictionary
            return {k: self._clean_output(v) for k, v in data.items()}
        return {}
    
    @keyword("Get All Session Storage Items")
    def get_all_session_storage_items(self) -> dict:
        """Returns all sessionStorage items as a dictionary with stripped values.
        
        Returns:
            Dictionary containing all key-value pairs (values stripped of quotes)
            
        Example:
            | ${items}= | Get All Session Storage Items |
        """
        browser = self._get_browser()
        js_code = "JSON.stringify(sessionStorage)"
        result = browser.evaluate_javascript(None, js_code)
        import json
        if result:
            data = json.loads(result)
            # Clean all values in the dictionary
            return {k: self._clean_output(v) for k, v in data.items()}
        return {}
