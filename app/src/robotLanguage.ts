// Central Robot Framework language definition: file mapping, Monarch grammar,
// completion data (sections / settings / tags / control / built-ins / snippets)
// and small helpers shared by EditorPane + App providers.
import { APP_THEMES, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, monacoThemeId } from "./themes";

export function languageForFile(filename: string): string {
  const lower = filename.toLowerCase().replace(/\\/g, "/");
  const base = lower.split("/").pop() ?? lower;
  if (base.endsWith(".py") || base.endsWith(".pyw")) return "python";
  if (base.endsWith(".robot") || base.endsWith(".resource")) return "robotframework";
  if (base.endsWith(".yaml") || base.endsWith(".yml")) return "yaml";
  if (base.endsWith(".json")) return "json";
  if (base.endsWith(".xml")) return "xml";
  if (base.endsWith(".html") || base.endsWith(".htm")) return "html";
  if (base.endsWith(".css")) return "css";
  if (base.endsWith(".scss")) return "scss";
  if (base.endsWith(".js") || base.endsWith(".cjs") || base.endsWith(".mjs")) return "javascript";
  if (base.endsWith(".ts") || base.endsWith(".mts") || base.endsWith(".cts")) return "typescript";
  if (base.endsWith(".tsx")) return "typescript";
  if (base.endsWith(".sh") || base.endsWith(".bash")) return "shell";
  if (base.endsWith(".ps1")) return "powershell";
  if (base.endsWith(".bat") || base.endsWith(".cmd")) return "bat";
  if (base.endsWith(".md") || base.endsWith(".markdown")) return "markdown";
  if (
    base.endsWith(".toml") ||
    base.endsWith(".cfg") ||
    base.endsWith(".ini") ||
    base.endsWith(".args") ||
    base === "robot.args"
  )
    return "ini";
  return "plaintext";
}

export function isRobotFile(filename: string): boolean {
  return languageForFile(filename) === "robotframework";
}

// ---- completion data -------------------------------------------------------

export const ROBOT_SECTIONS = [
  "*** Settings ***",
  "*** Variables ***",
  "*** Test Cases ***",
  "*** Tasks ***",
  "*** Keywords ***",
  "*** Comments ***",
];

export const ROBOT_SETTINGS = [
  "Documentation",
  "Metadata",
  "Suite Setup",
  "Suite Teardown",
  "Suite Template",
  "Suite Timeout",
  "Test Setup",
  "Test Teardown",
  "Test Template",
  "Test Timeout",
  "Test Tags",
  "Task Setup",
  "Task Teardown",
  "Task Template",
  "Task Timeout",
  "Task Tags",
  "Force Tags",
  "Default Tags",
  "Keyword Tags",
  "Library",
  "Resource",
  "Variables",
  "Name",
  "Language",
];

export const ROBOT_TAGS = [
  "Documentation",
  "Tags",
  "Setup",
  "Teardown",
  "Template",
  "Timeout",
  "Arguments",
  "Return",
];

// Standard + widely used external libraries for `Library` name completion.
export const LIBRARY_NAMES: { name: string; doc: string }[] = [
  { name: "BuiltIn", doc: "Always available, no import needed." },
  { name: "Collections", doc: "Lists and dictionaries." },
  { name: "String", doc: "String manipulation." },
  { name: "DateTime", doc: "Dates, times and conversions." },
  { name: "OperatingSystem", doc: "Files, directories, environment, processes." },
  { name: "Process", doc: "Run and manage system processes." },
  { name: "XML", doc: "Parse and verify XML." },
  { name: "Dialogs", doc: "Pause execution and ask for input." },
  { name: "Remote", doc: "XML-RPC remote library interface." },
  { name: "Telnet", doc: "Telnet connections." },
  { name: "Screenshot", doc: "Desktop screenshots (use Browser Take Screenshot for web)." },
  { name: "Browser", doc: "Playwright web automation (EasyRF default)." },
  { name: "SeleniumLibrary", doc: "Selenium WebDriver automation." },
  { name: "RequestsLibrary", doc: "HTTP API testing." },
  { name: "JSONLibrary", doc: "JSON parsing and validation." },
  { name: "DatabaseLibrary", doc: "Database queries (needs a DB API driver)." },
  { name: "SSHLibrary", doc: "SSH connections and SFTP." },
  { name: "AppiumLibrary", doc: "Mobile automation." },
  { name: "FtpLibrary", doc: "FTP client keywords." },
];

// Longest-first so Monarch alternation prefers ELSE IF over ELSE, etc.
export const ROBOT_CONTROL = [
  "ELSE IF",
  "IN RANGE",
  "IN ENUMERATE",
  "IN ZIP",
  "FOR",
  "END",
  "IF",
  "ELSE",
  "WHILE",
  "TRY",
  "EXCEPT",
  "FINALLY",
  "RETURN",
  "BREAK",
  "CONTINUE",
  "GROUP",
  "SKIP",
  "AS",
  "IN",
];

export const ROBOT_BDD = ["GIVEN", "WHEN", "THEN", "AND", "BUT"];

