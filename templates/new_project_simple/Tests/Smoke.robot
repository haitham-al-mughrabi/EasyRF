*** Settings ***
Documentation     Smoke suite. Flat layout: suites import Resources and Libraries directly.
Resource    Resources/keywords.resource
Resource    Resources/variables.resource
Library     Libraries/helpers.py


*** Test Cases ***
Greeting Mentions The User
    [Documentation]    Compose a greeting and check its contents.
    [Tags]    smoke
    ${greeting}=    Greet User    Ada
    Should Contain    ${greeting}    Ada
    ${words}=    Greeting Word Count    ${greeting}
    Should Be Equal As Integers    ${words}    ${2}

Adding Numbers Works
    [Documentation]    Exercise a keyword with a return value.
    [Tags]    smoke
    ${sum}=    Add Numbers    ${12}    ${30}
    Should Be Equal As Integers    ${sum}    ${42}

Project Variables Are Set
    [Documentation]    Guard the shared variables file.
    ${locales}=    Set Variable    ${SUPPORTED_LOCALES}
    Length Should Be    ${locales}    ${2}
