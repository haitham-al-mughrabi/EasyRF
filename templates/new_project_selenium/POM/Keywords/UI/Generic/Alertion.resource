*** Settings ***
Library      SeleniumLibrary
Library      String
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Custom Automation Alertion
    [Documentation]    Generic Custom Automation Alertion (Selenium: native browser alert)
    [Arguments]
    ...    ${alert_title}
    ...    ${alert_context}
    ...    ${timeout}=5s
    ...    ${status_index}=${0}
    ...    ${context_direction}=rtl
    ...    ${alert_position}=${5}
    ...    ${add_sleep}=${False}
    ...    ${sleep_duration}=1s
    Alert Should Be Present    ${alert_context}    timeout=${timeout}
    Handle Alert    action=ACCEPT    timeout=${timeout}
    IF    ${add_sleep}
        Sleep    ${sleep_duration}
    END
