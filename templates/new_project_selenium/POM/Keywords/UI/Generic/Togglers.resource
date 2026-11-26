*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Toggle An Toggler
    [Documentation]    Toggle An Toggler (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${checked}
        ...    ${take_screen_shot}=${False}
        ...    ${scroll_to_element}=${True}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    ${is_checked}    Run Keyword And Return Status    Checkbox Should Be Selected    ${element_locator}
    IF    ${checked} and not ${is_checked}
        Select Checkbox    ${element_locator}
    ELSE IF    not ${checked} and ${is_checked}
        Unselect Checkbox    ${element_locator}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END

Generic Check Element
    [Documentation]    Generic Check Element (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Select Checkbox    ${element_locator}
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END

Generic Check Element Using Javascript
    [Documentation]    Generic Check Element Using Javascript (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    ${check_action}=change
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Execute Javascript    var el = document.evaluate("${element_locator}".replace(/^xpath=/, ""), document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue; el.checked = true; el.dispatchEvent(new Event('${check_action}', {bubbles: true}));
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END

Generic Uncheck Element
    [Documentation]    Generic Uncheck Element (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Unselect Checkbox    ${element_locator}
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END

Generic Uncheck Element Using Javascript
    [Documentation]    Generic Uncheck Element Using Javascript (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    ${uncheck_action}=change
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Execute Javascript    var el = document.evaluate("${element_locator}".replace(/^xpath=/, ""), document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue; el.checked = false; el.dispatchEvent(new Event('${uncheck_action}', {bubbles: true}));
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
