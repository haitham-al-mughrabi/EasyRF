// Central Robot Framework language definition: file mapping, Monarch grammar,
// completion data (sections / settings / tags / control / built-ins / snippets)
// and small helpers shared by EditorPane + App providers.
import { APP_THEMES, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, monacoThemeId, withSuggestWidgetColors } from "./themes";

export function languageForFile(filename: string): string {
  const lower = filename.toLowerCase().replace(/\\/g, "/");
  const base = lower.split("/").pop() ?? lower;
  // Extensionless / special basenames first (Dockerfile has no extension).
  if (
    base === "dockerfile" ||
    base === "containerfile" ||
    base === ".dockerignore" ||
    base === ".containerignore" ||
    base.startsWith("dockerfile.") ||
    base.startsWith("containerfile.") ||
    base.endsWith(".dockerfile")
  )
    return "dockerfile";
  if (base.endsWith(".py") || base.endsWith(".pyw")) return "python";
  if (base.endsWith(".robot") || base.endsWith(".resource")) return "robotframework";
  if (base.endsWith(".yaml") || base.endsWith(".yml")) return "yaml";
  if (base.endsWith(".json") || base.endsWith(".jsonc") || base.endsWith(".json5") || base.endsWith(".jsonl") || base.endsWith(".ndjson") || base.endsWith(".jsonlines")) return "json";
  if (
    base.endsWith(".xml") ||
    base.endsWith(".xsl") ||
    base.endsWith(".xslt") ||
    base.endsWith(".xsd") ||
    base.endsWith(".wsdl") ||
    base.endsWith(".plist") ||
    base.endsWith(".rss") ||
    base.endsWith(".atom")
  )
    return "xml";
  if (base.endsWith(".html") || base.endsWith(".htm")) return "html";
  if (base.endsWith(".css")) return "css";
  if (base.endsWith(".scss") || base.endsWith(".less")) return "scss";
  if (base.endsWith(".sql")) return "sql";
  if (base.endsWith(".graphql") || base.endsWith(".gql")) return "graphql";
  if (base.endsWith(".diff") || base.endsWith(".patch")) return "diff";
  if (
    base === "makefile" ||
    base === "gnumakefile" ||
    base === "bsdmakefile" ||
    base.startsWith("makefile.") ||
    base.endsWith(".mk") ||
    base.endsWith(".mak") ||
    base.endsWith(".make")
  )
    return "makefile";
  if (base.endsWith(".js") || base.endsWith(".cjs") || base.endsWith(".mjs")) return "javascript";
  if (base.endsWith(".ts") || base.endsWith(".mts") || base.endsWith(".cts")) return "typescript";
  if (base.endsWith(".tsx")) return "typescript";
  if (base.endsWith(".sh") || base.endsWith(".bash") || base.endsWith(".zsh") || base.endsWith(".ksh")) return "shell";
  if (base.endsWith(".ps1")) return "powershell";
  if (base.endsWith(".bat") || base.endsWith(".cmd")) return "bat";
  if (base.endsWith(".md") || base.endsWith(".markdown") || base.endsWith(".mdown") || base.endsWith(".mkd")) return "markdown";
  if (
    base.endsWith(".toml") ||
    base.endsWith(".cfg") ||
    base.endsWith(".ini") ||
    base.endsWith(".properties") ||
    base.endsWith(".args") ||
    base === "robot.args" ||
    base === ".env" ||
    base.startsWith(".env.")
  )
    return "ini";
  return "plaintext";
}

export function isRobotFile(filename: string): boolean {
  return languageForFile(filename) === "robotframework";
}

/** Human language of a keyword/variable source: Python, Robot, JS or Data.
 *  Extension first; `docType` (the backend assigns "Library-Keyword" only to
 *  .py symbols) and Libraries-path hints cover extension-less sources. */
export function langOfSource(source: string, docType?: string): string {
  const lower = String(source ?? "").toLowerCase().replace(/\\/g, "/");
  if (!lower || lower.startsWith("automatic") || lower.startsWith("local")) return "";
  if (lower.endsWith(".py") || lower.endsWith(".pyw")) return "Python";
  if (lower.endsWith(".js") || lower.endsWith(".cjs") || lower.endsWith(".mjs") || lower.endsWith(".ts")) return "JS";
  if (lower.endsWith(".robot") || lower.endsWith(".resource")) return "Robot";
  if (lower.endsWith(".yaml") || lower.endsWith(".yml") || lower.endsWith(".json") || lower.endsWith(".csv")) return "Data";
  if (docType === "Library-Keyword") return "Python";
  if (lower.includes("/libraries/")) return "Python";
  return "";
}

/** Short file name for narrow completion detail columns. */
export function baseOfSource(source: string): string {
  const s = String(source ?? "").replace(/\\/g, "/");
  const b = s.split("/").pop() ?? s;
  return b || s;
}

