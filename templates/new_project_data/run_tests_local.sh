#!/bin/bash
# Robot Framework Local Test Runner (no browser needed)
set -e
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'

TEST_PATHS="Tests"
LOG_LEVEL="TRACE"
EXTRA_VARIABLES=(); TEST_NAMES=(); SUITE_NAMES=()

while [[ $# -gt 0 ]]; do
    case $1 in
        --install-dependencies) INSTALL_DEPS="install"; shift ;;
        --check-deps) CHECK_DEPS="yes"; shift ;;
        --log-level) LOG_LEVEL="$2"; shift 2 ;;
        -v|--variable) EXTRA_VARIABLES+=("--variable" "$2"); shift 2 ;;
        -t|--test) TEST_NAMES+=("--test" "$2"); shift 2 ;;
        -s|--suite) SUITE_NAMES+=("--suite" "$2"); shift 2 ;;
        -h|--help) echo "Usage: $0 [OPTIONS] [TEST_PATH]  (-v/-t/-s repeatable, --install-dependencies, --check-deps, --log-level)"; exit 0 ;;
        -*) echo -e "${RED}✗ Unknown option: $1${NC}"; exit 1 ;;
        *) TEST_PATHS="$1"; shift ;;
    esac
done

echo -e "${GREEN}🚀 Test Runner${NC}"
command -v python3 &> /dev/null || { echo -e "${RED}✗ Python 3 is not installed.${NC}"; exit 1; }
if [ -n "$VIRTUAL_ENV" ]; then PYTHON_PATH="$VIRTUAL_ENV/bin/python";
else
    [ -d ".venv" ] || { echo -e "${YELLOW}→ Creating .venv...${NC}"; python3 -m venv .venv; }
    # shellcheck disable=SC1091
    source .venv/bin/activate
    PYTHON_PATH="python3"
fi

if [ "$INSTALL_DEPS" == "install" ]; then
    echo -e "${YELLOW}→ Installing dependencies...${NC}"
    pip install -r requirements.txt
elif ! $PYTHON_PATH -c "import robot" 2>/dev/null; then
    echo -e "${RED}✗ robot not importable. Re-run with --install-dependencies.${NC}"; exit 1
fi
if [ "$CHECK_DEPS" == "yes" ]; then echo -e "${GREEN}✓ Core dependencies are installed${NC}"; exit 0; fi

mkdir -p ./Results/Reports/
ROBOT_CMD=(
    $PYTHON_PATH "-m" "robot"
    "--pythonpath" "."
    "--loglevel" "${LOG_LEVEL}"
    "--outputdir" "./Results/Reports/"
)
[ ${#EXTRA_VARIABLES[@]} -gt 0 ] && ROBOT_CMD+=("${EXTRA_VARIABLES[@]}")
[ ${#TEST_NAMES[@]} -gt 0 ] && ROBOT_CMD+=("${TEST_NAMES[@]}")
[ ${#SUITE_NAMES[@]} -gt 0 ] && ROBOT_CMD+=("${SUITE_NAMES[@]}")
ROBOT_CMD+=("${TEST_PATHS}")
echo -e "${YELLOW}▶ Starting test execution...${NC}"
"${ROBOT_CMD[@]}"
echo -e "${YELLOW}📊 Results at: ./Results/Reports/${NC}"
