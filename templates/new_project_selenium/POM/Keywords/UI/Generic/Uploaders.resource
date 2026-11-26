*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Upload File
    [Documentation]    Generic Upload File (Selenium)
    [Arguments]    ${element_locator}
    ...    ${file_path}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
    ...    ${custom_parent_locator}=${element_locator}/..
    ${element_locator}    Strip String    ${element_locator}
    ${custom_parent_locator}    Strip String    ${custom_parent_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Visible
        ...    ${custom_parent_locator}
        ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Choose File    ${element_locator}    ${file_path}
