*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Fill Input Field Element
    [Documentation]    Generic keyword to fill an input field element with the provided text. (Selenium)
    [Arguments]
        ...    ${element_locator}                 # The locator of the element to be filled.
        ...    ${text_to_fill}                    # The text to fill into the input field.
        ...    ${scroll_to_element}=${True}       # Boolean flag to scroll to the element before filling. Defaults to True.
        ...    ${wait_for_element_state}=${True}  # Boolean flag to wait for the element state before filling. Defaults to True.
        ...    ${secret_txt}=${False}             # Boolean flag to indicate if the text is secret (e.g., password). Defaults to False.
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    IF    ${secret_txt}
        Input Password    ${element_locator}    ${text_to_fill}
    ELSE
        Input Text    ${element_locator}    ${text_to_fill}
    END

Generic Unfilled Input Field Element
    [Documentation]    Generic keyword to unfilled an input field element. (Selenium)
    [Arguments]
        ...    ${element_locator}                 # The locator of the element to be unfilled.
        ...    ${scroll_to_element}=${True}       # Boolean flag to scroll to the element before infilling.
        ...    ${wait_for_element_state}=${True}  # Boolean flag to wait for the element state before infilling.
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Clear Element Text    ${element_locator}
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END

Fill Input Field Using Javascript
    [Documentation]    Fill Input Field Using Javascript (Selenium)
    [Arguments]
        ...    ${element_locator}                 # The locator of the element to be filled.
        ...    ${text_to_fill}                    # The text to fill into the input field.
        ...    ${scroll_to_element}=${True}       # Boolean flag to scroll to the element before filling. Defaults to True.
        ...    ${wait_for_element_state}=${True}  # Boolean flag to wait for the element state before filling. Defaults to True.
        ...    ${trigger_action}=${False}
        ...    ${action}=${None}
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    Execute Javascript    var el = document.evaluate("${element_locator}".replace(/^xpath=/, ""), document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue; el.value = '${text_to_fill}'; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true}));
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
