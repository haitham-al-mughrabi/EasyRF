*** Settings ***
Documentation     API smoke suite. Tests may import only Actions, Libraries, Resources. Never Calls directly.
Resource    POM/Keywords/API/Actions/Health.resource


*** Test Cases ***
Verify Service Health By API
    [Documentation]    Smoke test composed from API Actions
    [Tags]    smoke
    Health Check Service Is Up By API
