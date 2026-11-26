#!/bin/bash
# Robot Framework Local Test Runner (Selenium variant)
# ChromeDriver is resolved automatically via webdriver-manager.
set -e
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'
TEST_PATHS="Tests"
HEADLESS="False"
WINDOW_FULL="False"
WINDOW_MAXIMIZED="False"
BROWSER="chrome"
SELENIUM_TIMEOUT="20s"
SELENIUM_IMPLICIT_WAIT="5s"
SELENIUM_SPEED="0s"
DEVELOPMENT_ENVIRONMENT="uat"
EXECUTION_ENV="local"
WINDOW_HEIGHT="1080"
WINDOW_WIDTH="1920"
LOG_LEVEL="TRACE"
REPORT_TITLE="Unified Automation Regression Testing Report"
EXTRA_VARIABLES=()
TEST_NAMES=()
SUITE_NAMES=()

show_usage() {
    cat << EOF
${BLUE}Robot Framework Local Test Runner (Selenium)${NC}
${YELLOW}Usage:${NC} $0 [OPTIONS] [TEST_PATH]
    -v, --variable VAR:VALUE    Add custom Robot Framework variable
    -t, --test TEST_NAME        Run only tests matching the given name/pattern
    -s, --suite SUITE_NAME      Run only suites matching the given name/pattern
    --headless                  Run headless Chrome/Firefox
    --browser NAME              Browser to drive (default: chrome)
    --environment ENV           Test environment (default: uat)
    --install-dependencies      Install/update Python dependencies
    -h, --help                  Show this help
EOF
}

check_python_version() {
    if ! command -v python3 &> /dev/null; then
        echo -e "${RED}Python 3 is not installed.${NC}"; exit 1
    fi
    if ! python3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"; then
        echo -e "${RED}Python 3.10+ is required.${NC}"; exit 1
    fi
}

setup_virtual_env() {
    if [ -n "$VIRTUAL_ENV" ]; then
        PYTHON_PATH="$VIRTUAL_ENV/bin/python"; PIP_PATH="$VIRTUAL_ENV/bin/pip"; return 0
    fi
    if [ ! -d ".venv" ]; then
        echo -e "${YELLOW}Creating .venv...${NC}"
        python3 -m venv .venv
    fi
    PYTHON_PATH=".venv/bin/python"; PIP_PATH=".venv/bin/pip"
}

check_and_install_deps() {
    if [ "$1" == "install" ]; then
        $PIP_PATH install -r requirements.txt
    elif ! $PYTHON_PATH -c "import robot, SeleniumLibrary" 2>/dev/null; then
        echo -e "${RED}Dependencies missing. Re-run with --install-dependencies.${NC}"; exit 1
    fi
}

while [[ $# -gt 0 ]]; do
    case $1 in
        --install-dependencies) INSTALL_DEPS="install"; shift ;;
        --headless) HEADLESS="True"; shift ;;
        --browser) BROWSER="$2"; shift 2 ;;
        --environment) DEVELOPMENT_ENVIRONMENT="$2"; shift 2 ;;
        --execution-env) EXECUTION_ENV="$2"; shift 2 ;;
        --window-height) WINDOW_HEIGHT="$2"; shift 2 ;;
        --window-width) WINDOW_WIDTH="$2"; shift 2 ;;
        --log-level) LOG_LEVEL="$2"; shift 2 ;;
        --report-title) REPORT_TITLE="$2"; shift 2 ;;
        -v|--variable) EXTRA_VARIABLES+=("--variable" "$2"); shift 2 ;;
        -t|--test) TEST_NAMES+=("--test" "$2"); shift 2 ;;
        -s|--suite) SUITE_NAMES+=("--suite" "$2"); shift 2 ;;
        -h|--help) show_usage; exit 0 ;;
        -*) echo -e "${RED}Unknown option: $1${NC}"; show_usage; exit 1 ;;
        *) TEST_PATHS="$1"; shift ;;
    esac
done

check_python_version
setup_virtual_env
check_and_install_deps "$INSTALL_DEPS"
mkdir -p ./Results/Reports/
ROBOT_CMD=(
    $PYTHON_PATH "-m" "robot"
    "--pythonpath" "."
    "--listener" "Resources/Setup/Listeners/KeywordListener.py"
    "--listener" "Resources/Setup/Listeners/LocatorFailureListener.py"
    "--loglevel" "${LOG_LEVEL}"
    "--variable" "HEADLESS:${HEADLESS}"
    "--variable" "WINDOW_FULL:${WINDOW_FULL}"
    "--variable" "WINDOW_MAXIMIZED:${WINDOW_MAXIMIZED}"
    "--variable" "BROWSER:${BROWSER}"
    "--variable" "SELENIUM_TIMEOUT:${SELENIUM_TIMEOUT}"
    "--variable" "SELENIUM_IMPLICIT_WAIT:${SELENIUM_IMPLICIT_WAIT}"
    "--variable" "SELENIUM_SPEED:${SELENIUM_SPEED}"
    "--variable" "DEVELOPMENT_ENVIRONMENT:${DEVELOPMENT_ENVIRONMENT}"
    "--variable" "EXECUTION_ENV:${EXECUTION_ENV}"
    "--variable" "WINDOW_HEIGHT:${WINDOW_HEIGHT}"
    "--variable" "WINDOW_WIDTH:${WINDOW_WIDTH}"
    "--outputdir" "./Results/Reports/"
    "--logtitle" "${REPORT_TITLE}"
)
ROBOT_CMD+=("${EXTRA_VARIABLES[@]}" "${TEST_NAMES[@]}" "${SUITE_NAMES[@]}" "${TEST_PATHS}")
echo -e "${YELLOW}Running Robot Framework (Selenium)...${NC}"
"${ROBOT_CMD[@]}"
echo -e "${GREEN}Done. Reports: ./Results/Reports/${NC}"