// One-line docs for control structures (completion details + hover).
export const CONTROL_DOCS: Record<string, string> = {
  FOR: "Loop: FOR  ${item}  IN  @{LIST} … END",
  END: "Close FOR / IF / WHILE / TRY block.",
  IF: "Branch: IF  ${cond} … END",
  "ELSE IF": "Branch: ELSE IF  ${cond}",
  ELSE: "Branch fallback: ELSE",
  WHILE: "Loop while true: WHILE  ${cond} … END (RF 7+)",
  TRY: "Handle errors: TRY … EXCEPT … END",
  EXCEPT: "Catch errors: EXCEPT  <pattern>",
  FINALLY: "Always run: FINALLY",
  RETURN: "Return values: RETURN  ${x}",
  BREAK: "Stop the loop: BREAK",
  CONTINUE: "Skip to next iteration: CONTINUE",
  GROUP: "Group steps: GROUP  name … END",
  SKIP: "Skip: SKIP  reason",
  AS: "Alias: ${x}  AS  ${y}",
  IN: "Loop over values: IN",
  "IN RANGE": "Loop N times: IN RANGE  10 / 0  10  2",
  "IN ENUMERATE": "Loop with index: IN ENUMERATE",
  "IN ZIP": "Loop two lists: IN ZIP",
};

// One-line docs for *** Settings *** names (hover + completion details).
export const SETTING_DOCS: Record<string, string> = {
  Documentation: "Free-form suite documentation.",
  Metadata: "Suite metadata: Metadata  Name  Value",
  "Suite Setup": "Keyword run once before any test in this suite.",
  "Suite Teardown": "Keyword run once after all tests in this suite.",
  "Suite Template": "Default template keyword for every test in this suite.",
  "Suite Timeout": "Fail the suite if it runs longer, e.g. 10 minutes.",
  "Test Setup": "Keyword run before each test.",
  "Test Teardown": "Keyword run after each test (even on failure).",
  "Test Template": "Default template keyword for every test.",
  "Test Timeout": "Fail a test that runs too long, e.g. 2 minutes.",
  "Test Tags": "Tags applied to every test in this suite.",
  "Task Setup": "Keyword run before each task.",
  "Task Teardown": "Keyword run after each task.",
  "Task Template": "Default template keyword for every task.",
  "Task Timeout": "Fail a task that runs too long.",
  "Task Tags": "Tags applied to every task in this suite.",
  "Force Tags": "Deprecated — use Test Tags instead.",
  "Default Tags": "Deprecated — use Test Tags instead.",
  "Keyword Tags": "Tags applied to every keyword in this file.",
  "Library": "Import a test library: Library  Collections",
  "Resource": "Import a resource file: Resource  path/to/file.resource",
  "Variables": "Import a variable file: Variables  path/to/vars.py",
  Name: "Custom name for the suite.",
  Language: "Non-English RF dialect, e.g. Language: fi",
};

// One-line docs for RF automatic (reserved) variables, shown on hover when the
// workspace index has no definition (they come from the runner, not files).
export const AUTO_VAR_DOCS: Record<string, string> = {
  "${CURDIR}": "Directory of the current suite file.",
  "${TEMPDIR}": "System temporary directory.",
  "${EXECDIR}": "Directory where execution was started.",
  "${SPACE}": "A single space character.",
  "${EMPTY}": "Empty string.",
  "${TRUE}": "Boolean True.",
  "${FALSE}": "Boolean False.",
  "${NONE}": "None value.",
  "${NULL}": "Null value (like ${NONE}).",
  "${TEST_NAME}": "Name of the running test.",
  "${TEST_TAGS}": "Tags of the running test.",
  "${TEST_DOCUMENTATION}": "Documentation of the running test.",
  "${SUITE_NAME}": "Name of the current suite.",
  "${SUITE_SOURCE}": "Path of the current suite file.",
  "${SUITE_DOCUMENTATION}": "Documentation of the current suite.",
  "${SUITE_METADATA}": "Metadata of the current suite (dictionary).",
  "${LOG_LEVEL}": "Current log level.",
  "${OUTPUT_DIR}": "Directory for output files.",
  "${KEYWORD_STATUS}": "Status of the last keyword (PASS/FAIL).",
  "${KEYWORD_MESSAGE}": "Message of the last keyword.",
};

