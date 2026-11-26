*** Settings ***
Documentation     Minimal teardown: close the browser.
Library      Browser


*** Keywords ***
Generic Teardown Test Case Teardown
    [Documentation]    Template teardown: close the browser.
    ...    Type: [Provisioning Keyword]
    Close Browser
