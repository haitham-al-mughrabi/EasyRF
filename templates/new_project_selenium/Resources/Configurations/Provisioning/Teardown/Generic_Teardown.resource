*** Settings ***
Library      SeleniumLibrary
Resource     POM/Keywords/API/Calls/Shared/Health.resource


*** Keywords ***
Generic Teardown Test Case Teardown
    [Documentation]    Template teardown: delete the API health session and close the browser.
    ...    Type: [Provisioning Keyword]
    Health Delete Health Session
    Close All Browsers
