*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Capture Element Text
    [Documentation]    Generic Capture Element Text (Selenium)
    [Arguments]    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${strip_text}=${False}
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Visible
            ...    ${element_locator}
            ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    ${captured_text}    Get Text    ${element_locator}
    IF    ${strip_text}
        ${captured_text}    Strip String    ${captured_text}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    RETURN    ${captured_text}

Generic Capture Element Attribute
    [Documentation]    Generic Capture Element Attribute (Selenium)
    [Arguments]
    ...    ${element_locator}
    ...    ${attribute_name}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
    ...    ${strip_value}=${False}
    ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Visible
            ...    ${element_locator}
            ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    ${value}    Get Element Attribute    ${element_locator}    ${attribute_name}
    IF    ${strip_value}
        ${value}    Strip String    ${value}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    RETURN    ${value}