// Common BuiltIn / Collections / String / DateTime keywords people type daily.
// Workspace index covers project keywords; this covers the stdlib core so the
// completer is useful even before indexing finishes.
export const BUILTIN_KEYWORDS: { name: string; doc: string }[] = [
  { name: "Log", doc: "Log the given message." },
  { name: "Log Many", doc: "Log the given messages." },
  { name: "Log To Console", doc: "Log the message to the console." },
  { name: "No Operation", doc: "Do nothing." },
  { name: "Comment", doc: "Do nothing (comment row)." },
  { name: "Set Variable", doc: "Set a local variable. Usage: ${x}=  Set Variable  value" },
  { name: "Set Variable If", doc: "${x}=  Set Variable If  ${cond}  true_value  false_value" },
  { name: "Set Suite Variable", doc: "Make a variable available in the current suite." },
  { name: "Set Test Variable", doc: "Make a variable available in the current test." },
  { name: "Set Task Variable", doc: "Make a variable available in the current task." },
  { name: "Set Global Variable", doc: "Make a variable available globally." },
  { name: "VAR", doc: "Define a variable with a scope: VAR  ${x}  value  scope=LOCAL" },
  { name: "Get Variable Value", doc: "Return a variable value or a default: Get Variable Value  ${x}  default" },
  { name: "Get Variables", doc: "Return all variables as a dictionary." },
  { name: "Variable Should Exist", doc: "Fail unless the variable exists." },
  { name: "Variable Should Not Exist", doc: "Fail if the variable exists." },
  { name: "Keyword Should Exist", doc: "Fail unless the keyword exists." },
  { name: "Replace Variables", doc: "Replace variables in the string and return it." },
  { name: "Should Be Equal", doc: "Fail unless first == second." },
  { name: "Should Not Be Equal", doc: "Fail if first == second." },
  { name: "Should Be Equal As Strings", doc: "Fail unless str(first) == str(second)." },
  { name: "Should Be Equal As Numbers", doc: "Fail unless float(first) == float(second)." },
  { name: "Should Be Equal As Integers", doc: "Fail unless int(first) == int(second)." },
  { name: "Should Not Be Equal As Strings", doc: "Fail if strings are equal." },
  { name: "Should Not Be Equal As Numbers", doc: "Fail if numbers are equal." },
  { name: "Should Not Be Equal As Integers", doc: "Fail if integers are equal." },
  { name: "Should Be True", doc: "Fail unless condition is true." },
  { name: "Should Be False", doc: "Fail unless condition is false." },
  { name: "Should Contain", doc: "Fail unless container contains item." },
  { name: "Should Not Contain", doc: "Fail if container contains item." },
  { name: "Should Contain Any", doc: "Fail unless container contains any of the items." },
  { name: "Should Not Contain Any", doc: "Fail if container contains any of the items." },
  { name: "Should Contain X Times", doc: "Fail unless item appears N times." },
  { name: "Should Start With", doc: "Fail unless string starts with prefix." },
  { name: "Should Not Start With", doc: "Fail if string starts with prefix." },
  { name: "Should End With", doc: "Fail unless string ends with suffix." },
  { name: "Should Not End With", doc: "Fail if string ends with suffix." },
  { name: "Should Match", doc: "Fail unless string matches glob pattern." },
  { name: "Should Not Match", doc: "Fail if string matches glob pattern." },
  { name: "Should Match Regexp", doc: "Fail unless string matches regexp." },
  { name: "Should Not Match Regexp", doc: "Fail if string matches regexp." },
  { name: "Should Be Empty", doc: "Fail unless item is empty." },
  { name: "Should Not Be Empty", doc: "Fail if item is empty." },
  { name: "Length Should Be", doc: "Fail unless length(item) == expected." },
  { name: "Should Contain Match", doc: "Fail unless list contains a match for pattern." },
  { name: "Get Length", doc: "Return the length of the item." },
  { name: "Get Count", doc: "Count occurrences of item in container." },
  { name: "Convert To String", doc: "Convert value to string." },
  { name: "Convert To Integer", doc: "Convert value to integer." },
  { name: "Convert To Number", doc: "Convert value to number." },
  { name: "Convert To Boolean", doc: "Convert value to boolean." },
  { name: "Convert To Binary", doc: "Convert value to binary string." },
  { name: "Convert To Octal", doc: "Convert value to octal string." },
  { name: "Convert To Hex", doc: "Convert value to hex string." },
  { name: "Convert To Bytes", doc: "Convert value to bytes." },
  { name: "Catenate", doc: "Join strings with a separator (default space)." },
  { name: "Create List", doc: "Create a list from the given items." },
  { name: "Create Dictionary", doc: "Create a dictionary from key=value pairs." },
  { name: "Get From List", doc: "Return the list item at index." },
  { name: "Get From Dictionary", doc: "Return the dictionary value for key." },
  { name: "Set To Dictionary", doc: "Add key=value pairs to a dictionary." },
  { name: "Remove From Dictionary", doc: "Remove keys from a dictionary." },
  { name: "Append To List", doc: "Append values to a list." },
  { name: "Remove From List", doc: "Remove values from a list." },
  { name: "Evaluate", doc: "Evaluate a Python expression. Usage: ${x}=  Evaluate  1 + 1" },
  { name: "Call Method", doc: "Call a method on an object." },
  { name: "Get Time", doc: "Return the current time." },
  { name: "Sleep", doc: "Pause execution for the given time. e.g. Sleep  2s" },
  { name: "Fail", doc: "Fail the test with a message." },
  { name: "Fatal Error", doc: "Stop the whole suite with a message." },
  { name: "Pass Execution", doc: "Pass the test with a message." },
  { name: "Pass Execution If", doc: "Pass the test if condition is true." },
  { name: "Skip", doc: "Skip the test with a message." },
  { name: "Skip If", doc: "Skip the test if condition is true." },
  { name: "Continue For Loop", doc: "Skip the current FOR iteration." },
  { name: "Continue For Loop If", doc: "Skip the iteration if condition is true." },
  { name: "Exit For Loop", doc: "Stop the enclosing FOR loop." },
  { name: "Exit For Loop If", doc: "Stop the loop if condition is true." },
  { name: "Set Tags", doc: "Add tags to the current test." },
  { name: "Remove Tags", doc: "Remove tags from the current test." },
  { name: "Set Suite Documentation", doc: "Set suite documentation." },
  { name: "Set Suite Metadata", doc: "Set suite metadata." },
  { name: "Set Test Documentation", doc: "Set test documentation." },
  { name: "Set Test Message", doc: "Set test message (shown on failure)." },
  { name: "Run Keyword", doc: "Run the named keyword." },
  { name: "Run Keyword If", doc: "Run keyword when condition is true. Use ELSE for the other branch." },
  { name: "Run Keyword Unless", doc: "Run keyword when condition is false." },
  { name: "Run Keywords", doc: "Run several keywords in sequence (join with AND)." },
  { name: "Run Keyword And Continue On Failure", doc: "Run keyword, continue even if it fails." },
  { name: "Run Keyword And Expect Error", doc: "Run keyword, fail unless the error matches." },
  { name: "Run Keyword And Ignore Error", doc: "Run keyword, return status + value, never fail." },
  { name: "Run Keyword And Return", doc: "Run keyword and return its value." },
  { name: "Run Keyword And Return If", doc: "Return from enclosing keyword if condition holds." },
  { name: "Run Keyword And Return Status", doc: "Run keyword, return True/False instead of failing." },
  { name: "Repeat Keyword", doc: "Repeat a keyword N times. e.g. Repeat Keyword  3  Log  hi" },
  { name: "Wait Until Keyword Succeeds", doc: "Retry a keyword until it passes or timeout. e.g. Wait Until Keyword Succeeds  30s  2s  Keyword" },
  { name: "Set Library Search Order", doc: "Set keyword search order between libraries." },
  { name: "Get Library Instance", doc: "Return the library instance." },
  { name: "Import Library", doc: "Import a library dynamically." },
  { name: "Import Resource", doc: "Import a resource file dynamically." },
  { name: "Import Variables", doc: "Import a variables file dynamically." },
  { name: "Reload Library", doc: "Reload an already imported library." },
  { name: "Set Log Level", doc: "Set the log threshold (TRACE/DEBUG/INFO/WARN/ERROR)." },
  // Collections
  { name: "Combine Lists", doc: "Combine several lists into one." },
  { name: "Convert To List", doc: "Convert the item to a list." },
  { name: "Copy List", doc: "Return a copy of the list." },
  { name: "Count Values In List", doc: "Count how many times value is in list." },
  { name: "Get Dictionary Items", doc: "Return dictionary items as a list." },
  { name: "Get Dictionary Keys", doc: "Return dictionary keys as a list." },
  { name: "Get Dictionary Values", doc: "Return dictionary values as a list." },
  { name: "Get Index From List", doc: "Return the index of value in list." },
  { name: "Get Match Count", doc: "Count list items matching a pattern." },
  { name: "Get Matches", doc: "Return list items matching a pattern." },
  { name: "Get Slice From List", doc: "Return a slice of the list." },
  { name: "Insert Into List", doc: "Insert value at index." },
  { name: "Keep In Dictionary", doc: "Keep only the given keys." },
  { name: "List Should Contain Value", doc: "Fail unless list contains value." },
  { name: "List Should Not Contain Value", doc: "Fail if list contains value." },
  { name: "List Should Contain Sub List", doc: "Fail unless list contains sub-list." },
  { name: "List Should Not Contain Duplicates", doc: "Fail if list has duplicates." },
  { name: "Lists Should Be Equal", doc: "Fail unless lists are equal." },
  { name: "Dictionaries Should Be Equal", doc: "Fail unless dictionaries are equal." },
  { name: "Dictionary Should Contain Key", doc: "Fail unless key exists." },
  { name: "Dictionary Should Not Contain Key", doc: "Fail if key exists." },
  { name: "Dictionary Should Contain Item", doc: "Fail unless key/value pair exists." },
  { name: "Dictionary Should Contain Value", doc: "Fail unless value exists." },
  { name: "Log List", doc: "Log list items." },
  { name: "Log Dictionary", doc: "Log dictionary items." },
  { name: "Pop From Dictionary", doc: "Pop value for key and return it." },
  { name: "Remove Duplicates", doc: "Remove duplicates from list." },
  { name: "Remove Values From List", doc: "Remove all occurrences of values." },
  { name: "Reverse List", doc: "Reverse the list in place." },
  { name: "Set List Value", doc: "Set list[index] = value." },
  { name: "Shuffle List", doc: "Shuffle the list randomly." },
  { name: "Sort List", doc: "Sort the list in place." },
  { name: "Sort Dictionary", doc: "Sort dictionary by key." },
  // String
  { name: "Convert To Lower Case", doc: "Convert string to lower case." },
  { name: "Convert To Upper Case", doc: "Convert string to upper case." },
  { name: "Fetch From Left", doc: "Return text before the marker." },
  { name: "Fetch From Right", doc: "Return text after the marker." },
  { name: "Format String", doc: "Format a template: Format String  Hello {name}  name=Bob" },
  { name: "Generate Random String", doc: "Generate a random string of length N." },
  { name: "Get Line", doc: "Return the line at index." },
  { name: "Get Line Count", doc: "Count lines in the string." },
  { name: "Get Lines Containing String", doc: "Return lines containing the string." },
  { name: "Get Lines Matching Pattern", doc: "Return lines matching a glob." },
  { name: "Get Lines Matching Regexp", doc: "Return lines matching a regexp." },
  { name: "Get Substring", doc: "Return a substring: Get Substring  ${s}  0  5" },
  { name: "Remove String", doc: "Remove substrings from the string." },
  { name: "Remove String Using Regexp", doc: "Remove regexp matches." },
  { name: "Replace String", doc: "Replace search with replacement." },
  { name: "Replace String Using Regexp", doc: "Replace regexp matches." },
  { name: "Should Be String", doc: "Fail unless value is a string." },
  { name: "Should Be Lower Case", doc: "Fail unless string is lower case." },
  { name: "Should Be Upper Case", doc: "Fail unless string is upper case." },
  { name: "Should Be Title Case", doc: "Fail unless string is title case." },
  { name: "Split String", doc: "Split into a list: Split String  a,b,c  ," },
  { name: "Split To Lines", doc: "Split a string into lines." },
  // DateTime
  { name: "Get Current Date", doc: "Return current date/time. e.g. Get Current Date" },
  { name: "Convert Date", doc: "Convert between date formats." },
  { name: "Convert Time", doc: "Convert time string to seconds." },
  { name: "Add Time To Date", doc: "Add time to a date." },
  { name: "Add Time To Time", doc: "Add two time values." },
  { name: "Subtract Date From Date", doc: "Return seconds between two dates." },
  { name: "Subtract Time From Date", doc: "Subtract time from a date." },
  { name: "Subtract Time From Time", doc: "Subtract two time values." },
  // OperatingSystem
  { name: "Create File", doc: "Create a text file." },
  { name: "Create Binary File", doc: "Create a binary file." },
  { name: "Create Directory", doc: "Create a directory." },
  { name: "Copy File", doc: "Copy a file." },
  { name: "Copy Files", doc: "Copy several files." },
  { name: "Copy Directory", doc: "Copy a directory." },
  { name: "Move File", doc: "Move a file." },
  { name: "Move Files", doc: "Move several files." },
  { name: "Move Directory", doc: "Move a directory." },
  { name: "Remove File", doc: "Remove a file." },
  { name: "Remove Files", doc: "Remove several files." },
  { name: "Remove Directory", doc: "Remove a directory." },
  { name: "Empty Directory", doc: "Delete all contents of a directory." },
  { name: "File Should Exist", doc: "Fail unless path is an existing file." },
  { name: "File Should Not Exist", doc: "Fail if path exists." },
  { name: "File Should Be Empty", doc: "Fail unless file is empty." },
  { name: "File Should Not Be Empty", doc: "Fail if file is empty." },
  { name: "Directory Should Exist", doc: "Fail unless path is a directory." },
  { name: "Directory Should Not Exist", doc: "Fail if directory exists." },
  { name: "Directory Should Be Empty", doc: "Fail unless directory is empty." },
  { name: "Get File", doc: "Return file contents as text." },
  { name: "Get Binary File", doc: "Return file contents as bytes." },
  { name: "Get File Size", doc: "Return file size in bytes." },
  { name: "Grep File", doc: "Return lines matching a pattern." },
  { name: "Log File", doc: "Log file contents." },
  { name: "Get Environment Variable", doc: "Return env var or default." },
  { name: "Get Environment Variables", doc: "Return all env vars." },
  { name: "Set Environment Variable", doc: "Set an env var." },
  { name: "Remove Environment Variable", doc: "Delete env vars." },
  { name: "Append To Environment Variable", doc: "Append a value with a separator." },
  { name: "Environment Variable Should Be Set", doc: "Fail unless env var exists." },
  { name: "Join Path", doc: "Join path components." },
  { name: "Join Paths", doc: "Join a base path with components." },
  { name: "Normalize Path", doc: "Normalize a path." },
  { name: "List Directory", doc: "List directory contents." },
  { name: "List Files In Directory", doc: "List files." },
  { name: "List Directories In Directory", doc: "List directories." },
  { name: "Count Files In Directory", doc: "Count files." },
  { name: "Count Directories In Directory", doc: "Count directories." },
  { name: "Count Items In Directory", doc: "Count files + directories." },
  { name: "Wait Until Created", doc: "Wait until path exists." },
  { name: "Wait Until Removed", doc: "Wait until path is gone." },
  { name: "Run", doc: "Run a system command and return output." },
  { name: "Run And Return Rc", doc: "Run and return the return code." },
  { name: "Run And Return Rc And Output", doc: "Run and return rc + output." },
];

