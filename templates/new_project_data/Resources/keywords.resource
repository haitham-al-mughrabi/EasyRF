*** Settings ***
Documentation     Keywords backing the data-driven suite.
...               The Test Template keyword takes one table row per call.
Library           Collections


*** Keywords ***
Attempt Login
    [Documentation]    Try logging in and check the outcome matches EXPECTED.
    ...               In a real project this would call the app or API;
    ...               here it checks an in-memory user table.
    [Arguments]    ${username}    ${password}    ${expected}
    ${users}=    Create Dictionary    admin=s3cret    ed=s3cret
    ${stored}=    Get From Dictionary    ${users}    ${username}    ${None}
    ${actual}=    Set Variable If    '${stored}' == '${password}' and '${password}' != ''    SUCCESS    FAILURE
    Should Be Equal    ${actual}    ${expected}
