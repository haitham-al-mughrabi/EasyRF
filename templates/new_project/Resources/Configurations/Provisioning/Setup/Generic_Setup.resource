*** Settings ***
Resource    Resources/Setup/Browser.resource
Resource    Resources/Configurations/RootURLs.resource
Resource    POM/Keywords/API/Calls/Shared/Health.resource


*** Keywords ***
Generic Setup Test Case Setup
    [Documentation]    Template setup: open the browser and create the API health session.
    ...    Type: [Provisioning Keyword]
    Initialize New Browser    ${LANDING_PAGE_URL}
    Health Create Health Session