// Browser (Playwright) library — the default UI library in EasyRF templates.
export const BROWSER_KEYWORDS: { name: string; doc: string }[] = [
  { name: "New Browser", doc: "Create a browser: New Browser  chromium  headless=True" },
  { name: "New Context", doc: "Create a browser context." },
  { name: "New Page", doc: "Open a new page: New Page  https://example.com" },
  { name: "Go To", doc: "Navigate to a URL." },
  { name: "Go Back", doc: "Go back in history." },
  { name: "Go Forward", doc: "Go forward in history." },
  { name: "Reload", doc: "Reload the page." },
  { name: "Close Page", doc: "Close the current page." },
  { name: "Close Browser", doc: "Close the browser." },
  { name: "Click", doc: "Click an element: Click  css=button.submit" },
  { name: "Fill Text", doc: "Fill a text field: Fill Text  id=username  Bob" },
  { name: "Type Text", doc: "Type text key by key." },
  { name: "Press Keys", doc: "Press keys: Press Keys  id=field  Enter" },
  { name: "Check Checkbox", doc: "Check a checkbox." },
  { name: "Uncheck Checkbox", doc: "Uncheck a checkbox." },
  { name: "Select Options By", doc: "Select dropdown options." },
  { name: "Get Text", doc: "Return text of an element." },
  { name: "Get Title", doc: "Return the page title." },
  { name: "Get Url", doc: "Return the current URL." },
  { name: "Get Attribute", doc: "Return an attribute value." },
  { name: "Get Element Count", doc: "Count matching elements." },
  { name: "Get Element States", doc: "Return element states." },
  { name: "Take Screenshot", doc: "Capture a screenshot." },
  { name: "Wait For Elements State", doc: "Wait until visible/enabled/stable." },
  { name: "Wait For Navigation", doc: "Wait for page navigation." },
  { name: "Hover", doc: "Hover over an element." },
  { name: "Focus", doc: "Focus an element." },
  { name: "Scroll To Element", doc: "Scroll element into view." },
  { name: "Set Viewport Size", doc: "Set viewport width/height." },
  { name: "Get Viewport Size", doc: "Return viewport size." },
  { name: "Handle Future Dialogs", doc: "Auto-dismiss/accept dialogs." },
  { name: "Promise To Wait For Download", doc: "Wait for a download, return path." },
  { name: "Upload File", doc: "Upload via file chooser." },
  { name: "Local Storage Get Item", doc: "Read a localStorage value: Local Storage Get Item  myKey" },
  { name: "Local Storage Set Item", doc: "Write a localStorage value: Local Storage Set Item  myKey  myValue" },
  { name: "Evaluate JavaScript", doc: "Evaluate JavaScript on the page: Evaluate JavaScript  ${selector}  (el) => el.textContent" },
  { name: "Evaluate Javascript", doc: "Alias spelling of Evaluate JavaScript." },
  { name: "Get Cookie", doc: "Return a cookie." },
  { name: "Add Cookie", doc: "Add a cookie." },
];

