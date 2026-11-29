*** Settings ***
Documentation     Shared keywords for the whole project.
...               Import this file from any suite: Resource    Resources/keywords.resource
Library           Collections
Library           String


*** Keywords ***
Greet User
    [Documentation]    Build a greeting for the given name.
    [Arguments]    ${name}
    ${greeting}=    Catenate    Hello,    ${name}!
    RETURN    ${greeting}

Add Numbers
    [Documentation]    Add two numbers and return the result.
    [Arguments]    ${a}    ${b}
    ${result}=    Evaluate    ${a} + ${b}
    RETURN    ${result}

List Should Contain Value
    [Documentation]    Fail unless the list contains the value.
    [Arguments]    ${items}    ${expected}
    Should Contain    ${items}    ${expected}
