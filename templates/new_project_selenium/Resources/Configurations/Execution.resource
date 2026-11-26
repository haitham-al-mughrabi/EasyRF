*** Settings ***
Documentation     Define execution properties such as Browser, HEADLESS, and other configurations.
...               ⚠️ Important Notes:
...               - All default `None` values must remain unchanged in the script.
...               - These values should ONLY be modified using command-line arguments.
...               - Use the following format to set values during execution:
...                 `--variable variable_name:variable_value`
...               - For the complete list of configurable values and their descriptions, refer to the README file.


*** Variables ***
# Browser Setup (Selenium)
${EXECUTION_ENV}                                 ${None}
${BROWSER}                                       chrome
${HEADLESS}                                      ${None}
${WINDOW_WIDTH}                                  ${None}
${WINDOW_HEIGHT}                                 ${None}
${WINDOW_FULL}                                   ${None}
${WINDOW_MAXIMIZED}                              ${None}
${DEVELOPMENT_ENVIRONMENT}                       ${None}

# Selenium tuning
${SELENIUM_TIMEOUT}                              20s
${SELENIUM_IMPLICIT_WAIT}                        5s
${SELENIUM_SPEED}                                0s

# API Session Aliases
${ADMIN_ALIAS}                                   musaned-skills-admin
${TRAINING_PROVIDER_DRAFT_ALIAS}                 musaned-skills-training-provider-draft
${TRAINING_PROVIDER_ALIAS}                       musaned-skills-training-provider
${MUSANED_EMPLOYEE_ALIAS}                        musaned-skills-musaned-employee