// Requests-style API keywords (used by the API template layer).
export const API_KEYWORDS: { name: string; doc: string }[] = [
  { name: "GET", doc: "Send a GET request." },
  { name: "POST", doc: "Send a POST request." },
  { name: "PUT", doc: "Send a PUT request." },
  { name: "PATCH", doc: "Send a PATCH request." },
  { name: "DELETE", doc: "Send a DELETE request." },
  { name: "Create Session", doc: "Create an HTTP session." },
  { name: "Set Headers", doc: "Set request headers." },
];

export type RobotSnippet = { label: string; insertText: string; doc: string };

export const ROBOT_SNIPPETS: RobotSnippet[] = [
  {
    label: "Test case",
    insertText: "${1:Test Name}\n    [Documentation]    ${2:What does it prove?}\n    [Tags]    ${3:smoke}\n    ${4:Log    hello}",
    doc: "New test case with documentation, tags and a first step.",
  },
  {
    label: "Keyword",
    insertText: "${1:Keyword Name}\n    [Documentation]    ${2:What does it do?}\n    [Arguments]    ${${3:arg}}\n    ${4:Log    hello}",
    doc: "New keyword with documentation and an [Arguments] row.",
  },
  {
    label: "Log variable",
    insertText: "Log    ${${1:var}}",
    doc: "Log a variable value for debugging.",
  },
  {
    label: "FOR loop",
    insertText: "FOR    ${${1:item}}    IN    @{${2:ITEMS}}\n    ${3:Log    ${${1:item}}}\nEND",
    doc: "Loop over a list: FOR … IN … END",
  },
  {
    label: "FOR IN RANGE",
    insertText: "FOR    ${${1:i}}    IN RANGE    ${2:10}\n    ${3:Log    ${${1:i}}}\nEND",
    doc: "Loop N times: FOR … IN RANGE … END",
  },
  {
    label: "FOR IN ENUMERATE",
    insertText: "FOR    ${${1:index}}    ${${2:item}}    IN ENUMERATE    @{${3:ITEMS}}\n    ${4:Log    ${${1:index}}: ${${2:item}}}\nEND",
    doc: "Loop with index: FOR … IN ENUMERATE … END",
  },
  {
    label: "FOR IN ZIP",
    insertText: "FOR    ${${1:a}}    ${${2:b}}    IN ZIP    @{${3:LIST1}}    @{${4:LIST2}}\n    ${5:Log    ${${1:a}} ${${2:b}}}\nEND",
    doc: "Loop two lists in parallel: FOR … IN ZIP … END",
  },
  {
    label: "WHILE loop",
    insertText: "WHILE    ${${1:condition}}\n    ${2:Log    tick}\nEND",
    doc: "Repeat while true: WHILE … END (RF 7+)",
  },
  {
    label: "IF / ELSE IF / ELSE",
    insertText: "IF    ${${1:condition}}\n    ${2:Log    yes}\nELSE IF    ${3:other}}\n    ${4:Log    other}\nELSE\n    ${5:Log    no}\nEND",
    doc: "Branch: IF / ELSE IF / ELSE / END",
  },
  {
    label: "IF / ELSE",
    insertText: "IF    ${${1:condition}}\n    ${2:Log    yes}\nELSE\n    ${3:Log    no}\nEND",
    doc: "Branch: IF / ELSE / END",
  },
  {
    label: "TRY / EXCEPT / FINALLY",
    insertText: "TRY\n    ${1:Log    try}\nEXCEPT    ${2:Error message}\n    ${3:Log    failed}\nFINALLY\n    ${4:Log    cleanup}\nEND",
    doc: "Handle errors: TRY / EXCEPT / FINALLY / END",
  },
  {
    label: "TRY / EXCEPT",
    insertText: "TRY\n    ${1:Log    try}\nEXCEPT    ${2:Error message}\n    ${3:Log    failed}\nEND",
    doc: "Handle errors: TRY / EXCEPT / END",
  },
  {
    label: "GROUP",
    insertText: "GROUP    ${1:Group name}\n    ${2:Log    step}\nEND",
    doc: "Group steps in the log: GROUP … END",
  },
];

