import os
from robot.api.deco import keyword, library
from robot.libraries.BuiltIn import BuiltIn


@library(doc_format='ROBOT')
class BrowserScripting:
    def __init__(self):
        self.builtin = BuiltIn()
        self._browser = None
        self._scripts_dir = None
        self.loaded_scripts = {}

    @property
    def browser(self):
        """Lazy-load Browser library on first access"""
        if self._browser is None:
            try:
                self.builtin.import_library('Browser')
                self._browser = self.builtin.get_library_instance('Browser')
            except Exception as e:
                raise RuntimeError(f"Failed to load Browser library: {e}")
        return self._browser

    @property
    def scripts_dir(self):
        """Lazy-load scripts directory path"""
        if self._scripts_dir is None:
            self._scripts_dir = os.path.join(os.path.dirname(__file__), '..', 'Scripts')
        return self._scripts_dir

    @keyword(name="Run Javascript Script")
    def run_js_script(self, script_string: str, args, element_wrapper: str = "html",
                      customized_wrapper=None, all_elements: bool = False,
                      return_values: bool = False):
        js_function = "(elements,arg)=>" + "{" + script_string + "}"
        if customized_wrapper is not None:
            js_function = customized_wrapper
        print(js_function)
        execution_result = self.browser.evaluate_javascript(element_wrapper, js_function, arg=args,
                                                            all_elements=all_elements)
        if return_values:
            return execution_result

    @keyword(name="Add To HTML Element")
    def add_to_html_element(self, element_locator: str, args, options=None) -> None:
        """
        :param element_locator: The locator for the HTML element (e.g., XPath or CSS selector).
        :param args: A list of actions to perform on the element. Each action is a dictionary with 'attribute' and 'value'.
        :param options: Additional options like 'locator_wrapper', 'element_wrapper', etc.
        :return: None
        """
        js_string = f"""
        let element = document.evaluate(`{element_locator}`, {getattr(options, 'locator_wrapper', 'document')}, null,
XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
        """
        for arg in args:
            js_string = js_string + f"element.{arg['attribute']} = '{arg['value']}';\n"
        self.run_js_script(script_string=js_string, args=None,
                           element_wrapper=getattr(options, 'element_wrapper', 'html'))

    @keyword(name="Change HTML Element")
    def change_html_element(self, element_locator: str, args, options=None) -> None:
        """
        :param element_locator: The locator for the HTML element (e.g., XPath or CSS selector).
        :param args: A list of actions to perform on the element. Each action is a dictionary with 'attribute' and 'value'.
        :param options: Additional options like 'locator_wrapper', 'element_wrapper', etc.
        :return: None
        """
        self.browser.take_screenshot()
        js_string = f"""
            let element = document.evaluate(`{element_locator}`, {getattr(options, 'locator_wrapper', 'document')}, null,
    XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
            """
        for arg in args:
            if arg['action'] == "command":
                js_string = js_string + f"element.{arg['attribute']} = '{arg['value']}';"
            elif arg['action'] == "function":
                js_string = js_string + f"element.{arg['function']};"
        self.run_js_script(script_string=js_string, args=None,
                           element_wrapper=getattr(options, 'element_wrapper', 'html'))

    @keyword(name="Execute JS Method")
    def execute_js_method(self, script_name: str, *args):
        """
        Load and execute external JavaScript from Libraries/Scripts/{script_name}.js
        
        Script must define: window.uiAuto.{script_name} = function(args) {...}
        
        Examples:
        | Execute JS Method | setSliderDuration | 10 | 33 |
        | ${result}= | Execute JS Method | clickElement | #button |
        """
        script_path = os.path.join(self.scripts_dir, f'{script_name}.js')
        
        if script_path not in self.loaded_scripts:
            if not os.path.exists(script_path):
                raise FileNotFoundError(f'Script not found: Libraries/Scripts/{script_name}.js')
            
            with open(script_path, 'r', encoding='utf-8') as f:
                self.browser.evaluate_javascript(None, f.read())
            
            self.loaded_scripts[script_path] = True
        
        js_args = ','.join(repr(arg) for arg in args)
        js_call = f"window.uiAuto['{script_name}']({js_args})"
        
        return self.browser.evaluate_javascript(None, js_call)
