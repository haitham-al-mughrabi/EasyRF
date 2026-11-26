*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Resource     POM/Keywords/UI/Generic/Getters.resource
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Click Element
    [Documentation]    Generic Click Element (Selenium)
    [Arguments]    ${element_locator}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
    ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
    ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Visible
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
        Wait Until Element Is Enabled
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    Click Element    ${element_locator}

Generic Hover On Element
    [Documentation]    Generic Hover On Element (Selenium)
    [Arguments]    ${element_locator}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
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
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    Mouse Over    ${element_locator}

Generic Menu Element Picker
    [Documentation]    Generic Menu Element Picker (Selenium)
    [Arguments]    ${menu_locator}
    ...    ${menu_item_name}=${None}
    ...    ${menu_main_action}=click
    ...    ${custom_menu_item_locator}=${None}
    ...    ${wait_for_elements}=${True}
    ...    ${scroll_to_elements}=${True}
    ${menu_locator}    Strip String    ${menu_locator}
    IF    '${menu_main_action}' == 'click'
        Generic Click Element
            ...    element_locator=${menu_locator}
            ...    wait_for_element_state=${wait_for_elements}
            ...    scroll_to_element=${scroll_to_elements}
    ELSE IF    '${menu_main_action}' == 'hover'
        Generic Hover On Element
            ...    element_locator=${menu_locator}
            ...    scroll_to_element=${wait_for_elements}
            ...    wait_for_element_state=${scroll_to_elements}
    ELSE
        Fail    Given Action Not Declared. Aborting!
    END
    ${menu_item_has_custom_locator}    Run Keyword And Return Status
        ...    Should Not Be Equal    ${custom_menu_item_locator}    ${None}
    IF    ${menu_item_has_custom_locator}
        Generic Click Element
            ...    element_locator=${custom_menu_item_locator}
            ...    wait_for_element_state=${wait_for_elements}
            ...    scroll_to_element=${scroll_to_elements}
    ELSE
        ${menu_item_locator}    Generic XPath Creator By Element Attribute
            ...    attribute_value=${menu_item_name}
            ...    element_attribute=${TEXT_ATTRIBUTE_WITH_NORMALIZED_SPACES}
        Generic Click Element
            ...    element_locator=${menu_item_locator}
            ...    wait_for_element_state=${wait_for_elements}
            ...    scroll_to_element=${scroll_to_elements}
    END

Generic Click Element Using Javascript
    [Documentation]    Generic Click Element Using Javascript (Selenium)
    [Arguments]    ${element_locator}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
    ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
    ...    ${check_action}=click
    ...    ${fire_click_natively}=${False}
    ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${wait_for_element_state}
        Wait Until Element Is Visible
            ...    ${element_locator}
            ...    timeout=${timeout}
            ...    error=${DEFAULT_ELEMENT_DOES_NOT_EXISTS_VALIDATION_MESSAGE}
    END
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}
    END
    IF    ${take_screen_shot}
        Capture Element Screenshot    ${element_locator}
    END
    Execute Javascript    document.evaluate("${element_locator}".replace(/^xpath=/, ""), document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.dispatchEvent(new Event('${check_action}'))

Generic Click Invisible Element
    [Documentation]    Generic Click Element Wrapper for elements that are hidden from user (Selenium)
    [Arguments]    ${element_locator}
    ...    ${scroll_to_element}=${True}
    ...    ${wait_for_element_state}=${True}
    ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
    ...    ${take_screen_shot}=${False}
    ...    ${parent_wrapper}=${None}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}/parent::*
    END
    IF    ${take_screen_shot}
        Capture Page Screenshot
    END
    Click Element    ${element_locator}/parent::*

Generic Click Invisible Element Using Javascript
    [Documentation]    Generic Click Invisible Element Using Javascript (Selenium)
    [Arguments]
        ...    ${element_locator}
        ...    ${scroll_to_element}=${True}
        ...    ${wait_for_element_state}=${True}
        ...    ${timeout}=${DEFAULT_WAIT_ELEMENT_STATE_TIMEOUT}
        ...    ${check_action}=click
        ...    ${fire_click_natively}=${False}
        ...    ${take_screen_shot}=${False}
    ${element_locator}    Strip String    ${element_locator}
    IF    ${scroll_to_element}
        Scroll Element Into View    ${element_locator}/parent::*
    END
    IF    ${take_screen_shot}
        Capture Page Screenshot
    END
    Execute Javascript    document.evaluate("${element_locator}".replace(/^xpath=/, ""), document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.dispatchEvent(new Event('${check_action}'))
