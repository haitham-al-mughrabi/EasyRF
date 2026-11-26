#!/bin/bash
# Robot Framework Local Test Runner
# Runs Robot Framework tests outside of Docker with environment setup
set -e
# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color
# Default values for all Robot Framework variables
TEST_PATHS="Tests"
CAPTCHA_SOLVER="True"
WINDOW_FULL="False"
WINDOW_MAXIMIZED="False"
HEADLESS="False"
RUN_OFFLINE="False"
DEV_TOOLS="False"
CHROME_SECURITY_SANDBOX="False"
PLAYWRIGHT_TRACING="False"
DEVELOPMENT_ENVIRONMENT="stage"
EXECUTION_ENV="local"
OMITCONTENT="False"
RECORD_VIDEO="False"
ENABLE_HAR="False"
WINDOW_HEIGHT="1080"
WINDOW_WIDTH="1920"
CONTEXT_TYPE="NORMAL"
LOG_LEVEL="TRACE"
REPORT_TITLE="Unified Automation Regression Testing Report"
# Function to show usage
show_usage() {
    cat << EOF
${BLUE}🤖 Robot Framework Local Test Runner${NC}
${YELLOW}Usage:${NC} $0 [OPTIONS] [TEST_PATH]
${YELLOW}GENERAL OPTIONS:${NC}
    -v, --variable VAR:VALUE    Add custom Robot Framework variable (can be used multiple times)
    -t, --test TEST_NAME        Run only tests matching the given name/pattern (can be used multiple times)
    -s, --suite SUITE_NAME      Run only suites matching the given name/pattern (can be used multiple times)
    -h, --help                  Show this help message
    --install-dependencies      Install/update Python dependencies from requirements.txt
    --check-deps                Check if all dependencies are installed
${YELLOW}BROWSER CONTROL OPTIONS:${NC}
    --headless                  Run in headless mode (default: False)
    --window-full VALUE         Enable/disable window full mode (True/False, default: False)
    --window-maximized VALUE    Enable/disable window maximize (True/False, default: False)
${YELLOW}ROBOT FRAMEWORK VARIABLES:${NC}
    --captcha-solver VALUE           Enable/disable CAPTCHA solver (True/False, default: True)
    --run-offline VALUE              Enable/disable offline mode (True/False, default: False)
    --dev-tools VALUE                Enable/disable browser dev tools (True/False, default: False)
    --chrome-security-sandbox VALUE  Chrome security sandbox (True/False, default: False)
    --playwright-tracing VALUE       Enable/disable Playwright tracing (True/False, default: False)
    --environment VALUE              Test environment (default: uat)
    --execution-env VALUE            Execution environment (default: local)
    --omit-content VALUE             Enable/disable content omission (True/False, default: False)
    --record-video VALUE             Enable/disable video recording (True/False, default: False)
    --enable-har VALUE               Enable/disable HAR capture (True/False, default: False)
    --window-height VALUE            Browser window height in pixels (default: 1080)
    --window-width VALUE             Browser window width in pixels (default: 1920)
    --context-type VALUE             Browser context type (default: NORMAL)
    --log-level VALUE                Robot Framework log level (TRACE/DEBUG/INFO/WARN/ERROR, default: TRACE)
    --report-title VALUE             Custom report title
${YELLOW}EXAMPLES:${NC}
    # Run with default settings
    $0 Tests
    # Run headless mode
    $0 --headless Tests
    # Run with custom environment
    $0 --environment prod Tests
    # Install dependencies and run tests
    $0 --install-dependencies --headless Tests
    # Run specific test file
    $0 Tests/Test.robot
EOF
}
# Function to check Python version
check_python_version() {
    echo -e "${BLUE}✓ Checking Python version...${NC}"
    if ! command -v python3 &> /dev/null; then
        echo -e "${RED}✗ Python 3 is not installed. Please install Python 3.10 or higher.${NC}"
        exit 1
    fi
    PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}')
    echo -e "${GREEN}✓ Python version: ${PYTHON_VERSION}${NC}"
    # Check if version is >= 3.10
    if ! python3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"; then
        echo -e "${RED}✗ Python 3.10 or higher is required. Current version: ${PYTHON_VERSION}${NC}"
        exit 1
    fi
}
# Function to check and activate virtual environment
setup_virtual_env() {
    echo -e "${BLUE}✓ Checking for Python environment...${NC}"
    # 1. Check if already in a virtual environment
    if [ -n "$VIRTUAL_ENV" ]; then
        echo -e "${GREEN}✓ Using existing virtual environment: $VIRTUAL_ENV${NC}"
        PYTHON_PATH="$VIRTUAL_ENV/bin/python"
        if [ ! -f "$PYTHON_PATH" ]; then PYTHON_PATH="$VIRTUAL_ENV/bin/python3"; fi
        PIP_PATH="$VIRTUAL_ENV/bin/pip"
        if [ ! -f "$PIP_PATH" ]; then PIP_PATH="$VIRTUAL_ENV/bin/pip3"; fi
        return 0
    fi
    # 2. Check for Poetry
    if [ -f "pyproject.toml" ]; then
        echo -e "${YELLOW}→ pyproject.toml found, searching for Poetry...${NC}"
        
        # Try to find poetry binary
        POETRY_BIN=$(command -v poetry 2>/dev/null || true)
        if [ -z "$POETRY_BIN" ]; then
            for path in "$HOME/.local/bin/poetry" "/usr/local/bin/poetry" "/opt/homebrew/bin/poetry"; do
                if [ -x "$path" ]; then POETRY_BIN="$path"; break; fi
            done
        fi
        if [ -n "$POETRY_BIN" ]; then
            echo -e "${GREEN}✓ Poetry found: $POETRY_BIN${NC}"
            POETRY_VENV=$($POETRY_BIN env info --path 2>/dev/null || true)
            
            if [ -n "$POETRY_VENV" ] && [ -d "$POETRY_VENV" ]; then
                echo -e "${GREEN}✓ Poetry venv found: $POETRY_VENV${NC}"
                PYTHON_PATH="$POETRY_VENV/bin/python"
                if [ ! -f "$PYTHON_PATH" ]; then PYTHON_PATH="$POETRY_VENV/bin/python3"; fi
                PIP_PATH="$POETRY_VENV/bin/pip"
                if [ ! -f "$PIP_PATH" ]; then PIP_PATH="$POETRY_VENV/bin/pip3"; fi
                return 0
            else
                echo -e "${YELLOW}⚠️  Poetry environment not found via 'poetry env info --path'${NC}"
                echo -e "${YELLOW}→ Trying to use 'poetry run' directly...${NC}"
                USE_POETRY=true
                PYTHON_PATH="$POETRY_BIN run python"
                PIP_PATH="$POETRY_BIN run pip"
                return 0
            fi
        else
            echo -e "${YELLOW}⚠️  Poetry binary not found in PATH or common locations.${NC}"
            # Manual fallback to search in cache
            PROJECT_NAME=$(grep -m 1 "^name =" pyproject.toml | cut -d'"' -f2 | cut -d"'" -f2 | tr '-' '_')
            if [ -z "$PROJECT_NAME" ]; then PROJECT_NAME=$(basename "$(pwd)" | tr '-' '_'); fi
            
            echo -e "${YELLOW}→ Searching for venv matching '$PROJECT_NAME' in Poetry cache...${NC}"
            POETRY_CACHE_DIR="$HOME/Library/Caches/pypoetry/virtualenvs"
            if [ -d "$POETRY_CACHE_DIR" ]; then
                # Find most recently modified venv starting with project name
                MATCHING_VENV=$(ls -td "$POETRY_CACHE_DIR/${PROJECT_NAME}"* 2>/dev/null | head -n 1 || true)
                if [ -n "$MATCHING_VENV" ] && [ -d "$MATCHING_VENV" ]; then
                    echo -e "${GREEN}✓ Found matching venv in cache: $MATCHING_VENV${NC}"
                    PYTHON_PATH="$MATCHING_VENV/bin/python"
                    if [ ! -f "$PYTHON_PATH" ]; then PYTHON_PATH="$MATCHING_VENV/bin/python3"; fi
                    PIP_PATH="$MATCHING_VENV/bin/pip"
                    if [ ! -f "$PIP_PATH" ]; then PIP_PATH="$MATCHING_VENV/bin/pip3"; fi
                    return 0
                fi
            fi
        fi
    fi
    # 3. Default to .venv
    echo -e "${BLUE}✓ Setting up .venv virtual environment...${NC}"
    if [ ! -d ".venv" ]; then
        echo -e "${YELLOW}→ Creating virtual environment...${NC}"
        python3 -m venv .venv
    fi
    source .venv/bin/activate
    PYTHON_PATH="python3"
    PIP_PATH="pip3"
    echo -e "${GREEN}✓ .venv virtual environment activated${NC}"
}
# Function to check/install dependencies
check_and_install_deps() {
    echo -e "${BLUE}✓ Checking Python dependencies...${NC}"
    if [ "$1" == "install" ]; then
        if [ "$USE_POETRY" = true ]; then
            echo -e "${YELLOW}→ Installing dependencies using poetry...${NC}"
            poetry install
        else
            echo -e "${YELLOW}→ Installing dependencies from requirements.txt...${NC}"
            $PIP_PATH install --upgrade pip setuptools wheel > /dev/null 2>&1
            $PIP_PATH install -r requirements.txt
        fi
        echo -e "${GREEN}✓ Dependencies installed successfully${NC}"
    else
        echo -e "${YELLOW}→ Verifying dependencies using: $PYTHON_PATH${NC}"
        # More reliable check using python import
        if ! $PYTHON_PATH -c "import robot" 2>tmp_dep_error; then
            echo -e "${RED}✗ Dependencies not found or environment error.${NC}"
            if [ -s tmp_dep_error ]; then
                echo -e "${YELLOW}Debug info (stderr):${NC}"
                cat tmp_dep_error
            fi
            
            # Additional debug for Poetry
            if [ "$USE_POETRY" = true ]; then
                echo -e "${YELLOW}Poetry diagnosis:${NC}"
                poetry env info || echo "Could not run poetry env info"
            fi
            
            rm -f tmp_dep_error
            echo -e "${RED}Hint: Run with --install-dependencies to attempt automatic environment setup/fix.${NC}"
            exit 1
        fi
        rm -f tmp_dep_error
        echo -e "${GREEN}✓ Core dependencies are installed${NC}"
    fi
}
# Function to initialize rfbrowser (install Playwright browsers if needed)
init_rfbrowser() {
    echo -e "${BLUE}✓ Initializing Robot Framework Browser...${NC}"
    # Check if rfbrowser is installed via pip
    if ! $PYTHON_PATH -c "import robotframework_browser" &> /dev/null; then
        echo -e "${YELLOW}→ Robot Framework Browser not found. Installing...${NC}"
        $PIP_PATH install robotframework-browser
    fi
    # Check if rfbrowser is initialized by looking for node_modules in the wrapper directory
    echo -e "${YELLOW}→ Checking if rfbrowser is initialized...${NC}"
    
    IS_INITIALIZED=$($PYTHON_PATH -c "
try:
    import Browser
    import os
    wrapper_path = os.path.join(os.path.dirname(Browser.__file__), 'wrapper', 'node_modules')
    if os.path.exists(wrapper_path):
        print('true')
    else:
        print('false')
except ImportError:
    print('false')
")
    if [ "$IS_INITIALIZED" == "false" ]; then
        echo -e "${YELLOW}→ rfbrowser not initialized. Running 'rfbrowser init'...${NC}"
        if [ "$USE_POETRY" = true ]; then
            poetry run rfbrowser init
        else
            rfbrowser init
        fi
    else
        echo -e "${GREEN}✓ rfbrowser is already initialized${NC}"
    fi
}
# Function to display configuration
display_config() {
    echo -e ""
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}🤖 Robot Framework Local Test Runner Configuration${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}Test Configuration:${NC}"
    echo -e "  📁 Test Path: ${TEST_PATHS}"
    echo -e "  📝 Log Level: ${LOG_LEVEL}"
    echo -e ""
    echo -e "${YELLOW}Browser Configuration:${NC}"
    echo -e "  🖥️  Window Size: ${WINDOW_WIDTH}x${WINDOW_HEIGHT}"
    echo -e "  🔒 Headless Mode: ${HEADLESS}"
    echo -e "  🪟 Window Maximized: ${WINDOW_MAXIMIZED}"
    echo -e "  📺 Window Full: ${WINDOW_FULL}"
    echo -e ""
    echo -e "${YELLOW}Execution Configuration:${NC}"
    echo -e "  🎯 Captcha Solver: ${CAPTCHA_SOLVER}"
    echo -e "  🌍 Environment: ${DEVELOPMENT_ENVIRONMENT}"
    echo -e "  ⚙️  Execution Env: ${EXECUTION_ENV}"
    echo -e "  📹 Record Video: ${RECORD_VIDEO}"
    echo -e "  🔧 Dev Tools: ${DEV_TOOLS}"
    echo -e "  🛡️  Sandbox: ${CHROME_SECURITY_SANDBOX}"
    echo -e ""
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e ""
}
# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --install-dependencies)
            INSTALL_DEPS="install"
            shift
            ;;
        --check-deps)
            CHECK_DEPS="yes"
            shift
            ;;
        --headless)
            HEADLESS="True"
            shift
            ;;
        --maximize-browser)
            # Docker option, allowed for consistency
            WINDOW_MAXIMIZED="True"
            shift
            ;;
        --full-width-viewport)
            # Docker option, allowed for consistency
            shift
            ;;
        --auto-close-browser)
            # Docker option, allowed for consistency
            shift 2
            ;;
        --keep-vnc-open)
            # Docker option, allowed for consistency
            shift
            ;;
        --captcha-solver)
            CAPTCHA_SOLVER="$2"
            shift 2
            ;;
        --window-full)
            WINDOW_FULL="$2"
            shift 2
            ;;
        --window-maximized)
            WINDOW_MAXIMIZED="$2"
            shift 2
            ;;
        --run-offline)
            RUN_OFFLINE="$2"
            shift 2
            ;;
        --dev-tools)
            DEV_TOOLS="$2"
            shift 2
            ;;
        --chrome-security-sandbox)
            CHROME_SECURITY_SANDBOX="$2"
            shift 2
            ;;
        --playwright-tracing)
            PLAYWRIGHT_TRACING="$2"
            shift 2
            ;;
        --environment)
            DEVELOPMENT_ENVIRONMENT="$2"
            shift 2
            ;;
        --execution-env)
            EXECUTION_ENV="$2"
            shift 2
            ;;
        --omit-content)
            OMITCONTENT="$2"
            shift 2
            ;;
        --record-video)
            RECORD_VIDEO="$2"
            shift 2
            ;;
        --enable-har)
            ENABLE_HAR="$2"
            shift 2
            ;;
        --window-height)
            WINDOW_HEIGHT="$2"
            shift 2
            ;;
        --window-width)
            WINDOW_WIDTH="$2"
            shift 2
            ;;
        --context-type)
            CONTEXT_TYPE="$2"
            shift 2
            ;;
        --log-level)
            LOG_LEVEL="$2"
            shift 2
            ;;
        --report-title)
            REPORT_TITLE="$2"
            shift 2
            ;;
        -v|--variable)
            EXTRA_VARIABLES+=("--variable" "$2")
            shift 2
            ;;
        -t|--test)
            TEST_NAMES+=("--test" "$2")
            shift 2
            ;;
        -s|--suite)
            SUITE_NAMES+=("--suite" "$2")
            shift 2
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        -*)
            echo -e "${RED}✗ Unknown option: $1${NC}"
            show_usage
            exit 1
            ;;
        *)
            # This is the test path
            TEST_PATHS="$1"
            shift
            ;;
    esac
