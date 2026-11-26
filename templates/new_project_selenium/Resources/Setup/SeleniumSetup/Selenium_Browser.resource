*** Settings ***
Library      SeleniumLibrary
Resource     Resources/Configurations/Execution.resource
Resource     Resources/Configurations/RootURLs.resource
Resource     root_path.resource


*** Keywords ***
Suite Setup Open Selenium
    [Documentation]    Open the browser under test and apply global Selenium settings.
    [Arguments]    ${url}=${LANDING_PAGE_URL}    ${browser}=${BROWSER}
    IF    ${HEADLESS}
        ${browser}    Set Variable    headless${browser}
    END
    Open Browser    ${url}    ${browser}
    ${w}    Convert To Integer    ${WINDOW_WIDTH}
    ${h}    Convert To Integer    ${WINDOW_HEIGHT}
    IF    ${WINDOW_MAXIMIZED}
        Maximize Browser Window
    ELSE IF    ${WINDOW_FULL}
        Maximize Browser Window
    ELSE
        Set Window Size    ${w}    ${h}
    END
    Set Selenium Timeout    ${SELENIUM_TIMEOUT}
    Set Selenium Implicit Wait    ${SELENIUM_IMPLICIT_WAIT}
    Set Selenium Speed    ${SELENIUM_SPEED}

Suite Teardown Close Selenium
    [Documentation]    Close all open browsers.
    Close All Browsers