// ---- fuzzy matching --------------------------------------------------------

/** Build insert text for a keyword completion. Args become snippet tab-stops. */
export function keywordInsertText(
  name: string,
  args: string[]
): { text: string; snippet: boolean } {
  if (!args?.length) return { text: name, snippet: false };
  const esc = (s: string) => s.replace(/\$/g, "\\$").replace(/}/g, "\\}");
  const stops = args
    .slice(0, 8)
    .map((a, i) => "    $" + "{" + (i + 1) + ":" + esc(a) + "}")
    .join("");
  return { text: esc(name) + stops, snippet: true };
}

/** Case-insensitive fuzzy score. Prefix > word-boundary > substring > subsequence. -1 = no match. */
export function fuzzyScore(needle: string, haystack: string): number {
  const n = needle.toLowerCase().trim();
  const h = haystack.toLowerCase();
  if (!n) return -1;
  if (h === n) return 200;
  if (h.startsWith(n)) return 150 - (h.length - n.length);
  const words = h.split(/[\s_]+/);
  for (const w of words) {
    if (w.startsWith(n)) return 120 - (h.length - n.length) * 0.5;
  }
  if (h.includes(n)) return 80 - (h.length - n.length) * 0.3;
  // subsequence
  let j = 0;
  for (let i = 0; i < h.length && j < n.length; i++) {
    if (h[i] === n[j]) j++;
  }
  if (j === n.length) return 30 - h.length * 0.1;
  return -1;
}

