*** Settings ***
Library      SeleniumLibrary
Library      String
Library      Collections
Variables    Resources/Configurations/Baselines/DefaultBaseValues.py
Variables    Resources/Configurations/Baselines/DefaultTestsMessages.py
Variables    Resources/Variables/Assertions/Generics.py


*** Keywords ***
Generic Date Picker
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker (Selenium: fills the input directly)
    [Arguments]    ${element_locator}    ${desired_date}    ${date_format}=%d/%m/%Y
    Generic Click Element    element_locator=${element_locator}
    Generic Fill Input Field Element
    ...    element_locator=${element_locator}
    ...    text_to_fill=${desired_date}
    Press Keys    ${element_locator}    ESCAPE

Generic Date Picker Check Current Selected Day
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Day (Selenium)
    [Arguments]    ${element_locator}
    ${selected_day}    Generic Capture Element Text    element_locator=${element_locator}
    RETURN    ${selected_day}

Generic Date Picker Get Current Selected Month & Year
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Get Current Selected Month & Year (Selenium)
    [Arguments]    ${element_locator}
    ${selected_month_year}    Generic Capture Element Text    element_locator=${element_locator}
    RETURN    ${selected_month_year}

Generic Date Picker Check Current Selected Year
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Year (Selenium)
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}
    IF    ${current_month_year_dict['year']} == ${desired_date_dict['year']}
        RETURN    ${True}
    ELSE
        RETURN    ${False}
    END

Generic Date Picker Pick Desired Year
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker Pick Desired Year (Selenium)
    [Arguments]    ${same_year}    ${desired_date_dict}    ${year_locator}=${None}
    IF    not $same_year and $year_locator is not None
        Generic Click Element    element_locator=${year_locator}
    END

Generic Date Picker Check Current Selected Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Month (Selenium)
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}
    ${is_equal}    Run Keyword And Return Status
    ...    Should Be Equal    ${current_month_year_dict['month']}    ${desired_date_dict['month']}
    RETURN    ${is_equal}

Generic Date Picker Navigate To Next Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Navigate To Next Month (Selenium)
    [Arguments]    ${element_locator}
    Generic Click Element    element_locator=${element_locator}

Generic Date Picker Navigate Back To Previous Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Navigate Back To Previous Month (Selenium)
    [Arguments]    ${element_locator}
    Generic Click Element    element_locator=${element_locator}

Generic Date Picker Pick Desired Month
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker Pick Desired Month (Selenium)
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}    ${month_locator}=${None}
    IF    $month_locator is not None
        Generic Click Element    element_locator=${month_locator}
    END

Generic Date Picker Pick Desired Day
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Pick Desired Day (Selenium)
    [Arguments]    ${day_locator}
    Generic Click Element    element_locator=${day_locator}
