*** Settings ***
Documentation     Smoke suite. Tests may import only Modules/Actions, Libraries, Resources. Never Calls/Pages/Generic directly.
Resource    POM/Keywords/UI/Modules/Login.resource
Resource    POM/Keywords/API/Actions/Health.resource
Resource    Resources/Configurations/Provisioning/Setup/Generic_Setup.resource
Resource    Resources/Configurations/Provisioning/Teardown/Generic_Teardown.resource


*** Test Cases ***
Verify Service Health By API
    [Documentation]    Smoke test composed from API Actions
    Health Check Service Is Up By API

Verify Login Module Loads
    [Documentation]    Smoke test composed from UI Modules
    Log    Module import OK
