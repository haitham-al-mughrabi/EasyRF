*** Settings ***
Resource    Resources/Configurations/Execution.resource


*** Variables ***
# Application
${LANDING_PAGE_URL}    https://spa.musaned-skills.${DEVELOPMENT_ENVIRONMENT}.devops.takamol.support/
${ADMIN_PORTAL_URL}    https://admin-spa.musaned-skills.${DEVELOPMENT_ENVIRONMENT}.devops.takamol.support/sign-in
${MUSANED_EMPLOYEE_PORTAL_URL}    https://spa.musaned-skills.${DEVELOPMENT_ENVIRONMENT}.devops.takamol.support/sign-in

# API
${API_BASE_URL}    https://api.musaned-skills.${DEVELOPMENT_ENVIRONMENT}.devops.takamol.support/musaned-skills/

# Gitlab
${GITLAB_REPO_URL}    https://gitlab.takamol.support/takamol/qa

# Allure
${ALLURE_REPORT_URL}    https://allure-ui.takamol.support/allure-docker-service-ui/projects
