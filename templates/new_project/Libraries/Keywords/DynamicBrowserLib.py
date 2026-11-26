"""
Dynamic Browser Library for Robot Framework
Automatically loads and executes JavaScript files from Libraries/Scripts/
"""

import os
from robot.api.deco import keyword
from robot.libraries.BuiltIn import BuiltIn


class DynamicBrowserLib:
    """
    Dynamic JavaScript executor for Robot Framework Browser Library.
    
    Provides a single keyword that:
    1. Auto-loads JS files from Libraries/Scripts/{method_name}.js
    2. Executes window.uiAuto.{method_name}(args) in the browser
    3. Returns Promise results to Robot Framework
    
    Usage:
        Execute Js Method    setSliderDuration    10    33
        
    This will:
        - Load Libraries/Scripts/setSliderDuration.js (once, cached)
        - Execute window.uiAuto.setSliderDuration(10, 33)
        - Return the Promise result
    """
    
    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0'
    
    def __init__(self):
        """Initialize library and setup paths."""
        self.builtin = BuiltIn()
        self.browser_lib = self.builtin.get_library_instance('Browser')
        
        # Path to JS scripts: Libraries/Keywords/ -> ../Scripts/
        current_dir = os.path.dirname(__file__)
        self.scripts_directory = os.path.join(current_dir, '..', 'Scripts')
        
        # Cache loaded scripts to avoid re-injection
        self.loaded_scripts = {}
    
    @keyword
    def execute_js_method(self, method_name, *arguments):
        """
        Execute a JavaScript method from Libraries/Scripts/{method_name}.js
        
        Args:
            method_name: Name of the JS file and method (e.g., 'setSliderDuration')
            *arguments: Arguments to pass to the JavaScript method
            
        Returns:
            The result from the JavaScript Promise
            
        Raises:
            RuntimeError: If the JS file doesn't exist or execution fails
            
        Examples:
            | Execute Js Method | setSliderDuration | 10 | 33 |
            | ${result}= | Execute Js Method | clickButton | #save-btn |
        """
        # Step 1: Load the JS file (if not already loaded)
        self._load_javascript_file(method_name)
        
        # Step 2: Build the JavaScript function call
        javascript_call = self._build_js_function_call(method_name, arguments)
        
        # Step 3: Execute in browser and return result
        try:
            result = self.browser_lib.evaluate_javascript(None, javascript_call)
            return result
        except Exception as error:
            raise RuntimeError(
                f'JavaScript execution failed for method "{method_name}": {error}'
            )
    
    def _load_javascript_file(self, script_name):
        """
        Load JavaScript file from Scripts directory into browser.
        
        Args:
            script_name: Name of the JS file (without .js extension)
            
        Raises:
            RuntimeError: If file doesn't exist
        """
        script_path = os.path.join(self.scripts_directory, f'{script_name}.js')
        
        # Skip if already loaded (cached)
        if script_path in self.loaded_scripts:
            return
        
        # Verify file exists
        if not os.path.exists(script_path):
            raise RuntimeError(
                f'JavaScript file not found: Libraries/Scripts/{script_name}.js\n'
                f'Expected path: {script_path}'
            )
        
        # Read and inject JS into browser
        with open(script_path, 'r', encoding='utf-8') as js_file:
            javascript_code = js_file.read()
        
        self.browser_lib.evaluate_javascript(None, javascript_code)
        
        # Mark as loaded
        self.loaded_scripts[script_path] = True
        self.builtin.log(f'Loaded JavaScript: {script_name}.js', level='DEBUG')
    
    def _build_js_function_call(self, method_name, arguments):
        """
        Build JavaScript function call string with arguments.
        
        Args:
            method_name: Name of the method in window.uiAuto
            arguments: Tuple of arguments to pass
            
        Returns:
            String like: window.uiAuto.setSliderDuration(10, 33)
        """
        # Convert Python args to JS literals (handles strings, numbers, etc.)
        js_arguments = ','.join(repr(arg) for arg in arguments)
        
        # Build the complete JS call
        function_call = f"window.uiAuto['{method_name}']({js_arguments})"
        
        return function_call
