*** Settings ***
Resource    POM/Keywords/UI/Pages/Shared/Login.resource
Resource    POM/Keywords/UI/Pages/Login/Training_Provider.resource


*** Keywords ***
Login As Training Provider
    [Documentation]
    ...    Name: Login As Training Provider
    ...    Module: Login
    ...    Type: [Module-Keyword]
    ...    Arguments:    ${training_provider_credentials}
    [Arguments]    ${training_provider_credentials}
    ...    ${otp_code}=7777
    Shared Login Click Teach On Musaned Button
    Shared Login Click Training Provider Login Button
    Training Provider Login Fill Email
    ...    email=${training_provider_credentials['email']}
    Training Provider Login Fill Password
    ...    password=${training_provider_credentials['password']}