/** Implementation language of a well-known RF library (Browser is Node-based). */
export function libLang(name: string): string {
  return /^browser$/i.test(String(name ?? "").trim()) ? "JS" : "Python";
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
  { name: "Browser", doc: "Playwright web automation (Robo-H default)." },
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

// Browser (Playwright) library — the default UI library in Robo-H templates.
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

// ---- embedded JavaScript (Browser Evaluate/Execute JavaScript, Wait For Function) ----

/** Keywords whose arguments (including `...` continuation rows) are JavaScript, not Robot. */
export const JS_EVAL_KEYWORDS = [
  "Evaluate JavaScript",
  "Evaluate Javascript",
  "Execute JavaScript",
  "Execute Javascript",
  "Wait For Function",
];

export type JsCompletion = { name: string; doc: string };

export const JS_KEYWORDS: JsCompletion[] = [
  { name: "const", doc: "Declare a block-scoped constant: const el = document.querySelector('.btn')" },
  { name: "let", doc: "Declare a re-assignable variable: let count = 0" },
  { name: "var", doc: "Declare a function-scoped variable (prefer const/let)." },
  { name: "function", doc: "Declare a function: function name(args) { … }" },
  { name: "return", doc: "Return a value from the function — the keyword receives it." },
  { name: "if", doc: "Branch: if (cond) { … } else { … }" },
  { name: "else", doc: "Fallback branch: else { … } / else if (cond) { … }" },
  { name: "for", doc: "Loop: for (const el of list) { … }" },
  { name: "while", doc: "Loop while true: while (cond) { … }" },
  { name: "do", doc: "Run-then-check loop: do { … } while (cond)" },
  { name: "switch", doc: "Multi-branch: switch (x) { case 1: … }" },
  { name: "case", doc: "Switch branch: case value:" },
  { name: "default", doc: "Switch fallback: default:" },
  { name: "break", doc: "Exit the loop or switch." },
  { name: "continue", doc: "Skip to the next loop iteration." },
  { name: "try", doc: "Handle errors: try { … } catch (e) { … }" },
  { name: "catch", doc: "Catch block: catch (e) { … }" },
  { name: "finally", doc: "Always runs: finally { … }" },
  { name: "throw", doc: "Raise an error: throw new Error('msg')" },
  { name: "new", doc: "Construct: new Date(), new Error('x'), new Map()" },
  { name: "delete", doc: "Remove a property: delete obj.key" },
  { name: "typeof", doc: "Type name: typeof x === 'string'" },
  { name: "instanceof", doc: "Prototype check: el instanceof HTMLElement" },
  { name: "in", doc: "Key check: 'id' in obj" },
  { name: "of", doc: "Iterate values: for (const x of list)" },
  { name: "await", doc: "Wait for a promise: const r = await fetch(url)" },
  { name: "async", doc: "Async function: async (el) => { … }" },
  { name: "yield", doc: "Pause a generator: yield value" },
  { name: "class", doc: "Declare a class: class Foo { … }" },
  { name: "extends", doc: "Inherit: class Bar extends Foo" },
  { name: "static", doc: "Static member: static make() { … }" },
  { name: "constructor", doc: "Initializer: constructor(args) { … }" },
  { name: "get", doc: "Getter: get value() { … }" },
  { name: "set", doc: "Setter: set value(v) { … }" },
  { name: "super", doc: "Parent access: super.method()" },
  { name: "this", doc: "Current object: this.value" },
  { name: "true", doc: "Boolean true." },
  { name: "false", doc: "Boolean false." },
  { name: "null", doc: "No value." },
  { name: "undefined", doc: "Declared but not assigned." },
  { name: "NaN", doc: "Not-a-Number." },
  { name: "Infinity", doc: "Infinite number." },
  { name: "void", doc: "Discard a value: void 0 === undefined" },
  { name: "debugger", doc: "Pause in devtools (no effect headless)." },
];

export const JS_GLOBALS: JsCompletion[] = [
  { name: "document", doc: "Page DOM: document.querySelector('…'), document.body, document.title" },
  { name: "window", doc: "Browser window: window.location, window.localStorage, window.fetch" },
  { name: "console", doc: "Logging: console.log(x), console.warn(x), console.error(x)" },
  { name: "localStorage", doc: "Persistent storage: localStorage.getItem(k), .setItem(k, v)" },
  { name: "sessionStorage", doc: "Tab storage: sessionStorage.getItem(k), .setItem(k, v)" },
  { name: "navigator", doc: "Browser info: navigator.userAgent, navigator.language, navigator.clipboard" },
  { name: "location", doc: "Current URL: location.href, location.pathname, location.search" },
  { name: "history", doc: "Session history: history.back(), history.pushState(…)" },
  { name: "screen", doc: "Screen info: screen.width, screen.height" },
  { name: "fetch", doc: "Network request: await (await fetch(url)).json()" },
  { name: "setTimeout", doc: "Run once after a delay: setTimeout(fn, ms)" },
  { name: "clearTimeout", doc: "Cancel a setTimeout timer." },
  { name: "setInterval", doc: "Run repeatedly: setInterval(fn, ms)" },
  { name: "clearInterval", doc: "Cancel a setInterval timer." },
  { name: "requestAnimationFrame", doc: "Run before the next paint: requestAnimationFrame(fn)" },
  { name: "getComputedStyle", doc: "Resolved CSS: getComputedStyle(el).display" },
  { name: "scrollTo", doc: "Scroll the page: scrollTo(0, 500)" },
  { name: "scrollBy", doc: "Scroll relative: scrollBy(0, 200)" },
  { name: "alert", doc: "Blocking dialog (prefer handling dialogs via the library)." },
  { name: "confirm", doc: "Blocking OK/Cancel dialog." },
  { name: "prompt", doc: "Blocking input dialog (returns the text or null)." },
  { name: "eval", doc: "Run code from a string (slow, avoid when possible)." },
  { name: "arguments", doc: "Array-like function arguments: arguments[0], arguments.length" },
  { name: "atob", doc: "Decode base64: atob('aGk=')" },
  { name: "btoa", doc: "Encode base64: btoa('hi')" },
  { name: "structuredClone", doc: "Deep copy: structuredClone(obj)" },
  { name: "queueMicrotask", doc: "Run after the current task: queueMicrotask(fn)" },
  { name: "cancelAnimationFrame", doc: "Cancel a requestAnimationFrame timer." },
  { name: "matchMedia", doc: "Media query check: matchMedia('(max-width: 600px)').matches" },
  { name: "JSON", doc: "JSON.stringify(value), JSON.parse(text)" },
  { name: "Math", doc: "Math.random(), Math.floor(x), Math.max(a, b), Math.PI" },
  { name: "Object", doc: "Object.keys(o), Object.values(o), Object.entries(o), Object.assign(…)" },
  { name: "Array", doc: "Array.from(list), Array.isArray(x)" },
  { name: "String", doc: "String(x) — convert to string." },
  { name: "Number", doc: "Number(x), Number.parseInt(s), Number.isFinite(x)" },
  { name: "Boolean", doc: "Boolean(x) — convert to boolean." },
  { name: "BigInt", doc: "Arbitrary-precision integers: BigInt(10)" },
  { name: "Symbol", doc: "Unique identifiers: Symbol('id')" },
  { name: "Date", doc: "Dates: new Date(), Date.now()" },
  { name: "RegExp", doc: "Patterns: new RegExp('a+'), /a+/.test(s)" },
  { name: "Error", doc: "Errors: new Error('msg')" },
  { name: "TypeError", doc: "Wrong-type error: new TypeError('expected string')" },
  { name: "RangeError", doc: "Out-of-range error: new RangeError('too large')" },
  { name: "SyntaxError", doc: "Parse error (try/catch JSON.parse with it)." },
  { name: "ReferenceError", doc: "Undefined-variable error." },
  { name: "AggregateError", doc: "Multiple errors: new AggregateError([e1, e2], 'msg')" },
  { name: "Promise", doc: "Async values: Promise.all([…]), promise.then(…)" },
  { name: "Map", doc: "Keyed collection: new Map(), .get(k), .set(k, v)" },
  { name: "Set", doc: "Unique values: new Set(), .add(v), .has(v)" },
  { name: "WeakMap", doc: "GC-friendly keyed collection." },
  { name: "WeakSet", doc: "GC-friendly set." },
  { name: "URL", doc: "Parse URLs: new URL(href), URL.createObjectURL(blob)" },
  { name: "URLSearchParams", doc: "Query strings: new URLSearchParams(location.search).get('q')" },
  { name: "Headers", doc: "Fetch headers: new Headers({ 'X-A': 'b' })" },
  { name: "Request", doc: "Fetch request object." },
  { name: "Response", doc: "Fetch response object." },
  { name: "Blob", doc: "Binary data: new Blob([text], { type: 'text/plain' })" },
  { name: "FileReader", doc: "Read blobs/files asynchronously." },
  { name: "TextEncoder", doc: "Encode text: new TextEncoder().encode(s)" },
  { name: "TextDecoder", doc: "Decode bytes: new TextDecoder().decode(buf)" },
  { name: "crypto", doc: "Crypto: crypto.randomUUID(), crypto.getRandomValues(arr)" },
  { name: "performance", doc: "Timing: performance.now()" },
  { name: "Intl", doc: "Locale APIs: new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' })" },
  { name: "Proxy", doc: "Intercepts: new Proxy(target, { get(t, k) { … } })" },
  { name: "Reflect", doc: "Default behaviors: Reflect.get(obj, key)" },
  { name: "parseInt", doc: "Parse an integer: parseInt('42', 10)" },
  { name: "parseFloat", doc: "Parse a decimal: parseFloat('4.2')" },
  { name: "isNaN", doc: "True when the value is NaN." },
  { name: "isFinite", doc: "True when the value is a finite number." },
  { name: "encodeURI", doc: "Encode a full URI." },
  { name: "decodeURI", doc: "Decode a full URI." },
  { name: "encodeURIComponent", doc: "Encode a query-string value." },
  { name: "decodeURIComponent", doc: "Decode a query-string value." },
  { name: "globalThis", doc: "The global object." },
  { name: "XPathResult", doc: "XPath result codes: XPathResult.FIRST_ORDERED_NODE_TYPE, .ANY_TYPE, .singleNodeValue" },
  { name: "Node", doc: "DOM base class: Node.ELEMENT_NODE, instanceof checks." },
  { name: "Element", doc: "Element base class for instanceof checks." },
  { name: "HTMLElement", doc: "HTML element class for instanceof checks." },
  { name: "Event", doc: "Event base class." },
  { name: "CustomEvent", doc: "Custom events: new CustomEvent('x', { detail })" },
  { name: "KeyboardEvent", doc: "Keyboard event info (key, code)." },
  { name: "MouseEvent", doc: "Pointer event info (clientX, clientY)." },
  { name: "MutationObserver", doc: "Watch DOM changes: new MutationObserver(cb).observe(el, { childList: true })" },
  { name: "IntersectionObserver", doc: "Visibility tracking: new IntersectionObserver(cb).observe(el)" },
  { name: "DOMParser", doc: "Parse HTML/XML: new DOMParser().parseFromString(s, 'text/html')" },
  { name: "XMLSerializer", doc: "To string: new XMLSerializer().serializeToString(node)" },
  { name: "FormData", doc: "Form payloads: new FormData(form)" },
  { name: "File", doc: "File objects (uploads, downloads)." },
  { name: "NodeList", doc: "querySelectorAll result: list.item(i), list.length, list.forEach(…)" },
  { name: "HTMLCollection", doc: "Live element list: coll.item(i), coll.length" },
  { name: "Range", doc: "Document ranges: document.createRange()" },
  { name: "getSelection", doc: "Current selection: getSelection().toString()" },
];

/** `object.` member completions per base name (lowercase keys). */
export const JS_DOT_MEMBERS: Record<string, JsCompletion[]> = {
  document: [
    { name: "querySelector", doc: "First matching element: document.querySelector('.btn')" },
    { name: "querySelectorAll", doc: "All matches: document.querySelectorAll('.row')" },
    { name: "evaluate", doc: "XPath search: document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null)" },
    { name: "getElementById", doc: "Element by id: document.getElementById('main')" },
    { name: "getElementsByClassName", doc: "Live list by class name." },
    { name: "getElementsByTagName", doc: "Live list by tag name." },
    { name: "createElement", doc: "Create a node: document.createElement('div')" },
    { name: "createTextNode", doc: "Create text: document.createTextNode('hi')" },
    { name: "createRange", doc: "Create a range: document.createRange()" },
    { name: "createComment", doc: "Create a comment node." },
    { name: "elementFromPoint", doc: "Top element at x/y: document.elementFromPoint(x, y)" },
    { name: "hasFocus", doc: "True when the document has focus." },
    { name: "body", doc: "The <body> element." },
    { name: "documentElement", doc: "The <html> element (use for scrollHeight/clientHeight)." },
    { name: "head", doc: "The <head> element." },
    { name: "title", doc: "Page title string." },
    { name: "cookie", doc: "Cookie string." },
    { name: "location", doc: "Document location (URL)." },
    { name: "referrer", doc: "Referrer URL string." },
    { name: "readyState", doc: "'loading', 'interactive' or 'complete'." },
    { name: "characterSet", doc: "Encoding, e.g. 'UTF-8'." },
    { name: "visibilityState", doc: "'visible', 'hidden' or 'prerender'." },
    { name: "activeElement", doc: "Currently focused element." },
    { name: "addEventListener", doc: "Listen: document.addEventListener('click', fn)" },
    { name: "removeEventListener", doc: "Stop listening for an event." },
  ],
  window: [
    { name: "location", doc: "Current URL object." },
    { name: "localStorage", doc: "Persistent storage." },
    { name: "sessionStorage", doc: "Tab storage." },
    { name: "navigator", doc: "Browser info object." },
    { name: "document", doc: "The page document." },
    { name: "console", doc: "Logging object." },
    { name: "fetch", doc: "Network requests." },
    { name: "setTimeout", doc: "Run once after a delay." },
    { name: "clearTimeout", doc: "Cancel a timer." },
    { name: "setInterval", doc: "Run repeatedly." },
    { name: "clearInterval", doc: "Cancel an interval." },
    { name: "innerWidth", doc: "Viewport width in px." },
    { name: "innerHeight", doc: "Viewport height in px." },
    { name: "scrollX", doc: "Horizontal scroll offset." },
    { name: "scrollY", doc: "Vertical scroll offset." },
    { name: "pageXOffset", doc: "Horizontal scroll offset (alias of scrollX)." },
    { name: "devicePixelRatio", doc: "Display scaling factor." },
    { name: "name", doc: "Window name." },
    { name: "open", doc: "Open a window/tab: window.open(url)" },
    { name: "close", doc: "Close this window." },
    { name: "scroll", doc: "Scroll to x/y (alias of scrollTo)." },
    { name: "getSelection", doc: "Current selection." },
    { name: "scrollTo", doc: "Scroll to x/y." },
    { name: "scrollBy", doc: "Scroll by dx/dy." },
    { name: "addEventListener", doc: "Listen: window.addEventListener('load', fn)" },
  ],
  console: [
    { name: "log", doc: "Log a value: console.log(x)" },
    { name: "warn", doc: "Warning: console.warn(x)" },
    { name: "error", doc: "Error: console.error(x)" },
    { name: "info", doc: "Info: console.info(x)" },
    { name: "debug", doc: "Debug: console.debug(x)" },
    { name: "table", doc: "Table view: console.table(rows)" },
    { name: "time", doc: "Start timer: console.time('x')" },
    { name: "timeEnd", doc: "Stop timer: console.timeEnd('x')" },
    { name: "trace", doc: "Stack trace: console.trace(x)" },
    { name: "dir", doc: "Inspect object: console.dir(obj)" },
    { name: "clear", doc: "Clear the console." },
    { name: "assert", doc: "Log when false: console.assert(cond, msg)" },
  ],
  json: [
    { name: "stringify", doc: "To JSON text: JSON.stringify(value)" },
    { name: "parse", doc: "From JSON text: JSON.parse(text)" },
  ],
  math: [
    { name: "random", doc: "Random 0–1: Math.random()" },
    { name: "floor", doc: "Round down: Math.floor(x)" },
    { name: "ceil", doc: "Round up: Math.ceil(x)" },
    { name: "round", doc: "Round: Math.round(x)" },
    { name: "max", doc: "Largest: Math.max(a, b)" },
    { name: "min", doc: "Smallest: Math.min(a, b)" },
    { name: "abs", doc: "Absolute: Math.abs(x)" },
    { name: "pow", doc: "Power: Math.pow(x, y)" },
    { name: "sqrt", doc: "Square root: Math.sqrt(x)" },
    { name: "trunc", doc: "Drop decimals: Math.trunc(x)" },
    { name: "sign", doc: "Sign: Math.sign(x) → -1, 0 or 1" },
    { name: "hypot", doc: "Hypotenuse: Math.hypot(x, y)" },
    { name: "log", doc: "Natural log: Math.log(x)" },
    { name: "exp", doc: "e^x: Math.exp(x)" },
    { name: "PI", doc: "π ≈ 3.14159" },
    { name: "E", doc: "Euler's number ≈ 2.718" },
  ],
  array: [
    { name: "from", doc: "From iterable: Array.from(nodeList)" },
    { name: "isArray", doc: "True for arrays: Array.isArray(x)" },
    { name: "of", doc: "From items: Array.of(1, 2, 3)" },
  ],
  arrayproto: [
    { name: "map", doc: "Transform each: list.map((el) => el.textContent)" },
    { name: "filter", doc: "Keep matches: list.filter((el) => el.checked)" },
    { name: "reduce", doc: "Fold: list.reduce((acc, el) => acc + el.value, 0)" },
    { name: "forEach", doc: "Side effects: list.forEach((el) => el.click())" },
    { name: "find", doc: "First match: list.find((el) => …)" },
    { name: "findIndex", doc: "Index of first match." },
    { name: "findLast", doc: "Last match: list.findLast((el) => …)" },
    { name: "at", doc: "Item by index (negative works): list.at(-1)" },
    { name: "item", doc: "Item by index (NodeList/HTMLCollection): list.item(i)" },
    { name: "includes", doc: "Contains: list.includes(x)" },
    { name: "indexOf", doc: "Index of value (-1 when missing)." },
    { name: "join", doc: "To string: list.join(', ')" },
    { name: "slice", doc: "Copy part: list.slice(0, 5)" },
    { name: "splice", doc: "Remove/replace in place." },
    { name: "push", doc: "Append: list.push(x)" },
    { name: "pop", doc: "Remove last." },
    { name: "shift", doc: "Remove first." },
    { name: "unshift", doc: "Prepend: list.unshift(x)" },
    { name: "fill", doc: "Fill with value: list.fill(0)" },
    { name: "lastIndexOf", doc: "Last index of value." },
    { name: "keys", doc: "Index iterator: [...list.keys()]" },
    { name: "values", doc: "Value iterator: [...list.values()]" },
    { name: "entries", doc: "Index+value pairs: [...list.entries()]" },
    { name: "toSorted", doc: "Sorted copy (keeps original): list.toSorted()" },
    { name: "toReversed", doc: "Reversed copy: list.toReversed()" },
    { name: "sort", doc: "Sort in place." },
    { name: "reverse", doc: "Reverse in place." },
    { name: "concat", doc: "Combine: a.concat(b)" },
    { name: "flat", doc: "Flatten nesting: list.flat()" },
    { name: "flatMap", doc: "Map then flatten." },
    { name: "every", doc: "All match: list.every((el) => …)" },
    { name: "some", doc: "Any matches: list.some((el) => …)" },
    { name: "length", doc: "Item count." },
  ],
  object: [
    { name: "keys", doc: "Names: Object.keys(o)" },
    { name: "values", doc: "Values: Object.values(o)" },
    { name: "entries", doc: "Pairs: Object.entries(o)" },
    { name: "assign", doc: "Merge: Object.assign({}, a, b)" },
    { name: "create", doc: "With prototype: Object.create(proto)" },
    { name: "hasOwn", doc: "Own-key check: Object.hasOwn(o, 'k')" },
    { name: "is", doc: "Same value: Object.is(a, b)" },
    { name: "freeze", doc: "Make immutable." },
    { name: "fromEntries", doc: "From pairs: Object.fromEntries(list)" },
  ],
  string: [
    { name: "split", doc: "To list: s.split(', ')" },
    { name: "slice", doc: "Part: s.slice(0, 5)" },
    { name: "substring", doc: "Part: s.substring(0, 5)" },
    { name: "replace", doc: "Replace first: s.replace('a', 'b')" },
    { name: "replaceAll", doc: "Replace all: s.replaceAll('a', 'b')" },
    { name: "match", doc: "Regexp match: s.match(/a+/)" },
    { name: "search", doc: "Index of regexp (-1 when missing)." },
    { name: "includes", doc: "Contains: s.includes('x')" },
    { name: "startsWith", doc: "Prefix check." },
    { name: "endsWith", doc: "Suffix check." },
    { name: "trim", doc: "Strip whitespace." },
    { name: "toLowerCase", doc: "Lower case." },
    { name: "toUpperCase", doc: "Upper case." },
    { name: "at", doc: "Char by index (negative works): s.at(-1)" },
    { name: "charAt", doc: "Char by index: s.charAt(0)" },
    { name: "repeat", doc: "Repeat: 'ab'.repeat(3)" },
    { name: "matchAll", doc: "All regexp matches: [...s.matchAll(/a+/g)]" },
    { name: "padStart", doc: "Left-pad: s.padStart(2, '0')" },
    { name: "padEnd", doc: "Right-pad." },
    { name: "length", doc: "Character count." },
  ],
  number: [
    { name: "parseInt", doc: "Number.parseInt('42', 10)" },
    { name: "parseFloat", doc: "Number.parseFloat('4.2')" },
    { name: "isFinite", doc: "Number.isFinite(x)" },
    { name: "isNaN", doc: "Number.isNaN(x)" },
    { name: "isInteger", doc: "Number.isInteger(x)" },
    { name: "toFixed", doc: "Decimals: x.toFixed(2)" },
    { name: "toString", doc: "To string (base optional): x.toString(16)" },
    { name: "MIN_SAFE_INTEGER", doc: "Smallest safe integer." },
    { name: "EPSILON", doc: "Smallest float gap: Number.EPSILON" },
    { name: "MAX_SAFE_INTEGER", doc: "Largest safe integer." },
  ],
  promise: [
    { name: "resolve", doc: "Resolved promise: Promise.resolve(v)" },
    { name: "reject", doc: "Rejected promise: Promise.reject(e)" },
    { name: "all", doc: "Wait for all: await Promise.all([…])" },
    { name: "allSettled", doc: "Wait for all (never rejects)." },
    { name: "race", doc: "First to settle wins." },
    { name: "any", doc: "First success wins." },
    { name: "withResolvers", doc: "External control: const { promise, resolve, reject } = Promise.withResolvers()" },
    { name: "then", doc: "On success: p.then((v) => …)" },
    { name: "catch", doc: "On error: p.catch((e) => …)" },
    { name: "finally", doc: "Always: p.finally(() => …)" },
  ],
  storage: [
    { name: "getItem", doc: "Read: localStorage.getItem('key')" },
    { name: "setItem", doc: "Write: localStorage.setItem('key', 'value')" },
    { name: "removeItem", doc: "Delete a key." },
    { name: "clear", doc: "Delete everything." },
    { name: "key", doc: "Key by index." },
    { name: "length", doc: "Stored item count." },
  ],
  location: [
    { name: "href", doc: "Full URL string." },
    { name: "hostname", doc: "Host name." },
    { name: "pathname", doc: "Path part." },
    { name: "search", doc: "Query string." },
    { name: "hash", doc: "Fragment (#…)." },
    { name: "reload", doc: "Reload: location.reload()" },
    { name: "assign", doc: "Navigate: location.assign(url)" },
    { name: "replace", doc: "Navigate without history entry." },
  ],
  navigator: [
    { name: "userAgent", doc: "Browser UA string." },
    { name: "language", doc: "UI language, e.g. 'en-US'." },
    { name: "clipboard", doc: "Clipboard API (readText/writeText)." },
    { name: "onLine", doc: "True when online." },
  ],
  history: [
    { name: "back", doc: "Go back." },
    { name: "forward", doc: "Go forward." },
    { name: "go", doc: "Go n steps: history.go(-1)" },
    { name: "pushState", doc: "Add history entry." },
    { name: "replaceState", doc: "Replace history entry." },
    { name: "length", doc: "History entry count." },
  ],
  url: [
    { name: "createObjectURL", doc: "Blob URL: URL.createObjectURL(blob)" },
    { name: "revokeObjectURL", doc: "Release a blob URL." },
    { name: "searchParams", doc: "Query params of a URL object." },
    { name: "pathname", doc: "Path of a URL object." },
    { name: "href", doc: "Full URL string." },
  ],
  element: [
    { name: "querySelector", doc: "First descendant match: el.querySelector('.x')" },
    { name: "querySelectorAll", doc: "All descendant matches." },
    { name: "textContent", doc: "Text inside the element." },
    { name: "innerHTML", doc: "HTML inside the element." },
    { name: "innerText", doc: "Rendered text." },
    { name: "outerHTML", doc: "Element including its own tags." },
    { name: "value", doc: "Input value." },
    { name: "checked", doc: "Checkbox state." },
    { name: "disabled", doc: "Disabled state." },
    { name: "classList", doc: "Classes: el.classList.add('x'), .contains('x')" },
    { name: "className", doc: "Class string." },
    { name: "id", doc: "Element id." },
    { name: "tagName", doc: "Upper-case tag, e.g. 'DIV'." },
    { name: "getAttribute", doc: "Read: el.getAttribute('href')" },
    { name: "setAttribute", doc: "Write: el.setAttribute('a', 'b')" },
    { name: "removeAttribute", doc: "Remove an attribute." },
    { name: "hasAttribute", doc: "Attribute check." },
    { name: "appendChild", doc: "Add a child node." },
    { name: "append", doc: "Append nodes/text: el.append(node, 'text')" },
    { name: "prepend", doc: "Prepend nodes/text: el.prepend(node)" },
    { name: "before", doc: "Insert before: el.before(node)" },
    { name: "after", doc: "Insert after: el.after(node)" },
    { name: "replaceWith", doc: "Swap: el.replaceWith(node)" },
    { name: "cloneNode", doc: "Copy: el.cloneNode(true) (deep)" },
    { name: "contains", doc: "Descendant check: el.contains(node)" },
    { name: "insertAdjacentHTML", doc: "Inject HTML: el.insertAdjacentHTML('beforeend', html)" },
    { name: "getBoundingClientRect", doc: "Position/size: el.getBoundingClientRect() → { x, y, width, height }" },
    { name: "animate", doc: "Animate: el.animate([{ opacity: 0 }], { duration: 300 })" },
    { name: "toggleAttribute", doc: "Toggle: el.toggleAttribute('disabled', true)" },
    { name: "attributes", doc: "All attributes (NamedNodeMap)." },
    { name: "remove", doc: "Remove the element: el.remove()" },
    { name: "click", doc: "Click: el.click()" },
    { name: "focus", doc: "Focus: el.focus()" },
    { name: "blur", doc: "Unfocus: el.blur()" },
    { name: "scrollIntoView", doc: "Scroll to it: el.scrollIntoView()" },
    { name: "closest", doc: "Nearest ancestor match: el.closest('form')" },
    { name: "matches", doc: "Selector check: el.matches('.x')" },
    { name: "addEventListener", doc: "Listen: el.addEventListener('click', fn)" },
    { name: "removeEventListener", doc: "Stop listening." },
    { name: "style", doc: "Inline styles: el.style.display" },
    { name: "dataset", doc: "data-* attributes: el.dataset.userId" },
    { name: "parentElement", doc: "Parent element." },
    { name: "children", doc: "Child elements." },
    { name: "scrollHeight", doc: "Full content height (overflow included)." },
    { name: "clientHeight", doc: "Visible height." },
    { name: "scrollWidth", doc: "Full content width." },
    { name: "clientWidth", doc: "Visible width." },
  ],
  event: [
    { name: "preventDefault", doc: "Cancel default: e.preventDefault()" },
    { name: "stopPropagation", doc: "Stop bubbling: e.stopPropagation()" },
    { name: "target", doc: "Origin element." },
    { name: "currentTarget", doc: "Listening element." },
    { name: "key", doc: "Pressed key ('Enter', 'a', …)." },
    { name: "code", doc: "Physical key code." },
    { name: "clientX", doc: "Pointer X in viewport." },
    { name: "clientY", doc: "Pointer Y in viewport." },
  ],
  error: [
    { name: "message", doc: "Error description: error.message" },
    { name: "stack", doc: "Stack trace string." },
    { name: "name", doc: "Error type name, e.g. 'TypeError'." },
    { name: "cause", doc: "Underlying cause." },
    { name: "toString", doc: "Full error text: error.toString()" },
  ],
  xpathresult: [
    { name: "singleNodeValue", doc: "The matched node (FIRST_ORDERED_NODE_TYPE)." },
    { name: "snapshotLength", doc: "Match count (snapshot types)." },
    { name: "snapshotItem", doc: "Match by index: result.snapshotItem(i)" },
    { name: "iterateNext", doc: "Next match (iterator types)." },
    { name: "stringValue", doc: "String result." },
    { name: "numberValue", doc: "Numeric result." },
    { name: "booleanValue", doc: "Boolean result." },
    { name: "resultType", doc: "Numeric result type code." },
    { name: "invalidIteratorState", doc: "True when an iterator went stale." },
  ],
  map: [
    { name: "get", doc: "Read: m.get(key)" },
    { name: "set", doc: "Write: m.set(key, value)" },
    { name: "has", doc: "Key check: m.has(key)" },
    { name: "delete", doc: "Remove: m.delete(key)" },
    { name: "clear", doc: "Empty the map." },
    { name: "size", doc: "Entry count." },
    { name: "keys", doc: "Key iterator." },
    { name: "values", doc: "Value iterator." },
    { name: "entries", doc: "Pair iterator." },
    { name: "forEach", doc: "Visit each: m.forEach((v, k) => …)" },
  ],
  set: [
    { name: "add", doc: "Add: s.add(value)" },
    { name: "has", doc: "Check: s.has(value)" },
    { name: "delete", doc: "Remove: s.delete(value)" },
    { name: "clear", doc: "Empty the set." },
    { name: "size", doc: "Value count." },
    { name: "keys", doc: "Value iterator (same as values)." },
    { name: "values", doc: "Value iterator." },
    { name: "entries", doc: "Pair iterator." },
    { name: "forEach", doc: "Visit each: s.forEach((v) => …)" },
  ],
  regexp: [
    { name: "test", doc: "Match check: /a+/.test(s)" },
    { name: "exec", doc: "First match + groups: /a+/.exec(s)" },
    { name: "source", doc: "Pattern text." },
    { name: "flags", doc: "Flags string, e.g. 'gi'." },
    { name: "global", doc: "True with the g flag." },
    { name: "ignoreCase", doc: "True with the i flag." },
    { name: "multiline", doc: "True with the m flag." },
    { name: "lastIndex", doc: "Next search start (stateful with g)." },
  ],
  date: [
    { name: "getTime", doc: "Milliseconds since epoch." },
    { name: "getFullYear", doc: "Year, e.g. 2026." },
    { name: "getMonth", doc: "Month 0–11." },
    { name: "getDate", doc: "Day of month 1–31." },
    { name: "getDay", doc: "Weekday 0–6 (Sunday first)." },
    { name: "getHours", doc: "Hour 0–23." },
    { name: "getMinutes", doc: "Minutes 0–59." },
    { name: "getSeconds", doc: "Seconds 0–59." },
    { name: "toISOString", doc: "ISO string: '2026-01-01T00:00:00.000Z'." },
    { name: "toLocaleString", doc: "Local format: d.toLocaleString('en-GB')" },
    { name: "toLocaleDateString", doc: "Local date only." },
    { name: "valueOf", doc: "Primitive (ms since epoch)." },
  ],
};

/** Generic object members used when the base isn't a known DOM/JS object. */
export const JS_OBJECT_PROTO: JsCompletion[] = [
  { name: "toString", doc: "String form: x.toString()" },
  { name: "valueOf", doc: "Primitive value." },
  { name: "hasOwnProperty", doc: "Own-key check: o.hasOwnProperty('k')" },
  { name: "constructor", doc: "Creating function." },
];

/** Everyday members offered for an unknown base (often a local JS variable).
 * Includes the generic Object/Map/URLSearchParams-style accessors plus the
 * geometry fields of getBoundingClientRect() results. */
export const JS_UNIVERSAL_MEMBERS: JsCompletion[] = [
  { name: "length", doc: "Count: string/array length." },
  { name: "size", doc: "Count: Map/Set/headers size." },
  { name: "value", doc: "Input value." },
  { name: "name", doc: "Name (element id, error type, window name…)." },
  { name: "textContent", doc: "Text inside the element." },
  { name: "innerHTML", doc: "HTML inside the element." },
  { name: "style", doc: "Inline styles." },
  { name: "dataset", doc: "data-* attributes." },
  { name: "get", doc: "Read by key: m.get(k), headers.get(n), params.get(q)" },
  { name: "set", doc: "Write by key: m.set(k, v)" },
  { name: "has", doc: "Key check: m.has(k)" },
  { name: "delete", doc: "Remove by key." },
  { name: "clear", doc: "Empty it." },
  { name: "keys", doc: "Keys iterator." },
  { name: "values", doc: "Values iterator." },
  { name: "entries", doc: "Pair iterator." },
  { name: "x", doc: "X position (rect/viewport)." },
  { name: "y", doc: "Y position (rect/viewport)." },
  { name: "top", doc: "Top edge (rect)." },
  { name: "left", doc: "Left edge (rect)." },
  { name: "bottom", doc: "Bottom edge (rect)." },
  { name: "right", doc: "Right edge (rect)." },
  { name: "width", doc: "Width (rect/screen)." },
  { name: "height", doc: "Height (rect/screen)." },
  { name: "querySelector", doc: "First descendant match." },
  { name: "querySelectorAll", doc: "All descendant matches." },
  { name: "map", doc: "Transform each item." },
  { name: "filter", doc: "Keep matching items." },
  { name: "includes", doc: "Contains check." },
  { name: "toString", doc: "String form." },
];

/** Member completions for `base.` — known objects win, element/list aliases next, generic fallback last. */
export function jsDotMembersFor(base: string): JsCompletion[] {
  const b = (base ?? "").toLowerCase();
  if (!b) return [];
  const direct = (JS_DOT_MEMBERS as Record<string, JsCompletion[]>)[b];
  if (direct) return direct;
  if (b === "localstorage" || b === "sessionstorage") return JS_DOT_MEMBERS.storage;
  if (["el", "element", "target", "currenttarget", "node", "btn", "button", "input", "field", "form", "link", "doc"].includes(b)) {
    return b === "doc" ? JS_DOT_MEMBERS.document : JS_DOT_MEMBERS.element;
  }
  if (["elements", "els", "nodes", "list", "items", "rows", "options", "matches", "map", "dict", "cache", "headers", "params", "regex", "regexp", "pattern", "date", "set"].includes(b)) {
    if (b === "map" || b === "dict" || b === "cache" || b === "headers" || b === "params") return JS_DOT_MEMBERS.map;
    if (b === "set") return JS_DOT_MEMBERS.set;
    if (b === "regex" || b === "regexp" || b === "pattern") return JS_DOT_MEMBERS.regexp;
    if (b === "date") return JS_DOT_MEMBERS.date;
    return [...JS_DOT_MEMBERS.arrayproto, ...JS_DOT_MEMBERS.element.slice(0, 6)];
  }
  if (["e", "evt", "event"].includes(b)) return JS_DOT_MEMBERS.event;
  if (["arr", "array", "args", "data", "results", "values"].includes(b)) return JS_DOT_MEMBERS.arrayproto;
  // Local-variable names: `docElement`, `evaluated_element`, `myButton`, …
  if (b.includes("element") && !b.includes("elements")) return JS_DOT_MEMBERS.element;
  if (b.includes("document")) return JS_DOT_MEMBERS.document;
  if (b.includes("xpath")) return JS_DOT_MEMBERS.xpathresult;
  if (b.includes("error") || b.includes("exception")) return JS_DOT_MEMBERS.error;
  if (b.includes("event")) return JS_DOT_MEMBERS.event;
  if (
    b.includes("element") || b.includes("list") || b.includes("array") || b.includes("collection") ||
    b.includes("rows") || b.includes("items") || b.includes("nodes") || b.includes("matches")
  ) {
    return JS_DOT_MEMBERS.arrayproto;
  }
  return [...JS_UNIVERSAL_MEMBERS, ...JS_OBJECT_PROTO];
}

/** One-line doc for a JS word, optionally qualified by its `base.` object. */
export function jsDocFor(word: string, base?: string | null): string | null {
  const w = (word ?? "").toLowerCase();
  if (!w) return null;
  if (base) {
    const hit = jsDotMembersFor(base).find((m) => m.name.toLowerCase() === w);
    if (hit) return hit.doc;
    return null;
  }
  const hit =
    JS_KEYWORDS.find((k) => k.name.toLowerCase() === w) ??
    JS_GLOBALS.find((g) => g.name.toLowerCase() === w);
  return hit ? hit.doc : null;
}

export type JsSnippet = { label: string; insertText: string; doc: string };

export const JS_SNIPPETS: JsSnippet[] = [
  {
    label: "(elements, arg) => { … }",
    insertText: "(${1:elements}, ${2:arg}) => {\n    ${3:return ...;}\n}",
    doc: "Arrow function receiving the page elements and the RF arg.",
  },
  {
    label: "document.querySelector",
    insertText: "document.querySelector('${1:selector}')",
    doc: "First matching element (or null).",
  },
  {
    label: "document.documentElement",
    insertText: "document.documentElement",
    doc: "The <html> element — use for scrollHeight / clientHeight.",
  },
  {
    label: "document.body",
    insertText: "document.body",
    doc: "The <body> element.",
  },
  {
    label: "document.title",
    insertText: "document.title",
    doc: "Page title string.",
  },
  {
    label: "console.log",
    insertText: "console.log(${1:x})",
    doc: "Log a value.",
  },
  {
    label: "texts of all matches",
    insertText: "Array.from(document.querySelectorAll('${1:selector}')).map((el) => el.${2:textContent})",
    doc: "Collect one property from every match.",
  },
  {
    label: "scrollability check",
    insertText: "() => {\n    const doc = document.documentElement;\n    return doc.scrollHeight > doc.clientHeight;\n}",
    doc: "True when the page can scroll.",
  },
  {
    label: "localStorage get",
    insertText: "localStorage.getItem('${1:key}')",
    doc: "Read a stored value (null when missing).",
  },
  {
    label: "localStorage set",
    insertText: "localStorage.setItem('${1:key}', '${2:value}')",
    doc: "Write a stored value.",
  },
  {
    label: "JSON stringify",
    insertText: "JSON.stringify(${1:value})",
    doc: "Value to JSON text.",
  },
  {
    label: "JSON parse",
    insertText: "JSON.parse(${1:text})",
    doc: "JSON text to value.",
  },
  {
    label: "await fetch json",
    insertText: "await (await fetch(${1:url})).json()",
    doc: "GET JSON in one line (needs async).",
  },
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
  {
    label: "Test with Setup/Teardown",
    insertText: "${1:Test Name}\n    [Documentation]    ${2:What does it prove?}\n    [Tags]    ${3:smoke}\n    [Setup]    ${4:Log    setup}\n    ${5:Log    hello}\n    [Teardown]    ${6:Log    teardown}",
    doc: "Test skeleton with Setup and Teardown rows.",
  },
  {
    label: "Test with Template",
    insertText: "${1:Test Name}\n    [Template]    ${2:Keyword Name}\n    ${3:arg1}    ${4:expected}",
    doc: "Data-driven test: every body row is arguments to the template.",
  },
  {
    label: "Suite Setup/Teardown",
    insertText: "Suite Setup    ${1:Log    suite setup}\nSuite Teardown    ${2:Log    suite teardown}",
    doc: "Settings rows: run once before/after the whole suite.",
  },
  {
    label: "VAR with scope",
    insertText: "VAR    ${${1:var}}    ${2:value}    scope=${3:LOCAL}",
    doc: "Define a variable with an explicit scope (LOCAL/TEST/SUITE/GLOBAL).",
  },
  {
    label: "Browser: New Page + Go To",
    insertText: "New Browser    chromium    headless=True\nNew Context\nNew Page    ${1:https://example.com}",
    doc: "Minimal Browser setup: launch, context, open a page.",
  },
  {
    label: "API: GET + check",
    insertText: "Create Session    api    ${1:https://example.com}\n${2:resp}=    GET On Session    api    ${3:/path}\nShould Be Equal As Integers    ${2:resp.status_code}    200",
    doc: "HTTP GET via a session, then assert the status code.",
  },
  {
    label: "Evaluate JavaScript",
    insertText: "Evaluate JavaScript    ${1:selector}    (el) => ${2:el.textContent}",
    doc: "Run JS in the page and return the value.",
  },
  {
    label: "[Arguments] + [Return]",
    insertText: "[Arguments]    ${${1:arg}}\n[Return]    ${${1:arg}}",
    doc: "Keyword signature: declare inputs and the return value.",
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
          colors: withSuggestWidgetColors(t.monacoColors, (t.vars as any)?.["--accent"] ?? ""),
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
        colors: withSuggestWidgetColors(dark.monacoColors, (dark.vars as any)?.["--accent"] ?? ""),
      });
      const light = APP_THEMES.find((t) => t.id === DEFAULT_LIGHT_THEME)!;
      mon.editor.defineTheme("easyrf-light", {
        base: light.monacoBase,
        inherit: true,
        rules: light.monacoRules,
        colors: withSuggestWidgetColors(light.monacoColors, (light.vars as any)?.["--accent"] ?? ""),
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
      // Whole-word lists for `cases` (fixes https://github.com/microsoft/monaco-editor/issues/890
      // where /\bIN\b/ matches "Login" -> "Log"+"in" because Monarch matches substrings).
      // RF control (FOR/IF/END/IN/AS/...) + BDD are NOT here on purpose: they are
      // highlighted via semantic tokens with RF cell awareness (splitRfCells), so
      // "Login As Training Provider" (single cell, single spaces) stays uniform.
      keywords: [
        "const", "let", "var", "function", "await", "async", "new", "delete",
        "typeof", "instanceof", "throw", "true", "false", "null", "undefined",
        "nan", "infinity", "void", "debugger", "yield", "class", "extends",
        "static", "constructor", "super", "this",
      ],
      typeKeywords: [
        "document", "window", "navigator", "location", "history", "screen",
        "localstorage", "sessionstorage", "console", "fetch", "settimeout",
        "cleartimeout", "setinterval", "clearinterval", "json", "math", "object",
        "array", "string", "number", "boolean", "date", "regexp", "error",
        "promise", "map", "set", "symbol", "url", "crypto", "performance",
      ],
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
          // => arrow reads as code, not as an RF named-arg `=`.
          [/=>/, "keyword"],
          // Import paths / URLs read as strings (orange): x.robot, y.resource, lib.py, https://…
          // (before the generic word rule so `foo.robot` stays one string token,
          // not `foo` (word) + `.robot` (type)).
          [/[A-Za-z0-9_.\-\\/]+\.(robot|resource|py|yaml|yml|txt|csv|json)\b/, "string"],
          [/https?:\/\/[^\s|]+/, "string"],
          // Quoted strings
          [/"[^"]*"|'[^']*'/, "string"],
          // Whole words with `cases`: fixes the Monarch substring bug where
          // /\b(in|as)\b/ matches "Login" as "Log"+"in" (Monarch advances one
          // char at a time on substrings). Consuming the full identifier first
          // guarantees `in`/`as` inside words are never separate tokens.
          [/[A-Za-z_][A-Za-z0-9_]*/, { cases: { "@keywords": "keyword", "@typeKeywords": "type", "@default": "" } }],
          // Numbers (after the word rule so `a1` stays one identifier, not `a`+`1`).
          [/\b\d+(\.\d+)?\b/, "number"],
          // `object.member` reads as code (after strings/URLs/numbers so
          // `foo.resource`, `https://…` and `1.5` keep their own colors;
          // no space allowed so `...    cell` continuations are untouched).
          [/\.(?!\.)[A-Za-z_$][A-Za-z0-9_$]*/, "type"],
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
