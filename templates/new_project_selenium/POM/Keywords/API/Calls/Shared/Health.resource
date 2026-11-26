*** Settings ***
Library    Libraries/Keywords/RobotRequestsManager.py
Resource   Resources/Configurations/RootURLs.resource
Resource   Resources/Configurations/Execution.resource
Resource   Resources/Variables/Endpoints/Shared/Region_And_Cities.resource
Variables  Resources/Variables/Constants/System.py


*** Keywords ***
Health Create Health Session
    [Documentation]    Name: Create Health Session
    ...    Type: [Single-Action Keyword]
    ...    Description: Create API session for health checks
    Create API Session    alias=${ADMIN_ALIAS}
    ...    url=${API_BASE_URL}

Health Delete Health Session
    [Documentation]    Name: Delete Health Session
    ...    Type: [Single-Action Keyword]
    ...    Description: Delete the API health session
    Delete API Session    alias=${ADMIN_ALIAS}