done
# Main execution flow
main() {
    echo -e "${GREEN}🚀 Robot Framework Local Test Runner${NC}"
    echo ""
    # Check Python version
    check_python_version
    # Setup virtual environment
    setup_virtual_env
    # Check or install dependencies
    if [ "$INSTALL_DEPS" == "install" ]; then
        check_and_install_deps "install"
    elif [ "$CHECK_DEPS" == "yes" ]; then
        check_and_install_deps "check"
        exit 0
    else
        check_and_install_deps "check"
    fi
    # Initialize Robot Framework Browser and Playwright
    init_rfbrowser
    # Display configuration
    display_config
    # Create output directory if it doesn't exist
    mkdir -p ./Results/Reports/
    # Clean up old split log files to prevent mixing with current run
    echo -e "${YELLOW}→ Cleaning up old split log files...${NC}"
    rm -f ./Results/Reports/log-*.js 2>/dev/null || true
    # Build robot command with all variables
    ROBOT_CMD=(
        $PYTHON_PATH "-m" "robot"
        "--pythonpath" "."
        "--listener" "Resources/Setup/Listeners/KeywordListener.py"
        "--listener" "Resources/Setup/Listeners/LocatorFailureListener.py"
        "--loglevel" "${LOG_LEVEL}"
        "--variable" "CAPTCHA_SOLVER:${CAPTCHA_SOLVER}"
        "--variable" "WINDOW_FULL:${WINDOW_FULL}"
        "--variable" "WINDOW_MAXIMIZED:${WINDOW_MAXIMIZED}"
        "--variable" "HEADLESS:${HEADLESS}"
        "--variable" "RUN_OFFLINE:${RUN_OFFLINE}"
        "--variable" "DEV_TOOLS:${DEV_TOOLS}"
        "--variable" "CHROME_SECURITY_SANDBOX:${CHROME_SECURITY_SANDBOX}"
        "--variable" "PLAYWRIGHT_TRACING:${PLAYWRIGHT_TRACING}"
        "--variable" "DEVELOPMENT_ENVIRONMENT:${DEVELOPMENT_ENVIRONMENT}"
        "--variable" "EXECUTION_ENV:${EXECUTION_ENV}"
        "--variable" "OMITCONTENT:${OMITCONTENT}"
        "--variable" "RECORD_VIDEO:${RECORD_VIDEO}"
        "--variable" "ENABLE_HAR:${ENABLE_HAR}"
        "--variable" "WINDOW_HEIGHT:${WINDOW_HEIGHT}"
        "--variable" "WINDOW_WIDTH:${WINDOW_WIDTH}"
        "--variable" "CONTEXT_TYPE:${CONTEXT_TYPE}"
        "--outputdir" "./Results/Reports/"
        "--logtitle" "${REPORT_TITLE}"
    )
    # Add extra variables if any
    if [ ${#EXTRA_VARIABLES[@]} -gt 0 ]; then
        ROBOT_CMD+=("${EXTRA_VARIABLES[@]}")
    fi
    # Add test name filters if any (--test option)
    if [ ${#TEST_NAMES[@]} -gt 0 ]; then
        ROBOT_CMD+=("${TEST_NAMES[@]}")
    fi
    # Add suite name filters if any (--suite option)
    if [ ${#SUITE_NAMES[@]} -gt 0 ]; then
        ROBOT_CMD+=("${SUITE_NAMES[@]}")
    fi
    # Add test path(s)
    ROBOT_CMD+=("${TEST_PATHS}")
    # Run tests
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}▶ Starting Robot Framework test execution...${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo ""
    "${ROBOT_CMD[@]}"
    TEST_RESULT=$?
    echo ""
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    if [ $TEST_RESULT -eq 0 ]; then
        echo -e "${GREEN}✓ Test execution completed successfully!${NC}"
    else
        echo -e "${RED}✗ Test execution failed with exit code: ${TEST_RESULT}${NC}"
    fi
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}📊 Test results and logs available at: ./Results/Reports/${NC}"
    echo ""
    exit $TEST_RESULT
}
# Run main function
main
