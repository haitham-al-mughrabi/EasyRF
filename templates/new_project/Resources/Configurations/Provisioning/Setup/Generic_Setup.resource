*** Settings ***
Resource    Resources/Configurations/RootURLs.resource
Resource    Resources/Setup/Browser.resource
Resource    POM/Keywords/UI/Modules/Shared/Language.resource
Resource    POM/Keywords/API/Calls/Admin/Admin_Controller.resource


*** Keywords ***
Generic Setup Training Provider Test Case Setup
    [Documentation]    Name: Generic Setup Training Provider Test Case Setup
    ...    Description: Generic Setup Training Provider Test Case Setup
    ...    Type: [Provisioning Keyword]
    Initialize New Browser    ${LANDING_PAGE_URL}
    Language Change Language    AR
    Admin Controller Create Admin Session
