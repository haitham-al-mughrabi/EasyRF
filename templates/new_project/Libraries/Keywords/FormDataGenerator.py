"""
FormDataGenerator - Robot Framework library for generating form data payloads.
Supports dictionaries, lists of tuples, and multipart/form-data formats.
"""

from typing import Dict, List, Optional, Union, Any, Tuple
from robot.api.deco import keyword, library
from robot.api import logger
import json


@library(scope='SUITE', auto_keywords=True)
class FormDataGenerator:
    """
    Robot Framework library for generating and managing form data payloads.

    Supports:
    - Dictionary format: {'key': 'value'}
    - List of tuples: [('key', 'value'), ('key2', 'value2')]
    - Multipart format: [('field', (filename, fileobj, content_type))]
    """

    ROBOT_LIBRARY_SCOPE = 'SUITE'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    def __init__(self):
        """Initialize the FormDataGenerator library."""
        self.current_payload = []  # List of tuples as primary format
        self.payload_history = []
        logger.info("FormDataGenerator library initialized")

    @keyword("Create Form Payload")
    def create_form_payload(self, **field_data: Any) -> List[Tuple[str, Any]]:
        """
        Create a form data payload as a list of tuples from keyword arguments.

        Args:
            **field_data: Key-value pairs representing form fields

        Returns:
            List of tuples containing form data

        Example:
        | ${payload}= | Create Form Payload | username=john_doe | email=john@example.com | age=25
        """
        self.current_payload = [(key, value) for key, value in field_data.items()]
        self.payload_history.append(self.current_payload.copy())
        logger.info(f"Created form payload with {len(self.current_payload)} fields: {self.current_payload}")
        return self.current_payload

    @keyword("Create Form Payload From List")
    def create_form_payload_from_list(self, tuple_list: List[Tuple[str, Any]]) -> List[Tuple[str, Any]]:
        """
        Create a form payload from a list of tuples.
        Useful when order matters or you have duplicate keys.

        Args:
            tuple_list: List of (key, value) tuples

        Returns:
            List of tuples containing form data

        Example:
        | @{tuples}= | Create List | ('username', 'john') | ('email', 'john@test.com')
        | ${payload}= | Create Form Payload From List | ${tuples}
        """
        self.current_payload = list(tuple_list)
        self.payload_history.append(self.current_payload.copy())
        logger.info(f"Created form payload from list: {self.current_payload}")
        return self.current_payload

    @keyword("Create Form Payload From Dict")
    def create_form_payload_from_dict(self, data_dict: Dict[str, Any]) -> List[Tuple[str, Any]]:
        """
        Create a form payload from a dictionary, converting to list of tuples.

        Args:
            data_dict: Dictionary containing form field data

        Returns:
            List of tuples containing form data

        Example:
        | ${data}= | Create Dictionary | username=admin | password=secret123
        | ${payload}= | Create Form Payload From Dict | ${data}
        """
        self.current_payload = [(key, value) for key, value in data_dict.items()]
        self.payload_history.append(self.current_payload.copy())
        logger.info(f"Created form payload from dict: {self.current_payload}")
        return self.current_payload

    @keyword("Add Field To Payload")
    def add_field_to_payload(self, field_name: str, field_value: Any) -> List[Tuple[str, Any]]:
        """
        Add a field to the current payload.
        Allows duplicate keys (useful for multi-select fields).

        Args:
            field_name: Name of the form field
            field_value: Value to set for the field

        Returns:
            Updated payload as list of tuples

        Example:
        | Add Field To Payload | interests | sports
        | Add Field To Payload | interests | music
        """
        self.current_payload.append((field_name, field_value))
        logger.info(f"Added field '{field_name}' with value '{field_value}'")
        return self.current_payload

    @keyword("Add Multiple Values For Field")
    def add_multiple_values_for_field(self, field_name: str, *values: Any) -> List[Tuple[str, Any]]:
        """
        Add multiple values for the same field name (e.g., checkboxes, multi-select).

        Args:
            field_name: Name of the form field
            *values: Multiple values to add for this field

        Returns:
            Updated payload as list of tuples

        Example:
        | Add Multiple Values For Field | hobbies | reading | gaming | cooking
        """
        for value in values:
            self.current_payload.append((field_name, value))
        logger.info(f"Added {len(values)} values for field '{field_name}': {values}")
        return self.current_payload

    @keyword("Remove Field From Payload")
    def remove_field_from_payload(self, field_name: str, occurrence: int = -1) -> List[Tuple[str, Any]]:
        """
        Remove a field from the current payload.

        Args:
            field_name: Name of the field to remove
            occurrence: Which occurrence to remove (-1 for all, 0 for first, 1 for second, etc.)

        Returns:
            Updated payload as list of tuples

        Example:
        | Remove Field From Payload | temporary_field
        | Remove Field From Payload | interests | occurrence=0
        """
        if occurrence == -1:
            # Remove all occurrences
            original_length = len(self.current_payload)
            self.current_payload = [(k, v) for k, v in self.current_payload if k != field_name]
            removed_count = original_length - len(self.current_payload)
            logger.info(f"Removed {removed_count} occurrence(s) of field '{field_name}'")
        else:
            # Remove specific occurrence
            count = 0
            for i, (key, value) in enumerate(self.current_payload):
                if key == field_name:
                    if count == occurrence:
                        removed_value = self.current_payload.pop(i)
                        logger.info(f"Removed occurrence {occurrence} of field '{field_name}': {removed_value}")
                        break
                    count += 1
        return self.current_payload

    @keyword("Get Current Payload")
    def get_current_payload(self) -> List[Tuple[str, Any]]:
        """
        Get the current form payload as list of tuples.

        Returns:
            Current payload as list of tuples

        Example:
        | ${payload}= | Get Current Payload
        """
        logger.info(f"Current payload: {self.current_payload}")
        return self.current_payload

    @keyword("Get Payload As Dict")
    def get_payload_as_dict(self) -> Dict[str, Any]:
        """
        Convert current payload to dictionary format.
        Note: If duplicate keys exist, only the last value is kept.

        Returns:
            Dictionary representation of payload

        Example:
        | ${dict_payload}= | Get Payload As Dict
        """
        payload_dict = dict(self.current_payload)
        logger.info(f"Payload as dict: {payload_dict}")
        return payload_dict

    @keyword("Get Payload As JSON")
    def get_payload_as_json(self, indent: Optional[int] = None) -> str:
        """
        Get the current payload as a JSON string.
        Converts to dict first, so duplicate keys will be merged.

        Args:
            indent: Number of spaces for indentation

        Returns:
            JSON string representation

        Example:
        | ${json_payload}= | Get Payload As JSON | indent=2
        """
        payload_dict = dict(self.current_payload)
        json_str = json.dumps(payload_dict, indent=indent)
        logger.info(f"Payload as JSON: {json_str}")
        return json_str

    @keyword("Create Multipart File Field")
    def create_multipart_file_field(self, field_name: str, file_path: str,
                                    content_type: Optional[str] = None,
                                    custom_filename: Optional[str] = None) -> Tuple[str, Tuple]:
        """
        Create a multipart/form-data file field tuple.
        Returns format suitable for requests library: (field_name, (filename, fileobj, content_type))

        Args:
            field_name: Name of the form field
            file_path: Path to the file
            content_type: MIME type (optional, e.g., 'image/jpeg')
            custom_filename: Custom filename to send (optional)

        Returns:
            Tuple formatted for multipart upload

        Example:
        | ${file_field}= | Create Multipart File Field | avatar | /path/to/photo.jpg | image/jpeg
        """
        import os

        filename = custom_filename if custom_filename else os.path.basename(file_path)

        try:
            file_obj = open(file_path, 'rb')
            if content_type:
                file_tuple = (filename, file_obj, content_type)
            else:
                file_tuple = (filename, file_obj)

            field_tuple = (field_name, file_tuple)
            logger.info(f"Created multipart file field: {field_name} -> {filename}")
            return field_tuple
        except FileNotFoundError:
            logger.error(f"File not found: {file_path}")
            raise

    @keyword("Add File Field To Payload")
    def add_file_field_to_payload(self, field_name: str, file_path: str,
                                  content_type: Optional[str] = None,
                                  custom_filename: Optional[str] = None) -> List[Tuple[str, Any]]:
        """
        Add a file field to the current payload for multipart/form-data upload.

        Args:
            field_name: Name of the form field
            file_path: Path to the file
            content_type: MIME type (optional)
            custom_filename: Custom filename (optional)

        Returns:
            Updated payload with file field

        Example:
        | Add File Field To Payload | document | /path/to/file.pdf | application/pdf
        """
        file_field = self.create_multipart_file_field(field_name, file_path, content_type, custom_filename)
        self.current_payload.append(file_field)
        logger.info(f"Added file field to payload: {field_name}")
        return self.current_payload

    @keyword("Convert Payload For Requests Library")
    def convert_payload_for_requests_library(self, payload: Optional[List[Tuple[str, Any]]] = None) -> Dict[str, Any]:
        """
        Convert payload to format suitable for Python requests library.
        Separates regular fields and file fields.

        Args:
            payload: Optional payload (uses current if not provided)

        Returns:
            Dictionary with 'data' and 'files' keys for requests.post()

        Example:
        | ${request_data}= | Convert Payload For Requests Library
        | POST | ${url} | data=${request_data['data']} | files=${request_data['files']}
        """
        use_payload = payload if payload is not None else self.current_payload

        data_fields = []
        file_fields = []

        for key, value in use_payload:
            if isinstance(value, tuple) and len(value) >= 2:
                # It's a file field
                file_fields.append((key, value))
            else:
                # Regular field
                data_fields.append((key, value))

        result = {
            'data': data_fields if data_fields else None,
            'files': file_fields if file_fields else None
        }

        logger.info(f"Converted payload - Data fields: {len(data_fields)}, File fields: {len(file_fields)}")
        return result

    @keyword("Merge Payloads")
    def merge_payloads(self, *payloads: List[Tuple[str, Any]]) -> List[Tuple[str, Any]]:
        """
        Merge multiple payloads (lists of tuples) into one.
        Maintains all entries, including duplicates.

        Args:
            *payloads: Variable number of payload lists

        Returns:
            Merged payload as list of tuples

        Example:
        | ${payload1}= | Create Form Payload | username=john
        | ${payload2}= | Create Form Payload | email=john@test.com
        | ${merged}= | Merge Payloads | ${payload1} | ${payload2}
        """
        merged = []
        for payload in payloads:
            if isinstance(payload, dict):
                merged.extend([(k, v) for k, v in payload.items()])
            else:
                merged.extend(payload)

        self.current_payload = merged
        self.payload_history.append(self.current_payload.copy())
        logger.info(f"Merged {len(payloads)} payloads into {len(merged)} total fields")
        return merged

    @keyword("Clear Payload")
    def clear_payload(self) -> None:
        """
        Clear the current payload.

        Example:
        | Clear Payload
        """
        self.current_payload = []
        logger.info("Payload cleared")

    @keyword("Get Field Values")
    def get_field_values(self, field_name: str, payload: Optional[List[Tuple[str, Any]]] = None) -> List[Any]:
        """
        Get all values for a specific field name (useful for multi-value fields).

        Args:
            field_name: Name of the field
            payload: Optional payload (uses current if not provided)

        Returns:
            List of all values for the field

        Example:
        | ${values}= | Get Field Values | hobbies
        """
        use_payload = payload if payload is not None else self.current_payload
        values = [value for key, value in use_payload if key == field_name]
        logger.info(f"Found {len(values)} value(s) for field '{field_name}': {values}")
        return values

    @keyword("Validate Payload Fields")
    def validate_payload_fields(self, required_fields: List[str],
                                payload: Optional[List[Tuple[str, Any]]] = None) -> bool:
        """
        Validate that all required fields are present in the payload.

        Args:
            required_fields: List of required field names
            payload: Optional payload (uses current if not provided)

        Returns:
            True if all required fields present

        Example:
        | @{required}= | Create List | username | email | password
        | Validate Payload Fields | ${required}
        """
        use_payload = payload if payload is not None else self.current_payload
        present_fields = set(key for key, _ in use_payload)
        missing_fields = [field for field in required_fields if field not in present_fields]

        if missing_fields:
            error_msg = f"Missing required fields: {', '.join(missing_fields)}"
            logger.error(error_msg)
            raise ValueError(error_msg)

        logger.info("All required fields are present in payload")
        return True

    @keyword("Get Payload Count")
    def get_payload_count(self) -> int:
        """
        Get the total number of fields in current payload.

        Returns:
            Number of field entries

        Example:
        | ${count}= | Get Payload Count
        """
        count = len(self.current_payload)
        logger.info(f"Payload contains {count} field(s)")
        return count
