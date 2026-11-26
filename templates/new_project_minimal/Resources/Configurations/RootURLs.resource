*** Settings ***
Resource    Resources/Configurations/Execution.resource


*** Variables ***
# Application (replace with your environments)
${LANDING_PAGE_URL}    https://example.com
${ADMIN_PORTAL_URL}    https://example.com/admin

# API (replace with your environments)
${API_BASE_URL}    https://api.example.com/

# CI / reporting (optional)
${GITLAB_CI_URL}    https://gitlab.example.com
