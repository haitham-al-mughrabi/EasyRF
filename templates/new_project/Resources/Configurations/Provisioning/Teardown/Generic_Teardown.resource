*** Settings ***
Resource    POM/Keywords/API/Calls/Training_Provider/Training_Provider_Session.resource
Resource    POM/Keywords/API/Calls/Admin/Admin_Controller.resource


*** Keywords ***
Generic Teardown Training Provider Test Case Teardown
    [Documentation]    Name: Generic Teardown Training Provider Test Case Teardown
    ...    Description: Generic Teardown Training Provider Test Case Teardown
    ...    Type: [Provisioning Keyword]
    ${training_provider_id}    Get Variable Value    ${TRAINING_PROVIDER_PROFILE_DICT['id']}
    Admin Controller Delete Training Provider
    ...    training_provider_id=${training_provider_id}
    Admin Controller Delete Admin Session
    Training Provider Delete Draft Training Provider Session
