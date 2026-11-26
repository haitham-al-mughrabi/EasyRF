*** Settings ***
Resource    POM/Keywords/UI/Generic/Clickables.resource
Variables   POM/Locators/Shared/Main_Page_Navigation.py
Variables   POM/Locators/Shared/Login.py


*** Keywords ***
Shared Login Click Teach On Musaned Button
    [Documentation]    Name: Click Teach On Musaned Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${MAIN_PAGE_NAVIGATION_TEACH_ON_MUSANED_BUTTON}

Shared Login Click Coordinator Login Button
    [Documentation]
    ...    Name: Click Coordinator Login Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${LOGIN_LOGIN_AS_COORDINATOR_DIV}

Shared Login Click Training Provider Login Button
    [Documentation]
    ...    Name: Click Training Provider Login Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${LOGIN_LOGIN_AS_TRAINING_PROVIDER_DIV}
