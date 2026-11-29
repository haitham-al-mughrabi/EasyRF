*** Settings ***
Documentation     Data-driven suite. Each row runs the Test Template keyword
...               with different inputs — no duplicated test logic.
Resource    Resources/keywords.resource
Library     Libraries/validators.py
Test Template    Attempt Login


*** Test Cases ***    USERNAME    PASSWORD    EXPECTED
Valid Admin Login         admin     s3cret      SUCCESS
Valid Editor Login        ed        s3cret      SUCCESS
Wrong Password            admin     wrong       FAILURE
Unknown User              ghost     s3cret      FAILURE
Empty Password            admin     ${EMPTY}    FAILURE