/** Section header matcher shared by outline, diagnostics, completion and
 * highlighting — accepts both `*** Settings ***` and pipe-form
 * `| *** Settings *** |`. Captured group 1 is the bare section name. */
export const SECTION_HEADER_RE = /^\s*\|?\s*\*{3}\s*(.+?)\s*\*{3}\s*\|?\s*$/;

/** Bare section name of a header line, or null when the line isn't one. */
export function matchSectionHeader(line: string): string | null {
  const m = line.match(SECTION_HEADER_RE);
  return m ? m[1].trim() : null;
}

/** True when the line opens a `*** Section ***` (space- or pipe-separated). */
export function isSectionHeader(line: string): boolean {
  return SECTION_HEADER_RE.test(line);
}

/** Scan upwards from position for the last *** Section *** header. */
export function getRobotSection(model: any, position: any): string {
  try {
    const lineNo: number = position.lineNumber;
    for (let l = lineNo; l >= Math.max(1, lineNo - 400); l--) {
      const text: string = model.getLineContent(l) ?? "";
      const m = text.match(/^\s*\|?\s*\*{3}\s*(settings|variables|test cases?|tasks?|keywords?|comments?)\s*\*{3}\s*\|?/i);
      if (m) return m[1].toLowerCase();
    }
  } catch {
    /* ignore */
  }
  return "";
}

/** Current pipe/space-separated cell + its start column (1-based). */
export function getRobotCell(lineText: string, column: number): { cell: string; startCol: number } {
  const before = lineText.slice(0, column - 1);
  // Empty cell right after a separator: complete from the cursor.
  if (/(( {2,}|\t)|\|\s*)$/.test(before)) return { cell: "", startCol: column };
  const m = before.match(/(?:^|(?: {2,}|\t)|\|\s*)([^\s|][^|]*)$/);
  if (!m || m[1] == null) return { cell: "", startCol: column };
  const cell = m[1];
  const startCol = before.length - cell.length + 1;
  return { cell, startCol };
}

// ---- themes + Monarch grammar ----------------------------------------------

function defineThemes(mon: any) {
  try {
    for (const t of APP_THEMES) {
      try {
        mon.editor.defineTheme(monacoThemeId(t.id), {
          base: t.monacoBase,
          inherit: true,
          rules: t.monacoRules,
          colors: t.monacoColors,
        });
      } catch {
        /* ignore one bad theme */
      }
    }
    // Legacy aliases so old persisted settings / hard-coded ids keep working.
    try {
      const dark = APP_THEMES.find((t) => t.id === DEFAULT_DARK_THEME)!;
      mon.editor.defineTheme("easyrf-dark", {
        base: dark.monacoBase,
        inherit: true,
        rules: dark.monacoRules,
        colors: dark.monacoColors,
      });
      const light = APP_THEMES.find((t) => t.id === DEFAULT_LIGHT_THEME)!;
      mon.editor.defineTheme("easyrf-light", {
        base: light.monacoBase,
        inherit: true,
        rules: light.monacoRules,
        colors: light.monacoColors,
      });
    } catch {
      /* ignore */
    }
  } catch {
    /* ignore */
  }
}

