*** Settings ***
Library      Browser
Library      String
Library      Libraries/Keywords/CalendarConverterLibrary.py
Library      Libraries/Keywords/DateFormatter.py
Library      Libraries/Utilities/LogicalOperations.py
Resource     POM/Keywords/UI/Generic/Captures.resource
Resource     POM/Keywords/UI/Generic/Clickables.resource
Variables    POM/Locators/Shared/Shared_Calender.py


*** Keywords ***
Generic Date Picker
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker
    [Arguments]    ${desired_date}
    ${desired_date_dict}    Parse Date To Dictionary
    ...    date_input=${desired_date}
    ...    dayfirst=${True}
    ${month_year_dict}    Generic Date Picker Get Current Selected Month & Year
    ${same_year}    Generic Date Picker Check Current Selected Year
        ...    current_month_year_dict=${month_year_dict}
        ...    desired_date_dict=${desired_date_dict}
    Generic Date Picker Pick Desired Year
        ...    same_year=${same_year}
        ...    desired_date_dict=${desired_date_dict}
    # Refresh month_year_dict after year change
    ${month_year_dict}    Generic Date Picker Get Current Selected Month & Year
    Generic Date Picker Pick Desired Month
        ...    current_month_year_dict=${month_year_dict}
        ...    desired_date_dict=${desired_date_dict}
    Generic Date Picker Pick Desired Day
        ...    desired_date_dict=${desired_date_dict}

Generic Date Picker Check Current Selected Day
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Day
    ${selected_day}    Generic Capture Element Text
        ...    element_locator=${SHARED_CALENDER_CURRENT_SELECTED_DAY_BUTTON}
    RETURN    ${selected_day}

Generic Date Picker Get Current Selected Month & Year
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Get Current Selected Month & Year
    ${selected_month_year}    Generic Capture Element Text
        ...    element_locator=${SHARED_CALENDER_CURRENT_SELECTED_MOTH_YEAR_TXT}
    ${month_year}    Split String    ${selected_month_year}
    ${converted_month_to_number}    Get Month Number From Name    
        ...    month_name=${month_year}[0]    
        ...    calendar_name=standard_arabic
    # Convert to integers to match desired_date_dict types
    ${month_int}    Convert To Integer    ${converted_month_to_number}
    ${year_int}    Convert To Integer    ${month_year}[1]
    &{month_year_dict}    Create Dictionary    month=${month_int}    year=${year_int}
    RETURN    ${month_year_dict}

Generic Date Picker Check Current Selected Year
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Year
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}
    IF    ${current_month_year_dict['year']} == ${desired_date_dict['year']}
        RETURN    ${True}
    ELSE
        RETURN    ${False}
    END

Generic Date Picker Pick Desired Year
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker Pick Desired Year
    [Arguments]    ${same_year}    ${desired_date_dict}
    IF   not $same_year
        Generic Click Element
            ...    element_locator=${SHARED_CALENDER_CURRENT_SELECTED_MONTH_YEAR_BUTTON}
        Generic Click Element
            ...    element_locator=${SHARED_CALENDER_CURRENT_SELECTED_YEAR_BUTTON('${desired_date_dict["year"]}')}
    END

Generic Date Picker Check Current Selected Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Check Current Selected Month
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}
    ${is_equal}    Equal    ${current_month_year_dict['month']}    ${desired_date_dict['month']}
    ${is_less}    Less Than    ${current_month_year_dict['month']}    ${desired_date_dict['month']}
    ${is_bigger}    Bigger Than    ${current_month_year_dict['month']}    ${desired_date_dict['month']}
    IF    ${is_less}
        Generic Date Picker Navigate To Next Month
        RETURN    ${False}
    ELSE IF    ${is_bigger}
        Generic Date Picker Navigate Back To Previous Month
        RETURN    ${False}
    ELSE IF    ${is_equal}
        RETURN    ${True}
    END

Generic Date Picker Navigate To Next Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Navigate To Next Month
    Generic Click Element
        ...    element_locator=${SHARED_CALENDER_NAVIGATE_TO_NEXT_MONTH_BUTTON}

Generic Date Picker Navigate Back To Previous Month
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Navigate Back To Previous Month
    Generic Click Element
        ...    element_locator=${SHARED_CALENDER_NAVIGATE_BACK_TO_PREVIOUS_MONTH_BUTTON}

Generic Date Picker Pick Desired Month
    [Documentation]    [MODULE-KEYWORD] Generic Date Picker Pick Desired Month
    [Arguments]    ${current_month_year_dict}    ${desired_date_dict}
    VAR    ${matched_month}    ${False}    
    WHILE    not $matched_month
        # Refresh current month/year on each iteration
        ${current_month_year_dict}    Generic Date Picker Get Current Selected Month & Year
        ${matched_month}    Generic Date Picker Check Current Selected Month
            ...    current_month_year_dict=${current_month_year_dict}
            ...    desired_date_dict=${desired_date_dict}
        Sleep    1s
    END

Generic Date Picker Pick Desired Day
    [Documentation]    [SINGLE-ACTION-KEYWORD] Generic Date Picker Pick Desired Day
    [Arguments]    ${desired_date_dict}
    Generic Click Element
        ...    element_locator=${SHARED_CALENDER_PICK_DESIRED_DAY_BUTTON('${desired_date_dict["day"]}')}
