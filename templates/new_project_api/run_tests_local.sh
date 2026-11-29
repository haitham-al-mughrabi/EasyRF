#!/bin/bash
# Robot Framework Local Test Runner (API template)
# Runs API suites with venv setup. No browser/Playwright needed.
set -e
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'

TEST_PATHS="Tests"
DEVELOPMENT_ENVIRONMENT="stage"
EXECUTION_ENV="local"
LOG_LEVEL="TRACE"
REPORT_TITLE="API Regression Tests"
EXTRA_VARIABLES=(); TEST_NAMES=(); SUITE_NAMES=()

show_usage() {
    cat << EOF
${BLUE}🤖 API Test Runner${NC}
${YELLOW}Usage:${NC} $0 [OPTIONS] [TEST_PATH]
    -v, --variable VAR:VALUE    Add custom variable (repeatable)
    -t, --test TEST_NAME        Run only matching tests (repeatable)
    -s, --suite SUITE_NAME      Run only matching suites (repeatable)
    --install-dependencies      Install/update deps from requirements.txt
    --check-deps                Verify robot is importable
    --environment VALUE         Test environment (default: stage)
    --execution-env VALUE       Execution environment (default: local)
    --log-level VALUE           TRACE/DEBUG/INFO/WARN/ERROR (default: TRACE)
    --report-title VALUE        Custom report title
    -h, --help                  Show this help
EOF
}

while [[ $# -gt 0 ]]; do
    case $1 in
        --install-dependencies) INSTALL_DEPS="install"; shift ;;
        --check-deps) CHECK_DEPS="yes"; shift ;;
        --environment) DEVELOPMENT_ENVIRONMENT="$2"; shift 2 ;;
        --execution-env) EXECUTION_ENV="$2"; shift 2 ;;
        --log-level) LOG_LEVEL="$2"; shift 2 ;;
        --report-title) REPORT_TITLE="$2"; shift 2 ;;
        -v|--variable) EXTRA_VARIABLES+=("--variable" "$2"); shift 2 ;;
        -t|--test) TEST_NAMES+=("--test" "$2"); shift 2 ;;
        -s|--suite) SUITE_NAMES+=("--suite" "$2"); shift 2 ;;
        -h|--help) show_usage; exit 0 ;;
        -*) echo -e "${RED}✗ Unknown option: $1${NC}"; show_usage; exit 1 ;;
        *) TEST_PATHS="$1"; shift ;;
    esac
done

echo -e "${GREEN}🚀 API Test Runner${NC}"
command -v python3 &> /dev/null || { echo -e "${RED}✗ Python 3 is not installed.${NC}"; exit 1; }
if [ -n "$VIRTUAL_ENV" ]; then PYTHON_PATH="$VIRTUAL_ENV/bin/python";
elif [ ! -d ".venv" ]; then echo -e "${YELLOW}→ Creating .venv...${NC}"; python3 -m venv .venv; fi
if [ -z "$VIRTUAL_ENV" ]; then
    # shellcheck disable=SC1091
    source .venv/bin/activate
    PYTHON_PATH="python3"; PIP_PATH="pip3"
else PIP_PATH="$VIRTUAL_ENV/bin/pip"; fi

if [ "$INSTALL_DEPS" == "install" ]; then
    echo -e "${YELLOW}→ Installing dependencies...${NC}"
    $PIP_PATH install -r requirements.txt
elif ! $PYTHON_PATH -c "import robot" 2>/dev/null; then
    echo -e "${RED}✗ robot not importable. Re-run with --install-dependencies.${NC}"; exit 1
fi
if [ "$CHECK_DEPS" == "yes" ]; then echo -e "${GREEN}✓ Core dependencies are installed${NC}"; exit 0; fi

mkdir -p ./Results/Reports/
rm -f ./Results/Reports/log-*.js 2>/dev/null || true
ROBOT_CMD=(
    $PYTHON_PATH "-m" "robot"
    "--pythonpath" "."
    "--listener" "Resources/Setup/Listeners/KeywordListener.py"
    "--listener" "Resources/Setup/Listeners/LocatorFailureListener.py"
    "--loglevel" "${LOG_LEVEL}"
    "--variable" "DEVELOPMENT_ENVIRONMENT:${DEVELOPMENT_ENVIRONMENT}"
    "--variable" "EXECUTION_ENV:${EXECUTION_ENV}"
    "--outputdir" "./Results/Reports/"
    "--logtitle" "${REPORT_TITLE}"
)
[ ${#EXTRA_VARIABLES[@]} -gt 0 ] && ROBOT_CMD+=("${EXTRA_VARIABLES[@]}")
[ ${#TEST_NAMES[@]} -gt 0 ] && ROBOT_CMD+=("${TEST_NAMES[@]}")
[ ${#SUITE_NAMES[@]} -gt 0 ] && ROBOT_CMD+=("${SUITE_NAMES[@]}")
ROBOT_CMD+=("${TEST_PATHS}")
echo -e "${YELLOW}▶ Starting test execution...${NC}"
"${ROBOT_CMD[@]}"
echo -e "${YELLOW}📊 Results at: ./Results/Reports/${NC}"
