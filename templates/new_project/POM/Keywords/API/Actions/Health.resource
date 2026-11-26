*** Settings ***
Library      Collections
Library      Libraries/Keywords/DateFormatter.py
Resource     POM/Keywords/API/Calls/Shared/Health.resource
Resource     Resources/DataSources/__init__.robot


*** Keywords ***
Health Check Service Is Up By API
    [Documentation]    Name: Health Check Service Is Up By API
    ...    Type: [API-Action Keyword]
    ...    Description: Composed health check built from single-action Calls
    Health Create Health Session