export function defineRobot(mon: any) {
  try {
    defineThemes(mon);
    const ids = mon.languages.getLanguages().map((l: any) => l.id);
    if (!ids.includes("robotframework")) {
      mon.languages.register({ id: "robotframework", extensions: [".robot", ".resource"] });
    }
    mon.languages.setMonarchTokensProvider("robotframework", {
      ignoreCase: true,
      tokenizer: {
        root: [
          // *** Settings ***, *** Variables ***, *** Test Cases ***, *** Tasks ***, *** Keywords ***, *** Comments ***
          // (also in pipe form: `| *** Settings *** |`)
          [/^\s*\|?\s*\*{3}\s*(settings|variables|test cases?|tasks?|keywords?|comments?)\s*\*{3}\s*\|?\s*$/, "keyword"],
          // Unknown *** header (typo guard) — still stands out
          [/^\s*\|?\s*\*{3}.*\*{3}\s*\|?\s*$/, "keyword"],
          // Full-line comment
          [/^\s*#.*$/, "comment"],
          // Continuation marker
          [/^\s*\.\.\./, "keyword"],
          // | cell separator (pipe-separated format)
          [/\|/, "delimiter"],
          // [Documentation], [Tags], [Setup], [Teardown], [Template], [Timeout], [Arguments], [Return]
          [/\[ *(documentation|tags|setup|teardown|template|timeout|arguments|return)\s*\]/, "tag"],
          // Variable start -> nested-aware state so ${${inner}} / ${x}[0] highlight right
          [/[$@&%]\{/, { token: "variable", next: "@variable" }],
          // Settings table first cell: Library, Resource, Variables, Documentation, ...
          [
            /^\s*(documentation|metadata|suite setup|suite teardown|suite template|suite timeout|test setup|test teardown|test template|test timeout|task setup|task teardown|task template|task timeout|force tags|default tags|keyword tags|test tags|task tags|library|resource|variables|name|language)\b/,
            "type",
          ],
          // Control flow / structure keywords (longest first: ELSE IF before ELSE, IN RANGE before IN)
          [/\b(else if|in range|in enumerate|in zip|for|end|if|else|while|try|except|finally|return|break|continue|group|skip|as|in)\b/, "keyword"],
          // BDD prefixes
          [/\b(given|when|then|and|but)\b/, "keyword"],
          // Import paths / URLs read as strings (orange): x.robot, y.resource, lib.py, https://…
          [/[A-Za-z0-9_.\-\\/]+\.(robot|resource|py|yaml|yml|txt|csv|json)\b/, "string"],
          [/https?:\/\/[^\s|]+/, "string"],
          // Quoted strings
          [/"[^"]*"|'[^']*'/, "string"],
          // Numbers
          [/\b\d+(\.\d+)?\b/, "number"],
          // Assignment / separator leftovers
          [/[=\[\]]/, "delimiter"],
          // Trailing comment (after 2+ spaces or pipe — RF comment syntax)
          [/(?: {2,}|\t|\| )#.*$/, "comment"],
          [/#.*$/, "comment"],
        ],
        variable: [
          [/\}/, { token: "variable", next: "@pop" }],
          [/[$@&%]\{/, { token: "variable", next: "@push" }],
          [/[^{}]+/, "variable"],
        ],
      },
    });
    const Indent = mon.languages.IndentAction?.Indent ?? 1;
    const Outdent = mon.languages.IndentAction?.Outdent ?? 3;
    const IndentOutdent = mon.languages.IndentAction?.IndentOutdent ?? 2;
    mon.languages.setLanguageConfiguration("robotframework", {
      comments: { lineComment: "#" },
      brackets: [
        ["{", "}"],
        ["[", "]"],
        ["(", ")"],
      ],
      autoClosingPairs: [
        { open: "{", close: "}" },
        { open: "[", close: "]" },
        { open: "(", close: ")" },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: "${", close: "}" },
        { open: "@{", close: "}" },
        { open: "&{", close: "}" },
        { open: "%{", close: "}" },
      ],
      surroundingPairs: [
        { open: "{", close: "}" },
        { open: "[", close: "]" },
        { open: "(", close: ")" },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: "${", close: "}" },
      ],
      indentationRules: {
        // Body of a test / keyword / control block is indented.
        increaseIndentPattern: /^\s*(FOR|IF|WHILE|TRY|GROUP|WHILE|ELSE|ELSE IF|EXCEPT|FINALLY)\b.*$/i,
        decreaseIndentPattern: /^\s*(END|ELSE|ELSE IF|EXCEPT|FINALLY)\b/i,
      },
      onEnterRules: [
        {
          beforeText: /^\s*(FOR|IF|WHILE|TRY|GROUP)\b.*$/i,
          action: { indentAction: Indent },
        },
        {
          beforeText: /^\s*(ELSE|ELSE IF|EXCEPT|FINALLY)\b.*$/i,
          action: { indentAction: IndentOutdent },
        },
        {
          beforeText: /^\s*END\b.*$/i,
          action: { indentAction: Outdent },
        },
        // A fresh definition line (col 0) opens a body: indent the next line.
        {
          beforeText: /^[^ \t#*|].*$/,
          action: { indentAction: Indent },
        },
      ],
      folding: {
        markers: {
          start: /^\s*\|?\s*\*{3}.*\*{3}\s*\|?\s*$/,
          end: /^\s*\|?\s*\*{3}.*\*{3}\s*\|?\s*$/,
        },
      },
      wordPattern: /([$@&%]\{[^}]*\})|(-?\d*\.\d\w*)|([A-Za-z_][A-Za-z0-9_]*)/,
    });
  } catch {
    /* ignore */
  }
}
