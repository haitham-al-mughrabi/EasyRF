*** Settings ***
Documentation     Minimal setup: open the browser. Extend with API sessions as needed.
Resource    Resources/Setup/Browser.resource
Resource    Resources/Configurations/RootURLs.resource


*** Keywords ***
Generic Setup Test Case Setup
    [Documentation]    Template setup: open the browser.
    ...    Type: [Provisioning Keyword]
    Initialize New Browser    ${LANDING_PAGE_URL}
