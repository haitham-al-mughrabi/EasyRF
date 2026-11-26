*** Settings ***
Documentation       Set setup, teardown and global variables values (Selenium).
Library             Collections
Resource            Resources/Setup/SeleniumSetup/Selenium_Browser.resource
Resource            Resources/Configurations/Execution.resource
Resource            Resources/Variables/FilePaths/Configurations.resource
Resource            root_path.resource


*** Keywords ***
Initialize New Selenium
    [Documentation]    Configure Selenium options and open the browser.
    [Arguments]    ${base_url}=${LANDING_PAGE_URL}
    Suite Setup Open Selenium    url=${base_url}    browser=${BROWSER}

Close Selenium Session
    [Documentation]    Close all open browsers.
    Suite Teardown Close Selenium
