*** Settings ***
Resource     POM/Keywords/UI/Generic/Clickables.resource
Resource     POM/Keywords/UI/Generic/Fillers.resource
Variables    POM/Locators/Shared/Login.py


*** Keywords ***
Training Provider Login Fill Email
    [Documentation]
    ...    Name: Fill Email
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    ...    Arguments:
    ...        ${email}
    [Arguments]    ${email}
    Generic Fill Input Field Element
    ...    element_locator=${LOGIN_TRAINING_PROVIDER_LOGIN_EMAIL_INPUT}
    ...    text_to_fill=${email}

Training Provider Login Fill Password
    [Documentation]
    ...    Name: Fill Password
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    ...    Arguments:
    ...        ${password}
    [Arguments]    ${password}
    Generic Fill Input Field Element
    ...    element_locator=${LOGIN_TRAINING_PROVIDER_LOGIN_PASSWORD_INPUT}
    ...    text_to_fill=${password}
    ...    secret_txt=${True}

Training Provider Login Click Login Button
    [Documentation]
    ...    Name: Click Login Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${LOGIN_TRAINING_PROVIDER_LOGIN_BUTTON}

Training Provider Login Fill OTP
    [Documentation]
    ...    Name: Fill OTP
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    ...    Arguments:
    ...        ${otp_code}
    [Arguments]    ${otp_code}    ${index}
    Generic Fill Input Field Element
    ...    element_locator=${LOGIN_TRAINING_PROVIER_OTP_INPUT(${index})}
    ...    text_to_fill=${otp_code}

Training Provider Login Click Submit OTP Button
    [Documentation]
    ...    Name: Click Submit OTP Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${LOGIN_TRAINING_PROVIDER_SUBMIT_OTP_BUTTON}

Training Provider Login Click Create Account Button
    [Documentation]
    ...    Name: Click Create Account Button
    ...    Module: Login
    ...    Type: [Single-Action-Keyword]
    Generic Click Element
    ...    element_locator=${LOGIN_TRAINING_PROVIDER_CREATE_ACCOUNT_ANCHOR}
