import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode, type ReportSuite } from "./api";
import { loadSettings, saveSettings, aiBackendFor, sanitizeTerminalSettings, DEFAULT_TERMINAL_SETTINGS, type TerminalSettings } from "./settings";
import { TERMINAL_THEMES, TERMINAL_DESIGNS, normalizeTerminalTheme, normalizeTerminalDesign, terminalPromptFor, terminalThemeVars, TERMINAL_THEME_AUTO, normalizeTerminalFontSize, TERMINAL_FONT_DEFAULT, TERMINAL_FONT_MIN, TERMINAL_FONT_MAX } from "./themes";
import { renderTerminalLine, stripAnsiOutput, countFindMatches, ansiToHtml } from "./terminalRender";
import { generatePassword, generatePhone, generateUsername, generateUuid, generateCoinFlip, generateDice, generateParagraph, toSnakeCase, pick, COUNTRIES } from "./testData";
import { loadNotes, storeNotes } from "./NotesPanel";
import { useT } from "./i18n";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Eraser,
  FilePlus,
  Filter,
  FlaskConical,
  Folder,
  FolderPlus,
  GitBranch,
  History as HistoryIcon,
  Info,
  List,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Package,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Square,
  SquareTerminal,
  Trash2,
  WholeWord,
  X,
} from "lucide-react";
import { MenuShell } from "./menu";
import { copyFallback, confirmNative } from "./dialog";

const HELP = [
  "Built-ins (run in project root):",
  "  help [topic]            show this help (filter by topic)",
  "  q                       close this pane (alias of exit)",
  "  .. [...]                go up 1+ directories (.., ...)",
  "  ~                       go to project root",
  "  /                       list built-in functions (↑↓ pick · Tab fills · Enter runs the pick)",
  "  banner | motd           reprint the startup banner",
  "  pwd                     print pane working directory",
  "  cd <dir>                change pane directory (project-relative, `cd ..`, `cd /`)",
  "  add file <path>|touch   create file (project-relative)",
  "  add folder <path>|mkdir create folder",
  "  rn [suite …] | test     run robot now (default: Tests/Smoke.robot)",
  "  rf [args …]             robot framework CLI (bare `rf` = versions)",
  "  env                     show project root, pane dir and Python env",
  "  pythons                 list detected Python installations",
  "  lib <Name>              list a library's keywords",
  "  reveal [path]           open path in file manager (default: pane dir)",
  "  history | h             list saved command history (!! / !<start> / !3 re-run)",
  "  history clear           forget saved command history",
  "  repeat <n> <cmd>        re-run a command n times (max 10)",
  "  export <file>           save this pane's transcript to a file",
  "  json <file>             pretty-print a JSON file",
  "  copy                    copy this pane's output",
  "  cpout                   copy the last command's output",
  "  cpcmd                   copy the last command text",
  "  unclear                 restore output wiped by clear/reset",
  "  reset                   wipe pane and show the banner again",
  "  rename <name>           rename this terminal tab",
  "  pane [n]                list panes / focus pane n",
  "  tab [n]                 switch terminal tab (bare tab = new)",
  "  tag [name]              list tags / create one",
  "  remote                  list git remotes",
  "  open <file>             open file in the editor (folders: see reveal)",
  "  tree [dir] [depth]      show project tree (default depth 3, max 6)",
  "  cat <file> [lines]      print file contents (default 60 lines)",
  "  rm <path>               delete file/folder (asks first)",
  "  mv <src> <dest dir>     move into a folder",
  "  cp <src> <dst>          copy a file",
  "  tests [suite]           list tests (default Tests/Smoke.robot)",
  "  suites                  list all .robot suite files",
  "  runs                    show recent run history",
  "  tidy <file> | fmt        format a robot file in place",
  "  todo                    list TODO / FIXME markers",
  "  note <text>             quick-capture a note",
  "  notes [n]               show recent notes (default 10)",
  "  find <pattern>          find files by name",
  "  findall <pattern>       search every tab's scrollback",
  "  findall <pattern>       search every tab's scrollback",
  "  grep <text>             search text across the project",
  "  lint [file]             layer checks (whole project or one file)",
  "  dead                    find possibly-unused code",
  "  info <path>             file details (size, modified)",
  "  ren <old> <new>         rename in place",
  "  venv [name]             create a project venv",
  "  py <code>               quick python one-liner",
  "  pyfile <file> [args]    run a python file with project python",
  "  serve [port]            serve project over HTTP (default 8000, Ctrl+C stops)",
  "  fix                     auto-fix missing imports",
  "  which <cmd>             built-in or shell command?",
  "  load <file>             run commands from a file",
  "  uuid [n]                random UUID(s) (default 1, max 20)",
  "  pass [len] [nosym]      random password (default 16 chars)",
  "  mail [first] [last]     random test email address",
  "  phone [code]            random phone (optional country code)",
  "  coin                    flip a coin",
  "  dice [n]                roll a d-sided die (default 6)",
  "  pin                     random 4-digit PIN",
  "  lorem [n]               filler paragraphs (default 2)",
  "  slug <text>             snake_case converter",
  "  files                   files by extension",
  "  df                      git diff --stat",
  "  kw | tc                 open Keyword / Test Case Builder (also: new kw, new test)",
  "  stats                   project stats summary",
  "  tags                    most used tags",
  "  docs                    missing documentation report",
  "  imports                 list broken imports",
  "  dupes                   find duplicate keywords",
  "  doctor                  project health checkup",
  "  report                  last run summary (pass/fail per suite)",
  "  replace <a> | <b>       preview matches (add --apply to apply)",
  "  pip install <pkgs>      install packages with project Python",
  "  gen <file> <size>       make a sized test file (10kb, 5mb, 1.5gb)",
  "  stub <path>             create a missing file stub",
  "  disk                    project disk usage + largest files",
  "  sys                     machine CPU / memory snapshot",
  "  versions | ls | git      quick: versions, list dir, git status",
  "  pip list | st | br | lg  quick: packages, short status, branch, log",
  "  status                  full git status",
  "  diff [file]             full git diff (capped at 8000 chars)",
  "  tail <file> [lines]     last lines of a file (default 20)",
  "  wc <file>               line / word / char counts",
  "  b64 <text>              base64-encode text",
  "  unb64 <text>            decode base64 text",
  "  token [bytes]           random hex token (default 16 bytes)",
  "  ver                     versions (alias)",
  "  clear | cls             wipe this pane (Ctrl+L works too)",
  "  clear [n]             wipe this pane, keep last n lines",
  "  fold | unfold           collapse / expand all command blocks",
  "  keys                    keyboard shortcut reference",
  "  Ctrl+C | stop           stop the running command in this pane",
  "  new | tab [n]           new tab (kw/test = builders, n = switch tab)",
  "  split | unsplit         split this terminal / collapse to one pane",
  "  close | exit | q         close this pane (last pane resets the tab)",
  "  root                    print project root",
  "  co <branch>             switch git branch",
  "  stash [msg]             stash changes (default message: easyrf)",
  "  pop                     restore stashed changes",
  "  undo <file>             discard changes to a file (asks first)",
  "  init                    init a git repo here",
  "  health                  alias of doctor",
  "  robot                   alias of rf",
  "  jobs                    list panes and what's running",
  "  echo <text>             print text back",
  "  sleep <secs> | wait     wait N seconds (Ctrl+C stops)",
  "  freeze                  list installed packages with versions",
  "  branches                list git branches (* = current)",
  "  commit <message>        commit staged changes",
  "  cheat                   quick cheat-sheet for this terminal",
  "  doc <keyword>           show a keyword's documentation",
  "  var [filter]            list project variables (optional filter)",
  "  usages <name>           find where a keyword is used",
  "  rerun [failed]          rerun last run (or only its failed tests)",
  "  kws <file>              list keywords in a file (name, args, line)",
  "  organize <file>         organize imports in a file",
  "  renkw <old> | <new>     rename keyword (dry run, --apply applies)",
  "  renvar <old> | <new>    rename variable (dry run, --apply applies)",
  "  schema                  execution variable schema",
  "  config                  project config summary",
  "  failed                  failed tests from the last run",
  "  logs [n]                list result/output files (default 10)",
  "  head <file> [lines]     first lines of a file (default 20)",
  "  calc <expr>             safe arithmetic (calc 2*(3+4))",
  "  upper <text>            UPPERCASE converter",
  "  lower <text>            lowercase converter",
  "  push                    push to the remote",
  "  pull                    pull from the remote",
  "  fetch                   fetch from the remote",
  "  amend [message]         amend the last commit (optional new message)",
  "  uncommit                undo the last commit (keeps changes)",
  "  backup <file>           timestamped backup copy (.bak-YYYYMMDD-HHMMSS)",
  "  date                    current date and time",
  "  rand [min max]          random integer (default 1-100)",
  "  pick <a> <b> …          random choice from the options",
  "  envs                    list saved env presets",
  "  varsets                 list variable sets",
  "  procs [n]               top processes by CPU (default 10)",
  "  stage [paths…]          stage files (bare = all)",
  "  unstage [paths…]        unstage files (bare = all)",
  "  show <hash>             show a commit's diff",
  "  revert <hash>           revert a commit (asks first)",
  "  delbr <branch>          delete a git branch",
  "  relink <old> <new>      rewrite imports after a move",
  "  get <url>               quick HTTP GET (status + timing + body)",
  "  len <text>              char / word count of text",
  "  timer <cmd>             run a command and report elapsed time",
  "  watch <secs> <cmd>      repeat a command until stopped",
  "  dryrun [suites…]        robot dry-run (default: Tests/Smoke.robot)",
  "  rtag <tag> [suites…]    run suites filtered by tag (default: Tests)",
  "  graph [n]               git commit graph (default 20)",
  "  flog <file>             commit history for one file",
  "  stashes                 list stashed changes",
  "  delstash [index]        drop a stash entry (asks first, default 0)",
  "  pushtags                push all local tags (asks first)",
  "  addvar <file> <N> <v>   append a variable to a variables file",
  "  rmblock <f> <k> <name>  delete a keyword/test block (asks first)",
  "  browser                 init the Browser library with project Python",
  "  whoami                  git user name + email",
  "  title <text>            Title Case converter",
  "  clip <text>             copy text to the clipboard",
  "  post <url> <json>       HTTP POST with a JSON body",
  "  apply [index]           apply a stash without dropping it (default 0)",
  "  restree                 test tree of the last run (pass/fail per test)",
  "  cfiles <hash>            files changed in a commit",
  "  scaffold <dir> [tpl]    new project here (browser|selenium|api|simple|data|minimal)",
  "  newwin [path]           open a new window (optional path)",
  "  dupe <file>             duplicate a file (auto-numbered copy)",
  "  empty <file>            truncate a file to empty (asks first)",
  "  append <file> <text>    append a line to a file",
  "  b64file <file>          base64 of a file's contents",
  "  color                   random hex color",
  "  ip                      random IPv4 address",
  "  roll <NdM>              dice notation (roll 3d6)",
  "  stoprun                 stop the running robot run",
  "  libdoc <Lib> <kw>       show a library keyword's doc + args",
  "  outline <file>          keywords + tests + imports in a file",
  "  staged [file]           staged git diff (capped)",
  "  sync                    pull then push",
  "  wip [message]           stage all + quick commit (default: WIP)",
  "  alias <n> <cmd>         shortcut: <n> runs <cmd>",
  "  aliases                 list command shortcuts",
  "  unalias <name>          remove a shortcut",
  "  jwt <token>             decode a JWT payload",
  "  countdown <secs>        visible countdown (Ctrl+C stops)",
  "  undoall                 discard ALL tracked changes (asks first)",
  "  runset <name>           run with a saved env preset",
  "  tpl <layer> <name>      print a keyword template (generic|pages|modules|calls)",
  "  getkw <file> <name>     print a keyword's block from a file",
  "  launch <path|url>       open with the default app (file or URL)",
  "  urlenc <text>           URL-encode text",
  "  urldec <text>           decode URL-encoded text",
  "  tac <file> [lines]      file lines reversed (last line first)",
  "  count <text>            match counts per file",
  "  pushd <dir>             push dir, jump there (popd returns)",
  "  popd                    return to the last pushed dir",
  "  dirs                    show the directory stack",
  "  passphrase [n]          memorable password (default 4 words)",
  "  ai <question>           ask the AI assistant (uses AI panel settings)",
  "  set <key> <value>       project run setting (python|loglevel|outputdir|env)",
  "  stopall                 stop every running pane",
  "  timeout <s> <cmd>       run a shell command with a timeout",
  "  retry <n> <cmd>         retry a shell command until it passes",
  "  trend [n]               pass/fail per run (default 10)",
  "  last                    when was the last run + its result",
  "  reload                  refresh the project tree",
  "  full                    run the whole Tests suite",
  "  filetags <file>         tags used in one file",
  "  address                 random street address",
  "  epoch                   current unix timestamp",
  "  upstream                push and set upstream for this branch",
  "  ignore <pat…>           append patterns to .gitignore",
  "  readme                  print the project's README",
  "  findnote <text>         search notes",
  "  noteexport <file>       export notes to a markdown file",
  "  define <word>           dictionary definition",
  "  headers <url>           HTTP response headers",
  "  sort <items…>           sort items alphabetically",
  "  uniq <items…>           drop duplicates (keeps order)",
  "  join <sep> <items…>     join items with a separator",
  "  cut <sep> <text>        split text on a separator (one per line)",
  "  rot13 <text>            ROT13 encode/decode",
  "  tidyall                 format all .robot files in the project",
  "  frequent                most-used commands from history",
  "  shuffle <items…>        randomize item order",
  "  draw [n] [max]          n unique numbers from 1..max (default 6 of 50)",
  "  checksum <file>         FNV-1a hash of a file",
  "  syn <word>              synonyms (no key needed)",
  "  down <url> <file>       download a text file",
  "  put <url> <json>        HTTP PUT with a JSON body",
  "  latlon                  random coordinates",
  "  mac                     random MAC address",
  "  todos <file>            TODOs in one file",
  "  clearall                wipe output in every pane",
  "  review [base]           diff stat vs a branch (default main)",
  "  conflicts               files with merge conflicts",
  "  abortmerge              abort the current merge (asks first)",
  "  releases [n]            tags newest-first (default 10)",
  "  ahead                   ahead/behind vs the upstream",
  "  recent [n]              files changed in recent commits (default 10)",
  "  authors                 top committers (last 200 commits)",
  "  teams <n> <names…>      split names into n shuffled teams",
  "  standup                 your commits since yesterday",
  "  bridge [cmd]            browser bridge (status|start|stop)",
  "  cowsay <text>           the cow says what you type",
  "  fortune                 a wise-ish testing proverb",
  "  slowest [n]             slowest tests in the last run (default 10)",
  "  flaky [n]               tests flipping pass/fail across runs (default 5)",
  "  findtest <pattern>      search test names across all suites",
  "  findkw <pattern>        search keyword names across the project",
  "  lines <f> <from> [to]   print a line range with numbers",
  "  errors <file>           lines mentioning error/fail/exception",
  "  untracked               files git doesn't track yet",
  "  modified                modified files (staged vs unstaged)",
  "  bool                    random True/False (Robot style)",
  "  kebab <text>            kebab-case converter",
  "  camel <text>            camelCase converter",
  "  constant <text>         CONSTANT_CASE converter",
  "  suitetime               time per suite in the last run",
  "  skipped                 skipped tests in the last run",
  "  untagged <file>         tests without tags in one file",
  "  doccov                  documentation coverage percent",
  "  emptydirs               empty folders in the project",
  "  loc                     lines of code by file type",
  "  squash <n> <msg>        squash last n commits (asks first)",
  "  reflog                  recent HEAD movements (recovery)",
  "  initials <name>         initials (John Doe → JD)",
  "  birthdate               random birthdate (1950-2005)",
  "  myip                    your public IP address",
  "  8ball <question>        ask the magic 8-ball",
  "  retest <name> [suite]   run one test by name",
  "  reflaky <t> [s] [n]     run one test n times (default 3, max 5)",
  "  jsonget <file> <path>   extract a.b.0 from a JSON file",
  "  broadcast <cmd>         run a command in every idle pane",
  "  latency <url> [n]       avg response time over n requests",
  "  cleanbranches [base]    delete branches merged into base (asks first)",
  "  rep <text> <n>          repeat text n times (max 100)",
  "  box <text>              text in a box",
  "  rps <choice>            rock-paper-scissors vs the computer",
  "  sample <file> [n]       n random lines in file order (default 5)",
  "  today                   today's runs at a glance",
  "  passrate [n]            pass rate over recent runs (default 10)",
  "  topfail [n]             tests failing in most recent runs (default 5)",
  "  kwsize <file>           keywords by block size (longest first)",
  "  duplines <file>         most-duplicated lines in a file",
  "  trailspace <file>        lines with trailing whitespace",
  "  tabs <file>             tab-indented lines",
  "  archive <file> [ref]    git archive to a file (default HEAD)",
  "  excerpt <text> [n]      first n words (default 20)",
  "  nato <text>             NATO phonetic spelling",
  "  roman <n>               integer to Roman numerals (1-3999)",
  "  tstats                  this terminal at a glance",
  "  summarize <file>        AI summary of a file",
  "  explain <text>          AI explanation of a snippet",
  "  testhistory <name>     pass/fail of one test across runs",
  "  rundiff                 newly failing vs fixed since last run",
  "  cpkw <file> <name>      copy a keyword block to the clipboard",
  "  restore <file>          restore the newest .bak backup (asks first)",
  "  amendall                stage all + amend (keeps message)",
  "  branchage               branches by last-commit date (stale first)",
  "  httpcode <code>         what an HTTP status code means",
  "  port <name|number>      default port for a service (or reverse lookup)",
  "  tip                     random terminal feature tip",
  "  aireview [file]         AI review of the diff (or one file's)",
  "  commitmsg               AI commit message for staged changes",
  "  otp                     random 6-digit verification code",
  "  varcheck <file>         ${VAR} references missing from workspace vars",
  "  gentest <f> <kw>        AI test case for a keyword",
  "  gendoc <f> <kw>         AI [Documentation] for a keyword",
  "  exportall <dir>         save every pane's transcript to a folder",
  "  exporthtml <file>       save this pane's transcript as colored HTML",
  "  ours <file>             resolve conflict with our side",
  "  theirs <file>           resolve conflict with their side",
  "  section <f> <name>      print a *** Section *** block",
  "  emptysuite              suites with zero tests",
  "  undoc <file>            keywords missing [Documentation]",
  "  eol <file>              line endings + BOM check",
  "  backups                 list .bak backup files",
  "  cleanbak                delete all .bak files (asks first)",
  "  lastrun [pass|fail]     latest run, optionally filtered",
  "  totp <secret>           current TOTP code (base32 secret)",
  "  backupcodes             eight 2FA recovery codes",
  "  ean                     random GTIN-13 barcode (valid check digit)",
  "  bs                      startup ipsum, freshly synergized",
  "  rdap <domain>           domain registration data",
  "  dns <domain> [type]     DNS records via DNS-over-HTTPS",
  "  geoip <ip>              location + ISP for an IPv4 address",
  "  airegex <desc>          AI writes a regular expression",
  "  aidiag <file>           AI explains a file's diagnostics",
  "  rdel <branch>           delete a remote branch (asks first)",
  "  renamebranch <o> <n>    rename a local branch",
  "  filevars <file>         workspace vars defined in one file",
  "  hexdump <file> [n]      hex + ASCII view (default 128 bytes)",
  "  strings <file>          printable strings in a file",
  "  pushf                   push --force-with-lease (asks first)",
  "  cleanuntracked          delete untracked files (preview + ask)",
  "  releasenotes <f> [t]    oneline log between refs (default to HEAD)",
  "  b32 <text>              base32 encode (TOTP secrets)",
  "  b32dec <text>           base32 decode",
  "  sha256 <text>           SHA-256 hex digest",
  "  hmac <key> <text>       HMAC-SHA256 hex (webhook testing)",
  "  country                 random country",
  "  handle                  random @handle",
  "  runchanged              run changed .robot suites",
  "  kwdeps <f> <kw>         keywords called by a keyword",
  "  sections <file>         list *** section *** headers",
  "  fixbom <file>           strip UTF-8 BOM",
  "  untrail <file>          strip trailing whitespace",
  "  detab <file> [w]        leading tabs to spaces (default 4)",
  "  sortlines <file>        sort lines in place (asks first)",
  "  uniqfile <file>         drop duplicate lines (asks first)",
  "  stashshow [n]           show a stash diff (default 0)",
  "  ulid                    time-ordered unique ID",
  "  zipcode                 random 5-digit ZIP",
  "  war                     high card wins (vs the computer)",
  "  suitehistory <suite>    pass/fail of one suite across runs",
  "  allgreen                GREEN if the last run fully passed",
  "  headings <file>         markdown headings with line numbers",
  "  links <file>            URLs found in a file",
  "  emails <file>           email addresses found in a file",
  "  longestline <file>      longest lines first",
  "  mixedindent <file>      lines mixing tabs and spaces",
  "  cherry <hash>           cherry-pick a commit here",
  "  remoteadd <n> <url>     add a git remote",
  "  mkjwt <json>            unsigned JWT (header.payload.)",
  "  weather [city]          one-line weather (blank = your area)",
  "  vardup                  variables defined more than once",
  "  kwcopy <f> <k> <n>     duplicate a keyword under a new name",
  "  tracked                 files git tracks (pairs untracked)",
  "  bundle <file>           back up the whole repo to a file",
  "  remoteprune             drop stale remote-tracking refs",
  "  remoterename <o> <n>    rename a git remote",
  "  stripcomments <file>    remove full-line # comments (asks first)",
  "  nfc <file>              normalize to Unicode NFC",
  "  secheaders <url>        security-header audit (6 checks)",
  "  rss <url>               latest feed headlines",
  "  hn <query>              Hacker News stories by points",
  "  so <query>              Stack Overflow answers by votes",
  "  pypi <package>          PyPI version + summary",
  "  totp-verify <s> <c>     check a TOTP code (±1 step)",
  "  jwtverify <tok> <key>   verify an HS256 JWT signature",
  "  rpsls <choice>          rock-paper-scissors-lizard-Spock",
  "  monty [n]               Monty Hall sim (default 1000 rounds)",
  "  ignored                 files git ignores",
  "  checkignore <file>       why is this file ignored?",
  "  lsremote                remote refs without fetching",
  "  pickaxe <text> [file]   commits that added/removed text",
  "  linehist <f> <line>     history of one line",
  "  perfregress [ms]         tests slowed ≥ms since last run (default 500)",
  "  cmds                    compact index of every function",
  "  compliment              a wholesome dev compliment",
  "  testdiff                tests added/removed since last run",
  "  kwunusedargs <f> <kw>   keyword arguments never used",
  "  kwcomplex <f> [n]       keywords ranked by branch count",
  "  envdiff <a> <b>         diff two env presets",
  "  cloneenv <src> <dst>    copy an env preset",
  "  dupfiles [dir]          files with identical content",
  "  csv2json <file>         CSV to pretty JSON",
  "  linkcheck <file>        verify URLs in a file (first 10)",
  "  toc <file>              markdown table of contents",
  "  aigrammar <file>        AI proofread of a file",
  "  jsonsort <file>         sort JSON keys in place",
  "  imgalt <file>           markdown images missing alt text",
  "  churn <file>           commit count touching a file",
  "  fileauthors <file>      who changed a file, ranked",
  "  lasttouch <file>        most recent commit touching a file",
  "  piiscan <file>          secrets & PII patterns (values hidden)",
  "  entropy <file> [n]      high-entropy lines, possible secrets",
  "  uncamel <text>          camelCase → Camel Case",
  "  aitestsmell <file>      AI test-smell review",
  "  aijson <desc>           AI writes structured JSON",
  "  airegexexp <pattern>    AI explains a regex part by part",
  "  aipr [file]             AI PR title + description from diff",
  "  threatfox <ioc>         threat intel lookup (no key)",
  "  subdomains <domain>     cert-transparency subdomains",
  "  fivewhys <problem>      AI five-whys root-cause chain",
  "  premortem <plan>        AI premortem: how could this fail?",
  "  swot <topic>            AI SWOT analysis",
  "  acceptance <feature>    AI Gherkin acceptance criteria",
  "  eliexplain <topic>      AI explains like I'm five",
  "  testgrowth [n]          total tests per run (default 15)",
  "  passtrend [n]           pass % per run with bars (default 15)",
  "  timetogreen             time since the last green run",
  "  hotspot <file>          churn × complexity hotspot score",
  "  owasp                   OWASP Top 10 (2021) quick reference",
  "  dmarc <domain>          DMARC record check",
  "  spf <domain>            SPF record check",
  "  filehealth <file>       lint + todos + keywords scorecard",
  "  qualitygate             project violations gate (CI verdict)",
  "  ready                   release readiness checklist",
  "  busfactor               unique authors + top share",
  "  commitcount             total reachable commits",
  "  logfollow <file>        history with rename tracking",
  "  deleted                 deleted tracked files",
  "  dupname                 same filename in different dirs",
  "  stripmd <text>          markdown to plain text",
  "  geohash <lat> <lon>     geohash encode (precision 9)",
  "  dist <la1> <lo1> ...    haversine distance (km + mi)",
  "  convert <n> <f> <t>     units: length/mass/temp/vol/speed/data",
  "  streak                  current pass/fail streak",
  "  leven <a> <b>           Levenshtein edit distance",
  "  soundex <word>          phonetic code (record linkage)",
  "  bidi <file>             bidi/zero-width chars (trojan source)",
  "  cracktime <pw>          brute-force time estimate",
  "  dnssec <domain>         DNSKEY presence check",
  "  mixedcontent <url>      http:// subresources on https pages",
  "  fx <amt> <f> <t>        live FX rates (frankfurter)",
  "  crypto <coin>           CoinGecko USD price",
  "  stock <ticker>          Stooq quote (close + date)",
  "  countdownto <date>      days until (or since) a date",
  "  tzconv <iso> <tz>       convert time to another timezone",
  "  perfbudget <ms>         fail if slowest test exceeds budget",
  "  cxbudget <f> <n>        fail if any keyword exceeds n branches",
  "  healthscore             0-100 project health + grade",
  "  hardurls [dir]          http:// strings in .robot files",
  "  readtime <file>         words + reading/speaking time",
  "  tlsum <file> [n]        first n sentences (default 3)",
  "  branchvv                branches with tracking info",
  "  githash <file>          git blob hash of a file",
  "  bundleverify <file>     verify a git bundle",
  "  blamelines <f> <a> [b]  blame lines a..b",
  "  tagdate <tag>           when was this tag created?",
  "  slowfile <suite>        slowest tests in one suite",
  "  gateall                 violations + last run + tree check",
  "  mergedbranches [base]   branches merged into base",
  "  unmerged [base]         branches NOT merged into base",
  "  contains <hash>         branches containing a commit",
  "  lostfound               dangling commits (fsck, capped)",
  "  tagmsg <tag>            annotated tag message",
  "  bundlels <file>         list refs inside a bundle",
  "  fetchdry                what would fetch bring in?",
  "  todobudget <n>          fail if TODOs exceed n",
  "  repoage                 days since the first commit",
  "  streaks                 longest green/red runs",
  "  logall                  history across all branches",
  "  describe                version from tags (git describe)",
  "  filetype <file>         detect type from magic bytes",
  "  milestone <d> <n>       track a release date (bare = list)",
  "  joke                    a dad joke",
  "  week                    ISO week number",
  "  quarter                 current quarter (Q1-Q4)",
  "  quake                   latest earthquakes (USGS)",
  "  meteors                 major meteor shower calendar",
  "  filebirth <file>        first commit touching a file",
  "  stale [days]            branches idle longer (default 90)",
  "  csvtable <file>         CSV as an aligned table",
  "  branchfiles [base]      files changed on this branch",
  "  tr <f>|<to> <text>      translate (MyMemory, e.g. tr en|ar hello)",
  "  jsondiff <a> <b>        added/removed/changed JSON keys",
  "  csvq <f> <col> <pat>    filter CSV rows by column match",
  "  imgcheck <file>         report missing local images",
  "  charfreq <text>         character frequency, top 15",
  "  rhyme <word>            rhyming words",
  "  antonym <word>          antonyms",
  "  timestamp <date>        parse a date to unix epoch",
  "  datediff <d1> <d2>      days between two dates",
  "  subnet <a.b.c.d/n>      network, broadcast, mask, host range",
  "  wotd                    word of the day + definition",
  "  ascii [char]            ASCII table, or code of a char",
  "  morse <text>            text to Morse code",
  "  unmorse <code>          Morse code to text",
  "  sha1 <text>             SHA-1 hex digest",
  "  sha512 <text>           SHA-512 hex digest",
  "  hex <text>              text to lowercase hex",
  "  unhex <hex>             hex to text",
  "  pascal <text>           PascalCase converter",
  "  csvdiff <a> <b>         CSV rows only in one file",
  "  mdtable <file> [n]      CSV as markdown table",
  "  jsonmerge <a> <b>       deep-merge JSON (b wins)",
  "  uuid7 [n]               time-ordered UUIDv7 (default 1)",
  "  iban [cc]               random IBAN with valid check digits",
  "  snake <text>            snake_case converter",
  "  atbash <text>           Atbash cipher (A↔Z)",
  "  rot47 <text>            ROT-47 printable-ASCII cipher",
  "  piglatin <text>         English to Pig Latin",
  "  luhn <digits>           Luhn checksum validate + check digit",
  "  semver <a> <b>          compare two semver versions",
  "  cron <expr>             validate a 5-field cron expression",
  "  bin <text>              text to binary (8-bit groups)",
  "  unbin <bits>            binary groups to text",
  "  rev <text>              reverse characters (tac for lines)",
  "  leet <text>             text to 1337-speak",
  "  anagram <w1> <w2>       check if two words are anagrams",
  "  pangram <text>          check if text has every letter a-z",
  "  palindrome <text>       check if text reads the same backward",
  "  isogram <word>          check if word has no repeating letters",
  "  vowels <text>           vowel / consonant / digit counts",
  "  caesar <n> <text>       Caesar shift cipher (decode with -n)",
  "  xor <key> <text>        XOR cipher, output hex",
  "  vigenere <key> <text>   Vigenere cipher encrypt (A-Z)",
  "  bmi <kg> <cm>           body-mass index + category",
  "  loan <P> <apr%> <mo>    monthly payment + total interest",
  "  discount <price> <pct>  price after discount + you save",
  "  tipcalc <bill> <pct> [n] tip + total (+ split n ways)",
  "  nanoid [n]              URL-safe random id (default 21)",
  "  leap <year>             leap year? + next leap year",
  "  daysin <mon> [year]     days in month (1-12 or name)",
  "  zodiac <mon> <day>       western zodiac sign",
  "  bmr <kg> <cm> <age> <m|f> basal metabolic rate (Mifflin)",
  "  factor <n>              prime factors of n",
  "  gcd <a> <b>             greatest common divisor",
  "  lcm <a> <b>             least common multiple",
  "  prime <n>               primality test + next prime",
  "  fib <n>                 nth Fibonacci number (0-based)",
  "  fact <n>                n! factorial (0-170)",
  "  median <nums...>        median of numbers",
  "  mode <nums...>          most frequent number(s)",
  "  mean <nums...>          arithmetic mean + count",
  "  stddev <nums...>        population std dev + mean",
  "  variance <nums...>      population variance + mean",
  "  percentile <p> <nums>   p-th percentile (0-100)",
  "  range <nums...>         min, max, range, span",
  "  quartiles <nums...>     Q1, median (Q2), Q3, IQR",
  "  compound <P> <%> <y> [m] future value, m compounds/yr",
  "  roi <cost> <gain>       ROI % + profit",
  "  wpm <words> <min>       words-per-minute pace",
  "  reading <words> [wpm]   reading time at wpm (def 200)",
  "  age <yyyy-mm-dd>        age in years/months/days",
  "  workdays <d1> <d2>      Mon-Fri days between dates",
  "  dnd [NdM+K]            dice notation roller (def 1d20)",
  "  objectid               random Mongo ObjectId (time-ordered)",
  "  uuid5 <name> [ns]       UUIDv5 SHA-1 (DNS ns default)",
  "  isbn <digits>           validate ISBN-10/13 + check digit",
  "  vin <code>              validate 17-char VIN + check digit",
  "  contrast <h1> <h2>      WCAG contrast ratio + AA/AAA",
  "  syllables <text>        estimated syllable count",
  "  flesch <text>           Flesch reading-ease + grade level",
  "  braille <text>          a-z to Braille unicode",
  "  flag <cc>               country code to flag emoji",
  "  bytes <n>               humanize byte count",
  "  unbytes <s>             parse 1.5MB/2GiB to bytes",
  "  codon <seq>             DNA codons to amino acids",
  "  complement <seq>        DNA complement (5'->3')",
  "  gc <seq>                GC content % + counts",
  "  rna <seq>               transcribe DNA to RNA",
  "  element <sym|n|name>    periodic table lookup",
  "  hypot <a> <b>           sqrt(a^2+b^2)",
  "  quadratic <a> <b> <c>   solve ax^2+bx+c=0",
  "  distance <x1> <y1> <x2> <y2> Euclidean distance",
  "  acronym <text>          first letters (NASA style)",
  "  truncate <n> <text>     cut text with ellipsis",
  "  weeknum <date>          ISO-8601 week number",
  "  dayofyear <date>        day number 1-366",
  "  note2freq <note>        note (A4, C#3) to Hz (A4=440)",
  "  freq2note <hz>          nearest note + cents off",
  "  chord <root> [maj|min]  triad notes + frequencies",
  "  easter <year>           Western Easter Sunday date",
  "  friday13 <year>         months with a Friday the 13th",
  "  moonphase [date]        moon age, illumination, name",
  "  wrap <w> <text>         word-wrap to width w",
  "  center <w> <text>       center text in width w",
  "  percent <part> <whole>  percentage + share",
  "  ratio <a> <b>           simplified a:b ratio",
  "  imei <digits>           validate 15-digit IMEI (Luhn)",
  "  tarot                   draw a random tarot card",
  "  tapcode <text>          Polybius tap code (dots)",
  "  untapcode <dots>        tap code back to text",
  "  railfence <r> <text>    rail-fence cipher encrypt",
  "  unrail <r> <cipher>     rail-fence cipher decrypt",
  "  shade <hex> <pct>       lighten/darken hex (-100..100)",
  "  invert <hex>            invert a hex color",
  "  slope <x1> <y1> <x2> <y2> slope + intercept",
  "  midpoint <x1> <y1> <x2> <y2> segment midpoint",
  "  upc <digits>           validate 12-digit UPC-A",
  "  elapsed <secs>          humanize seconds (1h 2m 3s)",
  "  bpm <beats> <secs>      beats per minute tempo",
  "  stardate [date]         Trek-style stardate",
  "  haversine <la1> <lo1> <la2> <lo2> great-circle km",
  "  bearing <la1> <lo1> <la2> <lo2> initial bearing + compass",
  "  julian <date>           Julian Day Number",
  "  mjd <date>              Modified Julian Day",
  "  bacon <text>            Bacon cipher (a/b groups)",
  "  unbacon <code>          Bacon cipher decrypt",
  "  fnv <text>              FNV-1a 32-bit hex",
  "  djb2 <text>             DJB2 32-bit hex",
  "  serial [n]              product-key groups (def 3x4)",
  "  pace <km> <mins>        min/km running pace",
  "  change <price> <paid>   greedy change breakdown",
  "  scrabble <word>         Scrabble score",
  "  water <kg>              daily water intake liters",
  "  bedtime <bed> <wake>    sleep duration + 90-min cycles",
  "  oven <temp>             F/C convert + gas mark",
  "  spooner <w1> <w2>       spoonerism (swap initials)",
  "  affine <a> <b> <text>   affine cipher encrypt (a odd, not 13)",
  "  ordinal <n>             1st/2nd/3rd + word form",
  "  unroman <numeral>       Roman numeral to number",
  "  payday <year> <mon>     last weekday of month",
  "  lotto [n]               6/49 lottery quick-pick",
  "  transpose <n> <note>    shift note by semitones",
  "  num2words <n>           number to English words",
  "  base36 <n>              base-36 encode (0-9a-z)",
  "  au <km>                 km to astronomical units",
  "  lightyear <km>          km to light-years",
  "  parsec <ly>             light-years to parsecs",
  "  onerepmax <w> <reps>    Epley 1-rep max estimate",
  "  ffmi <kg> <cm> <bf%>    fat-free mass index",
  "  uuid6 [n]               reordered time-ordered UUID",
  "  flip <text>             upside-down unicode text",
  "  beaufort <key> <text>   Beaufort cipher (Vigenere decode)",
  "  heron <a> <b> <c>       triangle area (Heron)",
  "  circle <r>              area + circumference",
  "  advent <year>           first Advent Sunday",
  "  pentecost <year>        Pentecost Sunday (Easter+49)",
  "  cups2g <cups> <ing>     US cups to grams (flour/sugar/..)",
  "  tdee <bmr> <level>      daily calories (1-5 activity)",
  "  service <port|name>     common TCP port lookup",
  "  mime <ext>              MIME type for extension",
  "  httpstatus <code>       HTTP status meaning",
  "  collatz <n>             steps to 1 + peak",
  "  season <mon> <day> [s]  meteorological season (n/s hemi)",
  "  horoscope <sign>        playful daily horoscope line",
  "  ph <molarity>           pH from [H+] concentration",
  "  decibel <ratio>         10*log10 power ratio in dB",
  "  abundant <n>            perfect/abundant/deficient",
  "  harshad <n>             Niven test (divisible by digit sum)",
  "  brew <g> [ratio]        coffee dose to water ml + cups",
  "  sarcasm <text>          aLtErNaTiNg case mock-text",
  "  vaporwave <text>        fullwidth ＡＥＳＴＨＥＴＩＣ",
  "  catalan <n>             nth Catalan number",
  "  triangular <n>          nth triangular number",
  "  twinprime <n>           next twin-prime pair ≥ n",
  "  sound <m>               ms for sound to travel m",
  "  lightdist <s>           light travel distance",
  "  adler32 <text>          Adler-32 hex checksum",
  "  bingo                   draw a BINGO call (B1-O75)",
  "  scale <root> [type]     major/minor/pentatonic notes",
  "  weekend [date]          days until the weekend",
  "  unitprice <price> <qty> unit cost comparison",
  "  bill <tax%> <tip%> <prices...> total with tax + tip",
  "  uv <index>              UV index band + advice",
  "  colorname <hex>         nearest CSS color name",
  "  modinv <a> <m>          modular inverse (ax=1 mod m)",
  "  totient <n>             Euler phi + coprime count",
  "  hashtag <text>          #CamelCase hashtag",
  "  maskmail <email>        masked j***@domain",
  "  birthstone <mon>        birthstone of the month",
  "  windchill <F> <mph>     NWS wind chill",
  "  heatindex <F> <rh%>     NWS heat index",
  "  slots                   spin 3 crypto reels",
  "  wilks <kg> <lift> [m|f] powerlifting coefficient score",
  "  rule72 <rate%>          years to double at rate%",
  "  cagr <start> <end> <yrs> compound annual growth %",
  "  dec2hex <n>             decimal to hex (supports negative)",
  "  hex2dec <hex>           hex to decimal (0x ok)",
  "  gronsfeld <digits> <text> Vigenere with digit key",
  "  amicable <n>            amicable partner of n (220↔284)",
  "  thanksgiving <year>     4th Thursday of November",
  "  blackfriday <year>      day after Thanksgiving + date",
  "  bac <drinks> <kg> <hrs> [m|f] Widmark estimate (rough)",
  "  trivia                  random trivia Q + answer",
  "  partition <n>           integer partitions of n",
  "  knots <kmh>             kmh to knots/mph/ms",
  "  altitude <hpa>          ISA altitude from pressure",
  "  sigma <n>               sum of divisors",
  "  tau <n>                 count of divisors",
  "  columns <w> <items...>  two-column layout",
  "  goodfriday <year>       Good Friday (Easter-2)",
  "  maxhr <age>             max HR + 5 training zones",
  "  brine <L> <pct%>        salt grams for brine",
  "  rune                    draw an Elder Futhark rune",
  "  scytale <cols> <text>   scytale transposition encrypt",
  "  unscytale <cols> <text> scytale decrypt",
  "  squads <k> <names...>   shuffled round-robin squads",
  "  smoke <meat>            target internal temp + rest",
  "  couch5k [week]          C25K plan for week 1-8",
  "  shrug                   ¯\\_(ツ)_/¯",
  "  tableflip               (╯°□°）╯︵ ┻━┻",
  "  bell <n>                nth Bell number (set partitions)",
  "  justify <w> <text>      fully-justified paragraph",
  "  richter <mag>           energy + TNT equivalent",
  "  keyboard <text>         QWERTY right-shift cipher",
  "  grade <pct>             letter grade + GPA",
  "  splitbill <total> <n> [tip%] per-person share",
  "  raise <salary> <pct%>    new salary + monthly delta",
  "  debt <bal> <apr> <pay>   months to payoff + interest",
  "  fret <string> <fret>    guitar note at fret + Hz",
  "  sunny16 <iso>           shutter speed at f/16",
  "  hyperfocal <f> <n> <c>  hyperfocal distance (mm, f-num, coc)",
  "  windscale <kmh>         Beaufort number + description",
  "  lucas <n>               nth Lucas number",
  "  pell <n>                nth Pell number",
  "  clapback <text>         👏 W O R D S 👏 style",
  "  cybermonday <year>      Cyber Monday date",
  "  abv <og> <fg>           beer ABV from gravities",
  "  rot5 <text>             digits rotated by 5",
  "  rot18 <text>            ROT-13 letters + ROT-5 digits",
  "  parity <byte>           even-parity bit + total ones",
  "  porta <key> <text>      reciprocal Porta-style cipher",
  "  autokey <key> <text>    Vigenere autokey encrypt",
  "  base58 <n>              Bitcoin base-58 encode",
  "  unbase58 <s>            base-58 decode to int",
  "  base62 <n>              base-62 encode (0-9A-Za-z)",
  "  unbase62 <s>            base-62 decode to int",
  "  base64url <text>        URL-safe base64 (no padding)",
  "  unbase64url <s>         decode URL-safe base64",
  "  ascii85 <text>          Ascii85 encode",
  "  unascii85 <s>           Ascii85 decode",
  "  crc16 <text>            CRC-16/CCITT hex",
  "  crc8 <text>             CRC-8 hex",
  "  fletcher16 <text>       Fletcher-16 hex",
  "  jenkins <text>          Jenkins one-at-a-time hex",
  "  sdbm <text>             sdbm hash hex",
  "  tetrahedral <n>         nth tetrahedral number",
  "  pentagonal <n>          nth pentagonal number",
  "  hexagonal <n>           nth hexagonal number",
  "  harmonic <n>            nth harmonic number",
  "  primorial <n>           product of first n primes",
  "  eulerian <n> <m>        Eulerian number A(n,m)",
  "  stirling2 <n> <k>       Stirling 2nd kind S(n,k)",
  "  motzkin <n>             nth Motzkin number",
  "  derange <n>             subfactorial !n",
  "  recaman <n>             nth Recaman term",
  "  golomb <n>              nth Golomb term",
  "  lucky <n>               nth lucky number",
  "  lookandsay <n> [seed]   look-and-say term",
  "  pasctri <n>             Pascal triangle rows",
  "  magicsquare <n>         odd-order magic square",
  "  aliquot <n>             sum of proper divisors",
  "  radical <n>             squarefree kernel",
  "  carmichael <n>          Korselt test (squarefree + p-1|n-1)",
  "  fermat <n>              Fermat number 2^(2^n)+1",
  "  mersenne <n>            2^n-1 + primality note",
  "  emirp <n>               prime whose reverse is prime",
  "  moran <n>               Moran test (harshad quotient prime)",
  "  smith <n>               Smith number test",
  "  armstrong <n>           narcissistic number test",
  "  happy <n>               happy number test + steps",
  "  kaprekar <n>            6174 routine chain",
  "  evil <n>                evil (even ones) vs odious",
  "  gray <n>                binary Gray code",
  "  ungray <g>             Gray code decode",
  "  twoscomp <bits>         8-bit two's complement value",
  "  bcd <n>                 binary-coded decimal groups",
  "  gmean <nums...>         geometric mean",
  "  hmean <nums...>         harmonic mean",
  "  midrange <nums...>      (min+max)/2",
  "  zscore <x> <nums...>    standard score vs sample",
  "  pv <fv> <rate%> <yrs>   present value",
  "  annuity <pmt> <rate%> <n> future value of annuity",
  "  inflation <amt> <rate%> <yrs> future cost",
  "  hourly <salary>         $/hour (2080h year)",
  "  bodyfat <waist> <neck> <h> [hip] <m|f> Navy BF%",
  "  rockport <min> <hr> <age> <kg> [m|f] walk-test VO2",
  "  mlk <year>              MLK Day (3rd Mon Jan)",
  "  memorial <year>         Memorial Day (last Mon May)",
  "  labor <year>            Labor Day (1st Mon Sep)",
  "  sunrise <date> <lat> <lon> UTC sunrise (NOAA)",
  "  sunset <date> <lat> <lon> UTC sunset (NOAA)",
  "  destpoint <la> <lo> <brng> <km> destination point",
  "  halflife <amt> <half> <t> remaining after decay",
  "  ke <m> <v>              kinetic energy (J)",
  "  pe <m> <h>              potential energy (J, g=9.81)",
  "  ohms <v> <i>            R=V/I + power",
  "  hydration <flour> <water> baker's percentage",
  "  scaler <f> <qty...>     scale recipe quantities",
  "  dotcase <text>          dot.case converter",
  "  pathcase <text>         path/case converter",
  "  sentencecase <text>     Sentence case",
  "  warcard                 draw a random playing card",
  "  craps                   pass-line craps roll",
  "  interval <n1> <n2>      semitone distance + name",
  "  dof <f> <n> <c> <d>     depth of field near/far",
  "  hexkey [n]              random hex key (def 16B)",
  "  randcolor               random hex + nearest name",
  "  gamesback <w1> <l1> <w2> <l2> MLB games behind",
  "  issn <digits>           validate 8-digit ISSN",
  "  swift <code>            validate 8/11 BIC structure",
  "  isin <code>             validate 12-char ISIN (Luhn)",
  "  semaphore <text>        flag-signal positions",
  "  runic <text>            Latin to Elder Futhark",
  "  blackjack <cards...>    hand value (A=1/11)",
  "  padovan <n>             nth Padovan number",
  "  jacobsthal <n>          nth Jacobsthal number",
  "  perrin <n>              nth Perrin number",
  "  tribonacci <n>          nth Tribonacci number",
  "  leonardo <n>            nth Leonardo number",
  "  cullen <n>              Cullen number n*2^n+1",
  "  woodall <n>             Woodall number n*2^n-1",
  "  centeredhex <n>         nth centered hexagonal number",
  "  columbus <year>         Columbus Day (2nd Mon Oct)",
  "  election <year>         US Election Day",
  "  depreciate <cost> <salv> <life> straight-line table",
  "  markup <cost> <pct>     selling price",
  "  margin <price> <cost>   margin %",
  "  bmiprime <bmi>          BMI prime (bmi/25)",
  "  whr <waist> <hip>       waist-hip ratio + band",
  "  pasta <servings>        100g + 1L + 10g salt each",
  "  rice <cups>             1.5x water + 15 min",
  "  magicnumber <w1> <l1> <w2> <l2> clinch number",
  "  pythag <rs> <ra>        expected win%",
  "  fifths <key>            key signature + relative minor",
  "  notename <midi>         MIDI 0-127 to note",
  "  ev <n> <t> [iso]        exposure value",
  "  stutter <text>          f-first stutter style",
  "  shuffledeck             shuffled 52-card deck",
  "  doors3                  single Monty Hall round",
  "  fiscal <date>           US federal FY + quarter",
  "  dewpoint <F> <rh%>      Magnus dew point",
  "  pendulum <L>            period (L meters)",
  "  projectile <v> <deg>    range + max height",
  "  doppler <vs> <f>        approaching observed Hz",
  "  dilution <c1> <v1> <v2> C2=C1V1/V2",
  "  molarity <g> <mw> <L>   mol/L",
  "  redshift <z>            recession velocity + Mpc",
  "  escapevel <planet>      escape velocity km/s",
  "  maidenhead <lat> <lon>  6-char grid square",
  "  figi <code>            validate 12-char FIGI",
  "  sedol <code>            validate 7-char SEDOL",
  "  cusip <code>            validate 9-char CUSIP",
  "  pickup                  random pickup line",
  "  excuse                  random dev excuse",
  "  useragent               random browser UA",
  "  viewport <device>       CSS viewport size",
  "  unwords <text>          English words to number",
  "  skewness <nums...>      sample skewness",
  "  kurtosis <nums...>      excess kurtosis",
  "  npv <rate%> <cfs...>    net present value (t=1..)",
  "  payback <cost> <annual> years to payback",
  "  plates <kg>             barbell plates per side",
  "  sousvide <food>         temp + time",
  "  presidents <year>       Presidents Day (3rd Mon Feb)",
  "  fathersday <year>       Father's Day (3rd Sun Jun)",
  "  mothersday <year>       Mother's Day (2nd Sun May)",
  "  dow <date>              day-of-week name",
  "  bluemoon <year>         months with 2 full moons",
  "  equinox <year>          March equinox UTC (Meeus)",
  "  qibla <lat> <lon>       bearing to Kaaba + degrees",
  "  phipow <n>              golden ratio ^n",
  "  eapprox <n>             e via series (n terms)",
  "  piapprox <n>            pi via Leibniz (n terms)",
  "  cbrt <n>                cube root",
  "  logb <base> <x>         log base-b of x",
  "  egcd <a> <b>            extended Euclid coeffs",
  "  legendre <a> <p>        Euler criterion (a|p)",
  "  dfact <n>               double factorial n!!",
  "  josephus <n> <k>        survivor (1-based)",
  "  nim <piles...>          winning move or losing",
  "  mines <w> <h> <n>       random mine map",
  "  airport <code>          IATA city lookup",
  "  airline <code>          2-letter airline name",
  "  capital <country>       capital city",
  "  dialcode <code|name>    phone code lookup",
  "  currency <code>         name + symbol",
  "  langcode <code|name>    ISO 639-1 lookup",
  "  timezone <city>         standard UTC offset",
  "  blood <type>            donor/receiver groups",
  "  planet <name>           AU distance + moons",
  "  star <name>             apparent magnitude",
  "  constellation <abbr>    full name",
  "  messier <n>             famous deep-sky object",
  "  eclipse <year>          solar eclipses that year",
  "  meteor <shower>         peak night + ZHR",
  "  amino <code>            amino acid name + class",
  "  vitamin <letter>        vitamin function",
  "  macros <kcal> <p%> <c%> <f%> gram split",
  "  swimpace <m> <secs>     pace per 100m",
  "  bikepace <km> <mins>    km/h + min/km",
  "  calburn <kg> <mins> <met> calories (METs)",
  "  protein <kg>            1.6-2.2 g/kg range",
  "  dough <flour> <hyd%>    water+salt+yeast weights",
  "  coldbrew <g>            1:8 ratio + 16h steep",
  "  tea <type>              temp + steep time",
  "  steak <doneness>        internal temp + rest",
  "  egg <style>             boiled/poached/fried time",
  "  pizza <n>               dough balls + flour + bake",
  "  cocktail <name>         classic recipe",
  "  wine <type>             serving temp",
  "  scoville <pepper>       Scoville heat units",
  "  typing <chars> <mins>   cpm + wpm (/5)",
  "  proword <word>          radio proword meaning",
  "  qcode <code>            Q-code meaning",
  "  rst <code>              RST report reading",
  "  swapcase <text>         swap letter case",
  "  adfgx <key> <text>      ADFGX encrypt",
  "  unadfgx <key> <code>    ADFGX decrypt",
  "  playfair <key> <text>   Playfair encrypt (I/J)",
  "  unplayfair <key> <code> Playfair decrypt",
  "  cribbage <c1> <c2> <c3> <c4> <cut> score hand",
  "  archery <scores...>     total + X count",
  "  stableford <par> <strokes> [hcp] points",
  "  bowling <rolls...>      10-frame score",
  "  tennis <p1> <p2>        game score / deuce",
  "  cricket <runs> <balls>  strike rate",
  "  batting <ab> <h>        batting average",
  "  qbrate <c> <a> <y> <t> <i> NFL passer rating",
  "  golfhcp <score> <rating> <slope> differential",
  "  parlay <odds...>        American-odds payout on $100",
  "  odds <american>         decimal/fractional/implied%",
  "  kelly <p> <b>           Kelly fraction %",
  "  sharpe <ret> <rf> <sd>  (ret-rf)/sd",
  "  apy <apr%> <n>          effective annual yield %",
  "  vat <price> <pct>       add VAT",
  "  commission <sales> <pct> commission amount",
  "  overtime <rate> <hrs>   1.5x over 40h",
  "  freelance <rate> <hrs> <tax%> gross + net",
  "  emfund <expenses>       3-mo + 6-mo fund",
  "  retirement <save> <rate%> <yrs> FV of savings",
  "  finumber <exp> <wr%>    FI number",
  "  snowball <bal...>       payoff order (small first)",
  "  rentcheck <rent> <price> 1% rule + GRM",
  "  caprate <noi> <price>   cap rate %",
  "  finalgrade <cur%> <w%> <target%> needed final %",
  "  honors <gpa>            Latin honors band",
  "  hindex <cites...>       h-index",
  "  packing <days>          packing list",
  "  jetlag <hrs> [east|west] shift advice",
  "  babyname                random top-10 boy+girl",
  "  duedate <date>          +280d Naegele date",
  "  period <date> <cycle>   next date +cycle days",
  "  vaccines <months>       CDC schedule bracket",
  "  lifespan <animal>       typical lifespan",
  "  dogage <years> [s|m|l]  human-equivalent years",
  "  catage <years>          human-equivalent years",
  "  chocdog <kg> <g> <dark|milk> theobromine band (ask vet)",
  "  gestation <animal>      days",
  "  plantcare <name>        water + light",
  "  gdd <tmax> <tmin> <tbase> growing degree days",
  "  companion <veg>         companion plant",
  "  compost <greens> <browns> est. finished lbs",
  "  eggs <hens>             daily + weekly dozen",
  "  honey <hives>           lbs per year (~40/hive)",
  "  syrup <taps>            quarts per season (~1/qt per tap)",
  "  mead <gal>              honey + water",
  "  jerky <lbs>             finished lbs (~1/3)",
  "  cure <lbs> <ppm>        pink-salt grams (6.25%)",
  "  quilt <w> <h> [sq]      patch count",
  "  boardfeet <l> <w> <t>   L*W*T/144 (inches)",
  "  concrete <l> <w> <d>    cubic yards + 80lb bags",
  "  paint <l> <w> [coats]   gallons @350sqft",
  "  drywall <l> <w>         4x8 sheets",
  "  tile <l> <w> <tilein>    tiles + 10% waste",
  "  fence <len> <spacing>   posts + pickets",
  "  decking <l> <w>         5.5in boards count",
  "  mulch <l> <w> <depthin> cubic yards",
  "  sod <l> <w>             pallets (450sqft)",
  "  solar <kwh>             400W panels for monthly kWh",
  "  battery <wh> <w>        runtime hours",
  "  wiregauge <amps> <feet> copper AWG suggestion",
  "  led <w>                 lumens + incandescent equiv",
  "  tiresize <width> <ratio> <rim> diameter + revs/mile",
  "  mpg <miles> <gal>       miles per gallon",
  "  evrange <kwh> <miper>   range miles",
  "  chargetime <kwh> <kw>   hours to charge",
  "  torque <lbft>           to N-m",
  "  horsepower <tq> <rpm>   hp = T*RPM/5252",
  "  gearinches <ring> <cog> <wheelin> GI + development",
  "  triathlon <sw> <bk> <rn> [t1] [t2] total h:mm",
  "  olytotal <snatch> <cj>  total",
  "  ppg <pts> <games>       points per game",
  "  bracket <teams>         single-elim games + rounds",
  "  roundrobin <teams>      round-robin games",
  "  swissrounds <players>   Swiss rounds needed",
  "  hotp <secret> <counter> RFC 4226 6-digit code",
  "  bsod                    blue screen text",
  "  segfault                Segmentation fault",
  "  nullpointer             NullPointerException",
  "  undef                   undefined is not a function",
  "  dvorak <text>           QWERTY to Dvorak",
  "  colemak <text>          QWERTY to Colemak",
  "  chess960                random Fischer back-rank",
  "  espresso <dose>         1:2 yield + 25-30s pull",
  "  cooper <meters>         VO2max estimate (12-min run)",
  "  mobius <n>              Mobius mu(n): -1/0/1",
  "  digitalroot <n>         repeated digit sum + steps",
  "  indent <n> <text>       left-pad with n spaces",
  "  orthodoxeaster <year>   Orthodox Easter (Julian computus)",
  "  mach <kmh>              Mach number at sea level",
  "  keno [n]                20/80 Keno draw",
  "  caffeine <mg> <hrs>     remaining caffeine (5h half-life)",
  "  gpa <grades...>         GPA average (A+..F)",
  "  wordle <guess> <answer> score guess: G/Y/_",
  "  themes                  list terminal color themes",
  "  theme [name|auto]       terminal colors (auto = follow UI theme)",
  "  designs                 list terminal frame designs",
  "  design [name]           terminal density/frame (cozy|compact|roomy|flat|glass|neon)",
  "  fontsize [n|+|-|reset] terminal font size (10-20, default 12)",
  "  beep                    play the completion beep (tests the bell)",
  "  !!                      repeat the last command",
  "  !<start>                 repeat the last command starting with <start>",
  "Anything else runs in the system shell (non-interactive).",
].join("\n");

// Slash-command menu: typing "/" in the prompt lists these; Tab completes,
// ↑↓ moves, Enter runs the match (or literally when nothing matches).
const SLASH_COMMANDS: { cmd: string; insert: string; desc: string }[] = [
  { cmd: "help", insert: "help", desc: "Show this help" },
  { cmd: "banner", insert: "banner", desc: "Reprint the startup banner" },
  { cmd: "pwd", insert: "pwd", desc: "Print pane working directory" },
  { cmd: "cd", insert: "cd ", desc: "Change pane directory (cd <dir>)" },
  { cmd: "add file", insert: "add file ", desc: "Create file (project-relative)" },
  { cmd: "touch", insert: "touch ", desc: "Alias of add file" },
  { cmd: "add folder", insert: "add folder ", desc: "Create folder" },
  { cmd: "mkdir", insert: "mkdir ", desc: "Alias of add folder" },
  { cmd: "rn", insert: "rn", desc: "Run robot now (default smoke suite)" },
  { cmd: "test", insert: "test ", desc: "Run robot suite(s) (alias of rn)" },
  { cmd: "tests", insert: "tests ", desc: "List tests in a suite" },
  { cmd: "suites", insert: "suites", desc: "List all .robot suite files" },
  { cmd: "runs", insert: "runs", desc: "Show recent run history" },
  { cmd: "tidy", insert: "tidy ", desc: "Format a robot file in place" },
  { cmd: "fmt", insert: "fmt ", desc: "Alias of tidy" },
  { cmd: "ver", insert: "ver", desc: "Versions (alias)" },
  { cmd: "status", insert: "status", desc: "Full git status" },
  { cmd: "diff", insert: "diff ", desc: "Full git diff, capped (diff [file])" },
  { cmd: "tail", insert: "tail ", desc: "Last lines of a file (tail <file> [n])" },
  { cmd: "wc", insert: "wc ", desc: "Line/word/char counts (wc <file>)" },
  { cmd: "b64", insert: "b64 ", desc: "Base64-encode text" },
  { cmd: "unb64", insert: "unb64 ", desc: "Decode base64 text" },
  { cmd: "token", insert: "token ", desc: "Random hex token (token [bytes])" },
  { cmd: "q", insert: "q", desc: "Close this pane" },
  { cmd: "..", insert: "cd ..", desc: "Go up one directory" },
  { cmd: "~", insert: "~", desc: "Go to project root" },
  { cmd: "stats", insert: "stats", desc: "Project stats summary" },
  { cmd: "tags", insert: "tags", desc: "Most used tags" },
  { cmd: "docs", insert: "docs", desc: "Missing documentation report" },
  { cmd: "imports", insert: "imports", desc: "List broken imports" },
  { cmd: "dupes", insert: "dupes", desc: "Find duplicate keywords" },
  { cmd: "doctor", insert: "doctor", desc: "Project health checkup" },
  { cmd: "todo", insert: "todo", desc: "List TODO / FIXME markers" },
  { cmd: "find", insert: "find ", desc: "Find files by name (find <pattern>)" },
  { cmd: "findall", insert: "findall ", desc: "Search every tab's scrollback (findall <pattern>)" },
  { cmd: "findall", insert: "findall ", desc: "Search every tab's scrollback" },
  { cmd: "grep", insert: "grep ", desc: "Search text across the project" },
  { cmd: "lint", insert: "lint ", desc: "Layer checks (whole project or one file)" },
  { cmd: "dead", insert: "dead", desc: "Find possibly-unused code" },
  { cmd: "info", insert: "info ", desc: "File details (size, modified)" },
  { cmd: "ren", insert: "ren ", desc: "Rename in place (ren <old> <new>)" },
  { cmd: "venv", insert: "venv ", desc: "Create a project venv (venv [name])" },
  { cmd: "py", insert: "py ", desc: "Quick python one-liner" },
  { cmd: "serve", insert: "serve ", desc: "Serve project over HTTP (serve [port])" },
  { cmd: "fix", insert: "fix", desc: "Auto-fix missing imports" },
  { cmd: "which", insert: "which ", desc: "Built-in or shell command?" },
  { cmd: "load", insert: "load ", desc: "Run commands from a file" },
  { cmd: "coin", insert: "coin", desc: "Flip a coin" },
  { cmd: "dice", insert: "dice ", desc: "Roll a d-sided die" },
  { cmd: "pin", insert: "pin", desc: "Random 4-digit PIN" },
  { cmd: "lorem", insert: "lorem ", desc: "Filler paragraphs" },
  { cmd: "slug", insert: "slug ", desc: "snake_case converter" },
  { cmd: "note", insert: "note ", desc: "Quick-capture a note" },
  { cmd: "notes", insert: "notes", desc: "Show recent notes" },
  { cmd: "stash", insert: "stash ", desc: "Stash changes" },
  { cmd: "pop", insert: "pop", desc: "Restore stashed changes" },
  { cmd: "undo", insert: "undo ", desc: "Discard changes (asks first)" },
  { cmd: "init", insert: "init", desc: "Init a git repo here" },
  { cmd: "pyfile", insert: "pyfile ", desc: "Run a python file" },
  { cmd: "report", insert: "report", desc: "Last run summary (pass/fail per suite)" },
  { cmd: "replace", insert: "replace ", desc: "Preview text replacement (dry run)" },
  { cmd: "pip install", insert: "pip install ", desc: "Install packages with project Python" },
  { cmd: "gen", insert: "gen ", desc: "Make a sized test file (gen <file> <size>)" },
  { cmd: "stub", insert: "stub ", desc: "Create a missing file stub" },
  { cmd: "disk", insert: "disk", desc: "Project disk usage + largest files" },
  { cmd: "sys", insert: "sys", desc: "Machine CPU / memory snapshot" },
  { cmd: "health", insert: "health", desc: "Alias of doctor" },
  { cmd: "robot", insert: "robot ", desc: "Alias of rf" },
  { cmd: "co", insert: "co ", desc: "Switch git branch (co <branch>)" },
  { cmd: "root", insert: "root", desc: "Print project root" },
  { cmd: "uuid", insert: "uuid ", desc: "Random UUID(s) (uuid [n])" },
  { cmd: "pass", insert: "pass ", desc: "Random password (pass [len] [nosym])" },
  { cmd: "mail", insert: "mail ", desc: "Random test email (mail [first] [last])" },
  { cmd: "phone", insert: "phone ", desc: "Random phone (phone [country code])" },
  { cmd: "files", insert: "files", desc: "Files by extension" },
  { cmd: "df", insert: "df", desc: "Git diff --stat" },
  { cmd: "kw", insert: "kw", desc: "Open Keyword Builder" },
  { cmd: "tc", insert: "tc", desc: "Open Test Case Builder" },
  { cmd: "pythons", insert: "pythons", desc: "List detected Python installations" },
  { cmd: "lib", insert: "lib ", desc: "List a library's keywords (lib <Name>)" },
  { cmd: "cat", insert: "cat ", desc: "Print file contents (cat <file> [lines])" },
  { cmd: "open", insert: "open ", desc: "Open a file in the editor" },
  { cmd: "rm", insert: "rm ", desc: "Delete a file or folder (asks first)" },
  { cmd: "mv", insert: "mv ", desc: "Move into a folder (mv <src> <dir>)" },
  { cmd: "cp", insert: "cp ", desc: "Copy a file (cp <src> <dst>)" },
  { cmd: "st", insert: "st", desc: "Git status (short)" },
  { cmd: "br", insert: "br", desc: "Current git branch" },
  { cmd: "lg", insert: "lg", desc: "Recent commits" },
  { cmd: "stop", insert: "stop", desc: "Stop the running command" },
  { cmd: "rf", insert: "rf", desc: "Robot Framework CLI (bare rf = versions)" },
  { cmd: "versions", insert: "versions", desc: "Python + Robot versions" },
  { cmd: "env", insert: "env", desc: "Show project root + Python environment" },
  { cmd: "ls", insert: "ls", desc: "List pane directory" },
  { cmd: "git", insert: "git", desc: "Git status" },
  { cmd: "pip list", insert: "pip list", desc: "Installed Python packages" },
  { cmd: "pip", insert: "pip ", desc: "Pip via project Python (bare pip = list)" },
  { cmd: "reveal", insert: "reveal ", desc: "Open path in file manager (default: pane dir)" },
  { cmd: "tree", insert: "tree ", desc: "Show project tree (tree [dir] [depth])" },
  { cmd: "clear", insert: "clear ", desc: "Wipe pane (clear [n] keeps n lines)" },
  { cmd: "fold", insert: "fold", desc: "Collapse all command blocks but the latest" },
  { cmd: "unfold", insert: "unfold", desc: "Expand all folded command blocks" },
  { cmd: "keys", insert: "keys", desc: "Keyboard shortcut reference" },
  { cmd: "history", insert: "history", desc: "Show saved command history (history clear wipes it)" },
  { cmd: "repeat", insert: "repeat ", desc: "Re-run a command n times (repeat <n> <cmd>)" },
  { cmd: "export", insert: "export ", desc: "Save this pane's transcript to a file" },
  { cmd: "json", insert: "json ", desc: "Pretty-print a JSON file" },
  { cmd: "copy", insert: "copy", desc: "Copy this pane's output" },
  { cmd: "cpout", insert: "cpout", desc: "Copy the last command's output" },
  { cmd: "cpcmd", insert: "cpcmd", desc: "Copy the last command text" },
  { cmd: "unclear", insert: "unclear", desc: "Restore output wiped by clear/reset" },
  { cmd: "reset", insert: "reset", desc: "Wipe pane and show the banner again" },
  { cmd: "rename", insert: "rename ", desc: "Rename this terminal tab" },
  { cmd: "pane", insert: "pane ", desc: "List panes / focus pane n" },
  { cmd: "tab", insert: "tab ", desc: "Switch terminal tab (bare tab = new)" },
  { cmd: "tag", insert: "tag ", desc: "List git tags / create one" },
  { cmd: "remote", insert: "remote", desc: "List git remotes" },
  { cmd: "new", insert: "new", desc: "New tab — or new kw / new test for builders" },
  { cmd: "split", insert: "split", desc: "Split this terminal (up to 3 panes)" },
  { cmd: "unsplit", insert: "unsplit", desc: "Collapse to one pane" },
  { cmd: "close", insert: "close", desc: "Close this pane" },
  { cmd: "jobs", insert: "jobs", desc: "List panes and what's running" },
  { cmd: "echo", insert: "echo ", desc: "Print text back (echo <text>)" },
  { cmd: "sleep", insert: "sleep ", desc: "Wait N seconds, stoppable (sleep <secs>)" },
  { cmd: "wait", insert: "wait ", desc: "Alias of sleep" },
  { cmd: "freeze", insert: "freeze", desc: "List installed packages with versions" },
  { cmd: "branches", insert: "branches", desc: "List git branches (* = current)" },
  { cmd: "commit", insert: "commit ", desc: "Commit staged changes (commit <message>)" },
  { cmd: "cheat", insert: "cheat", desc: "Quick cheat-sheet for this terminal" },
  { cmd: "doc", insert: "doc ", desc: "Show a keyword's documentation (doc <keyword>)" },
  { cmd: "var", insert: "var ", desc: "List project variables (var [filter])" },
  { cmd: "usages", insert: "usages ", desc: "Find where a keyword is used" },
  { cmd: "rerun", insert: "rerun ", desc: "Rerun last run (rerun [failed])" },
  { cmd: "kws", insert: "kws ", desc: "List keywords in a file (kws <file>)" },
  { cmd: "organize", insert: "organize ", desc: "Organize imports in a file" },
  { cmd: "renkw", insert: "renkw ", desc: "Rename keyword (renkw <old> | <new> [--apply])" },
  { cmd: "renvar", insert: "renvar ", desc: "Rename variable (renvar <old> | <new> [--apply])" },
  { cmd: "schema", insert: "schema", desc: "Execution variable schema" },
  { cmd: "config", insert: "config", desc: "Project config summary" },
  { cmd: "failed", insert: "failed", desc: "Failed tests from the last run" },
  { cmd: "logs", insert: "logs", desc: "List result/output files (logs [n])" },
  { cmd: "head", insert: "head ", desc: "First lines of a file (head <file> [lines])" },
  { cmd: "calc", insert: "calc ", desc: "Safe arithmetic (calc 2*(3+4))" },
  { cmd: "upper", insert: "upper ", desc: "UPPERCASE converter" },
  { cmd: "lower", insert: "lower ", desc: "lowercase converter" },
  { cmd: "push", insert: "push", desc: "Push to the remote" },
  { cmd: "pull", insert: "pull", desc: "Pull from the remote" },
  { cmd: "fetch", insert: "fetch", desc: "Fetch from the remote" },
  { cmd: "amend", insert: "amend ", desc: "Amend the last commit (amend [message])" },
  { cmd: "uncommit", insert: "uncommit", desc: "Undo the last commit (keeps changes)" },
  { cmd: "backup", insert: "backup ", desc: "Timestamped backup copy (backup <file>)" },
  { cmd: "date", insert: "date", desc: "Current date and time" },
  { cmd: "rand", insert: "rand ", desc: "Random integer (rand [min max])" },
  { cmd: "pick", insert: "pick ", desc: "Random choice (pick <a> <b> …)" },
  { cmd: "envs", insert: "envs", desc: "List saved env presets" },
  { cmd: "varsets", insert: "varsets", desc: "List variable sets" },
  { cmd: "procs", insert: "procs ", desc: "Top processes by CPU (procs [n])" },
  { cmd: "stage", insert: "stage ", desc: "Stage files (bare stage = all)" },
  { cmd: "unstage", insert: "unstage ", desc: "Unstage files (bare unstage = all)" },
  { cmd: "show", insert: "show ", desc: "Show a commit's diff (show <hash>)" },
  { cmd: "revert", insert: "revert ", desc: "Revert a commit (asks first)" },
  { cmd: "delbr", insert: "delbr ", desc: "Delete a git branch" },
  { cmd: "relink", insert: "relink ", desc: "Rewrite imports after a move" },
  { cmd: "get", insert: "get ", desc: "Quick HTTP GET (status + timing + body)" },
  { cmd: "len", insert: "len ", desc: "Char / word count of text" },
  { cmd: "timer", insert: "timer ", desc: "Run a command, report elapsed time" },
  { cmd: "watch", insert: "watch ", desc: "Repeat a command until stopped" },
  { cmd: "dryrun", insert: "dryrun ", desc: "Robot dry-run (default smoke suite)" },
  { cmd: "rtag", insert: "rtag ", desc: "Run suites filtered by tag" },
  { cmd: "graph", insert: "graph ", desc: "Git commit graph (graph [n])" },
  { cmd: "flog", insert: "flog ", desc: "Commit history for one file" },
  { cmd: "stashes", insert: "stashes", desc: "List stashed changes" },
  { cmd: "delstash", insert: "delstash ", desc: "Drop a stash entry (asks first)" },
  { cmd: "pushtags", insert: "pushtags", desc: "Push all local tags (asks first)" },
  { cmd: "addvar", insert: "addvar ", desc: "Append a variable to a variables file" },
  { cmd: "rmblock", insert: "rmblock ", desc: "Delete a keyword/test block (asks first)" },
  { cmd: "browser", insert: "browser", desc: "Init Browser library with project Python" },
  { cmd: "whoami", insert: "whoami", desc: "Git user name + email" },
  { cmd: "title", insert: "title ", desc: "Title Case converter" },
  { cmd: "clip", insert: "clip ", desc: "Copy text to the clipboard" },
  { cmd: "post", insert: "post ", desc: "HTTP POST with a JSON body" },
  { cmd: "apply", insert: "apply ", desc: "Apply a stash without dropping it" },
  { cmd: "restree", insert: "restree", desc: "Test tree of the last run" },
  { cmd: "cfiles", insert: "cfiles ", desc: "Files changed in a commit" },
  { cmd: "scaffold", insert: "scaffold ", desc: "New project here (scaffold <dir> [tpl])" },
  { cmd: "newwin", insert: "newwin ", desc: "Open a new window (newwin [path])" },
  { cmd: "dupe", insert: "dupe ", desc: "Duplicate a file (auto-numbered copy)" },
  { cmd: "empty", insert: "empty ", desc: "Truncate a file to empty (asks first)" },
  { cmd: "append", insert: "append ", desc: "Append a line to a file" },
  { cmd: "b64file", insert: "b64file ", desc: "Base64 of a file's contents" },
  { cmd: "color", insert: "color", desc: "Random hex color" },
  { cmd: "ip", insert: "ip", desc: "Random IPv4 address" },
  { cmd: "roll", insert: "roll ", desc: "Dice notation (roll 3d6)" },
  { cmd: "stoprun", insert: "stoprun", desc: "Stop the running robot run" },
  { cmd: "libdoc", insert: "libdoc ", desc: "Show a library keyword's doc + args" },
  { cmd: "outline", insert: "outline ", desc: "Keywords + tests + imports in a file" },
  { cmd: "staged", insert: "staged ", desc: "Staged git diff (staged [file])" },
  { cmd: "sync", insert: "sync", desc: "Pull then push" },
  { cmd: "wip", insert: "wip ", desc: "Stage all + quick commit (wip [message])" },
  { cmd: "alias", insert: "alias ", desc: "Shortcut: alias <name> <command>" },
  { cmd: "aliases", insert: "aliases", desc: "List command shortcuts" },
  { cmd: "unalias", insert: "unalias ", desc: "Remove a shortcut" },
  { cmd: "jwt", insert: "jwt ", desc: "Decode a JWT payload" },
  { cmd: "countdown", insert: "countdown ", desc: "Visible countdown (countdown <secs>)" },
  { cmd: "undoall", insert: "undoall", desc: "Discard ALL tracked changes (asks first)" },
  { cmd: "runset", insert: "runset ", desc: "Run with a saved env preset" },
  { cmd: "tpl", insert: "tpl ", desc: "Print a keyword template (tpl <layer> <name>)" },
  { cmd: "getkw", insert: "getkw ", desc: "Print a keyword's block from a file" },
  { cmd: "launch", insert: "launch ", desc: "Open with the default app (file or URL)" },
  { cmd: "urlenc", insert: "urlenc ", desc: "URL-encode text" },
  { cmd: "urldec", insert: "urldec ", desc: "Decode URL-encoded text" },
  { cmd: "tac", insert: "tac ", desc: "File lines reversed (tac <file> [lines])" },
  { cmd: "count", insert: "count ", desc: "Match counts per file" },
  { cmd: "pushd", insert: "pushd ", desc: "Push dir, jump there (popd returns)" },
  { cmd: "popd", insert: "popd", desc: "Return to the last pushed dir" },
  { cmd: "dirs", insert: "dirs", desc: "Show the directory stack" },
  { cmd: "passphrase", insert: "passphrase ", desc: "Memorable password (passphrase [n])" },
  { cmd: "ai", insert: "ai ", desc: "Ask the AI assistant (uses AI panel settings)" },
  { cmd: "set", insert: "set ", desc: "Project run setting (set <key> <value>)" },
  { cmd: "stopall", insert: "stopall", desc: "Stop every running pane" },
  { cmd: "timeout", insert: "timeout ", desc: "Run a shell command with a timeout" },
  { cmd: "retry", insert: "retry ", desc: "Retry a shell command until it passes" },
  { cmd: "trend", insert: "trend ", desc: "Pass/fail per run (trend [n])" },
  { cmd: "last", insert: "last", desc: "Last run time + result" },
  { cmd: "reload", insert: "reload", desc: "Refresh the project tree" },
  { cmd: "full", insert: "full", desc: "Run the whole Tests suite" },
  { cmd: "filetags", insert: "filetags ", desc: "Tags used in one file" },
  { cmd: "address", insert: "address", desc: "Random street address" },
  { cmd: "epoch", insert: "epoch", desc: "Current unix timestamp" },
  { cmd: "upstream", insert: "upstream", desc: "Push and set upstream for this branch" },
  { cmd: "ignore", insert: "ignore ", desc: "Append patterns to .gitignore" },
  { cmd: "readme", insert: "readme", desc: "Print the project's README" },
  { cmd: "findnote", insert: "findnote ", desc: "Search notes" },
  { cmd: "noteexport", insert: "noteexport ", desc: "Export notes to a markdown file" },
  { cmd: "define", insert: "define ", desc: "Dictionary definition" },
  { cmd: "headers", insert: "headers ", desc: "HTTP response headers" },
  { cmd: "sort", insert: "sort ", desc: "Sort items alphabetically" },
  { cmd: "uniq", insert: "uniq ", desc: "Drop duplicates (keeps order)" },
  { cmd: "join", insert: "join ", desc: "Join items with a separator" },
  { cmd: "cut", insert: "cut ", desc: "Split text on a separator" },
  { cmd: "rot13", insert: "rot13 ", desc: "ROT13 encode/decode" },
  { cmd: "tidyall", insert: "tidyall", desc: "Format all .robot files in the project" },
  { cmd: "frequent", insert: "frequent", desc: "Most-used commands from history" },
  { cmd: "shuffle", insert: "shuffle ", desc: "Randomize item order" },
  { cmd: "draw", insert: "draw ", desc: "Unique numbers (draw [n] [max])" },
  { cmd: "checksum", insert: "checksum ", desc: "FNV-1a hash of a file" },
  { cmd: "syn", insert: "syn ", desc: "Synonyms (no key needed)" },
  { cmd: "down", insert: "down ", desc: "Download a text file (down <url> <file>)" },
  { cmd: "put", insert: "put ", desc: "HTTP PUT with a JSON body" },
  { cmd: "latlon", insert: "latlon", desc: "Random coordinates" },
  { cmd: "mac", insert: "mac", desc: "Random MAC address" },
  { cmd: "todos", insert: "todos ", desc: "TODOs in one file" },
  { cmd: "clearall", insert: "clearall", desc: "Wipe output in every pane" },
  { cmd: "review", insert: "review ", desc: "Diff stat vs a branch (review [base])" },
  { cmd: "conflicts", insert: "conflicts", desc: "Files with merge conflicts" },
  { cmd: "abortmerge", insert: "abortmerge", desc: "Abort the current merge (asks first)" },
  { cmd: "releases", insert: "releases ", desc: "Tags newest-first (releases [n])" },
  { cmd: "ahead", insert: "ahead", desc: "Ahead/behind vs the upstream" },
  { cmd: "recent", insert: "recent ", desc: "Files changed in recent commits" },
  { cmd: "authors", insert: "authors", desc: "Top committers (last 200 commits)" },
  { cmd: "teams", insert: "teams ", desc: "Split names into shuffled teams" },
  { cmd: "standup", insert: "standup", desc: "Your commits since yesterday" },
  { cmd: "bridge", insert: "bridge ", desc: "Browser bridge (status|start|stop)" },
  { cmd: "cowsay", insert: "cowsay ", desc: "The cow says what you type" },
  { cmd: "fortune", insert: "fortune", desc: "A wise-ish testing proverb" },
  { cmd: "slowest", insert: "slowest ", desc: "Slowest tests in the last run" },
  { cmd: "flaky", insert: "flaky ", desc: "Tests flipping pass/fail across runs" },
  { cmd: "findtest", insert: "findtest ", desc: "Search test names across all suites" },
  { cmd: "findkw", insert: "findkw ", desc: "Search keyword names across the project" },
  { cmd: "lines", insert: "lines ", desc: "Print a line range with numbers" },
  { cmd: "errors", insert: "errors ", desc: "Lines mentioning error/fail/exception" },
  { cmd: "untracked", insert: "untracked", desc: "Files git doesn't track yet" },
  { cmd: "modified", insert: "modified", desc: "Modified files (staged vs unstaged)" },
  { cmd: "bool", insert: "bool", desc: "Random True/False (Robot style)" },
  { cmd: "kebab", insert: "kebab ", desc: "kebab-case converter" },
  { cmd: "camel", insert: "camel ", desc: "camelCase converter" },
  { cmd: "constant", insert: "constant ", desc: "CONSTANT_CASE converter" },
  { cmd: "suitetime", insert: "suitetime", desc: "Time per suite in the last run" },
  { cmd: "skipped", insert: "skipped", desc: "Skipped tests in the last run" },
  { cmd: "untagged", insert: "untagged ", desc: "Tests without tags in one file" },
  { cmd: "doccov", insert: "doccov", desc: "Documentation coverage percent" },
  { cmd: "emptydirs", insert: "emptydirs", desc: "Empty folders in the project" },
  { cmd: "loc", insert: "loc", desc: "Lines of code by file type" },
  { cmd: "squash", insert: "squash ", desc: "Squash last n commits (asks first)" },
  { cmd: "reflog", insert: "reflog", desc: "Recent HEAD movements (recovery)" },
  { cmd: "initials", insert: "initials ", desc: "Initials (John Doe → JD)" },
  { cmd: "birthdate", insert: "birthdate", desc: "Random birthdate (1950-2005)" },
  { cmd: "myip", insert: "myip", desc: "Your public IP address" },
  { cmd: "8ball", insert: "8ball ", desc: "Ask the magic 8-ball" },
  { cmd: "retest", insert: "retest ", desc: "Run one test by name" },
  { cmd: "reflaky", insert: "reflaky ", desc: "Run one test n times (flakiness check)" },
  { cmd: "jsonget", insert: "jsonget ", desc: "Extract a.b.0 from a JSON file" },
  { cmd: "broadcast", insert: "broadcast ", desc: "Run a command in every idle pane" },
  { cmd: "latency", insert: "latency ", desc: "Avg response time over n requests" },
  { cmd: "cleanbranches", insert: "cleanbranches ", desc: "Delete branches merged into base" },
  { cmd: "rep", insert: "rep ", desc: "Repeat text n times" },
  { cmd: "box", insert: "box ", desc: "Text in a box" },
  { cmd: "rps", insert: "rps ", desc: "Rock-paper-scissors vs the computer" },
  { cmd: "sample", insert: "sample ", desc: "N random lines in file order" },
  { cmd: "today", insert: "today", desc: "Today's runs at a glance" },
  { cmd: "passrate", insert: "passrate ", desc: "Pass rate over recent runs" },
  { cmd: "topfail", insert: "topfail ", desc: "Tests failing in most recent runs" },
  { cmd: "kwsize", insert: "kwsize ", desc: "Keywords by block size (longest first)" },
  { cmd: "duplines", insert: "duplines ", desc: "Most-duplicated lines in a file" },
  { cmd: "trailspace", insert: "trailspace ", desc: "Lines with trailing whitespace" },
  { cmd: "tabs", insert: "tabs ", desc: "Tab-indented lines" },
  { cmd: "archive", insert: "archive ", desc: "Git archive to a file (archive <file> [ref])" },
  { cmd: "excerpt", insert: "excerpt ", desc: "First n words (excerpt <text> [n])" },
  { cmd: "nato", insert: "nato ", desc: "NATO phonetic spelling" },
  { cmd: "roman", insert: "roman ", desc: "Integer to Roman numerals (1-3999)" },
  { cmd: "tstats", insert: "tstats", desc: "This terminal at a glance" },
  { cmd: "summarize", insert: "summarize ", desc: "AI summary of a file" },
  { cmd: "explain", insert: "explain ", desc: "AI explanation of a snippet" },
  { cmd: "testhistory", insert: "testhistory ", desc: "Pass/fail of one test across runs" },
  { cmd: "rundiff", insert: "rundiff", desc: "Newly failing vs fixed since last run" },
  { cmd: "cpkw", insert: "cpkw ", desc: "Copy a keyword block to the clipboard" },
  { cmd: "restore", insert: "restore ", desc: "Restore the newest .bak backup" },
  { cmd: "amendall", insert: "amendall", desc: "Stage all + amend (keeps message)" },
  { cmd: "branchage", insert: "branchage", desc: "Branches by last-commit date" },
  { cmd: "httpcode", insert: "httpcode ", desc: "What an HTTP status code means" },
  { cmd: "port", insert: "port ", desc: "Default port for a service" },
  { cmd: "tip", insert: "tip", desc: "Random terminal feature tip" },
  { cmd: "themes", insert: "themes", desc: "List terminal color themes" },
  { cmd: "theme", insert: "theme ", desc: "Terminal colors (theme [name|auto])" },
  { cmd: "designs", insert: "designs", desc: "List terminal frame designs" },
  { cmd: "design", insert: "design ", desc: "Terminal density/frame (design [name])" },
  { cmd: "fontsize", insert: "fontsize ", desc: "Terminal font size (fontsize [n|+|-|reset])" },
  { cmd: "beep", insert: "beep", desc: "Play the completion beep (tests the bell)" },
  { cmd: "aireview", insert: "aireview ", desc: "AI review of the diff" },
  { cmd: "commitmsg", insert: "commitmsg", desc: "AI commit message for staged changes" },
  { cmd: "otp", insert: "otp", desc: "Random 6-digit verification code" },
  { cmd: "varcheck", insert: "varcheck ", desc: "Unresolved ${VAR} references in a file" },
  { cmd: "gentest", insert: "gentest ", desc: "AI test case for a keyword" },
  { cmd: "gendoc", insert: "gendoc ", desc: "AI [Documentation] for a keyword" },
  { cmd: "exportall", insert: "exportall ", desc: "Save every pane's transcript to a folder" },
  { cmd: "exporthtml", insert: "exporthtml ", desc: "Save this pane's transcript as colored HTML" },
  { cmd: "ours", insert: "ours ", desc: "Resolve conflict with our side" },
  { cmd: "theirs", insert: "theirs ", desc: "Resolve conflict with their side" },
  { cmd: "section", insert: "section ", desc: "Print a *** Section *** block" },
  { cmd: "emptysuite", insert: "emptysuite", desc: "Suites with zero tests" },
  { cmd: "undoc", insert: "undoc ", desc: "Keywords missing [Documentation]" },
  { cmd: "eol", insert: "eol ", desc: "Line endings + BOM check" },
  { cmd: "backups", insert: "backups", desc: "List .bak backup files" },
  { cmd: "cleanbak", insert: "cleanbak", desc: "Delete all .bak files (asks first)" },
  { cmd: "lastrun", insert: "lastrun ", desc: "Latest run, optionally filtered" },
  { cmd: "totp", insert: "totp ", desc: "Current TOTP code (base32 secret)" },
  { cmd: "backupcodes", insert: "backupcodes", desc: "Eight 2FA recovery codes" },
  { cmd: "ean", insert: "ean", desc: "Random GTIN-13 barcode (valid check digit)" },
  { cmd: "bs", insert: "bs", desc: "Startup ipsum, freshly synergized" },
  { cmd: "rdap", insert: "rdap ", desc: "Domain registration data" },
  { cmd: "dns", insert: "dns ", desc: "DNS records via DNS-over-HTTPS" },
  { cmd: "geoip", insert: "geoip ", desc: "Location + ISP for an IPv4 address" },
  { cmd: "airegex", insert: "airegex ", desc: "AI writes a regular expression" },
  { cmd: "aidiag", insert: "aidiag ", desc: "AI explains a file's diagnostics" },
  { cmd: "rdel", insert: "rdel ", desc: "Delete a remote branch (asks first)" },
  { cmd: "renamebranch", insert: "renamebranch ", desc: "Rename a local branch" },
  { cmd: "filevars", insert: "filevars ", desc: "Workspace vars defined in one file" },
  { cmd: "hexdump", insert: "hexdump ", desc: "Hex + ASCII view of a file" },
  { cmd: "strings", insert: "strings ", desc: "Printable strings in a file" },
  { cmd: "pushf", insert: "pushf", desc: "Push --force-with-lease (asks first)" },
  { cmd: "cleanuntracked", insert: "cleanuntracked", desc: "Delete untracked files (preview + ask)" },
  { cmd: "releasenotes", insert: "releasenotes ", desc: "Oneline log between refs" },
  { cmd: "b32", insert: "b32 ", desc: "Base32 encode (TOTP secrets)" },
  { cmd: "b32dec", insert: "b32dec ", desc: "Base32 decode" },
  { cmd: "sha256", insert: "sha256 ", desc: "SHA-256 hex digest" },
  { cmd: "hmac", insert: "hmac ", desc: "HMAC-SHA256 hex (webhook testing)" },
  { cmd: "country", insert: "country", desc: "Random country" },
  { cmd: "handle", insert: "handle", desc: "Random @handle" },
  { cmd: "runchanged", insert: "runchanged", desc: "Run changed .robot suites" },
  { cmd: "kwdeps", insert: "kwdeps ", desc: "Keywords called by a keyword" },
  { cmd: "sections", insert: "sections ", desc: "List *** section *** headers" },
  { cmd: "fixbom", insert: "fixbom ", desc: "Strip UTF-8 BOM" },
  { cmd: "untrail", insert: "untrail ", desc: "Strip trailing whitespace" },
  { cmd: "detab", insert: "detab ", desc: "Leading tabs to spaces" },
  { cmd: "sortlines", insert: "sortlines ", desc: "Sort lines in place (asks first)" },
  { cmd: "uniqfile", insert: "uniqfile ", desc: "Drop duplicate lines (asks first)" },
  { cmd: "stashshow", insert: "stashshow ", desc: "Show a stash diff" },
  { cmd: "ulid", insert: "ulid", desc: "Time-ordered unique ID" },
  { cmd: "zipcode", insert: "zipcode", desc: "Random 5-digit ZIP" },
  { cmd: "war", insert: "war", desc: "High card wins (vs the computer)" },
  { cmd: "suitehistory", insert: "suitehistory ", desc: "Pass/fail of one suite across runs" },
  { cmd: "allgreen", insert: "allgreen", desc: "GREEN if the last run fully passed" },
  { cmd: "headings", insert: "headings ", desc: "Markdown headings with line numbers" },
  { cmd: "links", insert: "links ", desc: "URLs found in a file" },
  { cmd: "emails", insert: "emails ", desc: "Email addresses found in a file" },
  { cmd: "longestline", insert: "longestline ", desc: "Longest lines first" },
  { cmd: "mixedindent", insert: "mixedindent ", desc: "Lines mixing tabs and spaces" },
  { cmd: "cherry", insert: "cherry ", desc: "Cherry-pick a commit here" },
  { cmd: "remoteadd", insert: "remoteadd ", desc: "Add a git remote" },
  { cmd: "mkjwt", insert: "mkjwt ", desc: "Unsigned JWT (header.payload.)" },
  { cmd: "weather", insert: "weather ", desc: "One-line weather (blank = your area)" },
  { cmd: "vardup", insert: "vardup", desc: "Variables defined more than once" },
  { cmd: "kwcopy", insert: "kwcopy ", desc: "Duplicate a keyword under a new name" },
  { cmd: "tracked", insert: "tracked", desc: "Files git tracks (pairs untracked)" },
  { cmd: "bundle", insert: "bundle ", desc: "Back up the whole repo to a file" },
  { cmd: "remoteprune", insert: "remoteprune", desc: "Drop stale remote-tracking refs" },
  { cmd: "remoterename", insert: "remoterename ", desc: "Rename a git remote" },
  { cmd: "stripcomments", insert: "stripcomments ", desc: "Remove full-line # comments" },
  { cmd: "nfc", insert: "nfc ", desc: "Normalize to Unicode NFC" },
  { cmd: "secheaders", insert: "secheaders ", desc: "Security-header audit (6 checks)" },
  { cmd: "rss", insert: "rss ", desc: "Latest feed headlines" },
  { cmd: "hn", insert: "hn ", desc: "Hacker News stories by points" },
  { cmd: "so", insert: "so ", desc: "Stack Overflow answers by votes" },
  { cmd: "pypi", insert: "pypi ", desc: "PyPI version + summary" },
  { cmd: "totp-verify", insert: "totp-verify ", desc: "Check a TOTP code (±1 step)" },
  { cmd: "jwtverify", insert: "jwtverify ", desc: "Verify an HS256 JWT signature" },
  { cmd: "rpsls", insert: "rpsls ", desc: "Rock-paper-scissors-lizard-Spock" },
  { cmd: "monty", insert: "monty ", desc: "Monty Hall sim (default 1000 rounds)" },
  { cmd: "ignored", insert: "ignored", desc: "Files git ignores" },
  { cmd: "checkignore", insert: "checkignore ", desc: "Why is this file ignored?" },
  { cmd: "lsremote", insert: "lsremote", desc: "Remote refs without fetching" },
  { cmd: "pickaxe", insert: "pickaxe ", desc: "Commits that added/removed text" },
  { cmd: "linehist", insert: "linehist ", desc: "History of one line" },
  { cmd: "perfregress", insert: "perfregress ", desc: "Tests slowed since last run" },
  { cmd: "cmds", insert: "cmds", desc: "Compact index of every function" },
  { cmd: "compliment", insert: "compliment", desc: "A wholesome dev compliment" },
  { cmd: "testdiff", insert: "testdiff", desc: "Tests added/removed since last run" },
  { cmd: "kwunusedargs", insert: "kwunusedargs ", desc: "Keyword arguments never used" },
  { cmd: "kwcomplex", insert: "kwcomplex ", desc: "Keywords ranked by branch count" },
  { cmd: "envdiff", insert: "envdiff ", desc: "Diff two env presets" },
  { cmd: "cloneenv", insert: "cloneenv ", desc: "Copy an env preset" },
  { cmd: "dupfiles", insert: "dupfiles ", desc: "Files with identical content" },
  { cmd: "csv2json", insert: "csv2json ", desc: "CSV to pretty JSON" },
  { cmd: "linkcheck", insert: "linkcheck ", desc: "Verify URLs in a file" },
  { cmd: "toc", insert: "toc ", desc: "Markdown table of contents" },
  { cmd: "aigrammar", insert: "aigrammar ", desc: "AI proofread of a file" },
  { cmd: "jsonsort", insert: "jsonsort ", desc: "Sort JSON keys in place" },
  { cmd: "imgalt", insert: "imgalt ", desc: "Markdown images missing alt text" },
  { cmd: "churn", insert: "churn ", desc: "Commit count touching a file" },
  { cmd: "fileauthors", insert: "fileauthors ", desc: "Who changed a file, ranked" },
  { cmd: "lasttouch", insert: "lasttouch ", desc: "Most recent commit touching a file" },
  { cmd: "piiscan", insert: "piiscan ", desc: "Secrets & PII patterns (values hidden)" },
  { cmd: "entropy", insert: "entropy ", desc: "High-entropy lines, possible secrets" },
  { cmd: "uncamel", insert: "uncamel ", desc: "camelCase → Camel Case" },
  { cmd: "aitestsmell", insert: "aitestsmell ", desc: "AI test-smell review" },
  { cmd: "aijson", insert: "aijson ", desc: "AI writes structured JSON" },
  { cmd: "airegexexp", insert: "airegexexp ", desc: "AI explains a regex part by part" },
  { cmd: "aipr", insert: "aipr ", desc: "AI PR title + description from diff" },
  { cmd: "threatfox", insert: "threatfox ", desc: "Threat intel lookup (no key)" },
  { cmd: "subdomains", insert: "subdomains ", desc: "Cert-transparency subdomains" },
  { cmd: "fivewhys", insert: "fivewhys ", desc: "AI five-whys root-cause chain" },
  { cmd: "premortem", insert: "premortem ", desc: "AI premortem: how could this fail?" },
  { cmd: "swot", insert: "swot ", desc: "AI SWOT analysis" },
  { cmd: "acceptance", insert: "acceptance ", desc: "AI Gherkin acceptance criteria" },
  { cmd: "eliexplain", insert: "eliexplain ", desc: "AI explains like I'm five" },
  { cmd: "testgrowth", insert: "testgrowth ", desc: "Total tests per run" },
  { cmd: "passtrend", insert: "passtrend ", desc: "Pass % per run with bars" },
  { cmd: "timetogreen", insert: "timetogreen", desc: "Time since the last green run" },
  { cmd: "hotspot", insert: "hotspot ", desc: "Churn × complexity hotspot score" },
  { cmd: "owasp", insert: "owasp", desc: "OWASP Top 10 (2021) quick reference" },
  { cmd: "dmarc", insert: "dmarc ", desc: "DMARC record check" },
  { cmd: "spf", insert: "spf ", desc: "SPF record check" },
  { cmd: "filehealth", insert: "filehealth ", desc: "Lint + todos + keywords scorecard" },
  { cmd: "qualitygate", insert: "qualitygate", desc: "Project violations gate (CI verdict)" },
  { cmd: "ready", insert: "ready", desc: "Release readiness checklist" },
  { cmd: "busfactor", insert: "busfactor", desc: "Unique authors + top share" },
  { cmd: "commitcount", insert: "commitcount", desc: "Total reachable commits" },
  { cmd: "logfollow", insert: "logfollow ", desc: "History with rename tracking" },
  { cmd: "deleted", insert: "deleted", desc: "Deleted tracked files" },
  { cmd: "dupname", insert: "dupname", desc: "Same filename in different dirs" },
  { cmd: "stripmd", insert: "stripmd ", desc: "Markdown to plain text" },
  { cmd: "geohash", insert: "geohash ", desc: "Geohash encode (precision 9)" },
  { cmd: "dist", insert: "dist ", desc: "Haversine distance (km + mi)" },
  { cmd: "convert", insert: "convert ", desc: "Unit conversion" },
  { cmd: "streak", insert: "streak", desc: "Current pass/fail streak" },
  { cmd: "leven", insert: "leven ", desc: "Levenshtein edit distance" },
  { cmd: "soundex", insert: "soundex ", desc: "Phonetic code (record linkage)" },
  { cmd: "bidi", insert: "bidi ", desc: "Bidi/zero-width chars (trojan source)" },
  { cmd: "cracktime", insert: "cracktime ", desc: "Brute-force time estimate" },
  { cmd: "dnssec", insert: "dnssec ", desc: "DNSKEY presence check" },
  { cmd: "mixedcontent", insert: "mixedcontent ", desc: "http:// subresources on https pages" },
  { cmd: "fx", insert: "fx ", desc: "Live FX rates (frankfurter)" },
  { cmd: "crypto", insert: "crypto ", desc: "CoinGecko USD price" },
  { cmd: "stock", insert: "stock ", desc: "Stooq quote (close + date)" },
  { cmd: "countdownto", insert: "countdownto ", desc: "Days until (or since) a date" },
  { cmd: "tzconv", insert: "tzconv ", desc: "Convert time to another timezone" },
  { cmd: "perfbudget", insert: "perfbudget ", desc: "Fail if slowest test exceeds budget" },
  { cmd: "cxbudget", insert: "cxbudget ", desc: "Fail if any keyword exceeds n branches" },
  { cmd: "healthscore", insert: "healthscore", desc: "0-100 project health + grade" },
  { cmd: "hardurls", insert: "hardurls ", desc: "http:// strings in .robot files" },
  { cmd: "readtime", insert: "readtime ", desc: "Words + reading/speaking time" },
  { cmd: "tlsum", insert: "tlsum ", desc: "First n sentences (default 3)" },
  { cmd: "branchvv", insert: "branchvv", desc: "Branches with tracking info" },
  { cmd: "githash", insert: "githash ", desc: "Git blob hash of a file" },
  { cmd: "bundleverify", insert: "bundleverify ", desc: "Verify a git bundle" },
  { cmd: "blamelines", insert: "blamelines ", desc: "Blame lines a..b" },
  { cmd: "tagdate", insert: "tagdate ", desc: "When was this tag created?" },
  { cmd: "slowfile", insert: "slowfile ", desc: "Slowest tests in one suite" },
  { cmd: "gateall", insert: "gateall", desc: "Violations plus last run plus tree check" },
  { cmd: "mergedbranches", insert: "mergedbranches ", desc: "Branches merged into base" },
  { cmd: "unmerged", insert: "unmerged ", desc: "Branches NOT merged into base" },
  { cmd: "contains", insert: "contains ", desc: "Branches containing a commit" },
  { cmd: "lostfound", insert: "lostfound", desc: "Dangling commits, capped" },
  { cmd: "tagmsg", insert: "tagmsg ", desc: "Annotated tag message" },
  { cmd: "bundlels", insert: "bundlels ", desc: "List refs inside a bundle" },
  { cmd: "fetchdry", insert: "fetchdry", desc: "What would fetch bring in" },
  { cmd: "todobudget", insert: "todobudget ", desc: "Fail if TODOs exceed n" },
  { cmd: "repoage", insert: "repoage", desc: "Days since the first commit" },
  { cmd: "streaks", insert: "streaks", desc: "Longest green and red runs" },
  { cmd: "logall", insert: "logall ", desc: "History across all branches" },
  { cmd: "describe", insert: "describe", desc: "Version from tags (git describe)" },
  { cmd: "filetype", insert: "filetype ", desc: "Detect type from magic bytes" },
  { cmd: "milestone", insert: "milestone ", desc: "Track a release date (bare = list)" },
  { cmd: "joke", insert: "joke", desc: "A dad joke" },
  { cmd: "week", insert: "week", desc: "ISO week number" },
  { cmd: "quarter", insert: "quarter", desc: "Current quarter (Q1-Q4)" },
  { cmd: "quake", insert: "quake", desc: "Latest earthquakes (USGS)" },
  { cmd: "meteors", insert: "meteors", desc: "Major meteor shower calendar" },
  { cmd: "filebirth", insert: "filebirth ", desc: "First commit touching a file" },
  { cmd: "stale", insert: "stale ", desc: "Branches idle longer (default 90d)" },
  { cmd: "csvtable", insert: "csvtable ", desc: "CSV as an aligned table" },
  { cmd: "branchfiles", insert: "branchfiles ", desc: "Files changed on this branch" },
  { cmd: "tr", insert: "tr ", desc: "Translate (e.g. tr en|ar hello)" },
  { cmd: "jsondiff", insert: "jsondiff ", desc: "Added/removed/changed JSON keys" },
  { cmd: "csvq", insert: "csvq ", desc: "Filter CSV rows by column match" },
  { cmd: "imgcheck", insert: "imgcheck ", desc: "Report missing local images" },
  { cmd: "charfreq", insert: "charfreq ", desc: "Character frequency, top 15" },
  { cmd: "rhyme", insert: "rhyme ", desc: "Rhyming words" },
  { cmd: "antonym", insert: "antonym ", desc: "Antonyms" },
  { cmd: "timestamp", insert: "timestamp ", desc: "Parse a date to unix epoch" },
  { cmd: "datediff", insert: "datediff ", desc: "Days between two dates" },
  { cmd: "subnet", insert: "subnet ", desc: "Network, broadcast, mask, host range" },
  { cmd: "wotd", insert: "wotd", desc: "Word of the day + definition" },
  { cmd: "ascii", insert: "ascii ", desc: "ASCII table, or code of a char" },
  { cmd: "morse", insert: "morse ", desc: "Text to Morse code" },
  { cmd: "unmorse", insert: "unmorse ", desc: "Morse code to text" },
  { cmd: "sha1", insert: "sha1 ", desc: "SHA-1 hex digest" },
  { cmd: "sha512", insert: "sha512 ", desc: "SHA-512 hex digest" },
  { cmd: "hex", insert: "hex ", desc: "Text to lowercase hex" },
  { cmd: "unhex", insert: "unhex ", desc: "Hex to text" },
  { cmd: "pascal", insert: "pascal ", desc: "PascalCase converter" },
  { cmd: "csvdiff", insert: "csvdiff ", desc: "CSV rows only in one file" },
  { cmd: "mdtable", insert: "mdtable ", desc: "CSV as markdown table" },
  { cmd: "jsonmerge", insert: "jsonmerge ", desc: "Deep-merge JSON (b wins)" },
  { cmd: "uuid7", insert: "uuid7 ", desc: "Time-ordered UUIDv7" },
  { cmd: "iban", insert: "iban ", desc: "Random IBAN with valid check digits" },
  { cmd: "snake", insert: "snake ", desc: "snake_case converter" },
  { cmd: "atbash", insert: "atbash ", desc: "Atbash cipher (A-Z mirrored)" },
  { cmd: "rot47", insert: "rot47 ", desc: "ROT-47 printable-ASCII cipher" },
  { cmd: "piglatin", insert: "piglatin ", desc: "English to Pig Latin" },
  { cmd: "luhn", insert: "luhn ", desc: "Luhn checksum validate + check digit" },
  { cmd: "semver", insert: "semver ", desc: "Compare two semver versions" },
  { cmd: "cron", insert: "cron ", desc: "Validate a 5-field cron expression" },
  { cmd: "bin", insert: "bin ", desc: "Text to binary (8-bit groups)" },
  { cmd: "unbin", insert: "unbin ", desc: "Binary groups to text" },
  { cmd: "rev", insert: "rev ", desc: "Reverse characters" },
  { cmd: "leet", insert: "leet ", desc: "Text to 1337-speak" },
  { cmd: "anagram", insert: "anagram ", desc: "Check if two words are anagrams" },
  { cmd: "pangram", insert: "pangram ", desc: "Check if text has every letter a-z" },
  { cmd: "palindrome", insert: "palindrome ", desc: "Check if text reads the same backward" },
  { cmd: "isogram", insert: "isogram ", desc: "Check for repeating letters" },
  { cmd: "vowels", insert: "vowels ", desc: "Vowel / consonant / digit counts" },
  { cmd: "caesar", insert: "caesar ", desc: "Caesar shift cipher" },
  { cmd: "xor", insert: "xor ", desc: "XOR cipher, output hex" },
  { cmd: "vigenere", insert: "vigenere ", desc: "Vigenere cipher encrypt" },
  { cmd: "bmi", insert: "bmi ", desc: "Body-mass index + category" },
  { cmd: "loan", insert: "loan ", desc: "Monthly payment + total interest" },
  { cmd: "discount", insert: "discount ", desc: "Price after discount + savings" },
  { cmd: "tipcalc", insert: "tipcalc ", desc: "Tip + total, optional split" },
  { cmd: "nanoid", insert: "nanoid ", desc: "URL-safe random id" },
  { cmd: "leap", insert: "leap ", desc: "Leap year check + next leap" },
  { cmd: "daysin", insert: "daysin ", desc: "Days in month" },
  { cmd: "zodiac", insert: "zodiac ", desc: "Western zodiac sign" },
  { cmd: "bmr", insert: "bmr ", desc: "Basal metabolic rate" },
  { cmd: "factor", insert: "factor ", desc: "Prime factors of n" },
  { cmd: "gcd", insert: "gcd ", desc: "Greatest common divisor" },
  { cmd: "lcm", insert: "lcm ", desc: "Least common multiple" },
  { cmd: "prime", insert: "prime ", desc: "Primality test + next prime" },
  { cmd: "fib", insert: "fib ", desc: "Nth Fibonacci number" },
  { cmd: "fact", insert: "fact ", desc: "Factorial n!" },
  { cmd: "median", insert: "median ", desc: "Median of numbers" },
  { cmd: "mode", insert: "mode ", desc: "Most frequent number(s)" },
  { cmd: "mean", insert: "mean ", desc: "Arithmetic mean + count" },
  { cmd: "stddev", insert: "stddev ", desc: "Population std dev + mean" },
  { cmd: "variance", insert: "variance ", desc: "Population variance + mean" },
  { cmd: "percentile", insert: "percentile ", desc: "P-th percentile of numbers" },
  { cmd: "range", insert: "range ", desc: "Min, max, range" },
  { cmd: "quartiles", insert: "quartiles ", desc: "Q1, median, Q3, IQR" },
  { cmd: "compound", insert: "compound ", desc: "Compound interest future value" },
  { cmd: "roi", insert: "roi ", desc: "ROI percent + profit" },
  { cmd: "wpm", insert: "wpm ", desc: "Words-per-minute pace" },
  { cmd: "reading", insert: "reading ", desc: "Reading time at wpm" },
  { cmd: "age", insert: "age ", desc: "Age in y/m/d" },
  { cmd: "workdays", insert: "workdays ", desc: "Mon-Fri days between dates" },
  { cmd: "dnd", insert: "dnd ", desc: "Dice notation roller (1d20)" },
  { cmd: "objectid", insert: "objectid", desc: "Random Mongo ObjectId" },
  { cmd: "uuid5", insert: "uuid5 ", desc: "UUIDv5 SHA-1 (DNS default)" },
  { cmd: "isbn", insert: "isbn ", desc: "Validate ISBN-10/13" },
  { cmd: "vin", insert: "vin ", desc: "Validate VIN check digit" },
  { cmd: "contrast", insert: "contrast ", desc: "WCAG contrast ratio + AA/AAA" },
  { cmd: "syllables", insert: "syllables ", desc: "Estimated syllable count" },
  { cmd: "flesch", insert: "flesch ", desc: "Flesch reading-ease + grade" },
  { cmd: "braille", insert: "braille ", desc: "A-Z to Braille unicode" },
  { cmd: "flag", insert: "flag ", desc: "Country code to flag emoji" },
  { cmd: "bytes", insert: "bytes ", desc: "Humanize byte count" },
  { cmd: "unbytes", insert: "unbytes ", desc: "Parse size string to bytes" },
  { cmd: "codon", insert: "codon ", desc: "DNA codons to amino acids" },
  { cmd: "complement", insert: "complement ", desc: "DNA complement" },
  { cmd: "gc", insert: "gc ", desc: "GC content percent + counts" },
  { cmd: "rna", insert: "rna ", desc: "Transcribe DNA to RNA" },
  { cmd: "element", insert: "element ", desc: "Periodic table lookup" },
  { cmd: "hypot", insert: "hypot ", desc: "sqrt(a^2+b^2)" },
  { cmd: "quadratic", insert: "quadratic ", desc: "Solve ax^2+bx+c=0" },
  { cmd: "distance", insert: "distance ", desc: "Euclidean distance" },
  { cmd: "acronym", insert: "acronym ", desc: "First letters acronym" },
  { cmd: "truncate", insert: "truncate ", desc: "Cut text with ellipsis" },
  { cmd: "weeknum", insert: "weeknum ", desc: "ISO-8601 week number" },
  { cmd: "dayofyear", insert: "dayofyear ", desc: "Day number 1-366" },
  { cmd: "note2freq", insert: "note2freq ", desc: "Note to Hz (A4=440)" },
  { cmd: "freq2note", insert: "freq2note ", desc: "Nearest note + cents off" },
  { cmd: "chord", insert: "chord ", desc: "Triad notes + frequencies" },
  { cmd: "easter", insert: "easter ", desc: "Western Easter Sunday date" },
  { cmd: "friday13", insert: "friday13 ", desc: "Months with Friday the 13th" },
  { cmd: "moonphase", insert: "moonphase ", desc: "Moon age, illumination, name" },
  { cmd: "wrap", insert: "wrap ", desc: "Word-wrap to width" },
  { cmd: "center", insert: "center ", desc: "Center text in width" },
  { cmd: "percent", insert: "percent ", desc: "Percentage + share" },
  { cmd: "ratio", insert: "ratio ", desc: "Simplified a:b ratio" },
  { cmd: "imei", insert: "imei ", desc: "Validate 15-digit IMEI" },
  { cmd: "tarot", insert: "tarot", desc: "Draw a random tarot card" },
  { cmd: "tapcode", insert: "tapcode ", desc: "Text to Polybius tap code" },
  { cmd: "untapcode", insert: "untapcode ", desc: "Tap code back to text" },
  { cmd: "railfence", insert: "railfence ", desc: "Rail-fence cipher encrypt" },
  { cmd: "unrail", insert: "unrail ", desc: "Rail-fence cipher decrypt" },
  { cmd: "shade", insert: "shade ", desc: "Lighten/darken hex color" },
  { cmd: "invert", insert: "invert ", desc: "Invert a hex color" },
  { cmd: "slope", insert: "slope ", desc: "Slope + intercept" },
  { cmd: "midpoint", insert: "midpoint ", desc: "Segment midpoint" },
  { cmd: "upc", insert: "upc ", desc: "Validate 12-digit UPC-A" },
  { cmd: "elapsed", insert: "elapsed ", desc: "Humanize seconds" },
  { cmd: "bpm", insert: "bpm ", desc: "Beats per minute tempo" },
  { cmd: "stardate", insert: "stardate ", desc: "Trek-style stardate" },
  { cmd: "haversine", insert: "haversine ", desc: "Great-circle km distance" },
  { cmd: "bearing", insert: "bearing ", desc: "Initial bearing + compass" },
  { cmd: "julian", insert: "julian ", desc: "Julian Day Number" },
  { cmd: "mjd", insert: "mjd ", desc: "Modified Julian Day" },
  { cmd: "bacon", insert: "bacon ", desc: "Bacon cipher encrypt" },
  { cmd: "unbacon", insert: "unbacon ", desc: "Bacon cipher decrypt" },
  { cmd: "fnv", insert: "fnv ", desc: "FNV-1a 32-bit hex" },
  { cmd: "djb2", insert: "djb2 ", desc: "DJB2 32-bit hex" },
  { cmd: "serial", insert: "serial ", desc: "Product-key groups" },
  { cmd: "pace", insert: "pace ", desc: "Min/km running pace" },
  { cmd: "change", insert: "change ", desc: "Greedy change breakdown" },
  { cmd: "scrabble", insert: "scrabble ", desc: "Scrabble score" },
  { cmd: "water", insert: "water ", desc: "Daily water intake liters" },
  { cmd: "bedtime", insert: "bedtime ", desc: "Sleep duration + cycles" },
  { cmd: "oven", insert: "oven ", desc: "F/C convert + gas mark" },
  { cmd: "spooner", insert: "spooner ", desc: "Spoonerism (swap initials)" },
  { cmd: "affine", insert: "affine ", desc: "Affine cipher encrypt" },
  { cmd: "ordinal", insert: "ordinal ", desc: "1st/2nd/3rd + word form" },
  { cmd: "unroman", insert: "unroman ", desc: "Roman numeral to number" },
  { cmd: "payday", insert: "payday ", desc: "Last weekday of month" },
  { cmd: "lotto", insert: "lotto ", desc: "6/49 lottery quick-pick" },
  { cmd: "transpose", insert: "transpose ", desc: "Shift note by semitones" },
  { cmd: "num2words", insert: "num2words ", desc: "Number to English words" },
  { cmd: "base36", insert: "base36 ", desc: "Base-36 encode" },
  { cmd: "au", insert: "au ", desc: "Km to astronomical units" },
  { cmd: "lightyear", insert: "lightyear ", desc: "Km to light-years" },
  { cmd: "parsec", insert: "parsec ", desc: "Light-years to parsecs" },
  { cmd: "onerepmax", insert: "onerepmax ", desc: "Epley 1-rep max estimate" },
  { cmd: "ffmi", insert: "ffmi ", desc: "Fat-free mass index" },
  { cmd: "uuid6", insert: "uuid6 ", desc: "Reordered time-ordered UUID" },
  { cmd: "flip", insert: "flip ", desc: "Upside-down unicode text" },
  { cmd: "beaufort", insert: "beaufort ", desc: "Beaufort cipher" },
  { cmd: "heron", insert: "heron ", desc: "Triangle area (Heron)" },
  { cmd: "circle", insert: "circle ", desc: "Area + circumference" },
  { cmd: "advent", insert: "advent ", desc: "First Advent Sunday" },
  { cmd: "pentecost", insert: "pentecost ", desc: "Pentecost Sunday" },
  { cmd: "cups2g", insert: "cups2g ", desc: "US cups to grams" },
  { cmd: "tdee", insert: "tdee ", desc: "Daily calories by activity" },
  { cmd: "service", insert: "service ", desc: "Common TCP port lookup" },
  { cmd: "mime", insert: "mime ", desc: "MIME type for extension" },
  { cmd: "httpstatus", insert: "httpstatus ", desc: "HTTP status meaning" },
  { cmd: "collatz", insert: "collatz ", desc: "Steps to 1 + peak" },
  { cmd: "season", insert: "season ", desc: "Meteorological season" },
  { cmd: "horoscope", insert: "horoscope ", desc: "Playful daily horoscope" },
  { cmd: "ph", insert: "ph ", desc: "pH from H+ concentration" },
  { cmd: "decibel", insert: "decibel ", desc: "Power ratio in dB" },
  { cmd: "abundant", insert: "abundant ", desc: "Perfect/abundant/deficient" },
  { cmd: "harshad", insert: "harshad ", desc: "Niven divisibility test" },
  { cmd: "brew", insert: "brew ", desc: "Coffee dose to water ml" },
  { cmd: "sarcasm", insert: "sarcasm ", desc: "aLtErNaTiNg case text" },
  { cmd: "vaporwave", insert: "vaporwave ", desc: "Fullwidth aesthetic text" },
  { cmd: "catalan", insert: "catalan ", desc: "Nth Catalan number" },
  { cmd: "triangular", insert: "triangular ", desc: "Nth triangular number" },
  { cmd: "twinprime", insert: "twinprime ", desc: "Next twin-prime pair" },
  { cmd: "sound", insert: "sound ", desc: "Ms for sound to travel" },
  { cmd: "lightdist", insert: "lightdist ", desc: "Light travel distance" },
  { cmd: "adler32", insert: "adler32 ", desc: "Adler-32 hex checksum" },
  { cmd: "bingo", insert: "bingo", desc: "Draw a BINGO call" },
  { cmd: "scale", insert: "scale ", desc: "Scale notes + frequencies" },
  { cmd: "weekend", insert: "weekend ", desc: "Days until the weekend" },
  { cmd: "unitprice", insert: "unitprice ", desc: "Unit cost comparison" },
  { cmd: "bill", insert: "bill ", desc: "Total with tax + tip" },
  { cmd: "uv", insert: "uv ", desc: "UV index band + advice" },
  { cmd: "colorname", insert: "colorname ", desc: "Nearest CSS color name" },
  { cmd: "modinv", insert: "modinv ", desc: "Modular inverse" },
  { cmd: "totient", insert: "totient ", desc: "Euler phi" },
  { cmd: "hashtag", insert: "hashtag ", desc: "#CamelCase hashtag" },
  { cmd: "maskmail", insert: "maskmail ", desc: "Masked email" },
  { cmd: "birthstone", insert: "birthstone ", desc: "Birthstone of the month" },
  { cmd: "windchill", insert: "windchill ", desc: "NWS wind chill" },
  { cmd: "heatindex", insert: "heatindex ", desc: "NWS heat index" },
  { cmd: "slots", insert: "slots", desc: "Spin 3 crypto reels" },
  { cmd: "wilks", insert: "wilks ", desc: "Powerlifting coefficient score" },
  { cmd: "rule72", insert: "rule72 ", desc: "Years to double at rate%" },
  { cmd: "cagr", insert: "cagr ", desc: "Compound annual growth %" },
  { cmd: "dec2hex", insert: "dec2hex ", desc: "Decimal to hex" },
  { cmd: "hex2dec", insert: "hex2dec ", desc: "Hex to decimal" },
  { cmd: "gronsfeld", insert: "gronsfeld ", desc: "Vigenere with digit key" },
  { cmd: "amicable", insert: "amicable ", desc: "Amicable partner of n" },
  { cmd: "thanksgiving", insert: "thanksgiving ", desc: "4th Thursday of November" },
  { cmd: "blackfriday", insert: "blackfriday ", desc: "Day after Thanksgiving" },
  { cmd: "bac", insert: "bac ", desc: "Widmark BAC estimate" },
  { cmd: "trivia", insert: "trivia", desc: "Random trivia Q + answer" },
  { cmd: "partition", insert: "partition ", desc: "Integer partitions of n" },
  { cmd: "knots", insert: "knots ", desc: "Kmh to knots/mph/ms" },
  { cmd: "altitude", insert: "altitude ", desc: "ISA altitude from pressure" },
  { cmd: "sigma", insert: "sigma ", desc: "Sum of divisors" },
  { cmd: "tau", insert: "tau ", desc: "Count of divisors" },
  { cmd: "columns", insert: "columns ", desc: "Two-column layout" },
  { cmd: "goodfriday", insert: "goodfriday ", desc: "Good Friday date" },
  { cmd: "maxhr", insert: "maxhr ", desc: "Max HR + training zones" },
  { cmd: "brine", insert: "brine ", desc: "Salt grams for brine" },
  { cmd: "rune", insert: "rune", desc: "Draw an Elder Futhark rune" },
  { cmd: "scytale", insert: "scytale ", desc: "Scytale encrypt" },
  { cmd: "unscytale", insert: "unscytale ", desc: "Scytale decrypt" },
  { cmd: "squads", insert: "squads ", desc: "Shuffled round-robin squads" },
  { cmd: "smoke", insert: "smoke ", desc: "Target internal temp + rest" },
  { cmd: "couch5k", insert: "couch5k ", desc: "C25K plan for week" },
  { cmd: "shrug", insert: "shrug", desc: "ASCII shrug" },
  { cmd: "tableflip", insert: "tableflip", desc: "ASCII tableflip" },
  { cmd: "bell", insert: "bell ", desc: "Nth Bell number" },
  { cmd: "justify", insert: "justify ", desc: "Fully-justified paragraph" },
  { cmd: "richter", insert: "richter ", desc: "Energy + TNT equivalent" },
  { cmd: "keyboard", insert: "keyboard ", desc: "QWERTY right-shift cipher" },
  { cmd: "grade", insert: "grade ", desc: "Letter grade + GPA" },
  { cmd: "splitbill", insert: "splitbill ", desc: "Per-person share" },
  { cmd: "raise", insert: "raise ", desc: "New salary + monthly delta" },
  { cmd: "debt", insert: "debt ", desc: "Months to payoff + interest" },
  { cmd: "fret", insert: "fret ", desc: "Guitar note at fret + Hz" },
  { cmd: "sunny16", insert: "sunny16 ", desc: "Shutter speed at f/16" },
  { cmd: "hyperfocal", insert: "hyperfocal ", desc: "Hyperfocal distance" },
  { cmd: "windscale", insert: "windscale ", desc: "Beaufort number + description" },
  { cmd: "lucas", insert: "lucas ", desc: "Nth Lucas number" },
  { cmd: "pell", insert: "pell ", desc: "Nth Pell number" },
  { cmd: "clapback", insert: "clapback ", desc: "Clap-separated words" },
  { cmd: "cybermonday", insert: "cybermonday ", desc: "Cyber Monday date" },
  { cmd: "abv", insert: "abv ", desc: "Beer ABV from gravities" },
  { cmd: "rot5", insert: "rot5 ", desc: "Digits rotated by 5" },
  { cmd: "rot18", insert: "rot18 ", desc: "ROT-13 + ROT-5 combo" },
  { cmd: "parity", insert: "parity ", desc: "Even-parity bit" },
  { cmd: "porta", insert: "porta ", desc: "Reciprocal Porta-style cipher" },
  { cmd: "autokey", insert: "autokey ", desc: "Vigenere autokey encrypt" },
  { cmd: "base58", insert: "base58 ", desc: "Bitcoin base-58 encode" },
  { cmd: "unbase58", insert: "unbase58 ", desc: "Base-58 decode to int" },
  { cmd: "base62", insert: "base62 ", desc: "Base-62 encode" },
  { cmd: "unbase62", insert: "unbase62 ", desc: "Base-62 decode to int" },
  { cmd: "base64url", insert: "base64url ", desc: "URL-safe base64" },
  { cmd: "unbase64url", insert: "unbase64url ", desc: "Decode URL-safe base64" },
  { cmd: "ascii85", insert: "ascii85 ", desc: "Ascii85 encode" },
  { cmd: "unascii85", insert: "unascii85 ", desc: "Ascii85 decode" },
  { cmd: "crc16", insert: "crc16 ", desc: "CRC-16/CCITT hex" },
  { cmd: "crc8", insert: "crc8 ", desc: "CRC-8 hex" },
  { cmd: "fletcher16", insert: "fletcher16 ", desc: "Fletcher-16 hex" },
  { cmd: "jenkins", insert: "jenkins ", desc: "Jenkins hash hex" },
  { cmd: "sdbm", insert: "sdbm ", desc: "sdbm hash hex" },
  { cmd: "tetrahedral", insert: "tetrahedral ", desc: "Nth tetrahedral number" },
  { cmd: "pentagonal", insert: "pentagonal ", desc: "Nth pentagonal number" },
  { cmd: "hexagonal", insert: "hexagonal ", desc: "Nth hexagonal number" },
  { cmd: "harmonic", insert: "harmonic ", desc: "Nth harmonic number" },
  { cmd: "primorial", insert: "primorial ", desc: "Product of first n primes" },
  { cmd: "eulerian", insert: "eulerian ", desc: "Eulerian number A(n,m)" },
  { cmd: "stirling2", insert: "stirling2 ", desc: "Stirling 2nd kind" },
  { cmd: "motzkin", insert: "motzkin ", desc: "Nth Motzkin number" },
  { cmd: "derange", insert: "derange ", desc: "Subfactorial" },
  { cmd: "recaman", insert: "recaman ", desc: "Nth Recaman term" },
  { cmd: "golomb", insert: "golomb ", desc: "Nth Golomb term" },
  { cmd: "lucky", insert: "lucky ", desc: "Nth lucky number" },
  { cmd: "lookandsay", insert: "lookandsay ", desc: "Look-and-say term" },
  { cmd: "pasctri", insert: "pasctri ", desc: "Pascal triangle rows" },
  { cmd: "magicsquare", insert: "magicsquare ", desc: "Odd magic square" },
  { cmd: "aliquot", insert: "aliquot ", desc: "Sum of proper divisors" },
  { cmd: "radical", insert: "radical ", desc: "Squarefree kernel" },
  { cmd: "carmichael", insert: "carmichael ", desc: "Korselt test" },
  { cmd: "fermat", insert: "fermat ", desc: "Fermat number" },
  { cmd: "mersenne", insert: "mersenne ", desc: "2^n-1 + primality" },
  { cmd: "emirp", insert: "emirp ", desc: "Emirp test" },
  { cmd: "moran", insert: "moran ", desc: "Moran test" },
  { cmd: "smith", insert: "smith ", desc: "Smith number test" },
  { cmd: "armstrong", insert: "armstrong ", desc: "Narcissistic test" },
  { cmd: "happy", insert: "happy ", desc: "Happy number test" },
  { cmd: "kaprekar", insert: "kaprekar ", desc: "6174 routine" },
  { cmd: "evil", insert: "evil ", desc: "Evil vs odious" },
  { cmd: "gray", insert: "gray ", desc: "Gray code" },
  { cmd: "ungray", insert: "ungray ", desc: "Gray decode" },
  { cmd: "twoscomp", insert: "twoscomp ", desc: "Two's complement value" },
  { cmd: "bcd", insert: "bcd ", desc: "Binary-coded decimal" },
  { cmd: "gmean", insert: "gmean ", desc: "Geometric mean" },
  { cmd: "hmean", insert: "hmean ", desc: "Harmonic mean" },
  { cmd: "midrange", insert: "midrange ", desc: "(min+max)/2" },
  { cmd: "zscore", insert: "zscore ", desc: "Standard score" },
  { cmd: "pv", insert: "pv ", desc: "Present value" },
  { cmd: "annuity", insert: "annuity ", desc: "Future value of annuity" },
  { cmd: "inflation", insert: "inflation ", desc: "Future cost" },
  { cmd: "hourly", insert: "hourly ", desc: "Salary to $/hour" },
  { cmd: "bodyfat", insert: "bodyfat ", desc: "Navy body-fat %" },
  { cmd: "rockport", insert: "rockport ", desc: "Walk-test VO2max" },
  { cmd: "mlk", insert: "mlk ", desc: "MLK Day" },
  { cmd: "memorial", insert: "memorial ", desc: "Memorial Day" },
  { cmd: "labor", insert: "labor ", desc: "Labor Day" },
  { cmd: "sunrise", insert: "sunrise ", desc: "UTC sunrise" },
  { cmd: "sunset", insert: "sunset ", desc: "UTC sunset" },
  { cmd: "destpoint", insert: "destpoint ", desc: "Destination point" },
  { cmd: "halflife", insert: "halflife ", desc: "Remaining after decay" },
  { cmd: "ke", insert: "ke ", desc: "Kinetic energy" },
  { cmd: "pe", insert: "pe ", desc: "Potential energy" },
  { cmd: "ohms", insert: "ohms ", desc: "R and power" },
  { cmd: "hydration", insert: "hydration ", desc: "Baker's percentage" },
  { cmd: "scaler", insert: "scaler ", desc: "Scale recipe quantities" },
  { cmd: "dotcase", insert: "dotcase ", desc: "dot.case converter" },
  { cmd: "pathcase", insert: "pathcase ", desc: "path/case converter" },
  { cmd: "sentencecase", insert: "sentencecase ", desc: "Sentence case" },
  { cmd: "warcard", insert: "warcard", desc: "Draw a playing card" },
  { cmd: "craps", insert: "craps", desc: "Pass-line craps roll" },
  { cmd: "interval", insert: "interval ", desc: "Semitone distance + name" },
  { cmd: "dof", insert: "dof ", desc: "Depth of field" },
  { cmd: "hexkey", insert: "hexkey ", desc: "Random hex key" },
  { cmd: "randcolor", insert: "randcolor", desc: "Random color + name" },
  { cmd: "gamesback", insert: "gamesback ", desc: "MLB games behind" },
  { cmd: "issn", insert: "issn ", desc: "Validate ISSN" },
  { cmd: "swift", insert: "swift ", desc: "Validate BIC structure" },
  { cmd: "isin", insert: "isin ", desc: "Validate ISIN" },
  { cmd: "semaphore", insert: "semaphore ", desc: "Flag-signal positions" },
  { cmd: "runic", insert: "runic ", desc: "Latin to runes" },
  { cmd: "blackjack", insert: "blackjack ", desc: "Blackjack hand value" },
  { cmd: "padovan", insert: "padovan ", desc: "Nth Padovan number" },
  { cmd: "jacobsthal", insert: "jacobsthal ", desc: "Nth Jacobsthal number" },
  { cmd: "perrin", insert: "perrin ", desc: "Nth Perrin number" },
  { cmd: "tribonacci", insert: "tribonacci ", desc: "Nth Tribonacci number" },
  { cmd: "leonardo", insert: "leonardo ", desc: "Nth Leonardo number" },
  { cmd: "cullen", insert: "cullen ", desc: "Cullen number" },
  { cmd: "woodall", insert: "woodall ", desc: "Woodall number" },
  { cmd: "centeredhex", insert: "centeredhex ", desc: "Centered hexagonal" },
  { cmd: "columbus", insert: "columbus ", desc: "Columbus Day" },
  { cmd: "election", insert: "election ", desc: "US Election Day" },
  { cmd: "depreciate", insert: "depreciate ", desc: "Straight-line table" },
  { cmd: "markup", insert: "markup ", desc: "Selling price" },
  { cmd: "margin", insert: "margin ", desc: "Margin percent" },
  { cmd: "bmiprime", insert: "bmiprime ", desc: "BMI prime" },
  { cmd: "whr", insert: "whr ", desc: "Waist-hip ratio" },
  { cmd: "pasta", insert: "pasta ", desc: "Pasta per serving" },
  { cmd: "rice", insert: "rice ", desc: "Rice water + time" },
  { cmd: "magicnumber", insert: "magicnumber ", desc: "Clinch number" },
  { cmd: "pythag", insert: "pythag ", desc: "Expected win%" },
  { cmd: "fifths", insert: "fifths ", desc: "Key signature" },
  { cmd: "notename", insert: "notename ", desc: "MIDI to note" },
  { cmd: "ev", insert: "ev ", desc: "Exposure value" },
  { cmd: "stutter", insert: "stutter ", desc: "Stutter style" },
  { cmd: "shuffledeck", insert: "shuffledeck", desc: "Shuffled 52-card deck" },
  { cmd: "doors3", insert: "doors3", desc: "Single Monty Hall round" },
  { cmd: "fiscal", insert: "fiscal ", desc: "US federal FY + quarter" },
  { cmd: "dewpoint", insert: "dewpoint ", desc: "Magnus dew point" },
  { cmd: "pendulum", insert: "pendulum ", desc: "Pendulum period" },
  { cmd: "projectile", insert: "projectile ", desc: "Range + max height" },
  { cmd: "doppler", insert: "doppler ", desc: "Approaching observed Hz" },
  { cmd: "dilution", insert: "dilution ", desc: "C2=C1V1/V2" },
  { cmd: "molarity", insert: "molarity ", desc: "Mol per liter" },
  { cmd: "redshift", insert: "redshift ", desc: "Recession velocity" },
  { cmd: "escapevel", insert: "escapevel ", desc: "Escape velocity" },
  { cmd: "maidenhead", insert: "maidenhead ", desc: "Grid square" },
  { cmd: "figi", insert: "figi ", desc: "Validate FIGI" },
  { cmd: "sedol", insert: "sedol ", desc: "Validate SEDOL" },
  { cmd: "cusip", insert: "cusip ", desc: "Validate CUSIP" },
  { cmd: "pickup", insert: "pickup", desc: "Random pickup line" },
  { cmd: "excuse", insert: "excuse", desc: "Random dev excuse" },
  { cmd: "useragent", insert: "useragent", desc: "Random browser UA" },
  { cmd: "viewport", insert: "viewport ", desc: "CSS viewport size" },
  { cmd: "unwords", insert: "unwords ", desc: "Words to number" },
  { cmd: "skewness", insert: "skewness ", desc: "Sample skewness" },
  { cmd: "kurtosis", insert: "kurtosis ", desc: "Excess kurtosis" },
  { cmd: "npv", insert: "npv ", desc: "Net present value" },
  { cmd: "payback", insert: "payback ", desc: "Years to payback" },
  { cmd: "plates", insert: "plates ", desc: "Barbell plates per side" },
  { cmd: "sousvide", insert: "sousvide ", desc: "Sous-vide temp + time" },
  { cmd: "presidents", insert: "presidents ", desc: "Presidents Day" },
  { cmd: "fathersday", insert: "fathersday ", desc: "Father's Day" },
  { cmd: "mothersday", insert: "mothersday ", desc: "Mother's Day" },
  { cmd: "dow", insert: "dow ", desc: "Day-of-week name" },
  { cmd: "bluemoon", insert: "bluemoon ", desc: "Months with 2 full moons" },
  { cmd: "equinox", insert: "equinox ", desc: "March equinox UTC" },
  { cmd: "qibla", insert: "qibla ", desc: "Bearing to Kaaba" },
  { cmd: "phipow", insert: "phipow ", desc: "Golden ratio power" },
  { cmd: "eapprox", insert: "eapprox ", desc: "e via series" },
  { cmd: "piapprox", insert: "piapprox ", desc: "Pi via Leibniz" },
  { cmd: "cbrt", insert: "cbrt ", desc: "Cube root" },
  { cmd: "logb", insert: "logb ", desc: "Log base-b" },
  { cmd: "egcd", insert: "egcd ", desc: "Extended Euclid" },
  { cmd: "legendre", insert: "legendre ", desc: "Euler criterion" },
  { cmd: "dfact", insert: "dfact ", desc: "Double factorial" },
  { cmd: "josephus", insert: "josephus ", desc: "Josephus survivor" },
  { cmd: "nim", insert: "nim ", desc: "Nim winning move" },
  { cmd: "mines", insert: "mines ", desc: "Random mine map" },
  { cmd: "airport", insert: "airport ", desc: "IATA city lookup" },
  { cmd: "airline", insert: "airline ", desc: "Airline name" },
  { cmd: "capital", insert: "capital ", desc: "Capital city" },
  { cmd: "dialcode", insert: "dialcode ", desc: "Phone code lookup" },
  { cmd: "currency", insert: "currency ", desc: "Currency name + symbol" },
  { cmd: "langcode", insert: "langcode ", desc: "ISO 639-1 lookup" },
  { cmd: "timezone", insert: "timezone ", desc: "UTC offset" },
  { cmd: "blood", insert: "blood ", desc: "Donor/receiver groups" },
  { cmd: "planet", insert: "planet ", desc: "AU + moons" },
  { cmd: "star", insert: "star ", desc: "Apparent magnitude" },
  { cmd: "constellation", insert: "constellation ", desc: "Constellation name" },
  { cmd: "messier", insert: "messier ", desc: "Deep-sky object" },
  { cmd: "eclipse", insert: "eclipse ", desc: "Solar eclipses by year" },
  { cmd: "meteor", insert: "meteor ", desc: "Shower peak + ZHR" },
  { cmd: "amino", insert: "amino ", desc: "Amino acid + class" },
  { cmd: "vitamin", insert: "vitamin ", desc: "Vitamin function" },
  { cmd: "macros", insert: "macros ", desc: "Macro gram split" },
  { cmd: "swimpace", insert: "swimpace ", desc: "Pace per 100m" },
  { cmd: "bikepace", insert: "bikepace ", desc: "Km/h + min/km" },
  { cmd: "calburn", insert: "calburn ", desc: "Calories via METs" },
  { cmd: "protein", insert: "protein ", desc: "Protein range g" },
  { cmd: "dough", insert: "dough ", desc: "Dough weights" },
  { cmd: "coldbrew", insert: "coldbrew ", desc: "Cold brew ratio" },
  { cmd: "tea", insert: "tea ", desc: "Tea temp + time" },
  { cmd: "steak", insert: "steak ", desc: "Steak temp + rest" },
  { cmd: "egg", insert: "egg ", desc: "Egg cook time" },
  { cmd: "pizza", insert: "pizza ", desc: "Pizza dough + bake" },
  { cmd: "cocktail", insert: "cocktail ", desc: "Cocktail recipe" },
  { cmd: "wine", insert: "wine ", desc: "Wine serving temp" },
  { cmd: "scoville", insert: "scoville ", desc: "Scoville heat units" },
  { cmd: "typing", insert: "typing ", desc: "Cpm + wpm" },
  { cmd: "proword", insert: "proword ", desc: "Proword meaning" },
  { cmd: "qcode", insert: "qcode ", desc: "Q-code meaning" },
  { cmd: "rst", insert: "rst ", desc: "RST reading" },
  { cmd: "swapcase", insert: "swapcase ", desc: "Swap letter case" },
  { cmd: "adfgx", insert: "adfgx ", desc: "ADFGX encrypt" },
  { cmd: "unadfgx", insert: "unadfgx ", desc: "ADFGX decrypt" },
  { cmd: "playfair", insert: "playfair ", desc: "Playfair encrypt" },
  { cmd: "unplayfair", insert: "unplayfair ", desc: "Playfair decrypt" },
  { cmd: "cribbage", insert: "cribbage ", desc: "Score cribbage hand" },
  { cmd: "archery", insert: "archery ", desc: "Total + X count" },
  { cmd: "stableford", insert: "stableford ", desc: "Stableford points" },
  { cmd: "bowling", insert: "bowling ", desc: "10-frame score" },
  { cmd: "tennis", insert: "tennis ", desc: "Game score" },
  { cmd: "cricket", insert: "cricket ", desc: "Strike rate" },
  { cmd: "batting", insert: "batting ", desc: "Batting average" },
  { cmd: "qbrate", insert: "qbrate ", desc: "NFL passer rating" },
  { cmd: "golfhcp", insert: "golfhcp ", desc: "Handicap differential" },
  { cmd: "parlay", insert: "parlay ", desc: "Parlay payout on $100" },
  { cmd: "odds", insert: "odds ", desc: "Odds conversions" },
  { cmd: "kelly", insert: "kelly ", desc: "Kelly fraction" },
  { cmd: "sharpe", insert: "sharpe ", desc: "Sharpe ratio" },
  { cmd: "apy", insert: "apy ", desc: "Effective annual yield" },
  { cmd: "vat", insert: "vat ", desc: "Add VAT" },
  { cmd: "commission", insert: "commission ", desc: "Commission amount" },
  { cmd: "overtime", insert: "overtime ", desc: "Overtime pay" },
  { cmd: "freelance", insert: "freelance ", desc: "Gross + net" },
  { cmd: "emfund", insert: "emfund ", desc: "Emergency fund" },
  { cmd: "retirement", insert: "retirement ", desc: "FV of savings" },
  { cmd: "finumber", insert: "finumber ", desc: "FI number" },
  { cmd: "snowball", insert: "snowball ", desc: "Payoff order" },
  { cmd: "rentcheck", insert: "rentcheck ", desc: "1% rule + GRM" },
  { cmd: "caprate", insert: "caprate ", desc: "Cap rate" },
  { cmd: "finalgrade", insert: "finalgrade ", desc: "Needed final %" },
  { cmd: "honors", insert: "honors ", desc: "Latin honors" },
  { cmd: "hindex", insert: "hindex ", desc: "h-index" },
  { cmd: "packing", insert: "packing ", desc: "Packing list" },
  { cmd: "jetlag", insert: "jetlag ", desc: "Jet lag advice" },
  { cmd: "babyname", insert: "babyname", desc: "Random baby names" },
  { cmd: "duedate", insert: "duedate ", desc: "Naegele due date" },
  { cmd: "period", insert: "period ", desc: "Next cycle date" },
  { cmd: "vaccines", insert: "vaccines ", desc: "Vaccine schedule" },
  { cmd: "lifespan", insert: "lifespan ", desc: "Typical lifespan" },
  { cmd: "dogage", insert: "dogage ", desc: "Dog years" },
  { cmd: "catage", insert: "catage ", desc: "Cat years" },
  { cmd: "chocdog", insert: "chocdog ", desc: "Chocolate risk band" },
  { cmd: "gestation", insert: "gestation ", desc: "Gestation days" },
  { cmd: "plantcare", insert: "plantcare ", desc: "Water + light" },
  { cmd: "gdd", insert: "gdd ", desc: "Growing degree days" },
  { cmd: "companion", insert: "companion ", desc: "Companion plant" },
  { cmd: "compost", insert: "compost ", desc: "Finished compost est" },
  { cmd: "eggs", insert: "eggs ", desc: "Eggs from hens" },
  { cmd: "honey", insert: "honey ", desc: "Honey per year" },
  { cmd: "syrup", insert: "syrup ", desc: "Maple quarts" },
  { cmd: "mead", insert: "mead ", desc: "Mead honey + water" },
  { cmd: "jerky", insert: "jerky ", desc: "Jerky yield" },
  { cmd: "cure", insert: "cure ", desc: "Curing salt grams" },
  { cmd: "quilt", insert: "quilt ", desc: "Patch count" },
  { cmd: "boardfeet", insert: "boardfeet ", desc: "Board feet" },
  { cmd: "concrete", insert: "concrete ", desc: "Yards + bags" },
  { cmd: "paint", insert: "paint ", desc: "Gallons needed" },
  { cmd: "drywall", insert: "drywall ", desc: "4x8 sheets" },
  { cmd: "tile", insert: "tile ", desc: "Tiles + waste" },
  { cmd: "fence", insert: "fence ", desc: "Posts + pickets" },
  { cmd: "decking", insert: "decking ", desc: "Deck boards" },
  { cmd: "mulch", insert: "mulch ", desc: "Cubic yards" },
  { cmd: "sod", insert: "sod ", desc: "Sod pallets" },
  { cmd: "solar", insert: "solar ", desc: "Panels needed" },
  { cmd: "battery", insert: "battery ", desc: "Runtime hours" },
  { cmd: "wiregauge", insert: "wiregauge ", desc: "Copper AWG" },
  { cmd: "led", insert: "led ", desc: "Lumens + equiv" },
  { cmd: "tiresize", insert: "tiresize ", desc: "Diameter + revs/mile" },
  { cmd: "mpg", insert: "mpg ", desc: "Miles per gallon" },
  { cmd: "evrange", insert: "evrange ", desc: "EV range miles" },
  { cmd: "chargetime", insert: "chargetime ", desc: "Charge hours" },
  { cmd: "torque", insert: "torque ", desc: "lb-ft to N-m" },
  { cmd: "horsepower", insert: "horsepower ", desc: "HP from torque" },
  { cmd: "gearinches", insert: "gearinches ", desc: "Gear inches" },
  { cmd: "triathlon", insert: "triathlon ", desc: "Total h:mm" },
  { cmd: "olytotal", insert: "olytotal ", desc: "Snatch + C&J" },
  { cmd: "ppg", insert: "ppg ", desc: "Points per game" },
  { cmd: "bracket", insert: "bracket ", desc: "Elim games + rounds" },
  { cmd: "roundrobin", insert: "roundrobin ", desc: "Round-robin games" },
  { cmd: "swissrounds", insert: "swissrounds ", desc: "Swiss rounds" },
  { cmd: "hotp", insert: "hotp ", desc: "RFC 4226 code" },
  { cmd: "bsod", insert: "bsod", desc: "Blue screen text" },
  { cmd: "segfault", insert: "segfault", desc: "Segfault joke" },
  { cmd: "nullpointer", insert: "nullpointer", desc: "NPE joke" },
  { cmd: "undef", insert: "undef", desc: "Undefined joke" },
  { cmd: "dvorak", insert: "dvorak ", desc: "QWERTY to Dvorak" },
  { cmd: "colemak", insert: "colemak ", desc: "QWERTY to Colemak" },
  { cmd: "chess960", insert: "chess960", desc: "Random Fischer back-rank" },
  { cmd: "espresso", insert: "espresso ", desc: "1:2 yield + pull time" },
  { cmd: "cooper", insert: "cooper ", desc: "VO2max estimate" },
  { cmd: "mobius", insert: "mobius ", desc: "Mobius mu(n)" },
  { cmd: "digitalroot", insert: "digitalroot ", desc: "Repeated digit sum" },
  { cmd: "indent", insert: "indent ", desc: "Left-pad with spaces" },
  { cmd: "orthodoxeaster", insert: "orthodoxeaster ", desc: "Orthodox Easter date" },
  { cmd: "mach", insert: "mach ", desc: "Mach number at sea level" },
  { cmd: "keno", insert: "keno ", desc: "20/80 Keno draw" },
  { cmd: "caffeine", insert: "caffeine ", desc: "Remaining caffeine" },
  { cmd: "gpa", insert: "gpa ", desc: "GPA average" },
  { cmd: "wordle", insert: "wordle ", desc: "Score Wordle guess" },
  { cmd: "!!", insert: "!!", desc: "Repeat the last command" },
];

// Longest-name-first so multi-word commands ("add file") win over prefixes.
const SLASH_BY_LEN = [...SLASH_COMMANDS].sort((a, b) => b.cmd.length - a.cmd.length);

const HIST_KEY = "easyrf.termhist.v1";
const HIST_CAP = 50;
// Saved terminal sessions per project (tab names + pane cwds + capped output
// so tabs survive reloads). Busy flags are never restored.
const TERM_KEY = "easyrf.terminals.v1";
const TERM_LINE_CAP = 200;
const MAX_TERMS = 12;
const MAX_PANES = 3;

// One-click actions for the toolbar. Each runs as if typed in the focused pane
// (tracked + stoppable like any other command).
const QUICK_FNS = [
  { label: "versions", title: "python + robot versions", cmd: "python3 --version && python3 -m robot --version", Icon: Info },
  { label: "ls", title: "list pane directory", cmd: "ls -la", Icon: List },
  { label: "git", title: "git status", cmd: "git status", Icon: GitBranch },
  { label: "pip list", title: "installed python packages", cmd: "pip list", Icon: Package },
];

type PaneState = { id: string; lines: string[]; cmd: string; busy: boolean; cwd: string; runId: string | null; find?: string; lastCode?: number | null; lastMs?: number | null; flashKey?: number | null; flashFail?: boolean; startedAt?: number | null; runningCmd?: string | null; echoes?: number[]; cleared?: string[]; lastRun?: string | null; openBlocks?: number[] };
type TermState = { id: string; name: string; panes: PaneState[]; unread?: boolean };

// Strip ANSI color/motion codes so tool output (pytest, robot, ls --color)
// stays readable in the plain <pre> log.
function stripAnsi(s: string): string {
  return s
    .replace(/\x1b\][^\x07]*(?:\x07|\x1b\\)/g, "")
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
}

// Minimal fetch-based HTTP helper for terminal network builtins.
// Same shape the terminal builtins expect: status / status_text / elapsed_ms
// / size / headers / body. Throws on bad input or network failure.
type HttpResp = { status: number; status_text: string; elapsed_ms: number; size: number; headers: { name: string; value: string }[]; body: string };
async function httpSend(
  method: string,
  url: string,
  headers: [string, string][],
  query: [string, string][],
  body: string | undefined,
  timeoutSecs: number
): Promise<HttpResp> {
  const m = method.trim().toUpperCase();
  if (!m) throw new Error("HTTP method is required");
  let full = (url ?? "").trim();
  const qs = (query ?? [])
    .filter(([k]) => k.trim())
    .map(([k, v]) => `${encodeURIComponent(k.trim())}=${encodeURIComponent(v ?? "")}`);
  if (qs.length) full += (full.includes("?") ? "&" : "?") + qs.join("&");
  if (!(full.startsWith("http://") || full.startsWith("https://"))) {
    throw new Error("URL must start with http:// or https://");
  }
  const timeout = Math.max(1, Math.min(300, timeoutSecs || 30));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout * 1000);
  const t0 = Date.now();
  try {
    const init: RequestInit = { method: m, signal: ctrl.signal };
    const hs = (headers ?? []).filter(([k]) => k.trim());
    if (hs.length) init.headers = Object.fromEntries(hs.map(([k, v]) => [k.trim(), v ?? ""]));
    if (body) init.body = body;
    const res = await fetch(full, init);
    const text = await res.text().catch(() => "");
    const harr = [...res.headers.entries()].map(([name, value]) => ({ name, value }));
    const elapsed = Date.now() - t0;
    return {
      status: res.status,
      status_text: res.statusText || String(res.status),
      elapsed_ms: elapsed,
      size: new TextEncoder().encode(text).length,
      headers: harr,
      body: text,
    };
  } catch (e: any) {
    if (e?.name === "AbortError") throw new Error(`request timed out after ${timeout}s: ${full}`);
    throw new Error(String(e?.message ?? e ?? "request failed"));
  } finally {
    clearTimeout(timer);
  }
}

// Short prompt label for a pane dir: "" -> "~", else "~/rel" (front-trimmed).
function shortCwd(cwd: string): string {
  if (!cwd) return "~";
  const s = `~/${cwd}`;
  return s.length > 26 ? "…/" + s.slice(-25) : s;
}

// Human duration for the auto timing pill (850ms / 1.2s).
function fmtMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "";
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}

/** Timing pill tone: slow commands (>30s red, >5s amber). */
function msTone(ms: number): string {
  if (ms > 30000) return " slow";
  if (ms > 5000) return " med";
  return "";
}

// Resolve a `cd` target against the pane dir. Absolute (`/x`) and `~` mean
// project-relative; anything escaping the project root is rejected.
function resolveCd(cwd: string, target: string): { ok: boolean; rel: string; err: string } {
  const t = target.trim();
  if (!t || t === "~" || t === "/") return { ok: true, rel: "", err: "" };
  const base = t.startsWith("/") || t.startsWith("~/") ? [] : cwd.split("/").filter(Boolean);
  const segs = [...base];
  for (const s of t.replace(/^~\//, "").split("/")) {
    if (!s || s === ".") continue;
    if (s === "..") {
      if (!segs.length) return { ok: false, rel: cwd, err: "already at project root" };
      segs.pop();
    } else if (/^[\w.\- +@]+$/.test(s)) {
      segs.push(s);
    } else {
      return { ok: false, rel: cwd, err: `bad path segment: ${s}` };
    }
  }
  return { ok: true, rel: segs.join("/"), err: "" };
}

function loadHist(root: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    const list = all[root];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, HIST_CAP) : [];
  } catch {
    return [];
  }
}

function storeHist(root: string, hist: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    (all as Record<string, string[]>)[root] = hist.slice(0, HIST_CAP);
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

type SavedTerm = { name: string; panes: { cwd: string; lines: string[]; cmd?: string }[] };

function scrollCap(): number {
  try {
    const n = (loadSettings() as any)?.terminal?.scrollback;
    if (typeof n === "number" && Number.isFinite(n)) return Math.min(2000, Math.max(100, Math.round(n)));
  } catch { /* ignore */ }
  return 500;
}

function loadTerms(root: string): { terms: SavedTerm[]; activeIdx: number } {
  // Draft persistence (keepDraft): restore unsubmitted prompt input.
  // Read the toggle straight from settings — this runs outside React state.
  let keepDraft = true;
  try {
    keepDraft = (JSON.parse(localStorage.getItem("easyrf.settings.v1") ?? "{}") as any)?.terminal?.keepDraft !== false;
  } catch { /* ignore */ }
  try {
    const all = JSON.parse(localStorage.getItem(TERM_KEY) ?? "{}") as Record<string, unknown>;
    const entry = all[root] as { terms?: SavedTerm[]; activeIdx?: number } | undefined;
    if (!entry || !Array.isArray(entry.terms)) return { terms: [], activeIdx: 0 };
    const terms = entry.terms
      .filter((t) => t && typeof t.name === "string" && Array.isArray(t.panes) && t.panes.length > 0)
      .slice(0, MAX_TERMS)
      .map((t) => ({
        name: t.name.slice(0, 40) || "term",
        panes: t.panes.slice(0, MAX_PANES).map((p) => ({
          cwd: typeof p.cwd === "string" ? p.cwd : "",
          lines: Array.isArray(p.lines) ? p.lines.filter((x): x is string => typeof x === "string").slice(-scrollCap()) : [],
          cmd: keepDraft && typeof (p as any).cmd === "string" ? ((p as any).cmd as string).slice(0, 2000) : "",
        })),
      }));
    if (!terms.length) return { terms: [], activeIdx: 0 };
    const idx = typeof entry.activeIdx === "number" ? Math.min(Math.max(0, entry.activeIdx), terms.length - 1) : 0;
    return { terms, activeIdx: idx };
  } catch {
    return { terms: [], activeIdx: 0 };
  }
}

function storeTerms(root: string, terms: TermState[], activeId: string) {
  let keepDraft = true;
  try {
    keepDraft = (JSON.parse(localStorage.getItem("easyrf.settings.v1") ?? "{}") as any)?.terminal?.keepDraft !== false;
  } catch { /* ignore */ }
  try {
    const all = JSON.parse(localStorage.getItem(TERM_KEY) ?? "{}") as Record<string, unknown>;
    const idx = Math.max(0, terms.findIndex((x) => x.id === activeId));
    (all as Record<string, unknown>)[root] = {
      activeIdx: idx,
      terms: terms.slice(0, MAX_TERMS).map((t) => ({
        name: t.name,
        panes: t.panes.slice(0, MAX_PANES).map((p) => ({
          cwd: p.cwd,
          lines: p.lines.slice(-scrollCap()),
          ...(keepDraft && p.cmd ? { cmd: p.cmd.slice(0, 2000) } : {}),
        })),
      })),
    };
    localStorage.setItem(TERM_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

const ALIAS_KEY = "easyrf.termalias.v1";

function loadAliases(): Record<string, string> {
  try {
    const all = JSON.parse(localStorage.getItem(ALIAS_KEY) ?? "{}") as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(all)) {
      if (typeof v === "string" && v.trim()) out[k.toLowerCase()] = v.trim();
    }
    return out;
  } catch {
    return {};
  }
}

function storeAliases(aliases: Record<string, string>) {
  try {
    localStorage.setItem(ALIAS_KEY, JSON.stringify(aliases));
  } catch { /* ignore */ }
}

const MILESTONE_KEY = "easyrf.termmstones.v1";

function loadMilestones(root: string): { date: string; name: string }[] {
  try {
    const all = JSON.parse(localStorage.getItem(MILESTONE_KEY) ?? "{}") as Record<string, unknown>;
    const list = all[root];
    if (!Array.isArray(list)) return [];
    return list
      .filter((x): x is { date: string; name: string } => typeof x === "object" && x !== null && typeof (x as any).date === "string" && typeof (x as any).name === "string")
      .slice(0, 50);
  } catch {
    return [];
  }
}

function storeMilestones(root: string, items: { date: string; name: string }[]) {
  try {
    const all = JSON.parse(localStorage.getItem(MILESTONE_KEY) ?? "{}") as Record<string, unknown>;
    (all as Record<string, { date: string; name: string }[]>)[root] = items.slice(0, 50);
    localStorage.setItem(MILESTONE_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

let seq = 0;
const nextId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

// TOTP/HOTP core shared by `totp` and `totp-verify`. Throws on bad input
// or when WebCrypto is unavailable.
function base32ToBytes(clean: string): Uint8Array<ArrayBuffer> {
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of clean.replace(/=+$/, "")) {
    const v = ALPHA.indexOf(c);
    if (v < 0) throw new Error("invalid base32");
    bits += v.toString(2).padStart(5, "0");
  }
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return bytes;
}

async function hotpCode(keyBytes: Uint8Array<ArrayBuffer>, counter: number): Promise<string> {
  if (!crypto.subtle) throw new Error("WebCrypto unavailable");
  const ctr = new ArrayBuffer(8);
  new DataView(ctr).setBigUint64(0, BigInt(counter));
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, ctr));
  const off = sig[sig.length - 1] & 0x0f;
  const code = ((sig[off] & 0x7f) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
  return String(code % 1000000).padStart(6, "0");
}

// Short completion beep (opt-in bellDone). Lazily created on first use;
// resume() covers autoplay policies — failures simply stay silent.
let bellCtx: AudioContext | null = null;
function bellDone(failed = false) {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    bellCtx ??= new AC();
    if (bellCtx.state === "suspended") void bellCtx.resume();
    const tone = (freq: number, at: number, dur: number) => {
      const t = bellCtx!.currentTime + at;
      const o = bellCtx!.createOscillator();
      const g = bellCtx!.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(bellCtx!.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    if (failed) {
      // Two-tone descending error signal.
      tone(440, 0, 0.22);
      tone(330, 0.2, 0.3);
    } else {
      tone(880, 0, 0.25);
    }
  } catch { /* audio unavailable — stay silent */ }
}

// Word-wise caret motion for Alt+Left/Right and Alt+B/F (readline M-b/M-f).
function wordJump(text: string, pos: number, dir: 1 | -1): number {
  const n = text.length;
  let i = Math.max(0, Math.min(pos, n));
  if (dir < 0) {
    while (i > 0 && /\s/.test(text[i - 1])) i--;
    while (i > 0 && !/\s/.test(text[i - 1])) i--;
  } else {
    while (i < n && /\s/.test(text[i])) i++;
    while (i < n && !/\s/.test(text[i])) i++;
  }
  return i;
}

// Shared kill ring for Ctrl+K cut / Ctrl+Y yank (opt-in emacsKeys).
let killRing = "";

// Last seen scrollHeight per scroll container. Shared across panes because
// panes share one scrolling ancestor (.term-panes), so growth from any pane
// must count toward the follow decision.
const lastScrollerHeight = new WeakMap<HTMLElement, number>();

function bannerLines(projectRoot: string, env: string): string[] {
  const name = projectRoot.split("/").filter(Boolean).pop() ?? projectRoot;
  const shortRoot = projectRoot.length > 45 ? "\u2026" + projectRoot.slice(-44) : projectRoot;
  const date = new Date().toLocaleString();
  const W = 62;
  const row = (k: string, v: string) => `| ${(k + " : " + v).slice(0, W - 4).padEnd(W - 4)} |`;
  const bar = "+" + "-".repeat(W - 2) + "+";
  return [
    " _____                 ______ _____",
    "| ____|__ _ ___ _   _ |  _ \\|  ___|",
    "|  _| / _` / __| | | || |_) | |_",
    "| |__| (_| \\__ \\ |_| ||  _ <|  _|",
    "|_____\\__,_|___/\\__,_||_| \\_\\_|",
    "",
    bar,
    row("Project", name),
    row("Root", shortRoot),
    row("Env", env),
    row("Date", date),
    bar,
    "Type `help` for built-ins \u00b7 `rn` to run the smoke suite \u00b7 `split` for panes.",
  ];
}

async function fetchEnv(): Promise<string> {
  try {
    const p = await api.detectPython();
    let rf = "not installed";
    try {
      const v = await api.robotVersion(p.python);
      rf = v.split("(")[0].trim() || v;
    } catch { /* robot missing — keep placeholder */ }
    return `${p.python} · ${rf}`;
  } catch {
    return "python not found";
  }
}

function PaneView({ pane, cwdLabel, cwdFull, bare, promptChar, gitBranch, gitDirty, gitAhead, gitBehind, exitCode, hist, tfeat, onOpenFile, onOpenUrl, onFind, lightBg, onToggleFold, onFontStep, onTabComplete, onCyclePane, onEof, zoomed, canZoom, onZoom, onFocusPane, onCmd, onSubmit, onSubmitRaw, onNav, onClear, onStop, canStop, onCopy, copied, onClose, canClose, placeholder }: {
  pane: PaneState;
  cwdLabel: string;
  cwdFull: string;
  /** When true the header lives in the merged tab strip — render body only. */
  bare?: boolean;
  /** Prompt glyph from the active terminal design (cozy "$", neon "➜", …). */
  promptChar?: string;
  /** Repo branch for the rich prompt (hidden when not a repo). */
  gitBranch?: string | null;
  gitDirty?: boolean;
  gitAhead?: number;
  gitBehind?: number;
  /** Last shell exit code (chip shown only when non-zero). */
  exitCode?: number | null;
  /** Full command history (for Ctrl+R reverse search). */
  hist: string[];
  /** Feature toggles — every enhancement below is gated by one of these. */
  tfeat: TerminalSettings;
  onOpenFile: (relPath: string, lineNo?: number) => void;
  onOpenUrl: (url: string) => void;
  onFind: (v: string) => void;
  lightBg: boolean;
  onToggleFold: (idx: number) => void;
  onFontStep: (d: 1 | -1 | "reset") => void;
  onTabComplete: () => void;
  onCyclePane: (d: 1 | -1) => void;
  onEof: () => void;
  zoomed?: boolean;
  canZoom?: boolean;
  onZoom?: () => void;
  onFocusPane: () => void;
  onCmd: (v: string) => void;
  onSubmit: () => void;
  onSubmitRaw: (cmd: string) => void;
  onNav: (dir: 1 | -1) => void;
  onClear: () => void;
  onStop: () => void;
  canStop: boolean;
  onCopy: () => void;
  copied: boolean;
  onClose: () => void;
  canClose: boolean;
  placeholder: string;
}) {
  const { t } = useT();
  const preRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const [slashIdx, setSlashIdx] = useState(0);
  const [slashFocus, setSlashFocus] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findIdx, setFindIdx] = useState(0);
  const [findCase, setFindCase] = useState(false);
  const [findWord, setFindWord] = useState(false);
  const [findRegexOn, setFindRegexOn] = useState(false);
  const [copiedCwd, setCopiedCwd] = useState(false);
  const copyCwd = (full: string) => {
    if (!full) return;
    try {
      void navigator.clipboard.writeText(full);
    } catch {
      void copyFallback(full);
    }
    setCopiedCwd(true);
    setTimeout(() => setCopiedCwd(false), 1200);
  };
  // Slow-command finish flash: brief glow, then back to normal.
  const [flashOn, setFlashOn] = useState(false);
  useEffect(() => {
    if (pane.flashKey == null) return;
    setFlashOn(true);
    const id = setTimeout(() => setFlashOn(false), 1300);
    return () => clearTimeout(id);
  }, [pane.flashKey]);
  // Ghost completion (fish-style): newest history entry starting with the
  // current input. ghostKick hides it until the input changes (Esc).
  const [ghostKick, setGhostKick] = useState<string | null>(null);
  const ghostText = useMemo(() => {
    if (!tfeat.ghostText || pane.busy) return "";
    const cur = pane.cmd;
    if (!cur.trim() || ghostKick === cur) return "";
    const hit = hist.find((h) => h !== cur && h.startsWith(cur));
    return hit ? hit.slice(cur.length) : "";
  }, [pane.cmd, pane.busy, hist, ghostKick, tfeat.ghostText]);
  const ghost = ghostText;
  // Scroll-follow pill: visible when output grew while scrolled up.
  const [atBottom, setAtBottom] = useState(true);
  const [pinnedLen, setPinnedLen] = useState(() => pane.lines.length);
  // Sticky echo header: which command's output the viewport is inside.
  const [viewEcho, setViewEcho] = useState<{ idx: number; text: string } | null>(null);
  useEffect(() => {
    const pre = preRef.current;
    if (!pre || !pane.lines.length) return;
    let scroller: HTMLElement | null = pre;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
    if (!scroller) return;
    const onScroll = () => {
      const gap = scroller!.scrollHeight - scroller!.scrollTop - scroller!.clientHeight;
      setAtBottom(gap <= 48);
      if (!tfeat.stickEcho) return;
      const stop = scroller!.getBoundingClientRect().top;
      const els = pre.querySelectorAll<HTMLElement>("[data-echo]");
      let curEl: HTMLElement | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top < stop + 8) curEl = el;
        else break;
      }
      setViewEcho((prev) => {
        if (!curEl) return prev === null ? prev : null;
        const idx = Number(curEl.dataset.echo);
        if (prev && prev.idx === idx) return prev;
        return { idx, text: (curEl.textContent ?? "").trim().slice(0, 100) };
      });
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller!.removeEventListener("scroll", onScroll);
  }, [pane.lines.length > 0, tfeat.stickEcho]);
  useEffect(() => {
    if (atBottom) setPinnedLen(pane.lines.length);
  }, [atBottom, pane.lines.length]);
  const jumpBottom = () => {
    const pre = preRef.current;
    if (!pre) return;
    let scroller: HTMLElement | null = pre;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
    if (!scroller) return;
    scroller.scrollTop = scroller.scrollHeight;
    setAtBottom(true);
    setPinnedLen(pane.lines.length);
  };
  // Ctrl+R reverse history search (bash-style): histOrig restores the
  // prompt on Esc; matches apply live into the prompt on accept.
  const histInputRef = useRef<HTMLInputElement | null>(null);
  const [histOpen, setHistOpen] = useState(false);
  const [histQ, setHistQ] = useState("");
  const [histMatch, setHistMatch] = useState(0);
  const histOrig = useRef("");
  // Alt+. yank cycling: repeated Alt+. walks older history entries.
  // Any manual edit breaks the cycle (divergence check on apply).
  const yankRef = useRef<{ cmd: string; idx: number } | null>(null);
  const histMatches = useMemo(() => {
    const q = histQ.trim().toLowerCase();
    if (!q) return [];
    return hist.filter((h) => h.toLowerCase().includes(q));
  }, [hist, histQ]);
  const histCur = histMatches.length
    ? histMatches[((histMatch % histMatches.length) + histMatches.length) % histMatches.length]
    : undefined;
  useEffect(() => {
    if (!histOpen || histCur === undefined || histCur === pane.cmd) return;
    onCmd(histCur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [histOpen, histCur]);
  const findQ = (tfeat.findBar && findOpen ? (pane.find ?? "") : "").trim();
  const [filterOn, setFilterOn] = useState(false);
  const [copiedFind, setCopiedFind] = useState(false);
  // Right-click menu on output (opt-in ctxMenu): position + selected text
  // snapshot taken at open time (the click itself would collapse it).
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; sel: string } | null>(null);
  // Jump to the first failure line when a command fails (opt-in jumpToError).
  useEffect(() => {
    if (!tfeat.jumpToError || pane.flashKey == null || !pane.flashFail) return;
    const pre = preRef.current;
    if (!pre) return;
    const hit = [...pre.querySelectorAll<HTMLElement>(".term-line")].find((el) =>
      /FAIL|FAILED|ERROR|✗/.test(el.textContent ?? ""),
    );
    hit?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pane.flashKey]);
  // Jump-to-error target computed on the fly in the scroller below.
  // Folded command blocks (foldOld): echo idx → open. Latest block always open.
  // (Lives on the pane so `fold`/`unfold` commands can control it too.)
  const openBlocks = useMemo(() => new Set(pane.openBlocks ?? []), [pane.openBlocks]);
  type RichItem = { ln: string; idx: number; folded?: { cmd: string; count: number } };
  // Rich transcript: ANSI colors + links + find highlights.
  // Two passes — count matches first so the "current" mark can clamp.
  // compactOutput collapses runs of 3+ blank lines; filter mode shows
  // only matching lines (funnel button in the find bar).
  const { nodes: richNodes, matchCount } = useMemo(() => {
    const q = findQ;
    let items: RichItem[] = pane.lines.slice(-tfeat.scrollback).map((ln, k, arr) => ({ ln, idx: pane.lines.length - arr.length + k }));
    if (tfeat.compactOutput) {
      const out: RichItem[] = [];
      let blanks = 0;
      let firstBlank = -1;
      const flushBlanks = () => {
        if (blanks >= 3) {
          out.push({ ln: "", idx: firstBlank }, { ln: `⋯ ${blanks - 1} blank lines`, idx: firstBlank });
        } else {
          for (let b = 0; b < blanks; b++) out.push({ ln: "", idx: firstBlank + b });
        }
        blanks = 0;
        firstBlank = -1;
      };
      for (const it of items) {
        if (stripAnsiOutput(it.ln).trim() === "") {
          if (firstBlank < 0) firstBlank = it.idx;
          blanks++;
        } else {
          flushBlanks();
          out.push(it);
        }
      }
      flushBlanks();
      items = out;
    }
    if (tfeat.dedupLines) {
      const out: RichItem[] = [];
      let run: RichItem[] = [];
      const flushRun = () => {
        if (run.length >= 3) {
          out.push(run[0], { ln: `↺ ×${run.length} repeated`, idx: run[0].idx });
        } else {
          out.push(...run);
        }
        run = [];
      };
      for (const it of items) {
        const key = stripAnsiOutput(it.ln);
        if (key.trim() !== "" && run.length && stripAnsiOutput(run[run.length - 1].ln) === key) {
          run.push(it);
        } else {
          flushRun();
          run = [it];
        }
      }
      flushRun();
      items = out;
    }
    const echoSet = new Set((pane.echoes ?? []).filter((i) => Number.isInteger(i) && (i as number) >= 0));
    const orderedEchoes = [...echoSet].filter((i) => i >= 0 && i < pane.lines.length).sort((a, b) => a - b);
    const latestEcho = orderedEchoes.length ? orderedEchoes[orderedEchoes.length - 1] : -1;
    if (tfeat.foldOld && orderedEchoes.length > 1) {
      // Group lines into command blocks; collapse every block but the
      // latest (unless the user expanded it). Banner lines (no echo yet)
      // always stay visible.
      const blockOf = (idx: number) => {
        let b = -1;
        for (const e of orderedEchoes) {
          if (e <= idx) b = e;
          else break;
        }
        return b;
      };
      const out: RichItem[] = [];
      let cur: RichItem[] = [];
      let curBlock = -2;
      const flushBlock = () => {
        if (!cur.length) return;
        const matchesFind = !!q && cur.some((it) => countFindMatches(stripAnsiOutput(it.ln), q, findCase, findWord, findRegexOn && tfeat.findRegex) > 0);
        const blockFailed = tfeat.expandErrors && cur.some((it) => /(FAIL|FAILED|ERROR|✗)/.test(stripAnsiOutput(it.ln)));
        if (curBlock >= 0 && curBlock !== latestEcho && !openBlocks.has(curBlock) && !matchesFind && !blockFailed) {
          const echoLn = pane.lines[curBlock] ?? "";
          const cmd = stripAnsiOutput(echoLn).replace(/^\[[\d:]+\] /, "").trim().slice(0, 80) || "$";
          out.push({ ln: "", idx: curBlock, folded: { cmd, count: cur.length } });
        } else {
          out.push(...cur);
        }
        cur = [];
      };
      for (const it of items) {
        const b = blockOf(it.idx);
        if (b !== curBlock && cur.length) flushBlock();
        curBlock = b;
        cur.push(it);
      }
      flushBlock();
      items = out;
    }
    if (tfeat.filterOutput && filterOn && q) {
      items = items.filter((it) => countFindMatches(stripAnsiOutput(it.ln), q, findCase, findWord, findRegexOn && tfeat.findRegex) > 0);
    }
    let total = 0;
    if (q) {
      for (const it of items) total += countFindMatches(stripAnsiOutput(it.ln), q, findCase, findWord, findRegexOn && tfeat.findRegex);
    }
    const counter = { n: 0 };
    const cur = total ? ((findIdx % total) + total) % total : -1;
    return {
      matchCount: total,
      nodes: items.map((it, i) => (
        <div className="term-line" key={i} data-echo={echoSet.has(it.idx) && !it.folded ? it.idx : undefined}>
          {it.folded ? (
            <button
              className="term-fold"
              onClick={() => onToggleFold(it.idx)}
              title="Show this command's output"
              aria-expanded={false}
            >
              <span className="term-fold-cmd">{it.folded.cmd}</span>
              <span className="term-fold-n">{it.folded.count} lines</span>
            </button>
          ) : (
            renderTerminalLine(it.ln, i, { onOpenFile, onOpenUrl, find: q || undefined, findCase, findWord, findRegex: findRegexOn && tfeat.findRegex, lightBg, counter, current: cur, links: tfeat.links, ansi: tfeat.ansiColors, bareLinks: tfeat.links && tfeat.linksBare, linksUrls: tfeat.links && tfeat.linksUrls })
          )}
        </div>
      )),
    };
  }, [pane.lines, pane.echoes, findQ, findCase, findWord, findRegexOn, findIdx, filterOn, openBlocks, onOpenFile, onOpenUrl, tfeat.links, tfeat.ansiColors, tfeat.linksBare, tfeat.linksUrls, tfeat.compactOutput, tfeat.dedupLines, tfeat.foldOld, tfeat.expandErrors, tfeat.filterOutput, tfeat.scrollback, tfeat.findRegex, tfeat.ansiContrast, lightBg]);
  const curPos = matchCount ? (((findIdx % matchCount) + matchCount) % matchCount) + 1 : 0;
  const latestEchoIdx = (() => {
    const es = (pane.echoes ?? []).filter((i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < pane.lines.length);
    return es.length ? Math.max(...es) : -1;
  })();
  const stepFind = (d: 1 | -1) =>
    setFindIdx((v) => (matchCount ? (v + d + matchCount) % matchCount : 0));
  // Alt+PgUp/PgDn: jump between command echoes (opt-in). Positions are
  // measured against the scroller viewport so nested layouts just work.
  const jumpEcho = (d: 1 | -1) => {
    const pre = preRef.current;
    if (!pre) return;
    let scroller: HTMLElement | null = pre;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
    if (!scroller) return;
    const top = scroller.getBoundingClientRect().top;
    const els = [...pre.querySelectorAll<HTMLElement>("[data-echo]")];
    if (!els.length) return;
    let target: HTMLElement | null = null;
    if (d < 0) {
      for (const el of els) {
        if (el.getBoundingClientRect().top < top + 8) target = el;
        else break;
      }
      target ??= els[0];
    } else {
      for (const el of els) {
        if (el.getBoundingClientRect().top > top + 8) {
          target = el;
          break;
        }
      }
      target ??= els[els.length - 1];
    }
    target?.scrollIntoView({ block: "start" });
  };
  // Jump the current find hit into view (never yanks on new output —
  // only query / navigation changes scroll).
  useEffect(() => {
    if (!tfeat.findBar || !findOpen || !findQ) return;
    preRef.current?.querySelector('[data-fcur="1"]')?.scrollIntoView({ block: "nearest" });
  }, [tfeat.findBar, findOpen, findQ, findIdx]);
  // Sticky-bottom follow for new output. The <pre> itself grows unboundedly
  // with content (its pane has no height cap), so the element that really
  // scrolls is the nearest overflowing ancestor — usually the shared
  // .term-panes container. Follow only while the user is at (or near) the
  // bottom, so scrolled-up history never gets yanked away. Runs in a layout
  // effect so the adjustment lands before paint (no flicker).
  useLayoutEffect(() => {
    const pre = preRef.current;
    if (!pre) return;
    let scroller: HTMLElement | null = pre;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
    if (!scroller) return;
    const prev = lastScrollerHeight.get(scroller) ?? scroller.scrollHeight;
    const gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    const grew = Math.max(0, scroller.scrollHeight - prev);
    lastScrollerHeight.set(scroller, scroller.scrollHeight);
    if (gap <= grew + 48) scroller.scrollTop = scroller.scrollHeight;
  }, [pane.lines]);
  // Slash menu: visible while the input starts with "/" and is focused.
  const slashQ = pane.cmd.startsWith("/") && !pane.busy ? pane.cmd.slice(1).split(" ")[0].toLowerCase() : null;
  const slashItems = useMemo(
    () => (slashQ === null ? [] : SLASH_COMMANDS.filter((c) => c.cmd.startsWith(slashQ) || c.desc.toLowerCase().includes(slashQ))),
    [slashQ]
  );
  const slashOpen = slashQ !== null && slashFocus && slashItems.length > 0;
  useEffect(() => { setSlashIdx(0); }, [pane.cmd]);
  const slashPick = (insert: string) => {
    onCmd(insert);
    setSlashIdx(0);
  };
  return (
    <div
      className={`term-pane${pane.busy ? " busy" : ""}${flashOn ? (pane.flashFail ? " flash-fail" : " flash-done") : ""}${zoomed ? " zoomed-one" : ""}${tfeat.failBorder && !pane.busy && pane.lastCode != null && pane.lastCode !== 0 ? " failed" : ""}`}
      onMouseDown={(e) => {
        // Click-to-focus (opt-in): clicking output focuses the prompt.
        // Never steals clicks meant for inputs, buttons, links or selects.
        if (!tfeat.clickFocus) return;
        if ((e.target as HTMLElement).closest("input, button, select, textarea")) return;
        inputRef.current?.focus();
      }}
    >
      {!bare && (
      <div className="term-pane-head">
        <span className={`term-dot${pane.busy ? " busy" : ""}`} aria-hidden />
        <Folder size={12} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
        <span
          className={`term-cwd${tfeat.copyCwd ? " clickable" : ""}`}
          title={tfeat.copyCwd ? `${cwdFull} — click to copy` : cwdFull}
          onClick={tfeat.copyCwd ? () => copyCwd(cwdFull) : undefined}
        >{copiedCwd ? <Check size={12} aria-hidden /> : null}{cwdLabel}</span>
        {tfeat.runningCmd && pane.busy && pane.runningCmd && (
          <span className="term-cmd" title={pane.runningCmd}>{pane.runningCmd.slice(0, 48)}</span>
        )}
        {!!pane.lines.length && (
          <span className="term-lines muted" title={t("terminal.lines", { n: pane.lines.length })}>{pane.lines.length}</span>
        )}
        {pane.lastMs != null && (
          <span className={`term-lines${msTone(pane.lastMs)}`} title={`last command took ${fmtMs(pane.lastMs)}`}>{fmtMs(pane.lastMs)}</span>
        )}
        <span style={{ flex: 1 }} />
        {pane.busy && (
          <span className="term-running" title={pane.startedAt != null && tfeat.liveElapsed ? `running ${Math.max(0, Math.round((Date.now() - pane.startedAt) / 1000))}s` : undefined}>
            <LoaderCircle size={12} aria-hidden className="spin" />
            {t("terminal.running")}
            {tfeat.liveElapsed && pane.startedAt != null && ` ${Math.max(0, Math.round((Date.now() - pane.startedAt) / 1000))}s`}
          </span>
        )}
        <button className="icon-btn sm" onClick={onCopy} title={t("terminal.copy")}>
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
        </button>
        <button className="icon-btn sm" onClick={onClear} title={t("terminal.clear")}><Eraser size={13} aria-hidden /></button>
        {canStop && <button className="icon-btn sm danger" onClick={onStop} title={t("terminal.stop")}><Square size={12} aria-hidden /></button>}
        {tfeat.paneZoom && canZoom && onZoom && (
          <button className="icon-btn sm" onClick={onZoom} title={zoomed ? (t("terminal.unzoom") as string) : (t("terminal.zoom") as string)}>
            {zoomed ? <Minimize2 size={13} aria-hidden /> : <Maximize2 size={13} aria-hidden />}
          </button>
        )}
        {canClose && <button className="icon-btn sm" onClick={onClose} title={t("terminal.closePane")}><X size={13} aria-hidden /></button>}
      </div>
      )}
      {pane.lines.length ? (
        <div
          className={`log term-out term-rich${tfeat.wordWrap ? "" : " nowrap"}${tfeat.lineNumbers ? " numbered" : ""}`}
          ref={preRef}
          onMouseUp={() => {
            // Auto-copy text selections (opt-in). Clicks (collapsed
            // selections) and selections outside this pane are ignored.
            if (!tfeat.copyOnSelect) return;
            try {
              const sel = window.getSelection();
              if (!sel || sel.isCollapsed || !preRef.current) return;
              const txt = sel.toString();
              if (!txt.trim()) return;
              if (!preRef.current.contains(sel.anchorNode) && !preRef.current.contains(sel.focusNode)) return;
              void navigator.clipboard.writeText(txt);
            } catch { /* clipboard unavailable — ignore */ }
          }}
          onContextMenu={(e) => {
            // Native menu stays unless the custom one is enabled.
            if (!tfeat.ctxMenu) return;
            e.preventDefault();
            const sel = window.getSelection()?.toString() ?? "";
            setCtxMenu({
              x: Math.min(e.clientX, window.innerWidth - 230),
              y: Math.min(e.clientY, window.innerHeight - 170),
              sel,
            });
          }}
        >
          {tfeat.stickEcho && viewEcho && !atBottom && viewEcho.idx !== latestEchoIdx && (
            <div className="term-stickwrap" aria-hidden={false}>
              <button
                className="term-stick"
                title="Jump to this command"
                onClick={() => {
                  preRef.current?.querySelector(`[data-echo="${viewEcho.idx}"]`)?.scrollIntoView({ block: "start" });
                }}
              >
                <span className="term-stick-txt">{viewEcho.text || "$"}</span>
              </button>
            </div>
          )}
          {richNodes}
        </div>
      ) : (
        <div className="term-empty">{t("terminal.emptyOut")}</div>
      )}
      {ctxMenu && (
        <>
          <div
            className="term-ctxveil"
            onClick={() => setCtxMenu(null)}
            onContextMenu={(e) => { e.preventDefault(); setCtxMenu(null); }}
          />
          <div className="term-ctxmenu" role="menu" style={{ left: ctxMenu.x, top: ctxMenu.y }}>
            <button
              disabled={!ctxMenu.sel.trim()}
              onClick={() => { try { void navigator.clipboard.writeText(ctxMenu.sel); } catch { /* ignore */ } setCtxMenu(null); }}
            ><Copy size={13} aria-hidden /> Copy selection</button>
            <button onClick={() => { onCopy(); setCtxMenu(null); }}><Copy size={13} aria-hidden /> Copy all output</button>
            <button onClick={() => { setCtxMenu(null); setFindOpen(true); setFindIdx(0); requestAnimationFrame(() => findInputRef.current?.focus()); }}><Search size={13} aria-hidden /> Find in output</button>
            <button onClick={() => { setCtxMenu(null); onClear(); }}><Eraser size={13} aria-hidden /> Clear pane</button>
          </div>
        </>
      )}
      {slashOpen && (
        <div className="term-slash" role="listbox" aria-label="Terminal commands">
          {slashItems.map((c, i) => (
            <div
              key={c.cmd}
              role="option"
              aria-selected={i === slashIdx}
              ref={i === slashIdx ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className={`term-slash-item${i === slashIdx ? " active" : ""}`}
              onMouseDown={(e) => { e.preventDefault(); slashPick(c.insert); }}
            >
              <span className="term-slash-cmd">/{c.cmd}</span>
              <span className="term-slash-desc">{c.desc}</span>
            </div>
          ))}
          <div className="term-slash-foot">↑↓ navigate · Tab fill · Enter runs the pick · Esc dismiss</div>
        </div>
      )}
      {tfeat.findBar && findOpen && (
        <div className="term-findbar">
          <Search size={12} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
          <input
            ref={findInputRef}
            value={pane.find ?? ""}
            onChange={(e) => { onFind(e.target.value); setFindIdx(0); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); stepFind(e.shiftKey ? -1 : 1); }
              else if (e.key === "Escape") { e.preventDefault(); onFind(""); setFilterOn(false); setFindOpen(false); inputRef.current?.focus(); }
            }}
            placeholder={tfeat.findRegex ? "Find in output — Enter next · re: for regex" : "Find in output — Enter next · Shift+Enter prev · Esc close"}
            aria-label="Find in terminal output"
            style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: "var(--term-font-size, 12px)" }}
          />
          <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }} aria-live="polite">
            {findQ ? (matchCount ? `${curPos}/${matchCount}` : "0") : ""}
          </span>
          <button
            className={`icon-btn sm${findCase ? " active" : ""}`}
            onClick={() => setFindCase((v) => !v)}
            title="Case sensitive"
            aria-pressed={findCase}
          ><span style={{ fontFamily: "var(--mono)", fontSize: 11, fontWeight: 700 }} aria-hidden>Aa</span></button>
          <button
            className={`icon-btn sm${findWord ? " active" : ""}`}
            onClick={() => setFindWord((v) => !v)}
            title="Whole words only"
            aria-pressed={findWord}
          ><WholeWord size={13} aria-hidden /></button>
          {tfeat.findRegex && (
            <button
              className={`icon-btn sm${findRegexOn ? " active" : ""}`}
              onClick={() => setFindRegexOn((v) => !v)}
              title="Regex mode (prefix the query with re:)"
              aria-pressed={findRegexOn}
            ><span style={{ fontFamily: "var(--mono)", fontSize: 11, fontWeight: 700 }} aria-hidden>.*</span></button>
          )}
          <button className="icon-btn sm" onClick={() => stepFind(-1)} disabled={!matchCount} title="Previous match (Shift+Enter)"><ChevronUp size={13} aria-hidden /></button>
          <button className="icon-btn sm" onClick={() => stepFind(1)} disabled={!matchCount} title="Next match (Enter)"><ChevronDown size={13} aria-hidden /></button>
          {tfeat.filterOutput && (
            <button className={`icon-btn sm${filterOn ? " active" : ""}`} onClick={() => setFilterOn((v) => !v)} disabled={!findQ} title="Show only matching lines">
              <Filter size={13} aria-hidden />
            </button>
          )}
          <button
            className="icon-btn sm"
            onClick={() => {
              const q = findQ;
              if (!q.trim()) return;
              const text = stripAnsiOutput(
                pane.lines.filter((ln) => countFindMatches(stripAnsiOutput(ln), q, findCase, findWord, findRegexOn && tfeat.findRegex) > 0).join("\n"),
              );
              if (!text) return;
              try {
                void navigator.clipboard.writeText(text);
              } catch {
                void copyFallback(text);
              }
              setCopiedFind(true);
              setTimeout(() => setCopiedFind(false), 1200);
            }}
            disabled={!matchCount}
            title="Copy matching lines"
          >
            {copiedFind ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          </button>
          <button className="icon-btn sm" onClick={() => { onFind(""); setFilterOn(false); setFindOpen(false); inputRef.current?.focus(); }} title="Close find (Esc)"><X size={13} aria-hidden /></button>
        </div>
      )}
      {tfeat.historySearch && histOpen && (
        <div className="term-findbar" role="search" aria-label="Reverse history search">
          <HistoryIcon size={12} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
          <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, flex: "none" }}>(reverse-i-search)</span>
          <input
            ref={histInputRef}
            value={histQ}
            onChange={(e) => { setHistQ(e.target.value); setHistMatch(0); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); setHistOpen(false); inputRef.current?.focus(); }
              else if (e.key === "Escape") { e.preventDefault(); onCmd(histOrig.current); setHistOpen(false); inputRef.current?.focus(); }
              else if ((e.ctrlKey || e.metaKey) && (e.key === "r" || e.key === "R")) { e.preventDefault(); setHistMatch((v) => v + 1); }
              else if (e.key === "ArrowDown") { e.preventDefault(); setHistMatch((v) => v + 1); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setHistMatch((v) => v - 1); }
            }}
            placeholder="type to filter — Enter keeps it · Esc restores"
            aria-label="Search command history"
            style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
          />
          <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }} aria-live="polite">
            {histQ.trim()
              ? (histCur !== undefined
                ? `${((histMatch % histMatches.length) + histMatches.length) % histMatches.length + 1}/${histMatches.length}`
                : "0")
              : ""}
          </span>
          <button className="icon-btn sm" onClick={() => { setHistOpen(false); inputRef.current?.focus(); }} title="Accept match (Enter)"><Check size={13} aria-hidden /></button>
          <button className="icon-btn sm" onClick={() => { onCmd(histOrig.current); setHistOpen(false); inputRef.current?.focus(); }} title="Cancel (Esc)"><X size={13} aria-hidden /></button>
        </div>
      )}
      <div
        className="term-prompt"
        onDragOver={(e) => {
          if (!tfeat.dropPath) return;
          if (e.dataTransfer.types.includes("text/easyrf-move") || e.dataTransfer.types.includes("text/plain")) e.preventDefault();
        }}
        onDrop={(e) => {
          if (!tfeat.dropPath) return;
          const raw = e.dataTransfer.getData("text/easyrf-move") || e.dataTransfer.getData("text/plain");
          const rel = (raw || "").split("\n")[0]?.trim();
          if (!rel) return;
          e.preventDefault();
          e.stopPropagation();
          const quoted = /[\s"']/.test(rel) ? `"${rel.replace(/"/g, '\\"')}"` : rel;
          onCmd(pane.cmd + (pane.cmd && !pane.cmd.endsWith(" ") ? " " : "") + quoted);
          onFocusPane();
          inputRef.current?.focus();
        }}
      >
        {tfeat.scrollPill && pane.lines.length > pinnedLen && (
          <div className="term-newout">
            <button onClick={jumpBottom} title="Jump to latest output">
              ↓ {pane.lines.length - pinnedLen} new
            </button>
          </div>
        )}
        <span className="term-ps1" title={cwdFull}>{cwdLabel}</span>
        {tfeat.richPrompt && !!gitBranch && (
          <span
            className="term-branch"
            title={[
              `⎇ ${gitBranch}`,
              (gitAhead ?? 0) > 0 ? `↑${gitAhead} ahead` : "",
              (gitBehind ?? 0) > 0 ? `↓${gitBehind} behind` : "",
              gitDirty ? "uncommitted changes" : "",
            ].filter(Boolean).join(" · ")}
          >
            <GitBranch size={11} aria-hidden />
            <span className="term-branch-name">{gitBranch}</span>
            {(gitAhead ?? 0) > 0 && <span className="term-sync up" aria-hidden>↑{gitAhead}</span>}
            {(gitBehind ?? 0) > 0 && <span className="term-sync down" aria-hidden>↓{gitBehind}</span>}
            {gitDirty && <span className="dot dirty" aria-hidden />}
          </span>
        )}
        {tfeat.richPrompt && exitCode != null && exitCode !== 0 && (
          <span className="term-exit" title={`last command exited with code ${exitCode}`}>✗{exitCode}</span>
        )}
        <span className="term-dollar" aria-hidden>{promptChar ?? "$"}</span>
        <span className="term-inputwrap" dir="ltr">
          {!!ghost && !pane.busy && (
            <span className="term-ghost" aria-hidden>
              <span className="term-ghost-typed">{pane.cmd}</span>
              <span className="term-ghost-rest">{ghost}</span>
            </span>
          )}
          <input value={pane.cmd} onChange={(e) => onCmd(e.target.value)}
          ref={inputRef}
          onFocus={() => { onFocusPane(); setSlashFocus(true); }}
          onBlur={() => setSlashFocus(false)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "f" || e.key === "F")) {
              if (!tfeat.findBar) return;
              e.preventDefault();
              setFindOpen(true);
              setFindIdx(0);
              requestAnimationFrame(() => findInputRef.current?.focus());
              return;
            }
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "r" || e.key === "R")) {
              if (!tfeat.historySearch || pane.busy) return;
              e.preventDefault();
              histOrig.current = pane.cmd;
              setHistQ("");
              setHistMatch(0);
              setHistOpen(true);
              requestAnimationFrame(() => histInputRef.current?.focus());
              return;
            }
            if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+" || e.key === "-" || e.key === "_" || e.key === "0")) {
              if (!tfeat.fontShortcuts) return;
              e.preventDefault();
              onFontStep(e.key === "0" ? "reset" : (e.key === "=" || e.key === "+" ? 1 : -1));
              return;
            }
            if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
              if (!tfeat.paneKeys) return;
              e.preventDefault();
              onCyclePane(e.key === "ArrowUp" ? -1 : 1);
              return;
            }
            if (e.altKey && (e.key === "PageUp" || e.key === "PageDown")) {
              if (!tfeat.jumpEcho) return;
              e.preventDefault();
              jumpEcho(e.key === "PageUp" ? -1 : 1);
              return;
            }
            if (e.altKey && (e.key === "." || e.code === "Period") && !e.ctrlKey && !e.metaKey) {
              // Yank the last arg of a previous command (bash Alt+. ).
              // Repeated presses cycle through older history entries.
              if (!tfeat.yankArg || pane.busy || !hist.length) return;
              e.preventDefault();
              let idx = 0;
              if (yankRef.current && yankRef.current.cmd === pane.cmd) idx = yankRef.current.idx + 1;
              const h = hist[idx % hist.length];
              if (!h) return;
              const word = h.trim().split(/\s+/).pop() ?? "";
              if (!word) return;
              const sep = pane.cmd && !pane.cmd.endsWith(" ") ? " " : "";
              const next = pane.cmd + sep + word;
              yankRef.current = { cmd: next, idx };
              onCmd(next);
              return;
            }
            if (e.altKey && (e.code === "KeyB" || e.code === "KeyF") && !e.ctrlKey && !e.metaKey) {
              if (!tfeat.emacsKeys || pane.busy) return;
              e.preventDefault();
              const el = e.target as HTMLInputElement;
              const pos = el.selectionStart ?? pane.cmd.length;
              const next = wordJump(pane.cmd, pos, e.code === "KeyB" ? -1 : 1);
              requestAnimationFrame(() => { try { el.setSelectionRange(next, next); } catch { /* ignore */ } });
              return;
            }
            if (e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && (e.key === "u" || e.key === "U" || e.key === "k" || e.key === "K")) {
              if (!tfeat.emacsKeys || pane.busy) return;
              const el = e.target as HTMLInputElement;
              const pos = el.selectionStart ?? pane.cmd.length;
              e.preventDefault();
              if (e.key === "u" || e.key === "U") {
                killRing = pane.cmd.slice(0, pos);
                onCmd(pane.cmd.slice(pos));
                requestAnimationFrame(() => { try { el.setSelectionRange(0, 0); } catch { /* ignore */ } });
              } else {
                killRing = pane.cmd.slice(pos);
                onCmd(pane.cmd.slice(0, pos));
                requestAnimationFrame(() => { try { el.setSelectionRange(pos, pos); } catch { /* ignore */ } });
              }
              return;
            }
            if (e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && (e.key === "y" || e.key === "Y")) {
              if (!tfeat.emacsKeys || pane.busy || !killRing) return;
              e.preventDefault();
              const el = e.target as HTMLInputElement;
              const pos = el.selectionStart ?? pane.cmd.length;
              onCmd(pane.cmd.slice(0, pos) + killRing + pane.cmd.slice(pos));
              requestAnimationFrame(() => { try { el.setSelectionRange(pos + killRing.length, pos + killRing.length); } catch { /* ignore */ } });
              return;
            }
            if (slashOpen) {
              if (e.key === "ArrowDown") { e.preventDefault(); setSlashIdx((v) => (v + 1) % slashItems.length); return; }
              if (e.key === "ArrowUp") { e.preventDefault(); setSlashIdx((v) => (v - 1 + slashItems.length) % slashItems.length); return; }
              if (e.key === "Tab") { e.preventDefault(); slashPick(slashItems[slashIdx].insert); return; }
              if (e.key === "Escape") { e.preventDefault(); (e.target as HTMLInputElement).blur(); return; }
              if (e.key === "Enter") {
                // Complete the pick first, then send it — user typed "gi",
                // picked "git", Enter runs "git" (extra args preserved).
                e.preventDefault();
                const pick = slashItems[slashIdx] ?? slashItems[0];
                const stripped = pane.cmd.slice(1);
                const starts = stripped.toLowerCase().startsWith(pick.cmd.toLowerCase());
                const tail = starts ? stripped.slice(pick.cmd.length).trim() : "";
                onSubmitRaw(tail ? `${pick.insert.replace(/\s+$/, "")} ${tail}` : pick.insert);
                return;
              }
            }
            if (e.key === "Enter") onSubmit();
            else if (e.key === "ArrowUp") { e.preventDefault(); onNav(1); }
            else if (e.key === "ArrowDown") { e.preventDefault(); onNav(-1); }
            else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); onClear(); }
            else if (e.key === "c" && e.ctrlKey) { e.preventDefault(); onStop(); }
            else if ((e.key === "d" || e.key === "D") && e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
              // EOF on an empty prompt closes the pane/tab (same as `q`).
              if (!tfeat.eofClose || pane.busy || pane.cmd !== "") return;
              e.preventDefault();
              onEof();
            }
            else if (e.key === "Tab" && ghost && !slashOpen) { e.preventDefault(); onCmd(pane.cmd + ghost); }
            else if (e.key === "ArrowRight" && ghost && !slashOpen) {
              const el = e.target as HTMLInputElement;
              if (el.selectionStart === el.value.length) { e.preventDefault(); onCmd(pane.cmd + ghost); }
            }
            else if (e.key === "Escape" && ghost && !slashOpen) { setGhostKick(pane.cmd); }
            else if (e.key === "Tab" && !slashOpen && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
              // Bash-style path completion (toggleable). Ghost matches win first (above).
              if (!tfeat.pathComplete || pane.busy) return;
              const el = e.target as HTMLInputElement;
              if (el.selectionStart !== pane.cmd.length) return;
              e.preventDefault();
              onTabComplete();
              return;
            }
          }}
          placeholder={placeholder} disabled={pane.busy}
          style={{ flex: 1, minWidth: 0, width: "100%", fontFamily: "var(--mono)", fontSize: "var(--term-font-size, 12px)" }}
          aria-label={placeholder} />
        </span>
        {canStop && (
          <button className="term-stop" onClick={onStop} title={t("terminal.stop")}>
            <Square size={11} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Terminal({ root, onChanged, onRequestNew, onOpenFile, onFixAll, onOpenBuilder, aiKey, appearance, onAppearanceChange, terminal, onTerminalChange }: { root: string; onChanged: () => void; onRequestNew?: (kind: "resource" | "robot" | "pylib" | "variables" | "folder") => void; onOpenFile?: (absPath: string, line?: number) => void; onFixAll?: () => void; onOpenBuilder?: (kind: "kw" | "test") => void; aiKey?: string; appearance?: { terminalTheme?: string; terminalDesign?: string; terminalFontSize?: number }; onAppearanceChange?: (patch: { terminalTheme?: string; terminalDesign?: string; terminalFontSize?: number }) => void; terminal?: TerminalSettings; onTerminalChange?: (patch: Partial<TerminalSettings>) => void }) {
  const { t } = useT();
  const [terms, setTerms] = useState<TermState[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [focusPaneId, setFocusPaneId] = useState<string>("");
  const [hist, setHist] = useState<string[]>(() => loadHist(root));
  const [env, setEnv] = useState<string>("detecting environment…");
  const [copiedPane, setCopiedPane] = useState<string>("");
  const [copiedCwdTerm, setCopiedCwdTerm] = useState(false);
  const copyFullCwd = (full: string) => {
    if (!full) return;
    try {
      void navigator.clipboard.writeText(full);
    } catch {
      void copyFallback(full);
    }
    setCopiedCwdTerm(true);
    setTimeout(() => setCopiedCwdTerm(false), 1200);
  };
  const [showHist, setShowHist] = useState(false);
  // Terminal theme/design: App passes the live appearance when available;
  // otherwise track localStorage directly (standalone / stale props).
  const [termTheme, setTermTheme] = useState<string>(() =>
    normalizeTerminalTheme(appearance?.terminalTheme ?? (loadSettings().appearance as any)?.terminalTheme ?? TERMINAL_THEME_AUTO));
  const [termDesign, setTermDesign] = useState<string>(() =>
    normalizeTerminalDesign(appearance?.terminalDesign ?? (loadSettings().appearance as any)?.terminalDesign ?? "cozy"));
  const [termFontSize, setTermFontSize] = useState<number>(() =>
    normalizeTerminalFontSize(appearance?.terminalFontSize ?? (loadSettings().appearance as any)?.terminalFontSize));
  // Feature toggles: App passes live settings when wired, else localStorage.
  const [tfeat, setTfeat] = useState<TerminalSettings>(() =>
    sanitizeTerminalSettings(terminal ?? (loadSettings() as any)?.terminal ?? DEFAULT_TERMINAL_SETTINGS));
  useEffect(() => {
    if (terminal !== undefined) setTfeat(sanitizeTerminalSettings(terminal));
  }, [terminal]);
  const [gitInfo, setGitInfo] = useState<{ branch: string; clean: boolean; ahead: number; behind: number } | null>(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const promptChar = terminalPromptFor(termDesign);
  // Light terminal background? Drives the auto-contrast ANSI palette.
  const LIGHT_TERM_THEMES = ["daybreak-term", "github-light-term", "solarized-light-term"];
  let termLightBg = false;
  try {
    termLightBg =
      tfeat.ansiContrast &&
      (LIGHT_TERM_THEMES.includes(termTheme) ||
        (termTheme === TERMINAL_THEME_AUTO && document.documentElement.dataset.mode === "light"));
  } catch { termLightBg = false; }
  // Latest terms for the beforeunload guard (avoids stale closures).
  const termsRef = useRef(terms);
  termsRef.current = terms;
  // Confirm closing the window while a command runs (opt-in).
  useEffect(() => {
    if (!tfeat.confirmWindowClose) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (termsRef.current.some((t) => t.panes.some((q) => q.busy))) {
        e.preventDefault();
        try { (e as unknown as { returnValue: string }).returnValue = ""; } catch { /* ignore */ }
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [tfeat.confirmWindowClose]);
  useEffect(() => {
    if (appearance?.terminalTheme !== undefined) setTermTheme(normalizeTerminalTheme(appearance.terminalTheme));
  }, [appearance?.terminalTheme]);
  useEffect(() => {
    if (appearance?.terminalDesign !== undefined) setTermDesign(normalizeTerminalDesign(appearance.terminalDesign));
  }, [appearance?.terminalDesign]);
  useEffect(() => {
    if (appearance?.terminalFontSize !== undefined) setTermFontSize(normalizeTerminalFontSize(appearance.terminalFontSize));
  }, [appearance?.terminalFontSize]);
  // Clearing the unread dot once its tab becomes active.
  useEffect(() => {
    if (!activeId) return;
    setTerms((ts) => {
      if (!ts.some((t) => t.id === activeId && t.unread)) return ts;
      return ts.map((t) => (t.id === activeId ? { ...t, unread: false } : t));
    });
  }, [activeId]);
  // Another tab / the Settings modal may rewrite settings behind us.
  useEffect(() => {
    const resync = () => {
      if (appearance?.terminalTheme === undefined || appearance?.terminalDesign === undefined || appearance?.terminalFontSize === undefined || terminal === undefined) {
        try {
          const s = loadSettings();
          const sa = s.appearance as any;
          if (appearance?.terminalTheme === undefined) setTermTheme(normalizeTerminalTheme(sa?.terminalTheme));
          if (appearance?.terminalDesign === undefined) setTermDesign(normalizeTerminalDesign(sa?.terminalDesign));
          if (appearance?.terminalFontSize === undefined) setTermFontSize(normalizeTerminalFontSize(sa?.terminalFontSize));
          if (terminal === undefined) setTfeat(sanitizeTerminalSettings((s as any)?.terminal));
        } catch { /* ignore */ }
      }
    };
    window.addEventListener("focus", resync);
    window.addEventListener("easyrf:appearance", resync as EventListener);
    return () => {
      window.removeEventListener("focus", resync);
      window.removeEventListener("easyrf:appearance", resync as EventListener);
    };
  }, [appearance?.terminalTheme, appearance?.terminalDesign, appearance?.terminalFontSize, terminal]);

  /** Persist a theme/design/font change everywhere (App state when wired,
   *  plus :root vars + localStorage as fallback). */
  function applyTermAppearance(patch: { terminalTheme?: string; terminalDesign?: string; terminalFontSize?: number }) {
    const nextTheme = patch.terminalTheme !== undefined ? normalizeTerminalTheme(patch.terminalTheme) : termTheme;
    const nextDesign = patch.terminalDesign !== undefined ? normalizeTerminalDesign(patch.terminalDesign) : termDesign;
    const nextFont = patch.terminalFontSize !== undefined ? normalizeTerminalFontSize(patch.terminalFontSize) : termFontSize;
    setTermTheme(nextTheme);
    setTermDesign(nextDesign);
    setTermFontSize(nextFont);
    if (onAppearanceChange) {
      onAppearanceChange({ terminalTheme: nextTheme, terminalDesign: nextDesign, terminalFontSize: nextFont });
      return;
    }
    try {
      const s = loadSettings();
      (s.appearance as any).terminalTheme = nextTheme;
      (s.appearance as any).terminalDesign = nextDesign;
      (s.appearance as any).terminalFontSize = nextFont;
      saveSettings(s);
    } catch { /* ignore */ }
    try {
      const rootEl = document.documentElement;
      rootEl.dataset.termTheme = nextTheme;
      rootEl.dataset.termDesign = nextDesign;
      rootEl.style.setProperty("--term-font-size", `${nextFont}px`);
      const vars = terminalThemeVars(nextTheme);
      for (const k of ["--term-bg", "--term-fg", "--term-muted", "--term-accent", "--term-green", "--term-yellow", "--term-red"]) {
        if (vars) rootEl.style.setProperty(k, (vars as Record<string, string>)[k]);
        else rootEl.style.removeProperty(k);
      }
      window.dispatchEvent(new Event("easyrf:appearance"));
    } catch { /* ignore */ }
  }
  const [tabMenu, setTabMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");
  // Pane zoom (maximize one split). Cleared when the pane disappears.
  const [zoomPane, setZoomPane] = useState<string | null>(null);
  useEffect(() => {
    if (!zoomPane) return;
    if (!terms.some((t) => t.panes.some((p) => p.id === zoomPane))) setZoomPane(null);
  }, [terms, zoomPane]);
  // Live "running… Ns" ticker (one interval while anything runs).
  const [, setTick] = useState(0);
  const anyBusy = terms.some((t) => t.panes.some((p) => p.busy));
  useEffect(() => {
    if (!anyBusy || !tfeat.liveElapsed) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [anyBusy, tfeat.liveElapsed]);
  const histIdx = useRef<Record<string, number>>({});
  const loadDepth = useRef(0);
  const watchDepth = useRef(0);
  const dirStack = useRef<Record<string, string[]>>({});
  const sleepers = useRef(new Map<string, { cancelled: boolean }>());
  const termCount = useRef(0);

  const active = terms.find((x) => x.id === activeId) ?? terms[0];
  const focusPane: PaneState | undefined = active?.panes.find((p) => p.id === focusPaneId) ?? active?.panes[0];

  /** Step the font size (side-rail stepper, Ctrl+= / Ctrl+- / Ctrl+0). */
  function applyTermFontSize(next: number) {
    applyTermAppearance({ terminalFontSize: next });
  }

  /** Repo branch + dirty flag for the rich prompt (repo-level, shared by panes). */
  async function refreshGit() {
    try {
      const st = await api.gitStatus(root);
      if (!st || typeof st.branch !== "string" || !st.branch) { setGitInfo(null); return; }
      setGitInfo({
        branch: st.branch,
        clean: !!st.clean,
        ahead: typeof st.ahead === "number" ? st.ahead : 0,
        behind: typeof st.behind === "number" ? st.behind : 0,
      });
    } catch { setGitInfo(null); }
  }

  /** Open a transcript file:line link in the editor. */
  const openPaneFile = useCallback((rel: string, lineNo?: number) => {
    if (!onOpenFile || !rel) return;
    const abs = rel.startsWith("/") ? rel : `${root}/${rel.replace(/^\.\//, "")}`;
    onOpenFile(abs, lineNo);
  }, [root, onOpenFile]);

  /** Open an http(s) URL externally (launch semantics). Opt-in confirm first. */
  const openPaneUrl = useCallback(async (paneId: string, url: string) => {
    try {
      if (tfeat.confirmUrl && !(await confirmNative(`Open this link externally?\n${url}`))) return;
      await api.openPath(url);
    } catch (e: any) {
      print(paneId, String(e?.message ?? e));
    }
  }, [tfeat.confirmUrl]);

  function makePane(lines: string[] = [], cwd = ""): PaneState {
    return { id: nextId("pane"), lines, cmd: "", busy: false, cwd, runId: null };
  }

  function makeTerm(banner: string[]): TermState {
    termCount.current += 1;
    return { id: nextId("term"), name: `term ${termCount.current}`, panes: [makePane(banner)] };
  }

  // Fresh terminal per project (restoring saved tabs when present), with a
  // neofetch-style banner once env resolves.
  useEffect(() => {
    setTerms([]);
    setActiveId("");
    setFocusPaneId("");
    setHist(loadHist(root));
    histIdx.current = {};
    termCount.current = 0;
    setEnv("detecting environment…");
    let dead = false;
    void (async () => {
      const e = await fetchEnv();
      if (dead) return;
      setEnv(e);
      const saved = loadTerms(root);
      if (saved.terms.length) {
        let maxN = 0;
        const rebuilt: TermState[] = saved.terms.map((t) => {
          const m = /^term (\d+)$/.exec(t.name);
          if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
          return {
            id: nextId("term"),
            name: t.name,
            panes: t.panes.map((p) => ({ ...makePane(p.lines.length ? p.lines : bannerLines(root, e), p.cwd), cmd: p.cmd ?? "" })),
          };
        });
        termCount.current = maxN;
        const pick = rebuilt[Math.min(saved.activeIdx, rebuilt.length - 1)];
        setTerms(rebuilt);
        setActiveId(pick.id);
        setFocusPaneId(pick.panes[0]?.id ?? "");
      } else {
        const term = makeTerm(bannerLines(root, e));
        setTerms([term]);
        setActiveId(term.id);
        setFocusPaneId(term.panes[0].id);
      }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  // Keep saved tabs fresh (debounced so fast output doesn't hammer storage).
  const saveTimer = useRef<number | null>(null);
  // Branch chip for the rich prompt (repo-level; refresh on project open / toggle).
  useEffect(() => {
    if (tfeat.richPrompt) void refreshGit();
    else setGitInfo(null);
  }, [root, tfeat.richPrompt]);
  useEffect(() => {
    if (!terms.length) return;
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      storeTerms(root, terms, activeId);
    }, 800);
    return () => {
      if (saveTimer.current !== null) {
        window.clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terms, activeId, root]);

  function updatePane(paneId: string, fn: (p: PaneState) => PaneState) {
    setTerms((ts) => ts.map((term) => ({ ...term, panes: term.panes.map((p) => (p.id === paneId ? fn(p) : p)) })));
  }

  function print(paneId: string, ...parts: string[]) {
    // Output arriving in a background tab raises its unread dot.
    setTerms((ts) => ts.map((term) => {
      if (!term.panes.some((p) => p.id === paneId)) return term;
      const panes = term.panes.map((p) => (p.id === paneId ? { ...p, lines: [...p.lines, ...parts] } : p));
      const flash = tfeat.unreadDots && term.id !== activeIdRef.current;
      return { ...term, panes, unread: term.unread || flash };
    }));
  }

  /** Clear a pane, asking first when the toggle is on and output exists. */
  async function requestClear(paneId: string) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane) return;
    if (pane.lines.length && tfeat.confirmClear) {
      if (!(await confirmNative("Clear this pane's output?"))) return;
    }
    updatePane(paneId, (p) => ({ ...p, lines: [], echoes: [], cleared: p.lines.length ? p.lines : p.cleared }));
  }

  function pushHist(command: string) {
    setHist((h) => {
      // histDedupe on (default): re-running moves the entry to the front.
      // Off: every run is kept, newest first.
      const next = (tfeat.histDedupe === false ? [command, ...h] : [command, ...h.filter((x) => x !== command)]).slice(0, HIST_CAP);
      storeHist(root, next);
      return next;
    });
  }

  function addTerm() {
    addTermCapped();
  }

  /** Confirm closing when a command is still running (opt-in safety net). */
  async function confirmBusyClose(term: TermState | undefined): Promise<boolean> {
    if (!tfeat.confirmBusyClose) return true;
    if (!term?.panes.some((p) => p.busy)) return true;
    return confirmNative("A command is still running here. Close anyway?");
  }

  async function closeTerm(termId: string) {
    const term = terms.find((x) => x.id === termId);
    if (!(await confirmBusyClose(term))) return;
    setTerms((ts) => {
      if (ts.length <= 1) return [makeTerm(bannerLines(root, env))];
      return ts.filter((x) => x.id !== termId);
    });
  }

  function addTermCapped(cwd = ""): boolean {
    if (terms.length >= MAX_TERMS) return false;
    const term = makeTerm(bannerLines(root, env));
    const withCwd: TermState = cwd ? { ...term, panes: [{ ...term.panes[0], cwd }] } : term;
    setTerms((ts) => [...ts, withCwd]);
    setActiveId(term.id);
    setFocusPaneId(term.panes[0].id);
    return true;
  }

  async function reloadTerm(termId: string) {
    const term = terms.find((x) => x.id === termId);
    if (!(await confirmBusyClose(term))) return;
    const pane = makePane(bannerLines(root, env));
    setTerms((ts) => ts.map((x) => (x.id === termId ? { ...x, panes: [pane] } : x)));
    if (termId === activeId) setFocusPaneId(pane.id);
  }

  function duplicateTerm(termId: string) {
    const orig = terms.find((x) => x.id === termId);
    if (!orig || terms.length >= MAX_TERMS) return;
    termCount.current += 1;
    const copy: TermState = {
      id: nextId("term"),
      name: t("terminal.copyName", { n: orig.name }),
      panes: orig.panes.slice(0, MAX_PANES).map((p) => makePane(bannerLines(root, env), p.cwd)),
    };
    setTerms((ts) => [...ts, copy]);
    setActiveId(copy.id);
    setFocusPaneId(copy.panes[0]?.id ?? "");
  }

  async function closeOthers(termId: string) {
    const keep = terms.find((x) => x.id === termId);
    if (!keep) return;
    for (const t of terms) {
      if (t.id !== termId && !(await confirmBusyClose(t))) return;
    }
    setTerms([keep]);
    setActiveId(keep.id);
    setFocusPaneId(keep.panes[0]?.id ?? "");
  }

  function renameTerm(termId: string, name: string) {
    const clean = name.trim().slice(0, 40);
    if (!clean) return;
    setTerms((ts) => ts.map((x) => (x.id === termId ? { ...x, name: clean } : x)));
  }

  function saveTranscript(termId: string) {
    const term = terms.find((x) => x.id === termId);
    if (!term) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    // Downloads are plain text: strip SGR colors, keep readable content.
    const body = term.panes
      .map((p, i) => `--- ${term.name} · pane ${i + 1} · ${p.cwd || "~"} ---\n${stripAnsiOutput(p.lines.join("\n"))}`)
      .join("\n\n");
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${term.name.replace(/\s+/g, "-")}-${stamp}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function splitActive() {
    if (!active || active.panes.length >= MAX_PANES) return;
    // New panes inherit the focused pane's folder (toggleable).
    const cwd = active && tfeat.splitInheritCwd ? (active.panes.find((p) => p.id === focusPaneId)?.cwd ?? active.panes[0]?.cwd ?? "") : "";
    const pane = makePane([`— split ${active.panes.length + 1} · same project root · type \`help\` —`], cwd);
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [...x.panes, pane] } : x)));
    setFocusPaneId(pane.id);
  }

  function unsplitActive() {
    if (!active) return;
    const keep = active.panes.find((p) => p.id === focusPaneId) ?? active.panes[0];
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [{ ...keep }] } : x)));
    setFocusPaneId(keep.id);
  }

  async function closePane(termId: string, paneId: string) {
    const term = terms.find((x) => x.id === termId);
    const closing = term?.panes.find((p) => p.id === paneId);
    // Confirm only when the affected pane is busy (resetting the last pane
    // wipes its view; closing one of many only drops that pane).
    if (!(await confirmBusyClose(closing ? { ...(term as TermState), panes: [closing] } : undefined))) return;
    setTerms((ts) => ts.map((x) => {
      if (x.id !== termId) return x;
      if (x.panes.length <= 1) return makeTerm(bannerLines(root, env));
      return { ...x, panes: x.panes.filter((p) => p.id !== paneId) };
    }));
  }

  // Native menu (Terminal menu) -> terminal actions. App's menu dispatcher
  // focuses this panel first, then fires one of these window events (deferred
  // so this listener is attached by the time the event arrives).
  const termMenuRef = useRef({ newTab: () => {}, split: () => {}, unsplit: () => {}, clear: () => {} });
  termMenuRef.current = {
    newTab: () => { addTerm(); },
    split: () => { splitActive(); },
    unsplit: () => { unsplitActive(); },
    clear: () => { const id = focusPaneId; if (id) void requestClear(id); },
  };
  useEffect(() => {
    const onNew = () => { try { termMenuRef.current.newTab(); } catch { /* ignore */ } };
    const onSplit = () => { try { termMenuRef.current.split(); } catch { /* ignore */ } };
    const onUnsplit = () => { try { termMenuRef.current.unsplit(); } catch { /* ignore */ } };
    const onClear = () => { try { termMenuRef.current.clear(); } catch { /* ignore */ } };
    window.addEventListener("easyrf:terminal-new", onNew);
    window.addEventListener("easyrf:terminal-split", onSplit);
    window.addEventListener("easyrf:terminal-unsplit", onUnsplit);
    window.addEventListener("easyrf:terminal-clear", onClear);
    return () => {
      window.removeEventListener("easyrf:terminal-new", onNew);
      window.removeEventListener("easyrf:terminal-split", onSplit);
      window.removeEventListener("easyrf:terminal-unsplit", onUnsplit);
      window.removeEventListener("easyrf:terminal-clear", onClear);
    };
  }, []);

  // Keep active/focus pointers valid after closes.
  useEffect(() => {
    if (!terms.length) return;
    if (!terms.some((x) => x.id === activeId)) {
      const last = terms[terms.length - 1];
      setActiveId(last.id);
      setFocusPaneId(last.panes[0]?.id ?? "");
    } else {
      const term = terms.find((x) => x.id === activeId)!;
      if (!term.panes.some((p) => p.id === focusPaneId)) setFocusPaneId(term.panes[0]?.id ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terms]);

  async function shell(paneId: string, command: string, cap = 0) {
    const runId = nextId("run");
    updatePane(paneId, (p) => ({ ...p, runId }));
    try {
      // Run in the pane's directory; tracked so it can be stopped.
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const r = await api.runShellTracked(dir, command, runId);
      // Stored raw so SGR colors render; the transcript renderer strips
      // non-color sequences, copy/export strip everything.
      let out = r.output || "(no output)";
      if (cap > 0 && out.length > cap) out = `${out.slice(0, cap)}\n… (truncated, ${out.length - cap} more chars)`;
      updatePane(paneId, (p) => ({ ...p, lastCode: r.code }));
      print(paneId, `(exit ${r.code})`, out);
    } catch (e: any) {
      print(paneId, String(e));
    }
  }

  async function stopPane(paneId: string) {
    // JS-side waits (sleep / wait) are cancelled via a token, not a backend job.
    const sleeper = sleepers.current.get(paneId);
    if (sleeper) {
      sleeper.cancelled = true;
      return;
    }
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane?.busy || !pane.runId) return;
    try {
      const msg = await api.stopShell(pane.runId);
      print(paneId, `■ ${msg}`);
    } catch (e: any) {
      print(paneId, String(e));
    }
  }

  async function copyPane(paneId: string) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane) return;
    const text = stripAnsiOutput(pane.lines.join("\n"));
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      void copyFallback(text);
    }
    setCopiedPane(paneId);
    setTimeout(() => setCopiedPane((cur) => (cur === paneId ? "" : cur)), 1500);
  }

  async function builtin(termId: string, paneId: string, command: string): Promise<boolean> {
    const [head, ...rest] = command.split(/\s+/);
    const arg = rest.join(" ").trim();
    // Shared AI ask: settings + session key, concise RF-expert system prompt.
    const askAi = async (prompt: string): Promise<void> => {
      try {
        const s = loadSettings();
        const key = aiKey ?? "";
        if (!key && s.ai.provider !== "ollama") {
          print(paneId, t("term.aiNeedKey"));
          return;
        }
        const sys = "You are a Robot Framework expert helping inside the Robo-H IDE. Be concise.";
        const answer = await api.aiAsk(aiBackendFor(s.ai.provider), s.ai.endpoint, s.ai.model, key, sys, prompt);
        const lines = String(answer ?? "").split("\n");
        print(paneId, ...lines.slice(0, 80));
        if (lines.length > 80) print(paneId, `… (${lines.length - 80} more lines)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
    };
    if (head === "help") {
      const q = arg.trim().toLowerCase();
      if (!q) {
        print(paneId, HELP);
        return true;
      }
      const lines = HELP.split("\n").filter((l) => l.toLowerCase().includes(q));
      if (!lines.length) {
        print(paneId, t("term.noResults", { n: arg.trim() }));
        return true;
      }
      print(paneId, ...lines);
      return true;
    }
    if (head === "banner" || head === "neofetch" || head === "motd") {
      print(paneId, ...bannerLines(root, env));
      return true;
    }
    if (head === "pwd") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      print(paneId, pane?.cwd ? `${root}/${pane.cwd}` : root);
      return true;
    }
    if (head === "cd") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const cur = pane?.cwd ?? "";
      const r = resolveCd(cur, arg);
      if (!r.ok) {
        print(paneId, `cd: ${r.err}`);
        return true;
      }
      if (r.rel) {
        try {
          const [exists] = await api.pathsExist([`${root}/${r.rel}`]);
          if (!exists) {
            print(paneId, `cd: no such directory: ${r.rel}`);
            return true;
          }
        } catch {
          // existence check unavailable — switch anyway
        }
      }
      updatePane(paneId, (p) => ({ ...p, cwd: r.rel }));
      print(paneId, r.rel ? `${root}/${r.rel}` : root);
      return true;
    }
    if (/^\.\.+$/.test(head)) {
      // "..", "...", ... — go up 1, 2, ... directories.
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const segs = pane?.cwd ? pane.cwd.split("/").filter(Boolean) : [];
      const next = segs.slice(0, Math.max(0, segs.length - (head.length - 1))).join("/");
      updatePane(paneId, (p) => ({ ...p, cwd: next }));
      print(paneId, next ? `${root}/${next}` : root);
      return true;
    }
    if (head === "~") {
      updatePane(paneId, (p) => ({ ...p, cwd: "" }));
      print(paneId, root);
      return true;
    }
    if (head === "clear" || head === "cls") {
      const keepRaw = arg.trim();
      if (/^\d+$/.test(keepRaw)) {
        // `clear 50`: wipe everything but the last N lines (index-aware).
        const keep = Math.max(1, Math.min(tfeat.scrollback, parseInt(keepRaw, 10)));
        const pane = terms.flatMap((x) => x.panes).find((q) => q.id === paneId);
        if (!pane || !pane.lines.length) return true;
        if (tfeat.confirmClear && !(await confirmNative(`Clear all but the last ${keep} lines?`))) return true;
        const cut = pane.lines.length - keep;
        updatePane(paneId, (q) => ({
          ...q,
          lines: q.lines.slice(-keep),
          echoes: (q.echoes ?? []).filter((i) => i >= cut).map((i) => i - cut),
          cleared: q.lines,
        }));
        return true;
      }
      void requestClear(paneId);
      return true;
    }
    if (head === "new" || head === "tab") {
      const sub = (rest[0] ?? "").toLowerCase();
      if (sub === "kw" || sub === "test") {
        if (!onOpenBuilder) {
          print(paneId, t("terminal.openUnsupported"));
          return true;
        }
        onOpenBuilder(sub);
        return true;
      }
      if (head === "tab" && /^\d+$/.test(sub)) {
        const n = Number(sub);
        if (n >= 1 && n <= terms.length) {
          const tt = terms[n - 1];
          setActiveId(tt.id);
          setFocusPaneId(tt.panes[0]?.id ?? "");
          return true;
        }
        print(paneId, t("term.usageTab", { n: "tab [n]" }));
        return true;
      }
      if (head === "tab" && sub) {
        print(paneId, t("term.usageTab", { n: "tab [n]" }));
        return true;
      }
      addTerm();
      return true;
    }
    if (head === "split") {
      splitActive();
      return true;
    }
    if (head === "unsplit") {
      unsplitActive();
      return true;
    }
    if (head === "close" || head === "exit" || head === "q") {
      void closePane(termId, paneId);
      return true;
    }
    if (head === "rename") {
      const name = arg.trim().slice(0, 40);
      if (!name) {
        print(paneId, t("term.usageRename", { n: "rename <name>" }));
        return true;
      }
      const id = activeId;
      setTerms((ts) => ts.map((x) => (x.id === id ? { ...x, name } : x)));
      return true;
    }
    if (head === "pane") {
      const panes = active.panes;
      const n = parseInt(arg.trim(), 10);
      if (!arg.trim()) {
        panes.forEach((p, i) => print(paneId, `${p.id === focusPaneId ? "*" : " "} ${i + 1}. ${p.cwd || "~"}${p.busy ? " (running)" : ""}`));
        return true;
      }
      if (!Number.isFinite(n) || n < 1 || n > panes.length) {
        print(paneId, t("term.usagePane", { n: "pane [n]" }));
        return true;
      }
      setFocusPaneId(panes[n - 1].id);
      return true;
    }
    if (head === "copy") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      if (!pane || !pane.lines.length) {
        print(paneId, "(empty)");
        return true;
      }
      await copyPane(paneId);
      return true;
    }
    if (head === "cpout" || head === "copyout") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const idxs = (pane?.echoes ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < (pane?.lines.length ?? 0));
      const last = idxs.length ? idxs[idxs.length - 1] : -1;
      const text = pane ? stripAnsiOutput(pane.lines.slice(last + 1).join("\n")).trim() : "";
      if (!text) {
        print(paneId, "(no command output yet — run something first)");
        return true;
      }
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        void copyFallback(text);
      }
      print(paneId, `copied ${text.split("\n").length} line(s) from the last command`);
      return true;
    }
    if (head === "cpcmd" || head === "copycmd") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const cmd = pane?.lastRun?.trim();
      if (!cmd) {
        print(paneId, "(no command yet — run something first)");
        return true;
      }
      try {
        await navigator.clipboard.writeText(cmd);
      } catch {
        void copyFallback(cmd);
      }
      print(paneId, `copied: ${cmd.length > 80 ? `${cmd.slice(0, 80)}…` : cmd}`);
      return true;
    }
    if (head === "unclear" || head === "undo-clear") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const saved = pane?.cleared;
      if (!pane || !saved?.length) {
        print(paneId, "(nothing to restore — clear/reset first)");
        return true;
      }
      updatePane(paneId, (p) => ({ ...p, lines: saved, echoes: [] }));
      print(paneId, `restored ${saved.length} line(s)`);
      return true;
    }
    if (head === "fold") {
      // Collapse every command block but the latest (foldOld must be on).
      const pane = terms.flatMap((x) => x.panes).find((q) => q.id === paneId);
      const echoes = (pane?.echoes ?? []).filter((i) => Number.isInteger(i) && (i as number) >= 0);
      const latest = echoes.length ? Math.max(...echoes) : -1;
      updatePane(paneId, (q) => ({ ...q, openBlocks: (q.openBlocks ?? []).filter((i) => i === latest) }));
      print(paneId, "folded — latest block stays open (click a block to expand)");
      return true;
    }
    if (head === "unfold") {
      updatePane(paneId, (q) => ({ ...q, openBlocks: [...new Set([...(q.openBlocks ?? []), ...(q.echoes ?? [])])] }));
      print(paneId, "all blocks expanded");
      return true;
    }
    if (head === "keys") {
      print(
        paneId,
        "prompt: Tab complete · Ctrl+F find · Ctrl+R history · Ctrl+U/K kill · Ctrl+Y yank · Alt+. last arg",
        "panes: Alt+Up/Down cycle · Alt+PgUp/PgDn jump commands · Ctrl+D close · Ctrl+=/- font",
      );
      return true;
    }
    if (head === "reset") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      if (pane?.lines.length && tfeat.confirmClear) {
        if (!(await confirmNative("Clear this pane's output?"))) return true;
      }
      updatePane(paneId, (p) => ({ ...p, lines: bannerLines(root, env), cmd: "", echoes: [], cleared: p.lines.length ? p.lines : p.cleared }));
      return true;
    }
    if (head === "export") {
      if (!arg.trim()) {
        print(paneId, t("term.usageExport", { n: "export <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
        await api.writeFile(abs, pane ? stripAnsiOutput(pane.lines.join("\n")) : "");
        onChanged();
        print(paneId, t("term.exported", { n: abs }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "repeat") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = Math.min(10, Math.max(1, parseInt(parts[0] ?? "", 10) || NaN));
      const sub = parts.slice(1).join(" ");
      if (!Number.isFinite(n) || !sub) {
        print(paneId, t("term.usageRepeat", { n: "repeat <n> <cmd>" }));
        return true;
      }
      for (let i = 0; i < n; i++) {
        print(paneId, `$ [${i + 1}/${n}] ${sub}`);
        const cmd = expandHistory(sub, hist);
        if (!cmd) {
          print(paneId, t(sub.startsWith("!") && sub !== "!!" ? "term.noMatch" : "term.noHistory", { n: sub }));
          return true;
        }
        if (await builtin(termId, paneId, cmd)) continue;
        await shell(paneId, cmd);
      }
      return true;
    }
    if (head === "json") {
      if (!arg.trim()) {
        print(paneId, t("term.usageJson", { n: "json <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const text = await api.readFile(abs);
        const obj = JSON.parse(text);
        print(paneId, ...JSON.stringify(obj, null, 2).split("\n").slice(0, 200));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tag") {
      await shell(paneId, arg.trim() ? `git tag ${arg.trim().split(/\s+/)[0]}` : "git tag --list");
      return true;
    }
    if (head === "remote") {
      await shell(paneId, "git remote -v");
      return true;
    }
    if ((head === "add" && rest[0] === "file" && rest.slice(1).join(" ").trim()) || head === "touch") {
      const name = head === "touch" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print(paneId, t("term.usageFile"));
        return true;
      }
      try {
        await api.createFile(`${root}/${name}`);
        onChanged();
        print(paneId, t("term.createdFile", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if ((head === "add" && rest[0] === "folder") || head === "mkdir") {
      const name = head === "mkdir" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print(paneId, t("term.usageFolder"));
        return true;
      }
      try {
        await api.createDir(`${root}/${name}`);
        onChanged();
        print(paneId, t("term.createdFolder", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rn" || head === "test") {
      // rn = run now: robot on given suites (or the default smoke suite).
      // Supports `-p N` / `--parallel N` for parallel execution.
      const parts = arg ? arg.split(/\s+/) : [];
      let parallel = 0;
      const suites: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        if ((parts[i] === "-p" || parts[i] === "--parallel") && i + 1 < parts.length) {
          const n = parseInt(parts[i + 1], 10);
          if (Number.isFinite(n) && n > 0) parallel = Math.min(n, 16);
          i++;
        } else {
          suites.push(parts[i]);
        }
      }
      const runSuites = suites.length ? suites : ["Tests/Smoke.robot"];
      print(paneId, `$ robot ${runSuites.join(" ")}${parallel > 0 ? ` (-p ${parallel})` : ""}`);
      try {
        const out = await api.runTests(root, runSuites, [], "INFO", "", "Results/Reports", [], [], [], false, parallel);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rf") {
      // rf = robot framework CLI passthrough (bare `rf` prints versions).
      if (!arg) {
        await shell(paneId, "python -m robot --version");
      } else {
        print(paneId, `$ robot ${arg}`);
        try {
          const out = await api.runTests(root, arg.split(/\s+/), [], "INFO", "", "Results/Reports", [], [], [], false, 0);
          print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
        } catch (e: any) {
          print(paneId, String(e));
        }
      }
      return true;
    }
    if (head === "history" || head === "h") {
      if (arg.trim() === "clear") {
        setHist([]);
        storeHist(root, []);
        histIdx.current = {};
        print(paneId, t("terminal.histCleared"));
        return true;
      }
      const hq = arg.trim().toLowerCase();
      const list = hq ? hist.filter((h) => h.toLowerCase().includes(hq)) : hist;
      if (!list.length) {
        print(paneId, hq ? t("term.noResults", { n: arg.trim() }) : t("term.noHistory"));
        return true;
      }
      // Newest first, numbered so `!n` reruns the nth entry.
      print(paneId, ...list.map((x, i) => `${i + 1}. ${x}`));
      return true;
    }
    if (head === "env") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      print(paneId, `root: ${root}`, `cwd:  ${pane?.cwd ? `${root}/${pane.cwd}` : root}`, `env:  ${env}`);
      return true;
    }
    if (head === "reveal") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const fallback = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const target = arg ? `${root}/${arg.replace(/^\/+/, "").replace(/^~\//, "")}` : fallback;
      try {
        const [exists] = await api.pathsExist([target]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg || target }));
          return true;
        }
        const msg = await api.openPath(target);
        print(paneId, t("terminal.opened", { n: target }) + (msg ? ` — ${msg}` : ""));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tree") {
      // tree [dir] [depth] — project tree via the app backend.
      const parts = arg.split(/\s+/).filter(Boolean);
      let depth = 3;
      let dir = "";
      for (const q of parts) {
        if (/^\d+$/.test(q)) depth = Math.min(6, Math.max(1, Number(q)));
        else dir = q;
      }
      try {
        const nodes = await api.listTree(root);
        const relOf = (p: string) => (p === root ? "" : p.startsWith(`${root}/`) ? p.slice(root.length + 1) : p);
        const findDir = (n: TreeNode, rel: string): TreeNode | null => {
          if (relOf(n.path) === rel) return n;
          for (const c of n.children ?? []) {
            const hit = findDir(c, rel);
            if (hit) return hit;
          }
          return null;
        };
        const start = dir ? findDir(nodes, dir.replace(/^\/+/, "").replace(/\/+$/, "")) : nodes;
        if (!start) {
          print(paneId, t("terminal.noSuchPath", { n: dir }));
          return true;
        }
        const lines: string[] = [dir || ".", ""].filter(Boolean);
        const walk = (n: TreeNode, d: number, prefix: string) => {
          const kids = (n.children ?? []).slice().sort((a, b) => Number(b.is_dir) - Number(a.is_dir) || a.name.localeCompare(b.name));
          for (const c of kids) {
            if (lines.length >= 200) break;
            lines.push(`${prefix}${c.is_dir ? "▸ " : "· "}${c.name}${c.is_dir ? "/" : ""}`);
            if (c.is_dir && d > 1) walk(c, d - 1, `${prefix}  `);
          }
        };
        walk(start, depth, "");
        if (lines.length >= 200) lines.push("… (capped at 200 entries)");
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cat") {
      const [name, nStr] = arg.split(/\s+/);
      if (!name) {
        print(paneId, t("term.usageCat", { n: "cat <file> [lines]" }));
        return true;
      }
      const n = Math.min(500, Math.max(1, Number(nStr) || 60));
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        print(paneId, ...lines.slice(0, n).join("\n").slice(0, 6000).split("\n"));
        if (lines.length > n) print(paneId, `… (${lines.length - n} more lines)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rm") {
      if (!arg) {
        print(paneId, t("term.usageRm", { n: "rm <path>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("terminal.confirmDelete", { n: arg }));
        if (!ok) return true;
        await api.deletePath(`${root}/${arg.replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, t("term.deleted", { n: arg }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mv") {
      const [src, dst] = arg.split(/\s+/);
      if (!src || !dst) {
        print(paneId, t("term.usageMv", { n: "mv <src> <dest dir>" }));
        return true;
      }
      try {
        const next = await api.movePath(`${root}/${src.replace(/^\/+/, "")}`, `${root}/${dst.replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, `moved → ${next}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cp") {
      const [src, dst] = arg.split(/\s+/);
      if (!src || !dst) {
        print(paneId, t("term.usageCp", { n: "cp <src> <dst>" }));
        return true;
      }
      try {
        const content = await api.readFile(`${root}/${src.replace(/^\/+/, "")}`);
        await api.createFile(`${root}/${dst.replace(/^\/+/, "")}`, null, content);
        onChanged();
        print(paneId, t("term.createdFile", { n: dst }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "open") {
      if (!arg) {
        print(paneId, t("term.usageOpen", { n: "open <file>" }));
        return true;
      }
      if (!onOpenFile) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      const abs = `${root}/${arg.replace(/^\/+/, "")}`;
      try {
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg }));
          return true;
        }
        const info = await api.fileInfo(abs).catch(() => null);
        if (info?.is_dir) {
          print(paneId, t("term.isDir", { n: arg }));
          return true;
        }
        onOpenFile(abs);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tests") {
      const suite = arg || "Tests/Smoke.robot";
      try {
        const list = await api.listTests(`${root}/${suite.replace(/^\/+/, "")}`);
        if (!list.length) {
          print(paneId, t("terminal.noTests", { n: suite }));
          return true;
        }
        print(paneId, `${suite} — ${list.length} test(s):`, ...list.slice(0, 100).map((x, i) => `${i + 1}. ${x.name}`));
        if (list.length > 100) print(paneId, `… (${list.length - 100} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "todo") {
      try {
        const items = await api.scanTodos(root, 60);
        if (!items.length) {
          print(paneId, t("notes.noTodos"));
          return true;
        }
        print(paneId, ...items.slice(0, 50).map((x) => `${x.file}:${x.line} [${x.kind}] ${x.text}`));
        if (items.length > 50) print(paneId, `… (${items.length - 50} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stats") {
      try {
        const s = await api.projectStats(root);
        const files = Object.values(s.files as Record<string, number>).reduce((a, b) => a + b, 0);
        const kw = Object.values(s.keywords_by_layer as Record<string, number>).reduce((a, b) => a + b, 0);
        const layers = Object.entries(s.keywords_by_layer as Record<string, number>)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([k, v]) => `${k} ${v}`)
          .join(" · ");
        print(paneId, `files: ${files} · keywords: ${kw} · variables: ${s.variables} · violations: ${s.violation_total}`);
        if (layers) print(paneId, layers);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tags") {
      try {
        const list = await api.projectTags(root);
        if (!list.length) {
          print(paneId, t("terminal.noTags"));
          return true;
        }
        print(paneId, ...list.slice(0, 15).map((x) => `${x.tag} ×${x.count}`));
        if (list.length > 15) print(paneId, `… (${list.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "docs") {
      try {
        const d = await api.projectDocs(root);
        print(paneId, `keywords: ${d.keywords_total} total, ${d.keywords_missing.length} missing docs`);
        print(paneId, `tests: ${d.tests_total} total, ${d.tests_missing.length} missing docs`);
        for (const m of [...d.keywords_missing, ...d.tests_missing].slice(0, 10)) {
          print(paneId, `  - ${m.name} (${m.file}:${m.line})`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "imports") {
      try {
        const list = await api.projectImports(root);
        const bad = list.flatMap((f) => f.imports.filter((i) => i.broken).map((i) => ({ ...i, file: f.file })));
        if (!bad.length) {
          print(paneId, "imports: all resolved ✓");
          return true;
        }
        print(paneId, `broken imports (${bad.length}):`);
        print(paneId, ...bad.slice(0, 40).map((b) => `  ${b.file}:${b.line} ${b.kind} ${b.path}`));
        if (bad.length > 40) print(paneId, `  … (${bad.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dupes") {
      try {
        const d = await api.projectDuplicates(root);
        if (!d.length) {
          print(paneId, "duplicates: none found ✓");
          return true;
        }
        print(paneId, `duplicates (${d.length}):`);
        for (const x of d.slice(0, 15)) {
          print(paneId, `  ${x.kind} "${x.name}" ×${x.defs.length} — ${x.defs.map((y) => `${y.file}:${y.line}`).join(", ")}`);
        }
        if (d.length > 15) print(paneId, `  … (${d.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "doctor") {
      try {
        const [s, imp, dup, doc, td] = await Promise.all([
          api.projectStats(root),
          api.projectImports(root),
          api.projectDuplicates(root),
          api.projectDocs(root),
          api.scanTodos(root, 200),
        ]);
        const broken = imp.flatMap((f) => f.imports).filter((i) => i.broken).length;
        const missing = doc.keywords_missing.length + doc.tests_missing.length;
        const kw = Object.values(s.keywords_by_layer as Record<string, number>).reduce((a, b) => a + b, 0);
        const files = Object.values(s.files as Record<string, number>).reduce((a, b) => a + b, 0);
        print(paneId, `health — files: ${files} · keywords: ${kw} · variables: ${s.variables}`);
        print(paneId, `layer violations: ${s.violation_total} · broken imports: ${broken} · duplicates: ${dup.length}`);
        print(paneId, `missing docs: ${missing} · todos: ${td.length >= 200 ? "200+" : td.length}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "suites") {
      try {
        const t = await api.listTree(root);
        const out: string[] = [];
        const walk = (n: TreeNode) => {
          for (const c of n.children ?? []) {
            if (out.length >= 60) return;
            if (c.name.endsWith(".robot")) {
              const rel = c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path;
              out.push(rel);
            } else if (c.is_dir) walk(c);
          }
        };
        walk(t);
        if (!out.length) {
          print(paneId, "no .robot suites found");
          return true;
        }
        print(paneId, `suites (${out.length}):`, ...out);
        if (out.length >= 60) print(paneId, "… (capped at 60)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "runs") {
      try {
        const r = await api.listRuns(root);
        if (!r.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        print(paneId, ...r.slice(0, 8).map((x) => {
          const total = x.passed + x.failed + x.skipped || 1;
          const pct = Math.round((100 * x.passed) / total);
          return `${x.failed ? "✗" : "✓"} ${pct}% · ✓${x.passed} ✗${x.failed}${x.skipped ? ` ○${x.skipped}` : ""} · ${x.suites.join(", ") || "suites"} · exit ${x.code} · ${new Date(x.ts * 1000).toLocaleString()}`;
        }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tidy" || head === "fmt") {
      if (!arg) {
        print(paneId, t("term.usageTidy", { n: "tidy <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
        const before = await api.readFile(abs);
        const { formatted, changed } = await api.tidyRobot(before);
        if (!changed) {
          print(paneId, `already tidy: ${arg}`);
          return true;
        }
        await api.writeFile(abs, formatted);
        onChanged();
        print(paneId, `tidied ${arg} (${changed} line(s))`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pythons") {
      try {
        const list = await api.listPythons(root);
        if (!list.length) {
          print(paneId, "no Python installations detected");
          return true;
        }
        print(paneId, ...list.map((p) => `${p.path} (${p.version}) [${p.source}]`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lib") {
      if (!arg) {
        print(paneId, t("term.usageLib", { n: "lib <LibraryName>" }));
        return true;
      }
      try {
        const lib = await api.libKeywords(undefined, arg.split(/\s+/)[0]);
        print(paneId, `${lib.name}${lib.version ? ` v${lib.version}` : ""} — ${lib.keywords.length} keyword(s):`);
        print(paneId, ...lib.keywords.slice(0, 40).map((k) => `  ${k.name}${k.args.length ? `    ${k.args.join("    ")}` : ""}`));
        if (lib.keywords.length > 40) print(paneId, `  … (${lib.keywords.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stop") {
      await stopPane(paneId);
      return true;
    }
    if (head === "st") {
      await shell(paneId, "git status -sb");
      return true;
    }
    if (head === "br") {
      await shell(paneId, "git branch --show-current");
      return true;
    }
    if (head === "lg") {
      await shell(paneId, "git log --oneline -10");
      return true;
    }
    if (head === "status") {
      await shell(paneId, "git status");
      return true;
    }
    if (head === "diff") {
      await shell(paneId, arg ? `git diff -- ${arg} | head -c 8000` : "git diff | head -c 8000", 8000);
      return true;
    }
    if (head === "tail") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const n = Math.min(500, Math.max(1, parseInt(parts[1] ?? "", 10) || 20));
      if (!name) {
        print(paneId, t("term.usageTail", { n: "tail <file> [lines]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        print(paneId, ...lines.slice(-n).join("\n").slice(-6000).split("\n"));
        if (lines.length > n) print(paneId, `… (showing last ${n} of ${lines.length})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "wc") {
      if (!arg) {
        print(paneId, t("term.usageWc", { n: "wc <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`);
        const lns = text.split("\n");
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        print(paneId, `${lns.length} lines · ${words} words · ${text.length} chars`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "b64") {
      if (!arg) {
        print(paneId, t("term.usageB64", { n: "b64 <text>" }));
        return true;
      }
      try {
        print(paneId, btoa(String.fromCharCode(...new TextEncoder().encode(arg))));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "unb64") {
      if (!arg) {
        print(paneId, t("term.usageUnb64", { n: "unb64 <text>" }));
        return true;
      }
      try {
        const bytes = Uint8Array.from(atob(arg.trim()), (c) => c.charCodeAt(0));
        print(paneId, new TextDecoder().decode(bytes));
      } catch {
        print(paneId, t("term.usageUnb64", { n: "unb64 <text>" }));
      }
      return true;
    }
    if (head === "token") {
      const n = Math.min(64, Math.max(1, parseInt(arg.trim(), 10) || 16));
      const buf = new Uint8Array(n);
      crypto.getRandomValues(buf);
      print(paneId, [...buf].map((b) => b.toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "find") {
      if (!arg) {
        print(paneId, t("term.usageFind", { n: "find <pattern>" }));
        return true;
      }
      try {
        const nodes = await api.listTree(root);
        const q = arg.toLowerCase();
        const out: string[] = [];
        const walk = (n: TreeNode) => {
          for (const c of n.children ?? []) {
            if (out.length >= 50) return;
            const rel = c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path;
            if (c.name.toLowerCase().includes(q)) out.push(rel + (c.is_dir ? "/" : ""));
            if (c.is_dir) walk(c);
          }
        };
        walk(nodes);
        if (!out.length) {
          print(paneId, t("term.noResults", { n: arg }));
          return true;
        }
        print(paneId, ...out);
        if (out.length >= 50) print(paneId, "… (capped at 50)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "findall" || head === "searchout") {
      const q = arg.trim().toLowerCase();
      if (!q) {
        print(paneId, "usage: findall <pattern>  (search every tab's scrollback)");
        return true;
      }
      const hits: string[] = [];
      outer: for (const t of terms) {
        for (const p of t.panes) {
          const lines = p.lines;
          for (let i = 0; i < lines.length; i++) {
            if (stripAnsiOutput(lines[i]).toLowerCase().includes(q)) {
              hits.push(`${t.name} · pane ${t.panes.indexOf(p) + 1} · L${i + 1}: ${stripAnsiOutput(lines[i]).trim().slice(0, 200)}`);
              if (hits.length >= 50) break outer;
            }
          }
        }
      }
      if (!hits.length) {
        print(paneId, t("term.noResults", { n: arg.trim() }));
        return true;
      }
      print(paneId, ...hits);
      if (hits.length >= 50) print(paneId, "… (capped at 50)");
      return true;
    }
    if (head === "grep") {
      if (!arg) {
        print(paneId, t("term.usageGrep", { n: "grep <text>" }));
        return true;
      }
      try {
        const hits = await api.searchText(root, arg);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg }));
          return true;
        }
        print(paneId, `${hits.length} hit(s) for "${arg}":`, ...hits.slice(0, 30).map((h) => `${h.file}:${h.line}: ${h.preview}`));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lint") {
      try {
        if (arg) {
          const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
          const [exists] = await api.pathsExist([abs]);
          if (!exists) {
            print(paneId, t("terminal.noSuchPath", { n: arg }));
            return true;
          }
          const d = await api.validateLayer(abs, root);
          if (!d.length) {
            print(paneId, `✓ clean: ${arg}`);
            return true;
          }
          print(paneId, `${arg} — ${d.length} issue(s):`, ...d.slice(0, 30).map((x) => `  L${x.line}: ${x.message}`));
          if (d.length > 30) print(paneId, `  … (${d.length - 30} more)`);
        } else {
          const all = await api.validateProject(root);
          const bad = all.filter((f) => f.diagnostics.length);
          const total = bad.reduce((a, f) => a + f.diagnostics.length, 0);
          if (!total) {
            print(paneId, "✓ layers clean");
            return true;
          }
          print(paneId, `layer issues: ${total} in ${bad.length} file(s)`);
          for (const f of bad.slice(0, 8)) {
            print(paneId, `  ${f.file}:`);
            for (const x of f.diagnostics.slice(0, 4)) print(paneId, `    L${x.line}: ${x.message}`);
          }
          if (bad.length > 8) print(paneId, `  … (${bad.length - 8} more files)`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dead") {
      try {
        const d = await api.findUnused(root);
        if (!d.length) {
          print(paneId, t("stats.noDead"));
          return true;
        }
        print(paneId, `possibly unused (${d.length}):`, ...d.slice(0, 30).map((x) => `  [${x.kind}] ${x.name} — ${x.source}:${x.line}`));
        if (d.length > 30) print(paneId, `  … (${d.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "info") {
      if (!arg) {
        print(paneId, t("term.usageInfo", { n: "info <path>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg }));
          return true;
        }
        const i = await api.fileInfo(abs);
        const when = i.modified ? new Date(i.modified * 1000).toLocaleString() : "—";
        print(paneId, `${i.name} — ${i.is_dir ? "folder" : `file${i.extension ? ` (.${i.extension})` : ""}`}`);
        print(paneId, `size: ${i.size.toLocaleString("en-US")} bytes · modified: ${when}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ren") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageRen", { n: "ren <old> <new>" }));
        return true;
      }
      try {
        await api.renamePath(`${root}/${parts[0].replace(/^\/+/, "")}`, `${root}/${parts[1].replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, t("term.renamed", { o: parts[0], n: parts[1] } as never));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "venv") {
      try {
        const py = await api.detectPython();
        const name = arg.split(/\s+/).filter(Boolean)[0];
        print(paneId, `creating venv with ${py.python}${name ? ` as ${name}` : ""}…`);
        const msg = await api.createVenv(root, py.python, name || undefined);
        onChanged();
        print(paneId, String(msg || "venv ready — pick it in the Env panel"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "py") {
      if (!arg) {
        print(paneId, t("term.usagePy", { n: "py <code>" }));
        return true;
      }
      await shell(paneId, `python3 -c "${arg.replace(/"/g, '\\"')}"`);
      return true;
    }
    if (head === "serve") {
      const port = /^\d+$/.test(arg.trim()) ? arg.trim() : "8000";
      print(paneId, t("terminal.serving", { n: port }));
      await shell(paneId, `python3 -m http.server ${port}`);
      return true;
    }
    if (head === "kw") {
      if (!onOpenBuilder) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      onOpenBuilder("kw");
      return true;
    }
    if (head === "tc") {
      if (!onOpenBuilder) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      onOpenBuilder("test");
      return true;
    }
    if (head === "uuid") {
      const n = Math.min(20, Math.max(1, parseInt(arg.trim(), 10) || 1));
      print(paneId, ...Array.from({ length: n }, () => generateUuid()));
      return true;
    }
    if (head === "pass") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const len = Math.min(64, Math.max(4, parseInt(parts[0] ?? "", 10) || 16));
      const symbols = !parts.some((p) => /^(nosym|plain|alnum)$/i.test(p));
      print(paneId, generatePassword(len, symbols));
      return true;
    }
    if (head === "mail") {
      const [f, l] = arg.split(/\s+/).filter(Boolean);
      print(paneId, `${generateUsername(f || "test", l || "user")}@example.test`);
      return true;
    }
    if (head === "phone") {
      const q = arg.trim().replace(/^\+/, "").toLowerCase();
      const all = COUNTRIES;
      const c = q
        ? all.find((x) => x.code.toLowerCase() === q || x.phone.replace(/\D/g, "") === q.replace(/\D/g, "")) ?? pick(all)
        : pick(all);
      print(paneId, generatePhone(c));
      return true;
    }
    if (head === "files") {
      try {
        const s = await api.projectStats(root);
        const entries = Object.entries(s.files as Record<string, number>).sort((a, b) => b[1] - a[1]);
        const total = entries.reduce((a, [, v]) => a + v, 0);
        print(paneId, `files: ${total}`, ...entries.map(([k, v]) => `  .${k} ×${v}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "df") {
      await shell(paneId, "git diff --stat");
      return true;
    }
    if (head === "fix") {
      if (!onFixAll) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      print(paneId, t("terminal.fixing"));
      onFixAll();
      return true;
    }
    if (head === "which") {
      if (!arg.trim()) {
        print(paneId, t("term.usageWhich", { n: "which <cmd>" }));
        return true;
      }
      const name = arg.trim().split(/\s+/)[0].toLowerCase();
      const hit = SLASH_BY_LEN.find((c) => c.cmd.toLowerCase() === name);
      if (hit) print(paneId, `${hit.cmd}: built-in — ${hit.desc}`);
      else print(paneId, `${name}: system shell command`);
      return true;
    }
    if (head === "jobs") {
      const all = terms.flatMap((x) => x.panes.map((p) => ({ term: x.name, pane: p })));
      print(paneId, ...all.map((x, i) => `${x.pane.id === focusPaneId ? "●" : "○"} ${x.term} · ${x.pane.cwd || "~"}${x.pane.busy ? " · running" : ""}`));
      return true;
    }
    if (head === "load" || head === "source") {
      if (!arg.trim()) {
        print(paneId, t("term.usageLoad", { n: "load <file>" }));
        return true;
      }
      if (loadDepth.current > 0) {
        print(paneId, t("term.noNested"));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg.trim() }));
          return true;
        }
        const text = await api.readFile(abs);
        const lines = text.split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith("#")).slice(0, 100);
        if (!lines.length) {
          print(paneId, t("term.noResults", { n: abs }));
          return true;
        }
        loadDepth.current += 1;
        try {
          for (const ln of lines) {
            print(paneId, `$ ${ln}`);
            if (await builtin(termId, paneId, ln)) continue;
            await shell(paneId, ln);
          }
        } finally {
          loadDepth.current -= 1;
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "coin") {
      print(paneId, generateCoinFlip().en);
      return true;
    }
    if (head === "dice") {
      const n = Math.min(100, Math.max(2, parseInt(arg.trim(), 10) || 6));
      print(paneId, generateDice(n));
      return true;
    }
    if (head === "pin") {
      print(paneId, String(Math.floor(1000 + Math.random() * 9000)));
      return true;
    }
    if (head === "lorem") {
      const n = Math.min(5, Math.max(1, parseInt(arg.trim(), 10) || 2));
      print(paneId, generateParagraph(n, "en").en);
      return true;
    }
    if (head === "slug") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSlug", { n: "slug <text>" }));
        return true;
      }
      print(paneId, toSnakeCase(arg.trim()) || arg.trim());
      return true;
    }
    if (head === "note") {
      const text = arg.trim();
      if (!text) {
        print(paneId, t("term.usageNote", { n: "note <text>" }));
        return true;
      }
      try {
        const now = Date.now();
        const all = loadNotes(root);
        const title = text.length > 60 ? `${text.slice(0, 60)}…` : text;
        storeNotes(root, [{ id: `${now}`, title, body: text, updated: now, created: now }, ...all]);
        window.dispatchEvent(new CustomEvent("easyrf:notes-changed", { detail: { root } }));
        print(paneId, t("term.noted", { n: title }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "notes") {
      const list = loadNotes(root);
      if (!list.length) {
        print(paneId, t("notes.empty"));
        return true;
      }
      const n = Math.min(20, Math.max(1, parseInt(arg.trim(), 10) || 10));
      print(paneId, ...list.slice(0, n).map((x) => `• ${x.title || t("notes.untitled")} — ${new Date(x.updated).toLocaleString()}`));
      return true;
    }
    if (head === "stash") {
      await shell(paneId, `git stash push -m "${arg.trim().replace(/"/g, "") || "easyrf"}"`);
      return true;
    }
    if (head === "pop") {
      await shell(paneId, "git stash pop");
      return true;
    }
    if (head === "undo") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUndo", { n: "undo <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("git.confirmDiscard", { n: arg.trim() }));
        if (!ok) return true;
        await shell(paneId, `git checkout -- ${arg.trim()}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "init") {
      await shell(paneId, "git init");
      return true;
    }
    if (head === "pyfile") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (!parts.length) {
        print(paneId, t("term.usagePyfile", { n: "pyfile <file> [args…]" }));
        return true;
      }
      try {
        const py = await api.detectPython();
        const abs = `${root}/${parts[0].replace(/^\/+/, "")}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: parts[0] }));
          return true;
        }
        await shell(paneId, `${py.python} "${abs}"${parts.length > 1 ? ` ${parts.slice(1).join(" ")}` : ""}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "report") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const r = all[0];
        const s = await api.resultsSummary(r.output_xml);
        const total = s.passed + s.failed + s.skipped;
        print(paneId, `last run — ✓${s.passed} ✗${s.failed} ○${s.skipped} (${total} tests), exit ${r.code}`);
        for (const su of s.suites.slice(0, 15)) {
          print(paneId, `  ${su.failed ? "✗" : "✓"} ${su.name} — ✓${su.passed} ✗${su.failed}`);
        }
        if (s.suites.length > 15) print(paneId, `  … (${s.suites.length - 15} more suites)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "replace") {
      const bar = arg.indexOf("|");
      if (bar < 0 || !arg.slice(0, bar).trim()) {
        print(paneId, t("term.usageReplace", { n: "replace <find> | <with> [--apply]" }));
        return true;
      }
      const apply = /\s--apply\s*$/.test(arg);
      const core = apply ? arg.replace(/\s*--apply\s*$/, "") : arg;
      const at = core.indexOf("|");
      const query = core.slice(0, at).trim();
      const replacement = core.slice(at + 1).trim();
      if (!query) {
        print(paneId, t("term.usageReplace", { n: "replace <find> | <with> [--apply]" }));
        return true;
      }
      try {
        const hits = await api.searchReplace(root, query, replacement, false, false, true);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: query }));
          return true;
        }
        if (!apply) {
          print(paneId, `dry run — ${hits.length} match(es) for "${query}":`);
          for (const h of hits.slice(0, 15)) print(paneId, `  ${h.file}:${h.line}: ${h.before} → ${h.after}`);
          if (hits.length > 15) print(paneId, `  … (${hits.length - 15} more)`);
          print(paneId, t("term.applyHint"));
          return true;
        }
        const ok = await confirmNative(t("terminal.confirmReplace", { n: hits.length }));
        if (!ok) return true;
        const res = await api.searchReplace(root, query, replacement, false, false, false);
        onChanged();
        print(paneId, t("term.replaced", { n: res.length }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ver") {
      await shell(paneId, "python3 --version && python -m robot --version");
      return true;
    }
    if (head === "pip") {
      const sub = (rest[0] ?? "").toLowerCase();
      if (sub === "install") {
        const pkgs = rest.slice(1).filter(Boolean);
        if (!pkgs.length) {
          print(paneId, t("term.usagePip", { n: "pip install <pkgs>" }));
          return true;
        }
        try {
          const py = await api.detectPython();
          print(paneId, `installing with ${py.python}…`);
          const msg = await api.pipInstall(py.python, pkgs);
          print(paneId, String(msg || "done"));
        } catch (e: any) {
          print(paneId, String(e));
        }
        return true;
      }
      // Bare `pip ...` runs in the shell, tracked and stoppable; bare `pip`
      // lists installed packages (same as the toolbar button).
      await shell(paneId, arg ? `pip ${arg}` : "pip list");
      return true;
    }
    if ((head === "python" || head === "python3") && !arg) {
      // A bare REPL would hang waiting on stdin (interactive programs are
      // unsupported) — point at the one-liner form instead.
      print(paneId, t("term.usagePy", { n: "py <code>" }));
      return true;
    }
    if (head === "gen") {
      const [name, sizeRaw] = arg.split(/\s+/).filter(Boolean);
      if (!name || !sizeRaw) {
        print(paneId, t("term.usageGen", { n: "gen <file> <size> (e.g. 10kb, 5mb)" }));
        return true;
      }
      const m = sizeRaw.toLowerCase().match(/^([\d.]+)(b|kb|mb|gb)?$/);
      const mult = m?.[2] === "gb" ? 1024 ** 3 : m?.[2] === "mb" ? 1024 ** 2 : m?.[2] === "kb" ? 1024 : 1;
      const bytes = Math.floor(Number(m?.[1] ?? NaN) * mult);
      if (!m || !Number.isFinite(bytes) || bytes <= 0 || bytes > 2 * 1024 ** 3) {
        print(paneId, t("term.usageGen", { n: "gen <file> <size> (e.g. 10kb, 5mb)" }));
        return true;
      }
      try {
        const out = await api.generateSizedFile(`${root}/${name.replace(/^\/+/, "")}`, bytes, null, false, null, null, null);
        onChanged();
        print(paneId, t("term.createdFile", { n: `${out.path} (${bytes} bytes)` }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stub") {
      if (!arg) {
        print(paneId, t("term.usageStub", { n: "stub <path>" }));
        return true;
      }
      try {
        const msg = await api.createStubFile(`${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`);
        onChanged();
        print(paneId, String(msg));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "disk") {
      try {
        const d = await api.projectDiskUsage(root);
        const human = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GiB` : n >= 1024 ** 2 ? `${(n / 1024 ** 2).toFixed(1)} MiB` : n >= 1024 ? `${(n / 1024).toFixed(0)} KiB` : `${n} B`);
        print(paneId, `disk: ${human(d.totalBytes)} · ${d.fileCount} files in ${d.dirCount} dirs`);
        const exts = Object.entries(d.byExt as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 8);
        if (exts.length) print(paneId, exts.map(([k, v]) => `.${k} ${human(v)}`).join(" · "));
        for (const l of (d.largest ?? []).slice(0, 5)) print(paneId, `  ${human(l.size)}  ${l.path}`);
        if (d.truncated) print(paneId, "… (truncated)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "sys") {
      try {
        const s = await api.systemStats();
        const gb = (n: number) => `${(n / 1024 ** 3).toFixed(1)} GiB`;
        print(paneId, `${s.os}${s.osVersion ? ` ${s.osVersion}` : ""} · ${s.cpu_count} CPUs @ ${Math.round(s.cpuUsage)}% · uptime ${(s.uptime / 3600).toFixed(1)}h`);
        print(paneId, `mem ${gb(s.memUsed)} / ${gb(s.memTotal)} · swap ${gb(s.swapUsed)} / ${gb(s.swapTotal)}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "health") {
      // Alias of the full project checkup.
      return builtin(termId, paneId, "doctor");
    }
    if (head === "robot") {
      return builtin(termId, paneId, `rf ${arg}`.trim());
    }
    if (head === "co") {
      if (!arg) {
        print(paneId, t("term.usageCo", { n: "co <branch>" }));
        return true;
      }
      await shell(paneId, `git checkout ${arg.split(/\s+/)[0]}`);
      return true;
    }
    if (head === "echo") {
      if (!arg) {
        print(paneId, t("term.usageEcho", { n: "echo <text>" }));
        return true;
      }
      print(paneId, arg);
      return true;
    }
    if (head === "sleep" || head === "wait") {
      const secs = parseFloat(arg.trim());
      if (!Number.isFinite(secs) || secs <= 0 || secs > 300) {
        print(paneId, t("term.usageSleep", { n: "sleep <secs>" }));
        return true;
      }
      const total = Math.min(secs, 300) * 1000;
      const token = { cancelled: false };
      const prevSleeper = sleepers.current.get(paneId);
      sleepers.current.set(paneId, token);
      print(paneId, t("term.sleeping", { n: String(secs) }));
      const step = 100;
      let elapsed = 0;
      while (elapsed < total) {
        await new Promise((r) => setTimeout(r, Math.min(step, total - elapsed)));
        if (token.cancelled) break;
        elapsed += step;
      }
      if (prevSleeper) sleepers.current.set(paneId, prevSleeper);
      else sleepers.current.delete(paneId);
      print(paneId, token.cancelled ? t("term.cancelled") : t("term.sleepDone", { n: String(secs) }));
      return true;
    }
    if (head === "freeze") {
      try {
        const py = await api.detectPython().catch(() => null);
        await shell(paneId, py?.python ? `${py.python} -m pip freeze` : "pip freeze", 8000);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "branches") {
      try {
        const bs = await api.gitBranches(root);
        if (!bs.length) {
          print(paneId, t("term.noResults", { n: "branches" }));
          return true;
        }
        print(paneId, ...bs.map((b) => `${b.current ? "*" : " "} ${b.name}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "commit") {
      if (!arg.trim()) {
        print(paneId, t("term.usageCommit", { n: "commit <message>" }));
        return true;
      }
      try {
        const msg = await api.gitCommit(root, arg.trim());
        print(paneId, String(msg || t("term.committed", { n: arg.trim() })));
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cheat") {
      print(
        paneId,
        "nav: cd <dir> · .. · ~ · pwd · tree · ls",
        "run: rn [suites] [-p N] · test · rf [args] · rerun [failed] · runs · report",
        "find: grep <text> · find <pat> · findall <pat> · usages <kw> · doc <kw> · var [filter]",
        "git: st · status · diff · br · branches · co <b> · lg · stash · pop · commit <msg> · push · pull · fetch · amend",
        "files: cat · open · add file · mkdir · cp · mv · rm · ren · info · reveal · backup",
        "tools: tidy · lint · doctor · fix · serve · py · pyfile · pip install · venv",
        "data: uuid · pass · mail · phone · coin · dice · pin · lorem · slug · token · b64",
        "term: help · which · echo · sleep · jobs · load · repeat · export · calc · cheat · theme · design · fontsize",
        "more: kws · organize · renkw · renvar · schema · config · failed · logs · head · upper · lower · date · rand · pick · envs · varsets · procs"
      );
      return true;
    }
    if (head === "doc") {
      if (!arg.trim()) {
        print(paneId, t("term.usageDoc", { n: "doc <keyword>" }));
        return true;
      }
      try {
        const q = arg.trim().toLowerCase();
        const idx = await api.indexWorkspace(root);
        const exact = idx.keywords.find((k) => k.name.toLowerCase() === q);
        const hit = exact ?? idx.keywords.find((k) => k.name.toLowerCase().includes(q));
        if (!hit) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, `${hit.name} — ${hit.source}:${hit.line}`);
        if (hit.args?.length) print(paneId, `args: ${hit.args.join(", ")}`);
        print(paneId, hit.doc?.trim() || t("term.noDoc"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "var") {
      try {
        const q = arg.trim().toLowerCase();
        const idx = await api.indexWorkspace(root);
        const all = q ? idx.variables.filter((v) => `${v.name} ${v.value}`.toLowerCase().includes(q)) : idx.variables;
        if (!all.length) {
          print(paneId, t("term.noResults", { n: arg.trim() || "variables" }));
          return true;
        }
        print(paneId, ...all.slice(0, 50).map((v) => `${v.name} = ${v.value}  (${v.source})`));
        if (all.length > 50) print(paneId, `… (${all.length - 50} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "usages") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUsages", { n: "usages <name>" }));
        return true;
      }
      try {
        const hits = await api.findUsages(root, arg.trim());
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, ...hits.slice(0, 30).map((h) => `${h.file}:${h.line}  ${h.preview.trim()}`));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rerun") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const latest = all[0];
        const failedOnly = /^(failed|fail|f)$/i.test(arg.trim().split(/\s+/)[0] ?? "");
        if (failedOnly) {
          const names = await api.failedTests(latest.output_xml);
          if (!names.length) {
            print(paneId, t("toast.noFailed"));
            return true;
          }
          const suites = latest.suites.length ? latest.suites : ["Tests"];
          print(paneId, `$ robot ${suites.join(" ")} --failed (${names.length} tests)`);
          const out = await api.runTests(root, suites, latest.vars ?? [], latest.log_level ?? "INFO", "", "Results/Reports", names, [], [], false, 0);
          print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
        } else {
          const suites = latest.suites.length ? latest.suites : ["Tests"];
          print(paneId, `$ robot ${suites.join(" ")} (rerun)`);
          const out = await api.runTests(root, suites, latest.vars ?? [], latest.log_level ?? "INFO", "", "Results/Reports", [], [], [], false, 0);
          print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kws") {
      if (!arg.trim()) {
        print(paneId, t("term.usageKws", { n: "kws <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const parsed = await api.parseFile(abs);
        if (!parsed.keywords.length) {
          print(paneId, t("term.noResults", { n: abs }));
          return true;
        }
        print(paneId, ...parsed.keywords.slice(0, 50).map((k) => `${k.name}(${(k.args ?? []).join(", ")}) — :${k.line}`));
        if (parsed.keywords.length > 50) print(paneId, `… (${parsed.keywords.length - 50} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "organize") {
      if (!arg.trim()) {
        print(paneId, t("term.usageOrganize", { n: "organize <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const r = await api.organizeImports(root, abs);
        onChanged();
        if (!r.removed.length) print(paneId, `organized ${abs} — already clean`);
        else {
          print(paneId, `organized ${abs} — removed: ${r.removed.join(", ")}`);
          if (r.kept.length) print(paneId, `kept: ${r.kept.join(", ")}`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "renkw" || head === "renvar") {
      const bar = arg.indexOf("|");
      if (bar < 0 || !arg.slice(0, bar).trim()) {
        print(paneId, t(head === "renkw" ? "term.usageRenkw" : "term.usageRenvar", { n: `${head} <old> | <new> [--apply]` }));
        return true;
      }
      const apply = /\s--apply\s*$/.test(arg);
      const core = apply ? arg.replace(/\s*--apply\s*$/, "") : arg;
      const at = core.indexOf("|");
      const oldName = core.slice(0, at).trim();
      const newName = core.slice(at + 1).trim();
      if (!oldName || !newName) {
        print(paneId, t(head === "renkw" ? "term.usageRenkw" : "term.usageRenvar", { n: `${head} <old> | <new> [--apply]` }));
        return true;
      }
      try {
        const rename = head === "renkw" ? api.renameKeyword : api.renameVariable;
        const dry = await rename(root, oldName, newName, true);
        const total = dry.reduce((s, d) => s + d.replacements, 0);
        if (!dry.length || !total) {
          print(paneId, t("term.noResults", { n: oldName }));
          return true;
        }
        if (!apply) {
          print(paneId, `dry run — rename "${oldName}" → "${newName}" (${total} occurrence(s)):`);
          for (const d of dry.slice(0, 15)) print(paneId, `  ${d.file} (+${d.replacements})`);
          if (dry.length > 15) print(paneId, `  … (${dry.length - 15} more files)`);
          print(paneId, t("term.applyHint"));
          return true;
        }
        const ok = await confirmNative(t("terminal.confirmReplace", { n: total }));
        if (!ok) return true;
        const res = await rename(root, oldName, newName, false);
        onChanged();
        print(paneId, t("term.replaced", { n: res.reduce((s, d) => s + d.replacements, 0) }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "schema") {
      try {
        const s = await api.executionSchema(root);
        print(paneId, s.path || "(no schema file)");
        if (!s.vars.length) {
          print(paneId, t("term.noResults", { n: "variables" }));
          return true;
        }
        print(paneId, ...s.vars.slice(0, 50).map((v) => `${v.name} = ${v.default}  [${v.token}]`));
        if (s.vars.length > 50) print(paneId, `… (${s.vars.length - 50} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "config") {
      try {
        const c = await api.readProjectConfig(root);
        print(paneId, `python: ${c.easyrf.python.path || "(auto)"}`);
        print(paneId, `log level: ${c.easyrf.run.log_level} · output: ${c.easyrf.run.output_dir || "(default)"} · env: ${c.easyrf.run.env || "(none)"}`);
        print(paneId, `variable sets: ${c.easyrf.variable_sets.length} · env presets: ${c.easyrf.envs.length} · main library: ${c.easyrf.run.main_library || "(none)"}`);
        print(paneId, `robot.toml: ${c.robot_toml ? "yes" : "no"} · easyrf.json: ${c.easyrf_exists ? "yes" : "no"}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "failed") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const names = await api.failedTests(all[0].output_xml);
        if (!names.length) {
          print(paneId, t("toast.noFailed"));
          return true;
        }
        print(paneId, `${names.length} failed test(s):`);
        print(paneId, ...names.slice(0, 30).map((n) => `  ✗ ${n}`));
        if (names.length > 30) print(paneId, `  … (${names.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "logs") {
      const n = Math.min(50, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const files = await api.listResults(root);
        if (!files.length) {
          print(paneId, t("term.noResults", { n: "logs" }));
          return true;
        }
        print(paneId, ...files.slice(0, n));
        if (files.length > n) print(paneId, `… (${files.length - n} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "head") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const n = Math.min(500, Math.max(1, parseInt(parts[1] ?? "", 10) || 20));
      if (!name) {
        print(paneId, t("term.usageHead", { n: "head <file> [lines]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        print(paneId, ...lines.slice(0, n).join("\n").slice(0, 6000).split("\n"));
        if (lines.length > n) print(paneId, `… (showing first ${n} of ${lines.length})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "calc") {
      const expr = arg.trim();
      if (!expr || !/^[0-9+\-*/%().\s]*$/.test(expr)) {
        print(paneId, t("term.usageCalc", { n: "calc 2*(3+4)" }));
        return true;
      }
      try {
        const val: unknown = new Function(`return (${expr})`)();
        if (typeof val !== "number" || !Number.isFinite(val)) throw new Error("invalid expression");
        print(paneId, String(val));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "upper") {
      if (!arg) {
        print(paneId, t("term.usageUpper", { n: "upper <text>" }));
        return true;
      }
      print(paneId, arg.toUpperCase());
      return true;
    }
    if (head === "lower") {
      if (!arg) {
        print(paneId, t("term.usageLower", { n: "lower <text>" }));
        return true;
      }
      print(paneId, arg.toLowerCase());
      return true;
    }
    if (head === "push") {
      try {
        const msg = await api.gitPush(root);
        print(paneId, String(msg || "pushed"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pull") {
      try {
        const msg = await api.gitPull(root);
        onChanged();
        print(paneId, String(msg || "pulled"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "fetch") {
      try {
        const msg = await api.gitFetch(root);
        print(paneId, String(msg || "fetched"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "amend") {
      try {
        const msg = await api.gitAmend(root, arg.trim() || undefined);
        onChanged();
        print(paneId, String(msg || "amended"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "uncommit") {
      try {
        const ok = await confirmNative(t("term.confirmUncommit"));
        if (!ok) return true;
        const msg = await api.gitUncommit(root);
        onChanged();
        print(paneId, String(msg || "uncommitted — changes kept"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "backup") {
      if (!arg.trim()) {
        print(paneId, t("term.usageBackup", { n: "backup <file>" }));
        return true;
      }
      try {
        const rel = arg.trim().split(/\s+/)[0].replace(/^\/+/, "");
        const content = await api.readFile(`${root}/${rel}`);
        const d = new Date();
        const pad = (x: number) => String(x).padStart(2, "0");
        const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
        await api.writeFile(`${root}/${rel}.bak-${stamp}`, content);
        onChanged();
        print(paneId, t("term.backedUp", { n: `${rel}.bak-${stamp}` }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "date") {
      print(paneId, new Date().toLocaleString());
      return true;
    }
    if (head === "rand") {
      const nums = arg.split(/\s+/).filter(Boolean);
      let lo = 1;
      let hi = 100;
      if (nums.length === 1) hi = Math.floor(Number(nums[0]));
      else if (nums.length >= 2) {
        lo = Math.floor(Number(nums[0]));
        hi = Math.floor(Number(nums[1]));
      }
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo || hi - lo > 1e9) {
        print(paneId, t("term.usageRand", { n: "rand [min max]" }));
        return true;
      }
      print(paneId, String(lo + Math.floor(Math.random() * (hi - lo + 1))));
      return true;
    }
    if (head === "pick") {
      const opts = arg.split(/\s+/).filter(Boolean);
      if (!opts.length) {
        print(paneId, t("term.usagePick", { n: "pick <a> <b> …" }));
        return true;
      }
      print(paneId, opts[Math.floor(Math.random() * opts.length)]);
      return true;
    }
    if (head === "envs") {
      try {
        const c = await api.readProjectConfig(root);
        if (!c.easyrf.envs.length) {
          print(paneId, t("term.noResults", { n: "envs" }));
          return true;
        }
        print(paneId, ...c.easyrf.envs.map((e) => `${e.name} — ${e.python || "auto"} · ${e.log_level} · ${e.suites.length} suite(s)`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "varsets") {
      try {
        const c = await api.readProjectConfig(root);
        if (!c.easyrf.variable_sets.length) {
          print(paneId, t("term.noResults", { n: "variable sets" }));
          return true;
        }
        print(paneId, ...c.easyrf.variable_sets.map((v) => `${v.name} (${v.vars.length}): ${v.vars.slice(0, 5).join(" ")}${v.vars.length > 5 ? " …" : ""}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "procs") {
      const n = Math.min(30, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const ps = await api.processSnapshot();
        const top = [...ps].sort((a, b) => b.cpuUsage - a.cpuUsage).slice(0, n);
        if (!top.length) {
          print(paneId, t("term.noResults", { n: "processes" }));
          return true;
        }
        print(paneId, ...top.map((p) => `${p.pid} ${p.name} — cpu ${p.cpuUsage.toFixed(1)}% · mem ${(p.memBytes / 1048576).toFixed(1)}MB`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stage") {
      try {
        const paths = arg.split(/\s+/).filter(Boolean);
        const msg = await api.gitStage(root, paths);
        onChanged();
        print(paneId, String(msg || (paths.length ? `staged: ${paths.join(", ")}` : "staged all")));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "unstage") {
      try {
        const paths = arg.split(/\s+/).filter(Boolean);
        const msg = await api.gitUnstage(root, paths);
        onChanged();
        print(paneId, String(msg || (paths.length ? `unstaged: ${paths.join(", ")}` : "unstaged all")));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "show") {
      const hash = arg.trim().split(/\s+/)[0];
      if (!hash) {
        print(paneId, t("term.usageShow", { n: "show <hash>" }));
        return true;
      }
      try {
        const out = await api.gitShow(root, hash);
        print(paneId, stripAnsi(out).slice(0, 6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "revert") {
      const hash = arg.trim().split(/\s+/)[0];
      if (!hash) {
        print(paneId, t("term.usageRevert", { n: "revert <hash>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmRevert", { n: hash }));
        if (!ok) return true;
        const msg = await api.gitRevert(root, hash);
        onChanged();
        print(paneId, String(msg || `reverted ${hash}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "delbr") {
      const name = arg.trim().split(/\s+/)[0];
      if (!name) {
        print(paneId, t("term.usageDelbr", { n: "delbr <branch>" }));
        return true;
      }
      try {
        const msg = await api.gitDeleteBranch(root, name);
        onChanged();
        print(paneId, String(msg || `deleted branch ${name}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "relink") {
      const [oldP, newP] = arg.split(/\s+/).filter(Boolean);
      if (!oldP || !newP) {
        print(paneId, t("term.usageRelink", { n: "relink <old-path> <new-path>" }));
        return true;
      }
      try {
        const res = await api.updateImports(root, oldP, newP);
        const total = res.reduce((s, d) => s + d.replacements, 0);
        if (!res.length || !total) {
          print(paneId, t("term.noResults", { n: oldP }));
          return true;
        }
        onChanged();
        print(paneId, `relinked ${oldP} → ${newP} (${total} replacement(s)):`);
        for (const d of res.slice(0, 15)) print(paneId, `  ${d.file} (+${d.replacements})`);
        if (res.length > 15) print(paneId, `  … (${res.length - 15} more files)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "get") {
      const url = arg.trim().split(/\s+/)[0];
      if (!url || !/^https?:\/\//i.test(url)) {
        print(paneId, t("term.usageGet", { n: "get <url>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 15);
        print(paneId, `${r.status} ${r.status_text} · ${r.elapsed_ms}ms · ${r.size} bytes`);
        const body = r.body ?? "";
        if (body) print(paneId, ...body.slice(0, 4000).split("\n"));
        if (body.length > 4000) print(paneId, `… (truncated, ${body.length - 4000} more chars)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "len") {
      if (!arg) {
        print(paneId, t("term.usageLen", { n: "len <text>" }));
        return true;
      }
      print(paneId, `${arg.length} chars · ${arg.trim().split(/\s+/).length} words`);
      return true;
    }
    if (head === "timer") {
      if (!arg.trim()) {
        print(paneId, t("term.usageTimer", { n: "timer <command>" }));
        return true;
      }
      const cmd = arg.trim();
      const t0 = Date.now();
      if (!(await builtin(termId, paneId, cmd))) await shell(paneId, cmd);
      print(paneId, `⏱ ${Date.now() - t0}ms`);
      return true;
    }
    if (head === "watch") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const secs = parseFloat(parts[0] ?? "");
      const cmd = parts.slice(1).join(" ").trim();
      if (!Number.isFinite(secs) || secs < 1 || secs > 3600 || !cmd) {
        print(paneId, t("term.usageWatch", { n: "watch <secs> <command>" }));
        return true;
      }
      if (watchDepth.current > 0) {
        print(paneId, t("term.noNested"));
        return true;
      }
      const token = { cancelled: false };
      const prev = sleepers.current.get(paneId);
      sleepers.current.set(paneId, token);
      watchDepth.current += 1;
      try {
        let i = 0;
        while (!token.cancelled) {
          i += 1;
          print(paneId, `— watch #${i} · $ ${cmd} —`);
          if (await builtin(termId, paneId, cmd)) {
            // handled as a built-in
          } else {
            await shell(paneId, cmd);
          }
          if (token.cancelled) break;
          const total = Math.min(secs, 3600) * 1000;
          let e = 0;
          while (e < total) {
            await new Promise((r) => setTimeout(r, Math.min(250, total - e)));
            if (token.cancelled) break;
            e += 250;
          }
        }
      } finally {
        watchDepth.current -= 1;
        if (prev) sleepers.current.set(paneId, prev);
        else sleepers.current.delete(paneId);
      }
      print(paneId, t("term.cancelled"));
      return true;
    }
    if (head === "dryrun") {
      const suites = arg ? arg.split(/\s+/) : ["Tests/Smoke.robot"];
      print(paneId, `$ robot --dryrun ${suites.join(" ")}`);
      try {
        const out = await api.runTests(root, suites, [], "INFO", "", "Results/Reports", [], [], [], true, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rtag") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (!parts.length) {
        print(paneId, t("term.usageRtag", { n: "rtag <tag> [suites…]" }));
        return true;
      }
      const tag = parts[0];
      const suites = parts.slice(1).length ? parts.slice(1) : ["Tests"];
      print(paneId, `$ robot --include ${tag} ${suites.join(" ")}`);
      try {
        const out = await api.runTests(root, suites, [], "INFO", "", "Results/Reports", [], [tag], [], false, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "graph") {
      const n = Math.min(60, Math.max(1, parseInt(arg.trim(), 10) || 20));
      try {
        const g = await api.gitGraph(root, n);
        if (!g.length) {
          print(paneId, t("term.noResults", { n: "commits" }));
          return true;
        }
        print(paneId, ...g.map((c) => `* ${c.hash.slice(0, 7)}${c.refs.length ? ` [${c.refs.join(", ")}]` : ""} — ${c.message} (${c.author})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "flog") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageFlog", { n: "flog <file>" }));
        return true;
      }
      try {
        const commits = await api.gitFileLog(root, rel, 20);
        if (!commits.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...commits.map((c) => `${c.hash.slice(0, 7)} — ${c.message} (${c.author}, ${c.date})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stashes") {
      try {
        const list = await api.gitStashList(root);
        if (!list.length) {
          print(paneId, t("term.noResults", { n: "stashes" }));
          return true;
        }
        print(paneId, ...list.map((s) => `#${s.index} ${s.message}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "delstash") {
      const idx = arg.trim() ? parseInt(arg.trim().split(/\s+/)[0], 10) : 0;
      if (!Number.isInteger(idx) || idx < 0) {
        print(paneId, t("term.noResults", { n: arg.trim() }));
        return true;
      }
      try {
        const ok = await confirmNative(t("git.confirmDropStash"));
        if (!ok) return true;
        const msg = await api.gitStashDrop(root, idx);
        onChanged();
        print(paneId, String(msg || `dropped stash #${idx}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pushtags") {
      try {
        const ok = await confirmNative(t("git.confirmPushTags"));
        if (!ok) return true;
        const msg = await api.gitPushTags(root);
        print(paneId, String(msg || "tags pushed"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "addvar") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0];
      const name = parts[1];
      const value = parts.slice(2).join(" ");
      if (!file || !name || !value) {
        print(paneId, t("term.usageAddvar", { n: "addvar <file> <NAME> <value>" }));
        return true;
      }
      try {
        await api.addVariable(`${root}/${file.replace(/^\/+/, "")}`, name, value);
        onChanged();
        print(paneId, t("term.varAdded", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rmblock") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0];
      const kindRaw = (parts[1] ?? "").toLowerCase();
      const name = parts.slice(2).join(" ");
      if (!file || !kindRaw || !name) {
        print(paneId, t("term.usageRmblock", { n: "rmblock <file> <keyword|test> <name>" }));
        return true;
      }
      const kind = /^(test|tests|tc)$/.test(kindRaw) ? "test" : "keyword";
      try {
        const ok = await confirmNative(t("terminal.confirmDelete", { n: name }));
        if (!ok) return true;
        const removed = await api.removeBlock(`${root}/${file.replace(/^\/+/, "")}`, kind, name);
        if (!removed) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        onChanged();
        print(paneId, t("term.deleted", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "browser") {
      try {
        const py = await api.detectPython();
        print(paneId, t("term.browserInit"));
        const msg = await api.rfbrowserInit(py.python);
        print(paneId, String(msg || "done"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "whoami") {
      await shell(paneId, "git config user.name; git config user.email");
      return true;
    }
    if (head === "title") {
      if (!arg) {
        print(paneId, t("term.usageTitle", { n: "title <text>" }));
        return true;
      }
      print(paneId, arg.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()));
      return true;
    }
    if (head === "clip") {
      if (!arg) {
        print(paneId, t("term.usageClip", { n: "clip <text>" }));
        return true;
      }
      try {
        await navigator.clipboard.writeText(arg);
      } catch {
        void copyFallback(arg);
      }
      setCopiedPane(paneId);
      setTimeout(() => setCopiedPane((cur) => (cur === paneId ? "" : cur)), 1500);
      print(paneId, t("term.clipped"));
      return true;
    }
    if (head === "post") {
      const space = arg.search(/\s/);
      const url = space < 0 ? "" : arg.slice(0, space);
      const bodyText = space < 0 ? "" : arg.slice(space).trim();
      let validJson = false;
      if (url && bodyText) {
        try {
          JSON.parse(bodyText);
          validJson = true;
        } catch {
          validJson = false;
        }
      }
      if (!url || !/^https?:\/\//i.test(url) || !validJson) {
        print(paneId, t("term.usagePost", { n: "post <url> <json>" }));
        return true;
      }
      try {
        const r = await httpSend("POST", url, [["Content-Type", "application/json"]], [], bodyText, 15);
        print(paneId, `${r.status} ${r.status_text} · ${r.elapsed_ms}ms · ${r.size} bytes`);
        const body = r.body ?? "";
        if (body) print(paneId, ...body.slice(0, 4000).split("\n"));
        if (body.length > 4000) print(paneId, `… (truncated, ${body.length - 4000} more chars)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "apply") {
      const idx = arg.trim() ? parseInt(arg.trim().split(/\s+/)[0], 10) : 0;
      if (!Number.isInteger(idx) || idx < 0) {
        print(paneId, t("term.noResults", { n: arg.trim() }));
        return true;
      }
      try {
        const msg = await api.gitStashApply(root, idx);
        onChanged();
        print(paneId, String(msg || `applied stash #${idx}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "restree") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const tree = await api.reportTree(all[0].output_xml);
        const lines: string[] = [`last run — ${tree.total_tests} tests`];
        const walk = (suites: ReportSuite[], depth: number) => {
          for (const s of suites) {
            if (lines.length >= 40) return;
            lines.push(`${"  ".repeat(depth)}▸ ${s.name}`);
            for (const tst of s.tests.slice(0, 12)) {
              const icon = tst.status === "PASS" ? "✓" : tst.status === "FAIL" ? "✗" : "○";
              lines.push(`${"  ".repeat(depth + 1)}${icon} ${tst.name}`);
            }
            if (s.tests.length > 12) lines.push(`${"  ".repeat(depth + 1)}… (${s.tests.length - 12} more)`);
            walk(s.suites, depth + 1);
          }
        };
        walk(tree.root.suites, 0);
        if (lines.length >= 40) lines.push("… (capped at 40 lines)");
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cfiles") {
      const hash = arg.trim().split(/\s+/)[0];
      if (!hash) {
        print(paneId, t("term.usageCfiles", { n: "cfiles <hash>" }));
        return true;
      }
      try {
        const files = await api.gitCommitFiles(root, hash);
        if (!files.length) {
          print(paneId, t("term.noResults", { n: hash }));
          return true;
        }
        print(paneId, ...files.slice(0, 30).map((f) => `${f.status} ${f.path}`));
        if (files.length > 30) print(paneId, `… (${files.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "scaffold") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const dest = parts[0]?.replace(/^\/+/, "");
      const tpl = (parts[1] ?? "browser").toLowerCase();
      const known = ["browser", "selenium", "api", "simple", "data", "minimal"];
      if (!dest || !known.includes(tpl)) {
        print(paneId, t("term.usageScaffold", { n: "scaffold <dir> [browser|selenium|api|simple|data|minimal]" }));
        return true;
      }
      try {
        await api.scaffoldNewProject(`${root}/${dest}`, tpl, []);
        onChanged();
        print(paneId, `scaffolded ${dest} (${tpl})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "newwin") {
      try {
        const p = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
        const msg = await api.openNewWindow(p ? `${root}/${p}` : undefined);
        print(paneId, String(msg || "opened new window"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dupe") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageDupe", { n: "dupe <file>" }));
        return true;
      }
      try {
        const slash = rel.lastIndexOf("/");
        const dot = rel.lastIndexOf(".");
        const hasExt = dot > slash;
        const base = hasExt ? rel.slice(0, dot) : rel;
        const ext = hasExt ? rel.slice(dot) : "";
        let dest = `${base} copy${ext}`;
        let i = 2;
        while ((await api.pathsExist([`${root}/${dest}`]))[0]) {
          dest = `${base} copy ${i}${ext}`;
          i += 1;
          if (i > 99) throw new Error("too many copies");
        }
        const content = await api.readFile(`${root}/${rel}`);
        await api.createFile(`${root}/${dest}`, null, content);
        onChanged();
        print(paneId, t("term.duplicated", { n: dest }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "empty") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageEmpty", { n: "empty <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmEmpty", { n: rel }));
        if (!ok) return true;
        await api.writeFile(`${root}/${rel}`, "");
        onChanged();
        print(paneId, t("term.emptied", { n: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "append") {
      const space = arg.search(/\s/);
      const file = (space < 0 ? "" : arg.slice(0, space)).replace(/^\/+/, "");
      const text = space < 0 ? "" : arg.slice(space).trim();
      if (!file || !text) {
        print(paneId, t("term.usageAppend", { n: "append <file> <text>" }));
        return true;
      }
      try {
        const cur = await api.readFile(`${root}/${file}`).catch(() => "");
        await api.writeFile(`${root}/${file}`, `${cur}${cur && !cur.endsWith("\n") ? "\n" : ""}${text}\n`);
        onChanged();
        print(paneId, t("term.appended", { n: file }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "b64file") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageB64file", { n: "b64file <file>" }));
        return true;
      }
      try {
        const b64 = await api.readFileBase64(`${root}/${rel}`);
        print(paneId, b64.slice(0, 6000) || "(empty)");
        if (b64.length > 6000) print(paneId, `… (truncated, ${b64.length} total chars)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "color") {
      print(paneId, `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0").toUpperCase()}`);
      return true;
    }
    if (head === "ip") {
      const oct = () => Math.floor(Math.random() * 256);
      print(paneId, `${1 + Math.floor(Math.random() * 222)}.${oct()}.${oct()}.${1 + Math.floor(Math.random() * 254)}`);
      return true;
    }
    if (head === "roll") {
      const m = arg.trim().match(/^(\d+)d(\d+)$/i);
      const count = m ? Math.min(100, parseInt(m[1], 10)) : 0;
      const sides = m ? Math.min(1000, parseInt(m[2], 10)) : 0;
      if (!m || count < 1 || sides < 2) {
        print(paneId, t("term.usageRoll", { n: "roll 3d6" }));
        return true;
      }
      const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
      const total = rolls.reduce((a, b) => a + b, 0);
      print(paneId, count === 1 ? String(rolls[0]) : `${rolls.join(" + ")} = ${total}`);
      return true;
    }
    if (head === "stoprun") {
      try {
        const msg = await api.stopRun();
        print(paneId, `■ ${msg || "stopped"}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "libdoc") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const lib = parts[0];
      const kw = parts.slice(1).join(" ");
      if (!lib || !kw) {
        print(paneId, t("term.usageLibdoc", { n: "libdoc <Library> <keyword>" }));
        return true;
      }
      try {
        const info = await api.libKeywords(undefined, lib);
        const q = kw.toLowerCase();
        const hit = info.keywords.find((k) => k.name.toLowerCase() === q) ?? info.keywords.find((k) => k.name.toLowerCase().includes(q));
        if (!hit) {
          print(paneId, t("term.noResults", { n: kw }));
          return true;
        }
        print(paneId, `${hit.name} — ${info.name}`);
        if (hit.args?.length) print(paneId, `args: ${hit.args.join(", ")}`);
        print(paneId, hit.doc?.trim() || t("term.noDoc"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "outline") {
      if (!arg.trim()) {
        print(paneId, t("term.usageOutline", { n: "outline <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const opened = await api.openFileFull(abs, root);
        const lines: string[] = [abs];
        if (opened.imports.length) lines.push("imports:", ...opened.imports.slice(0, 10).map((im) => `  ${im.kind} ${im.path}`));
        if (opened.keywords.length) lines.push("keywords:", ...opened.keywords.slice(0, 20).map((k) => `  ${k.name} — :${k.line}`));
        if (opened.tests.length) lines.push("tests:", ...opened.tests.slice(0, 20).map((x) => `  ${x.name} — :${x.line}`));
        if (lines.length === 1) lines.push("(empty — no keywords, tests or imports)");
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "staged") {
      const file = arg.trim().split(/\s+/).filter(Boolean)[0];
      await shell(paneId, file ? `git diff --staged -- ${file} | head -c 8000` : "git diff --staged | head -c 8000", 8000);
      return true;
    }
    if (head === "sync") {
      try {
        const pulled = await api.gitPull(root);
        print(paneId, String(pulled || "pulled"));
        onChanged();
        const pushed = await api.gitPush(root);
        print(paneId, String(pushed || "pushed"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "wip") {
      try {
        const msg = arg.trim() || "WIP";
        await api.gitStage(root, []);
        const out = await api.gitCommit(root, msg);
        onChanged();
        print(paneId, String(out || t("term.committed", { n: msg })));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "alias") {
      const space = arg.search(/\s/);
      const name = (space < 0 ? arg : arg.slice(0, space)).trim().toLowerCase();
      const cmd = space < 0 ? "" : arg.slice(space).trim();
      if (!name || !cmd) {
        const aliases = loadAliases();
        const keys = Object.keys(aliases);
        if (!keys.length) {
          print(paneId, t("term.usageAlias", { n: "alias <name> <command>" }));
          return true;
        }
        print(paneId, ...keys.sort().map((k) => `${k} = ${aliases[k]}`));
        return true;
      }
      const aliases = loadAliases();
      aliases[name] = cmd;
      storeAliases(aliases);
      print(paneId, t("term.aliased", { n: name, v: cmd }));
      return true;
    }
    if (head === "aliases") {
      const aliases = loadAliases();
      const keys = Object.keys(aliases);
      if (!keys.length) {
        print(paneId, t("term.noResults", { n: "aliases" }));
        return true;
      }
      print(paneId, ...keys.sort().map((k) => `${k} = ${aliases[k]}`));
      return true;
    }
    if (head === "unalias") {
      const name = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!name) {
        print(paneId, t("term.usageUnalias", { n: "unalias <name>" }));
        return true;
      }
      const aliases = loadAliases();
      if (!aliases[name]) {
        print(paneId, t("term.noResults", { n: name }));
        return true;
      }
      delete aliases[name];
      storeAliases(aliases);
      print(paneId, t("term.unaliased", { n: name }));
      return true;
    }
    if (head === "jwt") {
      const token = arg.trim().split(/\s+/)[0];
      const parts = token?.split(".") ?? [];
      if (!token || parts.length !== 3) {
        print(paneId, t("term.usageJwt", { n: "jwt <token>" }));
        return true;
      }
      try {
        const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
        print(paneId, ...JSON.stringify(payload, null, 2).split("\n").slice(0, 40));
        if (typeof payload.exp === "number") print(paneId, `expires: ${new Date(payload.exp * 1000).toLocaleString()}`);
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "countdown") {
      const secs = Math.min(300, Math.max(1, parseInt(arg.trim(), 10) || 0));
      if (!Number.isFinite(secs) || secs < 1) {
        print(paneId, t("term.usageCountdown", { n: "countdown <secs>" }));
        return true;
      }
      const token = { cancelled: false };
      const prevSleeper = sleepers.current.get(paneId);
      sleepers.current.set(paneId, token);
      let i = secs;
      while (i > 0) {
        if (token.cancelled) break;
        print(paneId, String(i));
        const total = 1000;
        let e = 0;
        while (e < total) {
          await new Promise((r) => setTimeout(r, Math.min(250, total - e)));
          if (token.cancelled) break;
          e += 250;
        }
        i -= 1;
      }
      if (prevSleeper) sleepers.current.set(paneId, prevSleeper);
      else sleepers.current.delete(paneId);
      print(paneId, token.cancelled ? t("term.cancelled") : t("term.countdownDone"));
      return true;
    }
    if (head === "undoall") {
      try {
        const st = await api.gitStatus(root);
        const paths = [...st.staged.map((f) => f.path), ...st.unstaged.map((f) => f.path)];
        if (!paths.length) {
          print(paneId, t("term.noResults", { n: "changes" }));
          return true;
        }
        const ok = await confirmNative(t("term.confirmUndoAll", { n: paths.length }));
        if (!ok) return true;
        await api.gitDiscard(root, paths);
        onChanged();
        print(paneId, t("term.undone", { n: paths.length }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "runset") {
      const name = arg.trim();
      if (!name) {
        print(paneId, t("term.usageRunset", { n: "runset <preset>" }));
        return true;
      }
      try {
        const c = await api.readProjectConfig(root);
        const preset = c.easyrf.envs.find((e) => e.name.toLowerCase() === name.toLowerCase());
        if (!preset) {
          const avail = c.easyrf.envs.map((e) => e.name).join(", ");
          print(paneId, avail ? `unknown preset — available: ${avail}` : t("term.noResults", { n: "env presets" }));
          return true;
        }
        const suites = preset.suites.length ? preset.suites : ["Tests"];
        print(paneId, `$ robot ${suites.join(" ")} (preset: ${preset.name})`);
        const out = await api.runTests(root, suites, preset.vars ?? [], preset.log_level || "INFO", preset.python || "", preset.output_dir || "Results/Reports", preset.tests ?? [], preset.include_tags ?? [], preset.exclude_tags ?? [], false, preset.parallel ?? 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tpl") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const layer = parts[0];
      const name = parts.slice(1).join(" ");
      if (!layer || !name) {
        print(paneId, t("term.usageTpl", { n: "tpl <layer> <name>" }));
        return true;
      }
      try {
        const text = await api.keywordTemplate(layer, name);
        print(paneId, ...text.split("\n").slice(0, 40));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "getkw") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageGetkw", { n: "getkw <file> <name>" }));
        return true;
      }
      try {
        const block = await api.getKeywordBlock(`${root}/${file}`, name);
        if (!block) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        print(paneId, ...block.split("\n").slice(0, 60).join("\n").slice(0, 6000).split("\n"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "launch") {
      if (!arg.trim()) {
        print(paneId, t("term.usageLaunch", { n: "launch <path|url>" }));
        return true;
      }
      try {
        const target = arg.trim().split(/\s+/)[0];
        const abs = /:\/\//.test(target) ? target : `${root}/${target.replace(/^\/+/, "")}`;
        const msg = await api.openPath(abs);
        print(paneId, String(msg || `opened ${target}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "urlenc") {
      if (!arg) {
        print(paneId, t("term.usageUrlenc", { n: "urlenc <text>" }));
        return true;
      }
      print(paneId, encodeURIComponent(arg));
      return true;
    }
    if (head === "urldec") {
      if (!arg) {
        print(paneId, t("term.usageUrldec", { n: "urldec <text>" }));
        return true;
      }
      try {
        print(paneId, decodeURIComponent(arg));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "tac") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const n = Math.min(500, Math.max(1, parseInt(parts[1] ?? "", 10) || 20));
      if (!name) {
        print(paneId, t("term.usageTac", { n: "tac <file> [lines]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        const tail = lines.slice(-n).reverse();
        print(paneId, ...tail.join("\n").slice(0, 6000).split("\n"));
        if (lines.length > n) print(paneId, `… (showing last ${n} of ${lines.length}, reversed)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "count") {
      if (!arg.trim()) {
        print(paneId, t("term.usageCount", { n: "count <text>" }));
        return true;
      }
      try {
        const hits = await api.searchText(root, arg.trim());
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        const byFile = new Map<string, number>();
        for (const h of hits) byFile.set(h.file, (byFile.get(h.file) ?? 0) + 1);
        const entries = [...byFile.entries()].sort((a, b) => b[1] - a[1]);
        print(paneId, `${hits.length} match(es) in ${entries.length} file(s):`);
        print(paneId, ...entries.slice(0, 15).map(([f, c]) => `  ${f} (${c})`));
        if (entries.length > 15) print(paneId, `  … (${entries.length - 15} more files)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pushd") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePushd", { n: "pushd <dir>" }));
        return true;
      }
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const cur = pane?.cwd ?? "";
      const r = resolveCd(cur, arg);
      if (!r.ok) {
        print(paneId, `pushd: ${r.err}`);
        return true;
      }
      if (r.rel) {
        try {
          const [exists] = await api.pathsExist([`${root}/${r.rel}`]);
          if (!exists) {
            print(paneId, `pushd: no such directory: ${r.rel}`);
            return true;
          }
        } catch {
          // existence check unavailable — switch anyway
        }
      }
      const stack = dirStack.current[paneId] ?? [];
      stack.push(cur);
      dirStack.current[paneId] = stack.slice(-20);
      updatePane(paneId, (p) => ({ ...p, cwd: r.rel }));
      print(paneId, r.rel ? `${root}/${r.rel}` : root);
      return true;
    }
    if (head === "popd") {
      const stack = dirStack.current[paneId] ?? [];
      if (!stack.length) {
        print(paneId, t("term.emptyStack"));
        return true;
      }
      const prev = stack.pop()!;
      dirStack.current[paneId] = stack;
      updatePane(paneId, (p) => ({ ...p, cwd: prev }));
      print(paneId, prev ? `${root}/${prev}` : root);
      return true;
    }
    if (head === "dirs") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const stack = dirStack.current[paneId] ?? [];
      const cur = pane?.cwd ?? "";
      print(paneId, `* ${cur ? `${root}/${cur}` : root}`, ...stack.map((d) => `  ${d ? `${root}/${d}` : root}`));
      return true;
    }
    if (head === "passphrase") {
      const words = ["acorn", "bison", "cinder", "drift", "ember", "flint", "grove", "harbor", "ivory", "jungle", "karma", "lumen", "meadow", "north", "onyx", "prairie", "quartz", "river", "sable", "timber", "umbra", "valley", "willow", "xenon", "yarrow", "zephyr"];
      const n = Math.min(12, Math.max(1, parseInt(arg.trim(), 10) || 4));
      const picks = Array.from({ length: n }, () => words[Math.floor(Math.random() * words.length)]);
      print(paneId, picks.join("-"));
      return true;
    }
    if (head === "ai") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAi", { n: "ai <question>" }));
        return true;
      }
      await askAi(arg.trim());
      return true;
    }
    if (head === "set") {
      const parts = arg.split(/\s+/);
      const key = (parts[0] ?? "").toLowerCase();
      const value = parts.slice(1).join(" ").trim();
      if (!["python", "loglevel", "outputdir", "env"].includes(key) || !value) {
        print(paneId, t("term.usageSet", { n: "set <python|loglevel|outputdir|env> <value>" }));
        return true;
      }
      if (key === "loglevel" && !/^(TRACE|DEBUG|INFO|WARN|ERROR)$/i.test(value)) {
        print(paneId, t("term.usageSet", { n: "set loglevel <TRACE|DEBUG|INFO|WARN|ERROR>" }));
        return true;
      }
      try {
        const cfg = await api.readProjectConfig(root);
        if (key === "python") cfg.easyrf.python.path = value;
        else if (key === "loglevel") cfg.easyrf.run.log_level = value.toUpperCase();
        else if (key === "outputdir") cfg.easyrf.run.output_dir = value;
        else cfg.easyrf.run.env = value;
        await api.writeEasyrfConfig(root, cfg.easyrf);
        print(paneId, t("term.setDone", { n: key, v: value }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stopall") {
      let stopped = 0;
      sleepers.current.forEach((s) => { s.cancelled = true; });
      for (const term of terms) {
        for (const p of term.panes) {
          if (p.busy && p.runId) {
            stopped += 1;
            try {
              await api.stopShell(p.runId);
            } catch { /* ignore */ }
          }
        }
      }
      sleepers.current.clear();
      print(paneId, stopped ? `■ stopped ${stopped} job(s)` : t("term.noJobs"));
      return true;
    }
    if (head === "timeout") {
      const parts = arg.split(/\s+/);
      const secs = parseFloat(parts[0] ?? "");
      const cmd = parts.slice(1).join(" ").trim();
      if (!Number.isFinite(secs) || secs < 1 || secs > 600 || !cmd) {
        print(paneId, t("term.usageTimeout", { n: "timeout <secs> <command>" }));
        return true;
      }
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const runId = nextId("run");
      updatePane(paneId, (p) => ({ ...p, runId }));
      try {
        let timer: ReturnType<typeof setTimeout> | null = null;
        const timeoutP = new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            void api.stopShell(runId).catch(() => {});
            reject(new Error(`timed out after ${secs}s`));
          }, secs * 1000);
        });
        const r = (await Promise.race([api.runShellTracked(dir, cmd, runId), timeoutP])) as { output: string; code: number };
        if (timer) clearTimeout(timer);
        print(paneId, `(exit ${r.code})`, stripAnsi(r.output) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "retry") {
      const parts = arg.split(/\s+/);
      const n = Math.min(5, Math.max(1, parseInt(parts[0] ?? "", 10) || 0));
      const cmd = parts.slice(1).join(" ").trim();
      if (!n || !cmd) {
        print(paneId, t("term.usageRetry", { n: "retry <n> <command>" }));
        return true;
      }
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
      try {
        let code = 1;
        let out = "";
        for (let i = 1; i <= n; i++) {
          print(paneId, `— try ${i}/${n} · $ ${cmd} —`);
          const runId = nextId("run");
          updatePane(paneId, (p) => ({ ...p, runId }));
          const r = await api.runShellTracked(dir, cmd, runId);
          code = r.code;
          out = stripAnsi(r.output) || "(no output)";
          if (code === 0) break;
        }
        print(paneId, `(exit ${code})`, out);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "trend") {
      const n = Math.min(30, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        print(paneId, ...all.slice(0, n).reverse().map((r) => `${new Date(r.ts * 1000).toLocaleDateString()} ✓${r.passed} ✗${r.failed} ○${r.skipped} (exit ${r.code})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "last") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const r = all[0];
        const ms = r.ts < 1e12 ? r.ts * 1000 : r.ts;
        const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
        const ago = s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`;
        print(paneId, `last run ${ago} — ✓${r.passed} ✗${r.failed} ○${r.skipped} (exit ${r.code})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "reload") {
      onChanged();
      print(paneId, t("term.reloaded"));
      return true;
    }
    if (head === "full") {
      print(paneId, "$ robot Tests (full)");
      try {
        const out = await api.runTests(root, ["Tests"], [], "INFO", "", "Results/Reports", [], [], [], false, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "filetags") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFiletags", { n: "filetags <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const opened = await api.openFileFull(abs, root);
        if (!opened.tests.length) {
          print(paneId, t("terminal.noTests", { n: abs }));
          return true;
        }
        const counts = new Map<string, number>();
        for (const x of opened.tests) for (const tag of x.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
        if (!counts.size) {
          print(paneId, t("terminal.noTags"));
          return true;
        }
        print(paneId, ...[...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([tag, c]) => `  ${tag} (${c})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "address") {
      const num = 1 + Math.floor(Math.random() * 999);
      const streets = ["Maple", "Oak", "Cedar", "Pine", "Elm", "Birch", "Willow", "Aspen"];
      const kinds = ["St", "Ave", "Rd", "Blvd", "Ln"];
      const cities = ["Springfield", "Riverton", "Lakeside", "Fairview", "Georgetown", "Milford"];
      print(paneId, `${num} ${streets[Math.floor(Math.random() * streets.length)]} ${kinds[Math.floor(Math.random() * kinds.length)]}, ${cities[Math.floor(Math.random() * cities.length)]}`);
      return true;
    }
    if (head === "epoch") {
      print(paneId, String(Math.floor(Date.now() / 1000)));
      return true;
    }
    if (head === "upstream") {
      try {
        const msg = await api.gitPushUpstream(root);
        print(paneId, String(msg || "upstream set"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ignore") {
      const pats = arg.split(/\s+/).filter(Boolean);
      if (!pats.length) {
        print(paneId, t("term.usageIgnore", { n: "ignore <pattern…>" }));
        return true;
      }
      try {
        const abs = `${root}/.gitignore`;
        const cur = await api.readFile(abs).catch(() => "");
        const have = new Set(cur.split("\n").map((l) => l.trim()));
        const fresh = pats.filter((p) => !have.has(p));
        if (!fresh.length) {
          print(paneId, t("term.noResults", { n: "new patterns" }));
          return true;
        }
        await api.writeFile(abs, `${cur}${cur && !cur.endsWith("\n") ? "\n" : ""}${fresh.join("\n")}\n`);
        onChanged();
        print(paneId, t("term.ignored", { n: fresh.join(", ") }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "readme") {
      try {
        const names = ["README.md", "README", "readme.md", "README.txt"];
        const found = await api.pathsExist(names.map((n) => `${root}/${n}`));
        const idx = found.findIndex(Boolean);
        if (idx < 0) {
          print(paneId, t("term.noResults", { n: "README" }));
          return true;
        }
        const text = await api.readFile(`${root}/${names[idx]}`);
        print(paneId, ...text.split("\n").slice(0, 80).join("\n").slice(0, 6000).split("\n"));
        if (text.split("\n").length > 80) print(paneId, "… (capped at 80 lines)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "findnote") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFindnote", { n: "findnote <text>" }));
        return true;
      }
      try {
        const q = arg.trim().toLowerCase();
        const hits = loadNotes(root).filter((x) => `${x.title} ${x.body}`.toLowerCase().includes(q));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, `${hits.length} note(s):`);
        print(paneId, ...hits.slice(0, 10).map((x) => `• ${x.title || "(untitled)"}: ${x.body.slice(0, 100)}${x.body.length > 100 ? "…" : ""}`));
        if (hits.length > 10) print(paneId, `… (${hits.length - 10} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "noteexport") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageNoteexport", { n: "noteexport <file>" }));
        return true;
      }
      try {
        const all = loadNotes(root);
        if (!all.length) {
          print(paneId, t("term.noResults", { n: "notes" }));
          return true;
        }
        const md = `# Notes\n\n${all.map((x) => `## ${x.title || "(untitled)"}\n\n${x.body}`).join("\n\n")}\n`;
        await api.writeFile(`${root}/${rel}`, md);
        onChanged();
        print(paneId, t("term.exported", { n: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "define") {
      const word = arg.trim().split(/\s+/)[0];
      if (!word || !/^[a-zA-Z-]+$/.test(word)) {
        print(paneId, t("term.usageDefine", { n: "define <word>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, [], [], undefined, 15);
        if (r.status !== 200) {
          print(paneId, t("term.noResults", { n: word }));
          return true;
        }
        const entries = JSON.parse(r.body) as { word?: string; phonetic?: string; meanings?: { partOfSpeech?: string; definitions?: { definition?: string }[] }[] }[];
        const first = entries[0];
        if (!first) {
          print(paneId, t("term.noResults", { n: word }));
          return true;
        }
        const lines = [`${first.word ?? word}${first.phonetic ? ` (${first.phonetic})` : ""}`];
        for (const m of first.meanings ?? []) {
          for (const d of (m.definitions ?? []).slice(0, 3)) {
            if (d.definition) lines.push(`  ${m.partOfSpeech ?? ""} — ${d.definition}`.trim());
            if (lines.length >= 11) break;
          }
          if (lines.length >= 11) break;
        }
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "headers") {
      const url = arg.trim().split(/\s+/)[0];
      if (!url || !/^https?:\/\//i.test(url)) {
        print(paneId, t("term.usageHeaders", { n: "headers <url>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 15);
        print(paneId, `${r.status} ${r.status_text} · ${r.elapsed_ms}ms`);
        for (const h of r.headers.slice(0, 30)) print(paneId, `  ${h.name}: ${h.value}`);
        if (r.headers.length > 30) print(paneId, `  … (${r.headers.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "sort") {
      const opts = arg.split(/\s+/).filter(Boolean);
      if (!opts.length) {
        print(paneId, t("term.usageSort", { n: "sort <items…>" }));
        return true;
      }
      print(paneId, opts.slice().sort((a, b) => a.localeCompare(b)).join(" "));
      return true;
    }
    if (head === "uniq") {
      const opts = arg.split(/\s+/).filter(Boolean);
      if (!opts.length) {
        print(paneId, t("term.usageUniq", { n: "uniq <items…>" }));
        return true;
      }
      print(paneId, [...new Set(opts)].join(" "));
      return true;
    }
    if (head === "join") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const sepRaw = parts[0];
      const items = parts.slice(1);
      if (!sepRaw || !items.length) {
        print(paneId, t("term.usageJoin", { n: "join <sep> <items…>" }));
        return true;
      }
      const sep = sepRaw === "\\n" ? "\n" : sepRaw;
      print(paneId, items.join(sep));
      return true;
    }
    if (head === "cut") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const sep = parts[0];
      const text = parts.slice(1).join(" ");
      if (!sep || !text) {
        print(paneId, t("term.usageCut", { n: "cut <sep> <text>" }));
        return true;
      }
      print(paneId, ...text.split(sep).slice(0, 30));
      return true;
    }
    if (head === "rot13") {
      if (!arg) {
        print(paneId, t("term.usageRot13", { n: "rot13 <text>" }));
        return true;
      }
      print(paneId, arg.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= "Z" ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
      }));
      return true;
    }
    if (head === "tidyall") {
      try {
        const tree = await api.listTree(root);
        const files: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (files.length >= 200) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (rel === ".git" || rel.startsWith(".git/")) continue;
              walk(c, rel);
            } else if (c.name.toLowerCase().endsWith(".robot")) {
              files.push(rel);
            }
          }
        };
        walk(tree, "");
        let edits = 0;
        const changed: string[] = [];
        for (const f of files.slice(0, 100)) {
          try {
            const content = await api.readFile(`${root}/${f}`);
            const r = await api.tidyRobot(content);
            if (r.changed > 0) {
              await api.writeFile(`${root}/${f}`, r.formatted);
              changed.push(f);
              edits += r.changed;
            }
          } catch { /* skip unreadable files */ }
        }
        if (changed.length) onChanged();
        print(paneId, `tidied ${changed.length}/${files.length} file(s)${edits ? `, ${edits} edit(s)` : ""}`);
        print(paneId, ...changed.slice(0, 15).map((f) => `  ✓ ${f}`));
        if (changed.length > 15) print(paneId, `  … (${changed.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "frequent") {
      const counts = new Map<string, number>();
      for (const h of hist) counts.set(h, (counts.get(h) ?? 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (!top.length) {
        print(paneId, t("term.noHistory"));
        return true;
      }
      print(paneId, ...top.map(([cmd, n], i) => `${i + 1}. ${cmd} (×${n})`));
      return true;
    }
    if (head === "shuffle") {
      const opts = arg.split(/\s+/).filter(Boolean);
      if (!opts.length) {
        print(paneId, t("term.usageShuffle", { n: "shuffle <items…>" }));
        return true;
      }
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      print(paneId, opts.join(" "));
      return true;
    }
    if (head === "draw") {
      const parts = arg.split(/\s+/).filter(Boolean).map(Number);
      const n = parts.length >= 1 && Number.isFinite(parts[0]) ? Math.floor(parts[0]) : 6;
      const max = parts.length >= 2 && Number.isFinite(parts[1]) ? Math.floor(parts[1]) : 50;
      if (n < 1 || max < 2 || n > max || max > 1000) {
        print(paneId, t("term.noResults", { n: arg.trim() || "draw" }));
        return true;
      }
      const pool = Array.from({ length: max }, (_, i) => i + 1);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      print(paneId, pool.slice(0, n).sort((a, b) => a - b).join(" "));
      return true;
    }
    if (head === "checksum") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageChecksum", { n: "checksum <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const bytes = new TextEncoder().encode(text);
        let h = 0xcbf29ce484222325n;
        for (const b of bytes) {
          h ^= BigInt(b);
          h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
        }
        print(paneId, h.toString(16).padStart(16, "0"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "syn") {
      const word = arg.trim().split(/\s+/)[0];
      if (!word || !/^[a-zA-Z-]+$/.test(word)) {
        print(paneId, t("term.usageSyn", { n: "syn <word>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(word)}&max=12`, [], [], undefined, 15);
        const list = JSON.parse(r.body) as { word?: string }[];
        const words = list.map((w) => w.word).filter(Boolean) as string[];
        if (!words.length) {
          print(paneId, t("term.noResults", { n: word }));
          return true;
        }
        print(paneId, words.join(", "));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "down") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const url = parts[0];
      const file = parts[1]?.replace(/^\/+/, "");
      if (!url || !/^https?:\/\//i.test(url) || !file) {
        print(paneId, t("term.usageDown", { n: "down <url> <file>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 30);
        if (r.status < 200 || r.status >= 300 || !r.body) {
          print(paneId, `${r.status} ${r.status_text} — nothing saved`);
          return true;
        }
        const ctype = r.headers.find((h) => h.name.toLowerCase() === "content-type")?.value ?? "";
        if (!/text|json|xml|javascript|yaml|toml|markdown/i.test(ctype) && ctype) {
          print(paneId, `refusing binary content (${ctype || "unknown type"})`);
          return true;
        }
        await api.writeFile(`${root}/${file}`, r.body);
        onChanged();
        print(paneId, t("term.downloaded", { n: `${file} (${r.size} bytes)` }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "put") {
      const space = arg.search(/\s/);
      const url = space < 0 ? "" : arg.slice(0, space);
      const bodyText = space < 0 ? "" : arg.slice(space).trim();
      let validJson = false;
      if (url && bodyText) {
        try {
          JSON.parse(bodyText);
          validJson = true;
        } catch {
          validJson = false;
        }
      }
      if (!url || !/^https?:\/\//i.test(url) || !validJson) {
        print(paneId, t("term.usagePut", { n: "put <url> <json>" }));
        return true;
      }
      try {
        const r = await httpSend("PUT", url, [["Content-Type", "application/json"]], [], bodyText, 15);
        print(paneId, `${r.status} ${r.status_text} · ${r.elapsed_ms}ms · ${r.size} bytes`);
        const body = r.body ?? "";
        if (body) print(paneId, ...body.slice(0, 4000).split("\n"));
        if (body.length > 4000) print(paneId, `… (truncated, ${body.length - 4000} more chars)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "latlon") {
      const lat = (Math.random() * 180 - 90).toFixed(4);
      const lon = (Math.random() * 360 - 180).toFixed(4);
      print(paneId, `${lat}, ${lon}`);
      return true;
    }
    if (head === "mac") {
      const g = () => Math.floor(Math.random() * 256).toString(16).padStart(2, "0").toUpperCase();
      print(paneId, `${g()}:${g()}:${g()}:${g()}:${g()}:${g()}`);
      return true;
    }
    if (head === "todos") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageTodos", { n: "todos <file>" }));
        return true;
      }
      try {
        const all = await api.scanTodos(root, 500);
        const hits = all.filter((x) => x.file === rel);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...hits.slice(0, 30).map((x) => `${x.file}:${x.line} [${x.kind}] ${x.text}`));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "clearall") {
      if (tfeat.confirmClear && terms.some((t) => t.panes.some((p) => p.lines.length))) {
        if (!(await confirmNative("Clear output in every pane?"))) return true;
      }
      setTerms((ts) => ts.map((x) => ({ ...x, panes: x.panes.map((p) => ({ ...p, lines: [], echoes: [] as number[], cleared: p.lines.length ? p.lines : p.cleared })) })));
      return true;
    }
    if (head === "review") {
      const base = arg.trim().split(/\s+/).filter(Boolean)[0] || "main";
      if (!/^[\w.\-/]+$/.test(base)) {
        print(paneId, t("term.usageReview", { n: "review [branch]" }));
        return true;
      }
      await shell(paneId, `git diff --stat ${base}...HEAD`, 6000);
      return true;
    }
    if (head === "conflicts") {
      try {
        const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
        const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
        const r = await api.runShellTracked(dir, "git diff --name-only --diff-filter=U", nextId("run"));
        const files = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter(Boolean);
        if (!files.length) {
          print(paneId, t("term.noConflicts"));
          return true;
        }
        print(paneId, ...files.slice(0, 30));
        if (files.length > 30) print(paneId, `… (${files.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "abortmerge") {
      try {
        const ok = await confirmNative(t("term.confirmAbortMerge"));
        if (!ok) return true;
        await shell(paneId, "git merge --abort");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "releases") {
      const n = Math.min(30, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const tags = await api.gitTags(root);
        if (!tags.length) {
          print(paneId, t("term.noResults", { n: "tags" }));
          return true;
        }
        const sorted = [...tags].sort((a, b) => (b.date < a.date ? -1 : 1));
        print(paneId, ...sorted.slice(0, n).map((x) => `${x.name}${x.date ? ` (${x.date})` : ""}`));
        if (sorted.length > n) print(paneId, `… (${sorted.length - n} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ahead") {
      try {
        const st = await api.gitStatus(root);
        print(paneId, `ahead ${st.ahead} · behind ${st.behind}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "recent") {
      const n = Math.min(10, Math.max(1, parseInt(arg.trim(), 10) || 5));
      try {
        const log = await api.gitLog(root, n);
        const files = new Set<string>();
        for (const c of log) {
          const cf = await api.gitCommitFiles(root, c.hash).catch(() => []);
          for (const f of cf) files.add(f.path);
        }
        if (!files.size) {
          print(paneId, t("term.noResults", { n: "recent changes" }));
          return true;
        }
        const list = [...files];
        print(paneId, `${list.length} file(s) in last ${log.length} commit(s):`);
        print(paneId, ...list.slice(0, 30));
        if (list.length > 30) print(paneId, `… (${list.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "authors") {
      try {
        const log = await api.gitLog(root, 200);
        const counts = new Map<string, number>();
        for (const c of log) counts.set(c.author || "(unknown)", (counts.get(c.author || "(unknown)") ?? 0) + 1);
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
        if (!top.length) {
          print(paneId, t("term.noResults", { n: "commits" }));
          return true;
        }
        print(paneId, ...top.map(([a, c], i) => `${i + 1}. ${a} (${c})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "teams") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(parts[0] ?? "", 10);
      const names = parts.slice(1);
      if (!Number.isInteger(n) || n < 2 || names.length < n) {
        print(paneId, t("term.usageTeams", { n: "teams <n> <names…>" }));
        return true;
      }
      const pool = names.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const groups: string[][] = Array.from({ length: n }, () => []);
      pool.forEach((name, i) => groups[i % n].push(name));
      print(paneId, ...groups.map((g, i) => `Team ${i + 1}: ${g.join(", ")}`));
      return true;
    }
    if (head === "standup") {
      await shell(paneId, "git log --since=yesterday --oneline -20", 4000);
      return true;
    }
    if (head === "bridge") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const sub = (parts[0] ?? "status").toLowerCase();
      try {
        if (sub === "status") {
          const s = await api.bridgeStatus();
          if (!s.running) {
            print(paneId, "bridge stopped");
            return true;
          }
          print(paneId, `bridge running :${s.port} — ${s.clients.length} client(s)`);
          print(paneId, ...s.clients.slice(0, 5).map((c) => `  ${c.browser || "client"}: ${c.title || c.url}`));
          if (s.clients.length > 5) print(paneId, `  … (${s.clients.length - 5} more)`);
        } else if (sub === "start") {
          const port = parseInt(parts[1] ?? "", 10);
          const p = await api.bridgeStart(Number.isFinite(port) ? port : undefined);
          print(paneId, `bridge started :${p}`);
        } else if (sub === "stop") {
          const msg = await api.bridgeStop();
          print(paneId, String(msg || "bridge stopped"));
        } else {
          print(paneId, t("term.usageBridge", { n: "bridge [status|start|stop]" }));
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cowsay") {
      if (!arg.trim()) {
        print(paneId, t("term.usageCowsay", { n: "cowsay <text>" }));
        return true;
      }
      const msg = arg.trim().slice(0, 60);
      const top = ` ${"_".repeat(msg.length + 2)}`;
      const mid = `< ${msg} >`;
      const bot = ` ${"-".repeat(msg.length + 2)}`;
      print(paneId, top, mid, bot, "        \\   ^__^", "         \\  (oo)\\_______", "            (__)\\       )\\/\\", "                ||----w |", "                ||     ||");
      return true;
    }
    if (head === "fortune") {
      const quotes = [
        "A passing test is a quiet test.",
        "Automate the boring; investigate the flaky.",
        "Green today, green tomorrow: commit small.",
        "The best locator is the one that never breaks.",
        "Flaky tests are just tests that want attention.",
        "Review the diff, trust the run.",
        "A tidy suite is a tidy mind.",
        "Page objects: because XPath breakups hurt.",
        "Run it once for joy, twice for certainty.",
        "Small suites, fast feedback.",
        "Yesterday's manual test is today's robot.",
        "Coverage is a compass, not a destination.",
      ];
      print(paneId, quotes[Math.floor(Math.random() * quotes.length)]);
      return true;
    }
    if (head === "slowest") {
      const n = Math.min(25, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const tree = await api.reportTree(all[0].output_xml);
        const rows: { label: string; ms: number; status: string }[] = [];
        const walk = (suites: ReportSuite[], prefix: string) => {
          for (const s of suites) {
            const path = prefix ? `${prefix} / ${s.name}` : s.name;
            for (const tst of s.tests) rows.push({ label: `${path} :: ${tst.name}`, ms: tst.elapsed_ms ?? 0, status: tst.status });
            walk(s.suites, path);
          }
        };
        walk(tree.root.suites, tree.root.name);
        if (!rows.length) {
          print(paneId, t("terminal.noTests", { n: "last run" }));
          return true;
        }
        rows.sort((a, b) => b.ms - a.ms);
        print(paneId, ...rows.slice(0, n).map((r) => `${r.ms}ms ${r.status === "FAIL" ? "✗" : r.status === "PASS" ? "✓" : "○"} ${r.label}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "flaky") {
      const n = Math.min(8, Math.max(2, parseInt(arg.trim(), 10) || 5));
      try {
        const runs = (await api.listRuns(root)).slice(0, n);
        if (runs.length < 2) {
          print(paneId, t("term.needRuns"));
          return true;
        }
        const byKey = new Map<string, Set<string>>();
        for (const r of runs) {
          try {
            const tree = await api.reportTree(r.output_xml);
            const walk = (suites: ReportSuite[], prefix: string) => {
              for (const s of suites) {
                const path = prefix ? `${prefix} / ${s.name}` : s.name;
                for (const tst of s.tests) {
                  const k = `${path} :: ${tst.name}`;
                  if (!byKey.has(k)) byKey.set(k, new Set());
                  byKey.get(k)!.add(tst.status);
                }
                walk(s.suites, path);
              }
            };
            walk(tree.root.suites, tree.root.name);
          } catch { /* skip unreadable reports */ }
        }
        const flaky = [...byKey.entries()].filter(([, s]) => s.has("PASS") && s.has("FAIL"));
        if (!flaky.length) {
          print(paneId, t("term.noFlaky"));
          return true;
        }
        print(paneId, `${flaky.length} flaky test(s) across ${runs.length} runs:`);
        print(paneId, ...flaky.slice(0, 20).map(([k]) => `  ~ ${k}`));
        if (flaky.length > 20) print(paneId, `  … (${flaky.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "findtest") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFindtest", { n: "findtest <pattern>" }));
        return true;
      }
      try {
        const q = arg.trim().toLowerCase();
        const tree = await api.listTree(root);
        const suites: string[] = [];
        const walk = (node: TreeNode) => {
          for (const c of node.children ?? []) {
            if (suites.length >= 30) return;
            if (c.name.endsWith(".robot")) {
              suites.push(c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path);
            } else if (c.is_dir) walk(c);
          }
        };
        walk(tree);
        const hits: string[] = [];
        for (const rel of suites) {
          if (!rel || hits.length >= 30) continue;
          try {
            const list = await api.listTests(`${root}/${rel}`);
            for (const x of list) {
              if (x.name.toLowerCase().includes(q)) hits.push(`${rel}:${x.line}  ${x.name}`);
              if (hits.length >= 30) break;
            }
          } catch { /* skip unreadable suites */ }
        }
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, ...hits);
        if (hits.length >= 30) print(paneId, "… (capped at 30)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "findkw") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFindkw", { n: "findkw <pattern>" }));
        return true;
      }
      try {
        const q = arg.trim().toLowerCase();
        const idx = await api.indexWorkspace(root);
        const hits = idx.keywords.filter((k) => k.name.toLowerCase().includes(q));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, ...hits.slice(0, 30).map((k) => `${k.name}(${(k.args ?? []).join(", ")}) — ${k.source}:${k.line}`));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lines") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const from = parseInt(parts[1] ?? "", 10);
      const to = parts[2] !== undefined ? parseInt(parts[2], 10) : from + 19;
      if (!file || !Number.isInteger(from) || from < 1 || !Number.isInteger(to) || to < from || to - from > 199) {
        print(paneId, t("term.usageLines", { n: "lines <file> <from> [to]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${file}`);
        const all = text.split("\n");
        const slice = all.slice(from - 1, to);
        if (!slice.length) {
          print(paneId, t("term.noResults", { n: `${file}:${from}-${to}` }));
          return true;
        }
        print(paneId, ...slice.map((l, i) => `${from + i}: ${l}`.slice(0, 300)));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "errors") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageErrors", { n: "errors <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const hits = text.split("\n").map((l, i) => ({ l, n: i + 1 })).filter((x) => /error|fail|exception|traceback/i.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noErrors"));
          return true;
        }
        print(paneId, `${hits.length} suspicious line(s) in ${rel}:`);
        print(paneId, ...hits.slice(0, 30).map((x) => `${x.n}: ${x.l}`.slice(0, 300)));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "untracked") {
      try {
        const st = await api.gitStatus(root);
        if (!st.untracked.length) {
          print(paneId, t("term.noUntracked"));
          return true;
        }
        print(paneId, ...st.untracked.slice(0, 30).map((f) => `? ${f}`));
        if (st.untracked.length > 30) print(paneId, `… (${st.untracked.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "modified") {
      try {
        const st = await api.gitStatus(root);
        const lines = [
          ...st.staged.map((f) => `● ${f.path} (staged)`),
          ...st.unstaged.map((f) => `● ${f.path}`),
        ];
        if (!lines.length) {
          print(paneId, t("term.clean"));
          return true;
        }
        print(paneId, ...lines.slice(0, 40));
        if (lines.length > 40) print(paneId, `… (${lines.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "bool") {
      print(paneId, Math.random() < 0.5 ? "True" : "False");
      return true;
    }
    if (head === "kebab") {
      const out = arg.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      if (!out) {
        print(paneId, t("term.usageKebab", { n: "kebab <text>" }));
        return true;
      }
      print(paneId, out);
      return true;
    }
    if (head === "camel") {
      const words = arg.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      if (!words.length) {
        print(paneId, t("term.usageCamel", { n: "camel <text>" }));
        return true;
      }
      print(paneId, words[0] + words.slice(1).map((w) => w[0].toUpperCase() + w.slice(1)).join(""));
      return true;
    }
    if (head === "constant") {
      const out = arg.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      if (!out) {
        print(paneId, t("term.usageConstant", { n: "constant <text>" }));
        return true;
      }
      print(paneId, out);
      return true;
    }
    if (head === "suitetime") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const tree = await api.reportTree(all[0].output_xml);
        const rows: { name: string; ms: number; count: number }[] = [];
        for (const s of tree.root.suites) {
          let ms = 0;
          let count = 0;
          const walk = (suites: ReportSuite[]) => {
            for (const x of suites) {
              for (const tst of x.tests) {
                ms += tst.elapsed_ms ?? 0;
                count += 1;
              }
              walk(x.suites);
            }
          };
          walk([s]);
          rows.push({ name: s.name, ms, count });
        }
        if (!rows.length) {
          print(paneId, t("terminal.noTests", { n: "last run" }));
          return true;
        }
        rows.sort((a, b) => b.ms - a.ms);
        print(paneId, ...rows.slice(0, 15).map((r) => `${(r.ms / 1000).toFixed(1)}s — ${r.name} (${r.count} tests)`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "skipped") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const tree = await api.reportTree(all[0].output_xml);
        const rows: string[] = [];
        const walk = (suites: ReportSuite[], prefix: string) => {
          for (const s of suites) {
            const path = prefix ? `${prefix} / ${s.name}` : s.name;
            for (const tst of s.tests) {
              if (tst.status !== "PASS" && tst.status !== "FAIL") rows.push(`${path} :: ${tst.name}`);
            }
            walk(s.suites, path);
          }
        };
        walk(tree.root.suites, tree.root.name);
        if (!rows.length) {
          print(paneId, t("term.noSkipped"));
          return true;
        }
        print(paneId, `${rows.length} skipped test(s):`);
        print(paneId, ...rows.slice(0, 30).map((r) => `  ○ ${r}`));
        if (rows.length > 30) print(paneId, `  … (${rows.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "untagged") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUntagged", { n: "untagged <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const opened = await api.openFileFull(abs, root);
        if (!opened.tests.length) {
          print(paneId, t("terminal.noTests", { n: abs }));
          return true;
        }
        const bare = opened.tests.filter((x) => !x.tags.length);
        if (!bare.length) {
          print(paneId, t("term.allTagged"));
          return true;
        }
        print(paneId, `${bare.length} untagged test(s) in ${abs}:`);
        print(paneId, ...bare.slice(0, 30).map((x) => `  ${x.name} — :${x.line}`));
        if (bare.length > 30) print(paneId, `  … (${bare.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "doccov") {
      try {
        const d = await api.projectDocs(root);
        const kwCovered = d.keywords_total - d.keywords_missing.length;
        const tCovered = d.tests_total - d.tests_missing.length;
        const pct = (c: number, t: number) => (t ? `${Math.round((c / t) * 100)}%` : "n/a");
        print(paneId, `keywords ${pct(kwCovered, d.keywords_total)} (${kwCovered}/${d.keywords_total}) · tests ${pct(tCovered, d.tests_total)} (${tCovered}/${d.tests_total})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "emptydirs") {
      try {
        const tree = await api.listTree(root);
        const out: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (out.length >= 30) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (!c.is_dir) continue;
            if (rel === ".git" || rel.startsWith(".git/") || c.name.startsWith(".")) continue;
            if (!c.children || !c.children.length) out.push(rel);
            else walk(c, rel);
          }
        };
        walk(tree, "");
        if (!out.length) {
          print(paneId, t("term.noEmptyDirs"));
          return true;
        }
        print(paneId, ...out.map((d) => `▸ ${d}/`));
        if (out.length >= 30) print(paneId, "… (capped at 30)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "loc") {
      try {
        const tree = await api.listTree(root);
        const files: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (files.length >= 300) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (rel === ".git" || rel.startsWith(".git/") || rel === "node_modules" || rel.startsWith("node_modules/")) continue;
              walk(c, rel);
            } else {
              files.push(rel);
            }
          }
        };
        walk(tree, "");
        const exts = [".robot", ".py", ".md", ".txt", ".json", ".yaml", ".yml", ".toml", ".ts", ".js"];
        const byExt = new Map<string, { files: number; lines: number }>();
        let largest = { path: "", lines: 0 };
        let counted = 0;
        for (const f of files.slice(0, 200)) {
          const dot = f.lastIndexOf(".");
          const ext = dot >= 0 ? f.slice(dot).toLowerCase() : "";
          if (!exts.includes(ext)) continue;
          try {
            const lines = (await api.readFile(`${root}/${f}`)).split("\n").length;
            const e = byExt.get(ext) ?? { files: 0, lines: 0 };
            e.files += 1;
            e.lines += lines;
            byExt.set(ext, e);
            counted += 1;
            if (lines > largest.lines) largest = { path: f, lines };
          } catch { /* skip unreadable */ }
        }
        if (!counted) {
          print(paneId, t("term.noResults", { n: "code files" }));
          return true;
        }
        print(paneId, ...[...byExt.entries()].sort((a, b) => b[1].lines - a[1].lines).map(([e, s]) => `  ${e}: ${s.files} file(s), ${s.lines} lines`));
        const total = [...byExt.values()].reduce((a, s) => a + s.lines, 0);
        print(paneId, `total: ${counted} file(s), ${total} lines · largest: ${largest.path} (${largest.lines})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "squash") {
      const parts = arg.split(/\s+/);
      const n = parseInt(parts[0] ?? "", 10);
      const msg = parts.slice(1).join(" ").trim();
      if (!Number.isInteger(n) || n < 2 || !msg || !/^[\w .,\-_:()!?]+$/.test(msg)) {
        print(paneId, t("term.usageSquash", { n: "squash <n> <message>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmSquash", { n }));
        if (!ok) return true;
        await shell(paneId, `git reset --soft HEAD~${n} && git commit -m "${msg}"`);
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "reflog") {
      await shell(paneId, "git reflog -15", 4000);
      return true;
    }
    if (head === "initials") {
      const words = arg.trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        print(paneId, t("term.usageInitials", { n: "initials <name>" }));
        return true;
      }
      print(paneId, words.map((w) => w[0]!.toUpperCase()).join(""));
      return true;
    }
    if (head === "birthdate") {
      const year = 1950 + Math.floor(Math.random() * 56);
      const month = 1 + Math.floor(Math.random() * 12);
      const day = 1 + Math.floor(Math.random() * new Date(year, month, 0).getDate());
      print(paneId, `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
      return true;
    }
    if (head === "myip") {
      try {
        const r = await httpSend("GET", "https://api.ipify.org", [], [], undefined, 10);
        print(paneId, (r.body ?? "").trim() || t("term.noResults", { n: "IP" }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "8ball") {
      if (!arg.trim()) {
        print(paneId, t("term.usage8ball", { n: "8ball <question>" }));
        return true;
      }
      const answers = [
        "It is certain.", "Without a doubt.", "Yes, definitely.", "Most likely.", "Outlook good.",
        "Signs point to yes.", "Reply hazy, try again.", "Ask again later.", "Cannot predict now.", "Concentrate and ask again.",
        "Don't count on it.", "My reply is no.", "Outlook not so good.", "Very doubtful.", "No.",
      ];
      print(paneId, answers[Math.floor(Math.random() * answers.length)]);
      return true;
    }
    if (head === "retest") {
      const parts = arg.split(/\s+/);
      const last = parts[parts.length - 1];
      const looksFile = parts.length > 1 && /\.robot$/i.test(last ?? "");
      const suite = looksFile ? parts.slice(1).join(" ") : "Tests";
      const name = looksFile ? parts[0] : arg.trim();
      if (!name) {
        print(paneId, t("term.usageRetest", { n: "retest <name> [suite.robot]" }));
        return true;
      }
      const suites = looksFile ? [suite] : ["Tests"];
      print(paneId, `$ robot --test "${name}" ${suites.join(" ")}`);
      try {
        const out = await api.runTests(root, suites, [], "INFO", "", "Results/Reports", [name], [], [], false, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "reflaky") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      let suite = "Tests";
      let n = 3;
      if (parts.length === 3) {
        suite = parts[1];
        n = parseInt(parts[2], 10);
      } else if (parts.length === 2) {
        if (/^\d+$/.test(parts[1])) n = parseInt(parts[1], 10);
        else suite = parts[1];
      }
      if (!name || !Number.isInteger(n) || n < 2 || n > 5) {
        print(paneId, t("term.usageReflaky", { n: "reflaky <test> [suite] [n=3]" }));
        return true;
      }
      try {
        let passed = 0;
        for (let i = 1; i <= n; i++) {
          print(paneId, `— run ${i}/${n} · ${name} —`);
          await api.runTests(root, [suite], [], "INFO", "", "Results/Reports", [name], [], [], false, 0);
          const latest = (await api.listRuns(root))[0];
          const ok = latest && latest.code === 0;
          if (ok) passed += 1;
          print(paneId, ok ? "✓ pass" : `✗ fail (exit ${latest?.code ?? "?"})`);
        }
        print(paneId, `${passed}/${n} passed${passed > 0 && passed < n ? " — flaky!" : passed === n ? " — solid" : " — failing"}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "jsonget") {
      const space = arg.search(/\s/);
      const file = (space < 0 ? "" : arg.slice(0, space)).replace(/^\/+/, "");
      const path = space < 0 ? "" : arg.slice(space).trim();
      if (!file || !path) {
        print(paneId, t("term.usageJsonget", { n: "jsonget <file> <a.b.0>" }));
        return true;
      }
      try {
        const data: unknown = JSON.parse(await api.readFile(`${root}/${file}`));
        let cur: unknown = data;
        for (const seg of path.split(".")) {
          if (cur === null || typeof cur !== "object") {
            cur = undefined;
            break;
          }
          cur = /^\d+$/.test(seg) ? (cur as unknown[])[Number(seg)] : (cur as Record<string, unknown>)[seg];
        }
        if (cur === undefined) {
          print(paneId, t("term.noResults", { n: path }));
          return true;
        }
        const out = typeof cur === "object" ? JSON.stringify(cur, null, 2) : String(cur);
        print(paneId, ...out.split("\n").slice(0, 30));
        if (out.split("\n").length > 30) print(paneId, "… (capped at 30 lines)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "broadcast") {
      if (!arg.trim()) {
        print(paneId, t("term.usageBroadcast", { n: "broadcast <command>" }));
        return true;
      }
      if (watchDepth.current > 0) {
        print(paneId, t("term.noNested"));
        return true;
      }
      const targets = terms
        .flatMap((x) => x.panes.map((p) => ({ termId: x.id, pane: p })))
        .filter((x) => !x.pane.busy)
        .slice(0, 6);
      if (!targets.length) {
        print(paneId, t("term.noIdle"));
        return true;
      }
      const cmd = arg.trim();
      watchDepth.current += 1;
      try {
        for (const x of targets) {
          print(x.pane.id, `$ ${cmd}`);
          try {
            if (!(await builtin(x.termId, x.pane.id, cmd))) await shell(x.pane.id, cmd);
          } finally {
            updatePane(x.pane.id, (p) => ({ ...p, runId: null }));
          }
        }
      } finally {
        watchDepth.current -= 1;
      }
      return true;
    }
    if (head === "latency") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const url = parts[0];
      const n = Math.min(5, Math.max(1, parseInt(parts[1] ?? "", 10) || 3));
      if (!url || !/^https?:\/\//i.test(url)) {
        print(paneId, t("term.usageLatency", { n: "latency <url> [n]" }));
        return true;
      }
      try {
        const times: number[] = [];
        for (let i = 0; i < n; i++) {
          const r = await httpSend("GET", url, [], [], undefined, 15);
          if (r.status < 200 || r.status >= 400) {
            print(paneId, `${r.status} ${r.status_text} — aborting`);
            return true;
          }
          times.push(r.elapsed_ms);
        }
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
        print(paneId, `${url} — avg ${avg}ms (min ${Math.min(...times)}, max ${Math.max(...times)}, n=${times.length})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cleanbranches") {
      const base = arg.trim().split(/\s+/).filter(Boolean)[0] || "main";
      if (!/^[\w.\-/]+$/.test(base)) {
        print(paneId, t("term.usageCleanBranches", { n: "cleanbranches [base]" }));
        return true;
      }
      try {
        const bs = await api.gitBranches(root);
        const current = bs.find((b) => b.current)?.name;
        const r = await api.runShellTracked(root, `git branch --merged ${base}`, nextId("run"));
        const merged = stripAnsi(r.output).split("\n").map((l) => l.replace(/^\*\s*/, "").trim()).filter(Boolean);
        const skip = new Set([base, "main", "master", current ?? ""]);
        const candidates = merged.filter((b) => !skip.has(b) && /^[\w.\-/]+$/.test(b));
        if (!candidates.length) {
          print(paneId, t("term.noMerged"));
          return true;
        }
        print(paneId, `merged into ${base}:`, ...candidates.slice(0, 20).map((b) => `  ${b}`));
        const ok = await confirmNative(t("term.confirmCleanBranches", { n: candidates.length }));
        if (!ok) return true;
        let dropped = 0;
        for (const b of candidates) {
          try {
            await api.gitDeleteBranch(root, b);
            dropped += 1;
          } catch { /* keep going */ }
        }
        onChanged();
        print(paneId, `deleted ${dropped}/${candidates.length} branch(es)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rep") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(parts[parts.length - 1] ?? "", 10);
      const text = parts.slice(0, -1).join(" ");
      if (!text || !Number.isInteger(n) || n < 1 || n > 100) {
        print(paneId, t("term.usageRep", { n: "rep <text> <n>" }));
        return true;
      }
      print(paneId, text.repeat(n).slice(0, 2000));
      return true;
    }
    if (head === "box") {
      if (!arg.trim()) {
        print(paneId, t("term.usageBox", { n: "box <text>" }));
        return true;
      }
      const msg = arg.trim().slice(0, 60);
      const bar = `+${"-".repeat(msg.length + 2)}+`;
      print(paneId, bar, `| ${msg} |`, bar);
      return true;
    }
    if (head === "rps") {
      const pick = arg.trim().split(/\s+/)[0]?.toLowerCase();
      const valid = ["rock", "paper", "scissors"];
      if (!valid.includes(pick)) {
        print(paneId, t("term.usageRps", { n: "rps <rock|paper|scissors>" }));
        return true;
      }
      const cpu = valid[Math.floor(Math.random() * 3)];
      const wins: Record<string, string> = { rock: "scissors", paper: "rock", scissors: "paper" };
      const verdict = pick === cpu ? "draw" : wins[pick] === cpu ? "you win" : "you lose";
      print(paneId, `you: ${pick} · cpu: ${cpu} — ${verdict}`);
      return true;
    }
    if (head === "sample") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(50, Math.max(1, parseInt(parts[1] ?? "", 10) || 5));
      if (!name) {
        print(paneId, t("term.usageSample", { n: "sample <file> [n]" }));
        return true;
      }
      try {
        const lines = (await api.readFile(`${root}/${name}`)).split("\n");
        const idx = lines.map((_, i) => i);
        for (let i = idx.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [idx[i], idx[j]] = [idx[j], idx[i]];
        }
        print(paneId, ...idx.slice(0, Math.min(n, lines.length)).sort((a, b) => a - b).map((i) => `${i + 1}: ${lines[i]}`.slice(0, 300)));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "today") {
      try {
        const all = await api.listRuns(root);
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const day = all.filter((r) => r.ts * 1000 >= start.getTime());
        if (!day.length) {
          print(paneId, t("term.noRunsToday"));
          return true;
        }
        const p = day.reduce((a, r) => a + r.passed, 0);
        const f = day.reduce((a, r) => a + r.failed, 0);
        const s = day.reduce((a, r) => a + r.skipped, 0);
        print(paneId, `${day.length} run(s) today — ✓${p} ✗${f} ○${s}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "passrate") {
      const n = Math.min(30, Math.max(1, parseInt(arg.trim(), 10) || 10));
      try {
        const all = await api.listRuns(root).catch(() => []);
        const runs = all.slice(0, n);
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const p = runs.reduce((a, r) => a + r.passed, 0);
        const f = runs.reduce((a, r) => a + r.failed, 0);
        const total = p + f;
        print(paneId, total ? `pass rate ${Math.round((p / total) * 100)}% (${p}/${total}, ${runs.length} runs)` : "no completed tests yet");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "topfail") {
      const n = Math.min(8, Math.max(2, parseInt(arg.trim(), 10) || 5));
      try {
        const runs = (await api.listRuns(root)).slice(0, n);
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const fails = new Map<string, number>();
        for (const r of runs) {
          try {
            const tree = await api.reportTree(r.output_xml);
            const walk = (suites: ReportSuite[], prefix: string) => {
              for (const s of suites) {
                const path = prefix ? `${prefix} / ${s.name}` : s.name;
                for (const tst of s.tests) {
                  if (tst.status === "FAIL") fails.set(`${path} :: ${tst.name}`, (fails.get(`${path} :: ${tst.name}`) ?? 0) + 1);
                }
                walk(s.suites, path);
              }
            };
            walk(tree.root.suites, tree.root.name);
          } catch { /* skip unreadable reports */ }
        }
        const top = [...fails.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
        if (!top.length) {
          print(paneId, t("term.noFailures"));
          return true;
        }
        print(paneId, ...top.map(([k, c]) => `✗${c} ${k}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kwsize") {
      if (!arg.trim()) {
        print(paneId, t("term.usageKwsize", { n: "kwsize <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const parsed = await api.parseFile(abs);
        if (!parsed.keywords.length) {
          print(paneId, t("term.noResults", { n: abs }));
          return true;
        }
        const rows: { name: string; lines: number }[] = [];
        for (const k of parsed.keywords.slice(0, 20)) {
          try {
            const block = await api.getKeywordBlock(abs, k.name).catch(() => null);
            rows.push({ name: k.name, lines: block ? block.split("\n").length : 0 });
          } catch { /* ignore */ }
        }
        rows.sort((a, b) => b.lines - a.lines);
        print(paneId, ...rows.map((r) => `${r.lines} lines — ${r.name}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "duplines") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageDuplines", { n: "duplines <file>" }));
        return true;
      }
      try {
        const counts = new Map<string, number>();
        for (const l of (await api.readFile(`${root}/${rel}`)).split("\n")) {
          const k = l.trim();
          if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
        }
        const dupes = [...counts.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 15);
        if (!dupes.length) {
          print(paneId, t("term.noDupes"));
          return true;
        }
        print(paneId, ...dupes.map(([l, c]) => `×${c} ${l.slice(0, 120)}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "trailspace") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageTrailspace", { n: "trailspace <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n").map((l, i) => ({ l, n: i + 1 })).filter((x) => /[ \t]+$/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noTrailing"));
          return true;
        }
        print(paneId, `${hits.length} line(s) with trailing whitespace in ${rel}:`);
        print(paneId, ...hits.slice(0, 30).map((x) => `  ${x.n}: ${x.l.replace(/ +$/, "·").replace(/\t+$/, "→")}`.slice(0, 200)));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tabs") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageTabs", { n: "tabs <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n").map((l, i) => ({ l, n: i + 1 })).filter((x) => /^\t/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noTabsIssue"));
          return true;
        }
        print(paneId, `${hits.length} tab-indented line(s) in ${rel}:`);
        print(paneId, ...hits.slice(0, 30).map((x) => `  ${x.n}: ${x.l}`.slice(0, 200)));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "archive") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const ref = parts[1] || "HEAD";
      if (!file || !/^[\w.\-/]+$/.test(file) || !/^[\w.\-/]+$/.test(ref)) {
        print(paneId, t("term.usageArchive", { n: "archive <file> [ref]" }));
        return true;
      }
      try {
        await shell(paneId, `git archive -o ${file} ${ref}`);
        onChanged();
        print(paneId, t("term.archived", { n: file }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "excerpt") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      let n = 20;
      let words = parts;
      if (parts.length > 1 && /^\d+$/.test(parts[parts.length - 1])) {
        n = Math.min(100, Math.max(1, parseInt(parts[parts.length - 1], 10)));
        words = parts.slice(0, -1);
      }
      if (!words.length) {
        print(paneId, t("term.usageExcerpt", { n: "excerpt <text> [n]" }));
        return true;
      }
      print(paneId, words.slice(0, n).join(" ") + (words.length > n ? "…" : ""));
      return true;
    }
    if (head === "nato") {
      if (!arg.trim()) {
        print(paneId, t("term.usageNato", { n: "nato <text>" }));
        return true;
      }
      const map: Record<string, string> = { A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India", J: "Juliett", K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo", S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu", "0": "Zero", "1": "One", "2": "Two", "3": "Three", "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Nine" };
      print(paneId, arg.trim().toUpperCase().split("").map((c) => map[c] ?? c).join(" "));
      return true;
    }
    if (head === "roman") {
      const n = parseInt(arg.trim(), 10);
      if (!Number.isInteger(n) || n < 1 || n > 3999) {
        print(paneId, t("term.usageRoman", { n: "roman <1-3999>" }));
        return true;
      }
      const table: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
      let rest = n;
      let out = "";
      for (const [v, s] of table) {
        while (rest >= v) {
          out += s;
          rest -= v;
        }
      }
      print(paneId, out);
      return true;
    }
    if (head === "tstats") {
      const panes = terms.flatMap((x) => x.panes);
      const aliasCount = Object.keys(loadAliases()).length;
      print(paneId, `${terms.length} terminal(s) · ${panes.length} pane(s) · ${panes.filter((p) => p.busy).length} running`);
      print(paneId, `${hist.length} command(s) in history · ${aliasCount} alias(es) · ${SLASH_COMMANDS.length} built-in functions`);
      return true;
    }
    if (head === "summarize") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageSummarize", { n: "summarize <file>" }));
        return true;
      }
      try {
        const content = (await api.readFile(`${root}/${rel}`)).slice(0, 4000);
        await askAi(`Summarize this file briefly (purpose, key parts, anything smelly):\n\n${content}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "explain") {
      if (!arg.trim()) {
        print(paneId, t("term.usageExplain", { n: "explain <text>" }));
        return true;
      }
      await askAi(`Explain concisely:\n\n${arg.trim().slice(0, 2000)}`);
      return true;
    }
    if (head === "testhistory") {
      if (!arg.trim()) {
        print(paneId, t("term.usageTesthistory", { n: "testhistory <name>" }));
        return true;
      }
      try {
        const runs = (await api.listRuns(root)).slice(0, 8);
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const q = arg.trim().toLowerCase();
        const rows: string[] = [];
        for (const r of runs) {
          try {
            const tree = await api.reportTree(r.output_xml);
            let found: string | null = null;
            const walk = (suites: ReportSuite[]) => {
              for (const s of suites) {
                for (const tst of s.tests) {
                  if (tst.name.toLowerCase().includes(q)) {
                    found = tst.status;
                    return;
                  }
                }
                if (found) return;
                walk(s.suites);
              }
            };
            walk(tree.root.suites);
            const d = new Date(r.ts * 1000);
            rows.push(`${d.toLocaleDateString()} ${found === "PASS" ? "✓" : found === "FAIL" ? "✗" : "—"} ${found ?? "not in run"}`);
          } catch { /* skip unreadable reports */ }
        }
        if (!rows.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, `${arg.trim()} across ${rows.length} run(s):`, ...rows);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rundiff") {
      try {
        const runs = (await api.listRuns(root)).slice(0, 2);
        if (runs.length < 2) {
          print(paneId, t("term.needRuns"));
          return true;
        }
        const collect = async (xml: string) => {
          const m = new Map<string, string>();
          try {
            const tree = await api.reportTree(xml);
            const walk = (suites: ReportSuite[], prefix: string) => {
              for (const s of suites) {
                const path = prefix ? `${prefix} / ${s.name}` : s.name;
                for (const tst of s.tests) m.set(`${path} :: ${tst.name}`, tst.status);
                walk(s.suites, path);
              }
            };
            walk(tree.root.suites, tree.root.name);
          } catch { /* ignore */ }
          return m;
        };
        const now = await collect(runs[0].output_xml);
        const prev = await collect(runs[1].output_xml);
        const newlyFailing = [...now.entries()].filter(([k, s]) => s === "FAIL" && prev.get(k) !== "FAIL");
        const fixed = [...now.entries()].filter(([k, s]) => s === "PASS" && prev.get(k) === "FAIL");
        if (!newlyFailing.length && !fixed.length) {
          print(paneId, t("term.noChanges"));
          return true;
        }
        if (newlyFailing.length) {
          print(paneId, `newly failing (${newlyFailing.length}):`);
          print(paneId, ...newlyFailing.slice(0, 15).map(([k]) => `  ✗ ${k}`));
        }
        if (fixed.length) {
          print(paneId, `fixed (${fixed.length}):`);
          print(paneId, ...fixed.slice(0, 15).map(([k]) => `  ✓ ${k}`));
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cpkw") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageCpkw", { n: "cpkw <file> <name>" }));
        return true;
      }
      try {
        const block = await api.getKeywordBlock(`${root}/${file}`, name);
        if (!block) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        try {
          await navigator.clipboard.writeText(block);
        } catch {
          void copyFallback(block);
        }
        setCopiedPane(paneId);
        setTimeout(() => setCopiedPane((cur) => (cur === paneId ? "" : cur)), 1500);
        print(paneId, t("term.clipped"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "restore") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageRestore", { n: "restore <file>" }));
        return true;
      }
      try {
        const tree = await api.listTree(root);
        const baks: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            const p = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (p === ".git" || p.startsWith(".git/")) continue;
              walk(c, p);
            } else if (p.startsWith(`${rel}.bak-`)) {
              baks.push(p);
            }
          }
        };
        walk(tree, "");
        if (!baks.length) {
          print(paneId, t("term.noResults", { n: `${rel}.bak-*` }));
          return true;
        }
        baks.sort().reverse();
        const ok = await confirmNative(t("term.confirmRestore", { n: rel }));
        if (!ok) return true;
        const content = await api.readFile(`${root}/${baks[0]}`);
        await api.writeFile(`${root}/${rel}`, content);
        onChanged();
        print(paneId, t("term.restored", { n: `${rel} ← ${baks[0]}` }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "amendall") {
      try {
        await api.gitStage(root, []);
        const msg = await api.gitAmend(root, undefined);
        onChanged();
        print(paneId, String(msg || "amended"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "branchage") {
      try {
        const bs = await api.gitBranches(root);
        if (!bs.length) {
          print(paneId, t("term.noResults", { n: "branches" }));
          return true;
        }
        const rows: { name: string; ms: number; cur: boolean }[] = [];
        for (const b of bs.slice(0, 20)) {
          if (!/^[\w.\-/]+$/.test(b.name)) continue;
          try {
            const r = await api.runShellTracked(root, `git log -1 --format=%ci ${b.name}`, nextId("run"));
            const ms = Date.parse(stripAnsi(r.output).trim());
            rows.push({ name: b.name, ms: Number.isFinite(ms) ? ms : 0, cur: b.current });
          } catch { /* skip */ }
        }
        rows.sort((a, b) => a.ms - b.ms);
        const fmt = (ms: number) => {
          if (!ms) return "?";
          const d = Math.floor((Date.now() - ms) / 86400000);
          return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d}d ago`;
        };
        print(paneId, ...rows.map((r) => `${r.cur ? "*" : " "} ${r.name} — ${fmt(r.ms)}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "httpcode") {
      const code = arg.trim().split(/\s+/)[0];
      const meanings: Record<string, string> = {
        "200": "OK — success", "201": "Created", "204": "No Content — success, empty body",
        "301": "Moved Permanently", "302": "Found (temporary redirect)", "304": "Not Modified — use cache",
        "400": "Bad Request — malformed syntax", "401": "Unauthorized — auth needed", "403": "Forbidden",
        "404": "Not Found", "405": "Method Not Allowed", "408": "Request Timeout", "409": "Conflict",
        "410": "Gone", "413": "Payload Too Large", "415": "Unsupported Media Type", "422": "Unprocessable Entity — semantic errors",
        "429": "Too Many Requests — rate limited", "500": "Internal Server Error", "501": "Not Implemented",
        "502": "Bad Gateway", "503": "Service Unavailable", "504": "Gateway Timeout",
      };
      if (!code || !meanings[code]) {
        print(paneId, t("term.usageHttpcode", { n: "httpcode <code>" }));
        return true;
      }
      print(paneId, `${code} ${meanings[code]}`);
      return true;
    }
    if (head === "port") {
      const q = arg.trim().toLowerCase();
      const services: Record<string, number> = {
        http: 80, https: 443, ftp: 21, ssh: 22, telnet: 23, smtp: 25, dns: 53, pop3: 110, ntp: 123,
        imap: 143, ldap: 389, httpsalt: 8443, mssql: 1433, oracle: 1521, mysql: 3306, postgres: 5432,
        redis: 6379, mongo: 27017, rabbitmq: 5672, memcached: 11211, elasticsearch: 9200, kibana: 5601,
        kafka: 9092, zookeeper: 2181, prometheus: 9090, grafana: 3000, jenkins: 8080, selenium: 4444,
        appium: 4723, dev: 3000, vite: 5173,
      };
      if (!q) {
        print(paneId, t("term.usagePort", { n: "port <name|number>" }));
        return true;
      }
      if (/^\d+$/.test(q)) {
        const n = Number(q);
        const names = Object.entries(services).filter(([, p]) => p === n).map(([s]) => s);
        if (!names.length) {
          print(paneId, t("term.noResults", { n: q }));
          return true;
        }
        print(paneId, `${n}: ${names.join(", ")}`);
        return true;
      }
      const hit = Object.entries(services).find(([s]) => s === q) ?? Object.entries(services).find(([s]) => s.includes(q));
      if (!hit) {
        print(paneId, t("term.noResults", { n: q }));
        return true;
      }
      print(paneId, `${hit[0]}: ${hit[1]}`);
      return true;
    }
    if (head === "tip") {
      const tips = [
        "Type / to browse all functions, then Enter runs the pick.",
        "!! repeats the last command; !foo repeats the last one starting with foo.",
        "alias st 'st' saves keystrokes — aliases lists them, unalias removes one.",
        "watch 5 st re-runs git status every 5 seconds until you stop it.",
        "timer calc 2*(3+4) times any command; timeout 30 <cmd> caps one.",
        "broadcast <cmd> runs a command in every idle pane at once.",
        "rerun failed re-runs only the tests that failed last time.",
        "load <file> replays a script of commands, one per line.",
        "repeat 3 <cmd> runs a command 3 times; retry 5 <cmd> retries until exit 0.",
        "export <file> saves this pane's transcript; noteexport does it for notes.",
        "timer, watch, sleep and countdown all stop with Ctrl+C or stop.",
        "cheat prints the grouped quick reference; help <topic> filters this help.",
        "Terminal extras (ghost Tab-complete, line numbers, jump pill) live under Settings → Appearance → Terminal.",
        "Drop a file onto the prompt to insert its path; the funnel in Ctrl+F shows only matching lines.",
        "Split panes zoom with the maximize button; Ctrl+D on an empty prompt closes the pane (all toggleable in Settings).",
        "Robot runs can auto-clear first and wipes can ask first — Settings → Appearance → Terminal.",
        "Link panes to run every command everywhere; click the folder pill to copy its path.",
        "Tab completes project file paths; repeat Alt+. to reach older commands.",
        "Alt+PgUp/Dn jumps between commands; cpout copies the last output; Ctrl+U/K edits the line.",
        "Long commands beep when done (optional); un-renamed tabs follow the folder; exporthtml saves color.",
        "Failed commands flash red (toggleable); unclear restores wiped output; Ctrl+D closes empty panes.",
        "Alt+B/F hops words, Ctrl+Y yanks the kill; old commands fold, the sticky header tracks you.",
        "fold/unfold collapse blocks; keys lists shortcuts; Tab completes paths (all toggleable).",
        "Echoes show ✓/✗ + time; history dedupes repeats; branch chips show ↑ahead ↓behind.",
    "ANSI auto-contrasts on light terminals; beep tests the bell; Tab completes paths.",
        "Right-click output for copy/find/clear; re: enables regex find; failed blocks stay open.",
        "Folded blocks keep failures open; selections can auto-copy; external links can ask first.",
      ];
      print(paneId, tips[Math.floor(Math.random() * tips.length)]);
      return true;
    }
    if (head === "themes") {
      print(paneId, `terminal themes (${TERMINAL_THEMES.length} + auto):`);
      for (const th of TERMINAL_THEMES) {
        const cur = normalizeTerminalTheme(termTheme) === th.id ? " ✓" : "";
        print(paneId, `  ${th.id.padEnd(18)} ${th.blurb}${cur}`);
      }
      print(paneId, `  ${TERMINAL_THEME_AUTO.padEnd(18)} follow the UI theme${normalizeTerminalTheme(termTheme) === TERMINAL_THEME_AUTO ? " ✓" : ""}`);
      print(paneId, "usage: theme [name|auto]");
      return true;
    }
    if (head === "theme") {
      const want = arg.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
      if (!want) {
        const cur = TERMINAL_THEMES.find((x) => x.id === normalizeTerminalTheme(termTheme));
        print(paneId, `theme: ${normalizeTerminalTheme(termTheme)}${cur ? ` — ${cur.blurb}` : " — follows the UI theme"}`);
        print(paneId, "usage: theme [name|auto] · themes lists all");
        return true;
      }
      if (want !== TERMINAL_THEME_AUTO && !TERMINAL_THEMES.some((x) => x.id === want || x.name.toLowerCase() === want)) {
        print(paneId, `unknown theme: ${arg.trim()} (try: themes)`);
        return true;
      }
      const id = want === TERMINAL_THEME_AUTO ? TERMINAL_THEME_AUTO
        : (TERMINAL_THEMES.find((x) => x.id === want) ?? TERMINAL_THEMES.find((x) => x.name.toLowerCase() === want))!.id;
      applyTermAppearance({ terminalTheme: id });
      print(paneId, `theme → ${id}${id === TERMINAL_THEME_AUTO ? " (follows UI theme)" : ""}`);
      return true;
    }
    if (head === "designs") {
      print(paneId, `terminal designs (${TERMINAL_DESIGNS.length}):`);
      for (const d of TERMINAL_DESIGNS) {
        const cur = normalizeTerminalDesign(termDesign) === d.id ? " ✓" : "";
        print(paneId, `  ${d.id.padEnd(10)} ${d.blurb}${cur}`);
      }
      print(paneId, "usage: design [name]");
      return true;
    }
    if (head === "design") {
      const want = arg.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
      if (!want) {
        const cur = TERMINAL_DESIGNS.find((x) => x.id === normalizeTerminalDesign(termDesign));
        print(paneId, `design: ${normalizeTerminalDesign(termDesign)}${cur ? ` — ${cur.blurb}` : ""}`);
        print(paneId, "usage: design [cozy|compact|roomy|flat|glass|neon] · designs lists all");
        return true;
      }
      if (!TERMINAL_DESIGNS.some((x) => x.id === want)) {
        print(paneId, `unknown design: ${arg.trim()} (try: designs)`);
        return true;
      }
      applyTermAppearance({ terminalDesign: want });
      print(paneId, `design → ${want} (${terminalPromptFor(want)} prompt)`);
      return true;
    }
    if (head === "beep" || head === "beeptest") {
      bellDone(false);
      print(paneId, "(beep — tests the slow-finish notification sound)");
      return true;
    }
    if (head === "fontsize" || head === "font-size") {
      const want = arg.trim().toLowerCase();
      if (!want) {
        print(paneId, `fontsize: ${termFontSize}px (10-20, default ${TERMINAL_FONT_DEFAULT})`);
        print(paneId, "usage: fontsize [10-20|+|-|reset] · Ctrl+= / Ctrl+- / Ctrl+0 work too");
        return true;
      }
      let next = termFontSize;
      if (want === "reset" || want === "default" || want === "auto") next = TERMINAL_FONT_DEFAULT;
      else if (want === "+" || want === "bigger" || want === "inc") next = termFontSize + 1;
      else if (want === "-" || want === "smaller" || want === "dec") next = termFontSize - 1;
      else {
        const n = parseInt(want, 10);
        if (!Number.isFinite(n)) {
          print(paneId, `unknown size: ${arg.trim()} (try: fontsize 13)`);
          return true;
        }
        next = n;
      }
      next = normalizeTerminalFontSize(next);
      applyTermAppearance({ terminalFontSize: next });
      print(paneId, `fontsize → ${next}px`);
      return true;
    }
    if (head === "aireview") {
      try {
        const file = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
        const r = await api.runShellTracked(root, file ? `git diff -- ${file}` : "git diff", nextId("run"));
        const diff = stripAnsi(r.output).trim().slice(0, 4000);
        if (!diff) {
          print(paneId, t("term.noResults", { n: "diff" }));
          return true;
        }
        await askAi(`Review this diff for bugs, Robot Framework best practices and risky changes. Be concrete and brief:\n\n${diff}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "commitmsg") {
      try {
        const r = await api.runShellTracked(root, "git diff --staged", nextId("run"));
        const diff = stripAnsi(r.output).trim().slice(0, 4000);
        if (!diff) {
          print(paneId, t("term.noResults", { n: "staged changes" }));
          return true;
        }
        await askAi(`Write a conventional commit message (subject ≤72 chars, then an optional short body) for this staged diff. Output only the message:\n\n${diff}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "otp") {
      print(paneId, String(Math.floor(100000 + Math.random() * 900000)));
      return true;
    }
    if (head === "varcheck") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageVarcheck", { n: "varcheck <file>" }));
        return true;
      }
      try {
        const content = await api.readFile(`${root}/${rel}`);
        const tokens = [...new Set([...content.matchAll(/\$\{([^}]+)\}/g)].map((m) => m[1].trim()).filter(Boolean))];
        if (!tokens.length) {
          print(paneId, t("term.noResults", { n: "variables" }));
          return true;
        }
        const idx = await api.indexWorkspace(root);
        const known = new Set(idx.variables.map((v) => v.name.replace(/^\$\{/, "").replace(/\}$/, "")));
        const missing = tokens.filter((x) => !known.has(x) && !known.has(x.split(/[[.]/)[0]));
        if (!missing.length) {
          print(paneId, t("term.allResolved", { n: rel }));
          return true;
        }
        print(paneId, `${missing.length} unresolved variable(s) in ${rel}:`);
        print(paneId, ...missing.slice(0, 30).map((x) => `  \${${x}}`));
        if (missing.length > 30) print(paneId, `  … (${missing.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "gentest") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageGentest", { n: "gentest <file> <keyword>" }));
        return true;
      }
      try {
        const block = await api.getKeywordBlock(`${root}/${file}`, name);
        if (!block) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        await askAi(`Write one Robot Framework test case that exercises this keyword with realistic arguments. Output only the test case:\n\n${block.slice(0, 2000)}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "gendoc") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageGendoc", { n: "gendoc <file> <keyword>" }));
        return true;
      }
      try {
        const block = await api.getKeywordBlock(`${root}/${file}`, name);
        if (!block) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        await askAi(`Write a concise Robot Framework [Documentation] setting (one or two sentences) for this keyword. Output only the setting line:\n\n${block.slice(0, 2000)}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "exportall") {
      const dir = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!dir) {
        print(paneId, t("term.usageExportall", { n: "exportall <folder>" }));
        return true;
      }
      try {
        await api.createDir(`${root}/${dir}`);
        const panes = (active?.panes ?? []).filter((p) => p.lines.length);
        if (!panes.length) {
          print(paneId, t("term.noResults", { n: "transcript" }));
          return true;
        }
        let i = 0;
        for (const p of panes) {
          i += 1;
          await api.writeFile(`${root}/${dir}/pane-${i}.txt`, stripAnsiOutput(p.lines.join("\n")));
        }
        onChanged();
        print(paneId, t("term.exportedAll", { n: i, d: dir }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "exporthtml" || head === "export-html") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, "usage: exporthtml <file>  (colored transcript as HTML)");
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
        const lines = pane?.lines ?? [];
        const html = [
          "<!doctype html>",
          '<html lang="en"><head><meta charset="utf-8">',
          `<title>${rel.replace(/[<>&"]/g, "")} — Robo-H transcript</title>`,
          "<style>body{background:#0b0e14;color:#dbe4f3;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;margin:16px;overflow-wrap:anywhere} a{color:inherit}</style>",
          "</head><body>",
          lines.map((ln) => ansiToHtml(ln, termLightBg)).join("\n"),
          "</body></html>",
        ].join("\n");
        await api.writeFile(abs, html);
        onChanged();
        print(paneId, `exported ${lines.length} lines → ${abs}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ours" || head === "theirs") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t(head === "ours" ? "term.usageOurs" : "term.usageTheirs", { n: `${head} <file>` }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmSide", { n: rel }));
        if (!ok) return true;
        await shell(paneId, `git checkout --${head} -- ${rel}`);
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "section") {
      const parts = arg.split(/\s+/);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ").trim();
      if (!file || !name) {
        print(paneId, t("term.usageSection", { n: "section <file> <name>" }));
        return true;
      }
      try {
        const lines = (await api.readFile(`${root}/${file}`)).split("\n");
        const start = lines.findIndex((l) => /^\*\*\*\s*/.test(l) && l.toLowerCase().includes(name.toLowerCase()));
        if (start < 0) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        let end = lines.findIndex((l, i) => i > start && /^\*\*\*\s*/.test(l));
        if (end < 0) end = lines.length;
        const block = lines.slice(start, Math.min(end, start + 60));
        print(paneId, ...block);
        if (end - start > 60) print(paneId, "… (capped at 60 lines)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "emptysuite") {
      try {
        const tree = await api.listTree(root);
        const suites: string[] = [];
        const walk = (n: TreeNode) => {
          for (const c of n.children ?? []) {
            if (c.name.endsWith(".robot")) {
              suites.push(c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path);
            } else if (c.is_dir) walk(c);
          }
        };
        walk(tree);
        const empty: string[] = [];
        for (const rel of suites.slice(0, 50)) {
          if (!rel) continue;
          try {
            const list = await api.listTests(`${root}/${rel}`);
            if (!list.length) empty.push(rel);
          } catch { /* skip unreadable */ }
        }
        if (!empty.length) {
          print(paneId, t("term.noEmptySuites"));
          return true;
        }
        print(paneId, `${empty.length} empty suite(s):`);
        print(paneId, ...empty.slice(0, 20).map((f) => `  ${f}`));
        if (empty.length > 20) print(paneId, `  … (${empty.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "undoc") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageUndoc", { n: "undoc <file>" }));
        return true;
      }
      try {
        const opened = await api.openFileFull(`${root}/${rel}`, root);
        const bare = opened.keywords.filter((k) => !(k.doc ?? "").trim());
        if (!bare.length) {
          print(paneId, opened.keywords.length ? t("term.allDoc") : t("terminal.noTests", { n: rel }));
          return true;
        }
        print(paneId, `${bare.length} undocumented keyword(s) in ${rel}:`);
        print(paneId, ...bare.slice(0, 30).map((k) => `  ${k.name} — :${k.line}`));
        if (bare.length > 30) print(paneId, `  … (${bare.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "eol") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageEol", { n: "eol <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const crlf = (text.match(/\r\n/g) ?? []).length;
        const lf = (text.match(/(?<!\r)\n/g) ?? []).length;
        const bom = text.charCodeAt(0) === 0xfeff;
        print(paneId, `${rel}: ${crlf && !lf ? "CRLF" : lf && !crlf ? "LF" : crlf || lf ? `mixed (CRLF: ${crlf}, LF: ${lf})` : "no line breaks"}${bom ? " · BOM present" : ""}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "backups") {
      try {
        const tree = await api.listTree(root);
        const baks: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (baks.length >= 30) return;
            const p = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (p === ".git" || p.startsWith(".git/")) continue;
              walk(c, p);
            } else if (c.name.includes(".bak-")) {
              baks.push(p);
            }
          }
        };
        walk(tree, "");
        if (!baks.length) {
          print(paneId, t("term.noResults", { n: "backups" }));
          return true;
        }
        print(paneId, ...baks);
        if (baks.length >= 30) print(paneId, "… (capped at 30)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cleanbak") {
      try {
        const tree = await api.listTree(root);
        const baks: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            const p = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (p === ".git" || p.startsWith(".git/")) continue;
              walk(c, p);
            } else if (c.name.includes(".bak-")) {
              baks.push(p);
            }
          }
        };
        walk(tree, "");
        if (!baks.length) {
          print(paneId, t("term.noResults", { n: "backups" }));
          return true;
        }
        const ok = await confirmNative(t("term.confirmCleanBak", { n: baks.length }));
        if (!ok) return true;
        for (const f of baks) {
          try {
            await api.deletePath(`${root}/${f}`);
          } catch { /* keep going */ }
        }
        onChanged();
        print(paneId, t("term.deletedCount", { n: baks.length }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lastrun") {
      const want = arg.trim().split(/\s+/).filter(Boolean)[0]?.toLowerCase() ?? "";
      if (want && want !== "pass" && want !== "fail") {
        print(paneId, t("term.usageLastrun", { n: "lastrun [pass|fail]" }));
        return true;
      }
      try {
        const all = await api.listRuns(root);
        const r = want ? all.find((x) => (want === "pass" ? x.code === 0 : x.code !== 0)) : all[0];
        if (!r) {
          print(paneId, want ? t("term.noRuns", { n: want }) : t("results.empty"));
          return true;
        }
        const d = new Date(r.ts * 1000);
        print(paneId, `${d.toLocaleString()} — ✓${r.passed} ✗${r.failed} ○${r.skipped} (exit ${r.code})`);
        if (r.suites.length) print(paneId, `suites: ${r.suites.slice(0, 5).join(", ")}${r.suites.length > 5 ? ` (+${r.suites.length - 5})` : ""}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "backupcodes") {
      const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      const one = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      print(paneId, ...Array.from({ length: 8 }, () => `${one()}-${one()}`));
      return true;
    }
    if (head === "ean") {
      const d = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10));
      const sum = d.reduce((a, x, i) => a + x * (i % 2 === 0 ? 1 : 3), 0);
      d.push((10 - (sum % 10)) % 10);
      print(paneId, d.join(""));
      return true;
    }
    if (head === "bs") {
      const openers = ["Synergize", "Leverage", "Monetize", "Disrupt", "Scale", "Reimagine", "Unlock"];
      const mids = ["scalable", "agile", "robust", "seamless", "end-to-end", "AI-driven", "hyperlocal"];
      const ends = ["synergies", "solutions", "platforms", "ecosystems", "paradigms", "markets", "journeys"];
      const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
      print(paneId, `${pick(openers)} ${pick(mids)} ${pick(ends)}.`);
      return true;
    }
    if (head === "rdap") {
      const domain = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
        print(paneId, t("term.usageRdap", { n: "rdap <domain>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://rdap.org/domain/${domain}`, [], [], undefined, 15);
        if (r.status !== 200) {
          print(paneId, t("term.noResults", { n: domain }));
          return true;
        }
        const j = JSON.parse(r.body) as { ldhName?: string; status?: string[]; events?: { eventAction?: string; eventDate?: string }[] };
        print(paneId, j.ldhName ?? domain);
        if (j.status?.length) print(paneId, `status: ${j.status.join(", ")}`);
        for (const e of (j.events ?? []).slice(0, 6)) {
          if (e.eventAction && e.eventDate) print(paneId, `  ${e.eventAction}: ${e.eventDate.slice(0, 10)}`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dns") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const domain = parts[0]?.toLowerCase();
      const type = (parts[1] ?? "A").toUpperCase();
      const valid = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SOA", "SRV"];
      if (!domain || !valid.includes(type)) {
        print(paneId, t("term.usageDns", { n: "dns <domain> [A|AAAA|CNAME|MX|TXT|NS|SOA|SRV]" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { Status?: number; Answer?: { data?: string }[] };
        if (j.Status !== 0 || !j.Answer?.length) {
          print(paneId, t("term.noResults", { n: `${type} ${domain}` }));
          return true;
        }
        print(paneId, ...j.Answer.slice(0, 10).map((a) => a.data ?? "").filter(Boolean));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "geoip") {
      const ip = arg.trim().split(/\s+/)[0];
      if (!ip || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
        print(paneId, t("term.usageGeoip", { n: "geoip <ip>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city,isp,org,query`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { status?: string; message?: string; country?: string; regionName?: string; city?: string; isp?: string; org?: string; query?: string };
        if (j.status !== "success") {
          print(paneId, t("term.noResults", { n: ip }));
          return true;
        }
        print(paneId, `${j.query ?? ip} — ${[j.city, j.regionName, j.country].filter(Boolean).join(", ")} (${j.isp || j.org || "unknown ISP"})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "airegex") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAiregex", { n: "airegex <description>" }));
        return true;
      }
      await askAi(`Write a single regular expression for this, then one short matching example. Output only the pattern line and the example line:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "aidiag") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageAidiag", { n: "aidiag <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const diags = await api.validateLayer(abs, root);
        if (!diags.length) {
          print(paneId, t("term.noIssues"));
          return true;
        }
        const excerpt = (await api.readFile(abs).catch(() => "")).split("\n").slice(0, 40).join("\n").slice(0, 2000);
        await askAi(`Explain these diagnostics for ${rel} and how to fix each, briefly:\n\n${diags.slice(0, 10).map((d) => `line ${d.line}: ${d.message}`).join("\n")}\n\nFile start:\n${excerpt}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rdel") {
      const name = arg.trim().split(/\s+/)[0];
      if (!name || !/^[\w.\-/]+$/.test(name)) {
        print(paneId, t("term.usageRdel", { n: "rdel <branch>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmRemoteDel", { n: name }));
        if (!ok) return true;
        await shell(paneId, `git push origin --delete ${name}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "renamebranch") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const oldName = parts[0];
      const newName = parts[1];
      if (!oldName || !newName || !/^[\w.\-/]+$/.test(oldName) || !/^[\w.\-/]+$/.test(newName)) {
        print(paneId, t("term.usageRenameBranch", { n: "renamebranch <old> <new>" }));
        return true;
      }
      await shell(paneId, `git branch -m ${oldName} ${newName}`);
      return true;
    }
    if (head === "filevars") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageFilevars", { n: "filevars <file>" }));
        return true;
      }
      try {
        const idx = await api.indexWorkspace(root);
        const hits = idx.variables.filter((v) => v.source === rel || v.source.endsWith(`/${rel}`));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...hits.slice(0, 40).map((v) => `${v.name} = ${v.value}`));
        if (hits.length > 40) print(paneId, `… (${hits.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "hexdump") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(512, Math.max(16, parseInt(parts[1] ?? "", 10) || 128));
      if (!name) {
        print(paneId, t("term.usageHexdump", { n: "hexdump <file> [bytes]" }));
        return true;
      }
      try {
        const raw = atob(await api.readFileBase64(`${root}/${name}`));
        const bytes = Uint8Array.from(raw.slice(0, n), (c) => c.charCodeAt(0));
        const rows: string[] = [];
        for (let off = 0; off < bytes.length; off += 16) {
          const chunk = bytes.slice(off, off + 16);
          const hex = [...chunk].map((b) => b.toString(16).padStart(2, "0")).join(" ").padEnd(48);
          const ascii = [...chunk].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
          rows.push(`${off.toString(16).padStart(8, "0")}  ${hex}  |${ascii}|`);
        }
        print(paneId, ...rows);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "strings") {
      const name = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!name) {
        print(paneId, t("term.usageStrings", { n: "strings <file>" }));
        return true;
      }
      try {
        const raw = atob(await api.readFileBase64(`${root}/${name}`));
        const out: string[] = [];
        let cur = "";
        const flush = () => {
          if (cur.length >= 4) out.push(cur);
          cur = "";
        };
        for (const c of raw) {
          const code = c.charCodeAt(0);
          if (code >= 32 && code < 127) cur += c;
          else flush();
        }
        flush();
        if (!out.length) {
          print(paneId, t("term.noResults", { n: "strings" }));
          return true;
        }
        print(paneId, `${out.length} string(s):`);
        print(paneId, ...out.slice(0, 30));
        if (out.length > 30) print(paneId, `… (${out.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pushf") {
      try {
        const ok = await confirmNative(t("term.confirmForcePush"));
        if (!ok) return true;
        await shell(paneId, "git push --force-with-lease");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cleanuntracked") {
      try {
        const r = await api.runShellTracked(root, "git clean -nd", nextId("run"));
        const files = stripAnsi(r.output).split("\n").map((l) => l.replace(/^Would remove /, "").trim()).filter(Boolean);
        if (!files.length) {
          print(paneId, t("term.noUntracked"));
          return true;
        }
        print(paneId, `${files.length} untracked file(s) would be deleted:`, ...files.slice(0, 20));
        if (files.length > 20) print(paneId, `… (${files.length - 20} more)`);
        const ok = await confirmNative(t("term.confirmCleanUntracked", { n: files.length }));
        if (!ok) return true;
        await shell(paneId, "git clean -fd");
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "releasenotes") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const from = parts[0];
      const to = parts[1] || "HEAD";
      if (!from || !/^[\w.\-/~^]+$/.test(from) || !/^[\w.\-/~^]+$/.test(to)) {
        print(paneId, t("term.usageReleasenotes", { n: "releasenotes <from> [to]" }));
        return true;
      }
      await shell(paneId, `git log ${from}..${to} --oneline -50`, 6000);
      return true;
    }
    if (head === "b32") {
      if (!arg) {
        print(paneId, t("term.usageB32", { n: "b32 <text>" }));
        return true;
      }
      const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      let bits = "";
      for (const b of new TextEncoder().encode(arg)) bits += b.toString(2).padStart(8, "0");
      let out = "";
      for (let i = 0; i < bits.length; i += 5) {
        out += ALPHA[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
      }
      print(paneId, out);
      return true;
    }
    if (head === "b32dec") {
      const clean = arg.trim().replace(/\s+/g, "").toUpperCase();
      if (!clean || !/^[A-Z2-7]+=*$/.test(clean)) {
        print(paneId, t("term.usageB32dec", { n: "b32dec <text>" }));
        return true;
      }
      try {
        const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        let bits = "";
        for (const c of clean.replace(/=+$/, "")) {
          const v = ALPHA.indexOf(c);
          if (v < 0) throw new Error("invalid base32");
          bits += v.toString(2).padStart(5, "0");
        }
        const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(Math.floor(bits.length / 8));
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
        print(paneId, new TextDecoder().decode(bytes));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "sha256") {
      if (!arg) {
        print(paneId, t("term.usageSha256", { n: "sha256 <text>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(arg));
        print(paneId, [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join(""));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "hmac") {
      const space = arg.search(/\s/);
      const key = space < 0 ? "" : arg.slice(0, space);
      const text = space < 0 ? "" : arg.slice(space).trim();
      if (!key || !text) {
        print(paneId, t("term.usageHmac", { n: "hmac <key> <text>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text));
        print(paneId, [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join(""));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "country") {
      const names = ["Argentina", "Brazil", "Canada", "Denmark", "Egypt", "France", "Germany", "India", "Japan", "Kenya", "Mexico", "Norway", "Peru", "Qatar", "Spain", "Turkey", "Uganda", "Vietnam", "Yemen", "Zambia", "Portugal", "Greece", "Chile", "Ghana"];
      print(paneId, names[Math.floor(Math.random() * names.length)]);
      return true;
    }
    if (head === "handle") {
      const words = ["acorn", "bison", "cinder", "drift", "ember", "flint", "grove", "harbor", "ivory", "karma", "lumen", "meadow", "onyx", "prairie", "quartz", "river", "sable", "timber", "valley", "willow"];
      print(paneId, `@${words[Math.floor(Math.random() * words.length)]}${Math.floor(10 + Math.random() * 90)}`);
      return true;
    }
    if (head === "runchanged") {
      try {
        const st = await api.gitStatus(root);
        const files = [...new Set([...st.staged, ...st.unstaged].map((f) => f.path))].filter((p) => p.toLowerCase().endsWith(".robot"));
        if (!files.length) {
          print(paneId, t("term.noChangedSuites"));
          return true;
        }
        print(paneId, `$ robot ${files.join(" ")} (changed)`);
        const out = await api.runTests(root, files, [], "INFO", "", "Results/Reports", [], [], [], false, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kwdeps") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageKwdeps", { n: "kwdeps <file> <keyword>" }));
        return true;
      }
      try {
        const abs = `${root}/${file}`;
        const block = await api.getKeywordBlock(abs, name);
        if (!block) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        const known = new Set((await api.indexWorkspace(root)).keywords.map((k) => k.name.toLowerCase()));
        const seen = new Set<string>();
        const deps: string[] = [];
        for (const raw of block.split("\n").slice(1)) {
          const line = raw.replace(/^\s*\.\.\.\s*/, "").trim();
          if (!line) continue;
          const first = line.split(/ {2,}|\t/)[0].trim().toLowerCase();
          for (const cand of [line.toLowerCase(), first]) {
            if (cand && cand !== name.toLowerCase() && known.has(cand) && !seen.has(cand)) {
              seen.add(cand);
              deps.push(cand);
            }
          }
          if (deps.length >= 20) break;
        }
        if (!deps.length) {
          print(paneId, t("term.noDeps", { n: name }));
          return true;
        }
        print(paneId, `${name} calls (${deps.length}):`);
        print(paneId, ...deps.map((d) => `  → ${d}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "sections") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageSections", { n: "sections <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n")
          .map((l, i) => ({ l, n: i + 1 }))
          .filter((x) => /^\*\*\*\s*.+\s*\*\*\s*$/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...hits.slice(0, 30).map((x) => `  ${x.n}: ${x.l.trim()}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "fixbom") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageFixbom", { n: "fixbom <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const text = await api.readFile(abs);
        if (text.charCodeAt(0) !== 0xfeff) {
          print(paneId, t("term.noBom"));
          return true;
        }
        await api.writeFile(abs, text.slice(1));
        onChanged();
        print(paneId, t("term.bomStripped", { n: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "untrail") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageUntrail", { n: "untrail <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const lines = (await api.readFile(abs)).split("\n");
        let n = 0;
        const fixed = lines.map((l) => {
          const t = l.replace(/[ \t]+$/, "");
          if (t !== l) n += 1;
          return t;
        });
        if (!n) {
          print(paneId, t("term.noTrailing"));
          return true;
        }
        await api.writeFile(abs, fixed.join("\n"));
        onChanged();
        print(paneId, t("term.untrailed", { n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "detab") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const rel = parts[0]?.replace(/^\/+/, "");
      const width = Math.min(8, Math.max(1, parseInt(parts[1] ?? "", 10) || 4));
      if (!rel) {
        print(paneId, t("term.usageDetab", { n: "detab <file> [width]" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const lines = (await api.readFile(abs)).split("\n");
        let n = 0;
        const fixed = lines.map((l) => {
          const m = l.match(/^\t+/);
          if (!m) return l;
          n += 1;
          return " ".repeat(m[0].length * width) + l.slice(m[0].length);
        });
        if (!n) {
          print(paneId, t("term.noTabsIssue"));
          return true;
        }
        await api.writeFile(abs, fixed.join("\n"));
        onChanged();
        print(paneId, t("term.detabbed", { n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "sortlines") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageSortlines", { n: "sortlines <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmSort", { n: rel }));
        if (!ok) return true;
        const abs = `${root}/${rel}`;
        const lines = (await api.readFile(abs)).split("\n").sort((a, b) => a.localeCompare(b));
        await api.writeFile(abs, lines.join("\n"));
        onChanged();
        print(paneId, t("term.sorted", { n: lines.length }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "uniqfile") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageUniqfile", { n: "uniqfile <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmUniq", { n: rel }));
        if (!ok) return true;
        const abs = `${root}/${rel}`;
        const seen = new Set<string>();
        let removed = 0;
        const kept = (await api.readFile(abs)).split("\n").filter((l) => {
          if (!l.trim() || !seen.has(l)) {
            seen.add(l);
            return true;
          }
          removed += 1;
          return false;
        });
        await api.writeFile(abs, kept.join("\n"));
        onChanged();
        print(paneId, t("term.uniqued", { n: removed }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stashshow") {
      const idx = arg.trim() ? parseInt(arg.trim().split(/\s+/)[0], 10) : 0;
      if (!Number.isInteger(idx) || idx < 0) {
        print(paneId, t("term.usageStashshow", { n: "stashshow [n]" }));
        return true;
      }
      await shell(paneId, `git stash show -p stash@{${idx}}`, 6000);
      return true;
    }
    if (head === "ulid") {
      const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
      let t = Date.now();
      let time = "";
      for (let i = 0; i < 10; i++) {
        time = ALPHA[t % 32] + time;
        t = Math.floor(t / 32);
      }
      let rand = "";
      for (let i = 0; i < 16; i++) rand += ALPHA[Math.floor(Math.random() * 32)];
      print(paneId, time + rand);
      return true;
    }
    if (head === "zipcode") {
      print(paneId, String(10000 + Math.floor(Math.random() * 90000)));
      return true;
    }
    if (head === "war") {
      const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
      const suits = ["♠", "♥", "♦", "♣"];
      const draw = () => ({ r: Math.floor(Math.random() * 13), s: suits[Math.floor(Math.random() * 4)] });
      const you = draw();
      const cpu = draw();
      const card = (c: { r: number; s: string }) => `${ranks[c.r]}${c.s}`;
      const verdict = you.r === cpu.r ? "draw — war averted" : you.r > cpu.r ? "you win" : "you lose";
      print(paneId, `you: ${card(you)} · cpu: ${card(cpu)} — ${verdict}`);
      return true;
    }
    if (head === "suitehistory") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSuitehistory", { n: "suitehistory <suite>" }));
        return true;
      }
      try {
        const runs = (await api.listRuns(root)).slice(0, 8);
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const q = arg.trim().toLowerCase();
        const rows: string[] = [];
        for (const r of runs) {
          try {
            const tree = await api.reportTree(r.output_xml);
            const hits = tree.root.suites.filter((s) => s.name.toLowerCase().includes(q));
            if (!hits.length) {
              rows.push(`${new Date(r.ts * 1000).toLocaleDateString()} — not in run`);
              continue;
            }
            let p = 0;
            let f = 0;
            const walk = (suites: ReportSuite[]) => {
              for (const s of suites) {
                for (const tst of s.tests) {
                  if (tst.status === "PASS") p += 1;
                  else if (tst.status === "FAIL") f += 1;
                }
                walk(s.suites);
              }
            };
            walk(hits);
            rows.push(`${new Date(r.ts * 1000).toLocaleDateString()} ✓${p} ✗${f}`);
          } catch { /* skip unreadable reports */ }
        }
        if (!rows.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, `${arg.trim()} across ${rows.length} run(s):`, ...rows);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "allgreen") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const r = all[0];
        if (r.failed === 0 && r.passed > 0) print(paneId, t("term.allGreen", { n: r.passed }));
        else print(paneId, t("term.notGreen", { f: r.failed, t: r.passed + r.failed + r.skipped }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "headings") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageHeadings", { n: "headings <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n")
          .map((l, i) => ({ l, n: i + 1 }))
          .filter((x) => /^(#{1,6})\s+\S/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...hits.slice(0, 40).map((x) => `  ${x.n}: ${x.l.trim()}`));
        if (hits.length > 40) print(paneId, `  … (${hits.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "links" || head === "emails") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t(head === "links" ? "term.usageLinks" : "term.usageEmails", { n: `${head} <file>` }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const re = head === "links" ? /https?:\/\/[^\s)"'\]]+/g : /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
        const found = [...new Set(text.match(re) ?? [])];
        if (!found.length) {
          print(paneId, t(head === "links" ? "term.noLinks" : "term.noEmails"));
          return true;
        }
        print(paneId, `${found.length} ${head} in ${rel}:`, ...found.slice(0, 30));
        if (found.length > 30) print(paneId, `… (${found.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "longestline") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageLongestline", { n: "longestline <file>" }));
        return true;
      }
      try {
        const lines = (await api.readFile(`${root}/${rel}`)).split("\n");
        if (!lines.length || (lines.length === 1 && !lines[0])) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        const ranked = lines.map((l, i) => ({ l, n: i + 1 })).sort((a, b) => b.l.length - a.l.length).slice(0, 10);
        print(paneId, ...ranked.map((x) => `  ${x.l.length}: ${x.l.slice(0, 120)} (line ${x.n})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mixedindent") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageMixedindent", { n: "mixedindent <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n")
          .map((l, i) => ({ l, n: i + 1 }))
          .filter((x) => {
            const m = x.l.match(/^\s*/);
            const lead = m ? m[0] : "";
            return lead.includes("\t") && lead.includes(" ");
          });
        if (!hits.length) {
          print(paneId, t("term.noMixed"));
          return true;
        }
        print(paneId, `${hits.length} mixed-indent line(s) in ${rel}:`);
        print(paneId, ...hits.slice(0, 30).map((x) => `  ${x.n}: ${x.l}`.slice(0, 200)));
        if (hits.length > 30) print(paneId, `  … (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cherry") {
      const hash = arg.trim().split(/\s+/)[0];
      if (!hash || !/^[0-9a-f]{4,40}$/i.test(hash)) {
        print(paneId, t("term.usageCherry", { n: "cherry <hash>" }));
        return true;
      }
      try {
        await shell(paneId, `git cherry-pick ${hash}`);
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "remoteadd") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const url = parts[1];
      if (!name || !/^[\w.\-]+$/.test(name) || !url || !/^(\w+:\/\/|git@)[^\s]+$/.test(url)) {
        print(paneId, t("term.usageRemoteadd", { n: "remoteadd <name> <url>" }));
        return true;
      }
      await shell(paneId, `git remote add ${name} ${url}`);
      return true;
    }
    if (head === "mkjwt") {
      if (!arg.trim()) {
        print(paneId, t("term.usageMkjwt", { n: "mkjwt <json>" }));
        return true;
      }
      try {
        const payload = JSON.parse(arg.trim()) as unknown;
        if (payload === null || typeof payload !== "object") throw new Error("JSON must be an object");
        const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        print(paneId, `${b64url(JSON.stringify({ alg: "none", typ: "JWT" }))}.${b64url(JSON.stringify(payload))}.`);
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "weather") {
      try {
        const city = arg.trim().split(/\s+/).filter(Boolean).join(" ");
        const url = city ? `https://wttr.in/${encodeURIComponent(city)}?format=3` : "https://wttr.in/?format=3";
        const r = await httpSend("GET", url, [], [], undefined, 15);
        const line = (r.body ?? "").trim();
        print(paneId, r.status === 200 && line ? line : t("term.noResults", { n: city || "weather" }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "vardup") {
      try {
        const idx = await api.indexWorkspace(root);
        const groups = new Map<string, { source: string; line: number }[]>();
        for (const v of idx.variables) {
          const key = v.name.replace(/^\$\{/, "").replace(/\}$/, "");
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push({ source: v.source, line: v.line });
        }
        const dupes = [...groups.entries()].filter(([, defs]) => defs.length > 1);
        if (!dupes.length) {
          print(paneId, "variable duplicates: none found ✓");
          return true;
        }
        print(paneId, `variable duplicates (${dupes.length}):`);
        for (const [name, defs] of dupes.slice(0, 15)) {
          print(paneId, `  ${name} ×${defs.length} — ${defs.map((d) => `${d.source}:${d.line}`).join(", ")}`);
        }
        if (dupes.length > 15) print(paneId, `  … (${dupes.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kwcopy") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const kw = parts[1];
      const name = parts.slice(2).join(" ");
      if (!file || !kw || !name) {
        print(paneId, t("term.usageKwcopy", { n: "kwcopy <file> <keyword> <new-name>" }));
        return true;
      }
      try {
        const abs = `${root}/${file}`;
        const block = await api.getKeywordBlock(abs, kw);
        if (!block) {
          print(paneId, t("term.noResults", { n: kw }));
          return true;
        }
        const lines = block.split("\n");
        lines[0] = name;
        await api.upsertKeywordInFile(abs, null, lines.join("\n"));
        onChanged();
        print(paneId, t("term.copiedKw", { o: kw, n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tracked") {
      await shell(paneId, "git ls-files", 6000);
      return true;
    }
    if (head === "bundle") {
      const file = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!file || !/^[\w.\-/]+$/.test(file)) {
        print(paneId, t("term.usageBundle", { n: "bundle <file>" }));
        return true;
      }
      try {
        await shell(paneId, `git bundle create ${file} --all`);
        onChanged();
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "remoteprune") {
      await shell(paneId, "git remote prune origin");
      return true;
    }
    if (head === "remoterename") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const oldName = parts[0];
      const newName = parts[1];
      if (!oldName || !newName || !/^[\w.\-]+$/.test(oldName) || !/^[\w.\-]+$/.test(newName)) {
        print(paneId, t("term.usageRemoterename", { n: "remoterename <old> <new>" }));
        return true;
      }
      await shell(paneId, `git remote rename ${oldName} ${newName}`);
      return true;
    }
    if (head === "stripcomments") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageStripcomments", { n: "stripcomments <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("term.confirmStrip", { n: rel }));
        if (!ok) return true;
        const abs = `${root}/${rel}`;
        const lines = (await api.readFile(abs)).split("\n");
        const kept = lines.filter((l, i) => {
          if (i === 0 && l.startsWith("#!")) return true;
          return !/^\s*#/.test(l);
        });
        const removed = lines.length - kept.length;
        if (removed) {
          await api.writeFile(abs, kept.join("\n"));
          onChanged();
        }
        print(paneId, t("term.stripped", { n: removed }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "nfc") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageNfc", { n: "nfc <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const text = await api.readFile(abs);
        const norm = text.normalize("NFC");
        if (norm === text) {
          print(paneId, t("term.alreadyNfc"));
          return true;
        }
        await api.writeFile(abs, norm);
        onChanged();
        print(paneId, t("term.normalized", { n: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "secheaders") {
      const url = arg.trim().split(/\s+/)[0];
      if (!url || !/^https?:\/\//i.test(url)) {
        print(paneId, t("term.usageSecheaders", { n: "secheaders <url>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 15);
        const have = new Set(r.headers.map((h) => h.name.toLowerCase()));
        const checks = ["strict-transport-security", "content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"];
        const present = checks.filter((c) => have.has(c));
        print(paneId, `${r.status} ${r.status_text} — ${present.length}/${checks.length} security headers present:`);
        for (const c of checks) print(paneId, `  ${have.has(c) ? "✓" : "✗"} ${c}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rss") {
      const url = arg.trim().split(/\s+/)[0];
      if (!url || !/^https?:\/\//i.test(url)) {
        print(paneId, t("term.usageRss", { n: "rss <url>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 15);
        const unesc = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
        const titles = [...r.body.matchAll(/<title>([^<]+)<\/title>/gi)].map((m) => unesc(m[1].trim())).filter(Boolean);
        if (titles.length <= 1) {
          print(paneId, t("term.noResults", { n: url }));
          return true;
        }
        print(paneId, ...titles.slice(1, 16));
        if (titles.length > 16) print(paneId, `… (${titles.length - 16} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "hn") {
      if (!arg.trim()) {
        print(paneId, t("term.usageHn", { n: "hn <query>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(arg.trim())}&tags=story&hitsPerPage=10`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { hits?: { title?: string; points?: number; num_comments?: number }[] };
        const hits = (j.hits ?? []).filter((h) => h.title);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, ...hits.map((h) => `${h.title} — ${h.points ?? 0} pts, ${h.num_comments ?? 0} comments`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "so") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSo", { n: "so <query>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.stackexchange.com/2.3/search?order=desc&sort=votes&intitle=${encodeURIComponent(arg.trim())}&site=stackoverflow`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { items?: { title?: string; score?: number; answer_count?: number; is_answered?: boolean }[] };
        const items = (j.items ?? []).filter((x) => x.title);
        if (!items.length) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        print(paneId, ...items.slice(0, 10).map((x) => `${x.is_answered ? "✓" : "○"} ${x.title} — score ${x.score ?? 0}, ${x.answer_count ?? 0} answers`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pypi") {
      const pkg = arg.trim().split(/\s+/)[0];
      if (!pkg || !/^[\w.\-]+$/i.test(pkg)) {
        print(paneId, t("term.usagePypi", { n: "pypi <package>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://pypi.org/pypi/${encodeURIComponent(pkg)}/json`, [], [], undefined, 15);
        if (r.status === 404) {
          print(paneId, t("term.noResults", { n: pkg }));
          return true;
        }
        const j = JSON.parse(r.body) as { info?: { name?: string; version?: string; summary?: string } };
        const info = j.info ?? {};
        print(paneId, `${info.name ?? pkg} ${info.version ?? ""}`.trim() + (info.summary ? ` — ${info.summary}` : ""));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "totp") {
      const secret = arg.trim().replace(/\s+/g, "").toUpperCase();
      if (!secret || !/^[A-Z2-7]+=*$/.test(secret)) {
        print(paneId, t("term.usageTotp", { n: "totp <base32-secret>" }));
        return true;
      }
      try {
        const bytes = base32ToBytes(secret);
        print(paneId, await hotpCode(bytes, Math.floor(Date.now() / 30000)));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "totp-verify") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const secret = (parts[0] ?? "").replace(/\s+/g, "").toUpperCase();
      const code = parts[1];
      if (!secret || !/^[A-Z2-7]+=*$/.test(secret) || !/^\d{6}$/.test(code ?? "")) {
        print(paneId, t("term.usageTotpVerify", { n: "totp-verify <secret> <code>" }));
        return true;
      }
      try {
        const bytes = base32ToBytes(secret);
        const ctr = Math.floor(Date.now() / 30000);
        let hit: string | null = null;
        for (const d of [-1, 0, 1]) {
          if ((await hotpCode(bytes, ctr + d)) === code) {
            hit = d === 0 ? "current" : d < 0 ? "-30s" : "+30s";
            break;
          }
        }
        print(paneId, hit ? `match (${hit})` : t("term.noResults", { n: code ?? "" }));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "jwtverify") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const token = parts[0];
      const key = parts.slice(1).join(" ");
      if (!token || token.split(".").length !== 3 || !key) {
        print(paneId, t("term.usageJwtverify", { n: "jwtverify <token> <key>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const [h, p, sig] = token.split(".");
        const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const mac = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${h}.${p}`));
        const calc = btoa(String.fromCharCode(...new Uint8Array(mac))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        print(paneId, calc === sig ? t("term.jwtValid") : t("term.jwtInvalid"));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "rpsls") {
      const pick = arg.trim().split(/\s+/)[0]?.toLowerCase();
      const beats: Record<string, string[]> = { rock: ["scissors", "lizard"], paper: ["rock", "spock"], scissors: ["paper", "lizard"], lizard: ["paper", "spock"], spock: ["rock", "scissors"] };
      if (!pick || !beats[pick]) {
        print(paneId, t("term.usageRpsls", { n: "rpsls <rock|paper|scissors|lizard|spock>" }));
        return true;
      }
      const opts = Object.keys(beats);
      const cpu = opts[Math.floor(Math.random() * opts.length)];
      const verdict = pick === cpu ? "draw" : beats[pick].includes(cpu) ? "you win" : "you lose";
      print(paneId, `you: ${pick} · cpu: ${cpu} — ${verdict}`);
      return true;
    }
    if (head === "monty") {
      const n = Math.min(100000, Math.max(100, parseInt(arg.trim(), 10) || 1000));
      let stay = 0;
      let swap = 0;
      for (let i = 0; i < n; i++) {
        const car = Math.floor(Math.random() * 3);
        const pick = Math.floor(Math.random() * 3);
        const open = [0, 1, 2].find((d) => d !== pick && d !== car)!;
        const other = [0, 1, 2].find((d) => d !== pick && d !== open)!;
        if (pick === car) stay += 1;
        if (other === car) swap += 1;
      }
      print(paneId, `stay ${(stay / n * 100).toFixed(1)}% · switch ${(swap / n * 100).toFixed(1)}% (n=${n})`);
      return true;
    }
    if (head === "ignored") {
      try {
        const r = await api.runShellTracked(root, "git status --ignored --short", nextId("run"));
        const files = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter((l) => l.startsWith("!!")).map((l) => l.slice(2).trim()).filter(Boolean);
        if (!files.length) {
          print(paneId, t("term.noIgnored"));
          return true;
        }
        print(paneId, ...files.slice(0, 30));
        if (files.length > 30) print(paneId, `… (${files.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "checkignore") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageCheckignore", { n: "checkignore <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git check-ignore -v -- ${rel}`, nextId("run"));
        const out = stripAnsi(r.output).trim();
        if (!out) {
          print(paneId, t("term.notIgnored", { n: rel }));
          return true;
        }
        print(paneId, out);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lsremote") {
      await shell(paneId, "git ls-remote origin", 4000);
      return true;
    }
    if (head === "pickaxe") {
      const space = arg.search(/\s/);
      const text = space < 0 ? arg.trim() : arg.slice(0, space);
      const file = space < 0 ? "" : arg.slice(space).trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!text || /["$`\\]/.test(text) || (file && !/^[\w.\-/]+$/.test(file))) {
        print(paneId, t("term.usagePickaxe", { n: "pickaxe <text> [file]" }));
        return true;
      }
      await shell(paneId, `git log --oneline -S"${text}" -20${file ? ` -- ${file}` : ""}`, 6000);
      return true;
    }
    if (head === "linehist") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const n = parseInt(parts[1] ?? "", 10);
      if (!file || !/^[\w.\-/]+$/.test(file) || !Number.isInteger(n) || n < 1) {
        print(paneId, t("term.usageLinehist", { n: "linehist <file> <line>" }));
        return true;
      }
      await shell(paneId, `git log --oneline -L ${n},${n}:${file}`, 6000);
      return true;
    }
    if (head === "perfregress") {
      const minMs = Math.min(10000, Math.max(100, parseInt(arg.trim(), 10) || 500));
      try {
        const runs = (await api.listRuns(root)).slice(0, 2);
        if (runs.length < 2) {
          print(paneId, t("term.needRuns"));
          return true;
        }
        const collect = async (xml: string) => {
          const m = new Map<string, number>();
          try {
            const tree = await api.reportTree(xml);
            const walk = (suites: ReportSuite[], prefix: string) => {
              for (const s of suites) {
                const path = prefix ? `${prefix} / ${s.name}` : s.name;
                for (const tst of s.tests) m.set(`${path} :: ${tst.name}`, tst.elapsed_ms ?? 0);
                walk(s.suites, path);
              }
            };
            walk(tree.root.suites, tree.root.name);
          } catch { /* ignore */ }
          return m;
        };
        const now = await collect(runs[0].output_xml);
        const prev = await collect(runs[1].output_xml);
        const slower = [...now.entries()]
          .map(([k, ms]) => ({ k, ms, d: ms - (prev.get(k) ?? ms) }))
          .filter((x) => prev.has(x.k) && x.d >= minMs)
          .sort((a, b) => b.d - a.d)
          .slice(0, 15);
        if (!slower.length) {
          print(paneId, t("term.noSlowdowns", { n: minMs }));
          return true;
        }
        print(paneId, ...slower.map((x) => `+${x.d}ms ${x.k}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cmds") {
      const names = SLASH_COMMANDS.map((c) => c.cmd);
      print(paneId, `${names.length} functions:`);
      for (let i = 0; i < names.length; i += 8) print(paneId, names.slice(i, i + 8).join(", "));
      return true;
    }
    if (head === "compliment") {
      const lines = [
        "Your tests are deterministic and your locators are stable.",
        "You write commits worth reading.",
        "Your suites run green on the first try. Allegedly. Today counts.",
        "You actually update the docs. Respect.",
        "Your branches are short-lived and your reviews are kind.",
        "You delete more code than you add. Beautiful.",
        "Your flaky-test hunts are legendary.",
        "You rebase with confidence and push with care.",
        "Your variable names need no comments.",
        "Nobody has ever had to ask you what a test does.",
      ];
      print(paneId, lines[Math.floor(Math.random() * lines.length)]);
      return true;
    }
    if (head === "testdiff") {
      try {
        const runs = (await api.listRuns(root)).slice(0, 2);
        if (runs.length < 2) {
          print(paneId, t("term.needRuns"));
          return true;
        }
        const collect = async (xml: string) => {
          const s = new Set<string>();
          try {
            const tree = await api.reportTree(xml);
            const walk = (suites: ReportSuite[], prefix: string) => {
              for (const x of suites) {
                const path = prefix ? `${prefix} / ${x.name}` : x.name;
                for (const tst of x.tests) s.add(`${path} :: ${tst.name}`);
                walk(x.suites, path);
              }
            };
            walk(tree.root.suites, tree.root.name);
          } catch { /* ignore */ }
          return s;
        };
        const now = await collect(runs[0].output_xml);
        const prev = await collect(runs[1].output_xml);
        const added = [...now].filter((k) => !prev.has(k));
        const removed = [...prev].filter((k) => !now.has(k));
        if (!added.length && !removed.length) {
          print(paneId, t("term.noChanges"));
          return true;
        }
        if (added.length) {
          print(paneId, `added (${added.length}):`);
          print(paneId, ...added.slice(0, 15).map((k) => `  + ${k}`));
        }
        if (removed.length) {
          print(paneId, `removed (${removed.length}):`);
          print(paneId, ...removed.slice(0, 15).map((k) => `  − ${k}`));
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kwunusedargs") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const name = parts.slice(1).join(" ");
      if (!file || !name) {
        print(paneId, t("term.usageKwunusedargs", { n: "kwunusedargs <file> <keyword>" }));
        return true;
      }
      try {
        const abs = `${root}/${file}`;
        const parsed = await api.parseFile(abs);
        const kw = parsed.keywords.find((k) => k.name.toLowerCase() === name.toLowerCase());
        if (!kw) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        const block = await api.getKeywordBlock(abs, kw.name).catch(() => null);
        const body = (block ?? "").split("\n").filter((l) => !/\[Arguments\]/i.test(l)).join("\n");
        const unused = (kw.args ?? []).map((a) => a.replace(/^\$\{/, "").replace(/\}$/, "").split("=")[0].trim()).filter((a) => a && !body.includes(a));
        if (!unused.length) {
          print(paneId, t("term.allUsed", { n: kw.name }));
          return true;
        }
        print(paneId, `${unused.length} unused argument(s) in ${kw.name}:`);
        print(paneId, ...unused.map((a) => `  \${${a}}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "kwcomplex") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(20, Math.max(1, parseInt(parts[1] ?? "", 10) || 10));
      if (!file) {
        print(paneId, t("term.usageKwcomplex", { n: "kwcomplex <file> [n]" }));
        return true;
      }
      try {
        const abs = `${root}/${file}`;
        const parsed = await api.parseFile(abs);
        if (!parsed.keywords.length) {
          print(paneId, t("term.noResults", { n: file }));
          return true;
        }
        const rows: { name: string; branches: number }[] = [];
        for (const k of parsed.keywords.slice(0, 20)) {
          try {
            const block = await api.getKeywordBlock(abs, k.name).catch(() => null);
            if (!block) continue;
            const branches = block.split("\n").slice(1).filter((l) => /^\s*(\.\.\.\s+)?(IF|ELSE IF|ELSE|FOR|WHILE|TRY|EXCEPT|FINALLY|WHEN|BREAK|CONTINUE|RETURN)\b/i.test(l)).length;
            rows.push({ name: k.name, branches });
          } catch { /* skip */ }
        }
        rows.sort((a, b) => b.branches - a.branches);
        print(paneId, ...rows.slice(0, n).map((r) => `${r.branches} branches — ${r.name}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "envdiff") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageEnvdiff", { n: "envdiff <a> <b>" }));
        return true;
      }
      try {
        const c = await api.readProjectConfig(root);
        const find = (n: string) => c.easyrf.envs.find((e) => e.name.toLowerCase() === n.toLowerCase());
        const a = find(parts[0]);
        const b = find(parts[1]);
        if (!a || !b) {
          print(paneId, t("term.noResults", { n: !a ? parts[0] : parts[1] }));
          return true;
        }
        const rows: [string, string, string][] = [
          ["python", a.python || "(auto)", b.python || "(auto)"],
          ["log_level", a.log_level, b.log_level],
          ["output_dir", a.output_dir || "(default)", b.output_dir || "(default)"],
          ["suites", a.suites.join(", ") || "(all)", b.suites.join(", ") || "(all)"],
          ["include_tags", (a.include_tags ?? []).join(", ") || "—", (b.include_tags ?? []).join(", ") || "—"],
          ["exclude_tags", (a.exclude_tags ?? []).join(", ") || "—", (b.exclude_tags ?? []).join(", ") || "—"],
          ["parallel", String(a.parallel ?? 0), String(b.parallel ?? 0)],
          ["vars", (a.vars ?? []).join(" ") || "—", (b.vars ?? []).join(" ") || "—"],
        ];
        const diff = rows.filter(([, x, y]) => x !== y);
        if (!diff.length) {
          print(paneId, t("term.identical", { n: `${a.name} / ${b.name}` }));
          return true;
        }
        print(paneId, ...diff.map(([k, x, y]) => `${k}: ${x} → ${y}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cloneenv") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageCloneenv", { n: "cloneenv <src> <dst>" }));
        return true;
      }
      try {
        const cfg = await api.readProjectConfig(root);
        const src = cfg.easyrf.envs.find((e) => e.name.toLowerCase() === parts[0].toLowerCase());
        if (!src) {
          print(paneId, t("term.noResults", { n: parts[0] }));
          return true;
        }
        if (cfg.easyrf.envs.some((e) => e.name.toLowerCase() === parts[1].toLowerCase())) {
          print(paneId, t("term.envExists", { n: parts[1] }));
          return true;
        }
        cfg.easyrf.envs.push({ ...JSON.parse(JSON.stringify(src)), name: parts[1] });
        await api.writeEasyrfConfig(root, cfg.easyrf);
        print(paneId, t("term.envCloned", { o: src.name, n: parts[1] }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dupfiles") {
      const dir = arg.trim().split(/\s+/).filter(Boolean)[0]?.replace(/^\/+/, "") || "";
      try {
        const tree = await api.listTree(root);
        const files: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (files.length >= 100) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (rel === ".git" || rel.startsWith(".git/") || rel === "node_modules" || rel.startsWith("node_modules/")) continue;
              walk(c, rel);
            } else if (!dir || rel === dir || rel.startsWith(`${dir}/`)) {
              files.push(rel);
            }
          }
        };
        walk(tree, "");
        const byHash = new Map<string, string[]>();
        for (const f of files) {
          try {
            const text = await api.readFile(`${root}/${f}`);
            if (!text) continue;
            let h = 0xcbf29ce484222325n;
            for (const b of new TextEncoder().encode(text)) {
              h ^= BigInt(b);
              h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
            }
            const key = h.toString(16);
            if (!byHash.has(key)) byHash.set(key, []);
            byHash.get(key)!.push(f);
          } catch { /* skip unreadable/binary */ }
        }
        const dupes = [...byHash.values()].filter((g) => g.length > 1);
        if (!dupes.length) {
          print(paneId, "duplicate files: none found ✓");
          return true;
        }
        print(paneId, `duplicate file(s) (${dupes.length} groups):`);
        for (const g of dupes.slice(0, 10)) print(paneId, `  ${g.join(" = ")}`);
        if (dupes.length > 10) print(paneId, `  … (${dupes.length - 10} more groups)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "csv2json") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageCsv2json", { n: "csv2json <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const parseRow = (line: string): string[] => {
          const out: string[] = [];
          let cur = "";
          let quoted = false;
          for (let i = 0; i < line.length; i++) {
            const c = line[i];
            if (quoted) {
              if (c === '"') {
                if (line[i + 1] === '"') {
                  cur += '"';
                  i += 1;
                } else quoted = false;
              } else cur += c;
            } else if (c === '"') quoted = true;
            else if (c === ",") {
              out.push(cur);
              cur = "";
            } else cur += c;
          }
          out.push(cur);
          return out;
        };
        const rows = text.split("\n").filter((l) => l.trim()).map(parseRow).filter((r) => r.length > 1 || r[0] !== "");
        if (rows.length < 2) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        const [header, ...body] = rows;
        const objs = body.map((r) => Object.fromEntries(header.map((h, i) => [h || `col${i + 1}`, r[i] ?? ""])));
        const out = JSON.stringify(objs, null, 2).split("\n");
        print(paneId, ...out.slice(0, 40));
        if (out.length > 40) print(paneId, `… (capped at 40 of ${out.length} lines)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "linkcheck") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageLinkcheck", { n: "linkcheck <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const urls = [...new Set(text.match(/https?:\/\/[^\s)"'\]]+/gi) ?? [])].slice(0, 10);
        if (!urls.length) {
          print(paneId, t("term.noLinks"));
          return true;
        }
        for (const u of urls) {
          try {
            const r = await httpSend("GET", u, [], [], undefined, 10);
            print(paneId, `${r.status >= 200 && r.status < 400 ? "✓" : "✗"} ${r.status} ${u}`);
          } catch (e: any) {
            print(paneId, `✗ ERR ${u}`);
          }
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "toc") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageToc", { n: "toc <file>" }));
        return true;
      }
      try {
        const lines = (await api.readFile(`${root}/${rel}`)).split("\n");
        const out: string[] = [];
        for (const l of lines) {
          const m = l.match(/^(#{1,6})\s+(.+?)\s*$/);
          if (!m) continue;
          const anchor = m[2].toLowerCase().replace(/[^\w\- ]/g, "").trim().replace(/\s+/g, "-");
          out.push(`${"  ".repeat(m[1].length - 1)}- [${m[2]}](#${anchor})`);
          if (out.length >= 40) break;
        }
        if (!out.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...out);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "aigrammar") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageAigrammar", { n: "aigrammar <file>" }));
        return true;
      }
      try {
        const content = (await api.readFile(`${root}/${rel}`)).slice(0, 2000);
        if (!content.trim()) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        await askAi(`Proofread this text for grammar, spelling and clarity. List each issue as: line — problem → fix. Be brief:\n\n${content}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "jsonsort") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageJsonsort", { n: "jsonsort <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const data: unknown = JSON.parse(await api.readFile(abs));
        const sortDeep = (v: unknown): unknown => {
          if (Array.isArray(v)) return v.map(sortDeep);
          if (v !== null && typeof v === "object") {
            return Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, sortDeep((v as Record<string, unknown>)[k])]));
          }
          return v;
        };
        const out = `${JSON.stringify(sortDeep(data), null, 2)}\n`;
        const cur = await api.readFile(abs);
        if (cur === out || cur === out.slice(0, -1)) {
          print(paneId, t("term.alreadySorted"));
          return true;
        }
        await api.writeFile(abs, out);
        onChanged();
        print(paneId, t("term.keysSorted", { n: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "imgalt") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageImgalt", { n: "imgalt <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n")
          .map((l, i) => ({ l, n: i + 1 }))
          .filter((x) => /!\[\s*\]\(/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.allHaveAlt"));
          return true;
        }
        print(paneId, `${hits.length} image(s) missing alt text in ${rel}:`);
        print(paneId, ...hits.slice(0, 20).map((x) => `  ${x.n}: ${x.l.trim().slice(0, 120)}`));
        if (hits.length > 20) print(paneId, `  … (${hits.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "churn") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageChurn", { n: "churn <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git log --oneline -- ${rel}`, nextId("run"));
        const n = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter(Boolean).length;
        print(paneId, t("term.churned", { n, f: rel }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "fileauthors") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageFileauthors", { n: "fileauthors <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git shortlog -sn -- ${rel}`, nextId("run"));
        const rows = stripAnsi(r.output).split("\n").map((l) => l.trim().match(/^(\d+)\s+(.+)$/)).filter((m): m is RegExpMatchArray => !!m).slice(0, 10);
        if (!rows.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, ...rows.map((m, i) => `${i + 1}. ${m[2]} (${m[1]})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lasttouch") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageLasttouch", { n: "lasttouch <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git log -1 --format=%an^%ad^%s -- ${rel}`, nextId("run"));
        const parts = stripAnsi(r.output).trim().split("^");
        if (parts.length < 3 || !parts[0]) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        print(paneId, `${parts[1]} — ${parts[0]}: ${parts.slice(2).join("^")}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "piiscan") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usagePiiscan", { n: "piiscan <file>" }));
        return true;
      }
      try {
        const checks: [string, RegExp][] = [
          ["email", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
          ["ipv4", /\b\d{1,3}(\.\d{1,3}){3}\b/],
          ["aws-key", /\bAKIA[0-9A-Z]{16}\b/],
          ["github-token", /\b(ghp|gho|github_pat)_[A-Za-z0-9_]+/],
          ["slack-token", /\bxox[bap]-/],
          ["stripe-key", /\bsk_(live|test)_/],
          ["api-secret", /(api[_-]?key|secret|passwd|password|token)\s*[:=]\s*['"][^'"]+['"]/i],
          ["private-key", /-----BEGIN (RSA |OPENSSH |PGP )?PRIVATE KEY-----/],
        ];
        const lines = (await api.readFile(`${root}/${rel}`)).split("\n");
        const hits: string[] = [];
        lines.forEach((l, i) => {
          for (const [kind, re] of checks) {
            if (re.test(l)) {
              hits.push(`  ${i + 1}: possible ${kind}`);
              break;
            }
          }
        });
        if (!hits.length) {
          print(paneId, t("term.noPii"));
          return true;
        }
        print(paneId, `${hits.length} suspicious line(s) in ${rel} (values hidden):`);
        print(paneId, ...hits.slice(0, 30));
        if (hits.length > 30) print(paneId, `  … (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "entropy") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const rel = parts[0]?.replace(/^\/+/, "");
      const threshold = Math.min(8, Math.max(3, parseFloat(parts[1] ?? "") || 4.5));
      if (!rel) {
        print(paneId, t("term.usageEntropy", { n: "entropy <file> [threshold]" }));
        return true;
      }
      try {
        const lines = (await api.readFile(`${root}/${rel}`)).split("\n");
        const scored: { n: number; e: number; l: string }[] = [];
        for (let i = 0; i < lines.length; i++) {
          const l = lines[i].trim();
          if (l.length < 20) continue;
          const freq = new Map<string, number>();
          for (const c of l) freq.set(c, (freq.get(c) ?? 0) + 1);
          let e = 0;
          for (const c of freq.values()) {
            const p = c / l.length;
            e -= p * Math.log2(p);
          }
          if (e >= threshold) scored.push({ n: i + 1, e, l });
        }
        if (!scored.length) {
          print(paneId, t("term.noPii"));
          return true;
        }
        scored.sort((a, b) => b.e - a.e);
        print(paneId, ...scored.slice(0, 20).map((x) => `  ${x.e.toFixed(2)} line ${x.n}: ${x.l.slice(0, 60)}${x.l.length > 60 ? "…" : ""}`));
        if (scored.length > 20) print(paneId, `  … (${scored.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "uncamel") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUncamel", { n: "uncamel <text>" }));
        return true;
      }
      print(paneId, arg.trim().replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").replace(/([a-z0-9])([A-Z])/g, "$1 $2"));
      return true;
    }
    if (head === "aitestsmell") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageAitestsmell", { n: "aitestsmell <file>" }));
        return true;
      }
      try {
        const content = (await api.readFile(`${root}/${rel}`)).slice(0, 2000);
        if (!content.trim()) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        await askAi(`Review this Robot Framework file for test smells (mystery guest, eager test, Sleepy test, magic numbers, duplicated setup, overly long tests). List each smell with the keyword/test name and a one-line fix:\n\n${content}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "aijson") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAijson", { n: "aijson <description>" }));
        return true;
      }
      await askAi(`Output ONLY valid JSON (no markdown fences, no commentary) for this description:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "airegexexp") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAiregexexp", { n: "airegexexp <pattern>" }));
        return true;
      }
      await askAi(`Explain this regular expression part by part, then give two strings it matches and one it does not:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "aipr") {
      try {
        const file = arg.trim().split(/\s+/).filter(Boolean)[0]?.replace(/^\/+/, "");
        const r = await api.runShellTracked(root, file ? `git diff -- ${file}` : "git diff", nextId("run"));
        const diff = stripAnsi(r.output).trim().slice(0, 4000);
        if (!diff) {
          print(paneId, t("term.noResults", { n: "diff" }));
          return true;
        }
        await askAi(`Write a pull request title (≤72 chars) and a short description (what + why + testing) for this diff. Output only the title line, a blank line, then the body:\n\n${diff}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "threatfox") {
      const ioc = arg.trim().split(/\s+/)[0];
      if (!ioc) {
        print(paneId, t("term.usageThreatfox", { n: "threatfox <ioc>" }));
        return true;
      }
      try {
        const r = await httpSend("POST", "https://threatfox-api.abuse.ch/api/v1/", [["Content-Type", "application/json"]], [], JSON.stringify({ query: "search_ioc", search_term: ioc }), 15);
        const j = JSON.parse(r.body) as { query_status?: string; data?: { threat_type?: string; malware?: string; confidence_level?: number; first_seen?: string }[] };
        if (j.query_status !== "ok" || !j.data?.length) {
          print(paneId, t("term.noResults", { n: ioc }));
          return true;
        }
        print(paneId, ...j.data.slice(0, 5).map((d) => `${d.threat_type ?? "?"} · ${d.malware ?? "?"} (confidence ${d.confidence_level ?? "?"}, first seen ${d.first_seen ?? "?"})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "subdomains") {
      const domain = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
        print(paneId, t("term.usageSubdomains", { n: "subdomains <domain>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://crt.sh/?q=%25.${encodeURIComponent(domain)}&output=json`, [], [], undefined, 20);
        const j = JSON.parse(r.body) as { name_value?: string }[];
        const names = [...new Set(j.flatMap((x) => (x.name_value ?? "").split("\n")).map((s) => s.trim().toLowerCase()).filter((s) => s && s.endsWith(domain)))];
        if (!names.length) {
          print(paneId, t("term.noResults", { n: domain }));
          return true;
        }
        print(paneId, `${names.length} subdomain(s):`);
        print(paneId, ...names.slice(0, 30));
        if (names.length > 30) print(paneId, `… (${names.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "fivewhys") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFivewhys", { n: "fivewhys <problem>" }));
        return true;
      }
      await askAi(`Run a five-whys root-cause analysis on this problem. Number each why (1-5), end with the likely root cause and one countermeasure:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "premortem") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePremortem", { n: "premortem <plan>" }));
        return true;
      }
      await askAi(`Run a premortem on this plan: imagine it has failed spectacularly. List the 3 most plausible failure modes, why each would happen, and one prevention per mode:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "swot") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSwot", { n: "swot <topic>" }));
        return true;
      }
      await askAi(`Give a concise SWOT analysis (2-3 bullets each: Strengths, Weaknesses, Opportunities, Threats) for:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "acceptance") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAcceptance", { n: "acceptance <feature>" }));
        return true;
      }
      await askAi(`Write Gherkin acceptance criteria (Feature + 2-3 Scenarios with Given/When/Then) for:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "eliexplain") {
      if (!arg.trim()) {
        print(paneId, t("term.usageEliexplain", { n: "eliexplain <topic>" }));
        return true;
      }
      await askAi(`Explain this like I'm five — simple words, one short analogy, no jargon:\n\n${arg.trim().slice(0, 500)}`);
      return true;
    }
    if (head === "testgrowth") {
      const n = Math.min(30, Math.max(2, parseInt(arg.trim(), 10) || 15));
      try {
        const runs = (await api.listRuns(root)).slice(0, n).reverse();
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        print(paneId, ...runs.map((r) => `${new Date(r.ts * 1000).toLocaleDateString()} — ${r.passed + r.failed + r.skipped} tests`));
        if (runs.length > 1) {
          const d = runs[runs.length - 1].passed + runs[runs.length - 1].failed + runs[runs.length - 1].skipped - (runs[0].passed + runs[0].failed + runs[0].skipped);
          print(paneId, `growth: ${d >= 0 ? "+" : ""}${d} tests over ${runs.length} runs`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "passtrend") {
      const n = Math.min(30, Math.max(2, parseInt(arg.trim(), 10) || 15));
      try {
        const runs = (await api.listRuns(root)).slice(0, n).reverse();
        if (!runs.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        print(paneId, ...runs.map((r) => {
          const total = r.passed + r.failed;
          const pct = total ? Math.round((r.passed / total) * 100) : 100;
          const bars = Math.round(pct / 10);
          return `${new Date(r.ts * 1000).toLocaleDateString()} ${"█".repeat(bars)}${"░".repeat(10 - bars)} ${pct}%`;
        }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "timetogreen") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        if (all[0].code === 0) {
          print(paneId, t("term.greenNow"));
          return true;
        }
        const g = all.find((r) => r.code === 0);
        if (!g) {
          print(paneId, t("term.neverGreen"));
          return true;
        }
        const s = Math.max(0, Math.floor(Date.now() / 1000 - g.ts));
        const ago = s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`;
        print(paneId, t("term.redSince", { n: ago }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "hotspot") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageHotspot", { n: "hotspot <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git log --oneline -- ${rel}`, nextId("run"));
        const commits = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter(Boolean).length;
        const abs = `${root}/${rel}`;
        const parsed = await api.parseFile(abs);
        let branches = 0;
        for (const k of parsed.keywords.slice(0, 20)) {
          try {
            const block = await api.getKeywordBlock(abs, k.name).catch(() => null);
            if (!block) continue;
            branches = Math.max(branches, block.split("\n").slice(1).filter((l) => /^\s*(\.\.\.\s+)?(IF|ELSE IF|ELSE|FOR|WHILE|TRY|EXCEPT|FINALLY|WHEN|BREAK|CONTINUE|RETURN)\b/i.test(l)).length);
          } catch { /* skip */ }
        }
        const score = commits * (1 + branches);
        print(paneId, `${rel}: hotspot score ${score} (${commits} commits × ${branches} max branches + 1)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "owasp") {
      print(
        paneId,
        "OWASP Top 10 (2021):",
        "  A01 Broken Access Control · A02 Cryptographic Failures · A03 Injection",
        "  A04 Insecure Design · A05 Security Misconfiguration · A06 Vulnerable Components",
        "  A07 Auth Failures · A08 Data/Software Integrity Failures",
        "  A09 Logging/Monitoring Failures · A10 Server-Side Request Forgery"
      );
      return true;
    }
    if (head === "dmarc" || head === "spf") {
      const domain = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
        print(paneId, t(head === "dmarc" ? "term.usageDmarc" : "term.usageSpf", { n: `${head} <domain>` }));
        return true;
      }
      try {
        const q = head === "dmarc" ? `_dmarc.${domain}` : domain;
        const r = await httpSend("GET", `https://dns.google/resolve?name=${encodeURIComponent(q)}&type=TXT`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { Answer?: { data?: string }[] };
        const recs = (j.Answer ?? []).map((a) => (a.data ?? "").replace(/^"|"$/g, "")).filter(Boolean);
        const want = head === "dmarc" ? /^v=DMARC1/i : /^v=spf1/i;
        const hit = recs.find((x) => want.test(x));
        if (!hit) {
          print(paneId, head === "dmarc" ? t("term.noDmarc", { n: domain }) : t("term.noSpf", { n: domain }));
          return true;
        }
        print(paneId, hit);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "filehealth") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageFilehealth", { n: "filehealth <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${rel}`;
        const [diags, parsed, todos] = await Promise.all([
          api.validateLayer(abs, root).catch(() => []),
          api.parseFile(abs).catch(() => ({ keywords: [], imports: [] })),
          api.scanTodos(root, 500).catch(() => []),
        ]);
        const myTodos = todos.filter((x) => x.file === rel);
        const score = Math.max(0, 100 - 10 * Math.min(diags.length, 8) - 2 * Math.min(myTodos.length, 10));
        print(paneId, `${rel}: ${score}/100`);
        print(paneId, `  diagnostics: ${diags.length} · todos: ${myTodos.length} · keywords: ${parsed.keywords.length}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "qualitygate") {
      try {
        const all = await api.validateProject(root);
        const n = all.reduce((a, f) => a + f.diagnostics.length, 0);
        print(paneId, n === 0 ? t("term.gatePass") : t("term.gateFail", { n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ready") {
      try {
        const [all, st] = await Promise.all([api.listRuns(root).catch(() => []), api.gitStatus(root).catch(() => null)]);
        const latest = all[0];
        const green = !!latest && latest.code === 0;
        const cleanTree = !st || (st.staged.length === 0 && st.unstaged.length === 0 && st.untracked.length === 0);
        print(paneId, `tests: ${latest ? (green ? `✓ last run green (${latest.passed} passed)` : `✗ last run failed (${latest.failed} failed)`) : "— no runs yet"}`);
        print(paneId, `tree: ${st ? (cleanTree ? "✓ clean" : `✗ dirty (${st.staged.length + st.unstaged.length} modified, ${st.untracked.length} untracked)`) : "— unknown"}`);
        print(paneId, green && cleanTree ? t("term.readyYes") : t("term.readyNo"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "busfactor") {
      try {
        const log = await api.gitLog(root, 200);
        const counts = new Map<string, number>();
        for (const c of log) counts.set(c.author || "(unknown)", (counts.get(c.author || "(unknown)") ?? 0) + 1);
        const total = [...counts.values()].reduce((a, b) => a + b, 0);
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
        if (!top || !total) {
          print(paneId, t("term.noResults", { n: "commits" }));
          return true;
        }
        print(paneId, t("term.busfactor", { n: counts.size, a: top[0], p: Math.round((top[1] / total) * 100) }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "commitcount") {
      try {
        const r = await api.runShellTracked(root, "git rev-list --all --count", nextId("run"));
        const n = parseInt(stripAnsi(r.output).trim(), 10);
        print(paneId, Number.isFinite(n) ? t("term.commits", { n }) : t("term.noResults", { n: "commits" }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "logfollow") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageLogfollow", { n: "logfollow <file>" }));
        return true;
      }
      await shell(paneId, `git log --follow --oneline -- ${rel}`, 4000);
      return true;
    }
    if (head === "deleted") {
      try {
        const r = await api.runShellTracked(root, "git ls-files -d", nextId("run"));
        const files = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter(Boolean);
        if (!files.length) {
          print(paneId, t("term.noDeleted"));
          return true;
        }
        print(paneId, ...files.slice(0, 30).map((f) => `✗ ${f}`));
        if (files.length > 30) print(paneId, `… (${files.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dupname") {
      try {
        const tree = await api.listTree(root);
        const byName = new Map<string, string[]>();
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (byName.size > 500) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (rel === ".git" || rel.startsWith(".git/") || rel === "node_modules" || rel.startsWith("node_modules/")) continue;
              walk(c, rel);
            } else {
              if (!byName.has(c.name)) byName.set(c.name, []);
              byName.get(c.name)!.push(rel);
            }
          }
        };
        walk(tree, "");
        const dupes = [...byName.entries()].filter(([, v]) => new Set(v.map((p) => p.split("/").slice(0, -1).join("/"))).size > 1);
        if (!dupes.length) {
          print(paneId, "duplicate filenames: none found ✓");
          return true;
        }
        print(paneId, `duplicate filenames (${dupes.length}):`);
        for (const [name, paths] of dupes.slice(0, 15)) print(paneId, `  ${name} — ${paths.slice(0, 4).join(", ")}${paths.length > 4 ? ` (+${paths.length - 4})` : ""}`);
        if (dupes.length > 15) print(paneId, `  … (${dupes.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stripmd") {
      if (!arg.trim()) {
        print(paneId, t("term.usageStripmd", { n: "stripmd <text>" }));
        return true;
      }
      const out = arg
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/(\*\*|__)(.*?)\1/g, "$2")
        .replace(/(^|[^*\w])\*([^*\n]+)\*/g, "$1$2")
        .replace(/(^|[^_\w])_([^_\n]+)_/g, "$1$2")
        .replace(/~~(.*?)~~/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^>\s?/gm, "")
        .replace(/^([-*_])\1{2,}\s*$/gm, "")
        .trim();
      print(paneId, out || t("term.noResults", { n: arg.trim() }));
      return true;
    }
    if (head === "geohash") {
      const parts = arg.trim().split(/[\s,]+/).filter(Boolean).map(Number);
      const [lat, lon] = parts;
      if (parts.length !== 2 || !parts.every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        print(paneId, t("term.usageGeohash", { n: "geohash <lat> <lon>" }));
        return true;
      }
      const base = "0123456789bcdefghjkmnpqrstuvwxyz";
      let latR = [-90, 90];
      let lonR = [-180, 180];
      let even = true;
      let bits = 0;
      let ch = 0;
      let out = "";
      while (out.length < 9) {
        if (even) {
          const mid = (lonR[0] + lonR[1]) / 2;
          if (lon >= mid) {
            ch = ch * 2 + 1;
            lonR = [mid, lonR[1]];
          } else {
            ch = ch * 2;
            lonR = [lonR[0], mid];
          }
        } else {
          const mid = (latR[0] + latR[1]) / 2;
          if (lat >= mid) {
            ch = ch * 2 + 1;
            latR = [mid, latR[1]];
          } else {
            ch = ch * 2;
            latR = [latR[0], mid];
          }
        }
        even = !even;
        bits += 1;
        if (bits === 5) {
          out += base[ch];
          bits = 0;
          ch = 0;
        }
      }
      print(paneId, out);
      return true;
    }
    if (head === "dist") {
      const parts = arg.trim().split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length !== 4 || !parts.every(Number.isFinite) || Math.abs(parts[0]) > 90 || Math.abs(parts[2]) > 90 || Math.abs(parts[1]) > 180 || Math.abs(parts[3]) > 180) {
        print(paneId, t("term.usageDist", { n: "dist <lat1> <lon1> <lat2> <lon2>" }));
        return true;
      }
      const rad = (d: number) => (d * Math.PI) / 180;
      const [la1, lo1, la2, lo2] = parts.map(rad);
      const h = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2;
      const km = 2 * 6371 * Math.asin(Math.sqrt(h));
      print(paneId, `${km.toFixed(1)} km (${(km * 0.621371).toFixed(1)} mi)`);
      return true;
    }
    if (head === "convert") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = Number(parts[0]);
      const from = (parts[1] ?? "").toLowerCase();
      const to = (parts[2] ?? "").toLowerCase();
      const tables: Record<string, { base: string; units: Record<string, number> }> = {
        length: { base: "m", units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254, mi: 1609.344, yd: 0.9144 } },
        mass: { base: "kg", units: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523125, t: 1000 } },
        volume: { base: "l", units: { l: 1, ml: 0.001, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.24, floz: 0.0295735295625 } },
        speed: { base: "ms", units: { "m/s": 1, ms: 1, kph: 1 / 3.6, "km/h": 1 / 3.6, mph: 0.44704, knots: 0.5144444444 } },
        data: { base: "b", units: { b: 1, kb: 1000, mb: 1000 ** 2, gb: 1000 ** 3, tb: 1000 ** 4, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 } },
      };
      const entry = Object.entries(tables).find(([, t]) => t.units[from] !== undefined && t.units[to] !== undefined);
      const isTemp = ["c", "f", "k"].includes(from) && ["c", "f", "k"].includes(to);
      if (!Number.isFinite(n) || !from || !to || (!entry && !isTemp)) {
        print(paneId, t("term.usageConvert", { n: "convert <n> <from> <to>" }));
        return true;
      }
      let result: number;
      if (isTemp) {
        const toC = from === "c" ? n : from === "f" ? ((n - 32) * 5) / 9 : n - 273.15;
        result = to === "c" ? toC : to === "f" ? (toC * 9) / 5 + 32 : toC + 273.15;
      } else {
        const t = entry![1];
        result = (n * t.units[from]) / t.units[to];
      }
      const rounded = Math.abs(result) >= 10000 || (result !== 0 && Math.abs(result) < 0.0001) ? result.toExponential(4) : String(Math.round(result * 10000) / 10000);
      print(paneId, `${n} ${parts[1]} = ${rounded} ${parts[2]}`);
      return true;
    }
    if (head === "streak") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        let n = 0;
        const won = all[0].code === 0;
        for (const r of all) {
          if ((r.code === 0) !== won) break;
          n += 1;
        }
        print(paneId, won ? t("term.streakGreen", { n }) : t("term.streakRed", { n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "leven") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageLeven", { n: "leven <a> <b>" }));
        return true;
      }
      const a = parts[0];
      const b = parts.slice(1).join(" ");
      const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 0; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
      }
      print(paneId, String(dp[a.length][b.length]));
      return true;
    }
    if (head === "soundex") {
      const word = arg.trim().split(/\s+/)[0]?.toUpperCase().replace(/[^A-Z]/g, "");
      if (!word) {
        print(paneId, t("term.usageSoundex", { n: "soundex <word>" }));
        return true;
      }
      const map: Record<string, string> = { B: "1", F: "1", P: "1", V: "1", C: "2", G: "2", J: "2", K: "2", Q: "2", S: "2", X: "2", Z: "2", D: "3", T: "3", L: "4", M: "5", N: "5", R: "6" };
      let code = word[0];
      let prev = map[word[0]] ?? "";
      for (const c of word.slice(1)) {
        if (c === "H" || c === "W") continue; // ignored, do not separate codes
        const d = map[c] ?? "";
        if (!d) {
          prev = ""; // vowels separate codes
          continue;
        }
        if (d !== prev) code += d;
        prev = d;
        if (code.length >= 4) break;
      }
      print(paneId, (code + "000").slice(0, 4));
      return true;
    }
    if (head === "bidi") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageBidi", { n: "bidi <file>" }));
        return true;
      }
      try {
        const hits = (await api.readFile(`${root}/${rel}`)).split("\n")
          .map((l, i) => ({ l, n: i + 1 }))
        // Bidi controls (trojan source), joiners, zero-width chars, BOM, Arabic letter mark.
        .filter((x) => /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u061C\u180E]/.test(x.l));
        if (!hits.length) {
          print(paneId, t("term.noBidi"));
          return true;
        }
        print(paneId, `${hits.length} line(s) with bidi/zero-width chars in ${rel}:`);
        print(paneId, ...hits.slice(0, 30).map((x) => `  ${x.n}: ${x.l.trim().slice(0, 100)}`));
        if (hits.length > 30) print(paneId, `  … (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cracktime") {
      if (!arg) {
        print(paneId, t("term.usageCracktime", { n: "cracktime <password>" }));
        return true;
      }
      let pool = 0;
      if (/[a-z]/.test(arg)) pool += 26;
      if (/[A-Z]/.test(arg)) pool += 26;
      if (/[0-9]/.test(arg)) pool += 10;
      if (/[^a-zA-Z0-9]/.test(arg)) pool += 32;
      const entropy = arg.length * Math.log2(Math.max(pool, 2));
      const secs = 2 ** (entropy - 1) / 1e10;
      const human = secs < 1 ? "instantly" : secs < 60 ? `~${Math.round(secs)}s` : secs < 3600 ? `~${Math.round(secs / 60)}m` : secs < 86400 ? `~${Math.round(secs / 3600)}h` : secs < 31557600 ? `~${Math.round(secs / 86400)}d` : secs < 31557600 * 1000 ? `~${Math.round(secs / 31557600)}y` : "effectively never";
      print(paneId, `${arg.length} chars, ~${Math.round(entropy)} bits — crackable ${human} (10B guesses/s)`);
      return true;
    }
    if (head === "dnssec") {
      const domain = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
        print(paneId, t("term.usageDnssec", { n: "dnssec <domain>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=DNSKEY`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { Answer?: unknown[] };
        print(paneId, j.Answer?.length ? t("term.dnssecYes", { n: domain }) : t("term.dnssecNo", { n: domain }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mixedcontent") {
      const url = arg.trim().split(/\s+/)[0];
      if (!url || !/^https:\/\//i.test(url)) {
        print(paneId, t("term.usageMixedcontent", { n: "mixedcontent <https-url>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", url, [], [], undefined, 20);
        const body = (r.body ?? "").slice(0, 200000);
        const hits = [...new Set(body.match(/http:\/\/(?!localhost|127\.0\.0\.1)[^\s"'<>]+/gi) ?? [])];
        if (!hits.length) {
          print(paneId, t("term.noMixedContent"));
          return true;
        }
        print(paneId, `${hits.length} http:// subresource(s):`);
        print(paneId, ...hits.slice(0, 15));
        if (hits.length > 15) print(paneId, `… (${hits.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "fx") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const amount = Number(parts[0]);
      const from = (parts[1] ?? "").toUpperCase();
      const to = (parts[2] ?? "").toUpperCase();
      if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
        print(paneId, t("term.usageFx", { n: "fx <amount> <from> <to>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { rates?: Record<string, number> };
        const v = j.rates?.[to];
        if (v === undefined) {
          print(paneId, t("term.noResults", { n: `${from}→${to}` }));
          return true;
        }
        print(paneId, `${amount} ${from} = ${v} ${to}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "crypto") {
      const id = arg.trim().split(/\s+/)[0]?.toLowerCase();
      if (!id || !/^[a-z0-9-]+$/.test(id)) {
        print(paneId, t("term.usageCrypto", { n: "crypto <coin-id>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as Record<string, { usd?: number }>;
        if (j[id]?.usd === undefined) {
          print(paneId, t("term.noResults", { n: id }));
          return true;
        }
        print(paneId, `${id}: $${j[id].usd!.toLocaleString("en-US")}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stock") {
      const sym = arg.trim().split(/\s+/)[0]?.toUpperCase();
      if (!sym || !/^[\w.\-=^]+$/.test(sym)) {
        print(paneId, t("term.usageStock", { n: "stock <ticker>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://stooq.com/q/l/?s=${encodeURIComponent(sym)}&f=sd2t2ohlcv&h&e=csv`, [], [], undefined, 15);
        const row = r.body.trim().split("\n")[1]?.split(",");
        if (!row || row.length < 7 || row[6] === "N/D") {
          print(paneId, t("term.noResults", { n: sym }));
          return true;
        }
        print(paneId, `${row[0]} ${row[1]} — open ${row[3]}, high ${row[4]}, low ${row[5]}, close ${row[6]}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "countdownto") {
      const target = new Date(arg.trim().split(/\s+/)[0] ?? "");
      if (isNaN(target.getTime())) {
        print(paneId, t("term.usageCountdownto", { n: "countdownto <YYYY-MM-DD>" }));
        return true;
      }
      const days = Math.round((target.getTime() - Date.now()) / 86400000);
      print(paneId, days === 0 ? "today!" : days > 0 ? `in ${days} day(s) — ${target.toLocaleDateString()}` : `${-days} day(s) ago — ${target.toLocaleDateString()}`);
      return true;
    }
    if (head === "tzconv") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageTzconv", { n: "tzconv <iso-datetime> <timezone>" }));
        return true;
      }
      const zone = parts[parts.length - 1];
      const stamp = parts.slice(0, -1).join(" ");
      const d = new Date(stamp);
      if (isNaN(d.getTime())) {
        print(paneId, t("term.usageTzconv", { n: "tzconv <iso-datetime> <timezone>" }));
        return true;
      }
      try {
        const fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, dateStyle: "medium", timeStyle: "short" });
        print(paneId, `${d.toLocaleString()} → ${fmt.format(d)} (${zone})`);
      } catch {
        print(paneId, t("term.usageTzconv", { n: "tzconv <iso-datetime> <timezone>" }));
      }
      return true;
    }
    if (head === "perfbudget") {
      const budget = parseInt(arg.trim(), 10);
      if (!Number.isInteger(budget) || budget <= 0) {
        print(paneId, t("term.usagePerfbudget", { n: "perfbudget <ms>" }));
        return true;
      }
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const tree = await api.reportTree(all[0].output_xml);
        let worst = { ms: 0, label: "" };
        const walk = (suites: ReportSuite[], prefix: string) => {
          for (const s of suites) {
            const path = prefix ? `${prefix} / ${s.name}` : s.name;
            for (const tst of s.tests) {
              if ((tst.elapsed_ms ?? 0) > worst.ms) worst = { ms: tst.elapsed_ms ?? 0, label: `${path} :: ${tst.name}` };
            }
            walk(s.suites, path);
          }
        };
        walk(tree.root.suites, tree.root.name);
        if (!worst.label) {
          print(paneId, t("terminal.noTests", { n: "last run" }));
          return true;
        }
        print(paneId, worst.ms <= budget ? t("term.budgetPass", { t: worst.ms, n: budget }) : t("term.budgetFail", { t: worst.ms, n: budget, s: worst.label }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cxbudget") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const n = parseInt(parts[1] ?? "", 10);
      if (!file || !Number.isInteger(n) || n < 1) {
        print(paneId, t("term.usageCxbudget", { n: "cxbudget <file> <n>" }));
        return true;
      }
      try {
        const abs = `${root}/${file}`;
        const parsed = await api.parseFile(abs);
        let worst = { name: "", branches: 0 };
        for (const k of parsed.keywords.slice(0, 20)) {
          try {
            const block = await api.getKeywordBlock(abs, k.name).catch(() => null);
            if (!block) continue;
            const b = block.split("\n").slice(1).filter((l) => /^\s*(\.\.\.\s+)?(IF|ELSE IF|ELSE|FOR|WHILE|TRY|EXCEPT|FINALLY|WHEN|BREAK|CONTINUE|RETURN)\b/i.test(l)).length;
            if (b > worst.branches) worst = { name: k.name, branches: b };
          } catch { /* skip */ }
        }
        print(paneId, worst.branches <= n ? t("term.cxPass", { n: worst.branches, m: parsed.keywords.length }) : t("term.cxFail", { k: worst.name, n: worst.branches, m: n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "healthscore") {
      try {
        const [diags, docs, runs] = await Promise.all([
          api.validateProject(root).catch(() => []),
          api.projectDocs(root).catch(() => null),
          api.listRuns(root).catch(() => []),
        ]);
        const v = diags.reduce((a, f) => a + f.diagnostics.length, 0);
        const lintScore = Math.max(0, 100 - Math.min(v, 50) * 2);
        let docScore = 100;
        if (docs && docs.keywords_total + docs.tests_total > 0) {
          const missing = docs.keywords_missing.length + docs.tests_missing.length;
          docScore = Math.round(((docs.keywords_total + docs.tests_total - missing) / (docs.keywords_total + docs.tests_total)) * 100);
        }
        let passScore = 70;
        let passNote = t("term.noRunsYet");
        if (runs.length) {
          const r = runs[0];
          const total = r.passed + r.failed;
          passScore = total ? Math.round((r.passed / total) * 100) : 100;
          passNote = `last run ${passScore}%`;
        }
        const score = Math.round(lintScore * 0.4 + docScore * 0.3 + passScore * 0.3);
        const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
        print(paneId, t("term.healthScore", { n: score, g: grade }));
        print(paneId, `lint ${lintScore} · docs ${docScore} · tests ${passScore} (${passNote})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "hardurls") {
      const dir = arg.trim().split(/\s+/).filter(Boolean)[0]?.replace(/^\/+/, "").replace(/\/+$/, "") ?? "";
      try {
        const tree = await api.listTree(root);
        const files: string[] = [];
        const walk = (n: TreeNode, prefix: string) => {
          for (const c of n.children ?? []) {
            if (files.length >= 30) return;
            const rel = prefix ? `${prefix}/${c.name}` : c.name;
            if (c.is_dir) {
              if (rel === ".git" || rel.startsWith(".git/")) continue;
              walk(c, rel);
            } else if (rel.toLowerCase().endsWith(".robot") && (!dir || rel === dir || rel.startsWith(`${dir}/`))) {
              files.push(rel);
            }
          }
        };
        walk(tree, "");
        const hits: string[] = [];
        for (const f of files) {
          try {
            const lines = (await api.readFile(`${root}/${f}`)).split("\n");
            lines.forEach((l, i) => {
              for (const m of l.matchAll(/https?:\/\/[^\s"'()\]]+/gi)) {
                if (hits.length < 30) hits.push(`${f}:${i + 1}  ${m[0].slice(0, 80)}`);
              }
            });
          } catch { /* skip unreadable */ }
          if (hits.length >= 30) break;
        }
        if (!hits.length) {
          print(paneId, t("term.noHardUrls"));
          return true;
        }
        print(paneId, `${hits.length} hardcoded URL(s):`);
        print(paneId, ...hits);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "readtime") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageReadtime", { n: "readtime <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const words = text.split(/\s+/).filter(Boolean).length;
        const paras = text.split(/\n\s*\n/).filter((p) => p.trim()).length;
        print(paneId, `${words} words · ~${Math.max(1, Math.round(words / 200))}m read · ~${Math.max(1, Math.round(words / 150))}m spoken · ${paras} paragraph(s)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tlsum") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(10, Math.max(1, parseInt(parts[1] ?? "", 10) || 3));
      if (!name) {
        print(paneId, t("term.usageTlsum", { n: "tlsum <file> [n]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name}`);
        const sentences = text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
        if (!sentences.length) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        print(paneId, ...sentences.slice(0, n));
        if (sentences.length > n) print(paneId, `… (${sentences.length - n} more sentences)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "branchvv") {
      await shell(paneId, "git branch -vv", 4000);
      return true;
    }
    if (head === "githash") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageGithash", { n: "githash <file>" }));
        return true;
      }
      await shell(paneId, `git hash-object -- ${rel}`);
      return true;
    }
    if (head === "bundleverify") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageBundleverify", { n: "bundleverify <file>" }));
        return true;
      }
      await shell(paneId, `git bundle verify ${rel}`, 4000);
      return true;
    }
    if (head === "blamelines") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const from = parseInt(parts[1] ?? "", 10);
      const to = parts[2] === undefined ? from : parseInt(parts[2], 10);
      if (!file || !/^[\w.\-/]+$/.test(file) || !Number.isInteger(from) || from < 1 || !Number.isInteger(to) || to < from || to - from > 99) {
        print(paneId, t("term.usageBlamelines", { n: "blamelines <file> <from> [to]" }));
        return true;
      }
      await shell(paneId, `git blame -L ${from},${to} -- ${file}`, 6000);
      return true;
    }
    if (head === "tagdate") {
      const tag = arg.trim().split(/\s+/)[0];
      if (!tag || !/^[\w.\-/]+$/.test(tag)) {
        print(paneId, t("term.usageTagdate", { n: "tagdate <tag>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git log -1 --format=%ci ${tag}`, nextId("run"));
        const d = stripAnsi(r.output).trim().slice(0, 10);
        print(paneId, d ? `${tag}: ${d}` : t("term.noResults", { n: tag }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "slowfile") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSlowfile", { n: "slowfile <suite>" }));
        return true;
      }
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const q = arg.trim().toLowerCase();
        const tree = await api.reportTree(all[0].output_xml);
        const match = tree.root.suites.find((s) => `${s.name}`.toLowerCase().includes(q));
        if (!match) {
          print(paneId, t("term.noResults", { n: arg.trim() }));
          return true;
        }
        const rows: { name: string; ms: number }[] = [];
        const walk = (suites: ReportSuite[]) => {
          for (const s of suites) {
            for (const tst of s.tests) rows.push({ name: `${s.name} :: ${tst.name}`, ms: tst.elapsed_ms ?? 0 });
            walk(s.suites);
          }
        };
        walk([match]);
        rows.sort((a, b) => b.ms - a.ms);
        if (!rows.length) {
          print(paneId, t("terminal.noTests", { n: match.name }));
          return true;
        }
        print(paneId, ...rows.slice(0, 10).map((r) => `${r.ms}ms — ${r.name}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "gateall") {
      try {
        const [diags, runs, st] = await Promise.all([
          api.validateProject(root).catch(() => []),
          api.listRuns(root).catch(() => []),
          api.gitStatus(root).catch(() => null),
        ]);
        const v = diags.reduce((a, f) => a + f.diagnostics.length, 0);
        const latest = runs[0];
        const green = !!latest && latest.code === 0;
        const cleanTree = !st || (st.staged.length === 0 && st.unstaged.length === 0 && st.untracked.length === 0);
        print(paneId, `violations: ${v}${v ? " ✗" : " ✓"}`);
        print(paneId, latest ? (green ? `last run: ✓ green (${latest.passed} passed)` : `last run: ✗ red (${latest.failed} failed)`) : "last run: — none yet");
        print(paneId, `tree: ${st ? (cleanTree ? "✓ clean" : `✗ ${st.staged.length + st.unstaged.length} modified, ${st.untracked.length} untracked`) : "— unknown"}`);
        const problems = (v > 0 ? 1 : 0) + (!latest || !green ? 1 : 0) + (!cleanTree ? 1 : 0);
        print(paneId, problems === 0 ? t("term.gateAllPass") : t("term.gateAllFail", { n: problems }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mergedbranches" || head === "unmerged") {
      const base = arg.trim().split(/\s+/).filter(Boolean)[0] || "main";
      if (!/^[\w.\-/]+$/.test(base)) {
        print(paneId, t("term.usageBranchBase", { n: `${head} [base]` }));
        return true;
      }
      await shell(paneId, `git branch ${head === "mergedbranches" ? "--merged" : "--no-merged"} ${base}`, 4000);
      return true;
    }
    if (head === "contains") {
      const hash = arg.trim().split(/\s+/)[0];
      if (!hash || !/^[0-9a-f]{4,40}$/i.test(hash)) {
        print(paneId, t("term.usageContains", { n: "contains <hash>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git branch --contains ${hash}`, nextId("run"));
        const names = stripAnsi(r.output).split("\n").map((l) => l.replace(/^\*\s*/, "").trim()).filter(Boolean);
        if (!names.length) {
          print(paneId, t("term.noResults", { n: hash }));
          return true;
        }
        print(paneId, ...names.slice(0, 20));
        if (names.length > 20) print(paneId, `… (${names.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lostfound") {
      await shell(paneId, "git fsck --lost-found", 4000);
      return true;
    }
    if (head === "tagmsg") {
      const tag = arg.trim().split(/\s+/)[0];
      if (!tag || !/^[\w.\-/]+$/.test(tag)) {
        print(paneId, t("term.usageTagmsg", { n: "tagmsg <tag>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git tag -l --format='%(contents)' ${tag}`, nextId("run"));
        const msg = stripAnsi(r.output).trim();
        print(paneId, msg || t("term.lightTag"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "bundlels") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageBundlels", { n: "bundlels <file>" }));
        return true;
      }
      await shell(paneId, `git bundle list-heads ${rel}`, 4000);
      return true;
    }
    if (head === "fetchdry") {
      await shell(paneId, "git fetch --dry-run", 4000);
      return true;
    }
    if (head === "todobudget") {
      const n = parseInt(arg.trim(), 10);
      if (!Number.isInteger(n) || n < 0) {
        print(paneId, t("term.usageTodobudget", { n: "todobudget <n>" }));
        return true;
      }
      try {
        const hits = await api.scanTodos(root, 2000);
        print(paneId, hits.length <= n ? t("term.underBudget", { n: hits.length, m: n }) : t("term.overBudget", { n: hits.length, m: n }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "repoage") {
      try {
        const r = await api.runShellTracked(root, "git log --reverse --max-count=1 --format='%h %ad %s' --date=short", nextId("run"));
        const line = stripAnsi(r.output).trim();
        if (!line) {
          print(paneId, t("term.noResults", { n: "commits" }));
          return true;
        }
        const m = line.match(/^(\S+)\s+(\d{4}-\d{2}-\d{2})\s?(.*)$/);
        if (!m) {
          print(paneId, line);
          return true;
        }
        const days = Math.max(0, Math.floor((Date.now() - new Date(`${m[2]}T00:00:00`).getTime()) / 86400000));
        print(paneId, t("term.repoAge", { n: days, d: m[2] }));
        if (m[3]) print(paneId, `${m[1]} ${m[3].slice(0, 120)}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "streaks") {
      try {
        const all = (await api.listRuns(root).catch(() => [])).slice(0, 100);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        let bestW = 0;
        let bestL = 0;
        let curW = 0;
        let curL = 0;
        for (const r of all) {
          if (r.code === 0) {
            curW += 1;
            curL = 0;
          } else {
            curL += 1;
            curW = 0;
          }
          bestW = Math.max(bestW, curW);
          bestL = Math.max(bestL, curL);
        }
        print(paneId, t("term.streaks", { w: bestW, l: bestL }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "logall") {
      await shell(paneId, "git log --all --oneline -20", 4000);
      return true;
    }
    if (head === "describe") {
      await shell(paneId, "git describe --tags --always", 500);
      return true;
    }
    if (head === "filetype") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageFiletype", { n: "filetype <file>" }));
        return true;
      }
      try {
        const raw = atob(await api.readFileBase64(`${root}/${rel}`));
        const bytes = Uint8Array.from(raw.slice(0, 16), (c) => c.charCodeAt(0));
        const hex = (...xs: number[]) => xs.map((i) => bytes[i]).join(",");
        const ascii = (at: number, len: number) => raw.slice(at, at + len);
        let kind = "unknown";
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) kind = "PNG image";
        else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) kind = "JPEG image";
        else if (ascii(0, 4) === "GIF8") kind = "GIF image";
        else if (ascii(0, 4) === "%PDF") kind = "PDF document";
        else if (hex(0, 1) === "80,75" && bytes[2] === 0x03 && bytes[3] === 0x04) kind = "ZIP archive";
        else if (bytes[0] === 0x1f && bytes[1] === 0x8b) kind = "gzip archive";
        else if (ascii(0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) kind = "MP3 audio";
        else if (ascii(4, 4) === "ftyp") kind = "MP4 video";
        else if (ascii(0, 15) === "SQLite format") kind = "SQLite database";
        else if (bytes[0] === 0x00 && ascii(1, 3) === "asm") kind = "WebAssembly";
        else if (bytes[0] === 0x7f && ascii(1, 3) === "ELF") kind = "ELF executable";
        else if (ascii(0, 2) === "BM") kind = "BMP image";
        else if ([...raw.slice(0, 512)].every((c) => c.charCodeAt(0) === 9 || c.charCodeAt(0) === 10 || c.charCodeAt(0) === 13 || (c.charCodeAt(0) >= 32 && c.charCodeAt(0) < 127))) kind = "text";
        else kind = "binary data";
        print(paneId, `${rel}: ${kind}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "milestone") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      if (!parts.length) {
        const all = loadMilestones(root).sort((a, b) => (a.date < b.date ? -1 : 1));
        if (!all.length) {
          print(paneId, t("term.usageMilestone", { n: "milestone <YYYY-MM-DD> <name>" }));
          return true;
        }
        const now = Date.now();
        print(paneId, ...all.map((m) => {
          const days = Math.round((new Date(`${m.date}T00:00:00`).getTime() - now) / 86400000);
          const when = days === 0 ? "today!" : days > 0 ? `in ${days}d` : `${-days}d ago`;
          return `${m.date} (${when}) — ${m.name}`;
        }));
        return true;
      }
      const [date, ...nameParts] = parts;
      const name = nameParts.join(" ").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(`${date}T00:00:00`).getTime()) || !name) {
        print(paneId, t("term.usageMilestone", { n: "milestone <YYYY-MM-DD> <name>" }));
        return true;
      }
      const all = [...loadMilestones(root).filter((m) => m.date !== date || m.name !== name), { date, name }];
      storeMilestones(root, all);
      print(paneId, t("term.milestoned", { n: `${date} — ${name}` }));
      return true;
    }
    if (head === "joke") {
      try {
        const r = await httpSend("GET", "https://icanhazdadjoke.com/", [["Accept", "text/plain"], ["User-Agent", "Robo-H terminal"]], [], undefined, 15);
        print(paneId, (r.body ?? "").trim() || t("term.noResults", { n: "joke" }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "week") {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
      const week1 = new Date(d.getFullYear(), 0, 4);
      const n = 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
      print(paneId, `W${n} · ${d.getFullYear()}`);
      return true;
    }
    if (head === "quarter") {
      const d = new Date();
      print(paneId, `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`);
      return true;
    }
    if (head === "quake") {
      try {
        const r = await httpSend("GET", "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=5&orderby=time", [], [], undefined, 15);
        const j = JSON.parse(r.body) as { features?: { properties?: { mag?: number | null; place?: string; time?: number } }[] };
        const feats = (j.features ?? []).filter((f) => f.properties?.mag != null);
        if (!feats.length) {
          print(paneId, t("term.noResults", { n: "earthquakes" }));
          return true;
        }
        print(paneId, ...feats.map((f) => `M${(f.properties!.mag as number).toFixed(1)} — ${f.properties!.place ?? "?"} (${f.properties!.time ? new Date(f.properties!.time as number).toLocaleString() : "?"})`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "meteors") {
      const now = new Date();
      const year = now.getFullYear();
      const showers = [
        { n: "Quadrantids", m: 0, d: 3 },
        { n: "Lyrids", m: 3, d: 22 },
        { n: "Eta Aquariids", m: 4, d: 6 },
        { n: "Perseids", m: 7, d: 12 },
        { n: "Orionids", m: 9, d: 21 },
        { n: "Leonids", m: 10, d: 17 },
        { n: "Geminids", m: 11, d: 13 },
        { n: "Ursids", m: 11, d: 22 },
      ];
      print(paneId, ...showers.map((s) => {
        let peak = new Date(year, s.m, s.d).getTime();
        if (peak < now.getTime() - 86400000) peak = new Date(year + 1, s.m, s.d).getTime();
        const days = Math.round((peak - now.getTime()) / 86400000);
        return `${s.n} — peak ~${s.m + 1}/${s.d} (${days <= 1 ? "now!" : `in ${days}d`})`;
      }));
      return true;
    }
    if (head === "filebirth") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel || !/^[\w.\-/]+$/.test(rel)) {
        print(paneId, t("term.usageFilebirth", { n: "filebirth <file>" }));
        return true;
      }
      try {
        const r = await api.runShellTracked(root, `git log --diff-filter=A --follow --format=%ci|%h|%s -- ${rel}`, nextId("run"));
        const lines = stripAnsi(r.output).split("\n").map((l) => l.trim()).filter(Boolean);
        if (!lines.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        const first = lines[lines.length - 1].split("|");
        print(paneId, `${first[0] ?? "?"} — ${first.slice(1).join("|") || rel}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stale") {
      const days = Math.min(3650, Math.max(1, parseInt(arg.trim(), 10) || 90));
      try {
        const bs = (await api.gitBranches(root)).filter((b) => !b.current).slice(0, 30);
        const rows: { name: string; days: number }[] = [];
        for (const b of bs) {
          if (!/^[\w.\-/]+$/.test(b.name)) continue;
          try {
            const r = await api.runShellTracked(root, `git log -1 --format=%ct ${b.name}`, nextId("run"));
            const ts = parseInt(stripAnsi(r.output).trim(), 10);
            if (Number.isFinite(ts)) rows.push({ name: b.name, days: Math.floor((Date.now() / 1000 - ts) / 86400) });
          } catch { /* skip */ }
        }
        const old = rows.filter((x) => x.days > days).sort((a, b) => b.days - a.days);
        if (!old.length) {
          print(paneId, t("term.noStale", { n: days }));
          return true;
        }
        print(paneId, ...old.slice(0, 20).map((x) => `  ${x.name} — idle ${x.days}d`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "csvtable") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(30, Math.max(1, parseInt(parts[1] ?? "", 10) || 30));
      if (!name) {
        print(paneId, t("term.usageCsvtable", { n: "csvtable <file> [rows]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name}`);
        const rows: string[][] = [];
        let row: string[] = [];
        let cur = "";
        let quoted = false;
        const pushRow = () => { row.push(cur); cur = ""; rows.push(row); row = []; };
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          if (quoted) {
            if (c === '"') {
              if (text[i + 1] === '"') { cur += '"'; i += 1; }
              else quoted = false;
            } else cur += c;
          } else if (c === '"') quoted = true;
          else if (c === ",") { row.push(cur); cur = ""; }
          else if (c === "\n") pushRow();
          else if (c !== "\r") cur += c;
        }
        if (cur.length || row.length) pushRow();
        const body = rows.filter((r) => r.some((c) => c.trim()));
        if (!body.length) {
          print(paneId, t("term.noResults", { n: name }));
          return true;
        }
        const cols = Math.max(...body.map((r) => r.length));
        const widths: number[] = Array.from({ length: cols }, (_, i) => Math.min(30, Math.max(...body.map((r) => (r[i] ?? "").length))));
        const lines = body.slice(0, n).map((r) => Array.from({ length: cols }, (_, i) => (r[i] ?? "").padEnd(widths[i])).join(" | ").trimEnd());
        print(paneId, ...lines);
        if (body.length > n) print(paneId, `… (${body.length - n} more rows)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "branchfiles") {
      const base = arg.trim().split(/\s+/).filter(Boolean)[0] || "main";
      if (!/^[\w.\-/]+$/.test(base)) {
        print(paneId, t("term.usageBranchfiles", { n: "branchfiles [base]" }));
        return true;
      }
      await shell(paneId, `git diff --name-only ${base}...HEAD`, 6000);
      return true;
    }
    if (head === "jsondiff") {
      const [aFile, bFile] = arg.split(/\s+/).filter(Boolean);
      if (!aFile || !bFile) {
        print(paneId, t("term.usageJsondiff", { n: "jsondiff <a> <b>" }));
        return true;
      }
      try {
        const aVal: unknown = JSON.parse(await api.readFile(`${root}/${aFile.replace(/^\/+/, "")}`));
        const bVal: unknown = JSON.parse(await api.readFile(`${root}/${bFile.replace(/^\/+/, "")}`));
        const lines: string[] = [];
        const short = (v: unknown) => {
          const s = JSON.stringify(v) ?? "?";
          return s.length > 80 ? s.slice(0, 80) + "…" : s;
        };
        const walk = (a: unknown, b: unknown, path: string): void => {
          if (lines.length >= 60) return;
          if (a !== null && b !== null && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
            const ra = a as Record<string, unknown>;
            const rb = b as Record<string, unknown>;
            for (const k of Object.keys(ra)) {
              const p = path ? `${path}.${k}` : k;
              if (!(k in rb)) lines.push(`- ${p}: ${short(ra[k])}`);
              else walk(ra[k], rb[k], p);
              if (lines.length >= 60) return;
            }
            for (const k of Object.keys(rb)) {
              if (!(k in ra)) lines.push(`+ ${path ? `${path}.` : ""}${k}: ${short(rb[k])}`);
              if (lines.length >= 60) return;
            }
            return;
          }
          if (Array.isArray(a) && Array.isArray(b)) {
            if (a.length !== b.length) lines.push(`~ ${path || "(root)"}: length ${a.length} → ${b.length}`);
            const n = Math.min(a.length, b.length);
            for (let i = 0; i < n; i++) {
              walk(a[i], b[i], `${path || "(root)"}[${i}]`);
              if (lines.length >= 60) return;
            }
            return;
          }
          if (JSON.stringify(a) !== JSON.stringify(b)) lines.push(`~ ${path || "(root)"}: ${short(a)} → ${short(b)}`);
        };
        walk(aVal, bVal, "");
        if (!lines.length) {
          print(paneId, t("term.identical", { n: `${aFile} = ${bFile}` }));
          return true;
        }
        print(paneId, ...lines.slice(0, 30));
        if (lines.length > 30) print(paneId, `… (${lines.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "csvq") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const col = parts[1];
      const pattern = parts.slice(2).join(" ").toLowerCase();
      if (!file || !col || !pattern) {
        print(paneId, t("term.usageCsvq", { n: "csvq <file> <col> <pattern>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${file}`);
        const rows: string[][] = [];
        let row: string[] = [];
        let cur = "";
        let quoted = false;
        const pushRow = () => { row.push(cur); cur = ""; rows.push(row); row = []; };
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          if (quoted) {
            if (c === '"') {
              if (text[i + 1] === '"') { cur += '"'; i += 1; }
              else quoted = false;
            } else cur += c;
          } else if (c === '"') quoted = true;
          else if (c === ",") { row.push(cur); cur = ""; }
          else if (c === "\n") pushRow();
          else if (c !== "\r") cur += c;
        }
        if (cur.length || row.length) pushRow();
        const body = rows.filter((r) => r.some((c) => c.trim()));
        if (!body.length) {
          print(paneId, t("term.noResults", { n: file }));
          return true;
        }
        const header = body[0];
        let idx = header.findIndex((h) => h.toLowerCase() === col.toLowerCase());
        if (idx < 0 && /^\d+$/.test(col)) idx = parseInt(col, 10) - 1;
        if (idx < 0) {
          print(paneId, t("term.noResults", { n: col }));
          return true;
        }
        const hits = body.slice(1).filter((r) => (r[idx] ?? "").toLowerCase().includes(pattern));
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: pattern }));
          return true;
        }
        const cols = Math.max(...[header, ...hits].map((r) => r.length));
        const widths: number[] = Array.from({ length: cols }, (_, i) => Math.min(30, Math.max(...[header, ...hits].map((r) => ((r[i] ?? "") as string).length))));
        const fmt = (r: string[]) => Array.from({ length: cols }, (_, i) => (r[i] ?? "").padEnd(widths[i])).join(" | ").trimEnd();
        print(paneId, fmt(header), ...hits.slice(0, 29).map(fmt));
        if (hits.length > 29) print(paneId, `… (${hits.length - 29} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tr") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const pair = (parts[0] ?? "").toLowerCase();
      const text = parts.slice(1).join(" ").trim();
      if (!/^[a-z]{2}\|[a-z]{2}$/.test(pair) || !text) {
        print(paneId, t("term.usageTr", { n: "tr <from>|<to> <text>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 500))}&langpair=${pair}`, [], [], undefined, 15);
        const j = JSON.parse(r.body) as { responseData?: { translatedText?: string }; responseStatus?: number | string; responseDetails?: string };
        if (String(j.responseStatus) !== "200" || !j.responseData?.translatedText) {
          print(paneId, String(j.responseDetails || "translation failed"));
          return true;
        }
        print(paneId, j.responseData.translatedText);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "imgcheck") {
      const rel = arg.trim().split(/\s+/)[0]?.replace(/^\/+/, "");
      if (!rel) {
        print(paneId, t("term.usageImgcheck", { n: "imgcheck <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${rel}`);
        const srcs = [...text.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1].trim()).filter((s) => s && !/^(https?:|data:|mailto:|#)/i.test(s));
        const uniq = [...new Set(srcs.map((s) => s.replace(/^\.\//, "")))];
        if (!uniq.length) {
          print(paneId, t("term.noResults", { n: rel }));
          return true;
        }
        const found = await api.pathsExist(uniq.map((s) => `${root}/${s}`));
        const missing = uniq.filter((_, i) => !found[i]);
        if (!missing.length) {
          print(paneId, t("term.allResolved", { n: `${uniq.length} image(s)` }));
          return true;
        }
        print(paneId, `${missing.length} missing image(s) in ${rel}:`);
        print(paneId, ...missing.slice(0, 20));
        if (missing.length > 20) print(paneId, `… (${missing.length - 20} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "charfreq") {
      if (!arg.trim()) {
        print(paneId, t("term.usageCharfreq", { n: "charfreq <text>" }));
        return true;
      }
      const counts = new Map<string, number>();
      for (const c of arg) counts.set(c, (counts.get(c) ?? 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
      const show = (c: string) => c === " " ? "<space>" : c === "\n" ? "<nl>" : c === "\t" ? "<tab>" : `'${c}'`;
      print(paneId, ...top.map(([c, n]) => `  ${show(c)}: ${n}`));
      return true;
    }
    if (head === "rhyme") {
      const word = arg.trim().split(/\s+/)[0];
      if (!word || !/^[a-zA-Z-]+$/.test(word)) {
        print(paneId, t("term.usageRhyme", { n: "rhyme <word>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.datamuse.com/words?rel_rhy=${encodeURIComponent(word)}&max=12`, [], [], undefined, 15);
        const list = JSON.parse(r.body) as { word?: string }[];
        const words = list.map((w) => w.word).filter(Boolean) as string[];
        if (!words.length) {
          print(paneId, t("term.noResults", { n: word }));
          return true;
        }
        print(paneId, words.join(", "));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "antonym") {
      const word = arg.trim().split(/\s+/)[0];
      if (!word || !/^[a-zA-Z-]+$/.test(word)) {
        print(paneId, t("term.usageAntonym", { n: "antonym <word>" }));
        return true;
      }
      try {
        const r = await httpSend("GET", `https://api.datamuse.com/words?rel_ant=${encodeURIComponent(word)}&max=12`, [], [], undefined, 15);
        const list = JSON.parse(r.body) as { word?: string }[];
        const words = list.map((w) => w.word).filter(Boolean) as string[];
        if (!words.length) {
          print(paneId, t("term.noResults", { n: word }));
          return true;
        }
        print(paneId, words.join(", "));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "timestamp") {
      const ms = Date.parse(arg.trim());
      if (isNaN(ms)) {
        print(paneId, t("term.usageTimestamp", { n: "timestamp <date>" }));
        return true;
      }
      print(paneId, String(Math.floor(ms / 1000)));
      return true;
    }
    if (head === "datediff") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageDatediff", { n: "datediff <d1> <d2>" }));
        return true;
      }
      const t1 = Date.parse(parts[0]);
      const t2 = Date.parse(parts[1]);
      if (isNaN(t1) || isNaN(t2)) {
        print(paneId, t("term.usageDatediff", { n: "datediff <d1> <d2>" }));
        return true;
      }
      const days = Math.round((t2 - t1) / 86400000);
      print(paneId, `${days} day(s)`);
      return true;
    }
    if (head === "subnet") {
      const m = arg.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
      const oct = m ? [m[1], m[2], m[3], m[4]].map(Number) : [];
      const prefix = m ? parseInt(m[5], 10) : NaN;
      if (!m || oct.some((o) => o > 255) || prefix > 32) {
        print(paneId, t("term.usageSubnet", { n: "subnet <a.b.c.d/n>" }));
        return true;
      }
      const ip = ((oct[0] << 24) | (oct[1] << 16) | (oct[2] << 8) | oct[3]) >>> 0;
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const net = (ip & mask) >>> 0;
      const bcast = (net | (~mask >>> 0)) >>> 0;
      const fmt = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
      const hosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.pow(2, 32 - prefix) - 2;
      const first = prefix >= 31 ? fmt(net) : fmt(net + 1);
      const last = prefix >= 31 ? fmt(bcast) : fmt(bcast - 1);
      print(paneId, `network: ${fmt(net)}`, `mask: ${fmt(mask)} (/${prefix})`, `broadcast: ${fmt(bcast)}`, `usable: ${hosts} (${first} – ${last})`);
      return true;
    }
    if (head === "wotd") {
      const words = ["serendipity", "ephemeral", "luminous", "resilient", "tranquil", "vivid", "eloquent", "pragmatic", "nostalgia", "wanderlust", "sonder", "petrichor", "ineffable", "epiphany", "solitude", "mellifluous", "quintessential", "ubiquitous", "tenacious", "exuberant", "candid", "fervent", "ingenious", "jovial", "kinetic", "lucid", "nimble", "oblivion", "ponder", "quaint", "halcyon", "robust", "serene", "timid", "umbra", "versatile", "whimsy", "yearn", "zeal"];
      const word = words[Math.floor(Math.random() * words.length)];
      try {
        const r = await httpSend("GET", `https://api.dictionaryapi.dev/api/v2/entries/en/${word}`, [], [], undefined, 15);
        const entries = JSON.parse(r.body) as { word?: string; meanings?: { partOfSpeech?: string; definitions?: { definition?: string }[] }[] }[];
        const first = entries[0];
        const def = first?.meanings?.[0]?.definitions?.[0]?.definition;
        if (!def) {
          print(paneId, `${word} — ${t("term.noResults", { n: word })}`);
          return true;
        }
        print(paneId, `${first.word ?? word} (${first.meanings?.[0]?.partOfSpeech ?? "?"}) — ${def}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ascii") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      if (!q) {
        const rows: string[] = [];
        for (let c = 32; c < 127; c += 4) {
          const cells: string[] = [];
          for (let k = c; k < Math.min(c + 4, 127); k++) {
            cells.push(k + " 0x" + k.toString(16) + " " + String.fromCharCode(k));
          }
          rows.push("  " + cells.join("   "));
        }
        print(paneId, ...rows);
        return true;
      }
      if (/^\d+$/.test(q)) {
        const code = parseInt(q, 10);
        if (code < 0 || code > 1114111) {
          print(paneId, t("term.usageAscii", { n: "ascii [char]" }));
          return true;
        }
        const hex = code.toString(16).toUpperCase().padStart(4, "0");
        print(paneId, code + " = U+" + hex + " = " + String.fromCodePoint(code));
        return true;
      }
      const ch0 = q[0];
      const cp = ch0.codePointAt(0) ?? 0;
      print(paneId, ch0 + " = " + cp + " = 0x" + cp.toString(16));
      return true;
    }
    if (head === "morse") {
      if (!arg.trim()) {
        print(paneId, t("term.usageMorse", { n: "morse <text>" }));
        return true;
      }
      const table: Record<string, string> = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "!": "-.-.--", "/": "-..-.", "-": "-....-", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "_": "..--.-", '"': ".-..-.", "$": "...-..-", "@": ".--.-." };
      const out = arg.toUpperCase().split("").map((c) => c === " " ? "/" : (table[c] ?? "?")).join(" ");
      print(paneId, out);
      return true;
    }
    if (head === "unmorse") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUnmorse", { n: "unmorse <code>" }));
        return true;
      }
      const table: Record<string, string> = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "!": "-.-.--", "/": "-..-.", "-": "-....-", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "_": "..--.-", '"': ".-..-.", "$": "...-..-", "@": ".--.-." };
      const rev: Record<string, string> = {};
      for (const k of Object.keys(table)) rev[table[k]] = k;
      const out = arg.trim().split(/\s+/).map((c) => c === "/" ? " " : (rev[c] ?? "?")).join("").replace(/ {2,}/g, " ");
      print(paneId, out);
      return true;
    }
    if (head === "sha1") {
      if (!arg) {
        print(paneId, t("term.usageSha1", { n: "sha1 <text>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(arg));
        print(paneId, [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join(""));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "sha512") {
      if (!arg) {
        print(paneId, t("term.usageSha512", { n: "sha512 <text>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(arg));
        print(paneId, [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join(""));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "hex") {
      if (!arg) {
        print(paneId, t("term.usageHex", { n: "hex <text>" }));
        return true;
      }
      print(paneId, [...new TextEncoder().encode(arg)].map((b) => b.toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "unhex") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!q || !/^[0-9a-fA-F]+$/.test(q) || q.length % 2 !== 0) {
        print(paneId, t("term.usageUnhex", { n: "unhex <hex>" }));
        return true;
      }
      try {
        const bytes = new Uint8Array(q.length / 2);
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(q.slice(i * 2, i * 2 + 2), 16);
        print(paneId, new TextDecoder().decode(bytes));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "pascal") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePascal", { n: "pascal <text>" }));
        return true;
      }
      const words = arg.split(/[^A-Za-z0-9]+/).filter(Boolean);
      print(paneId, words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(""));
      return true;
    }
    if (head === "csvdiff") {
      const [aFile, bFile] = arg.split(/\s+/).filter(Boolean);
      if (!aFile || !bFile) {
        print(paneId, t("term.usageCsvdiff", { n: "csvdiff <a> <b>" }));
        return true;
      }
      try {
        const aText = await api.readFile(`${root}/${aFile.replace(/^\/+/, "")}`);
        const bText = await api.readFile(`${root}/${bFile.replace(/^\/+/, "")}`);
        const norm = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        const aRows = norm(aText);
        const bRows = norm(bText);
        const bSet = new Set(bRows);
        const aSet = new Set(aRows);
        const onlyA = aRows.filter((r) => !bSet.has(r));
        const onlyB = bRows.filter((r) => !aSet.has(r));
        if (!onlyA.length && !onlyB.length) {
          print(paneId, t("term.identical", { n: `${aFile} = ${bFile}` }));
          return true;
        }
        const lines: string[] = [];
        for (const r of onlyA.slice(0, 15)) lines.push(`- ${r.length > 100 ? r.slice(0, 100) + "…" : r}`);
        for (const r of onlyB.slice(0, 15)) lines.push(`+ ${r.length > 100 ? r.slice(0, 100) + "…" : r}`);
        print(paneId, ...lines);
        if (onlyA.length + onlyB.length > 30) print(paneId, `… (${onlyA.length + onlyB.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mdtable") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const file = parts[0]?.replace(/^\/+/, "");
      const n = Math.min(30, Math.max(1, parseInt(parts[1] ?? "", 10) || 10));
      if (!file) {
        print(paneId, t("term.usageMdtable", { n: "mdtable <file> [n]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${file}`);
        const rows = text.split(/\r?\n/).filter((l) => l.trim().length > 0).map((l) => l.split(",").map((c) => c.trim()));
        if (!rows.length) {
          print(paneId, t("term.usageMdtable", { n: "mdtable <file> [n]" }));
          return true;
        }
        const headRow = rows[0];
        const body = rows.slice(1, 1 + n);
        const lines = [`| ${headRow.join(" | ")} |`, `| ${headRow.map(() => "---").join(" | ")} |`];
        for (const r of body) lines.push(`| ${r.join(" | ")} |`);
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "jsonmerge") {
      const [aFile, bFile] = arg.split(/\s+/).filter(Boolean);
      if (!aFile || !bFile) {
        print(paneId, t("term.usageJsonmerge", { n: "jsonmerge <a> <b>" }));
        return true;
      }
      try {
        const aVal: unknown = JSON.parse(await api.readFile(`${root}/${aFile.replace(/^\/+/, "")}`));
        const bVal: unknown = JSON.parse(await api.readFile(`${root}/${bFile.replace(/^\/+/, "")}`));
        const merge = (a: unknown, b: unknown): unknown => {
          if (a !== null && b !== null && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
            const out: Record<string, unknown> = { ...(a as Record<string, unknown>) };
            for (const k of Object.keys(b as Record<string, unknown>)) out[k] = merge((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
            return out;
          }
          return b === undefined ? a : b;
        };
        print(paneId, JSON.stringify(merge(aVal, bVal), null, 2));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "uuid7") {
      const count = Math.min(20, Math.max(1, parseInt(arg.trim(), 10) || 1));
      const out: string[] = [];
      for (let i = 0; i < count; i++) {
        const ms = Date.now() + i;
        const rand = new Uint8Array(10);
        crypto.getRandomValues(rand);
        const b = new Uint8Array(16);
        b[0] = Math.floor(ms / 2 ** 40) & 0xff;
        b[1] = Math.floor(ms / 2 ** 32) & 0xff;
        b[2] = Math.floor(ms / 2 ** 24) & 0xff;
        b[3] = Math.floor(ms / 2 ** 16) & 0xff;
        b[4] = Math.floor(ms / 2 ** 8) & 0xff;
        b[5] = ms & 0xff;
        b[6] = 0x70 | (rand[0] & 0x0f);
        for (let k = 1; k < 10; k++) b[6 + k] = rand[k];
        b[8] = 0x80 | (b[8] & 0x3f);
        const hx = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
        out.push(`${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`);
      }
      print(paneId, ...out);
      return true;
    }
    if (head === "iban") {
      const cc = (arg.trim().split(/\s+/)[0] ?? "DE").toUpperCase().replace(/[^A-Z]/g, "") || "DE";
      const lengths: Record<string, number> = { DE: 22, FR: 27, GB: 22, ES: 24, IT: 27, NL: 18, BE: 16, AT: 20, CH: 21, IE: 22, PT: 25, SE: 24 };
      const total = lengths[cc] ?? 22;
      const bbanLen = total - 4;
      const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      let bban = "";
      const rnd = new Uint8Array(bbanLen * 2);
      crypto.getRandomValues(rnd);
      for (let i = 0; i < bbanLen; i++) bban += alphabet[rnd[i] % (cc === "GB" || cc === "IE" ? 10 : 36)] ?? "0";
      const toNum = (s: string) => s.split("").map((c) => /[0-9]/.test(c) ? c : String(c.charCodeAt(0) - 55)).join("");
      const mod97 = (digits: string) => {
        let rem = 0;
        for (let i = 0; i < digits.length; i++) rem = (rem * 10 + parseInt(digits[i], 10)) % 97;
        return rem;
      };
      const check = String(98 - mod97(toNum(`${cc}00${bban}`))).padStart(2, "0");
      const iban = `${cc}${check}${bban}`;
      print(paneId, iban.replace(/(.{4})/g, "$1 ").trim());
      return true;
    }
    if (head === "snake") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSnake", { n: "snake <text>" }));
        return true;
      }
      const step = arg.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/_+/g, "_");
      print(paneId, step);
      return true;
    }
    if (head === "atbash") {
      if (!arg) {
        print(paneId, t("term.usageAtbash", { n: "atbash <text>" }));
        return true;
      }
      print(paneId, arg.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= "Z" ? 65 : 97;
        return String.fromCharCode(25 - (c.charCodeAt(0) - base) + base);
      }));
      return true;
    }
    if (head === "rot47") {
      if (!arg) {
        print(paneId, t("term.usageRot47", { n: "rot47 <text>" }));
        return true;
      }
      print(paneId, arg.split("").map((c) => {
        const n = c.charCodeAt(0);
        return n >= 33 && n <= 126 ? String.fromCharCode(((n - 33 + 47) % 94) + 33) : c;
      }).join(""));
      return true;
    }
    if (head === "piglatin") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePiglatin", { n: "piglatin <text>" }));
        return true;
      }
      const out = arg.split(/\s+/).map((w) => {
        const m = w.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
        if (!m) return w;
        const [, pre, core, post] = m;
        const cap = /^[A-Z]/.test(core);
        const low = core.toLowerCase();
        let pig: string;
        if (/^[aeiou]/.test(low)) pig = `${low}way`;
        else {
          const cl = low.match(/^([^aeiou]*qu|[^aeiou]+)(.*)$/);
          pig = cl ? `${cl[2]}${cl[1]}ay` : `${low}ay`;
        }
        if (cap) pig = pig.charAt(0).toUpperCase() + pig.slice(1);
        return `${pre}${pig}${post}`;
      }).join(" ");
      print(paneId, out);
      return true;
    }
    if (head === "luhn") {
      const digits = arg.replace(/[\s-]+/g, "");
      if (!digits || !/^\d+$/.test(digits)) {
        print(paneId, t("term.usageLuhn", { n: "luhn <digits>" }));
        return true;
      }
      const sum = (s: string) => {
        let total = 0;
        let dbl = false;
        for (let i = s.length - 1; i >= 0; i--) {
          let d = parseInt(s[i], 10);
          if (dbl) { d *= 2; if (d > 9) d -= 9; }
          total += d;
          dbl = !dbl;
        }
        return total;
      };
      const ok = sum(digits) % 10 === 0;
      if (ok) print(paneId, "valid");
      else {
        const check = String((10 - (sum(`${digits}0`) % 10)) % 10);
        print(paneId, `invalid (check digit: ${check})`);
      }
      return true;
    }
    if (head === "semver") {
      const [a, b] = arg.split(/\s+/).filter(Boolean);
      if (!a || !b) {
        print(paneId, t("term.usageSemver", { n: "semver <a> <b>" }));
        return true;
      }
      const parse = (s: string) => s.replace(/^v/i, "").split(".").map((p) => parseInt(p, 10));
      const pa = parse(a);
      const pb = parse(b);
      if (pa.some((x) => Number.isNaN(x)) || pb.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageSemver", { n: "semver <a> <b>" }));
        return true;
      }
      let cmp = 0;
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const x = pa[i] ?? 0;
        const y = pb[i] ?? 0;
        if (x !== y) { cmp = x < y ? -1 : 1; break; }
      }
      print(paneId, cmp === 0 ? `${a} = ${b}` : cmp < 0 ? `${a} < ${b}` : `${a} > ${b}`);
      return true;
    }
    if (head === "cron") {
      const expr = arg.trim();
      if (!expr) {
        print(paneId, t("term.usageCron", { n: "cron <expr>" }));
        return true;
      }
      const fields = expr.split(/\s+/);
      if (fields.length !== 5) {
        print(paneId, `invalid: expected 5 fields, got ${fields.length}`);
        return true;
      }
      const ranges: Array<[number, number]> = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
      const names = ["minute", "hour", "day", "month", "weekday"];
      const okField = (f: string, lo: number, hi: number): boolean => {
        for (const part of f.split(",")) {
          const m = part.match(/^(?:(\*|\d+)(?:-(\d+))?)(\/(\d+))?$/);
          if (!m) return false;
          const [, start, end, , step] = m;
          if (step !== undefined && (!/^\d+$/.test(step) || parseInt(step, 10) < 1)) return false;
          if (start === "*") {
            if (end !== undefined) return false;
            continue;
          }
          const s = parseInt(start, 10);
          if (s < lo || s > hi) return false;
          if (end !== undefined) {
            const e = parseInt(end, 10);
            if (e < lo || e > hi || e < s) return false;
          }
        }
        return true;
      };
      for (let i = 0; i < 5; i++) {
        if (!okField(fields[i], ranges[i][0], ranges[i][1])) {
          print(paneId, `invalid: bad ${names[i]} field "${fields[i]}"`);
          return true;
        }
      }
      print(paneId, "valid");
      return true;
    }
    if (head === "bin") {
      if (!arg) {
        print(paneId, t("term.usageBin", { n: "bin <text>" }));
        return true;
      }
      print(paneId, [...new TextEncoder().encode(arg)].map((x) => x.toString(2).padStart(8, "0")).join(" "));
      return true;
    }
    if (head === "unbin") {
      const bits = arg.trim().replace(/\s+/g, "");
      if (!bits || !/^[01]+$/.test(bits) || bits.length % 8 !== 0) {
        print(paneId, t("term.usageUnbin", { n: "unbin <bits>" }));
        return true;
      }
      try {
        const bytes = new Uint8Array(bits.length / 8);
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
        print(paneId, new TextDecoder().decode(bytes));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "rev") {
      if (!arg) {
        print(paneId, t("term.usageRev", { n: "rev <text>" }));
        return true;
      }
      print(paneId, [...arg].reverse().join(""));
      return true;
    }
    if (head === "leet") {
      if (!arg) {
        print(paneId, t("term.usageLeet", { n: "leet <text>" }));
        return true;
      }
      const map: Record<string, string> = { a: "4", b: "8", e: "3", g: "9", i: "1", l: "1", o: "0", s: "5", t: "7", z: "2" };
      print(paneId, arg.replace(/[a-zA-Z]/g, (c) => map[c.toLowerCase()] ?? c));
      return true;
    }
    if (head === "anagram") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageAnagram", { n: "anagram <w1> <w2>" }));
        return true;
      }
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").split("").sort().join("");
      const a = norm(parts[0]);
      const b = norm(parts.slice(1).join(""));
      if (!a || !b) {
        print(paneId, t("term.usageAnagram", { n: "anagram <w1> <w2>" }));
        return true;
      }
      print(paneId, a === b ? "anagrams" : "not anagrams");
      return true;
    }
    if (head === "pangram") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePangram", { n: "pangram <text>" }));
        return true;
      }
      const seen = new Set(arg.toLowerCase().replace(/[^a-z]/g, "").split(""));
      if (seen.size === 26) print(paneId, "pangram (26/26)");
      else {
        const missing = [..."abcdefghijklmnopqrstuvwxyz"].filter((c) => !seen.has(c)).join("");
        print(paneId, `not a pangram (${seen.size}/26, missing: ${missing})`);
      }
      return true;
    }
    if (head === "palindrome") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePalindrome", { n: "palindrome <text>" }));
        return true;
      }
      const norm = arg.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!norm) {
        print(paneId, t("term.usagePalindrome", { n: "palindrome <text>" }));
        return true;
      }
      print(paneId, norm === [...norm].reverse().join("") ? "palindrome" : "not a palindrome");
      return true;
    }
    if (head === "isogram") {
      const w = arg.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (!w) {
        print(paneId, t("term.usageIsogram", { n: "isogram <word>" }));
        return true;
      }
      print(paneId, new Set(w.split("")).size === w.length ? "isogram" : "not an isogram");
      return true;
    }
    if (head === "vowels") {
      if (!arg) {
        print(paneId, t("term.usageVowels", { n: "vowels <text>" }));
        return true;
      }
      const low = arg.toLowerCase();
      const v = (low.match(/[aeiou]/g) ?? []).length;
      const c = (low.match(/[bcdfghjklmnpqrstvwxyz]/g) ?? []).length;
      const d = (arg.match(/[0-9]/g) ?? []).length;
      print(paneId, `vowels: ${v}  consonants: ${c}  digits: ${d}  length: ${[...arg].length}`);
      return true;
    }
    if (head === "caesar") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const shift = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (Number.isNaN(shift) || !text) {
        print(paneId, t("term.usageCaesar", { n: "caesar <n> <text>" }));
        return true;
      }
      const s = ((shift % 26) + 26) % 26;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + s) % 26) + base);
      }));
      return true;
    }
    if (head === "xor") {
      const space = arg.search(/\s/);
      const key = space < 0 ? "" : arg.slice(0, space);
      const text = space < 0 ? "" : arg.slice(space).trim();
      if (!key || !text) {
        print(paneId, t("term.usageXor", { n: "xor <key> <text>" }));
        return true;
      }
      const kb = new TextEncoder().encode(key);
      const tb = new TextEncoder().encode(text);
      print(paneId, [...tb].map((x, i) => (x ^ kb[i % kb.length]).toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "vigenere") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "");
      const text = parts.slice(1).join(" ");
      if (!key || !text) {
        print(paneId, t("term.usageVigenere", { n: "vigenere <key> <text>" }));
        return true;
      }
      let ki = 0;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        const k = key.charCodeAt(ki++ % key.length) - 65;
        return String.fromCharCode(((ch.charCodeAt(0) - base + k) % 26) + base);
      }));
      return true;
    }
    if (head === "bmi") {
      const [kgS, cmS] = arg.split(/\s+/).filter(Boolean);
      const kg = parseFloat(kgS ?? "");
      const cm = parseFloat(cmS ?? "");
      if (!kg || !cm || kg <= 0 || cm <= 0) {
        print(paneId, t("term.usageBmi", { n: "bmi <kg> <cm>" }));
        return true;
      }
      const bmi = kg / ((cm / 100) ** 2);
      const cat = bmi < 18.5 ? "underweight" : bmi < 25 ? "healthy" : bmi < 30 ? "overweight" : "obese";
      print(paneId, `${bmi.toFixed(1)} (${cat})`);
      return true;
    }
    if (head === "loan") {
      const [pS, rS, mS] = arg.split(/\s+/).filter(Boolean);
      const P = parseFloat(pS ?? "");
      const apr = parseFloat(rS ?? "");
      const mo = parseInt(mS ?? "", 10);
      if (!P || P <= 0 || Number.isNaN(apr) || apr < 0 || !mo || mo <= 0) {
        print(paneId, t("term.usageLoan", { n: "loan <P> <apr%> <mo>" }));
        return true;
      }
      const r = apr / 100 / 12;
      const pay = r === 0 ? P / mo : (P * r) / (1 - (1 + r) ** -mo);
      print(paneId, `monthly: ${pay.toFixed(2)}  total: ${(pay * mo).toFixed(2)}  interest: ${(pay * mo - P).toFixed(2)}`);
      return true;
    }
    if (head === "discount") {
      const [pS, dS] = arg.split(/\s+/).filter(Boolean);
      const price = parseFloat(pS ?? "");
      const pct = parseFloat(dS ?? "");
      if (Number.isNaN(price) || Number.isNaN(pct) || price < 0 || pct < 0 || pct > 100) {
        print(paneId, t("term.usageDiscount", { n: "discount <price> <pct>" }));
        return true;
      }
      const off = (price * pct) / 100;
      print(paneId, `now: ${(price - off).toFixed(2)}  save: ${off.toFixed(2)} (${pct}%)`);
      return true;
    }
    if (head === "tipcalc") {
      const [bS, pS, nS] = arg.split(/\s+/).filter(Boolean);
      const bill = parseFloat(bS ?? "");
      const pct = parseFloat(pS ?? "");
      const n = nS === undefined ? 1 : parseInt(nS, 10);
      if (Number.isNaN(bill) || bill < 0 || Number.isNaN(pct) || pct < 0 || !n || n <= 0) {
        print(paneId, t("term.usageTipcalc", { n: "tipcalc <bill> <pct> [n]" }));
        return true;
      }
      const tip = (bill * pct) / 100;
      const total = bill + tip;
      print(paneId, n === 1 ? `tip: ${tip.toFixed(2)}  total: ${total.toFixed(2)}` : `tip: ${tip.toFixed(2)}  total: ${total.toFixed(2)}  each: ${(total / n).toFixed(2)} (x${n})`);
      return true;
    }
    if (head === "nanoid") {
      const n = Math.min(64, Math.max(1, parseInt(arg.trim(), 10) || 21));
      const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
      const rnd = new Uint8Array(n * 2);
      crypto.getRandomValues(rnd);
      let out = "";
      for (let i = 0; i < rnd.length && out.length < n; i++) {
        if (rnd[i] < 64 * 4) out += alpha[rnd[i] % 64];
      }
      while (out.length < n) {
        const extra = new Uint8Array(n - out.length);
        crypto.getRandomValues(extra);
        for (const x of extra) out += alpha[x % 64];
      }
      print(paneId, out);
      return true;
    }
    if (head === "leap") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageLeap", { n: "leap <year>" }));
        return true;
      }
      const isLeap = (yr: number) => (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      if (isLeap(y)) print(paneId, `${y} is a leap year (366 days)`);
      else {
        let n = y + 1;
        while (!isLeap(n)) n++;
        print(paneId, `${y} is not a leap year (365 days). Next: ${n}`);
      }
      return true;
    }
    if (head === "daysin") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const monS = (parts[0] ?? "").toLowerCase();
      const year = parts[1] === undefined ? new Date().getFullYear() : parseInt(parts[1], 10);
      const names: Record<string, number> = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
      const mon = /^\d+$/.test(monS) ? parseInt(monS, 10) : (names[monS] ?? NaN);
      if (!mon || mon < 1 || mon > 12 || !year || year < 1 || year > 9999) {
        print(paneId, t("term.usageDaysin", { n: "daysin <mon> [year]" }));
        return true;
      }
      print(paneId, `${new Date(year, mon, 0).getDate()} days (${year}-${String(mon).padStart(2, "0")})`);
      return true;
    }
    if (head === "zodiac") {
      const [mS, dS] = arg.split(/\s+/).filter(Boolean);
      const m = parseInt(mS ?? "", 10);
      const d = parseInt(dS ?? "", 10);
      if (!m || !d || m < 1 || m > 12 || d < 1 || d > 31) {
        print(paneId, t("term.usageZodiac", { n: "zodiac <mon> <day>" }));
        return true;
      }
      const md = m * 100 + d;
      const sign = md >= 321 && md <= 419 ? "Aries" : md >= 420 && md <= 520 ? "Taurus" : md >= 521 && md <= 620 ? "Gemini" : md >= 621 && md <= 722 ? "Cancer" : md >= 723 && md <= 822 ? "Leo" : md >= 823 && md <= 922 ? "Virgo" : md >= 923 && md <= 1022 ? "Libra" : md >= 1023 && md <= 1121 ? "Scorpio" : md >= 1122 && md <= 1221 ? "Sagittarius" : md >= 1222 || md <= 119 ? "Capricorn" : md <= 218 ? "Aquarius" : "Pisces";
      print(paneId, sign);
      return true;
    }
    if (head === "bmr") {
      const [kgS, cmS, ageS, sexS] = arg.split(/\s+/).filter(Boolean);
      const kg = parseFloat(kgS ?? "");
      const cm = parseFloat(cmS ?? "");
      const age = parseInt(ageS ?? "", 10);
      const sex = (sexS ?? "").toLowerCase();
      if (!kg || !cm || !age || kg <= 0 || cm <= 0 || age <= 0 || (sex !== "m" && sex !== "f" && sex !== "male" && sex !== "female")) {
        print(paneId, t("term.usageBmr", { n: "bmr <kg> <cm> <age> <m|f>" }));
        return true;
      }
      const bmr = 10 * kg + 6.25 * cm - 5 * age + (sex.startsWith("m") ? 5 : -161);
      print(paneId, `${Math.round(bmr)} kcal/day`);
      return true;
    }
    if (head === "factor") {
      let n = parseInt(arg.trim(), 10);
      if (!n || n < 2 || n > 1e12) {
        print(paneId, t("term.usageFactor", { n: "factor <n>" }));
        return true;
      }
      const out: number[] = [];
      let d = 2;
      while (d * d <= n) {
        while (n % d === 0) { out.push(d); n = Math.floor(n / d); }
        d += d === 2 ? 1 : 2;
        if (out.length > 64) break;
      }
      if (n > 1) out.push(n);
      print(paneId, out.join(" × "));
      return true;
    }
    if (head === "gcd") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const b = parseInt(bS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(b)) {
        print(paneId, t("term.usageGcd", { n: "gcd <a> <b>" }));
        return true;
      }
      const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
      print(paneId, `${g(a, b)}`);
      return true;
    }
    if (head === "lcm") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const b = parseInt(bS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(b) || (a === 0 && b === 0)) {
        print(paneId, t("term.usageLcm", { n: "lcm <a> <b>" }));
        return true;
      }
      const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
      print(paneId, `${Math.abs(a * b) / (g(a, b) || 1)}`);
      return true;
    }
    if (head === "prime") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 0 || n > 1e12) {
        print(paneId, t("term.usagePrime", { n: "prime <n>" }));
        return true;
      }
      const isPrime = (x: number) => {
        if (x < 2) return false;
        if (x % 2 === 0) return x === 2;
        for (let i = 3; i * i <= x; i += 2) if (x % i === 0) return false;
        return true;
      };
      if (isPrime(n)) print(paneId, `${n} is prime`);
      else {
        let m = n + 1;
        while (!isPrime(m)) m++;
        print(paneId, `${n} is not prime. Next: ${m}`);
      }
      return true;
    }
    if (head === "fib") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 1476) {
        print(paneId, t("term.usageFib", { n: "fib <n>" }));
        return true;
      }
      let a = 0;
      let b = 1;
      for (let i = 0; i < n; i++) { const tmp = a + b; a = b; b = tmp; }
      print(paneId, `${a}`);
      return true;
    }
    if (head === "fact") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 170) {
        print(paneId, t("term.usageFact", { n: "fact <n>" }));
        return true;
      }
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      print(paneId, `${r}`);
      return true;
    }
    if (head === "median") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length === 0 || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageMedian", { n: "median <nums...>" }));
        return true;
      }
      const s = [...nums].sort((x, y) => x - y);
      const mid = Math.floor(s.length / 2);
      print(paneId, `${s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2}`);
      return true;
    }
    if (head === "mode") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length === 0 || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageMode", { n: "mode <nums...>" }));
        return true;
      }
      const freq = new Map<number, number>();
      for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
      const top = Math.max(...freq.values());
      const modes = [...freq.entries()].filter(([, c]) => c === top).map(([x]) => x).sort((x, y) => x - y);
      print(paneId, modes.join(", ") + (modes.length > 1 ? `  (x${top} each)` : `  (x${top})`));
      return true;
    }
    if (head === "mean") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageMean", { n: "mean <nums...>" }));
        return true;
      }
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
      print(paneId, `${avg}  (n=${nums.length})`);
      return true;
    }
    if (head === "stddev") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageStddev", { n: "stddev <nums...>" }));
        return true;
      }
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd = Math.sqrt(nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length);
      print(paneId, `sd: ${sd}  mean: ${m}  (n=${nums.length})`);
      return true;
    }
    if (head === "variance") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageVariance", { n: "variance <nums...>" }));
        return true;
      }
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const v = nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length;
      print(paneId, `var: ${v}  mean: ${m}  (n=${nums.length})`);
      return true;
    }
    if (head === "percentile") {
      const parts = arg.split(/[\s,]+/).filter(Boolean);
      const p = parseFloat(parts[0] ?? "");
      const nums = parts.slice(1).map(Number);
      if (Number.isNaN(p) || p < 0 || p > 100 || !nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usagePercentile", { n: "percentile <p> <nums...>" }));
        return true;
      }
      const s = [...nums].sort((x, y) => x - y);
      const rank = (p / 100) * (s.length - 1);
      const lo = Math.floor(rank);
      const hi = Math.ceil(rank);
      const val = lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (rank - lo);
      print(paneId, `p${p}: ${val}  (n=${s.length})`);
      return true;
    }
    if (head === "range") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageRange", { n: "range <nums...>" }));
        return true;
      }
      const lo = Math.min(...nums);
      const hi = Math.max(...nums);
      print(paneId, `min: ${lo}  max: ${hi}  range: ${hi - lo}`);
      return true;
    }
    if (head === "quartiles") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageQuartiles", { n: "quartiles <nums...>" }));
        return true;
      }
      const s = [...nums].sort((x, y) => x - y);
      const q = (p: number) => {
        const rank = (p / 100) * (s.length - 1);
        const lo = Math.floor(rank);
        const hi = Math.ceil(rank);
        return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (rank - lo);
      };
      const q1 = q(25);
      const q2 = q(50);
      const q3 = q(75);
      print(paneId, `Q1: ${q1}  Q2: ${q2}  Q3: ${q3}  IQR: ${q3 - q1}  (n=${s.length})`);
      return true;
    }
    if (head === "compound") {
      const [pS, rS, yS, mS] = arg.split(/\s+/).filter(Boolean);
      const P = parseFloat(pS ?? "");
      const apr = parseFloat(rS ?? "");
      const yrs = parseFloat(yS ?? "");
      const m = mS === undefined ? 12 : parseInt(mS, 10);
      if (!P || P <= 0 || Number.isNaN(apr) || apr < 0 || !yrs || yrs <= 0 || !m || m <= 0) {
        print(paneId, t("term.usageCompound", { n: "compound <P> <%> <y> [m]" }));
        return true;
      }
      const fv = P * (1 + apr / 100 / m) ** (m * yrs);
      print(paneId, `future: ${fv.toFixed(2)}  interest: ${(fv - P).toFixed(2)}  (${m}x/yr, ${yrs}y)`);
      return true;
    }
    if (head === "roi") {
      const [cS, gS] = arg.split(/\s+/).filter(Boolean);
      const cost = parseFloat(cS ?? "");
      const gain = parseFloat(gS ?? "");
      if (!cost || cost <= 0 || Number.isNaN(gain)) {
        print(paneId, t("term.usageRoi", { n: "roi <cost> <gain>" }));
        return true;
      }
      const profit = gain - cost;
      print(paneId, `roi: ${((profit / cost) * 100).toFixed(2)}%  profit: ${profit.toFixed(2)}`);
      return true;
    }
    if (head === "wpm") {
      const [wS, mS] = arg.split(/\s+/).filter(Boolean);
      const words = parseFloat(wS ?? "");
      const min = parseFloat(mS ?? "");
      if (!words || words < 0 || !min || min <= 0) {
        print(paneId, t("term.usageWpm", { n: "wpm <words> <min>" }));
        return true;
      }
      print(paneId, `${(words / min).toFixed(1)} wpm`);
      return true;
    }
    if (head === "reading") {
      const [wS, rS] = arg.split(/\s+/).filter(Boolean);
      const words = parseFloat(wS ?? "");
      const rate = rS === undefined ? 200 : parseFloat(rS);
      if (!words || words < 0 || !rate || rate <= 0) {
        print(paneId, t("term.usageReading", { n: "reading <words> [wpm]" }));
        return true;
      }
      const mins = words / rate;
      if (mins < 1) print(paneId, `~${Math.ceil(mins * 60)}s at ${rate} wpm`);
      else if (mins < 60) print(paneId, `~${Math.ceil(mins)} min at ${rate} wpm`);
      else print(paneId, `~${Math.floor(mins / 60)}h ${Math.ceil(mins % 60)}m at ${rate} wpm`);
      return true;
    }
    if (head === "age") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const dob = new Date(q);
      if (!q || Number.isNaN(dob.getTime())) {
        print(paneId, t("term.usageAge", { n: "age <yyyy-mm-dd>" }));
        return true;
      }
      const now = new Date();
      if (dob.getTime() > now.getTime()) {
        print(paneId, "not born yet");
        return true;
      }
      let yrs = now.getFullYear() - dob.getFullYear();
      let mon = now.getMonth() - dob.getMonth();
      let day = now.getDate() - dob.getDate();
      if (day < 0) {
        mon -= 1;
        day += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      }
      if (mon < 0) { yrs -= 1; mon += 12; }
      print(paneId, `${yrs}y ${mon}m ${day}d`);
      return true;
    }
    if (head === "workdays") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = aS ? new Date(aS) : null;
      const b = bS ? new Date(bS) : null;
      if (!a || !b || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
        print(paneId, t("term.usageWorkdays", { n: "workdays <d1> <d2>" }));
        return true;
      }
      const [lo, hi] = a.getTime() <= b.getTime() ? [a, b] : [b, a];
      let n = 0;
      for (let d = new Date(lo); d.getTime() < hi.getTime(); d.setDate(d.getDate() + 1)) {
        const dw = d.getDay();
        if (dw !== 0 && dw !== 6) n++;
      }
      print(paneId, `${n} workdays`);
      return true;
    }
    if (head === "dnd") {
      const spec = (arg.trim() || "1d20").replace(/\s+/g, "");
      const m = spec.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
      if (!m) {
        print(paneId, t("term.usageDnd", { n: "dnd [NdM+K]" }));
        return true;
      }
      const n = Math.min(100, Math.max(1, parseInt(m[1] || "1", 10)));
      const sides = parseInt(m[2], 10);
      const mod = m[3] === undefined ? 0 : parseInt(m[3], 10);
      if (sides < 2 || sides > 1000) {
        print(paneId, t("term.usageDnd", { n: "dnd [NdM+K]" }));
        return true;
      }
      const rnd = new Uint32Array(n);
      crypto.getRandomValues(rnd);
      const rolls = [...rnd].map((x) => (x % sides) + 1);
      const total = rolls.reduce((a, b) => a + b, 0) + mod;
      const modS = mod === 0 ? "" : mod > 0 ? `+${mod}` : `${mod}`;
      print(paneId, n === 1 && mod === 0 ? `${rolls[0]} (d${sides})` : `[${rolls.join(", ")}]${modS} = ${total}`);
      return true;
    }
    if (head === "objectid") {
      const secs = Math.floor(Date.now() / 1000);
      const rnd = new Uint8Array(8);
      crypto.getRandomValues(rnd);
      const b = new Uint8Array(12);
      b[0] = (secs >>> 24) & 0xff;
      b[1] = (secs >>> 16) & 0xff;
      b[2] = (secs >>> 8) & 0xff;
      b[3] = secs & 0xff;
      b.set(rnd.subarray(0, 8), 4);
      print(paneId, [...b].map((x) => x.toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "uuid5") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const nsName = (parts[1] ?? "dns").toLowerCase();
      if (!name) {
        print(paneId, t("term.usageUuid5", { n: "uuid5 <name> [ns]" }));
        return true;
      }
      const nss: Record<string, string> = { dns: "6ba7b8109dad11d180b400c04fd430c8", url: "6ba7b8119dad11d180b400c04fd430c8", oid: "6ba7b8129dad11d180b400c04fd430c8", x500: "6ba7b8149dad11d180b400c04fd430c8" };
      const nsHex = nss[nsName] ?? nsName.replace(/-/g, "");
      if (!/^[0-9a-f]{32}$/i.test(nsHex)) {
        print(paneId, t("term.usageUuid5", { n: "uuid5 <name> [ns]" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const nsBytes = new Uint8Array(16);
        for (let i = 0; i < 16; i++) nsBytes[i] = parseInt(nsHex.slice(i * 2, i * 2 + 2), 16);
        const data = new Uint8Array(nsBytes.length + new TextEncoder().encode(name).length);
        data.set(nsBytes, 0);
        data.set(new TextEncoder().encode(name), nsBytes.length);
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", data));
        digest[6] = (digest[6] & 0x0f) | 0x50;
        digest[8] = (digest[8] & 0x3f) | 0x80;
        const hx = [...digest.slice(0, 16)].map((x) => x.toString(16).padStart(2, "0")).join("");
        print(paneId, `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`);
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "isbn") {
      const digits = arg.replace(/[\s-]+/g, "").toUpperCase();
      if (/^\d{9}[\dX]$/.test(digits)) {
        let sum = 0;
        for (let i = 0; i < 10; i++) sum += (10 - i) * (digits[i] === "X" ? 10 : parseInt(digits[i], 10));
        if (sum % 11 === 0) print(paneId, "valid ISBN-10");
        else {
          let s = 0;
          for (let i = 0; i < 9; i++) s += (10 - i) * parseInt(digits[i], 10);
          const need = (11 - (s % 11)) % 11;
          print(paneId, `invalid ISBN-10 (check digit should be ${need === 10 ? "X" : need})`);
        }
        return true;
      }
      if (/^\d{13}$/.test(digits)) {
        let sum = 0;
        for (let i = 0; i < 13; i++) sum += parseInt(digits[i], 10) * (i % 2 === 0 ? 1 : 3);
        if (sum % 10 === 0) print(paneId, "valid ISBN-13");
        else {
          let s = 0;
          for (let i = 0; i < 12; i++) s += parseInt(digits[i], 10) * (i % 2 === 0 ? 1 : 3);
          print(paneId, `invalid ISBN-13 (check digit should be ${(10 - (s % 10)) % 10})`);
        }
        return true;
      }
      print(paneId, t("term.usageIsbn", { n: "isbn <digits>" }));
      return true;
    }
    if (head === "vin") {
      const code = arg.trim().toUpperCase().replace(/[\s-]+/g, "");
      if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(code)) {
        print(paneId, t("term.usageVin", { n: "vin <code>" }));
        return true;
      }
      const trans: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
      const val = (c: string) => (/[0-9]/.test(c) ? parseInt(c, 10) : trans[c]);
      const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
      let sum = 0;
      for (let i = 0; i < 17; i++) sum += val(code[i]) * weights[i];
      const check = sum % 11 === 10 ? "X" : String(sum % 11);
      print(paneId, code[8] === check ? `valid VIN (year code ${code[9]})` : `invalid VIN (check digit should be ${check})`);
      return true;
    }
    if (head === "contrast") {
      const [h1, h2] = arg.split(/\s+/).filter(Boolean);
      const lum = (h: string): number | null => {
        let s = h.replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
        if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
        const rgb = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
      };
      const l1 = h1 === undefined ? null : lum(h1);
      const l2 = h2 === undefined ? null : lum(h2);
      if (l1 === null || l2 === null) {
        print(paneId, t("term.usageContrast", { n: "contrast <h1> <h2>" }));
        return true;
      }
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const aa = ratio >= 4.5 ? "PASS" : "FAIL";
      const aaa = ratio >= 7 ? "PASS" : "FAIL";
      print(paneId, `${ratio.toFixed(2)}:1  AA: ${aa}  AAA: ${aaa}`);
      return true;
    }
    if (head === "syllables") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSyllables", { n: "syllables <text>" }));
        return true;
      }
      const countWord = (w: string) => {
        const low = w.toLowerCase().replace(/[^a-z]/g, "");
        if (!low) return 0;
        if (low.length <= 3) return 1;
        const groups = low.replace(/[^aeiouy]+/g, " ").trim().split(/\s+/).filter(Boolean).length || 1;
        const silentE = /e$/.test(low) && groups > 1 ? 1 : 0;
        return Math.max(1, groups - silentE);
      };
      const words = arg.split(/\s+/).filter(Boolean);
      print(paneId, `${words.reduce((a, w) => a + countWord(w), 0)} syllables (${words.length} words)`);
      return true;
    }
    if (head === "flesch") {
      if (!arg.trim()) {
        print(paneId, t("term.usageFlesch", { n: "flesch <text>" }));
        return true;
      }
      const sents = arg.split(/[.!?]+/).filter((s) => s.trim().length > 0).length || 1;
      const words = arg.split(/\s+/).filter(Boolean);
      const countWord = (w: string) => {
        const low = w.toLowerCase().replace(/[^a-z]/g, "");
        if (!low) return 0;
        if (low.length <= 3) return 1;
        const groups = low.replace(/[^aeiouy]+/g, " ").trim().split(/\s+/).filter(Boolean).length || 1;
        return Math.max(1, groups - (/e$/.test(low) && groups > 1 ? 1 : 0));
      };
      const syl = words.reduce((a, w) => a + countWord(w), 0);
      const wps = words.length / sents;
      const spw = syl / Math.max(1, words.length);
      const re = 206.835 - 1.015 * wps - 84.6 * spw;
      const grade = 0.39 * wps + 11.8 * spw - 15.59;
      const label = re >= 90 ? "very easy" : re >= 80 ? "easy" : re >= 70 ? "fairly easy" : re >= 60 ? "standard" : re >= 50 ? "fairly difficult" : re >= 30 ? "difficult" : "very difficult";
      print(paneId, `${re.toFixed(1)} (${label})  grade: ${Math.max(0, grade).toFixed(1)}`);
      return true;
    }
    if (head === "braille") {
      if (!arg) {
        print(paneId, t("term.usageBraille", { n: "braille <text>" }));
        return true;
      }
      const map: Record<string, string> = { a: "⠁", b: "⠃", c: "⠉", d: "⠙", e: "⠑", f: "⠋", g: "⠛", h: "⠓", i: "⠊", j: "⠚", k: "⠅", l: "⠇", m: "⠍", n: "⠝", o: "⠕", p: "⠏", q: "⠟", r: "⠗", s: "⠎", t: "⠞", u: "⠥", v: "⠧", w: "⠺", x: "⠭", y: "⠽", z: "⠵", " ": " " };
      print(paneId, arg.split("").map((c) => {
        if (c === " ") return " ";
        if (/[0-9]/.test(c)) return "⠼" + map["abcdefghij"[parseInt(c, 10) === 0 ? 9 : parseInt(c, 10) - 1]];
        const low = c.toLowerCase();
        if (!map[low]) return c;
        return c !== low ? "⠠" + map[low] : map[low];
      }).join(""));
      return true;
    }
    if (head === "flag") {
      const cc = arg.trim().toUpperCase().replace(/[^A-Z]/g, "");
      if (cc.length !== 2) {
        print(paneId, t("term.usageFlag", { n: "flag <cc>" }));
        return true;
      }
      print(paneId, String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) + ` ${cc}`);
      return true;
    }
    if (head === "bytes") {
      const n = parseFloat(arg.trim());
      if (Number.isNaN(n) || n < 0) {
        print(paneId, t("term.usageBytes", { n: "bytes <n>" }));
        return true;
      }
      const units = ["B", "KB", "MB", "GB", "TB", "PB"];
      let v = n;
      let u = 0;
      while (v >= 1024 && u < units.length - 1) { v /= 1024; u++; }
      print(paneId, `${u === 0 ? Math.round(v) : v.toFixed(v >= 100 ? 1 : 2)} ${units[u]} (${Math.round(n)} B)`);
      return true;
    }
    if (head === "unbytes") {
      const q = arg.trim().replace(/\s+/g, "");
      const m = q.match(/^([\d.]+)([a-zA-Z]*)$/);
      if (!m) {
        print(paneId, t("term.usageUnbytes", { n: "unbytes <s>" }));
        return true;
      }
      const units: Record<string, number> = { b: 1, k: 1000, kb: 1000, kib: 1024, m: 1e6, mb: 1e6, mib: 1024 ** 2, g: 1e9, gb: 1e9, gib: 1024 ** 3, t: 1e12, tb: 1e12, tib: 1024 ** 4, p: 1e15, pb: 1e15, pib: 1024 ** 5 };
      const f = units[m[2].toLowerCase() || "b"];
      if (f === undefined || Number.isNaN(parseFloat(m[1]))) {
        print(paneId, t("term.usageUnbytes", { n: "unbytes <s>" }));
        return true;
      }
      print(paneId, `${Math.round(parseFloat(m[1]) * f)} B`);
      return true;
    }
    if (head === "codon") {
      const seq = arg.toUpperCase().replace(/[\s-]+/g, "").replace(/U/g, "T");
      if (!seq || !/^[ACGT]+$/.test(seq)) {
        print(paneId, t("term.usageCodon", { n: "codon <seq>" }));
        return true;
      }
      const table: Record<string, string> = { TTT: "F", TTC: "F", TTA: "L", TTG: "L", CTT: "L", CTC: "L", CTA: "L", CTG: "L", ATT: "I", ATC: "I", ATA: "I", ATG: "M", GTT: "V", GTC: "V", GTA: "V", GTG: "V", TCT: "S", TCC: "S", TCA: "S", TCG: "S", CCT: "P", CCC: "P", CCA: "P", CCG: "P", ACT: "T", ACC: "T", ACA: "T", ACG: "T", GCT: "A", GCC: "A", GCA: "A", GCG: "A", TAT: "Y", TAC: "Y", TAA: "*", TAG: "*", CAT: "H", CAC: "H", CAA: "Q", CAG: "Q", AAT: "N", AAC: "N", AAA: "K", AAG: "K", GAT: "D", GAC: "D", GAA: "E", GAG: "E", TGT: "C", TGC: "C", TGA: "*", TGG: "W", CGT: "R", CGC: "R", CGA: "R", CGG: "R", AGT: "S", AGC: "S", AGA: "R", AGG: "R", GGT: "G", GGC: "G", GGA: "G", GGG: "G" };
      let out = "";
      const full = Math.floor(seq.length / 3);
      for (let i = 0; i < full; i++) out += table[seq.slice(i * 3, i * 3 + 3)] ?? "?";
      print(paneId, seq.length % 3 === 0 ? out : `${out} (+${seq.length % 3}nt partial)`);
      return true;
    }
    if (head === "complement") {
      const seq = arg.toUpperCase().replace(/[\s-]+/g, "");
      if (!seq || !/^[ACGTU]+$/.test(seq)) {
        print(paneId, t("term.usageComplement", { n: "complement <seq>" }));
        return true;
      }
      const comp: Record<string, string> = { A: "T", T: "A", C: "G", G: "C", U: "A" };
      print(paneId, seq.split("").map((c) => comp[c]).join(""));
      return true;
    }
    if (head === "gc") {
      const seq = arg.toUpperCase().replace(/[\s-]+/g, "").replace(/U/g, "T");
      if (!seq || !/^[ACGTN]+$/.test(seq)) {
        print(paneId, t("term.usageGc", { n: "gc <seq>" }));
        return true;
      }
      const g = (seq.match(/G/g) ?? []).length;
      const c = (seq.match(/C/g) ?? []).length;
      print(paneId, `${(((g + c) / seq.length) * 100).toFixed(2)}% GC (G:${g} C:${c} len:${seq.length})`);
      return true;
    }
    if (head === "rna") {
      const seq = arg.toUpperCase().replace(/[\s-]+/g, "");
      if (!seq || !/^[ACGTU]+$/.test(seq)) {
        print(paneId, t("term.usageRna", { n: "rna <seq>" }));
        return true;
      }
      print(paneId, seq.replace(/T/g, "U"));
      return true;
    }
    if (head === "element") {
      const q = arg.trim().toLowerCase();
      if (!q) {
        print(paneId, t("term.usageElement", { n: "element <sym|n|name>" }));
        return true;
      }
      const els: Array<[number, string, string, string]> = [[1, "H", "Hydrogen", "1.008"], [2, "He", "Helium", "4.003"], [3, "Li", "Lithium", "6.94"], [4, "Be", "Beryllium", "9.012"], [5, "B", "Boron", "10.81"], [6, "C", "Carbon", "12.01"], [7, "N", "Nitrogen", "14.01"], [8, "O", "Oxygen", "16.00"], [9, "F", "Fluorine", "19.00"], [10, "Ne", "Neon", "20.18"], [11, "Na", "Sodium", "22.99"], [12, "Mg", "Magnesium", "24.31"], [13, "Al", "Aluminium", "26.98"], [14, "Si", "Silicon", "28.09"], [15, "P", "Phosphorus", "30.97"], [16, "S", "Sulfur", "32.06"], [17, "Cl", "Chlorine", "35.45"], [18, "Ar", "Argon", "39.95"], [19, "K", "Potassium", "39.10"], [20, "Ca", "Calcium", "40.08"], [21, "Sc", "Scandium", "44.96"], [22, "Ti", "Titanium", "47.87"], [23, "V", "Vanadium", "50.94"], [24, "Cr", "Chromium", "52.00"], [25, "Mn", "Manganese", "54.94"], [26, "Fe", "Iron", "55.85"], [27, "Co", "Cobalt", "58.93"], [28, "Ni", "Nickel", "58.69"], [29, "Cu", "Copper", "63.55"], [30, "Zn", "Zinc", "65.38"], [31, "Ga", "Gallium", "69.72"], [32, "Ge", "Germanium", "72.63"], [33, "As", "Arsenic", "74.92"], [34, "Se", "Selenium", "78.97"], [35, "Br", "Bromine", "79.90"], [36, "Kr", "Krypton", "83.80"], [37, "Rb", "Rubidium", "85.47"], [38, "Sr", "Strontium", "87.62"], [39, "Y", "Yttrium", "88.91"], [40, "Zr", "Zirconium", "91.22"], [41, "Nb", "Niobium", "92.91"], [42, "Mo", "Molybdenum", "95.95"], [43, "Tc", "Technetium", "[98]"], [44, "Ru", "Ruthenium", "101.1"], [45, "Rh", "Rhodium", "102.9"], [46, "Pd", "Palladium", "106.4"], [47, "Ag", "Silver", "107.9"], [48, "Cd", "Cadmium", "112.4"], [49, "In", "Indium", "114.8"], [50, "Sn", "Tin", "118.7"], [51, "Sb", "Antimony", "121.8"], [52, "Te", "Tellurium", "127.6"], [53, "I", "Iodine", "126.9"], [54, "Xe", "Xenon", "131.3"], [55, "Cs", "Caesium", "132.9"], [56, "Ba", "Barium", "137.3"], [57, "La", "Lanthanum", "138.9"], [58, "Ce", "Cerium", "140.1"], [59, "Pr", "Praseodymium", "140.9"], [60, "Nd", "Neodymium", "144.2"], [61, "Pm", "Promethium", "[145]"], [62, "Sm", "Samarium", "150.4"], [63, "Eu", "Europium", "152.0"], [64, "Gd", "Gadolinium", "157.3"], [65, "Tb", "Terbium", "158.9"], [66, "Dy", "Dysprosium", "162.5"], [67, "Ho", "Holmium", "164.9"], [68, "Er", "Erbium", "167.3"], [69, "Tm", "Thulium", "168.9"], [70, "Yb", "Ytterbium", "173.0"], [71, "Lu", "Lutetium", "175.0"], [72, "Hf", "Hafnium", "178.5"], [73, "Ta", "Tantalum", "180.9"], [74, "W", "Tungsten", "183.8"], [75, "Re", "Rhenium", "186.2"], [76, "Os", "Osmium", "190.2"], [77, "Ir", "Iridium", "192.2"], [78, "Pt", "Platinum", "195.1"], [79, "Au", "Gold", "197.0"], [80, "Hg", "Mercury", "200.6"], [81, "Tl", "Thallium", "204.4"], [82, "Pb", "Lead", "207.2"], [83, "Bi", "Bismuth", "209.0"], [84, "Po", "Polonium", "[209]"], [85, "At", "Astatine", "[210]"], [86, "Rn", "Radon", "[222]"], [87, "Fr", "Francium", "[223]"], [88, "Ra", "Radium", "[226]"], [89, "Ac", "Actinium", "[227]"], [90, "Th", "Thorium", "232.0"], [91, "Pa", "Protactinium", "231.0"], [92, "U", "Uranium", "238.0"], [93, "Np", "Neptunium", "[237]"], [94, "Pu", "Plutonium", "[244]"], [95, "Am", "Americium", "[243]"], [96, "Cm", "Curium", "[247]"], [97, "Bk", "Berkelium", "[247]"], [98, "Cf", "Californium", "[251]"], [99, "Es", "Einsteinium", "[252]"], [100, "Fm", "Fermium", "[257]"], [101, "Md", "Mendelevium", "[258]"], [102, "No", "Nobelium", "[259]"], [103, "Lr", "Lawrencium", "[266]"], [104, "Rf", "Rutherfordium", "[267]"], [105, "Db", "Dubnium", "[268]"], [106, "Sg", "Seaborgium", "[269]"], [107, "Bh", "Bohrium", "[270]"], [108, "Hs", "Hassium", "[277]"], [109, "Mt", "Meitnerium", "[278]"], [110, "Ds", "Darmstadtium", "[281]"], [111, "Rg", "Roentgenium", "[282]"], [112, "Cn", "Copernicium", "[285]"], [113, "Nh", "Nihonium", "[286]"], [114, "Fl", "Flerovium", "[289]"], [115, "Mc", "Moscovium", "[290]"], [116, "Lv", "Livermorium", "[293]"], [117, "Ts", "Tennessine", "[294]"], [118, "Og", "Oganesson", "[294]"]];
      const hit = /^\d+$/.test(q) ? els.find(([n]) => n === parseInt(q, 10)) : els.find(([, s, name]) => s.toLowerCase() === q || name.toLowerCase() === q);
      if (!hit) {
        print(paneId, `unknown element "${arg.trim()}"`);
        return true;
      }
      print(paneId, `${hit[0]} ${hit[1]} ${hit[2]} (${hit[3]})`);
      return true;
    }
    if (head === "hypot") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseFloat(aS ?? "");
      const b = parseFloat(bS ?? "");
      if (Number.isNaN(a) || Number.isNaN(b)) {
        print(paneId, t("term.usageHypot", { n: "hypot <a> <b>" }));
        return true;
      }
      print(paneId, `${Math.hypot(a, b)}`);
      return true;
    }
    if (head === "quadratic") {
      const [aS, bS, cS] = arg.split(/\s+/).filter(Boolean);
      const a = parseFloat(aS ?? "");
      const b = parseFloat(bS ?? "");
      const c = parseFloat(cS ?? "");
      if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c)) {
        print(paneId, t("term.usageQuadratic", { n: "quadratic <a> <b> <c>" }));
        return true;
      }
      if (a === 0) {
        if (b === 0) {
          print(paneId, c === 0 ? "infinite solutions" : "no solution");
          return true;
        }
        print(paneId, `x = ${-c / b}`);
        return true;
      }
      const d = b * b - 4 * a * c;
      if (d > 0) print(paneId, `x1 = ${(-b + Math.sqrt(d)) / (2 * a)}  x2 = ${(-b - Math.sqrt(d)) / (2 * a)}`);
      else if (d === 0) print(paneId, `x = ${-b / (2 * a)} (double)`);
      else print(paneId, `x1 = ${-b / (2 * a)}+${Math.sqrt(-d) / (2 * a)}i  x2 = ${-b / (2 * a)}-${Math.sqrt(-d) / (2 * a)}i`);
      return true;
    }
    if (head === "distance") {
      const [x1S, y1S, x2S, y2S] = arg.split(/\s+/).filter(Boolean);
      const nums = [x1S, y1S, x2S, y2S].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageDistance", { n: "distance <x1> <y1> <x2> <y2>" }));
        return true;
      }
      print(paneId, `${Math.hypot(nums[2] - nums[0], nums[3] - nums[1])}`);
      return true;
    }
    if (head === "acronym") {
      if (!arg.trim()) {
        print(paneId, t("term.usageAcronym", { n: "acronym <text>" }));
        return true;
      }
      print(paneId, arg.split(/\s+/).filter(Boolean).map((w) => (w.match(/[A-Za-z0-9]/) ?? [""])[0]).join("").toUpperCase());
      return true;
    }
    if (head === "truncate") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(parts[0] ?? "", 10);
      const text = arg.slice(arg.search(/\s/) + 1).trim();
      if (!n || n < 1 || !text) {
        print(paneId, t("term.usageTruncate", { n: "truncate <n> <text>" }));
        return true;
      }
      print(paneId, [...text].length <= n ? text : `${[...text].slice(0, n - 1).join("")}…`);
      return true;
    }
    if (head === "weeknum") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageWeeknum", { n: "weeknum [date]" }));
        return true;
      }
      const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = (utc.getUTCDay() + 6) % 7;
      utc.setUTCDate(utc.getUTCDate() - day + 3);
      const first = new Date(Date.UTC(utc.getUTCFullYear(), 0, 4));
      const week = 1 + Math.round(((utc.getTime() - first.getTime()) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
      print(paneId, `W${String(week).padStart(2, "0")} (${utc.getUTCFullYear()})`);
      return true;
    }
    if (head === "dayofyear") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageDayofyear", { n: "dayofyear [date]" }));
        return true;
      }
      const start = new Date(d.getFullYear(), 0, 0);
      print(paneId, `${Math.floor((d.getTime() - start.getTime()) / 864e5)}`);
      return true;
    }
    if (head === "note2freq") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const m = q.match(/^([A-G])([#B]?)(-?\d+)$/);
      if (!m) {
        print(paneId, t("term.usageNote2freq", { n: "note2freq <note>" }));
        return true;
      }
      const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      let semi = base[m[1]] + (m[2] === "#" ? 1 : m[2] === "B" ? -1 : 0);
      let oct = parseInt(m[3], 10);
      while (semi < 0) { semi += 12; oct -= 1; }
      while (semi > 11) { semi -= 12; oct += 1; }
      const midi = 12 * (oct + 1) + semi;
      print(paneId, `${(440 * 2 ** ((midi - 69) / 12)).toFixed(2)} Hz (MIDI ${midi})`);
      return true;
    }
    if (head === "freq2note") {
      const f = parseFloat(arg.trim());
      if (!f || f <= 0 || f > 20000) {
        print(paneId, t("term.usageFreq2note", { n: "freq2note <hz>" }));
        return true;
      }
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      const exact = 69 + 12 * Math.log2(f / 440);
      const midi = Math.round(exact);
      const cents = Math.round((exact - midi) * 100);
      const note = `${names[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
      print(paneId, `${note} (${(440 * 2 ** ((midi - 69) / 12)).toFixed(2)} Hz, ${cents >= 0 ? "+" : ""}${cents}c)`);
      return true;
    }
    if (head === "chord") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      const rootS = (parts[0] ?? "").toUpperCase();
      const type = (parts[1] ?? "maj").toLowerCase();
      const m = rootS.match(/^([A-G])([#B]?)$/);
      const shapes: Record<string, number[]> = { maj: [0, 4, 7], major: [0, 4, 7], min: [0, 3, 7], minor: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8] };
      if (!m || !shapes[type]) {
        print(paneId, t("term.usageChord", { n: "chord <root> [maj|min]" }));
        return true;
      }
      const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      let root = base[m[1]] + (m[2] === "#" ? 1 : m[2] === "B" ? -1 : 0);
      root = ((root % 12) + 12) % 12;
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      const notes = shapes[type].map((iv) => names[(root + iv) % 12]);
      const rootMidi = 12 * 5 + root;
      const freqs = shapes[type].map((iv) => (440 * 2 ** ((rootMidi + iv - 69) / 12)).toFixed(1));
      print(paneId, `${notes.join(" ")}  (${freqs.map((f) => `${f}Hz`).join(" ")})`);
      return true;
    }
    if (head === "easter") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1583 || y > 9999) {
        print(paneId, t("term.usageEaster", { n: "easter <year>" }));
        return true;
      }
      const a = y % 19;
      const b = Math.floor(y / 100);
      const c = y % 100;
      const d = Math.floor(b / 4);
      const e = b % 4;
      const f = Math.floor((b + 8) / 25);
      const g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const mo = Math.floor((a + 11 * h + 22 * l) / 451);
      const day = (h + l - 7 * mo + 114) % 31 + 1;
      const month = Math.floor((h + l - 7 * mo + 114) / 31);
      print(paneId, `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} (Sunday)`);
      return true;
    }
    if (head === "friday13") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageFriday13", { n: "friday13 <year>" }));
        return true;
      }
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const hits = months.filter((_, i) => new Date(y, i, 13).getDay() === 5);
      print(paneId, hits.join(", "));
      return true;
    }
    if (head === "moonphase") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageMoonphase", { n: "moonphase [date]" }));
        return true;
      }
      const syn = 29.530588853;
      const ref = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
      const age = (((d.getTime() / 864e5 - ref) % syn) + syn) % syn;
      const illum = ((1 - Math.cos((2 * Math.PI * age) / syn)) / 2) * 100;
      const idx = Math.floor(((age / syn) * 8 + 0.5) % 8);
      const names = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
      print(paneId, `${names[idx]} (age ${age.toFixed(1)}d, ${illum.toFixed(0)}% lit)`);
      return true;
    }
    if (head === "wrap") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const w = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!w || w < 5 || w > 200 || !text) {
        print(paneId, t("term.usageWrap", { n: "wrap <w> <text>" }));
        return true;
      }
      const lines: string[] = [];
      let line = "";
      for (const word of text.split(/\s+/)) {
        if (word.length > w) {
          if (line) { lines.push(line); line = ""; }
          for (let i = 0; i < word.length; i += w) lines.push(word.slice(i, i + w));
          continue;
        }
        if (!line) line = word;
        else if (line.length + 1 + word.length <= w) line += ` ${word}`;
        else { lines.push(line); line = word; }
      }
      if (line) lines.push(line);
      print(paneId, ...lines);
      return true;
    }
    if (head === "center") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const w = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!w || w < 1 || w > 200 || !text) {
        print(paneId, t("term.usageCenter", { n: "center <w> <text>" }));
        return true;
      }
      if ([...text].length >= w) {
        print(paneId, text);
        return true;
      }
      const pad = w - [...text].length;
      print(paneId, " ".repeat(Math.floor(pad / 2)) + text + " ".repeat(Math.ceil(pad / 2)));
      return true;
    }
    if (head === "percent") {
      const [pS, wS] = arg.split(/\s+/).filter(Boolean);
      const part = parseFloat(pS ?? "");
      const whole = parseFloat(wS ?? "");
      if (Number.isNaN(part) || Number.isNaN(whole) || whole === 0) {
        print(paneId, t("term.usagePercent", { n: "percent <part> <whole>" }));
        return true;
      }
      print(paneId, `${((part / whole) * 100).toFixed(2)}% (${part} of ${whole})`);
      return true;
    }
    if (head === "ratio") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseFloat(aS ?? "");
      const b = parseFloat(bS ?? "");
      if (Number.isNaN(a) || Number.isNaN(b) || b === 0) {
        print(paneId, t("term.usageRatio", { n: "ratio <a> <b>" }));
        return true;
      }
      const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
      const ai = Math.round(a);
      const bi = Math.round(b);
      if (Math.abs(a - ai) < 1e-9 && Math.abs(b - bi) < 1e-9) {
        const d = g(ai, bi) || 1;
        print(paneId, `${ai / d}:${bi / d}`);
      } else print(paneId, `1:${(b / a).toFixed(3)}`);
      return true;
    }
    if (head === "imei") {
      const digits = arg.replace(/[\s-]+/g, "");
      if (!/^\d{15}$/.test(digits)) {
        print(paneId, t("term.usageImei", { n: "imei <digits>" }));
        return true;
      }
      let sum = 0;
      for (let i = 0; i < 15; i++) {
        let d = parseInt(digits[14 - i], 10);
        if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
      }
      print(paneId, sum % 10 === 0 ? `valid IMEI (TAC ${digits.slice(0, 8)})` : "invalid IMEI");
      return true;
    }
    if (head === "tarot") {
      const deck: Array<[string, string]> = [["0 The Fool", "beginnings, spontaneity"], ["I The Magician", "skill, willpower"], ["II The High Priestess", "intuition, mystery"], ["III The Empress", "nurture, abundance"], ["IV The Emperor", "authority, structure"], ["V The Hierophant", "tradition, guidance"], ["VI The Lovers", "union, choices"], ["VII The Chariot", "drive, victory"], ["VIII Strength", "courage, patience"], ["IX The Hermit", "solitude, wisdom"], ["X Wheel of Fortune", "cycles, luck"], ["XI Justice", "fairness, truth"], ["XII The Hanged Man", "pause, new view"], ["XIII Death", "endings, change"], ["XIV Temperance", "balance, moderation"], ["XV The Devil", "attachment, caution"], ["XVI The Tower", "upheaval, revelation"], ["XVII The Star", "hope, renewal"], ["XVIII The Moon", "dreams, uncertainty"], ["XIX The Sun", "joy, success"], ["XX Judgement", "rebirth, calling"], ["XXI The World", "completion, travel"]];
      const rnd = new Uint8Array(2);
      crypto.getRandomValues(rnd);
      const [card, key] = deck[rnd[0] % deck.length];
      print(paneId, rnd[1] < 128 ? `${card} — upright: ${key}` : `${card} — reversed: ${key}`);
      return true;
    }
    if (head === "tapcode") {
      if (!arg.trim()) {
        print(paneId, t("term.usageTapcode", { n: "tapcode <text>" }));
        return true;
      }
      const sq = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"];
      const out = arg.toLowerCase().split(/(\s+)/).map((tok) => {
        if (/^\s+$/.test(tok) || tok === "") return "//";
        return [...tok].map((c) => {
          const letter = c === "k" ? "c" : c;
          const i = sq.indexOf(letter);
          if (i < 0) return "?";
          return `${".".repeat(Math.floor(i / 5) + 1)} ${".".repeat((i % 5) + 1)}`;
        }).join(" / ");
      }).join(" ");
      print(paneId, out.replace(/( \/\/ ?)+/g, " // ").trim());
      return true;
    }
    if (head === "untapcode") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUntapcode", { n: "untapcode <dots>" }));
        return true;
      }
      const sq = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"];
      const words = arg.trim().split(/\s*\/\/\s*/);
      const out: string[] = [];
      for (const w of words) {
        let word = "";
        for (const part of w.split(/\s*\/\s*/)) {
          const m = part.trim().match(/^(\.+)\s+(\.+)$/);
          if (!m || m[1].length > 5 || m[2].length > 5) {
            print(paneId, t("term.usageUntapcode", { n: "untapcode <dots>" }));
            return true;
          }
          word += sq[(m[1].length - 1) * 5 + (m[2].length - 1)];
        }
        out.push(word);
      }
      print(paneId, out.join(" "));
      return true;
    }
    if (head === "railfence") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const r = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!r || r < 2 || r > 50 || !text) {
        print(paneId, t("term.usageRailfence", { n: "railfence <r> <text>" }));
        return true;
      }
      const rails: string[][] = Array.from({ length: r }, () => []);
      let row = 0;
      let dir = 1;
      for (const c of [...text]) {
        rails[row].push(c);
        if (r > 1) {
          row += dir;
          if (row === 0 || row === r - 1) dir *= -1;
          if (row < 0) row = 0;
          if (row > r - 1) row = r - 1;
        }
      }
      print(paneId, rails.map((x) => x.join("")).join(""));
      return true;
    }
    if (head === "unrail") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const r = parseInt(parts[0] ?? "", 10);
      const cipher = parts.slice(1).join(" ");
      if (!r || r < 2 || r > 50 || !cipher) {
        print(paneId, t("term.usageUnrail", { n: "unrail <r> <cipher>" }));
        return true;
      }
      const chs = [...cipher];
      const pat: number[] = [];
      let row = 0;
      let dir = 1;
      for (let i = 0; i < chs.length; i++) {
        pat.push(row);
        if (r > 1) {
          row += dir;
          if (row === 0 || row === r - 1) dir *= -1;
          if (row < 0) row = 0;
          if (row > r - 1) row = r - 1;
        }
      }
      const rails: string[][] = Array.from({ length: r }, () => []);
      let k = 0;
      for (let rl = 0; rl < r; rl++) {
        const count = pat.filter((x) => x === rl).length;
        rails[rl] = chs.slice(k, k + count);
        k += count;
      }
      const idx = new Array(r).fill(0);
      print(paneId, pat.map((rl) => rails[rl][idx[rl]++]).join(""));
      return true;
    }
    if (head === "shade") {
      const [hS, pS] = arg.split(/\s+/).filter(Boolean);
      const pct = parseFloat(pS ?? "");
      let s = (hS ?? "").replace(/^#/, "");
      if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
      if (!/^[0-9a-fA-F]{6}$/.test(s) || Number.isNaN(pct) || pct < -100 || pct > 100) {
        print(paneId, t("term.usageShade", { n: "shade <hex> <pct>" }));
        return true;
      }
      const t2 = pct < 0 ? 0 : 255;
      const p = Math.abs(pct) / 100;
      const out = [0, 2, 4].map((i) => {
        const v = parseInt(s.slice(i, i + 2), 16);
        return Math.round((t2 - v) * p + v).toString(16).padStart(2, "0");
      }).join("");
      print(paneId, `#${out}`);
      return true;
    }
    if (head === "invert") {
      let s = arg.trim().replace(/^#/, "");
      if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
      if (!/^[0-9a-fA-F]{6}$/.test(s)) {
        print(paneId, t("term.usageInvert", { n: "invert <hex>" }));
        return true;
      }
      print(paneId, `#${[0, 2, 4].map((i) => (255 - parseInt(s.slice(i, i + 2), 16)).toString(16).padStart(2, "0")).join("")}`);
      return true;
    }
    if (head === "slope") {
      const [x1S, y1S, x2S, y2S] = arg.split(/\s+/).filter(Boolean);
      const nums = [x1S, y1S, x2S, y2S].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageSlope", { n: "slope <x1> <y1> <x2> <y2>" }));
        return true;
      }
      if (nums[2] === nums[0]) {
        print(paneId, `vertical (x = ${nums[0]})`);
        return true;
      }
      const m = (nums[3] - nums[1]) / (nums[2] - nums[0]);
      print(paneId, `m = ${m}  b = ${nums[1] - m * nums[0]}`);
      return true;
    }
    if (head === "midpoint") {
      const [x1S, y1S, x2S, y2S] = arg.split(/\s+/).filter(Boolean);
      const nums = [x1S, y1S, x2S, y2S].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageMidpoint", { n: "midpoint <x1> <y1> <x2> <y2>" }));
        return true;
      }
      print(paneId, `(${(nums[0] + nums[2]) / 2}, ${(nums[1] + nums[3]) / 2})`);
      return true;
    }
    if (head === "upc") {
      const digits = arg.replace(/[\s-]+/g, "");
      if (!/^\d{12}$/.test(digits)) {
        print(paneId, t("term.usageUpc", { n: "upc <digits>" }));
        return true;
      }
      let sum = 0;
      for (let i = 0; i < 11; i++) sum += parseInt(digits[i], 10) * (i % 2 === 0 ? 3 : 1);
      const check = (10 - (sum % 10)) % 10;
      print(paneId, parseInt(digits[11], 10) === check ? "valid UPC-A" : `invalid UPC-A (check digit should be ${check})`);
      return true;
    }
    if (head === "elapsed") {
      const secs = parseFloat(arg.trim());
      if (Number.isNaN(secs)) {
        print(paneId, t("term.usageElapsed", { n: "elapsed <secs>" }));
        return true;
      }
      const neg = secs < 0 ? "-" : "";
      let s = Math.floor(Math.abs(secs));
      const d = Math.floor(s / 86400);
      s -= d * 86400;
      const h = Math.floor(s / 3600);
      s -= h * 3600;
      const m = Math.floor(s / 60);
      s -= m * 60;
      const parts: string[] = [];
      if (d) parts.push(`${d}d`);
      if (h) parts.push(`${h}h`);
      if (m) parts.push(`${m}m`);
      if (s || !parts.length) parts.push(`${s}s`);
      print(paneId, neg + parts.join(" "));
      return true;
    }
    if (head === "bpm") {
      const [bS, sS] = arg.split(/\s+/).filter(Boolean);
      const beats = parseFloat(bS ?? "");
      const secs = parseFloat(sS ?? "");
      if (!beats || beats <= 0 || !secs || secs <= 0) {
        print(paneId, t("term.usageBpm", { n: "bpm <beats> <secs>" }));
        return true;
      }
      const bpm = (60 * beats) / secs;
      print(paneId, `${bpm.toFixed(1)} bpm (${(60000 / bpm).toFixed(0)}ms/beat)`);
      return true;
    }
    if (head === "stardate") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageStardate", { n: "stardate [date]" }));
        return true;
      }
      const ref = Date.UTC(2364, 0, 1) / 864e5;
      const sd = 41000 + ((d.getTime() / 864e5 - ref) / 365.25) * 1000;
      print(paneId, sd.toFixed(1));
      return true;
    }
    if (head === "haversine") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (nums.length !== 4 || nums.some((x) => Number.isNaN(x)) || Math.abs(nums[0]) > 90 || Math.abs(nums[2]) > 90 || Math.abs(nums[1]) > 180 || Math.abs(nums[3]) > 180) {
        print(paneId, t("term.usageHaversine", { n: "haversine <la1> <lo1> <la2> <lo2>" }));
        return true;
      }
      const rad = (d: number) => (d * Math.PI) / 180;
      const dLa = rad(nums[2] - nums[0]);
      const dLo = rad(nums[3] - nums[1]);
      const a = Math.sin(dLa / 2) ** 2 + Math.cos(rad(nums[0])) * Math.cos(rad(nums[2])) * Math.sin(dLo / 2) ** 2;
      const km = 2 * 6371.0088 * Math.asin(Math.sqrt(a));
      print(paneId, `${km.toFixed(2)} km (${(km * 0.621371).toFixed(2)} mi)`);
      return true;
    }
    if (head === "bearing") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (nums.length !== 4 || nums.some((x) => Number.isNaN(x)) || Math.abs(nums[0]) > 90 || Math.abs(nums[2]) > 90 || Math.abs(nums[1]) > 180 || Math.abs(nums[3]) > 180) {
        print(paneId, t("term.usageBearing", { n: "bearing <la1> <lo1> <la2> <lo2>" }));
        return true;
      }
      const rad = (d: number) => (d * Math.PI) / 180;
      const y = Math.sin(rad(nums[3] - nums[1])) * Math.cos(rad(nums[2]));
      const x = Math.cos(rad(nums[0])) * Math.sin(rad(nums[2])) - Math.sin(rad(nums[0])) * Math.cos(rad(nums[2])) * Math.cos(rad(nums[3] - nums[1]));
      const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
      const winds = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
      print(paneId, `${deg.toFixed(1)}° ${winds[Math.round(deg / 22.5) % 16]}`);
      return true;
    }
    if (head === "julian") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageJulian", { n: "julian [date]" }));
        return true;
      }
      print(paneId, `${(d.getTime() / 864e5 + 2440587.5).toFixed(3)}`);
      return true;
    }
    if (head === "mjd") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageMjd", { n: "mjd [date]" }));
        return true;
      }
      print(paneId, `${(d.getTime() / 864e5 + 40587).toFixed(3)}`);
      return true;
    }
    if (head === "bacon") {
      if (!arg.trim()) {
        print(paneId, t("term.usageBacon", { n: "bacon <text>" }));
        return true;
      }
      const codes = ["aaaaa", "aaaab", "aaaba", "aaabb", "aabaa", "aabab", "aabba", "aabbb", "abaaa", "abaab", "ababa", "ababb", "abbaa", "abbab", "abbba", "abbbb", "baaaa", "baaab", "baaba", "baabb", "babaa", "babab", "babba", "babbb", "bbaaa", "bbaab"];
      const out = arg.toLowerCase().split(/(\s+)/).map((tok) => {
        if (/^\s+$/.test(tok) || tok === "") return "/";
        return [...tok].map((c) => {
          const i = c.charCodeAt(0) - 97;
          return i >= 0 && i < 26 ? codes[i] : null;
        }).filter(Boolean).join(" ");
      }).join(" ");
      print(paneId, out.replace(/( \/ ?)+/g, " / ").trim());
      return true;
    }
    if (head === "unbacon") {
      const q = arg.toLowerCase().replace(/0/g, "a").replace(/1/g, "b").trim();
      if (!q || !/^[ab\s/]+$/.test(q)) {
        print(paneId, t("term.usageUnbacon", { n: "unbacon <code>" }));
        return true;
      }
      const codes = ["aaaaa", "aaaab", "aaaba", "aaabb", "aabaa", "aabab", "aabba", "aabbb", "abaaa", "abaab", "ababa", "ababb", "abbaa", "abbab", "abbba", "abbbb", "baaaa", "baaab", "baaba", "baabb", "babaa", "babab", "babba", "babbb", "bbaaa", "bbaab"];
      const words = q.split(/\s*\/\s*/);
      const out: string[] = [];
      for (const w of words) {
        let word = "";
        for (const g of w.split(/\s+/).filter(Boolean)) {
          const i = codes.indexOf(g);
          if (i < 0 || g.length !== 5) {
            print(paneId, t("term.usageUnbacon", { n: "unbacon <code>" }));
            return true;
          }
          word += String.fromCharCode(97 + i);
        }
        out.push(word);
      }
      print(paneId, out.join(" "));
      return true;
    }
    if (head === "fnv") {
      if (!arg) {
        print(paneId, t("term.usageFnv", { n: "fnv <text>" }));
        return true;
      }
      let h = 0x811c9dc5;
      for (const b of new TextEncoder().encode(arg)) {
        h ^= b;
        h = Math.imul(h, 0x01000193);
      }
      print(paneId, (h >>> 0).toString(16).padStart(8, "0"));
      return true;
    }
    if (head === "djb2") {
      if (!arg) {
        print(paneId, t("term.usageDjb2", { n: "djb2 <text>" }));
        return true;
      }
      let h = 5381;
      for (const b of new TextEncoder().encode(arg)) h = (Math.imul(h, 33) + b) | 0;
      print(paneId, (h >>> 0).toString(16).padStart(8, "0"));
      return true;
    }
    if (head === "serial") {
      const groups = Math.min(8, Math.max(1, parseInt(arg.trim(), 10) || 3));
      const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const rnd = new Uint8Array(groups * 4 * 2);
      crypto.getRandomValues(rnd);
      const parts: string[] = [];
      let i = 0;
      for (let g = 0; g < groups; g++) {
        let s = "";
        while (s.length < 4) {
          if (rnd[i] < 32 * 7) s += alpha[rnd[i] % 32];
          i++;
          if (i >= rnd.length) {
            const extra = new Uint8Array(16);
            crypto.getRandomValues(extra);
            for (const x of extra) { if (s.length < 4 && x < 32 * 7) s += alpha[x % 32]; }
            break;
          }
        }
        parts.push(s);
      }
      print(paneId, parts.join("-"));
      return true;
    }
    if (head === "pace") {
      const [kS, mS] = arg.split(/\s+/).filter(Boolean);
      const km = parseFloat(kS ?? "");
      const mins = parseFloat(mS ?? "");
      if (!km || km <= 0 || !mins || mins <= 0) {
        print(paneId, t("term.usagePace", { n: "pace <km> <mins>" }));
        return true;
      }
      const perKm = mins / km;
      const mm = Math.floor(perKm);
      const ss = Math.round((perKm - mm) * 60);
      print(paneId, `${mm}:${String(ss).padStart(2, "0")} /km (${(60 / perKm).toFixed(1)} km/h)`);
      return true;
    }
    if (head === "change") {
      const [pS, gS] = arg.split(/\s+/).filter(Boolean);
      const price = parseFloat(pS ?? "");
      const paid = parseFloat(gS ?? "");
      if (Number.isNaN(price) || Number.isNaN(paid)) {
        print(paneId, t("term.usageChange", { n: "change <price> <paid>" }));
        return true;
      }
      let rest = Math.round((paid - price) * 100);
      if (rest < 0) {
        print(paneId, `short by ${(-rest / 100).toFixed(2)}`);
        return true;
      }
      if (rest === 0) {
        print(paneId, "exact");
        return true;
      }
      const denoms: Array<[number, string]> = [[10000, "$100"], [5000, "$50"], [2000, "$20"], [1000, "$10"], [500, "$5"], [100, "$1"], [25, "25c"], [10, "10c"], [5, "5c"], [1, "1c"]];
      const parts: string[] = [];
      for (const [v, name] of denoms) {
        const n = Math.floor(rest / v);
        if (n) { parts.push(`${n}x ${name}`); rest -= n * v; }
      }
      print(paneId, `${(Math.round((paid - price) * 100) / 100).toFixed(2)}: ${parts.join(", ")}`);
      return true;
    }
    if (head === "scrabble") {
      const w = arg.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (!w) {
        print(paneId, t("term.usageScrabble", { n: "scrabble <word>" }));
        return true;
      }
      const vals: Record<string, number> = { a: 1, e: 1, i: 1, o: 1, u: 1, l: 1, n: 1, s: 1, t: 1, r: 1, d: 2, g: 2, b: 3, c: 3, m: 3, p: 3, f: 4, h: 4, v: 4, w: 4, y: 4, k: 5, j: 8, x: 8, q: 10, z: 10 };
      const base = [...w].reduce((a, c) => a + (vals[c] ?? 0), 0);
      print(paneId, w.length >= 7 ? `${base + 50} (base ${base} + 50 bingo)` : `${base}`);
      return true;
    }
    if (head === "water") {
      const kg = parseFloat(arg.trim());
      if (!kg || kg <= 0 || kg > 1000) {
        print(paneId, t("term.usageWater", { n: "water <kg>" }));
        return true;
      }
      const liters = (kg * 35) / 1000;
      print(paneId, `${liters.toFixed(2)} L (~${Math.round(liters * 4)} glasses)`);
      return true;
    }
    if (head === "bedtime") {
      const [bedS, wakeS] = arg.split(/\s+/).filter(Boolean);
      const parse = (s: string): number | null => {
        const m = (s ?? "").match(/^(\d{1,2}):(\d{2})$/);
        if (!m) return null;
        const h = parseInt(m[1], 10);
        const mi = parseInt(m[2], 10);
        if (h > 23 || mi > 59) return null;
        return h * 60 + mi;
      };
      const bed = parse(bedS ?? "");
      const wake = parse(wakeS ?? "");
      if (bed === null || wake === null) {
        print(paneId, t("term.usageBedtime", { n: "bedtime <bed> <wake>" }));
        return true;
      }
      let mins = wake - bed;
      if (mins <= 0) mins += 24 * 60;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      print(paneId, `${h}h ${m}m (${(mins / 90).toFixed(1)} cycles)`);
      return true;
    }
    if (head === "oven") {
      const q = arg.trim().replace(/\s+/g, "").toUpperCase();
      const m = q.match(/^(\d+(?:\.\d+)?)([FC])$/);
      if (!m) {
        print(paneId, t("term.usageOven", { n: "oven <temp>" }));
        return true;
      }
      const v = parseFloat(m[1]);
      const c = m[2] === "C" ? v : ((v - 32) * 5) / 9;
      const f = m[2] === "F" ? v : (v * 9) / 5 + 32;
      const gas = Math.round((f - 250) / 25);
      print(paneId, `${Math.round(f)}°F = ${Math.round(c)}°C (gas ${gas < 1 ? "<1" : gas})`);
      return true;
    }
    if (head === "spooner") {
      const [w1, w2] = arg.split(/\s+/).filter(Boolean);
      if (!w1 || !w2) {
        print(paneId, t("term.usageSpooner", { n: "spooner <w1> <w2>" }));
        return true;
      }
      const split = (w: string): [string, string] => {
        const m = w.match(/^([^aeiouAEIOU]*qu|[^aeiouAEIOU]*)(.*)$/);
        return [m?.[1] ?? "", m?.[2] ?? w];
      };
      const [c1, r1] = split(w1);
      const [c2, r2] = split(w2);
      if (!c1 || !c2 || !r1 || !r2) {
        print(paneId, `${w1} ${w2} (needs leading consonants)`);
        return true;
      }
      const fix = (s: string, ref: string) => (/^[A-Z]/.test(ref) ? s.charAt(0).toUpperCase() + s.slice(1) : s.charAt(0).toLowerCase() + s.slice(1));
      print(paneId, `${fix(c2 + r1, w1)} ${fix(c1 + r2, w2)}`);
      return true;
    }
    if (head === "affine") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(parts[0] ?? "", 10);
      const b = parseInt(parts[1] ?? "", 10);
      const text = parts.slice(2).join(" ");
      const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
      if (Number.isNaN(a) || Number.isNaN(b) || !text || g(Math.abs(a), 26) !== 1) {
        print(paneId, t("term.usageAffine", { n: "affine <a> <b> <text>" }));
        return true;
      }
      print(paneId, text.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= "Z" ? 65 : 97;
        return String.fromCharCode((((a * (c.charCodeAt(0) - base) + b) % 26) + 26) % 26 + base);
      }));
      return true;
    }
    if (head === "ordinal") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 100) {
        print(paneId, t("term.usageOrdinal", { n: "ordinal <n>" }));
        return true;
      }
      const words: Record<number, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth", 7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth", 13: "thirteenth", 14: "fourteenth", 15: "fifteenth", 16: "sixteenth", 17: "seventeenth", 18: "eighteenth", 19: "nineteenth", 20: "twentieth", 30: "thirtieth", 40: "fortieth", 50: "fiftieth", 60: "sixtieth", 70: "seventieth", 80: "eightieth", 90: "ninetieth" };
      const tens: Record<number, string> = { 2: "twenty", 3: "thirty", 4: "forty", 5: "fifty", 6: "sixty", 7: "seventy", 8: "eighty", 9: "ninety" };
      const suf = n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
      let word: string;
      if (words[n]) word = words[n];
      else if (n % 10 === 0) word = `${tens[n / 10]}ieth`.replace("yieth", "ieth");
      else word = `${tens[Math.floor(n / 10)]}-${words[n % 10]}`;
      print(paneId, `${n}${suf} (${word})`);
      return true;
    }
    if (head === "unroman") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!q || !/^(?=[MDCLXVI])M{0,3}(C[MD]|D?C{0,3})(X[CL]|L?X{0,3})(I[XV]|V?I{0,3})$/.test(q)) {
        print(paneId, t("term.usageUnroman", { n: "unroman <numeral>" }));
        return true;
      }
      const vals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let total = 0;
      for (let i = 0; i < q.length; i++) {
        const v = vals[q[i]];
        total += v < (vals[q[i + 1]] ?? 0) ? -v : v;
      }
      print(paneId, `${total}`);
      return true;
    }
    if (head === "payday") {
      const [yS, mS] = arg.split(/\s+/).filter(Boolean);
      const y = parseInt(yS ?? "", 10);
      const mo = parseInt(mS ?? "", 10);
      if (!y || !mo || y < 1 || y > 9999 || mo < 1 || mo > 12) {
        print(paneId, t("term.usagePayday", { n: "payday <year> <mon>" }));
        return true;
      }
      const d = new Date(y, mo, 0);
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]})`);
      return true;
    }
    if (head === "lotto") {
      const lines = Math.min(10, Math.max(1, parseInt(arg.trim(), 10) || 1));
      const rnd = new Uint32Array(lines * 6 * 2);
      crypto.getRandomValues(rnd);
      const out: string[] = [];
      let i = 0;
      while (out.length < lines) {
        const set = new Set<number>();
        while (set.size < 6 && i < rnd.length) set.add((rnd[i++] % 49) + 1);
        while (set.size < 6) {
          const extra = new Uint32Array(6);
          crypto.getRandomValues(extra);
          for (const x of extra) set.add((x % 49) + 1);
        }
        out.push([...set].sort((a, b) => a - b).map((x) => String(x).padStart(2, " ")).join(" "));
      }
      print(paneId, ...out);
      return true;
    }
    if (head === "transpose") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      const n = parseInt(parts[0] ?? "", 10);
      const noteS = (parts[1] ?? "").toUpperCase();
      const m = noteS.match(/^([A-G])([#B]?)(-?\d+)$/);
      if (Number.isNaN(n) || !m) {
        print(paneId, t("term.usageTranspose", { n: "transpose <n> <note>" }));
        return true;
      }
      const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const midi = 12 * (parseInt(m[3], 10) + 1) + base[m[1]] + (m[2] === "#" ? 1 : m[2] === "B" ? -1 : 0) + n;
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      const note = `${names[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
      print(paneId, `${note} (${(440 * 2 ** ((midi - 69) / 12)).toFixed(2)} Hz)`);
      return true;
    }
    if (head === "num2words") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 999999999999) {
        print(paneId, t("term.usageNum2words", { n: "num2words <n>" }));
        return true;
      }
      const ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
      const tenW = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
      const three = (x: number): string => {
        const parts: string[] = [];
        if (x >= 100) { parts.push(`${ones[Math.floor(x / 100)]} hundred`); x %= 100; }
        if (x >= 20) { parts.push(x % 10 === 0 ? tenW[Math.floor(x / 10)] : `${tenW[Math.floor(x / 10)]}-${ones[x % 10]}`); }
        else if (x > 0 || !parts.length) parts.push(ones[x]);
        return parts.join(" ");
      };
      if (n < 20) {
        print(paneId, ones[n]);
        return true;
      }
      const chunks: string[] = [];
      const scales = ["", " thousand", " million", " billion"];
      let rest = n;
      let si = 0;
      while (rest > 0) {
        const c = rest % 1000;
        if (c) chunks.unshift(three(c) + scales[si]);
        rest = Math.floor(rest / 1000);
        si++;
      }
      print(paneId, chunks.join(" "));
      return true;
    }
    if (head === "base36") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
        print(paneId, t("term.usageBase36", { n: "base36 <n>" }));
        return true;
      }
      print(paneId, n.toString(36));
      return true;
    }
    if (head === "au") {
      const km = parseFloat(arg.trim());
      if (!km || km <= 0) {
        print(paneId, t("term.usageAu", { n: "au <km>" }));
        return true;
      }
      print(paneId, `${(km / 149597870.7).toFixed(5)} AU (${(km / 1e6).toFixed(2)}M km)`);
      return true;
    }
    if (head === "lightyear") {
      const km = parseFloat(arg.trim());
      if (!km || km <= 0) {
        print(paneId, t("term.usageLightyear", { n: "lightyear <km>" }));
        return true;
      }
      const ly = km / 9.4607304725808e12;
      print(paneId, `${ly.toExponential(3)} ly (${(ly * 63241.077).toFixed(2)} AU)`);
      return true;
    }
    if (head === "parsec") {
      const ly = parseFloat(arg.trim());
      if (!ly || ly <= 0) {
        print(paneId, t("term.usageParsec", { n: "parsec <ly>" }));
        return true;
      }
      print(paneId, `${(ly / 3.26156).toFixed(4)} pc`);
      return true;
    }
    if (head === "onerepmax") {
      const [wS, rS] = arg.split(/\s+/).filter(Boolean);
      const w = parseFloat(wS ?? "");
      const reps = parseInt(rS ?? "", 10);
      if (!w || w <= 0 || !reps || reps < 1 || reps > 30) {
        print(paneId, t("term.usageOnerepmax", { n: "onerepmax <w> <reps>" }));
        return true;
      }
      print(paneId, `${(w * (1 + reps / 30)).toFixed(1)} (Epley, ${reps} reps @ ${w})`);
      return true;
    }
    if (head === "ffmi") {
      const [kgS, cmS, bfS] = arg.split(/\s+/).filter(Boolean);
      const kg = parseFloat(kgS ?? "");
      const cm = parseFloat(cmS ?? "");
      const bf = parseFloat(bfS ?? "");
      if (!kg || !cm || Number.isNaN(bf) || kg <= 0 || cm <= 0 || bf < 0 || bf >= 100) {
        print(paneId, t("term.usageFfmi", { n: "ffmi <kg> <cm> <bf%>" }));
        return true;
      }
      const h = cm / 100;
      const lean = kg * (1 - bf / 100);
      const raw = lean / (h * h);
      print(paneId, `${raw.toFixed(1)} (normalized ${(raw + 6.1 * (1.8 - h)).toFixed(1)})`);
      return true;
    }
    if (head === "uuid6") {
      const count = Math.min(20, Math.max(1, parseInt(arg.trim(), 10) || 1));
      const out: string[] = [];
      for (let i = 0; i < count; i++) {
        const ms = BigInt(Date.now() + i);
        const rand = new Uint8Array(10);
        crypto.getRandomValues(rand);
        let r = BigInt(0);
        for (const x of rand) r = (r << BigInt(8)) | BigInt(x);
        const time48 = ((ms & BigInt(0xffffffffffff)) << BigInt(12)) | BigInt(rand[0] & 0x0f);
        const b = new Uint8Array(16);
        const w = (v: bigint, len: number, off: number) => {
          for (let k = 0; k < len; k++) b[off + len - 1 - k] = Number((v >> BigInt(8 * k)) & BigInt(0xff));
        };
        w(time48 >> BigInt(12), 6, 0);
        b[6] = 0x60 | Number(time48 & BigInt(0x0f));
        const node = r & (BigInt(1) << BigInt(62)) - BigInt(1);
        b[8] = 0x80 | Number((node >> BigInt(56)) & BigInt(0x3f));
        w(node & (BigInt(1) << BigInt(56)) - BigInt(1), 7, 9);
        const hx = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
        out.push(`${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`);
      }
      print(paneId, ...out);
      return true;
    }
    if (head === "flip") {
      if (!arg) {
        print(paneId, t("term.usageFlip", { n: "flip <text>" }));
        return true;
      }
      const map: Record<string, string> = { a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u", o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z", A: "∀", B: "𐐒", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "⅁", H: "H", I: "I", J: "ſ", K: "ʞ", L: "˥", M: "W", N: "N", O: "O", P: "Ԁ", Q: "Q", R: "ᴚ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z", "0": "0", "1": "Ɩ", "2": "ᄅ", "3": "Ɛ", "4": "ㄣ", "5": "ϛ", "6": "9", "7": "ㄥ", "8": "8", "9": "6", ".": "˙", ",": "'", "'": ",", '"': "„", "!": "¡", "?": "¿", "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "_": "‾", "&": "⅋" };
      print(paneId, [...arg].reverse().map((c) => map[c] ?? (map[c.toLowerCase()] ?? c)).join(""));
      return true;
    }
    if (head === "beaufort") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "");
      const text = parts.slice(1).join(" ");
      if (!key || !text) {
        print(paneId, t("term.usageBeaufort", { n: "beaufort <key> <text>" }));
        return true;
      }
      let ki = 0;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        const k = key.charCodeAt(ki++ % key.length) - 65;
        return String.fromCharCode(((k - (ch.charCodeAt(0) - base) + 26) % 26) + base);
      }));
      return true;
    }
    if (head === "heron") {
      const [aS, bS, cS] = arg.split(/\s+/).filter(Boolean);
      const nums = [aS, bS, cS].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => Number.isNaN(x) || x <= 0) || nums[0] + nums[1] <= nums[2] || nums[0] + nums[2] <= nums[1] || nums[1] + nums[2] <= nums[0]) {
        print(paneId, t("term.usageHeron", { n: "heron <a> <b> <c>" }));
        return true;
      }
      const s = (nums[0] + nums[1] + nums[2]) / 2;
      print(paneId, `${Math.sqrt(s * (s - nums[0]) * (s - nums[1]) * (s - nums[2])).toFixed(3)} (perimeter ${(s * 2).toFixed(2)})`);
      return true;
    }
    if (head === "circle") {
      const r = parseFloat(arg.trim());
      if (!r || r <= 0) {
        print(paneId, t("term.usageCircle", { n: "circle <r>" }));
        return true;
      }
      print(paneId, `area ${(Math.PI * r * r).toFixed(3)}  circumference ${(2 * Math.PI * r).toFixed(3)}`);
      return true;
    }
    if (head === "advent") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageAdvent", { n: "advent <year>" }));
        return true;
      }
      const d = new Date(y, 10, 27);
      while (d.getDay() !== 0) d.setDate(d.getDate() + 1);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Sunday)`);
      return true;
    }
    if (head === "pentecost") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1583 || y > 9999) {
        print(paneId, t("term.usagePentecost", { n: "pentecost <year>" }));
        return true;
      }
      const a = y % 19;
      const b = Math.floor(y / 100);
      const c = y % 100;
      const dd = Math.floor(b / 4);
      const e = b % 4;
      const f = Math.floor((b + 8) / 25);
      const g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - dd - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const m451 = Math.floor((a + 11 * h + 22 * l) / 451);
      const mo = Math.floor((h + l - 7 * m451 + 114) / 31);
      const day = ((h + l - 7 * m451 + 114) % 31) + 1;
      const d = new Date(y, mo - 1, day + 49);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Sunday)`);
      return true;
    }
    if (head === "cups2g") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const cups = parseFloat(parts[0] ?? "");
      const ing = (parts.slice(1).join("") || "water").toLowerCase();
      const table: Record<string, number> = { water: 236, milk: 244, flour: 125, sugar: 200, brownsugar: 220, butter: 227, oil: 218, honey: 340, rice: 185, oats: 90, cocoa: 100, salt: 273 };
      if (!cups || cups <= 0 || table[ing] === undefined) {
        print(paneId, t("term.usageCups2g", { n: "cups2g <cups> <ing>" }));
        return true;
      }
      print(paneId, `${(cups * table[ing]).toFixed(1)} g (${cups} cup ${ing})`);
      return true;
    }
    if (head === "tdee") {
      const [bS, lS] = arg.split(/\s+/).filter(Boolean);
      const bmr = parseFloat(bS ?? "");
      const lv = (lS ?? "").toLowerCase();
      const mult: Record<string, number> = { "1": 1.2, sedentary: 1.2, "2": 1.375, light: 1.375, "3": 1.55, moderate: 1.55, "4": 1.725, active: 1.725, "5": 1.9, extra: 1.9 };
      if (!bmr || bmr <= 0 || mult[lv] === undefined) {
        print(paneId, t("term.usageTdee", { n: "tdee <bmr> <level>" }));
        return true;
      }
      print(paneId, `${Math.round(bmr * mult[lv])} kcal/day`);
      return true;
    }
    if (head === "service") {
      const q = arg.trim().toLowerCase();
      if (!q) {
        print(paneId, t("term.usageService", { n: "service <port|name>" }));
        return true;
      }
      const table: Array<[number, string]> = [[20, "ftp-data"], [21, "ftp"], [22, "ssh"], [23, "telnet"], [25, "smtp"], [53, "dns"], [67, "dhcp-server"], [68, "dhcp-client"], [69, "tftp"], [80, "http"], [110, "pop3"], [119, "nntp"], [123, "ntp"], [143, "imap"], [161, "snmp"], [194, "irc"], [443, "https"], [445, "smb"], [465, "smtps"], [587, "submission"], [636, "ldaps"], [993, "imaps"], [995, "pop3s"], [1433, "mssql"], [1521, "oracle"], [3306, "mysql"], [3389, "rdp"], [5432, "postgres"], [5672, "rabbitmq"], [5900, "vnc"], [6379, "redis"], [8080, "http-alt"], [27017, "mongo"]];
      if (/^\d+$/.test(q)) {
        const hit = table.find(([p]) => p === parseInt(q, 10));
        print(paneId, hit ? `${hit[0]} = ${hit[1]}` : `port ${q} not in table`);
      } else {
        const hit = table.find(([, s]) => s === q);
        print(paneId, hit ? `${hit[1]} = ${hit[0]}` : `service "${arg.trim()}" not in table`);
      }
      return true;
    }
    if (head === "mime") {
      const ext = arg.trim().toLowerCase().replace(/^\./, "");
      const table: Record<string, string> = { html: "text/html", css: "text/css", js: "text/javascript", json: "application/json", xml: "application/xml", txt: "text/plain", csv: "text/csv", md: "text/markdown", yaml: "application/yaml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp", ico: "image/x-icon", pdf: "application/pdf", zip: "application/zip", gz: "application/gzip", tar: "application/x-tar", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm", ttf: "font/ttf", woff: "font/woff", woff2: "font/woff2", otf: "font/otf", wasm: "application/wasm", ics: "text/calendar" };
      if (!ext || table[ext] === undefined) {
        print(paneId, t("term.usageMime", { n: "mime <ext>" }));
        return true;
      }
      print(paneId, table[ext]);
      return true;
    }
    if (head === "httpstatus") {
      const code = parseInt(arg.trim(), 10);
      const table: Record<number, string> = { 100: "Continue", 101: "Switching Protocols", 200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 206: "Partial Content", 301: "Moved Permanently", 302: "Found", 303: "See Other", 304: "Not Modified", 307: "Temporary Redirect", 308: "Permanent Redirect", 400: "Bad Request", 401: "Unauthorized", 402: "Payment Required", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 408: "Request Timeout", 409: "Conflict", 410: "Gone", 412: "Precondition Failed", 413: "Content Too Large", 415: "Unsupported Media Type", 418: "I'm a teapot", 422: "Unprocessable Content", 425: "Too Early", 429: "Too Many Requests", 451: "Unavailable For Legal Reasons", 500: "Internal Server Error", 501: "Not Implemented", 502: "Bad Gateway", 503: "Service Unavailable", 504: "Gateway Timeout" };
      if (!code || table[code] === undefined) {
        print(paneId, t("term.usageHttpstatus", { n: "httpstatus <code>" }));
        return true;
      }
      print(paneId, `${code} ${table[code]}`);
      return true;
    }
    if (head === "collatz") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e12) {
        print(paneId, t("term.usageCollatz", { n: "collatz <n>" }));
        return true;
      }
      let x = n;
      let steps = 0;
      let peak = n;
      while (x !== 1 && steps < 100000) {
        x = x % 2 === 0 ? x / 2 : 3 * x + 1;
        if (x > peak) peak = x;
        steps++;
        if (!Number.isSafeInteger(x)) break;
      }
      print(paneId, `${n} → ${steps} steps, peak ${peak}`);
      return true;
    }
    if (head === "season") {
      const [mS, dS, hS] = arg.split(/\s+/).filter(Boolean);
      const mo = parseInt(mS ?? "", 10);
      const day = parseInt(dS ?? "", 10);
      const south = (hS ?? "n").toLowerCase().startsWith("s");
      if (!mo || !day || mo < 1 || mo > 12 || day < 1 || day > 31) {
        print(paneId, t("term.usageSeason", { n: "season <mon> <day> [s]" }));
        return true;
      }
      const md = mo * 100 + Math.min(day, 31);
      const north = md >= 301 && md <= 531 ? "Spring" : md <= 831 ? "Summer" : md <= 1130 ? "Autumn" : "Winter";
      const map: Record<string, string> = { Spring: "Autumn", Summer: "Winter", Autumn: "Spring", Winter: "Summer" };
      print(paneId, south ? map[north] : north);
      return true;
    }
    if (head === "horoscope") {
      const sign = arg.trim().toLowerCase();
      const signs = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
      if (!signs.includes(sign)) {
        print(paneId, t("term.usageHoroscope", { n: "horoscope <sign>" }));
        return true;
      }
      const lines = ["A small kindness returns to you threefold.", "Trust the slow solution today.", "Say yes to the unexpected invitation.", "Finish one old task before starting anything new.", "Someone quotes you — make it worth quoting.", "A number you keep seeing is a nudge, not a rule.", "Take the longer walk; the idea is waiting there.", "Lunch tastes better shared — invite someone.", "Back up the thing you would hate to lose.", "Ask the obvious question; others need it too.", "Declutter one drawer, feel oddly powerful.", "Send the message you keep drafting."];
      const rnd = new Uint8Array(2);
      crypto.getRandomValues(rnd);
      const glyphs: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
      print(paneId, `${glyphs[sign]} ${sign[0].toUpperCase() + sign.slice(1)} — ${lines[rnd[0] % lines.length]} Lucky: ${((rnd[1] % 99) + 1)}.`);
      return true;
    }
    if (head === "ph") {
      const c = parseFloat(arg.trim());
      if (!(c > 0) || c > 10) {
        print(paneId, t("term.usagePh", { n: "ph <molarity>" }));
        return true;
      }
      const v = -Math.log10(c);
      print(paneId, `${v.toFixed(2)} (${v < 6.95 ? "acidic" : v > 7.05 ? "alkaline" : "neutral"})`);
      return true;
    }
    if (head === "decibel") {
      const r = parseFloat(arg.trim());
      if (!(r > 0)) {
        print(paneId, t("term.usageDecibel", { n: "decibel <ratio>" }));
        return true;
      }
      print(paneId, `${(10 * Math.log10(r)).toFixed(2)} dB`);
      return true;
    }
    if (head === "abundant") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageAbundant", { n: "abundant <n>" }));
        return true;
      }
      let sum = n > 1 ? 1 : 0;
      for (let i = 2; i * i <= n; i++) {
        if (n % i === 0) {
          sum += i;
          const j = n / i;
          if (j !== i) sum += j;
        }
      }
      print(paneId, sum === n ? `${n} is perfect` : sum > n ? `${n} is abundant (+${sum - n})` : `${n} is deficient (-${n - sum})`);
      return true;
    }
    if (head === "harshad") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1) {
        print(paneId, t("term.usageHarshad", { n: "harshad <n>" }));
        return true;
      }
      const s = [...String(n)].reduce((a, c) => a + parseInt(c, 10), 0);
      print(paneId, n % s === 0 ? `${n} is harshad (digit sum ${s})` : `${n} is not harshad (digit sum ${s})`);
      return true;
    }
    if (head === "brew") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const g = parseFloat(parts[0] ?? "");
      const ratio = parts[1] === undefined ? 15 : parseFloat(parts[1]);
      if (!g || g <= 0 || !ratio || ratio <= 0 || ratio > 100) {
        print(paneId, t("term.usageBrew", { n: "brew <g> [ratio]" }));
        return true;
      }
      const water = g * ratio;
      print(paneId, `${g}g → ${Math.round(water)}ml water (~${(water / 236.6).toFixed(1)} cups), bloom ${Math.round(g * 2)}ml`);
      return true;
    }
    if (head === "sarcasm") {
      if (!arg) {
        print(paneId, t("term.usageSarcasm", { n: "sarcasm <text>" }));
        return true;
      }
      let up = false;
      print(paneId, arg.replace(/[a-zA-Z]/g, (c) => {
        up = !up;
        return up ? c.toUpperCase() : c.toLowerCase();
      }));
      return true;
    }
    if (head === "vaporwave") {
      if (!arg) {
        print(paneId, t("term.usageVaporwave", { n: "vaporwave <text>" }));
        return true;
      }
      print(paneId, arg.split("").map((c) => {
        if (c === " ") return "　";
        const n = c.charCodeAt(0);
        return n >= 33 && n <= 126 ? String.fromCharCode(n + 0xfee0) : c;
      }).join(""));
      return true;
    }
    if (head === "catalan") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 30) {
        print(paneId, t("term.usageCatalan", { n: "catalan <n>" }));
        return true;
      }
      let binom = 1;
      for (let i = 0; i < n; i++) binom = (binom * (2 * n - i)) / (i + 1);
      print(paneId, `${Math.round(binom / (n + 1))}`);
      return true;
    }
    if (head === "triangular") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 1e9) {
        print(paneId, t("term.usageTriangular", { n: "triangular <n>" }));
        return true;
      }
      print(paneId, `${(n * (n + 1)) / 2}`);
      return true;
    }
    if (head === "twinprime") {
      let n = parseInt(arg.trim(), 10);
      if (!n && n !== 0) {
        print(paneId, t("term.usageTwinprime", { n: "twinprime <n>" }));
        return true;
      }
      if (n < 3) n = 3;
      if (n > 1e9) {
        print(paneId, t("term.usageTwinprime", { n: "twinprime <n>" }));
        return true;
      }
      const isPrime = (x: number) => {
        if (x < 2) return false;
        if (x % 2 === 0) return x === 2;
        for (let i = 3; i * i <= x; i += 2) if (x % i === 0) return false;
        return true;
      };
      let p = n % 2 === 0 ? n + 1 : n;
      if (p % 2 === 0) p++;
      let guard = 0;
      while (!(isPrime(p) && isPrime(p + 2))) {
        p += 2;
        if (++guard > 100000) {
          print(paneId, "no twin pair found nearby");
          return true;
        }
      }
      print(paneId, `${p}, ${p + 2}`);
      return true;
    }
    if (head === "sound") {
      const m = parseFloat(arg.trim());
      if (!m || m <= 0) {
        print(paneId, t("term.usageSound", { n: "sound <m>" }));
        return true;
      }
      const ms = (m / 343) * 1000;
      print(paneId, ms >= 10000 ? `${(ms / 1000).toFixed(1)}s for ${m}m` : `${ms.toFixed(1)}ms for ${m}m`);
      return true;
    }
    if (head === "lightdist") {
      const s = parseFloat(arg.trim());
      if (!s || s <= 0) {
        print(paneId, t("term.usageLightdist", { n: "lightdist <s>" }));
        return true;
      }
      const km = s * 299792.458;
      print(paneId, km >= 1e9 ? `${(km / 1e9).toFixed(3)}B km (${(km / 149597870.7).toFixed(1)} AU)` : `${km.toFixed(km >= 1000 ? 1 : 3)} km`);
      return true;
    }
    if (head === "adler32") {
      if (!arg) {
        print(paneId, t("term.usageAdler32", { n: "adler32 <text>" }));
        return true;
      }
      let a = 1;
      let b = 0;
      for (const x of new TextEncoder().encode(arg)) {
        a = (a + x) % 65521;
        b = (b + a) % 65521;
      }
      print(paneId, ((b << 16) | a).toString(16).padStart(8, "0"));
      return true;
    }
    if (head === "bingo") {
      const rnd = new Uint8Array(1);
      crypto.getRandomValues(rnd);
      const n = (rnd[0] % 75) + 1;
      const letter = n <= 15 ? "B" : n <= 30 ? "G" : n <= 45 ? "I" : n <= 60 ? "N" : "O";
      print(paneId, `${letter}${n}`);
      return true;
    }
    if (head === "scale") {
      const parts = arg.trim().split(/\s+/).filter(Boolean);
      const rootS = (parts[0] ?? "").toUpperCase();
      const type = (parts[1] ?? "major").toLowerCase();
      const m = rootS.match(/^([A-G])([#B]?)$/);
      const shapes: Record<string, number[]> = { major: [0, 2, 4, 5, 7, 9, 11, 12], minor: [0, 2, 3, 5, 7, 8, 10, 12], pentamaj: [0, 2, 4, 7, 9, 12], pentmin: [0, 3, 5, 7, 10, 12], blues: [0, 3, 5, 6, 7, 10, 12], dorian: [0, 2, 3, 5, 7, 9, 10, 12] };
      const canon: Record<string, string> = { pentamaj: "major pentatonic", pentmin: "minor pentatonic" };
      const norm = type.replace(/-/g, "");
      const key = ["pentmaj", "majorpentatonic", "majpent", "penta"].includes(norm) ? "pentamaj" : ["pentmin", "minor pentatonic", "minorpentatonic", "minpent"].includes(norm) ? "pentmin" : norm;
      const shape = shapes[key];
      if (!m || !shape) {
        print(paneId, t("term.usageScale", { n: "scale <root> [type]" }));
        return true;
      }
      const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const root = (base[m[1]] + (m[2] === "#" ? 1 : m[2] === "B" ? -1 : 0) + 12) % 12;
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      const rootMidi = 60 + ((root - 0 + 12) % 12);
      const notes = shape.map((iv) => names[(root + iv) % 12]);
      const freqs = shape.map((iv) => (440 * 2 ** ((rootMidi + iv - 69) / 12)).toFixed(1));
      print(paneId, `${canon[key] ?? key}: ${notes.join(" ")}`);
      print(paneId, freqs.map((f) => `${f}Hz`).join(" "));
      return true;
    }
    if (head === "weekend") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageWeekend", { n: "weekend [date]" }));
        return true;
      }
      const left = (6 - d.getDay() + 7) % 7;
      if (d.getDay() === 0 || d.getDay() === 6) print(paneId, "It's the weekend!");
      else print(paneId, `${left} day${left === 1 ? "" : "s"} (Saturday)`);
      return true;
    }
    if (head === "unitprice") {
      const [pS, qS] = arg.split(/\s+/).filter(Boolean);
      const price = parseFloat(pS ?? "");
      const qty = parseFloat(qS ?? "");
      if (Number.isNaN(price) || !qty || qty <= 0) {
        print(paneId, t("term.usageUnitprice", { n: "unitprice <price> <qty>" }));
        return true;
      }
      print(paneId, `${(price / qty).toFixed(4)} each (${price} / ${qty})`);
      return true;
    }
    if (head === "bill") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const tax = parseFloat(parts[0] ?? "");
      const tip = parseFloat(parts[1] ?? "");
      const prices = parts.slice(2).map(Number);
      if (Number.isNaN(tax) || tax < 0 || Number.isNaN(tip) || tip < 0 || !prices.length || prices.some((x) => Number.isNaN(x) || x < 0)) {
        print(paneId, t("term.usageBill", { n: "bill <tax%> <tip%> <prices...>" }));
        return true;
      }
      const sub = prices.reduce((a, b) => a + b, 0);
      const taxV = (sub * tax) / 100;
      const tipV = (sub * tip) / 100;
      print(paneId, `sub ${sub.toFixed(2)} + tax ${taxV.toFixed(2)} + tip ${tipV.toFixed(2)} = ${(sub + taxV + tipV).toFixed(2)}`);
      return true;
    }
    if (head === "uv") {
      const i = parseFloat(arg.trim());
      if (Number.isNaN(i) || i < 0 || i > 20) {
        print(paneId, t("term.usageUv", { n: "uv <index>" }));
        return true;
      }
      const band = i < 3 ? "Low — no protection needed" : i < 6 ? "Moderate — shade at midday" : i < 8 ? "High — protection needed" : i < 11 ? "Very High — avoid midday sun" : "Extreme — stay indoors midday";
      print(paneId, `${i} (${band})`);
      return true;
    }
    if (head === "colorname") {
      let s = arg.trim().replace(/^#/, "");
      if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
      if (!/^[0-9a-fA-F]{6}$/.test(s)) {
        print(paneId, t("term.usageColorname", { n: "colorname <hex>" }));
        return true;
      }
      const table: Array<[string, string]> = [["black", "000000"], ["white", "ffffff"], ["red", "ff0000"], ["lime", "00ff00"], ["blue", "0000ff"], ["yellow", "ffff00"], ["cyan", "00ffff"], ["magenta", "ff00ff"], ["silver", "c0c0c0"], ["gray", "808080"], ["maroon", "800000"], ["olive", "808000"], ["green", "008000"], ["purple", "800080"], ["teal", "008080"], ["navy", "000080"], ["orange", "ffa500"], ["aliceblue", "f0f8ff"], ["coral", "ff7f50"], ["crimson", "dc143c"], ["khaki", "f0e68c"], ["lavender", "e6e6fa"], ["salmon", "fa8072"], ["tan", "d2b48c"], ["turquoise", "40e0d0"], ["violet", "ee82ee"], ["wheat", "f5deb3"], ["rebeccapurple", "663399"], ["tomato", "ff6347"], ["steelblue", "4682b4"], ["seagreen", "2e8b57"], ["sienna", "a0522d"], ["plum", "dda0dd"], ["peru", "cd853f"], ["orchid", "da70d6"], ["mintcream", "f5fffa"], ["indigo", "4b0082"], ["hotpink", "ff69b4"], ["gold", "ffd700"], ["chocolate", "d2691e"]];
      const rgb = [0, 2, 4].map((k) => parseInt(s.slice(k, k + 2), 16));
      let best = "";
      let bestD = Infinity;
      for (const [name, hex] of table) {
        const c = [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
        const d = Math.hypot(rgb[0] - c[0], rgb[1] - c[1], rgb[2] - c[2]);
        if (d < bestD) { bestD = d; best = name; }
      }
      print(paneId, `${best} (d=${bestD.toFixed(1)})`);
      return true;
    }
    if (head === "modinv") {
      const [aS, mS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const m = parseInt(mS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(m) || m < 2) {
        print(paneId, t("term.usageModinv", { n: "modinv <a> <m>" }));
        return true;
      }
      let [old, rem] = [((a % m) + m) % m, m];
      let [x0, x1] = [1, 0];
      while (rem !== 0) {
        const q = Math.floor(old / rem);
        [old, rem] = [rem, old - q * rem];
        [x0, x1] = [x1, x0 - q * x1];
      }
      if (old !== 1) {
        print(paneId, `no inverse (gcd=${old})`);
        return true;
      }
      print(paneId, `${((x0 % m) + m) % m}`);
      return true;
    }
    if (head === "totient") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageTotient", { n: "totient <n>" }));
        return true;
      }
      let result = n;
      let x = n;
      let d = 2;
      while (d * d <= x) {
        if (x % d === 0) {
          while (x % d === 0) x = Math.floor(x / d);
          result -= result / d;
        }
        d += d === 2 ? 1 : 2;
      }
      if (x > 1) result -= result / x;
      print(paneId, `phi(${n})=${Math.round(result)}`);
      return true;
    }
    if (head === "hashtag") {
      const words = arg.split(/[^A-Za-z0-9]+/).filter(Boolean);
      if (!words.length) {
        print(paneId, t("term.usageHashtag", { n: "hashtag <text>" }));
        return true;
      }
      print(paneId, `#${words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join("")}`);
      return true;
    }
    if (head === "maskmail") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const m = q.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
      if (!m) {
        print(paneId, t("term.usageMaskmail", { n: "maskmail <email>" }));
        return true;
      }
      print(paneId, `${m[1][0]}***@${m[2]}`);
      return true;
    }
    if (head === "birthstone") {
      const q = arg.trim().toLowerCase();
      const names: Record<string, number> = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
      const mo = /^\d+$/.test(q) ? parseInt(q, 10) : (names[q] ?? NaN);
      const stones = ["", "Garnet", "Amethyst", "Aquamarine", "Diamond", "Emerald", "Pearl", "Ruby", "Peridot", "Sapphire", "Opal", "Topaz", "Turquoise"];
      if (!mo || mo < 1 || mo > 12) {
        print(paneId, t("term.usageBirthstone", { n: "birthstone <mon>" }));
        return true;
      }
      print(paneId, stones[mo]);
      return true;
    }
    if (head === "windchill") {
      const [tS, vS] = arg.split(/\s+/).filter(Boolean);
      const temp = parseFloat(tS ?? "");
      const v = parseFloat(vS ?? "");
      if (Number.isNaN(temp) || Number.isNaN(v) || v < 0) {
        print(paneId, t("term.usageWindchill", { n: "windchill <F> <mph>" }));
        return true;
      }
      const wc = 35.74 + 0.6215 * temp - 35.75 * v ** 0.16 + 0.4275 * temp * v ** 0.16;
      print(paneId, temp > 50 || v < 3 ? `${wc.toFixed(1)}°F (outside valid range)` : `${wc.toFixed(1)}°F`);
      return true;
    }
    if (head === "heatindex") {
      const [tS, rS] = arg.split(/\s+/).filter(Boolean);
      const temp = parseFloat(tS ?? "");
      const rh = parseFloat(rS ?? "");
      if (Number.isNaN(temp) || Number.isNaN(rh) || rh < 0 || rh > 100) {
        print(paneId, t("term.usageHeatindex", { n: "heatindex <F> <rh%>" }));
        return true;
      }
      if (temp < 80) {
        print(paneId, `${temp.toFixed(1)}°F (no heat effect)`);
        return true;
      }
      let hi = -42.379 + 2.04901523 * temp + 10.14333127 * rh - 0.22475541 * temp * rh - 0.00683783 * temp * temp - 0.05481717 * rh * rh + 0.00122874 * temp * temp * rh + 0.00085282 * temp * rh * rh - 0.00000199 * temp * temp * rh * rh;
      if (rh < 13 && temp <= 112) hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(temp - 95)) / 17);
      else if (rh > 85 && temp <= 87) hi += ((rh - 85) / 10) * ((87 - temp) / 5);
      print(paneId, `${hi.toFixed(1)}°F`);
      return true;
    }
    if (head === "slots") {
      const syms = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"];
      const rnd = new Uint8Array(3);
      crypto.getRandomValues(rnd);
      const spin = [...rnd].map((x) => syms[x % syms.length]);
      print(paneId, spin[0] === spin[1] && spin[1] === spin[2] ? `${spin.join(" ")} — JACKPOT!` : spin.join(" "));
      return true;
    }
    if (head === "wilks") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const bw = parseFloat(parts[0] ?? "");
      const lift = parseFloat(parts[1] ?? "");
      const male = ((parts[2] ?? "m").toLowerCase().startsWith("m"));
      if (!bw || bw <= 0 || !lift || lift <= 0) {
        print(paneId, t("term.usageWilks", { n: "wilks <kg> <lift> [m|f]" }));
        return true;
      }
      const c = male ? [-216.0475144, 16.2606339, -0.002388645, -0.00113732, 0.00000701863, -0.00000001291] : [594.31747775582, -27.2384253642, 0.82112226871, -0.00930733913, 0.0000473158, -0.00000009054];
      const denom = c[0] + c[1] * bw + c[2] * bw ** 2 + c[3] * bw ** 3 + c[4] * bw ** 4 + c[5] * bw ** 5;
      print(paneId, `${(lift * (500 / denom)).toFixed(1)} points`);
      return true;
    }
    if (head === "rule72") {
      const r = parseFloat(arg.trim());
      if (!r || r <= 0 || r > 100) {
        print(paneId, t("term.usageRule72", { n: "rule72 <rate%>" }));
        return true;
      }
      print(paneId, `${(72 / r).toFixed(1)} years to double`);
      return true;
    }
    if (head === "cagr") {
      const [sS, eS, yS] = arg.split(/\s+/).filter(Boolean);
      const s = parseFloat(sS ?? "");
      const e = parseFloat(eS ?? "");
      const yrs = parseFloat(yS ?? "");
      if (!s || s <= 0 || !e || e <= 0 || !yrs || yrs <= 0) {
        print(paneId, t("term.usageCagr", { n: "cagr <start> <end> <yrs>" }));
        return true;
      }
      print(paneId, `${(((e / s) ** (1 / yrs) - 1) * 100).toFixed(2)}%`);
      return true;
    }
    if (head === "dec2hex") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || !Number.isSafeInteger(n)) {
        print(paneId, t("term.usageDec2hex", { n: "dec2hex <n>" }));
        return true;
      }
      print(paneId, n < 0 ? `-${(-n).toString(16)}` : n.toString(16));
      return true;
    }
    if (head === "hex2dec") {
      const q = arg.trim().toLowerCase().replace(/^0x/, "");
      if (!q || !/^[0-9a-f]{1,14}$/.test(q)) {
        print(paneId, t("term.usageHex2dec", { n: "hex2dec <hex>" }));
        return true;
      }
      print(paneId, `${parseInt(q, 16)}`);
      return true;
    }
    if (head === "gronsfeld") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = parts[0] ?? "";
      const text = parts.slice(1).join(" ");
      if (!/^[0-9]+$/.test(key) || !text) {
        print(paneId, t("term.usageGronsfeld", { n: "gronsfeld <digits> <text>" }));
        return true;
      }
      let ki = 0;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        const k = parseInt(key[ki++ % key.length], 10);
        return String.fromCharCode(((ch.charCodeAt(0) - base + k) % 26) + base);
      }));
      return true;
    }
    if (head === "amicable") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 2 || n > 1e7) {
        print(paneId, t("term.usageAmicable", { n: "amicable <n>" }));
        return true;
      }
      const aliquot = (x: number) => {
        let sum = 1;
        for (let i = 2; i * i <= x; i++) {
          if (x % i === 0) {
            sum += i;
            const j = x / i;
            if (j !== i) sum += j;
          }
        }
        return x === 1 ? 0 : sum;
      };
      const m = aliquot(n);
      if (m !== n && m > 1 && aliquot(m) === n) print(paneId, `${n} ↔ ${m}`);
      else print(paneId, `${n} is not amicable (aliquot sum ${m})`);
      return true;
    }
    if (head === "thanksgiving") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageThanksgiving", { n: "thanksgiving <year>" }));
        return true;
      }
      const d = new Date(y, 10, 1);
      const off = (4 - d.getDay() + 7) % 7;
      d.setDate(1 + off + 21);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Thursday)`);
      return true;
    }
    if (head === "blackfriday") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageBlackfriday", { n: "blackfriday <year>" }));
        return true;
      }
      const d = new Date(y, 10, 1);
      d.setDate(1 + ((4 - d.getDay() + 7) % 7) + 22);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Friday)`);
      return true;
    }
    if (head === "bac") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const drinks = parseFloat(parts[0] ?? "");
      const kg = parseFloat(parts[1] ?? "");
      const hrs = parseFloat(parts[2] ?? "");
      const r = ((parts[3] ?? "m").toLowerCase().startsWith("m")) ? 0.68 : 0.55;
      if (!drinks || drinks < 0 || !kg || kg <= 0 || Number.isNaN(hrs) || hrs < 0) {
        print(paneId, t("term.usageBac", { n: "bac <drinks> <kg> <hrs> [m|f]" }));
        return true;
      }
      const bac = Math.max(0, ((drinks * 14) / (kg * 1000 * r)) * 100 - 0.015 * hrs);
      print(paneId, `${bac.toFixed(3)}% (rough Widmark estimate)`);
      return true;
    }
    if (head === "trivia") {
      const qa: Array<[string, string]> = [["The Eiffel Tower grows ~15cm in summer due to what?", "thermal expansion"], ["How many hearts does an octopus have?", "3"], ["Which planet spins on its side?", "Uranus"], ["What does HTTP stand for?", "HyperText Transfer Protocol"], ["The Great Wall is mostly from which dynasty?", "Ming"], ["Which element has symbol W?", "tungsten (wolfram)"], ["How many keys on a standard piano?", "88"], ["What year did the Titanic sink?", "1912"], ["Which ocean is the largest?", "Pacific"], ["What is the hardest natural substance?", "diamond"], ["How many bones in an adult human?", "206"], ["Which country invented paper?", "China"]];
      const rnd = new Uint8Array(1);
      crypto.getRandomValues(rnd);
      const [q, a] = qa[rnd[0] % qa.length];
      print(paneId, `Q: ${q}`);
      print(paneId, `A: ${a}`);
      return true;
    }
    if (head === "partition") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 200) {
        print(paneId, t("term.usagePartition", { n: "partition <n>" }));
        return true;
      }
      const dp = new Array(n + 1).fill(0);
      dp[0] = 1;
      for (let j = 1; j <= n; j++) for (let i = j; i <= n; i++) dp[i] += dp[i - j];
      print(paneId, `p(${n})=${dp[n]}`);
      return true;
    }
    if (head === "knots") {
      const kmh = parseFloat(arg.trim());
      if (!kmh || kmh <= 0) {
        print(paneId, t("term.usageKnots", { n: "knots <kmh>" }));
        return true;
      }
      print(paneId, `${kmh}km/h = ${(kmh / 1.852).toFixed(2)}kn, ${(kmh / 1.609344).toFixed(2)}mph, ${(kmh / 3.6).toFixed(2)}m/s`);
      return true;
    }
    if (head === "altitude") {
      const p = parseFloat(arg.trim());
      if (!p || p <= 0 || p > 1100) {
        print(paneId, t("term.usageAltitude", { n: "altitude <hpa>" }));
        return true;
      }
      const h = 44330 * (1 - (p / 1013.25) ** 0.1903);
      print(paneId, `${h.toFixed(0)}m (${(h * 3.28084).toFixed(0)}ft) ISA`);
      return true;
    }
    if (head === "sigma") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageSigma", { n: "sigma <n>" }));
        return true;
      }
      let sum = 0;
      for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) {
          sum += i;
          const j = n / i;
          if (j !== i) sum += j;
        }
      }
      print(paneId, `sigma(${n})=${sum}`);
      return true;
    }
    if (head === "tau") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageTau", { n: "tau <n>" }));
        return true;
      }
      let count = 0;
      for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) count += n / i === i ? 1 : 2;
      }
      print(paneId, `tau(${n})=${count}`);
      return true;
    }
    if (head === "columns") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const w = parseInt(parts[0] ?? "", 10);
      const items = parts.slice(1);
      if (!w || w < 10 || w > 200 || !items.length) {
        print(paneId, t("term.usageColumns", { n: "columns <w> <items...>" }));
        return true;
      }
      const colW = Math.floor((w - 3) / 2);
      const half = Math.ceil(items.length / 2);
      const left = items.slice(0, half);
      const right = items.slice(half);
      for (let i = 0; i < left.length; i++) {
        const l = left[i].length > colW ? `${left[i].slice(0, colW - 1)}…` : left[i].padEnd(colW);
        print(paneId, right[i] === undefined ? l.trimEnd() : `${l} | ${right[i]}`);
      }
      return true;
    }
    if (head === "goodfriday") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1583 || y > 9999) {
        print(paneId, t("term.usageGoodfriday", { n: "goodfriday <year>" }));
        return true;
      }
      const a = y % 19;
      const b = Math.floor(y / 100);
      const c = y % 100;
      const dd = Math.floor(b / 4);
      const e = b % 4;
      const f = Math.floor((b + 8) / 25);
      const g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - dd - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const m451 = Math.floor((a + 11 * h + 22 * ((32 + 2 * e + 2 * i - h - k) % 7)) / 451);
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const mo = Math.floor((h + l - 7 * m451 + 114) / 31);
      const day = ((h + l - 7 * m451 + 114) % 31) + 1;
      const d = new Date(y, mo - 1, day - 2);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Friday)`);
      return true;
    }
    if (head === "maxhr") {
      const age = parseInt(arg.trim(), 10);
      if (!age || age < 5 || age > 120) {
        print(paneId, t("term.usageMaxhr", { n: "maxhr <age>" }));
        return true;
      }
      const max = 220 - age;
      const z = (p: number) => Math.round(max * p);
      print(paneId, `max ${max}: Z1 ${z(0.5)}-${z(0.6)} Z2 ${z(0.6)}-${z(0.7)} Z3 ${z(0.7)}-${z(0.8)} Z4 ${z(0.8)}-${z(0.9)} Z5 ${z(0.9)}-${max}`);
      return true;
    }
    if (head === "brine") {
      const [lS, pS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const pct = parseFloat((pS ?? "").replace(/%$/, ""));
      if (!L || L <= 0 || Number.isNaN(pct) || pct <= 0 || pct > 30) {
        print(paneId, t("term.usageBrine", { n: "brine <L> <pct%>" }));
        return true;
      }
      print(paneId, `${(L * 10 * pct).toFixed(0)}g salt + water to ${L}L (${pct}%)`);
      return true;
    }
    if (head === "rune") {
      const runes: Array<[string, string, string]> = [["ᚠ", "Fehu", "wealth, new beginnings"], ["ᚢ", "Uruz", "strength, vitality"], ["ᚦ", "Thurisaz", "defense, reflection"], ["ᚨ", "Ansuz", "wisdom, signals"], ["ᚱ", "Raidho", "journey, rhythm"], ["ᚲ", "Kenaz", "insight, revelation"], ["ᚷ", "Gebo", "gift, balance"], ["ᚹ", "Wunjo", "joy, harmony"], ["ᚺ", "Hagalaz", "disruption, nature"], ["ᚾ", "Nauthiz", "endurance, need"], ["ᛁ", "Isa", "stillness, pause"], ["ᛃ", "Jera", "harvest, patience"], ["ᛇ", "Eihwaz", "resilience, roots"], ["ᛈ", "Perthro", "chance, mystery"], ["ᛉ", "Algiz", "protection, instinct"], ["ᛊ", "Sowilo", "victory, energy"], ["ᛏ", "Tiwaz", "justice, sacrifice"], ["ᛒ", "Berkana", "growth, renewal"], ["ᛖ", "Ehwaz", "trust, movement"], ["ᛗ", "Mannaz", "self, community"], ["ᛚ", "Laguz", "flow, dreams"], ["ᛜ", "Ingwaz", "potential, gestation"], ["ᛟ", "Othala", "home, legacy"], ["ᛞ", "Dagaz", "dawn, breakthrough"]];
      const rnd = new Uint8Array(2);
      crypto.getRandomValues(rnd);
      const [ch, name, key] = runes[rnd[0] % runes.length];
      print(paneId, rnd[1] < 128 ? `${ch} ${name} — ${key}` : `${ch} ${name} (merkstave) — blocked ${key}`);
      return true;
    }
    if (head === "scytale") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const cols = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!cols || cols < 2 || cols > 50 || !text) {
        print(paneId, t("term.usageScytale", { n: "scytale <cols> <text>" }));
        return true;
      }
      const chs = [...text];
      const rows = Math.ceil(chs.length / cols);
      let out = "";
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const i = r * cols + c;
        if (i < chs.length) out += chs[i];
      }
      print(paneId, out);
      return true;
    }
    if (head === "unscytale") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const cols = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!cols || cols < 2 || cols > 50 || !text) {
        print(paneId, t("term.usageUnscytale", { n: "unscytale <cols> <text>" }));
        return true;
      }
      const chs = [...text];
      const rows = Math.ceil(chs.length / cols);
      const grid: string[][] = Array.from({ length: rows }, () => new Array(cols).fill(""));
      let k = 0;
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const i = r * cols + c;
        if (i < chs.length && k < chs.length) grid[r][c] = chs[k++];
      }
      print(paneId, grid.map((row) => row.join("")).join(""));
      return true;
    }
    if (head === "squads") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const k = parseInt(parts[0] ?? "", 10);
      const names = parts.slice(1);
      if (!k || k < 2 || k > 20 || names.length < k) {
        print(paneId, t("term.usageSquads", { n: "squads <k> <names...>" }));
        return true;
      }
      const order = [...names];
      const rnd = new Uint32Array(order.length * 2);
      crypto.getRandomValues(rnd);
      for (let i = order.length - 1; i > 0; i--) {
        const j = rnd[i] % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      const teams: string[][] = Array.from({ length: k }, () => []);
      order.forEach((name, i) => teams[i % k].push(name));
      teams.forEach((t, i) => print(paneId, `${i + 1}: ${t.join(", ")}`));
      return true;
    }
    if (head === "smoke") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, [string, number, string]> = { brisket: ["Brisket", 203, "1h"], ribs: ["Ribs", 203, "30m"], pork: ["Pork butt", 203, "1h"], pulledpork: ["Pork butt", 203, "1h"], chicken: ["Chicken", 165, "10m"], turkey: ["Turkey", 165, "20m"], salmon: ["Salmon", 145, "5m"], sausage: ["Sausage", 160, "5m"], wings: ["Wings", 175, "5m"] };
      const hit = table[q];
      if (!hit) {
        print(paneId, t("term.usageSmoke", { n: "smoke <meat>" }));
        return true;
      }
      print(paneId, `${hit[0]}: pull at ${hit[1]}°F (${Math.round(((hit[1] - 32) * 5) / 9)}°C), rest ${hit[2]}`);
      return true;
    }
    if (head === "couch5k") {
      const plan: Record<number, string> = { 1: "W1: brisk walk 5m, then 60s run / 90s walk x8, walk 5m", 2: "W2: walk 5m, then 90s run / 2m walk x6, walk 5m", 3: "W3: walk 5m, 3m run / 3m walk, 90s run / 90s walk x2, walk 5m", 4: "W4: walk 5m, 3m run / 90s walk, 5m run / 2.5m walk, 3m run / 90s walk, 5m run, walk 5m", 5: "W5: W5D1 5/3/5/3/8m runs — W5D2 8/5/8m — W5D3 20m no walking", 6: "W6: W6D1 5/3/8/3/5m — W6D2 10/3/10m — W6D3 25m no walking", 7: "W7: 25m run each day, walk 5m warmup/cooldown", 8: "W8: 28m run each day — graduation: 30m / 5K!" };
      const w = arg.trim() === "" ? 0 : parseInt(arg.trim(), 10);
      if (w === 0) {
        for (let i = 1; i <= 8; i++) print(paneId, plan[i]);
        return true;
      }
      if (!plan[w]) {
        print(paneId, t("term.usageCouch5k", { n: "couch5k [week]" }));
        return true;
      }
      print(paneId, plan[w]);
      return true;
    }
    if (head === "shrug") {
      print(paneId, "¯\\_(ツ)_/¯");
      return true;
    }
    if (head === "tableflip") {
      print(paneId, "(╯°□°）╯︵ ┻━┻");
      return true;
    }
    if (head === "bell") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 20) {
        print(paneId, t("term.usageBell", { n: "bell <n>" }));
        return true;
      }
      const tri: number[][] = [[1]];
      for (let i = 1; i <= n; i++) {
        const row = [tri[i - 1][i - 1]];
        for (let j = 1; j <= i; j++) row.push(row[j - 1] + tri[i - 1][j - 1]);
        tri.push(row);
      }
      print(paneId, `B(${n})=${tri[n][0]}`);
      return true;
    }
    if (head === "justify") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const w = parseInt(parts[0] ?? "", 10);
      const words = parts.slice(1);
      if (!w || w < 10 || w > 200 || !words.length) {
        print(paneId, t("term.usageJustify", { n: "justify <w> <text>" }));
        return true;
      }
      const lines: string[][] = [[]];
      let len = 0;
      for (const word of words) {
        const cur = lines[lines.length - 1];
        if (cur.length && len + 1 + word.length > w) {
          lines.push([word]);
          len = word.length;
        } else {
          cur.push(word);
          len += (len ? 1 : 0) + word.length;
        }
      }
      const out = lines.map((line, li) => {
        const last = li === lines.length - 1 || line.length === 1;
        if (last) return line.join(" ");
        const gaps = line.length - 1;
        const total = line.reduce((a, x) => a + x.length, 0);
        const extra = w - total;
        const base = Math.floor(extra / gaps);
        let rem = extra % gaps;
        return line.map((wd, i) => (i === line.length - 1 ? wd : wd + " ".repeat(base + (rem-- > 0 ? 1 : 0)))).join("");
      });
      print(paneId, ...out);
      return true;
    }
    if (head === "richter") {
      const mag = parseFloat(arg.trim());
      if (Number.isNaN(mag) || mag < 0 || mag > 10) {
        print(paneId, t("term.usageRichter", { n: "richter <mag>" }));
        return true;
      }
      const joules = 10 ** (1.5 * mag + 4.8);
      const tons = joules / 4.184e9;
      const tnt = tons >= 1e6 ? `${(tons / 1e6).toFixed(2)}Mt` : tons >= 1e3 ? `${(tons / 1e3).toFixed(2)}kt` : tons >= 1 ? `${tons.toFixed(1)}t` : `${(tons * 1000).toFixed(1)}kg`;
      print(paneId, `M${mag} → ${joules.toExponential(2)}J (~${tnt} TNT)`);
      return true;
    }
    if (head === "keyboard") {
      if (!arg) {
        print(paneId, t("term.usageKeyboard", { n: "keyboard <text>" }));
        return true;
      }
      const rows = ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"];
      const right = (c: string): string => {
        const low = c.toLowerCase();
        for (const row of rows) {
          const i = row.indexOf(low);
          if (i >= 0) {
            const n = row[(i + 1) % row.length];
            return c !== low ? n.toUpperCase() : n;
          }
          const up = row.toUpperCase();
          if (up.indexOf(c) >= 0) {
            const n = row[(up.indexOf(c) + 1) % row.length];
            return n.toUpperCase();
          }
        }
        return c;
      };
      print(paneId, arg.split("").map(right).join(""));
      return true;
    }
    if (head === "grade") {
      const pct = parseFloat(arg.trim().replace(/%$/, ""));
      if (Number.isNaN(pct) || pct < 0 || pct > 100) {
        print(paneId, t("term.usageGrade", { n: "grade <pct>" }));
        return true;
      }
      const g: Array<[number, string, number]> = [[97, "A+", 4], [93, "A", 4], [90, "A-", 3.7], [87, "B+", 3.3], [83, "B", 3], [80, "B-", 2.7], [77, "C+", 2.3], [73, "C", 2], [70, "C-", 1.7], [67, "D+", 1.3], [63, "D", 1], [60, "D-", 0.7], [0, "F", 0]];
      const hit = g.find(([cut]) => pct >= cut) ?? g[g.length - 1];
      print(paneId, `${hit[1]} (${hit[2].toFixed(1)})`);
      return true;
    }
    if (head === "splitbill") {
      const [tS, nS, pS] = arg.split(/\s+/).filter(Boolean);
      const total = parseFloat(tS ?? "");
      const n = parseInt(nS ?? "", 10);
      const tip = pS === undefined ? 0 : parseFloat(pS.replace(/%$/, ""));
      if (!total || total <= 0 || !n || n <= 0 || Number.isNaN(tip) || tip < 0) {
        print(paneId, t("term.usageSplitbill", { n: "splitbill <total> <n> [tip%]" }));
        return true;
      }
      const grand = total * (1 + tip / 100);
      print(paneId, `each ${(grand / n).toFixed(2)} (total ${grand.toFixed(2)} incl ${tip}% tip, x${n})`);
      return true;
    }
    if (head === "raise") {
      const [sS, pS] = arg.split(/\s+/).filter(Boolean);
      const sal = parseFloat(sS ?? "");
      const pct = parseFloat((pS ?? "").replace(/%$/, ""));
      if (!sal || sal <= 0 || Number.isNaN(pct)) {
        print(paneId, t("term.usageRaise", { n: "raise <salary> <pct%>" }));
        return true;
      }
      const bump = (sal * pct) / 100;
      print(paneId, `new ${(sal + bump).toFixed(2)} (+${bump.toFixed(2)}/yr, +${(bump / 12).toFixed(2)}/mo)`);
      return true;
    }
    if (head === "debt") {
      const [bS, aS, pS] = arg.split(/\s+/).filter(Boolean);
      const bal = parseFloat(bS ?? "");
      const apr = parseFloat((aS ?? "").replace(/%$/, ""));
      const pay = parseFloat(pS ?? "");
      if (!bal || bal <= 0 || Number.isNaN(apr) || apr < 0 || !pay || pay <= 0) {
        print(paneId, t("term.usageDebt", { n: "debt <bal> <apr> <pay>" }));
        return true;
      }
      const r = apr / 100 / 12;
      if (r > 0 && pay <= bal * r) {
        print(paneId, "never (payment covers interest only)");
        return true;
      }
      const n = r === 0 ? bal / pay : -Math.log(1 - (r * bal) / pay) / Math.log(1 + r);
      const months = Math.ceil(n);
      print(paneId, `${months}mo (${(months / 12).toFixed(1)}y), interest ${(pay * months - bal).toFixed(2)}`);
      return true;
    }
    if (head === "fret") {
      const [sS, fS] = arg.split(/\s+/).filter(Boolean);
      const str = parseInt(sS ?? "", 10);
      const fret = parseInt(fS ?? "", 10);
      const open: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
      if (!open[str] || Number.isNaN(fret) || fret < 0 || fret > 24) {
        print(paneId, t("term.usageFret", { n: "fret <string> <fret>" }));
        return true;
      }
      const midi = open[str] + fret;
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      print(paneId, `${names[midi % 12]}${Math.floor(midi / 12) - 1} (${(440 * 2 ** ((midi - 69) / 12)).toFixed(2)} Hz)`);
      return true;
    }
    if (head === "sunny16") {
      const iso = parseFloat(arg.trim());
      if (!iso || iso <= 0 || iso > 102400) {
        print(paneId, t("term.usageSunny16", { n: "sunny16 <iso>" }));
        return true;
      }
      print(paneId, `1/${Math.round(iso)}s at f/16 (ISO ${iso})`);
      return true;
    }
    if (head === "hyperfocal") {
      const [fS, nS, cS] = arg.split(/\s+/).filter(Boolean);
      const f = parseFloat(fS ?? "");
      const n = parseFloat(nS ?? "");
      const c = parseFloat(cS ?? "");
      if (!f || f <= 0 || !n || n <= 0 || !c || c <= 0) {
        print(paneId, t("term.usageHyperfocal", { n: "hyperfocal <f> <n> <c>" }));
        return true;
      }
      const h = (f * f) / (n * c) + f;
      print(paneId, h >= 1000 ? `${(h / 1000).toFixed(2)}m` : `${h.toFixed(0)}mm`);
      return true;
    }
    if (head === "windscale") {
      const kmh = parseFloat(arg.trim());
      if (Number.isNaN(kmh) || kmh < 0) {
        print(paneId, t("term.usageWindscale", { n: "windscale <kmh>" }));
        return true;
      }
      const bands: Array<[number, string]> = [[1, "calm"], [6, "light air"], [12, "light breeze"], [20, "gentle breeze"], [29, "moderate breeze"], [39, "fresh breeze"], [50, "strong breeze"], [62, "near gale"], [75, "gale"], [89, "strong gale"], [103, "storm"], [118, "violent storm"], [Infinity, "hurricane"]];
      const idx = bands.findIndex(([cut]) => kmh < cut);
      print(paneId, `${idx} (${bands[idx][1]})`);
      return true;
    }
    if (head === "lucas") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 70) {
        print(paneId, t("term.usageLucas", { n: "lucas <n>" }));
        return true;
      }
      let a = 2;
      let b = 1;
      for (let i = 0; i < n; i++) { const t2 = a + b; a = b; b = t2; }
      print(paneId, `L(${n})=${a}`);
      return true;
    }
    if (head === "pell") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 40) {
        print(paneId, t("term.usagePell", { n: "pell <n>" }));
        return true;
      }
      let a = 0;
      let b = 1;
      for (let i = 0; i < n; i++) { const t2 = 2 * b + a; a = b; b = t2; }
      print(paneId, `P(${n})=${a}`);
      return true;
    }
    if (head === "clapback") {
      const words = arg.split(/\s+/).filter(Boolean);
      if (!words.length) {
        print(paneId, t("term.usageClapback", { n: "clapback <text>" }));
        return true;
      }
      print(paneId, words.join(" 👏 "));
      return true;
    }
    if (head === "cybermonday") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageCybermonday", { n: "cybermonday <year>" }));
        return true;
      }
      const d = new Date(y, 10, 1);
      d.setDate(1 + ((4 - d.getDay() + 7) % 7) + 21 + 4);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "abv") {
      const [oS, fS] = arg.split(/\s+/).filter(Boolean);
      const og = parseFloat(oS ?? "");
      const fg = parseFloat(fS ?? "");
      if (!og || !fg || og <= 1 || fg <= 0.9 || fg >= og || og > 1.3) {
        print(paneId, t("term.usageAbv", { n: "abv <og> <fg>" }));
        return true;
      }
      print(paneId, `${((og - fg) * 131.25).toFixed(2)}% ABV`);
      return true;
    }
    if (head === "rot5") {
      if (!arg) {
        print(paneId, t("term.usageRot5", { n: "rot5 <text>" }));
        return true;
      }
      print(paneId, arg.replace(/[0-9]/g, (d) => String((parseInt(d, 10) + 5) % 10)));
      return true;
    }
    if (head === "rot18") {
      if (!arg) {
        print(paneId, t("term.usageRot18", { n: "rot18 <text>" }));
        return true;
      }
      print(paneId, arg.replace(/[a-zA-Z0-9]/g, (c) => {
        if (/[0-9]/.test(c)) return String((parseInt(c, 10) + 5) % 10);
        const base = c <= "Z" ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
      }));
      return true;
    }
    if (head === "parity") {
      const q = arg.trim().replace(/\s+/g, "");
      let bits: string;
      if (/^[01]{1,8}$/.test(q)) bits = q.padStart(8, "0");
      else if (/^\d{1,3}$/.test(q) && parseInt(q, 10) <= 255) bits = parseInt(q, 10).toString(2).padStart(8, "0");
      else {
        print(paneId, t("term.usageParity", { n: "parity <byte>" }));
        return true;
      }
      const ones = [...bits].filter((c) => c === "1").length;
      print(paneId, `${bits} parity=${ones % 2} (${ones} ones, ${ones % 2 === 0 ? "even" : "odd"})`);
      return true;
    }
    if (head === "chess960") {
      const rnd = new Uint8Array(8);
      crypto.getRandomValues(rnd);
      const spots: Array<string | null> = new Array(8).fill(null);
      const dark = [0, 2, 4, 6];
      const light = [1, 3, 5, 7];
      spots[dark[rnd[0] % 4]] = "B";
      spots[light[rnd[1] % 4]] = "B";
      let free = spots.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      spots[free[rnd[2] % free.length]] = "Q";
      free = spots.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      const k1 = free[rnd[3] % free.length];
      spots[k1] = "N";
      free = spots.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      spots[free[rnd[4] % free.length]] = "N";
      free = spots.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      spots[free[0]] = "R";
      spots[free[1]] = "K";
      spots[free[2]] = "R";
      print(paneId, spots.join(""));
      return true;
    }
    if (head === "espresso") {
      const dose = parseFloat(arg.trim());
      if (!dose || dose <= 0 || dose > 100) {
        print(paneId, t("term.usageEspresso", { n: "espresso <dose>" }));
        return true;
      }
      print(paneId, `${dose}g → ${(dose * 2).toFixed(0)}g yield, 25-30s pull`);
      return true;
    }
    if (head === "cooper") {
      const d = parseFloat(arg.trim());
      if (!d || d < 500 || d > 6000) {
        print(paneId, t("term.usageCooper", { n: "cooper <meters>" }));
        return true;
      }
      print(paneId, `VO2max ~${((d - 504.9) / 44.73).toFixed(1)} ml/kg/min`);
      return true;
    }
    if (head === "mobius") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageMobius", { n: "mobius <n>" }));
        return true;
      }
      let x = n;
      let k = 0;
      let d = 2;
      while (d * d <= x) {
        if (x % d === 0) {
          x = Math.floor(x / d);
          if (x % d === 0) {
            print(paneId, `mu(${n}) = 0`);
            return true;
          }
          k++;
        }
        d += d === 2 ? 1 : 2;
      }
      if (x > 1) k++;
      print(paneId, `mu(${n}) = ${k % 2 === 0 ? 1 : -1}`);
      return true;
    }
    if (head === "digitalroot") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!q || !/^\d{1,30}$/.test(q)) {
        print(paneId, t("term.usageDigitalroot", { n: "digitalroot <n>" }));
        return true;
      }
      let s = q;
      let steps = 0;
      while (s.length > 1) {
        s = String([...s].reduce((a, c) => a + parseInt(c, 10), 0));
        steps++;
      }
      print(paneId, `${s} (${steps} step${steps === 1 ? "" : "s"})`);
      return true;
    }
    if (head === "indent") {
      const parts = arg.split(/\s+/);
      const n = parseInt(parts[0] ?? "", 10);
      const text = parts.slice(1).join(" ");
      if (!n || n < 1 || n > 40 || !text) {
        print(paneId, t("term.usageIndent", { n: "indent <n> <text>" }));
        return true;
      }
      print(paneId, `${" ".repeat(n)}${text}`);
      return true;
    }
    if (head === "orthodoxeaster") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1583 || y > 9999) {
        print(paneId, t("term.usageOrthodoxeaster", { n: "orthodoxeaster <year>" }));
        return true;
      }
      const a = y % 4;
      const b = y % 7;
      const c = y % 19;
      const d = (19 * c + 15) % 30;
      const e = (2 * a + 4 * b - d + 34) % 7;
      const jul = new Date(y, 0, 1);
      jul.setMonth(Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 1);
      jul.setDate(jul.getDate() + 13);
      print(paneId, `${jul.getFullYear()}-${String(jul.getMonth() + 1).padStart(2, "0")}-${String(jul.getDate()).padStart(2, "0")} (Sunday, Gregorian)`);
      return true;
    }
    if (head === "mach") {
      const kmh = parseFloat(arg.trim());
      if (!kmh || kmh <= 0) {
        print(paneId, t("term.usageMach", { n: "mach <kmh>" }));
        return true;
      }
      print(paneId, `Mach ${(kmh / 1225.04).toFixed(3)}`);
      return true;
    }
    if (head === "keno") {
      const lines = Math.min(10, Math.max(1, parseInt(arg.trim(), 10) || 1));
      const rnd = new Uint32Array(lines * 20 * 2);
      crypto.getRandomValues(rnd);
      const out: string[] = [];
      let i = 0;
      while (out.length < lines) {
        const set = new Set<number>();
        while (set.size < 20 && i < rnd.length) set.add((rnd[i++] % 80) + 1);
        while (set.size < 20) {
          const extra = new Uint8Array(20);
          crypto.getRandomValues(extra);
          for (const x of extra) set.add((x % 80) + 1);
        }
        out.push([...set].sort((a, b) => a - b).map((x) => String(x).padStart(2, " ")).join(" "));
      }
      print(paneId, ...out);
      return true;
    }
    if (head === "caffeine") {
      const [mS, hS] = arg.split(/\s+/).filter(Boolean);
      const mg = parseFloat(mS ?? "");
      const hrs = parseFloat(hS ?? "");
      if (!mg || mg <= 0 || Number.isNaN(hrs) || hrs < 0) {
        print(paneId, t("term.usageCaffeine", { n: "caffeine <mg> <hrs>" }));
        return true;
      }
      const left = mg * 0.5 ** (hrs / 5);
      print(paneId, `${left.toFixed(1)}mg left (${((left / mg) * 100).toFixed(0)}%)`);
      return true;
    }
    if (head === "gpa") {
      const grades = arg.split(/\s+/).filter(Boolean).map((g) => g.toUpperCase().replace(/[^A-F+-]/g, ""));
      const vals: Record<string, number> = { "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0 };
      if (!grades.length || grades.some((g) => vals[g] === undefined)) {
        print(paneId, t("term.usageGpa", { n: "gpa <grades...>" }));
        return true;
      }
      print(paneId, `${(grades.reduce((a, g) => a + vals[g], 0) / grades.length).toFixed(2)} (n=${grades.length})`);
      return true;
    }
    if (head === "wordle") {
      const [gS, aS] = arg.split(/\s+/).filter(Boolean).map((s) => (s ?? "").toLowerCase());
      if (!gS || !aS || gS.length !== aS.length || gS.length < 3 || gS.length > 8 || !/^[a-z]+$/.test(gS) || !/^[a-z]+$/.test(aS)) {
        print(paneId, t("term.usageWordle", { n: "wordle <guess> <answer>" }));
        return true;
      }
      const res = new Array(gS.length).fill("_");
      const rest: Record<string, number> = {};
      for (let i = 0; i < aS.length; i++) {
        if (gS[i] === aS[i]) res[i] = "G";
        else rest[aS[i]] = (rest[aS[i]] ?? 0) + 1;
      }
      for (let i = 0; i < gS.length; i++) {
        if (res[i] === "G") continue;
        if ((rest[gS[i]] ?? 0) > 0) { res[i] = "Y"; rest[gS[i]]--; }
      }
      print(paneId, res.join(""));
      return true;
    }
    if (head === "porta") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "");
      const text = parts.slice(1).join(" ");
      if (!key || !text) {
        print(paneId, t("term.usagePorta", { n: "porta <key> <text>" }));
        return true;
      }
      let ki = 0;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        const p = ch.charCodeAt(0) - base;
        const kk = (key.charCodeAt(ki++ % key.length) - 65) % 13;
        const c = p < 13 ? 13 + ((p + kk) % 13) : (p - 13 + kk) % 13;
        return String.fromCharCode(c + base);
      }));
      return true;
    }
    if (head === "autokey") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "");
      const text = parts.slice(1).join(" ");
      if (!key || !text) {
        print(paneId, t("term.usageAutokey", { n: "autokey <key> <text>" }));
        return true;
      }
      const stream = (key + text.toUpperCase().replace(/[^A-Z]/g, "")).split("");
      let ki = 0;
      print(paneId, text.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= "Z" ? 65 : 97;
        const k = stream[ki++].charCodeAt(0) - 65;
        return String.fromCharCode(((ch.charCodeAt(0) - base + k) % 26) + base);
      }));
      return true;
    }
    if (head === "base58") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
        print(paneId, t("term.usageBase58", { n: "base58 <n>" }));
        return true;
      }
      const alpha = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
      if (n === 0) {
        print(paneId, "1");
        return true;
      }
      let x = n;
      let out = "";
      while (x > 0) { out = alpha[x % 58] + out; x = Math.floor(x / 58); }
      print(paneId, out);
      return true;
    }
    if (head === "unbase58") {
      const q = arg.trim().replace(/\s+/g, "");
      const alpha = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
      if (!q || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(q)) {
        print(paneId, t("term.usageUnbase58", { n: "unbase58 <s>" }));
        return true;
      }
      let x = 0;
      for (const c of q) {
        x = x * 58 + alpha.indexOf(c);
        if (x > Number.MAX_SAFE_INTEGER) {
          print(paneId, "overflow");
          return true;
        }
      }
      print(paneId, `${x}`);
      return true;
    }
    if (head === "base62") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
        print(paneId, t("term.usageBase62", { n: "base62 <n>" }));
        return true;
      }
      const alpha = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
      if (n === 0) {
        print(paneId, "0");
        return true;
      }
      let x = n;
      let out = "";
      while (x > 0) { out = alpha[x % 62] + out; x = Math.floor(x / 62); }
      print(paneId, out);
      return true;
    }
    if (head === "unbase62") {
      const q = arg.trim().replace(/\s+/g, "");
      const alpha = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
      if (!q || !/^[0-9A-Za-z]+$/.test(q)) {
        print(paneId, t("term.usageUnbase62", { n: "unbase62 <s>" }));
        return true;
      }
      let x = 0;
      for (const c of q) {
        x = x * 62 + alpha.indexOf(c);
        if (x > Number.MAX_SAFE_INTEGER) {
          print(paneId, "overflow");
          return true;
        }
      }
      print(paneId, `${x}`);
      return true;
    }
    if (head === "base64url") {
      if (!arg) {
        print(paneId, t("term.usageBase64url", { n: "base64url <text>" }));
        return true;
      }
      try {
        print(paneId, btoa(String.fromCharCode(...new TextEncoder().encode(arg))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "unbase64url") {
      const q = arg.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
      if (!q || !/^[A-Za-z0-9+/]*={0,2}$/.test(q)) {
        print(paneId, t("term.usageUnbase64url", { n: "unbase64url <s>" }));
        return true;
      }
      try {
        const padded = q + "=".repeat((4 - (q.length % 4)) % 4);
        const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
        print(paneId, new TextDecoder().decode(bytes));
      } catch {
        print(paneId, t("term.usageUnbase64url", { n: "unbase64url <s>" }));
      }
      return true;
    }
    if (head === "ascii85") {
      if (!arg) {
        print(paneId, t("term.usageAscii85", { n: "ascii85 <text>" }));
        return true;
      }
      const bytes = new TextEncoder().encode(arg);
      let out = "";
      for (let i = 0; i < bytes.length; i += 4) {
        const chunk = bytes.slice(i, i + 4);
        let v = 0;
        for (let j = 0; j < 4; j++) v = v * 256 + (chunk[j] ?? 0);
        const digs: string[] = [];
        for (let j = 0; j < 5; j++) { digs.unshift(String.fromCharCode((v % 85) + 33)); v = Math.floor(v / 85); }
        out += digs.join("").slice(0, chunk.length + 1);
      }
      print(paneId, out);
      return true;
    }
    if (head === "unascii85") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!q || !/^[!-u]+$/.test(q)) {
        print(paneId, t("term.usageUnascii85", { n: "unascii85 <s>" }));
        return true;
      }
      try {
        const bytes: number[] = [];
        for (let i = 0; i < q.length; i += 5) {
          const chunk = q.slice(i, i + 5);
          const padded = chunk + "u".repeat(5 - chunk.length);
          let v = 0;
          for (const c of padded) v = v * 85 + (c.charCodeAt(0) - 33);
          const b = [(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff];
          bytes.push(...b.slice(0, chunk.length - 1));
        }
        print(paneId, new TextDecoder().decode(new Uint8Array(bytes)));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "crc16") {
      if (!arg) {
        print(paneId, t("term.usageCrc16", { n: "crc16 <text>" }));
        return true;
      }
      let crc = 0xffff;
      for (const b of new TextEncoder().encode(arg)) {
        crc ^= b << 8;
        for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
      print(paneId, crc.toString(16).padStart(4, "0"));
      return true;
    }
    if (head === "crc8") {
      if (!arg) {
        print(paneId, t("term.usageCrc8", { n: "crc8 <text>" }));
        return true;
      }
      let crc = 0;
      for (const b of new TextEncoder().encode(arg)) {
        crc ^= b;
        for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
      }
      print(paneId, crc.toString(16).padStart(2, "0"));
      return true;
    }
    if (head === "fletcher16") {
      if (!arg) {
        print(paneId, t("term.usageFletcher16", { n: "fletcher16 <text>" }));
        return true;
      }
      let s1 = 0;
      let s2 = 0;
      for (const b of new TextEncoder().encode(arg)) {
        s1 = (s1 + b) % 255;
        s2 = (s2 + s1) % 255;
      }
      print(paneId, ((s2 << 8) | s1).toString(16).padStart(4, "0"));
      return true;
    }
    if (head === "jenkins") {
      if (!arg) {
        print(paneId, t("term.usageJenkins", { n: "jenkins <text>" }));
        return true;
      }
      let h = 0;
      for (const b of new TextEncoder().encode(arg)) {
        h += b;
        h += h << 10;
        h ^= h >>> 6;
      }
      h += h << 3;
      h ^= h >>> 11;
      h += h << 15;
      print(paneId, (h >>> 0).toString(16).padStart(8, "0"));
      return true;
    }
    if (head === "sdbm") {
      if (!arg) {
        print(paneId, t("term.usageSdbm", { n: "sdbm <text>" }));
        return true;
      }
      let h = 0;
      for (const b of new TextEncoder().encode(arg)) h = (b + (h << 6) + (h << 16) - h) | 0;
      print(paneId, (h >>> 0).toString(16).padStart(8, "0"));
      return true;
    }
    if (head === "tetrahedral") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 1e6) {
        print(paneId, t("term.usageTetrahedral", { n: "tetrahedral <n>" }));
        return true;
      }
      print(paneId, `${(n * (n + 1) * (n + 2)) / 6}`);
      return true;
    }
    if (head === "pentagonal") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 1e7) {
        print(paneId, t("term.usagePentagonal", { n: "pentagonal <n>" }));
        return true;
      }
      print(paneId, `${(n * (3 * n - 1)) / 2}`);
      return true;
    }
    if (head === "hexagonal") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 1e7) {
        print(paneId, t("term.usageHexagonal", { n: "hexagonal <n>" }));
        return true;
      }
      print(paneId, `${n * (2 * n - 1)}`);
      return true;
    }
    if (head === "harmonic") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 1e7) {
        print(paneId, t("term.usageHarmonic", { n: "harmonic <n>" }));
        return true;
      }
      let h = 0;
      for (let i = 1; i <= n; i++) h += 1 / i;
      print(paneId, `H(${n})=${h.toFixed(6)}`);
      return true;
    }
    if (head === "primorial") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 15) {
        print(paneId, t("term.usagePrimorial", { n: "primorial <n>" }));
        return true;
      }
      const isPrime = (x: number) => {
        if (x < 2) return false;
        for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
        return true;
      };
      let p = 1;
      let count = 0;
      let x = 2;
      while (count < n) {
        if (isPrime(x)) { p *= x; count++; }
        x++;
      }
      print(paneId, `${p}`);
      return true;
    }
    if (head === "eulerian") {
      const [nS, mS] = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(nS ?? "", 10);
      const m = parseInt(mS ?? "", 10);
      if (Number.isNaN(n) || Number.isNaN(m) || n < 0 || n > 20 || m < 0 || m >= Math.max(1, n)) {
        print(paneId, t("term.usageEulerian", { n: "eulerian <n> <m>" }));
        return true;
      }
      if (n === 0) {
        print(paneId, "1");
        return true;
      }
      const dp = [1];
      for (let i = 1; i <= n; i++) {
        const next = new Array(i + 1).fill(0);
        for (let j = 0; j <= i; j++) next[j] = (j + 1) * (dp[j] ?? 0) + (i - j) * (dp[j - 1] ?? 0);
        dp.length = 0;
        dp.push(...next);
      }
      print(paneId, `A(${n},${m})=${dp[m]}`);
      return true;
    }
    if (head === "stirling2") {
      const [nS, kS] = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(nS ?? "", 10);
      const k = parseInt(kS ?? "", 10);
      if (Number.isNaN(n) || Number.isNaN(k) || n < 0 || n > 20 || k < 0 || k > n) {
        print(paneId, t("term.usageStirling2", { n: "stirling2 <n> <k>" }));
        return true;
      }
      const dp = [[1]];
      for (let i = 1; i <= n; i++) {
        const row = new Array(i + 1).fill(0);
        for (let j = 1; j <= i; j++) row[j] = j * (dp[i - 1][j] ?? 0) + (dp[i - 1][j - 1] ?? 0);
        dp.push(row);
      }
      print(paneId, `S(${n},${k})=${dp[n][k]}`);
      return true;
    }
    if (head === "motzkin") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 30) {
        print(paneId, t("term.usageMotzkin", { n: "motzkin <n>" }));
        return true;
      }
      const mo = [1, 1];
      for (let i = 2; i <= n; i++) mo[i] = ((2 * i + 1) * mo[i - 1] + 3 * (i - 1) * mo[i - 2]) / (i + 2);
      print(paneId, `${Math.round(mo[n])}`);
      return true;
    }
    if (head === "derange") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 18) {
        print(paneId, t("term.usageDerange", { n: "derange <n>" }));
        return true;
      }
      let a = 1;
      let b = 0;
      for (let i = 2; i <= n; i++) { const t2 = (i - 1) * (a + b); a = b; b = t2; }
      print(paneId, n === 0 ? "!0=1" : n === 1 ? "!1=0" : `!${n}=${b}`);
      return true;
    }
    if (head === "recaman") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 2000) {
        print(paneId, t("term.usageRecaman", { n: "recaman <n>" }));
        return true;
      }
      const seen = new Set([0]);
      let a = 0;
      for (let i = 1; i <= n; i++) {
        const c = a - i;
        a = c > 0 && !seen.has(c) ? c : a + i;
        seen.add(a);
      }
      print(paneId, `a(${n})=${a}`);
      return true;
    }
    if (head === "golomb") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 2000) {
        print(paneId, t("term.usageGolomb", { n: "golomb <n>" }));
        return true;
      }
      const g = [0, 1];
      for (let i = 2; i <= n; i++) g[i] = 1 + g[i - g[g[i - 1]]];
      print(paneId, `G(${n})=${g[n]}`);
      return true;
    }
    if (head === "lucky") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 200) {
        print(paneId, t("term.usageLucky", { n: "lucky <n>" }));
        return true;
      }
      let list: number[] = [];
      for (let i = 1; i <= 3000; i += 2) list.push(i);
      let k = 1;
      while (k < list.length && list[k] <= list.length) {
        const step = list[k];
        list = list.filter((_, i) => (i + 1) % step !== 0);
        k++;
      }
      print(paneId, `${list[n - 1]}`);
      return true;
    }
    if (head === "lookandsay") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(parts[0] ?? "", 10);
      let s = parts.slice(1).join("") || "1";
      if (Number.isNaN(n) || n < 1 || n > 12 || !/^\d{1,10}$/.test(s)) {
        print(paneId, t("term.usageLookandsay", { n: "lookandsay <n> [seed]" }));
        return true;
      }
      for (let i = 1; i < n; i++) {
        let out = "";
        let j = 0;
        while (j < s.length) {
          let k = j;
          while (k < s.length && s[k] === s[j]) k++;
          out += `${k - j}${s[j]}`;
          j = k;
        }
        s = out;
      }
      print(paneId, s);
      return true;
    }
    if (head === "pasctri") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 15) {
        print(paneId, t("term.usagePasctri", { n: "pasctri <n>" }));
        return true;
      }
      let row = [1];
      for (let i = 0; i < n; i++) {
        print(paneId, row.join(" "));
        const next = [1];
        for (let j = 1; j <= i; j++) next.push(row[j - 1] + (row[j] ?? 0));
        row = next;
      }
      return true;
    }
    if (head === "magicsquare") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 9 || n % 2 === 0) {
        print(paneId, t("term.usageMagicsquare", { n: "magicsquare <n>" }));
        return true;
      }
      const grid: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
      let r = 0;
      let c = Math.floor(n / 2);
      for (let v = 1; v <= n * n; v++) {
        grid[r][c] = v;
        const nr = (r - 1 + n) % n;
        const nc = (c + 1) % n;
        if (grid[nr][nc] !== 0) r = (r + 1) % n;
        else { r = nr; c = nc; }
      }
      for (const row of grid) print(paneId, row.map((x) => String(x).padStart(2, " ")).join(" "));
      return true;
    }
    if (head === "aliquot") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageAliquot", { n: "aliquot <n>" }));
        return true;
      }
      let sum = n > 1 ? 1 : 0;
      for (let i = 2; i * i <= n; i++) {
        if (n % i === 0) {
          sum += i;
          const j = n / i;
          if (j !== i) sum += j;
        }
      }
      print(paneId, `s(${n})=${sum}`);
      return true;
    }
    if (head === "radical") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1 || n > 1e9) {
        print(paneId, t("term.usageRadical", { n: "radical <n>" }));
        return true;
      }
      let x = n;
      let r = 1;
      let d = 2;
      while (d * d <= x) {
        if (x % d === 0) {
          r *= d;
          while (x % d === 0) x = Math.floor(x / d);
        }
        d += d === 2 ? 1 : 2;
      }
      if (x > 1) r *= x;
      print(paneId, `rad(${n})=${r}`);
      return true;
    }
    if (head === "carmichael") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 3 || n > 1e7) {
        print(paneId, t("term.usageCarmichael", { n: "carmichael <n>" }));
        return true;
      }
      const factors = (v: number): number[] => {
        const out: number[] = [];
        let x = v;
        let d = 2;
        while (d * d <= x) {
          if (x % d === 0) {
            out.push(d);
            while (x % d === 0) x = Math.floor(x / d);
          }
          d += d === 2 ? 1 : 2;
        }
        if (x > 1) out.push(x);
        return out;
      };
      const isPrime = (x: number) => {
        if (x < 2) return false;
        for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
        return true;
      };
      if (isPrime(n)) {
        print(paneId, `${n} is prime (not Carmichael)`);
        return true;
      }
      let sqf = true;
      let x = n;
      for (let d = 2; d * d <= x; d += d === 2 ? 1 : 2) {
        if (x % d === 0) {
          x = Math.floor(x / d);
          if (x % d === 0) { sqf = false; break; }
        }
      }
      const ok = sqf && factors(n).every((p) => (n - 1) % (p - 1) === 0);
      print(paneId, ok ? `${n} is Carmichael` : `${n} is not Carmichael`);
      return true;
    }
    if (head === "fermat") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 5) {
        print(paneId, t("term.usageFermat", { n: "fermat <n>" }));
        return true;
      }
      print(paneId, `F(${n})=${2 ** (2 ** n) + 1}`);
      return true;
    }
    if (head === "mersenne") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 31) {
        print(paneId, t("term.usageMersenne", { n: "mersenne <n>" }));
        return true;
      }
      const v = 2 ** n - 1;
      let prime = v > 1;
      for (let i = 2; i * i <= v; i++) {
        if (v % i === 0) { prime = false; break; }
      }
      print(paneId, `M(${n})=${v} (${prime ? "prime" : "composite"})`);
      return true;
    }
    if (head === "emirp") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 10 || n > 1e9) {
        print(paneId, t("term.usageEmirp", { n: "emirp <n>" }));
        return true;
      }
      const isPrime = (x: number) => {
        if (x < 2) return false;
        for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
        return true;
      };
      const rev = parseInt([...String(n)].reverse().join(""), 10);
      print(paneId, isPrime(n) && rev !== n && isPrime(rev) ? `${n} is emirp (reverse ${rev})` : `${n} is not emirp`);
      return true;
    }
    if (head === "moran") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1) {
        print(paneId, t("term.usageMoran", { n: "moran <n>" }));
        return true;
      }
      const s = [...String(n)].reduce((a, c) => a + parseInt(c, 10), 0);
      if (n % s !== 0) {
        print(paneId, `${n} is not harshad (no Moran)`);
        return true;
      }
      const q = n / s;
      let prime = q > 1;
      for (let i = 2; i * i <= q; i++) {
        if (q % i === 0) { prime = false; break; }
      }
      print(paneId, prime ? `${n} is Moran (quotient ${q})` : `${n} harshad but not Moran (quotient ${q})`);
      return true;
    }
    if (head === "smith") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 4 || n > 1e7) {
        print(paneId, t("term.usageSmith", { n: "smith <n>" }));
        return true;
      }
      const dsum = (x: number) => [...String(x)].reduce((a, c) => a + parseInt(c, 10), 0);
      let x = n;
      let fsum = 0;
      let d = 2;
      let composite = false;
      while (d * d <= x) {
        while (x % d === 0) {
          fsum += dsum(d);
          x = Math.floor(x / d);
          composite = composite || d !== n;
        }
        d += d === 2 ? 1 : 2;
      }
      if (x > 1) { fsum += dsum(x); composite = composite || x !== n; }
      print(paneId, composite && fsum === dsum(n) ? `${n} is Smith` : `${n} is not Smith`);
      return true;
    }
    if (head === "armstrong") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!q || !/^\d{1,19}$/.test(q)) {
        print(paneId, t("term.usageArmstrong", { n: "armstrong <n>" }));
        return true;
      }
      const p = q.length;
      let sum = 0;
      for (const c of q) sum += parseInt(c, 10) ** p;
      print(paneId, sum === parseInt(q, 10) ? `${q} is Armstrong` : `${q} is not Armstrong`);
      return true;
    }
    if (head === "happy") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 1) {
        print(paneId, t("term.usageHappy", { n: "happy <n>" }));
        return true;
      }
      let x = n;
      let steps = 0;
      const seen = new Set<number>();
      while (x !== 1 && !seen.has(x) && steps < 1000) {
        seen.add(x);
        x = [...String(x)].reduce((a, c) => a + parseInt(c, 10) ** 2, 0);
        steps++;
      }
      print(paneId, x === 1 ? `${n} is happy (${steps} steps)` : `${n} is not happy`);
      return true;
    }
    if (head === "kaprekar") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!/^\d{4}$/.test(q) || new Set(q).size === 1) {
        print(paneId, t("term.usageKaprekar", { n: "kaprekar <n>" }));
        return true;
      }
      const chain = [q];
      let s = q;
      while (s !== "6174" && chain.length < 10) {
        const asc = [...s].sort().join("");
        const desc = [...asc].reverse().join("");
        s = String(parseInt(desc, 10) - parseInt(asc, 10)).padStart(4, "0");
        chain.push(s);
      }
      print(paneId, chain.join(" → "));
      return true;
    }
    if (head === "evil") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0) {
        print(paneId, t("term.usageEvil", { n: "evil <n>" }));
        return true;
      }
      const ones = n.toString(2).split("").filter((c) => c === "1").length;
      print(paneId, `${n} is ${ones % 2 === 0 ? "evil" : "odious"} (${ones} ones)`);
      return true;
    }
    if (head === "gray") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 65535) {
        print(paneId, t("term.usageGray", { n: "gray <n>" }));
        return true;
      }
      const g = n ^ (n >> 1);
      print(paneId, `${g} (${g.toString(2).padStart(8, "0")})`);
      return true;
    }
    if (head === "ungray") {
      const q = arg.trim().replace(/\s+/g, "");
      const n = /^[01]+$/.test(q) ? parseInt(q, 2) : parseInt(q, 10);
      if (Number.isNaN(n) || n < 0 || n > 65535) {
        print(paneId, t("term.usageUngray", { n: "ungray <g>" }));
        return true;
      }
      let b = 0;
      for (let g = n; g; g >>= 1) b ^= g;
      print(paneId, `${b}`);
      return true;
    }
    if (head === "twoscomp") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!/^[01]{8}$/.test(q)) {
        print(paneId, t("term.usageTwoscomp", { n: "twoscomp <bits>" }));
        return true;
      }
      const v = parseInt(q, 2);
      print(paneId, `${q} = ${q[0] === "1" ? v - 256 : v}`);
      return true;
    }
    if (head === "bcd") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!q || !/^\d{1,10}$/.test(q)) {
        print(paneId, t("term.usageBcd", { n: "bcd <n>" }));
        return true;
      }
      print(paneId, [...q].map((d) => parseInt(d, 10).toString(2).padStart(4, "0")).join(" "));
      return true;
    }
    if (head === "gmean") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x) || x <= 0)) {
        print(paneId, t("term.usageGmean", { n: "gmean <nums...>" }));
        return true;
      }
      print(paneId, `${Math.exp(nums.reduce((a, b) => a + Math.log(b), 0) / nums.length)} (n=${nums.length})`);
      return true;
    }
    if (head === "hmean") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x) || x <= 0)) {
        print(paneId, t("term.usageHmean", { n: "hmean <nums...>" }));
        return true;
      }
      print(paneId, `${nums.length / nums.reduce((a, b) => a + 1 / b, 0)} (n=${nums.length})`);
      return true;
    }
    if (head === "midrange") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageMidrange", { n: "midrange <nums...>" }));
        return true;
      }
      print(paneId, `${(Math.min(...nums) + Math.max(...nums)) / 2}`);
      return true;
    }
    if (head === "zscore") {
      const parts = arg.split(/[\s,]+/).filter(Boolean);
      const x = Number(parts[0] ?? "");
      const nums = parts.slice(1).map(Number);
      if (Number.isNaN(x) || nums.length < 2 || nums.some((v) => Number.isNaN(v))) {
        print(paneId, t("term.usageZscore", { n: "zscore <x> <nums...>" }));
        return true;
      }
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd = Math.sqrt(nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length);
      if (sd === 0) {
        print(paneId, "undefined (sd=0)");
        return true;
      }
      print(paneId, `z=${((x - m) / sd).toFixed(3)} (mean ${m})`);
      return true;
    }
    if (head === "pv") {
      const [fS, rS, yS] = arg.split(/\s+/).filter(Boolean);
      const fv = parseFloat(fS ?? "");
      const r = parseFloat((rS ?? "").replace(/%$/, "")) / 100;
      const yrs = parseFloat(yS ?? "");
      if (!fv || fv <= 0 || Number.isNaN(r) || r < 0 || !yrs || yrs < 0) {
        print(paneId, t("term.usagePv", { n: "pv <fv> <rate%> <yrs>" }));
        return true;
      }
      print(paneId, `${(fv / (1 + r) ** yrs).toFixed(2)}`);
      return true;
    }
    if (head === "annuity") {
      const [pS, rS, nS] = arg.split(/\s+/).filter(Boolean);
      const pmt = parseFloat(pS ?? "");
      const r = parseFloat((rS ?? "").replace(/%$/, "")) / 100;
      const n = parseInt(nS ?? "", 10);
      if (!pmt || pmt <= 0 || Number.isNaN(r) || r < 0 || !n || n <= 0) {
        print(paneId, t("term.usageAnnuity", { n: "annuity <pmt> <rate%> <n>" }));
        return true;
      }
      print(paneId, `${r === 0 ? (pmt * n).toFixed(2) : ((pmt * ((1 + r) ** n - 1)) / r).toFixed(2)}`);
      return true;
    }
    if (head === "inflation") {
      const [aS, rS, yS] = arg.split(/\s+/).filter(Boolean);
      const amt = parseFloat(aS ?? "");
      const r = parseFloat((rS ?? "").replace(/%$/, "")) / 100;
      const yrs = parseFloat(yS ?? "");
      if (!amt || amt <= 0 || Number.isNaN(r) || r < 0 || !yrs || yrs < 0) {
        print(paneId, t("term.usageInflation", { n: "inflation <amt> <rate%> <yrs>" }));
        return true;
      }
      print(paneId, `${(amt * (1 + r) ** yrs).toFixed(2)}`);
      return true;
    }
    if (head === "hourly") {
      const sal = parseFloat(arg.trim());
      if (!sal || sal <= 0) {
        print(paneId, t("term.usageHourly", { n: "hourly <salary>" }));
        return true;
      }
      print(paneId, `$${(sal / 2080).toFixed(2)}/hour`);
      return true;
    }
    if (head === "bodyfat") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const waist = parseFloat(parts[0] ?? "");
      const neck = parseFloat(parts[1] ?? "");
      const h = parseFloat(parts[2] ?? "");
      const maybeLast = parts[parts.length - 1].toLowerCase();
      const male = !maybeLast.startsWith("f");
      const hip = male ? 0 : parseFloat(parts[3] ?? "");
      if (!waist || !neck || !h || waist <= 0 || neck <= 0 || h <= 0 || waist <= neck || (!male && (!hip || hip <= 0))) {
        print(paneId, t("term.usageBodyfat", { n: "bodyfat <waist> <neck> <h> [hip] <m|f>" }));
        return true;
      }
      const cm = (x: number) => x / 2.54;
      const bf = male ? 86.01 * Math.log10(cm(waist) - cm(neck)) - 70.041 * Math.log10(cm(h)) + 36.76 : 163.205 * Math.log10(cm(waist) + cm(hip) - cm(neck)) - 97.684 * Math.log10(cm(h)) - 78.387;
      print(paneId, `${bf.toFixed(1)}% (Navy, cm)`);
      return true;
    }
    if (head === "rockport") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const mins = parseFloat(parts[0] ?? "");
      const hr = parseFloat(parts[1] ?? "");
      const age = parseInt(parts[2] ?? "", 10);
      const kg = parseFloat(parts[3] ?? "");
      const male = ((parts[4] ?? "m").toLowerCase().startsWith("m"));
      if (!mins || mins <= 0 || !hr || hr <= 0 || !age || age <= 0 || !kg || kg <= 0) {
        print(paneId, t("term.usageRockport", { n: "rockport <min> <hr> <age> <kg> [m|f]" }));
        return true;
      }
      const vo2 = 132.853 - 0.0769 * kg * 2.20462 - 0.3877 * age + (male ? 6.315 : 0) - 3.2649 * mins - 0.1565 * hr;
      print(paneId, `VO2max ~${vo2.toFixed(1)} ml/kg/min`);
      return true;
    }
    if (head === "mlk") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageMlk", { n: "mlk <year>" }));
        return true;
      }
      const d = new Date(y, 0, 1);
      d.setDate(1 + ((1 - d.getDay() + 7) % 7) + 14);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "memorial") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageMemorial", { n: "memorial <year>" }));
        return true;
      }
      const d = new Date(y, 4, 31);
      while (d.getDay() !== 1) d.setDate(d.getDate() - 1);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "labor") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageLabor", { n: "labor <year>" }));
        return true;
      }
      const d = new Date(y, 8, 1);
      d.setDate(1 + ((1 - d.getDay() + 7) % 7));
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "sunrise") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const d = parts[0] ? new Date(parts[0]) : new Date();
      const lat = parseFloat(parts[1] ?? "");
      const lon = parseFloat(parts[2] ?? "");
      if (Number.isNaN(d.getTime()) || Number.isNaN(lat) || Math.abs(lat) > 90 || Number.isNaN(lon) || Math.abs(lon) > 180) {
        print(paneId, t("term.usageSunrise", { n: "sunrise <date> <lat> <lon>" }));
        return true;
      }
      const rad = (x: number) => (x * Math.PI) / 180;
      const deg = (x: number) => (x * 180) / Math.PI;
      const start = Date.UTC(d.getFullYear(), 0, 0);
      const now = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      const N = Math.floor((now - start) / 864e5);
      const lngHour = lon / 15;
      const tRise = N + (6 - lngHour) / 24;
      const M = 0.9856 * tRise - 3.289;
      let L = M + 1.916 * Math.sin(rad(M)) + 0.02 * Math.sin(rad(2 * M)) + 282.634;
      L = ((L % 360) + 360) % 360;
      let RA = deg(Math.atan(0.91764 * Math.tan(rad(L))));
      RA = ((RA % 360) + 360) % 360;
      RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90;
      RA /= 15;
      const sinDec = 0.39782 * Math.sin(rad(L));
      const cosDec = Math.cos(Math.asin(sinDec));
      const cosH = (Math.cos(rad(90.833)) - sinDec * Math.sin(rad(lat))) / (cosDec * Math.cos(rad(lat)));
      if (cosH > 1 || cosH < -1) {
        print(paneId, cosH > 1 ? "polar night" : "midnight sun");
        return true;
      }
      const H = 360 - deg(Math.acos(cosH));
      const T = H / 15 + RA - 0.06571 * tRise - 6.622;
      let UT = T - lngHour;
      UT = ((UT % 24) + 24) % 24;
      const hh = Math.floor(UT);
      const mm = Math.floor((UT - hh) * 60);
      print(paneId, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} UTC`);
      return true;
    }
    if (head === "sunset") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const d = parts[0] ? new Date(parts[0]) : new Date();
      const lat = parseFloat(parts[1] ?? "");
      const lon = parseFloat(parts[2] ?? "");
      if (Number.isNaN(d.getTime()) || Number.isNaN(lat) || Math.abs(lat) > 90 || Number.isNaN(lon) || Math.abs(lon) > 180) {
        print(paneId, t("term.usageSunset", { n: "sunset <date> <lat> <lon>" }));
        return true;
      }
      const rad = (x: number) => (x * Math.PI) / 180;
      const deg = (x: number) => (x * 180) / Math.PI;
      const start = Date.UTC(d.getFullYear(), 0, 0);
      const now = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      const N = Math.floor((now - start) / 864e5);
      const lngHour = lon / 15;
      const tSet = N + (18 - lngHour) / 24;
      const M = 0.9856 * tSet - 3.289;
      let L = M + 1.916 * Math.sin(rad(M)) + 0.02 * Math.sin(rad(2 * M)) + 282.634;
      L = ((L % 360) + 360) % 360;
      let RA = deg(Math.atan(0.91764 * Math.tan(rad(L))));
      RA = ((RA % 360) + 360) % 360;
      RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90;
      RA /= 15;
      const sinDec = 0.39782 * Math.sin(rad(L));
      const cosDec = Math.cos(Math.asin(sinDec));
      const cosH = (Math.cos(rad(90.833)) - sinDec * Math.sin(rad(lat))) / (cosDec * Math.cos(rad(lat)));
      if (cosH > 1 || cosH < -1) {
        print(paneId, cosH > 1 ? "polar night" : "midnight sun");
        return true;
      }
      const H = deg(Math.acos(cosH));
      const T = H / 15 + RA - 0.06571 * tSet - 6.622;
      let UT = T - lngHour;
      UT = ((UT % 24) + 24) % 24;
      const hh = Math.floor(UT);
      const mm = Math.floor((UT - hh) * 60);
      print(paneId, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} UTC`);
      return true;
    }
    if (head === "destpoint") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (nums.length !== 4 || nums.some((x) => Number.isNaN(x)) || Math.abs(nums[0]) > 90 || Math.abs(nums[1]) > 180) {
        print(paneId, t("term.usageDestpoint", { n: "destpoint <la> <lo> <brng> <km>" }));
        return true;
      }
      const R = 6371.0088;
      const rad = (x: number) => (x * Math.PI) / 180;
      const deg = (x: number) => (x * 180) / Math.PI;
      const dr = nums[3] / R;
      const la1 = rad(nums[0]);
      const lo1 = rad(nums[1]);
      const br = rad(nums[2]);
      const la2 = Math.asin(Math.sin(la1) * Math.cos(dr) + Math.cos(la1) * Math.sin(dr) * Math.cos(br));
      const lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(dr) * Math.cos(la1), Math.cos(dr) - Math.sin(la1) * Math.sin(la2));
      print(paneId, `${deg(la2).toFixed(4)}, ${(((deg(lo2) + 540) % 360) - 180).toFixed(4)}`);
      return true;
    }
    if (head === "halflife") {
      const [aS, hS, tS] = arg.split(/\s+/).filter(Boolean);
      const amt = parseFloat(aS ?? "");
      const half = parseFloat(hS ?? "");
      const tm = parseFloat(tS ?? "");
      if (!amt || amt <= 0 || !half || half <= 0 || Number.isNaN(tm) || tm < 0) {
        print(paneId, t("term.usageHalflife", { n: "halflife <amt> <half> <t>" }));
        return true;
      }
      print(paneId, `${(amt * 0.5 ** (tm / half)).toFixed(3)} left`);
      return true;
    }
    if (head === "ke") {
      const [mS, vS] = arg.split(/\s+/).filter(Boolean);
      const m = parseFloat(mS ?? "");
      const v = parseFloat(vS ?? "");
      if (!m || m <= 0 || Number.isNaN(v)) {
        print(paneId, t("term.usageKe", { n: "ke <m> <v>" }));
        return true;
      }
      print(paneId, `${(0.5 * m * v * v).toFixed(2)} J`);
      return true;
    }
    if (head === "pe") {
      const [mS, hS] = arg.split(/\s+/).filter(Boolean);
      const m = parseFloat(mS ?? "");
      const h = parseFloat(hS ?? "");
      if (!m || m <= 0 || !h || h <= 0) {
        print(paneId, t("term.usagePe", { n: "pe <m> <h>" }));
        return true;
      }
      print(paneId, `${(m * 9.81 * h).toFixed(2)} J`);
      return true;
    }
    if (head === "ohms") {
      const [vS, iS] = arg.split(/\s+/).filter(Boolean);
      const v = parseFloat(vS ?? "");
      const i = parseFloat(iS ?? "");
      if (Number.isNaN(v) || !i || i <= 0) {
        print(paneId, t("term.usageOhms", { n: "ohms <v> <i>" }));
        return true;
      }
      print(paneId, `R=${(v / i).toFixed(2)}Ω P=${(v * i).toFixed(2)}W`);
      return true;
    }
    if (head === "hydration") {
      const [fS, wS] = arg.split(/\s+/).filter(Boolean);
      const f = parseFloat(fS ?? "");
      const w = parseFloat(wS ?? "");
      if (!f || f <= 0 || !w || w <= 0) {
        print(paneId, t("term.usageHydration", { n: "hydration <flour> <water>" }));
        return true;
      }
      print(paneId, `${((w / f) * 100).toFixed(1)}% hydration`);
      return true;
    }
    if (head === "scaler") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const f = parseFloat(parts[0] ?? "");
      const qtys = parts.slice(1).map(Number);
      if (!f || f <= 0 || !qtys.length || qtys.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageScaler", { n: "scaler <f> <qty...>" }));
        return true;
      }
      print(paneId, qtys.map((q) => `${q * f}`).join(", "));
      return true;
    }
    if (head === "dotcase") {
      if (!arg.trim()) {
        print(paneId, t("term.usageDotcase", { n: "dotcase <text>" }));
        return true;
      }
      print(paneId, arg.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join("."));
      return true;
    }
    if (head === "pathcase") {
      if (!arg.trim()) {
        print(paneId, t("term.usagePathcase", { n: "pathcase <text>" }));
        return true;
      }
      print(paneId, arg.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join("/"));
      return true;
    }
    if (head === "sentencecase") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSentencecase", { n: "sentencecase <text>" }));
        return true;
      }
      const s = arg.toLowerCase();
      print(paneId, s.charAt(0).toUpperCase() + s.slice(1).replace(/([.!?]\s+)([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase()));
      return true;
    }
    if (head === "warcard") {
      const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King", "Ace"];
      const suits: Array<[string, string]> = [["♠", "Spades"], ["♥", "Hearts"], ["♦", "Diamonds"], ["♣", "Clubs"]];
      const rnd = new Uint8Array(2);
      crypto.getRandomValues(rnd);
      print(paneId, `${ranks[rnd[0] % 13]} of ${suits[rnd[1] % 4][1]} ${suits[rnd[1] % 4][0]}`);
      return true;
    }
    if (head === "craps") {
      const rnd = new Uint8Array(64);
      crypto.getRandomValues(rnd);
      let ri = 0;
      const die = () => (rnd[ri++ % rnd.length] % 6) + 1;
      const come = die() + die();
      if (come === 7 || come === 11) {
        print(paneId, `${come} — natural, pass wins`);
        return true;
      }
      if (come === 2 || come === 3 || come === 12) {
        print(paneId, `${come} — craps, pass loses`);
        return true;
      }
      const rolls = [come];
      let p = 0;
      let guard = 0;
      while (guard++ < 30) {
        p = die() + die();
        rolls.push(p);
        if (p === come || p === 7) break;
      }
      print(paneId, p === come ? `${rolls.join(" → ")} — point hit, pass wins` : `${rolls.join(" → ")} — seven out, pass loses`);
      return true;
    }
    if (head === "interval") {
      const parts = arg.trim().toUpperCase().split(/\s+/).filter(Boolean);
      const parse = (s: string): number | null => {
        const m = s.match(/^([A-G])([#B]?)(-?\d+)$/);
        if (!m) return null;
        const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
        return 12 * (parseInt(m[3], 10) + 1) + base[m[1]] + (m[2] === "#" ? 1 : m[2] === "B" ? -1 : 0);
      };
      const a = parts[0] === undefined ? null : parse(parts[0]);
      const b = parts[1] === undefined ? null : parse(parts[1]);
      if (a === null || b === null) {
        print(paneId, t("term.usageInterval", { n: "interval <n1> <n2>" }));
        return true;
      }
      const d = Math.abs(b - a);
      const names = ["unison", "minor 2nd", "major 2nd", "minor 3rd", "major 3rd", "perfect 4th", "tritone", "perfect 5th", "minor 6th", "major 6th", "minor 7th", "major 7th", "octave"];
      const label = d <= 12 ? names[d] : `${names[d % 12]} + ${Math.floor(d / 12)} oct`;
      print(paneId, `${d} semitones (${label})`);
      return true;
    }
    if (head === "dof") {
      const [fS, nS, cS, dS] = arg.split(/\s+/).filter(Boolean);
      const f = parseFloat(fS ?? "");
      const n = parseFloat(nS ?? "");
      const c = parseFloat(cS ?? "");
      const d = parseFloat(dS ?? "");
      if (!f || f <= 0 || !n || n <= 0 || !c || c <= 0 || !d || d <= 0) {
        print(paneId, t("term.usageDof", { n: "dof <f> <n> <c> <d>" }));
        return true;
      }
      const H = (f * f) / (n * c) + f;
      const dm = d * 1000;
      const near = (H * dm) / (H + (dm - f));
      const far = dm >= H ? Infinity : (H * dm) / (H - (dm - f));
      print(paneId, `H=${(H / 1000).toFixed(2)}m near=${(near / 1000).toFixed(2)}m far=${far === Infinity ? "∞" : `${(far / 1000).toFixed(2)}m`}`);
      return true;
    }
    if (head === "hexkey") {
      const n = Math.min(64, Math.max(1, parseInt(arg.trim(), 10) || 16));
      const rnd = new Uint8Array(n);
      crypto.getRandomValues(rnd);
      print(paneId, [...rnd].map((x) => x.toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "randcolor") {
      const rnd = new Uint8Array(3);
      crypto.getRandomValues(rnd);
      const s = [...rnd].map((x) => x.toString(16).padStart(2, "0")).join("");
      const table: Array<[string, string]> = [["black", "000000"], ["white", "ffffff"], ["red", "ff0000"], ["lime", "00ff00"], ["blue", "0000ff"], ["yellow", "ffff00"], ["cyan", "00ffff"], ["magenta", "ff00ff"], ["orange", "ffa500"], ["purple", "800080"], ["teal", "008080"], ["pink", "ffc0cb"], ["brown", "a52a2a"], ["gray", "808080"], ["navy", "000080"], ["olive", "808000"]];
      const rgb = [0, 2, 4].map((k) => parseInt(s.slice(k, k + 2), 16));
      let best = "";
      let bestD = Infinity;
      for (const [name, hex] of table) {
        const c = [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
        const dd = Math.hypot(rgb[0] - c[0], rgb[1] - c[1], rgb[2] - c[2]);
        if (dd < bestD) { bestD = dd; best = name; }
      }
      print(paneId, `#${s} (~${best})`);
      return true;
    }
    if (head === "gamesback") {
      const [aS, bS, cS, dS] = arg.split(/\s+/).filter(Boolean);
      const nums = [aS, bS, cS, dS].map((x) => parseInt(x ?? "", 10));
      if (nums.some((x) => Number.isNaN(x) || x < 0)) {
        print(paneId, t("term.usageGamesback", { n: "gamesback <w1> <l1> <w2> <l2>" }));
        return true;
      }
      print(paneId, `${((nums[0] - nums[2] + (nums[3] - nums[1])) / 2).toFixed(1)} GB`);
      return true;
    }
    if (head === "issn") {
      const digits = arg.replace(/[\s-]+/g, "");
      if (!/^\d{7}[\dX]$/.test(digits)) {
        print(paneId, t("term.usageIssn", { n: "issn <digits>" }));
        return true;
      }
      let sum = 0;
      for (let i = 0; i < 7; i++) sum += parseInt(digits[i], 10) * (8 - i);
      const need = (11 - (sum % 11)) % 11;
      const got = digits[7] === "X" ? 10 : parseInt(digits[7], 10);
      print(paneId, got === need ? "valid ISSN" : `invalid ISSN (check digit should be ${need === 10 ? "X" : need})`);
      return true;
    }
    if (head === "swift") {
      const code = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(code)) {
        print(paneId, t("term.usageSwift", { n: "swift <code>" }));
        return true;
      }
      print(paneId, `valid structure (${code.slice(0, 4)} ${code.slice(4, 6)} ${code.slice(6, 8)}${code.length === 11 ? ` ${code.slice(8)}` : ""})`);
      return true;
    }
    if (head === "isin") {
      const code = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z]{2}[A-Z0-9]{10}$/.test(code)) {
        print(paneId, t("term.usageIsin", { n: "isin <code>" }));
        return true;
      }
      const digits = code.split("").map((c) => (/[0-9]/.test(c) ? c : String(c.charCodeAt(0) - 55))).join("");
      let sum = 0;
      let dbl = false;
      for (let i = digits.length - 1; i >= 0; i--) {
        let d = parseInt(digits[i], 10);
        if (dbl) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
        dbl = !dbl;
      }
      print(paneId, sum % 10 === 0 ? "valid ISIN" : "invalid ISIN");
      return true;
    }
    if (head === "semaphore") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSemaphore", { n: "semaphore <text>" }));
        return true;
      }
      const table: Record<string, string> = { a: "low-L + low-R", b: "low-L + horiz-L", c: "low-L + high-L", d: "low-L + up-R", e: "low-L + high-R", f: "low-L + horiz-R", g: "low-L + low-R2", h: "horiz-L + up-R", i: "up-L + up-R", j: "up-R + high-R", k: "low-L + down", l: "low-L + out-L", m: "low-L + out-R", n: "low-L + down-R", o: "horiz-L + high-L", p: "horiz-L + up-R2", q: "horiz-L + high-R", r: "horiz-L + horiz-R", s: "horiz-L + out-R", t: "up-L + horiz-L", u: "up-L + high-L", v: "up-R? rest", w: "high-L + high-R", x: "out-L + down", y: "low-L2 + horiz-L", z: "out-R + down-R", " ": "rest" };
      print(paneId, [...arg.toLowerCase()].map((c) => table[c] ?? "?").join(" | "));
      return true;
    }
    if (head === "runic") {
      if (!arg) {
        print(paneId, t("term.usageRunic", { n: "runic <text>" }));
        return true;
      }
      const map: Record<string, string> = { a: "ᚨ", b: "ᛒ", c: "ᚲ", d: "ᛞ", e: "ᛖ", f: "ᚠ", g: "ᚷ", h: "ᚺ", i: "ᛁ", j: "ᛃ", k: "ᚲ", l: "ᛚ", m: "ᛗ", n: "ᚾ", o: "ᛟ", p: "ᛈ", q: "ᚲ", r: "ᚱ", s: "ᛊ", t: "ᛏ", u: "ᚢ", v: "ᚹ", w: "ᚹ", x: "ᛪ", y: "ᚤ", z: "ᛉ", " ": " " };
      print(paneId, arg.toLowerCase().split("").map((c) => map[c] ?? c).join(""));
      return true;
    }
    if (head === "blackjack") {
      const cards = arg.split(/\s+/).filter(Boolean).map((c) => c.toUpperCase());
      if (!cards.length || cards.some((c) => !/^(A|[2-9]|10|J|Q|K)$/.test(c))) {
        print(paneId, t("term.usageBlackjack", { n: "blackjack <cards...>" }));
        return true;
      }
      let total = 0;
      let aces = 0;
      for (const c of cards) {
        if (c === "A") { aces++; total += 11; }
        else if (["J", "Q", "K"].includes(c)) total += 10;
        else total += parseInt(c, 10);
      }
      let soft = aces > 0;
      while (total > 21 && aces > 0) { total -= 10; aces--; if (aces === 0) soft = false; }
      print(paneId, total > 21 ? `${total} bust` : `${total}${soft ? " soft" : ""}`);
      return true;
    }
    if (head === "padovan") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 70) {
        print(paneId, t("term.usagePadovan", { n: "padovan <n>" }));
        return true;
      }
      let a = 1;
      let b = 1;
      let c = 1;
      for (let i = 0; i < n; i++) { const t2 = a + b; a = b; b = c; c = t2; }
      void c;
      print(paneId, `P(${n})=${n === 0 || n === 1 || n === 2 ? 1 : a}`);
      return true;
    }
    if (head === "jacobsthal") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 50) {
        print(paneId, t("term.usageJacobsthal", { n: "jacobsthal <n>" }));
        return true;
      }
      let a = 0;
      let b = 1;
      for (let i = 0; i < n; i++) { const t2 = b + 2 * a; a = b; b = t2; }
      print(paneId, `J(${n})=${a}`);
      return true;
    }
    if (head === "perrin") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 60) {
        print(paneId, t("term.usagePerrin", { n: "perrin <n>" }));
        return true;
      }
      let a = 3;
      let b = 0;
      let c = 2;
      for (let i = 0; i < n; i++) { const t2 = a + b; a = b; b = c; c = t2; }
      print(paneId, `P(${n})=${a}`);
      return true;
    }
    if (head === "tribonacci") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 60) {
        print(paneId, t("term.usageTribonacci", { n: "tribonacci <n>" }));
        return true;
      }
      let a = 0;
      let b = 0;
      let c = 1;
      for (let i = 0; i < n; i++) { const t2 = a + b + c; a = b; b = c; c = t2; }
      print(paneId, `T(${n})=${a}`);
      return true;
    }
    if (head === "leonardo") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 60) {
        print(paneId, t("term.usageLeonardo", { n: "leonardo <n>" }));
        return true;
      }
      let a = 1;
      let b = 1;
      for (let i = 0; i < n; i++) { const t2 = a + b + 1; a = b; b = t2; }
      print(paneId, `L(${n})=${a}`);
      return true;
    }
    if (head === "cullen") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 25) {
        print(paneId, t("term.usageCullen", { n: "cullen <n>" }));
        return true;
      }
      print(paneId, `C(${n})=${n * 2 ** n + 1}`);
      return true;
    }
    if (head === "woodall") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 25) {
        print(paneId, t("term.usageWoodall", { n: "woodall <n>" }));
        return true;
      }
      print(paneId, `W(${n})=${n * 2 ** n - 1}`);
      return true;
    }
    if (head === "centeredhex") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 1e6) {
        print(paneId, t("term.usageCenteredhex", { n: "centeredhex <n>" }));
        return true;
      }
      print(paneId, `${3 * n * (n - 1) + 1}`);
      return true;
    }
    if (head === "columbus") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageColumbus", { n: "columbus <year>" }));
        return true;
      }
      const d = new Date(y, 9, 1);
      d.setDate(1 + ((1 - d.getDay() + 7) % 7) + 7);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "election") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageElection", { n: "election <year>" }));
        return true;
      }
      const d = new Date(y, 10, 1);
      d.setDate(1 + ((1 - d.getDay() + 7) % 7) + 1);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Tuesday)`);
      return true;
    }
    if (head === "depreciate") {
      const [cS, sS, lS] = arg.split(/\s+/).filter(Boolean);
      const cost = parseFloat(cS ?? "");
      const salv = parseFloat(sS ?? "");
      const life = parseInt(lS ?? "", 10);
      if (!cost || cost <= 0 || Number.isNaN(salv) || salv < 0 || salv >= cost || !life || life < 1 || life > 30) {
        print(paneId, t("term.usageDepreciate", { n: "depreciate <cost> <salv> <life>" }));
        return true;
      }
      const annual = (cost - salv) / life;
      print(paneId, `annual ${annual.toFixed(2)}`);
      let book = cost;
      for (let i = 1; i <= life; i++) {
        book -= annual;
        print(paneId, `y${i}: book ${Math.max(0, book).toFixed(2)}`);
      }
      return true;
    }
    if (head === "markup") {
      const [cS, pS] = arg.split(/\s+/).filter(Boolean);
      const cost = parseFloat(cS ?? "");
      const pct = parseFloat((pS ?? "").replace(/%$/, ""));
      if (!cost || cost <= 0 || Number.isNaN(pct) || pct < 0) {
        print(paneId, t("term.usageMarkup", { n: "markup <cost> <pct>" }));
        return true;
      }
      print(paneId, `${(cost * (1 + pct / 100)).toFixed(2)}`);
      return true;
    }
    if (head === "margin") {
      const [pS, cS] = arg.split(/\s+/).filter(Boolean);
      const price = parseFloat(pS ?? "");
      const cost = parseFloat(cS ?? "");
      if (!price || price <= 0 || Number.isNaN(cost) || cost < 0 || cost >= price) {
        print(paneId, t("term.usageMargin", { n: "margin <price> <cost>" }));
        return true;
      }
      print(paneId, `${(((price - cost) / price) * 100).toFixed(2)}%`);
      return true;
    }
    if (head === "bmiprime") {
      const bmi = parseFloat(arg.trim());
      if (!bmi || bmi <= 0) {
        print(paneId, t("term.usageBmiprime", { n: "bmiprime <bmi>" }));
        return true;
      }
      print(paneId, `${(bmi / 25).toFixed(2)}`);
      return true;
    }
    if (head === "whr") {
      const [wS, hS] = arg.split(/\s+/).filter(Boolean);
      const w = parseFloat(wS ?? "");
      const h = parseFloat(hS ?? "");
      if (!w || w <= 0 || !h || h <= 0) {
        print(paneId, t("term.usageWhr", { n: "whr <waist> <hip>" }));
        return true;
      }
      const r = w / h;
      print(paneId, `${r.toFixed(2)} (${r < 0.85 ? "low" : r < 0.9 ? "moderate" : "high"} risk)`);
      return true;
    }
    if (head === "pasta") {
      const n = parseFloat(arg.trim());
      if (!n || n <= 0 || n > 100) {
        print(paneId, t("term.usagePasta", { n: "pasta <servings>" }));
        return true;
      }
      print(paneId, `${n * 100}g pasta + ${(n).toFixed(1)}L water + ${(n * 10).toFixed(0)}g salt`);
      return true;
    }
    if (head === "rice") {
      const n = parseFloat(arg.trim());
      if (!n || n <= 0 || n > 100) {
        print(paneId, t("term.usageRice", { n: "rice <cups>" }));
        return true;
      }
      print(paneId, `${n} cups rice + ${(n * 1.5).toFixed(1)} cups water, 15 min`);
      return true;
    }
    if (head === "magicnumber") {
      const [aS, bS, cS, dS] = arg.split(/\s+/).filter(Boolean);
      const nums = [aS, bS, cS, dS].map((x) => parseInt(x ?? "", 10));
      if (nums.some((x) => Number.isNaN(x) || x < 0)) {
        print(paneId, t("term.usageMagicnumber", { n: "magicnumber <w1> <l1> <w2> <l2>" }));
        return true;
      }
      print(paneId, `${163 - nums[0] - nums[3]} to clinch`);
      return true;
    }
    if (head === "pythag") {
      const [rS, aS] = arg.split(/\s+/).filter(Boolean);
      const rs = parseFloat(rS ?? "");
      const ra = parseFloat(aS ?? "");
      if (!rs || rs < 0 || !ra || ra < 0 || (rs === 0 && ra === 0)) {
        print(paneId, t("term.usagePythag", { n: "pythag <rs> <ra>" }));
        return true;
      }
      print(paneId, `${((rs * rs) / (rs * rs + ra * ra)).toFixed(3)}`);
      return true;
    }
    if (head === "fifths") {
      const q = arg.trim().toLowerCase();
      const table: Record<string, [string, string]> = { c: ["0", "A minor"], g: ["1#", "E minor"], d: ["2#", "B minor"], a: ["3#", "F# minor"], e: ["4#", "C# minor"], b: ["5#", "G# minor"], "f#": ["6#", "D# minor"], "c#": ["7#", "A# minor"], f: ["1b", "D minor"], bb: ["2b", "G minor"], eb: ["3b", "C minor"], ab: ["4b", "F minor"], db: ["5b", "Bb minor"], gb: ["6b", "Eb minor"], cb: ["7b", "Ab minor"] };
      const norm = q.replace("#", "#").replace("♯", "#").replace("b", "b");
      if (!table[norm]) {
        print(paneId, t("term.usageFifths", { n: "fifths <key>" }));
        return true;
      }
      print(paneId, `${table[norm][0]} — relative ${table[norm][1]}`);
      return true;
    }
    if (head === "notename") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 127) {
        print(paneId, t("term.usageNotename", { n: "notename <midi>" }));
        return true;
      }
      const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      print(paneId, `${names[n % 12]}${Math.floor(n / 12) - 1} (${(440 * 2 ** ((n - 69) / 12)).toFixed(2)} Hz)`);
      return true;
    }
    if (head === "ev") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = parseFloat(parts[0] ?? "");
      const tm = parseFloat(parts[1] ?? "");
      const iso = parts[2] === undefined ? 100 : parseFloat(parts[2]);
      if (!n || n <= 0 || !tm || tm <= 0 || !iso || iso <= 0) {
        print(paneId, t("term.usageEv", { n: "ev <n> <t> [iso]" }));
        return true;
      }
      print(paneId, `EV ${(Math.log2((n * n) / tm) - Math.log2(iso / 100)).toFixed(1)} (ISO ${iso})`);
      return true;
    }
    if (head === "stutter") {
      const words = arg.split(/\s+/).filter(Boolean);
      if (!words.length) {
        print(paneId, t("term.usageStutter", { n: "stutter <text>" }));
        return true;
      }
      print(paneId, words.map((w) => `${w[0]}-${w[0]}-${w}`).join(" "));
      return true;
    }
    if (head === "shuffledeck") {
      const suits = ["♠", "♥", "♦", "♣"];
      const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
      const deck: string[] = [];
      for (const s of suits) for (const r of ranks) deck.push(`${r}${s}`);
      const rnd = new Uint32Array(deck.length * 2);
      crypto.getRandomValues(rnd);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = rnd[i] % (i + 1);
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      for (let i = 0; i < 4; i++) print(paneId, deck.slice(i * 13, i * 13 + 13).join(" "));
      return true;
    }
    if (head === "doors3") {
      const rnd = new Uint8Array(3);
      crypto.getRandomValues(rnd);
      const car = (rnd[0] % 3) + 1;
      const pick = (rnd[1] % 3) + 1;
      const open = [1, 2, 3].find((d) => d !== car && d !== pick) ?? 1;
      const swap = rnd[2] % 2 === 0;
      const final = swap ? [1, 2, 3].find((d) => d !== pick && d !== open) ?? pick : pick;
      print(paneId, `car:${car} you:${pick} host opens:${open} ${swap ? "swap" : "stay"}→${final} ${final === car ? "WIN" : "lose"}`);
      return true;
    }
    if (head === "fiscal") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageFiscal", { n: "fiscal [date]" }));
        return true;
      }
      const m = d.getMonth() + 1;
      const fy = m >= 10 ? d.getFullYear() + 1 : d.getFullYear();
      const fq = m >= 10 ? 1 : m >= 1 && m <= 3 ? 2 : m <= 6 ? 3 : 4;
      print(paneId, `FY${fy} Q${fq}`);
      return true;
    }
    if (head === "dewpoint") {
      const [tS, rS] = arg.split(/\s+/).filter(Boolean);
      const temp = parseFloat(tS ?? "");
      const rh = parseFloat((rS ?? "").replace(/%$/, ""));
      if (Number.isNaN(temp) || Number.isNaN(rh) || rh <= 0 || rh > 100) {
        print(paneId, t("term.usageDewpoint", { n: "dewpoint <F> <rh%>" }));
        return true;
      }
      const c = ((temp - 32) * 5) / 9;
      const gamma = (17.625 * c) / (243.04 + c) + Math.log(rh / 100);
      const dp = (243.04 * gamma) / (17.625 - gamma);
      print(paneId, `${((dp * 9) / 5 + 32).toFixed(1)}°F (${dp.toFixed(1)}°C)`);
      return true;
    }
    if (head === "pendulum") {
      const L = parseFloat(arg.trim());
      if (!L || L <= 0) {
        print(paneId, t("term.usagePendulum", { n: "pendulum <L>" }));
        return true;
      }
      print(paneId, `T=${(2 * Math.PI * Math.sqrt(L / 9.81)).toFixed(2)}s`);
      return true;
    }
    if (head === "projectile") {
      const [vS, dS] = arg.split(/\s+/).filter(Boolean);
      const v = parseFloat(vS ?? "");
      const deg = parseFloat(dS ?? "");
      if (!v || v <= 0 || Number.isNaN(deg) || deg < 0 || deg > 90) {
        print(paneId, t("term.usageProjectile", { n: "projectile <v> <deg>" }));
        return true;
      }
      const rad = (deg * Math.PI) / 180;
      print(paneId, `range ${((v * v * Math.sin(2 * rad)) / 9.81).toFixed(1)}m height ${(((v * Math.sin(rad)) ** 2) / (2 * 9.81)).toFixed(1)}m`);
      return true;
    }
    if (head === "doppler") {
      const [vS, fS] = arg.split(/\s+/).filter(Boolean);
      const vs = parseFloat(vS ?? "");
      const f = parseFloat(fS ?? "");
      if (Number.isNaN(vs) || vs < 0 || vs >= 343 || !f || f <= 0) {
        print(paneId, t("term.usageDoppler", { n: "doppler <vs> <f>" }));
        return true;
      }
      print(paneId, `${((343 / (343 - vs)) * f).toFixed(1)} Hz`);
      return true;
    }
    if (head === "dilution") {
      const [c1S, v1S, v2S] = arg.split(/\s+/).filter(Boolean);
      const c1 = parseFloat(c1S ?? "");
      const v1 = parseFloat(v1S ?? "");
      const v2 = parseFloat(v2S ?? "");
      if (Number.isNaN(c1) || !v1 || v1 <= 0 || !v2 || v2 <= 0) {
        print(paneId, t("term.usageDilution", { n: "dilution <c1> <v1> <v2>" }));
        return true;
      }
      print(paneId, `C2=${((c1 * v1) / v2).toFixed(4)}`);
      return true;
    }
    if (head === "molarity") {
      const [gS, mS, lS] = arg.split(/\s+/).filter(Boolean);
      const g = parseFloat(gS ?? "");
      const mw = parseFloat(mS ?? "");
      const L = parseFloat(lS ?? "");
      if (!g || g <= 0 || !mw || mw <= 0 || !L || L <= 0) {
        print(paneId, t("term.usageMolarity", { n: "molarity <g> <mw> <L>" }));
        return true;
      }
      print(paneId, `${(g / mw / L).toFixed(4)} M`);
      return true;
    }
    if (head === "redshift") {
      const z = parseFloat(arg.trim());
      if (!(z > 0)) {
        print(paneId, t("term.usageRedshift", { n: "redshift <z>" }));
        return true;
      }
      const v = z * 299792.458;
      print(paneId, `${v.toFixed(0)} km/s (~${(v / 70).toFixed(0)} Mpc)`);
      return true;
    }
    if (head === "escapevel") {
      const q = arg.trim().toLowerCase();
      const table: Record<string, number> = { mercury: 4.25, venus: 10.36, earth: 11.19, moon: 2.38, mars: 5.03, jupiter: 59.5, saturn: 35.5, uranus: 21.3, neptune: 23.5, sun: 617.5 };
      if (table[q] === undefined) {
        print(paneId, t("term.usageEscapevel", { n: "escapevel <planet>" }));
        return true;
      }
      print(paneId, `${q}: ${table[q]} km/s`);
      return true;
    }
    if (head === "maidenhead") {
      const [laS, loS] = arg.split(/\s+/).filter(Boolean);
      const lat = parseFloat(laS ?? "");
      const lon = parseFloat(loS ?? "");
      if (Number.isNaN(lat) || Math.abs(lat) > 90 || Number.isNaN(lon) || Math.abs(lon) > 180) {
        print(paneId, t("term.usageMaidenhead", { n: "maidenhead <lat> <lon>" }));
        return true;
      }
      const lo = lon + 180;
      const la = lat + 90;
      const f = String.fromCharCode(65 + Math.floor(lo / 20)) + String.fromCharCode(65 + Math.floor(la / 10));
      const s = `${Math.floor((lo % 20) / 2)}${Math.floor(la % 10)}`;
      const sub = String.fromCharCode(97 + Math.floor((lo % 2) * 12)) + String.fromCharCode(97 + Math.floor((la % 1) * 24));
      print(paneId, `${f}${s}${sub}`);
      return true;
    }
    if (head === "figi") {
      const code = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9]{12}$/.test(code)) {
        print(paneId, t("term.usageFigi", { n: "figi <code>" }));
        return true;
      }
      const digits = code.split("").map((c) => (/[0-9]/.test(c) ? c : String(c.charCodeAt(0) - 55))).join("");
      let sum = 0;
      let dbl = false;
      for (let i = digits.length - 1; i >= 0; i--) {
        let d = parseInt(digits[i], 10);
        if (dbl) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
        dbl = !dbl;
      }
      print(paneId, sum % 10 === 0 ? "valid FIGI checksum" : "invalid FIGI checksum");
      return true;
    }
    if (head === "sedol") {
      const code = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9]{7}$/.test(code)) {
        print(paneId, t("term.usageSedol", { n: "sedol <code>" }));
        return true;
      }
      const weights = [1, 3, 1, 7, 3, 9];
      let sum = 0;
      for (let i = 0; i < 6; i++) sum += parseInt(code[i], 36) * weights[i];
      print(paneId, (10 - (sum % 10)) % 10 === parseInt(code[6], 36) ? "valid SEDOL" : "invalid SEDOL");
      return true;
    }
    if (head === "cusip") {
      const code = arg.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9*@#]{9}$/.test(code)) {
        print(paneId, t("term.usageCusip", { n: "cusip <code>" }));
        return true;
      }
      const val = (c: string): number => {
        if (c === "*") return 36;
        if (c === "@") return 37;
        if (c === "#") return 38;
        if (/[0-9]/.test(c)) return parseInt(c, 10);
        return c.charCodeAt(0) - 64 + 9;
      };
      let sum = 0;
      for (let i = 0; i < 8; i++) {
        const d = val(code[i]) * (i % 2 === 0 ? 1 : 2);
        sum += Math.floor(d / 10) + (d % 10);
      }
      print(paneId, (10 - (sum % 10)) % 10 === (/\d/.test(code[8]) ? parseInt(code[8], 10) : -1) ? "valid CUSIP" : "invalid CUSIP");
      return true;
    }
    if (head === "pickup") {
      const lines = ["Are you Wi-Fi? Because I'm feeling the connection.", "Do you have a map? I keep getting lost in your eyes.", "Are you a keyboard? Because you're my type.", "Is your name Google? You have everything I search for.", "Do you like science? Because I've got my ion you.", "Are you a bank loan? Because you have my interest.", "Is it hot in here or is it just our code compiling?", "You must be tired — running through my mind all day.", "Are you a 404? Because I can't find anyone like you.", "Do you play chess? Because you're a queen.", "Is your dad a boxer? Because you're a knockout.", "Are you a magician? Every time I look at you, everyone else disappears."];
      const rnd = new Uint8Array(1);
      crypto.getRandomValues(rnd);
      print(paneId, lines[rnd[0] % lines.length]);
      return true;
    }
    if (head === "excuse") {
      const lines = ["It works on my machine.", "That's a feature, not a bug.", "The tests were passing yesterday.", "Must be a caching issue — clear your cookies.", "The spec changed after I pushed.", "Someone must have force-pushed over my fix.", "It's a race condition that only happens in production.", "The third-party API is down again.", "My branch was fine before the merge.", "That's handled in a different microservice.", "DNS. It's always DNS.", "Works in Chrome — what browser is that?"];
      const rnd = new Uint8Array(1);
      crypto.getRandomValues(rnd);
      print(paneId, lines[rnd[0] % lines.length]);
      return true;
    }
    if (head === "useragent") {
      const uas = ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15", "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"];
      const rnd = new Uint8Array(1);
      crypto.getRandomValues(rnd);
      print(paneId, uas[rnd[0] % uas.length]);
      return true;
    }
    if (head === "viewport") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { iphone: "390x844", pixel: "412x915", ipad: "820x1180", ipadmini: "744x1133", laptop: "1440x900", desktop: "1920x1080", ultrawide: "3440x1440", "4k": "3840x2160" };
      if (!table[q]) {
        print(paneId, t("term.usageViewport", { n: "viewport <device>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "unwords") {
      const q = arg.trim().toLowerCase().replace(/-/g, " ");
      if (!q) {
        print(paneId, t("term.usageUnwords", { n: "unwords <text>" }));
        return true;
      }
      const ones: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
      let total = 0;
      let cur = 0;
      for (const w of q.split(/\s+/)) {
        if (ones[w] !== undefined) cur += ones[w];
        else if (w === "hundred") cur *= 100;
        else if (w === "thousand") { total += cur * 1000; cur = 0; }
        else if (w === "million") { total += cur * 1e6; cur = 0; }
        else if (w === "billion") { total += cur * 1e9; cur = 0; }
        else if (w === "and") continue;
        else {
          print(paneId, t("term.usageUnwords", { n: "unwords <text>" }));
          return true;
        }
      }
      print(paneId, `${total + cur}`);
      return true;
    }
    if (head === "skewness") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length < 3 || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageSkewness", { n: "skewness <nums...>" }));
        return true;
      }
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd = Math.sqrt(nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length);
      if (sd === 0) {
        print(paneId, "undefined (sd=0)");
        return true;
      }
      print(paneId, `${(nums.reduce((a, b) => a + (b - m) ** 3, 0) / nums.length / sd ** 3).toFixed(3)}`);
      return true;
    }
    if (head === "kurtosis") {
      const nums = arg.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length < 4 || nums.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageKurtosis", { n: "kurtosis <nums...>" }));
        return true;
      }
      const m = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd = Math.sqrt(nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length);
      if (sd === 0) {
        print(paneId, "undefined (sd=0)");
        return true;
      }
      print(paneId, `${(nums.reduce((a, b) => a + (b - m) ** 4, 0) / nums.length / sd ** 4 - 3).toFixed(3)}`);
      return true;
    }
    if (head === "npv") {
      const parts = arg.split(/[\s,]+/).filter(Boolean);
      const r = parseFloat((parts[0] ?? "").replace(/%$/, "")) / 100;
      const cfs = parts.slice(1).map(Number);
      if (Number.isNaN(r) || r <= -1 || !cfs.length || cfs.some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageNpv", { n: "npv <rate%> <cfs...>" }));
        return true;
      }
      print(paneId, `${cfs.reduce((a, cf, i) => a + cf / (1 + r) ** (i + 1), 0).toFixed(2)}`);
      return true;
    }
    if (head === "payback") {
      const [cS, aS] = arg.split(/\s+/).filter(Boolean);
      const cost = parseFloat(cS ?? "");
      const annual = parseFloat(aS ?? "");
      if (!cost || cost <= 0 || !annual || annual <= 0) {
        print(paneId, t("term.usagePayback", { n: "payback <cost> <annual>" }));
        return true;
      }
      print(paneId, `${(cost / annual).toFixed(1)} years`);
      return true;
    }
    if (head === "plates") {
      const kg = parseFloat(arg.trim());
      if (!kg || kg <= 20 || kg > 400) {
        print(paneId, t("term.usagePlates", { n: "plates <kg>" }));
        return true;
      }
      const per = (kg - 20) / 2;
      const sizes = [25, 20, 15, 10, 5, 2.5, 1.25];
      let rest = per;
      const used: string[] = [];
      for (const s of sizes) {
        while (rest >= s - 1e-9) { used.push(`${s}`); rest -= s; }
      }
      print(paneId, used.length ? `${used.join(" + ")} per side (bar 20)` : "empty bar");
      return true;
    }
    if (head === "sousvide") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { steak: "54°C / 2h (medium-rare)", chicken: "65°C / 1.5h", pork: "60°C / 2h", salmon: "46°C / 45m", eggs: "75°C / 13m", carrots: "84°C / 1h", potatoes: "90°C / 1h" };
      if (!table[q]) {
        print(paneId, t("term.usageSousvide", { n: "sousvide <food>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "presidents") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usagePresidents", { n: "presidents <year>" }));
        return true;
      }
      const d = new Date(y, 1, 1);
      d.setDate(1 + ((1 - d.getDay() + 7) % 7) + 14);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Monday)`);
      return true;
    }
    if (head === "fathersday") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageFathersday", { n: "fathersday <year>" }));
        return true;
      }
      const d = new Date(y, 5, 1);
      d.setDate(1 + ((0 - d.getDay() + 7) % 7) + 14);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Sunday)`);
      return true;
    }
    if (head === "mothersday") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageMothersday", { n: "mothersday <year>" }));
        return true;
      }
      const d = new Date(y, 4, 1);
      d.setDate(1 + ((0 - d.getDay() + 7) % 7) + 7);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (Sunday)`);
      return true;
    }
    if (head === "dow") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = q ? new Date(q) : new Date();
      if (Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageDow", { n: "dow [date]" }));
        return true;
      }
      print(paneId, ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]);
      return true;
    }
    if (head === "bluemoon") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 1 || y > 9999) {
        print(paneId, t("term.usageBluemoon", { n: "bluemoon <year>" }));
        return true;
      }
      const syn = 29.530588853;
      const ref = Date.UTC(2000, 0, 6, 18, 14) / 864e5 + 14.76529427;
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const hits: string[] = [];
      for (let m = 0; m < 12; m++) {
        const start = Date.UTC(y, m, 1) / 864e5;
        const end = Date.UTC(y, m + 1, 1) / 864e5;
        let count = 0;
        for (let k = Math.floor((start - ref) / syn); k < Math.floor((end - ref) / syn) + 2; k++) {
          const f = ref + k * syn;
          if (f >= start && f < end) count++;
        }
        if (count >= 2) hits.push(months[m]);
      }
      print(paneId, hits.length ? hits.join(", ") : "none");
      return true;
    }
    if (head === "equinox") {
      const y = parseInt(arg.trim(), 10);
      if (!y || y < 2000 || y > 3000) {
        print(paneId, t("term.usageEquinox", { n: "equinox <year>" }));
        return true;
      }
      const Y = y - 2000;
      const T = Y / 100;
      const W = 35999.373 * T - 2.47;
      const rad = (x: number) => (x * Math.PI) / 180;
      const dl = 1 + 0.0334 * Math.cos(rad(W)) + 0.0007 * Math.cos(rad(2 * W));
      const S = 485 * Math.cos(rad(324.96 + 1934.14 * T)) + 203 * Math.cos(rad(337.23 + 32964.14 * T)) + 199 * Math.cos(rad(342.08 - 20.68 * T)) + 182 * Math.cos(rad(27.85 + 445267.11 * T)) + 156 * Math.cos(rad(73.14 + 45036.11 * T)) + 136 * Math.cos(rad(171.52 + 22518.77 * T)) + 77 * Math.cos(rad(222.54 + 65928.28 * T)) + 74 * Math.cos(rad(296.72 + 3034.9 * T)) + 70 * Math.cos(rad(243.63 + 9037.51 * T)) + 58 * Math.cos(rad(119.81 + 33718.15 * T)) + 52 * Math.cos(rad(297.24 + 150.68 * T)) + 50 * Math.cos(rad(21.98 + 2281.23 * T)) + 45 * Math.cos(rad(247.54 + 29929.35 * T)) + 44 * Math.cos(rad(325.15 + 31555.14 * T)) + 29 * Math.cos(rad(60.93 + 4443.51 * T)) + 18 * Math.cos(rad(155.12 + 67555.08 * T)) + 17 * Math.cos(rad(288.41 + 4562.46 * T)) + 16 * Math.cos(rad(198.04 + 62894.34 * T)) + 14 * Math.cos(rad(123.7 + 71430.7 * T)) + 12 * Math.cos(rad(322.36 + 67155.77 * T)) + 12 * Math.cos(rad(155.87 + 640.85 * T)) + 12 * Math.cos(rad(85.13 - 19.94 * T)) + 11 * Math.cos(rad(163.74 + 29424.55 * T)) + 11 * Math.cos(rad(117.9 + 14375.69 * T));
      const jde = 2451623.80984 + 365.24237404 * Y + 0.00005169 * Y * Y - 0.00000411 * Y * Y * Y - 0.00000057 * Y * Y * Y * Y + (0.00001 * S) / dl;
      const z = Math.floor(jde + 0.5);
      const f = jde + 0.5 - z;
      let A = z;
      if (z >= 2299161) {
        const alpha = Math.floor((z - 1867216.25) / 36524.25);
        A = z + 1 + alpha - Math.floor(alpha / 4);
      }
      const B = A + 1524;
      const C = Math.floor((B - 122.1) / 365.25);
      const D = Math.floor(365.25 * C);
      const E = Math.floor((B - D) / 30.6001);
      const day = B - D - Math.floor(30.6001 * E) + f;
      const month = E < 14 ? E - 1 : E - 13;
      const year = month > 2 ? C - 4716 : C - 4715;
      const dd = Math.floor(day);
      const hh = Math.floor((day - dd) * 24);
      const mm = Math.floor((((day - dd) * 24) - hh) * 60);
      print(paneId, `${year}-${String(month).padStart(2, "0")}-${String(dd).padStart(2, "0")} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} UTC (approx)`);
      return true;
    }
    if (head === "qibla") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (nums.length !== 2 || nums.some((x) => Number.isNaN(x)) || Math.abs(nums[0]) > 90 || Math.abs(nums[1]) > 180) {
        print(paneId, t("term.usageQibla", { n: "qibla <lat> <lon>" }));
        return true;
      }
      const rad = (x: number) => (x * Math.PI) / 180;
      const la1 = rad(nums[0]);
      const lo1 = rad(nums[1]);
      const la2 = rad(21.4225);
      const lo2 = rad(39.8262);
      const y = Math.sin(lo2 - lo1) * Math.cos(la2);
      const x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(lo2 - lo1);
      const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
      print(paneId, `${deg.toFixed(1)}° from north`);
      return true;
    }
    if (head === "phipow") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 0 || n > 70) {
        print(paneId, t("term.usagePhipow", { n: "phipow <n>" }));
        return true;
      }
      print(paneId, `φ^${n}=${(((1 + Math.sqrt(5)) / 2) ** n).toFixed(4)}`);
      return true;
    }
    if (head === "eapprox") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 20) {
        print(paneId, t("term.usageEapprox", { n: "eapprox <n>" }));
        return true;
      }
      let e = 0;
      let f = 1;
      for (let i = 0; i < n; i++) {
        if (i > 0) f *= i;
        e += 1 / f;
      }
      print(paneId, `${e.toFixed(10)} (${n} terms)`);
      return true;
    }
    if (head === "piapprox") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < 1 || n > 1e7) {
        print(paneId, t("term.usagePiapprox", { n: "piapprox <n>" }));
        return true;
      }
      let p = 0;
      for (let i = 0; i < n; i++) p += (i % 2 === 0 ? 1 : -1) / (2 * i + 1);
      print(paneId, `${(4 * p).toFixed(8)} (${n} terms)`);
      return true;
    }
    if (head === "cbrt") {
      const x = parseFloat(arg.trim());
      if (Number.isNaN(x)) {
        print(paneId, t("term.usageCbrt", { n: "cbrt <n>" }));
        return true;
      }
      print(paneId, `${Math.cbrt(x)}`);
      return true;
    }
    if (head === "logb") {
      const [bS, xS] = arg.split(/\s+/).filter(Boolean);
      const b = parseFloat(bS ?? "");
      const x = parseFloat(xS ?? "");
      if (!b || b <= 0 || b === 1 || !x || x <= 0) {
        print(paneId, t("term.usageLogb", { n: "logb <base> <x>" }));
        return true;
      }
      print(paneId, `${(Math.log(x) / Math.log(b)).toFixed(6)}`);
      return true;
    }
    if (head === "egcd") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const b = parseInt(bS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(b)) {
        print(paneId, t("term.usageEgcd", { n: "egcd <a> <b>" }));
        return true;
      }
      let [old, rem] = [Math.abs(a), Math.abs(b)];
      let [x0, x1] = [1, 0];
      let [y0, y1] = [0, 1];
      while (rem !== 0) {
        const q = Math.floor(old / rem);
        [old, rem] = [rem, old - q * rem];
        [x0, x1] = [x1, x0 - q * x1];
        [y0, y1] = [y1, y0 - q * y1];
      }
      print(paneId, `gcd=${old} x=${x0 * Math.sign(a || 1)} y=${y0 * Math.sign(b || 1)}`);
      return true;
    }
    if (head === "legendre") {
      const [aS, pS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const p = parseInt(pS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(p) || p < 3) {
        print(paneId, t("term.usageLegendre", { n: "legendre <a> <p>" }));
        return true;
      }
      if (a % p === 0) {
        print(paneId, "0 (divisible)");
        return true;
      }
      let r = 1;
      let base = ((a % p) + p) % p;
      let exp = (p - 1) / 2;
      while (exp > 0) {
        if (exp % 2 === 1) r = (r * base) % p;
        base = (base * base) % p;
        exp = Math.floor(exp / 2);
      }
      print(paneId, r === 1 ? "1 (quadratic residue)" : `${p - 1} = -1 (non-residue)`);
      return true;
    }
    if (head === "dfact") {
      const n = parseInt(arg.trim(), 10);
      if (Number.isNaN(n) || n < -1 || n > 170) {
        print(paneId, t("term.usageDfact", { n: "dfact <n>" }));
        return true;
      }
      if (n === -1 || n === 0) {
        print(paneId, "1");
        return true;
      }
      let r = 1;
      for (let i = n; i > 0; i -= 2) r *= i;
      print(paneId, `${r}`);
      return true;
    }
    if (head === "josephus") {
      const [nS, kS] = arg.split(/\s+/).filter(Boolean);
      const n = parseInt(nS ?? "", 10);
      const k = parseInt(kS ?? "", 10);
      if (!n || n < 1 || n > 1e6 || !k || k < 1) {
        print(paneId, t("term.usageJosephus", { n: "josephus <n> <k>" }));
        return true;
      }
      let f = 0;
      for (let i = 2; i <= n; i++) f = (f + k) % i;
      print(paneId, `${f + 1}`);
      return true;
    }
    if (head === "nim") {
      const piles = arg.split(/\s+/).filter(Boolean).map(Number);
      if (!piles.length || piles.some((x) => Number.isNaN(x) || x < 0 || !Number.isInteger(x))) {
        print(paneId, t("term.usageNim", { n: "nim <piles...>" }));
        return true;
      }
      const xorsum = piles.reduce((a, b) => a ^ b, 0);
      if (xorsum === 0) {
        print(paneId, "losing (xor 0)");
        return true;
      }
      for (let i = 0; i < piles.length; i++) {
        const target = piles[i] ^ xorsum;
        if (target < piles[i]) {
          print(paneId, `pile ${i + 1}: ${piles[i]} → ${target} (take ${piles[i] - target})`);
          return true;
        }
      }
      print(paneId, "losing (xor 0)");
      return true;
    }
    if (head === "mines") {
      const [wS, hS, nS] = arg.split(/\s+/).filter(Boolean);
      const w = parseInt(wS ?? "", 10);
      const h = parseInt(hS ?? "", 10);
      const n = parseInt(nS ?? "", 10);
      if (!w || w < 2 || w > 30 || !h || h < 2 || h > 20 || !n || n < 1 || n >= w * h) {
        print(paneId, t("term.usageMines", { n: "mines <w> <h> <n>" }));
        return true;
      }
      const cells = new Array(w * h).fill(".");
      const rnd = new Uint32Array(n * 4);
      crypto.getRandomValues(rnd);
      const mined = new Set<number>();
      let i = 0;
      while (mined.size < n && i < rnd.length) mined.add(rnd[i++] % (w * h));
      while (mined.size < n) {
        const extra = new Uint8Array(8);
        crypto.getRandomValues(extra);
        for (const x of extra) mined.add(x % (w * h));
      }
      for (const m of mined) cells[m] = "💣";
      for (let r = 0; r < h; r++) print(paneId, cells.slice(r * w, r * w + w).join(""));
      return true;
    }
    if (head === "airport") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { JFK: "New York", LAX: "Los Angeles", ORD: "Chicago", DFW: "Dallas", DEN: "Denver", SFO: "San Francisco", ATL: "Atlanta", SEA: "Seattle", MIA: "Miami", BOS: "Boston", LHR: "London", CDG: "Paris", AMS: "Amsterdam", FRA: "Frankfurt", MAD: "Madrid", FCO: "Rome", ZRH: "Zurich", DXB: "Dubai", DOH: "Doha", IST: "Istanbul", DEL: "New Delhi", BOM: "Mumbai", SIN: "Singapore", HKG: "Hong Kong", NRT: "Tokyo", ICN: "Seoul", SYD: "Sydney", YYZ: "Toronto", MEX: "Mexico City", GRU: "Sao Paulo" };
      if (!table[q]) {
        print(paneId, t("term.usageAirport", { n: "airport <code>" }));
        return true;
      }
      print(paneId, `${q} — ${table[q]}`);
      return true;
    }
    if (head === "airline") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { AA: "American Airlines", DL: "Delta", UA: "United", WN: "Southwest", B6: "JetBlue", AS: "Alaska", BA: "British Airways", LH: "Lufthansa", AF: "Air France", KL: "KLM", IB: "Iberia", AZ: "ITA Airways", LX: "Swiss", EK: "Emirates", QR: "Qatar Airways", TK: "Turkish Airlines", AI: "Air India", SQ: "Singapore Airlines", CX: "Cathay Pacific", JL: "JAL", NH: "ANA", QF: "Qantas", AC: "Air Canada", AM: "Aeromexico", LA: "LATAM" };
      if (!table[q]) {
        print(paneId, t("term.usageAirline", { n: "airline <code>" }));
        return true;
      }
      print(paneId, `${q} — ${table[q]}`);
      return true;
    }
    if (head === "capital") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { france: "Paris", germany: "Berlin", italy: "Rome", spain: "Madrid", uk: "London", japan: "Tokyo", china: "Beijing", india: "New Delhi", brazil: "Brasilia", canada: "Ottawa", australia: "Canberra", egypt: "Cairo", "south africa": "Pretoria", mexico: "Mexico City", argentina: "Buenos Aires", usa: "Washington", russia: "Moscow", korea: "Seoul", turkey: "Ankara", greece: "Athens", portugal: "Lisbon", netherlands: "Amsterdam", sweden: "Stockholm", poland: "Warsaw", ukraine: "Kyiv", switzerland: "Bern", austria: "Vienna", ireland: "Dublin", "new zealand": "Wellington" };
      if (!table[q]) {
        print(paneId, t("term.usageCapital", { n: "capital <country>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "dialcode") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Array<[string, string]> = [["1", "NANP"], ["44", "UK"], ["33", "France"], ["49", "Germany"], ["39", "Italy"], ["34", "Spain"], ["31", "Netherlands"], ["41", "Switzerland"], ["43", "Austria"], ["32", "Belgium"], ["353", "Ireland"], ["351", "Portugal"], ["30", "Greece"], ["90", "Turkey"], ["7", "Russia/KZ"], ["380", "Ukraine"], ["48", "Poland"], ["420", "Czechia"], ["36", "Hungary"], ["40", "Romania"], ["81", "Japan"], ["82", "Korea"], ["86", "China"], ["91", "India"], ["61", "Australia"], ["64", "NZ"], ["27", "South Africa"], ["20", "Egypt"], ["971", "UAE"], ["966", "Saudi"], ["55", "Brazil"], ["52", "Mexico"]];
      if (/^\+?\d+$/.test(q)) {
        const hit = table.find(([c]) => q.replace(/^\+/, "") === c);
        print(paneId, hit ? `+${hit[0]} = ${hit[1]}` : `+${q} not in table`);
      } else {
        const hit = table.find(([, s]) => s.toLowerCase() === q);
        print(paneId, hit ? `${hit[1]} = +${hit[0]}` : `"${arg.trim()}" not in table`);
      }
      return true;
    }
    if (head === "currency") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { USD: "US Dollar $", EUR: "Euro €", GBP: "Pound £", JPY: "Yen ¥", CHF: "Franc", CAD: "Canadian Dollar $", AUD: "Australian Dollar $", CNY: "Yuan ¥", INR: "Rupee ₹", MXN: "Peso $", BRL: "Real R$", KRW: "Won ₩", SEK: "Krona kr", NOK: "Krone kr", DKK: "Krone kr", NZD: "NZ Dollar $", SGD: "Singapore Dollar $", HKD: "HK Dollar $", ZAR: "Rand R", AED: "Dirham د.إ", SAR: "Riyal ﷼", TRY: "Lira ₺", RUB: "Ruble ₽", PLN: "Zloty zł", THB: "Baht ฿", ILS: "Shekel ₪", EGP: "Pound £", QAR: "Riyal QR", KWD: "Dinar KD" };
      if (!table[q]) {
        print(paneId, t("term.usageCurrency", { n: "currency <code>" }));
        return true;
      }
      print(paneId, `${q} — ${table[q]}`);
      return true;
    }
    if (head === "langcode") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Array<[string, string]> = [["en", "English"], ["es", "Spanish"], ["fr", "French"], ["de", "German"], ["it", "Italian"], ["pt", "Portuguese"], ["ru", "Russian"], ["zh", "Chinese"], ["ja", "Japanese"], ["ko", "Korean"], ["ar", "Arabic"], ["hi", "Hindi"], ["nl", "Dutch"], ["sv", "Swedish"], ["no", "Norwegian"], ["da", "Danish"], ["fi", "Finnish"], ["pl", "Polish"], ["tr", "Turkish"], ["el", "Greek"], ["he", "Hebrew"], ["th", "Thai"], ["vi", "Vietnamese"], ["id", "Indonesian"], ["ms", "Malay"], ["uk", "Ukrainian"], ["cs", "Czech"], ["ro", "Romanian"], ["hu", "Hungarian"], ["fa", "Persian"]];
      const hit = table.find(([c, s]) => c === q || s.toLowerCase() === q);
      if (!hit) {
        print(paneId, t("term.usageLangcode", { n: "langcode <code|name>" }));
        return true;
      }
      print(paneId, `${hit[0]} — ${hit[1]}`);
      return true;
    }
    if (head === "timezone") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { london: "+0", paris: "+1", berlin: "+1", moscow: "+3", dubai: "+4", delhi: "+5:30", bangkok: "+7", singapore: "+8", hongkong: "+8", tokyo: "+9", sydney: "+10", auckland: "+12", newyork: "-5", chicago: "-6", denver: "-7", losangeles: "-8", anchorage: "-9", honolulu: "-10", saopaulo: "-3", buenosaires: "-3", mexicocity: "-6", toronto: "-5", reykjavik: "+0", cairo: "+2", johannesburg: "+2", nairobi: "+3", karachi: "+5", dhaka: "+6", manila: "+8", seoul: "+9" };
      if (table[q] === undefined) {
        print(paneId, t("term.usageTimezone", { n: "timezone <city>" }));
        return true;
      }
      print(paneId, `UTC${table[q]} (standard)`);
      return true;
    }
    if (head === "blood") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "").replace("POS", "+").replace("NEG", "-");
      const table: Record<string, [string, string]> = { "O-": ["O-", "O-"], "O+": ["O-,O+", "O-,O+"], "A-": ["A-,O-", "A-,A+,AB-,AB+"], "A+": ["A-,A+,O-,O+", "A+,AB+"], "B-": ["B-,O-", "B-,B+,AB-,AB+"], "B+": ["B-,B+,O-,O+", "B+,AB+"], "AB-": ["A-,B-,AB-,O-", "AB-,AB+"], "AB+": ["everyone", "AB+"] };
      if (!table[q]) {
        print(paneId, t("term.usageBlood", { n: "blood <type>" }));
        return true;
      }
      print(paneId, `${q}: gives→${table[q][1]} gets←${table[q][0]}`);
      return true;
    }
    if (head === "planet") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, [number, number]> = { mercury: [0.39, 0], venus: [0.72, 0], earth: [1, 1], mars: [1.52, 2], jupiter: [5.2, 95], saturn: [9.58, 146], uranus: [19.2, 28], neptune: [30.1, 16] };
      if (table[q] === undefined) {
        print(paneId, t("term.usagePlanet", { n: "planet <name>" }));
        return true;
      }
      print(paneId, `${q}: ${table[q][0]} AU, ${table[q][1]} moons`);
      return true;
    }
    if (head === "star") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { sirius: "-1.46", canopus: "-0.74", arcturus: "-0.05", vega: "0.03", capella: "0.08", rigel: "0.13", procyon: "0.34", betelgeuse: "0.42 var", achernar: "0.46", hadar: "0.61", altair: "0.76", aldebaran: "0.85", antares: "0.91 var", spica: "0.97", pollux: "1.14", deneb: "1.25", regulus: "1.35" };
      if (table[q] === undefined) {
        print(paneId, t("term.usageStar", { n: "star <name>" }));
        return true;
      }
      print(paneId, `${q}: mag ${table[q]}`);
      return true;
    }
    if (head === "constellation") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { ORI: "Orion", UMA: "Ursa Major", UMI: "Ursa Minor", CAS: "Cassiopeia", CYG: "Cygnus", LYR: "Lyra", SCO: "Scorpius", TAU: "Taurus", GEM: "Gemini", LEO: "Leo", VIR: "Virgo", AQR: "Aquarius", PSC: "Pisces", ARI: "Aries", CNC: "Cancer", CAP: "Capricornus", LIB: "Libra", SGR: "Sagittarius", AUR: "Auriga", BOO: "Bootes", CMA: "Canis Major", CMI: "Canis Minor", CEN: "Centaurus", CEP: "Cepheus", CRU: "Crux", DRA: "Draco", ERI: "Eridanus", HER: "Hercules", PEG: "Pegasus", PER: "Perseus", AND: "Andromeda", AQU: "Aquila", DEL: "Delphinus", TRI: "Triangulum", HYI: "Hydrus", PHE: "Phoenix", VUL: "Vulpecula" };
      if (!table[q]) {
        print(paneId, t("term.usageConstellation", { n: "constellation <abbr>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "messier") {
      const n = parseInt(arg.trim(), 10);
      const table: Record<number, string> = { 1: "M1 Crab Nebula", 8: "M8 Lagoon Nebula", 13: "M13 Hercules Cluster", 16: "M16 Eagle Nebula", 17: "M17 Omega Nebula", 20: "M20 Trifid Nebula", 27: "M27 Dumbbell Nebula", 31: "M31 Andromeda Galaxy", 33: "M33 Triangulum Galaxy", 42: "M42 Orion Nebula", 44: "M44 Beehive Cluster", 45: "M45 Pleiades", 51: "M51 Whirlpool Galaxy", 57: "M57 Ring Nebula", 63: "M63 Sunflower Galaxy", 64: "M64 Black Eye Galaxy", 65: "M65 Leo Triplet", 66: "M66 Leo Triplet", 81: "M81 Bode's Galaxy", 82: "M82 Cigar Galaxy", 83: "M83 Southern Pinwheel", 87: "M87 Virgo A", 101: "M101 Pinwheel Galaxy", 104: "M104 Sombrero Galaxy", 109: "M109 barred spiral" };
      if (!n || !table[n]) {
        print(paneId, t("term.usageMessier", { n: "messier <n>" }));
        return true;
      }
      print(paneId, table[n]);
      return true;
    }
    if (head === "eclipse") {
      const y = parseInt(arg.trim(), 10);
      const table: Record<number, string> = { 2024: "Apr 8 Total (N.America); Oct 2 Annular (S.America)", 2025: "Mar 29 Partial (NW Africa/Europe); Sep 21 Partial (S.Pacific/NZ)", 2026: "Feb 17 Annular (Antarctica); Aug 12 Total (Arctic/Greenland/Iceland/Spain)", 2027: "Feb 6 Annular (S.America/Africa); Aug 2 Total (N.Africa/Mideast)", 2028: "Jan 26 Annular (S.America/Europe); Jul 22 Total (Australia/NZ)", 2029: "Jan 14 Partial (N.America); Jul 11 Partial (S.Chile); Dec 5 Partial (Argentina)", 2030: "Jun 1 Annular (Europe/N.Africa/Asia); Nov 25 Total (S.Africa/Australia)" };
      if (!y || !table[y]) {
        print(paneId, t("term.usageEclipse", { n: "eclipse <year>" }));
        return true;
      }
      print(paneId, table[y]);
      return true;
    }
    if (head === "meteor") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { quadrantids: "peak Jan 3-4, ZHR 120", lyrids: "peak Apr 21-22, ZHR 18", aquariids: "peak May 5-6, ZHR 50", perseids: "peak Aug 12-13, ZHR 100", orionids: "peak Oct 21-22, ZHR 20", leonids: "peak Nov 17-18, ZHR 15", geminids: "peak Dec 13-14, ZHR 150" };
      if (!table[q]) {
        print(paneId, t("term.usageMeteor", { n: "meteor <shower>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "amino") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, [string, string]> = { A: ["Alanine", "hydrophobic"], R: ["Arginine", "positive"], N: ["Asparagine", "polar"], D: ["Aspartic acid", "negative"], C: ["Cysteine", "polar"], E: ["Glutamic acid", "negative"], Q: ["Glutamine", "polar"], G: ["Glycine", "flexible"], H: ["Histidine", "positive"], I: ["Isoleucine", "hydrophobic"], L: ["Leucine", "hydrophobic"], K: ["Lysine", "positive"], M: ["Methionine", "hydrophobic"], F: ["Phenylalanine", "aromatic"], P: ["Proline", "rigid"], S: ["Serine", "polar"], T: ["Threonine", "polar"], W: ["Tryptophan", "aromatic"], Y: ["Tyrosine", "aromatic"], V: ["Valine", "hydrophobic"], ALA: ["Alanine", "hydrophobic"], ARG: ["Arginine", "positive"], ASN: ["Asparagine", "polar"], ASP: ["Aspartic acid", "negative"], CYS: ["Cysteine", "polar"], GLU: ["Glutamic acid", "negative"], GLN: ["Glutamine", "polar"], GLY: ["Glycine", "flexible"], HIS: ["Histidine", "positive"], ILE: ["Isoleucine", "hydrophobic"], LEU: ["Leucine", "hydrophobic"], LYS: ["Lysine", "positive"], MET: ["Methionine", "hydrophobic"], PHE: ["Phenylalanine", "aromatic"], PRO: ["Proline", "rigid"], SER: ["Serine", "polar"], THR: ["Threonine", "polar"], TRP: ["Tryptophan", "aromatic"], TYR: ["Tyrosine", "aromatic"], VAL: ["Valine", "hydrophobic"] };
      if (!table[q]) {
        print(paneId, t("term.usageAmino", { n: "amino <code>" }));
        return true;
      }
      print(paneId, `${table[q][0]} (${table[q][1]})`);
      return true;
    }
    if (head === "vitamin") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { A: "vision, immunity", B1: "energy (thiamine)", B2: "energy (riboflavin)", B3: "metabolism (niacin)", B5: "hormones (pantothenic acid)", B6: "brain (pyridoxine)", B7: "hair/skin (biotin)", B9: "cell growth (folate)", B12: "nerves (cobalamin)", C: "antioxidant, immunity", D: "bones, sun", E: "antioxidant", K: "clotting" };
      if (!table[q]) {
        print(paneId, t("term.usageVitamin", { n: "vitamin <letter>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "macros") {
      const [kS, pS, cS, fS] = arg.split(/\s+/).filter(Boolean);
      const kcal = parseFloat(kS ?? "");
      const p = parseFloat((pS ?? "").replace(/%$/, ""));
      const c = parseFloat((cS ?? "").replace(/%$/, ""));
      const f = parseFloat((fS ?? "").replace(/%$/, ""));
      if (!kcal || kcal <= 0 || [p, c, f].some((x) => Number.isNaN(x) || x < 0) || Math.abs(p + c + f - 100) > 0.01) {
        print(paneId, t("term.usageMacros", { n: "macros <kcal> <p%> <c%> <f%>" }));
        return true;
      }
      print(paneId, `P ${(kcal * p / 100 / 4).toFixed(0)}g C ${(kcal * c / 100 / 4).toFixed(0)}g F ${(kcal * f / 100 / 9).toFixed(0)}g`);
      return true;
    }
    if (head === "swimpace") {
      const [mS, sS] = arg.split(/\s+/).filter(Boolean);
      const m = parseFloat(mS ?? "");
      const s = parseFloat(sS ?? "");
      if (!m || m <= 0 || !s || s <= 0) {
        print(paneId, t("term.usageSwimpace", { n: "swimpace <m> <secs>" }));
        return true;
      }
      const per100 = (s / m) * 100;
      print(paneId, `${Math.floor(per100 / 60)}:${String(Math.round(per100 % 60)).padStart(2, "0")} /100m`);
      return true;
    }
    if (head === "bikepace") {
      const [kS, mS] = arg.split(/\s+/).filter(Boolean);
      const km = parseFloat(kS ?? "");
      const mins = parseFloat(mS ?? "");
      if (!km || km <= 0 || !mins || mins <= 0) {
        print(paneId, t("term.usageBikepace", { n: "bikepace <km> <mins>" }));
        return true;
      }
      print(paneId, `${(km / (mins / 60)).toFixed(1)} km/h (${(mins / km).toFixed(1)} min/km)`);
      return true;
    }
    if (head === "calburn") {
      const [kS, mS, tS] = arg.split(/\s+/).filter(Boolean);
      const kg = parseFloat(kS ?? "");
      const mins = parseFloat(mS ?? "");
      const met = parseFloat(tS ?? "");
      if (!kg || kg <= 0 || !mins || mins <= 0 || !met || met <= 0) {
        print(paneId, t("term.usageCalburn", { n: "calburn <kg> <mins> <met>" }));
        return true;
      }
      print(paneId, `${(met * kg * (mins / 60)).toFixed(0)} kcal`);
      return true;
    }
    if (head === "protein") {
      const kg = parseFloat(arg.trim());
      if (!kg || kg <= 0) {
        print(paneId, t("term.usageProtein", { n: "protein <kg>" }));
        return true;
      }
      print(paneId, `${(kg * 1.6).toFixed(0)}-${(kg * 2.2).toFixed(0)} g/day`);
      return true;
    }
    if (head === "dough") {
      const [fS, hS] = arg.split(/\s+/).filter(Boolean);
      const f = parseFloat(fS ?? "");
      const h = parseFloat((hS ?? "").replace(/%$/, ""));
      if (!f || f <= 0 || !h || h <= 0 || h > 120) {
        print(paneId, t("term.usageDough", { n: "dough <flour> <hyd%>" }));
        return true;
      }
      print(paneId, `flour ${f}g water ${(f * h / 100).toFixed(0)}g salt ${(f * 0.02).toFixed(1)}g yeast ${(f * 0.01).toFixed(1)}g`);
      return true;
    }
    if (head === "coldbrew") {
      const g = parseFloat(arg.trim());
      if (!g || g <= 0) {
        print(paneId, t("term.usageColdbrew", { n: "coldbrew <g>" }));
        return true;
      }
      print(paneId, `${g}g → ${(g * 8).toFixed(0)}ml water, 16h steep`);
      return true;
    }
    if (head === "tea") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { green: "80°C, 2 min", black: "100°C, 3 min", oolong: "90°C, 3 min", white: "75°C, 4 min", herbal: "100°C, 5 min", matcha: "80°C, whisk 30s", puerh: "95°C, 3 min" };
      if (!table[q]) {
        print(paneId, t("term.usageTea", { n: "tea <type>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "steak") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { rare: "52°C / 125°F", mediumrare: "57°C / 135°F", medium: "63°C / 145°F", mediumwell: "68°C / 155°F", well: "74°C / 165°F" };
      const norm = q.replace(/[\s-]/g, "");
      if (!table[norm]) {
        print(paneId, t("term.usageSteak", { n: "steak <doneness>" }));
        return true;
      }
      print(paneId, `${table[norm]}, rest 5 min`);
      return true;
    }
    if (head === "egg") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { soft: "6.5 min boil", medium: "8 min boil", hard: "10 min boil", poached: "3 min poach", fried: "3 min sunny-side", scrambled: "3 min low heat" };
      if (!table[q]) {
        print(paneId, t("term.usageEgg", { n: "egg <style>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "pizza") {
      const n = parseFloat(arg.trim());
      if (!n || n <= 0 || n > 50) {
        print(paneId, t("term.usagePizza", { n: "pizza <n>" }));
        return true;
      }
      print(paneId, `${n} x 180g balls (${(n * 180 / 1.6).toFixed(0)}g flour), 250°C 7 min`);
      return true;
    }
    if (head === "cocktail") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { martini: "60ml gin + 15ml dry vermouth, olive", negroni: "30ml gin + 30ml Campari + 30ml sweet vermouth", manhattan: "60ml rye + 30ml sweet vermouth + bitters", oldfashioned: "60ml bourbon + sugar + bitters, orange", margarita: "50ml tequila + 25ml lime + 20ml triple sec", mojito: "50ml rum + lime + mint + soda", daiquiri: "60ml rum + 25ml lime + 15ml syrup", cosmopolitan: "45ml vodka + 15ml triple sec + 30ml cranberry + lime", whiskeySour: "60ml whiskey + 25ml lemon + 20ml syrup", gimlet: "60ml gin + 20ml lime cordial", sidecar: "50ml cognac + 25ml triple sec + 25ml lemon", boulevardier: "45ml bourbon + 45ml Campari + 45ml sweet vermouth" };
      if (!table[q]) {
        print(paneId, t("term.usageCocktail", { n: "cocktail <name>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "wine") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { red: "16-18°C", white: "8-12°C", sparkling: "6-8°C", rose: "10-12°C", dessert: "12-14°C" };
      if (!table[q]) {
        print(paneId, t("term.usageWine", { n: "wine <type>" }));
        return true;
      }
      print(paneId, `serve ${table[q]}`);
      return true;
    }
    if (head === "scoville") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { bell: "0", poblano: "1,500", jalapeno: "5,000", serrano: "15,000", cayenne: "40,000", habanero: "250,000", ghost: "1,000,000", reaper: "1,600,000", scorpion: "1,200,000" };
      if (table[q] === undefined) {
        print(paneId, t("term.usageScoville", { n: "scoville <pepper>" }));
        return true;
      }
      print(paneId, `${table[q]} SHU`);
      return true;
    }
    if (head === "typing") {
      const [cS, mS] = arg.split(/\s+/).filter(Boolean);
      const chars = parseFloat(cS ?? "");
      const mins = parseFloat(mS ?? "");
      if (!chars || chars < 0 || !mins || mins <= 0) {
        print(paneId, t("term.usageTyping", { n: "typing <chars> <mins>" }));
        return true;
      }
      print(paneId, `${(chars / mins).toFixed(0)} cpm (${(chars / 5 / mins).toFixed(1)} wpm)`);
      return true;
    }
    if (head === "proword") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { affirmative: "yes", negative: "no", wilco: "will comply", roger: "received", sayagain: "repeat your message", over: "your turn to speak", out: "end of transmission", break: "pause, urgent traffic follows", disregard: "ignore last message", ispell: "I spell", figures: "numbers follow", correction: "mistake, corrected version follows" };
      if (!table[q]) {
        print(paneId, t("term.usageProword", { n: "proword <word>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "qcode") {
      const q = arg.trim().toUpperCase().replace(/\s+/g, "");
      const table: Record<string, string> = { QTH: "my location is", QRM: "interference", QRN: "static noise", QRP: "low power", QRO: "high power", QRT: "stop sending", QRV: "ready to receive", QRX: "stand by", QRZ: "who is calling me", QSB: "fading signal", QSL: "confirm receipt", QSO: "contact" };
      if (!table[q]) {
        print(paneId, t("term.usageQcode", { n: "qcode <code>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "rst") {
      const q = arg.trim().replace(/\s+/g, "");
      if (!/^[1-5][1-9][1-9]$/.test(q)) {
        print(paneId, t("term.usageRst", { n: "rst <code>" }));
        return true;
      }
      const r = ["", "unreadable", "barely readable", "readable with difficulty", "readable", "perfectly readable"][parseInt(q[0], 10)];
      const s = ["", "faint", "very weak", "weak", "fair", "fairly good", "good", "moderately strong", "strong", "extremely strong"][parseInt(q[1], 10)];
      const tone = ["", "rough", "rough musical", "musical", "musical with trace ripple", "musical modulated", "modulated smooth", "near DC smooth", "perfect smooth", "perfect"][parseInt(q[2], 10)];
      print(paneId, `${r}, ${s}, ${tone}`);
      return true;
    }
    if (head === "swapcase") {
      if (!arg) {
        print(paneId, t("term.usageSwapcase", { n: "swapcase <text>" }));
        return true;
      }
      print(paneId, arg.replace(/[a-zA-Z]/g, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())));
      return true;
    }
    if (head === "adfgx") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "");
      const text = parts.slice(1).join("").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
      if (!key || !text || new Set(key).size !== key.length) {
        print(paneId, t("term.usageAdfgx", { n: "adfgx <key> <text>" }));
        return true;
      }
      const labels = "ADFGX";
      const sq: string[][] = [];
      let alpha = "ABCDEFGHIKLMNOPQRSTUVWXYZ";
      for (let r = 0; r < 5; r++) sq.push([...alpha.slice(r * 5, r * 5 + 5)]);
      const frac = [...text].map((c) => {
        for (let r = 0; r < 5; r++) for (const cc of [0, 1, 2, 3, 4]) if (sq[r][cc] === c) return labels[r] + labels[cc];
        return "";
      }).join("");
      const cols = key.length;
      const order = [...key].map((c, i): [string, number] => [c, i]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, i]) => i);
      let out = "";
      for (const c of order) for (let r = c; r < frac.length; r += cols) out += frac[r];
      print(paneId, out.replace(/(.{5})/g, "$1 ").trim());
      return true;
    }
    if (head === "unadfgx") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "");
      const code = parts.slice(1).join("").toUpperCase().replace(/[^ADFGX]/g, "");
      if (!key || !code || new Set(key).size !== key.length || code.length % 2 !== 0) {
        print(paneId, t("term.usageUnadfgx", { n: "unadfgx <key> <code>" }));
        return true;
      }
      const labels = "ADFGX";
      const sq: string[][] = [];
      const alpha = "ABCDEFGHIKLMNOPQRSTUVWXYZ";
      for (let r = 0; r < 5; r++) sq.push([...alpha.slice(r * 5, r * 5 + 5)]);
      const cols = key.length;
      const order = [...key].map((c, i): [string, number] => [c, i]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, i]) => i);
      const rows = Math.ceil(code.length / cols);
      const grid: string[][] = Array.from({ length: rows }, () => new Array(cols).fill(""));
      let k = 0;
      for (const c of order) for (let r = 0; r < rows; r++) {
        if (r * cols + c < code.length) grid[r][c] = code[k++];
      }
      const frac = grid.map((row) => row.join("")).join("");
      let out = "";
      for (let i = 0; i < frac.length; i += 2) {
        const r = labels.indexOf(frac[i]);
        const c = labels.indexOf(frac[i + 1]);
        if (r < 0 || c < 0) {
          print(paneId, t("term.usageUnadfgx", { n: "unadfgx <key> <code>" }));
          return true;
        }
        out += sq[r][c];
      }
      print(paneId, out);
      return true;
    }
    if (head === "playfair") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
      const text = parts.slice(1).join("").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
      if (!key || !text) {
        print(paneId, t("term.usagePlayfair", { n: "playfair <key> <text>" }));
        return true;
      }
      const seen = new Set<string>();
      const sq: string[] = [];
      for (const c of (key + "ABCDEFGHIKLMNOPQRSTUVWXYZ")) {
        if (!seen.has(c)) { seen.add(c); sq.push(c); }
      }
      const pos = (c: string) => sq.indexOf(c);
      let pt = text;
      if (pt.length % 2 === 1) pt += "X";
      let out = "";
      for (let i = 0; i < pt.length; i += 2) {
        let a = pt[i];
        let b = pt[i + 1];
        if (a === b) b = "X";
        const [r1, c1] = [Math.floor(pos(a) / 5), pos(a) % 5];
        const [r2, c2] = [Math.floor(pos(b) / 5), pos(b) % 5];
        if (r1 === r2) out += sq[r1 * 5 + ((c1 + 1) % 5)] + sq[r2 * 5 + ((c2 + 1) % 5)];
        else if (c1 === c2) out += sq[((r1 + 1) % 5) * 5 + c1] + sq[((r2 + 1) % 5) * 5 + c2];
        else out += sq[r1 * 5 + c2] + sq[r2 * 5 + c1];
      }
      print(paneId, out);
      return true;
    }
    if (head === "unplayfair") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const key = (parts[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
      const code = parts.slice(1).join("").toUpperCase().replace(/[^A-Z]/g, "");
      if (!key || !code || code.length % 2 !== 0) {
        print(paneId, t("term.usageUnplayfair", { n: "unplayfair <key> <code>" }));
        return true;
      }
      const seen = new Set<string>();
      const sq: string[] = [];
      for (const c of (key + "ABCDEFGHIKLMNOPQRSTUVWXYZ")) {
        if (!seen.has(c)) { seen.add(c); sq.push(c); }
      }
      const pos = (c: string) => sq.indexOf(c);
      let out = "";
      for (let i = 0; i < code.length; i += 2) {
        const a = code[i];
        const b = code[i + 1];
        const [r1, c1] = [Math.floor(pos(a) / 5), pos(a) % 5];
        const [r2, c2] = [Math.floor(pos(b) / 5), pos(b) % 5];
        if (r1 === r2) out += sq[r1 * 5 + ((c1 + 4) % 5)] + sq[r2 * 5 + ((c2 + 4) % 5)];
        else if (c1 === c2) out += sq[((r1 + 4) % 5) * 5 + c1] + sq[((r2 + 4) % 5) * 5 + c2];
        else out += sq[r1 * 5 + c2] + sq[r2 * 5 + c1];
      }
      print(paneId, out);
      return true;
    }
    if (head === "cribbage") {
      const cards = arg.split(/\s+/).filter(Boolean).map((c) => c.toUpperCase());
      if (cards.length !== 5 || cards.some((c) => !/^(A|[2-9]|10|J|Q|K)[CDHS]$/.test(c))) {
        print(paneId, t("term.usageCribbage", { n: "cribbage <c1> <c2> <c3> <c4> <cut>" }));
        return true;
      }
      const val = (c: string) => (c[0] === "A" ? 1 : ["J", "Q", "K"].includes(c[0]) ? 10 : parseInt(c, 10));
      const rank = (c: string) => (c[0] === "A" ? 1 : ["J", "Q", "K"].includes(c[0]) ? (c[0] === "J" ? 11 : c[0] === "Q" ? 12 : 13) : parseInt(c, 10));
      const hand = cards.slice(0, 4);
      const cut = cards[4];
      const all = [...hand, cut];
      let score = 0;
      const detail: string[] = [];
      for (let mask = 1; mask < 32; mask++) {
        let s = 0;
        for (let i = 0; i < 5; i++) if (mask & (1 << i)) s += val(all[i]);
        if (s === 15) score += 2;
      }
      if (score > 0) detail.push(`${score / 2}x15`);
      const freq = new Map<number, number>();
      for (const c of hand) freq.set(rank(c), (freq.get(rank(c)) ?? 0) + 1);
      for (const [, f] of freq) {
        if (f >= 2) {
          const p = (f * (f - 1)) / 2;
          score += p * 2;
          detail.push(f === 2 ? "pair" : f === 3 ? "prial" : "double prial");
        }
      }
      const uniq = [...new Set(hand.map(rank))].sort((a, b) => a - b);
      let runLen = 0;
      let runMult = 0;
      for (let L = uniq.length; L >= 3; L--) {
        for (let i = 0; i + L <= uniq.length; i++) {
          const win = uniq.slice(i, i + L);
          if (win[L - 1] - win[0] === L - 1) {
            runLen = L;
            runMult = win.reduce((a, v) => a * (freq.get(v) ?? 1), 1);
            break;
          }
        }
        if (runLen) break;
      }
      if (runLen >= 3) {
        score += runLen * runMult;
        detail.push(runMult > 1 ? `run of ${runLen} x${runMult}` : `run of ${runLen}`);
      }
      const flushSuit = hand[0].slice(-1);
      if (hand.every((c) => c.slice(-1) === flushSuit)) {
        score += cut.slice(-1) === flushSuit ? 5 : 4;
        detail.push("flush");
      }
      if (hand.some((c) => c[0] === "J" && c.slice(-1) === cut.slice(-1))) {
        score += 1;
        detail.push("nobs");
      }
      print(paneId, `${score} (${detail.join(", ") || "nothing"})`);
      return true;
    }
    if (head === "archery") {
      const scores = arg.split(/\s+/).filter(Boolean).map((s) => (s.toUpperCase() === "X" ? 10 : s.toUpperCase() === "M" ? 0 : parseInt(s, 10)));
      if (!scores.length || scores.some((x) => Number.isNaN(x) || x < 0 || x > 10)) {
        print(paneId, t("term.usageArchery", { n: "archery <scores...>" }));
        return true;
      }
      const raw = arg.split(/\s+/).filter(Boolean).map((s) => s.toUpperCase());
      print(paneId, `${scores.reduce((a, b) => a + b, 0)} (${raw.filter((s) => s === "X" || s === "10").length} X/10s)`);
      return true;
    }
    if (head === "stableford") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const par = parseInt(parts[0] ?? "", 10);
      const strokes = parseInt(parts[1] ?? "", 10);
      const hcp = parts[2] === undefined ? 0 : parseInt(parts[2], 10);
      if (!par || par < 3 || par > 6 || !strokes || strokes < 1 || Number.isNaN(hcp) || hcp < 0) {
        print(paneId, t("term.usageStableford", { n: "stableford <par> <strokes> [hcp]" }));
        return true;
      }
      const net = strokes - (hcp > 0 ? 1 : 0);
      const pts = net > par + 2 ? 0 : Math.max(0, 2 + (par - net));
      print(paneId, `${pts} pts (net ${net})`);
      return true;
    }
    if (head === "bowling") {
      const rolls = arg.split(/\s+/).filter(Boolean).map(Number);
      if (!rolls.length || rolls.some((x) => Number.isNaN(x) || x < 0 || x > 10)) {
        print(paneId, t("term.usageBowling", { n: "bowling <rolls...>" }));
        return true;
      }
      let score = 0;
      let i = 0;
      let done = true;
      for (let f = 0; f < 10; f++) {
        if (rolls[i] === 10) {
          if (i + 2 >= rolls.length) { done = false; break; }
          score += 10 + (rolls[i + 1] ?? 0) + (rolls[i + 2] ?? 0);
          i += 1;
        } else if ((rolls[i] ?? 0) + (rolls[i + 1] ?? 0) === 10) {
          if (i + 2 >= rolls.length) { done = false; break; }
          score += 10 + (rolls[i + 2] ?? 0);
          i += 2;
        } else {
          if (i + 1 >= rolls.length) { done = false; break; }
          score += (rolls[i] ?? 0) + (rolls[i + 1] ?? 0);
          i += 2;
        }
      }
      print(paneId, done ? `${score}` : `${score} (game incomplete)`);
      return true;
    }
    if (head === "tennis") {
      const [aS, bS] = arg.split(/\s+/).filter(Boolean);
      const a = parseInt(aS ?? "", 10);
      const b = parseInt(bS ?? "", 10);
      if (Number.isNaN(a) || Number.isNaN(b) || a < 0 || b < 0) {
        print(paneId, t("term.usageTennis", { n: "tennis <p1> <p2>" }));
        return true;
      }
      const names = ["0", "15", "30", "40"];
      if (a >= 3 && b >= 3) {
        if (a === b) print(paneId, "Deuce");
        else if (a === b + 1) print(paneId, "Ad P1");
        else if (b === a + 1) print(paneId, "Ad P2");
        else if (a > b + 1) print(paneId, "Game P1");
        else print(paneId, "Game P2");
      } else if (a > 3 || b > 3) {
        print(paneId, a > b ? "Game P1" : "Game P2");
      } else print(paneId, `${names[a]}-${names[b]}`);
      return true;
    }
    if (head === "cricket") {
      const [rS, bS] = arg.split(/\s+/).filter(Boolean);
      const runs = parseFloat(rS ?? "");
      const balls = parseFloat(bS ?? "");
      if (Number.isNaN(runs) || !balls || balls <= 0) {
        print(paneId, t("term.usageCricket", { n: "cricket <runs> <balls>" }));
        return true;
      }
      print(paneId, `SR ${(runs / balls * 100).toFixed(1)}`);
      return true;
    }
    if (head === "batting") {
      const [aS, hS] = arg.split(/\s+/).filter(Boolean);
      const ab = parseFloat(aS ?? "");
      const h = parseFloat(hS ?? "");
      if (!ab || ab <= 0 || Number.isNaN(h) || h < 0 || h > ab) {
        print(paneId, t("term.usageBatting", { n: "batting <ab> <h>" }));
        return true;
      }
      print(paneId, `.${Math.round((h / ab) * 1000).toString().padStart(3, "0")}`);
      return true;
    }
    if (head === "qbrate") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (nums.length !== 5 || nums.some((x) => Number.isNaN(x)) || !nums[1] || nums[1] <= 0) {
        print(paneId, t("term.usageQbrate", { n: "qbrate <c> <a> <y> <t> <i>" }));
        return true;
      }
      const [comp, att, yds, td, inter] = nums;
      const clamp = (x: number) => Math.min(2.375, Math.max(0, x));
      const r = ((clamp((comp / att - 0.3) * 5) + clamp((yds / att - 3) * 0.25) + clamp((td / att) * 20) + clamp(2.375 - (inter / att) * 25)) / 6) * 100;
      print(paneId, `${r.toFixed(1)}`);
      return true;
    }
    if (head === "golfhcp") {
      const [sS, rS, lS] = arg.split(/\s+/).filter(Boolean);
      const score = parseFloat(sS ?? "");
      const rating = parseFloat(rS ?? "");
      const slope = parseFloat(lS ?? "");
      if (!score || !rating || !slope || slope <= 0) {
        print(paneId, t("term.usageGolfhcp", { n: "golfhcp <score> <rating> <slope>" }));
        return true;
      }
      print(paneId, `${(((score - rating) * 113) / slope).toFixed(1)}`);
      return true;
    }
    if (head === "parlay") {
      const nums = arg.split(/\s+/).filter(Boolean).map(Number);
      if (!nums.length || nums.some((x) => Number.isNaN(x) || x === 0 || (x > -100 && x < 100))) {
        print(paneId, t("term.usageParlay", { n: "parlay <odds...>" }));
        return true;
      }
      const dec = (o: number) => (o > 0 ? 1 + o / 100 : 1 + 100 / Math.abs(o));
      const total = nums.reduce((a, o) => a * dec(o), 1);
      print(paneId, `$100 → $${(100 * total).toFixed(2)} (x${total.toFixed(2)})`);
      return true;
    }
    if (head === "odds") {
      const o = parseInt(arg.trim(), 10);
      if (!o || (o > -100 && o < 100)) {
        print(paneId, t("term.usageOdds", { n: "odds <american>" }));
        return true;
      }
      const dec = o > 0 ? 1 + o / 100 : 1 + 100 / Math.abs(o);
      const frac = o > 0 ? `${o}/100` : `100/${Math.abs(o)}`;
      print(paneId, `dec ${dec.toFixed(2)} frac ${frac} implied ${(100 / dec).toFixed(1)}%`);
      return true;
    }
    if (head === "kelly") {
      const [pS, bS] = arg.split(/\s+/).filter(Boolean);
      const p = parseFloat(pS ?? "");
      const b = parseFloat(bS ?? "");
      if (Number.isNaN(p) || p <= 0 || p >= 1 || !b || b <= 0) {
        print(paneId, t("term.usageKelly", { n: "kelly <p> <b>" }));
        return true;
      }
      const f = (b * p - (1 - p)) / b;
      print(paneId, f <= 0 ? "no bet (0%)" : `${(f * 100).toFixed(1)}% of bankroll`);
      return true;
    }
    if (head === "sharpe") {
      const [rS, fS, sS] = arg.split(/\s+/).filter(Boolean);
      const ret = parseFloat((rS ?? "").replace(/%$/, ""));
      const rf = parseFloat((fS ?? "").replace(/%$/, ""));
      const sd = parseFloat((sS ?? "").replace(/%$/, ""));
      if ([ret, rf, sd].some((x) => Number.isNaN(x)) || !sd || sd <= 0) {
        print(paneId, t("term.usageSharpe", { n: "sharpe <ret> <rf> <sd>" }));
        return true;
      }
      print(paneId, `${((ret - rf) / sd).toFixed(2)}`);
      return true;
    }
    if (head === "apy") {
      const [rS, nS] = arg.split(/\s+/).filter(Boolean);
      const r = parseFloat((rS ?? "").replace(/%$/, "")) / 100;
      const n = parseInt(nS ?? "", 10);
      if (Number.isNaN(r) || r < 0 || !n || n <= 0) {
        print(paneId, t("term.usageApy", { n: "apy <apr%> <n>" }));
        return true;
      }
      print(paneId, `${(((1 + r / n) ** n - 1) * 100).toFixed(2)}%`);
      return true;
    }
    if (head === "vat") {
      const [pS, rS] = arg.split(/\s+/).filter(Boolean);
      const price = parseFloat(pS ?? "");
      const pct = parseFloat((rS ?? "").replace(/%$/, ""));
      if (!price || price <= 0 || Number.isNaN(pct) || pct < 0) {
        print(paneId, t("term.usageVat", { n: "vat <price> <pct>" }));
        return true;
      }
      print(paneId, `${(price * (1 + pct / 100)).toFixed(2)} (vat ${(price * pct / 100).toFixed(2)})`);
      return true;
    }
    if (head === "commission") {
      const [sS, pS] = arg.split(/\s+/).filter(Boolean);
      const sales = parseFloat(sS ?? "");
      const pct = parseFloat((pS ?? "").replace(/%$/, ""));
      if (!sales || sales <= 0 || Number.isNaN(pct) || pct < 0) {
        print(paneId, t("term.usageCommission", { n: "commission <sales> <pct>" }));
        return true;
      }
      print(paneId, `${((sales * pct) / 100).toFixed(2)}`);
      return true;
    }
    if (head === "overtime") {
      const [rS, hS] = arg.split(/\s+/).filter(Boolean);
      const rate = parseFloat(rS ?? "");
      const hrs = parseFloat(hS ?? "");
      if (!rate || rate <= 0 || Number.isNaN(hrs) || hrs < 0) {
        print(paneId, t("term.usageOvertime", { n: "overtime <rate> <hrs>" }));
        return true;
      }
      const ot = Math.max(0, hrs - 40);
      print(paneId, `${(rate * Math.min(hrs, 40) + rate * 1.5 * ot).toFixed(2)} (${ot.toFixed(1)}h OT)`);
      return true;
    }
    if (head === "freelance") {
      const [rS, hS, tS] = arg.split(/\s+/).filter(Boolean);
      const rate = parseFloat(rS ?? "");
      const hrs = parseFloat(hS ?? "");
      const tax = tS === undefined ? 0 : parseFloat(tS.replace(/%$/, ""));
      if (!rate || rate <= 0 || !hrs || hrs <= 0 || Number.isNaN(tax) || tax < 0 || tax >= 100) {
        print(paneId, t("term.usageFreelance", { n: "freelance <rate> <hrs> <tax%>" }));
        return true;
      }
      const gross = rate * hrs;
      print(paneId, `gross ${gross.toFixed(2)} net ${(gross * (1 - tax / 100)).toFixed(2)}`);
      return true;
    }
    if (head === "emfund") {
      const exp = parseFloat(arg.trim());
      if (!exp || exp <= 0) {
        print(paneId, t("term.usageEmfund", { n: "emfund <expenses>" }));
        return true;
      }
      print(paneId, `3mo ${(exp * 3).toFixed(0)} / 6mo ${(exp * 6).toFixed(0)}`);
      return true;
    }
    if (head === "retirement") {
      const [sS, rS, yS] = arg.split(/\s+/).filter(Boolean);
      const save = parseFloat(sS ?? "");
      const r = parseFloat((rS ?? "").replace(/%$/, "")) / 100;
      const yrs = parseInt(yS ?? "", 10);
      if (!save || save <= 0 || Number.isNaN(r) || r < 0 || !yrs || yrs <= 0) {
        print(paneId, t("term.usageRetirement", { n: "retirement <save> <rate%> <yrs>" }));
        return true;
      }
      print(paneId, `${r === 0 ? (save * yrs).toFixed(0) : ((save * ((1 + r) ** yrs - 1)) / r).toFixed(0)}`);
      return true;
    }
    if (head === "finumber") {
      const [eS, wS] = arg.split(/\s+/).filter(Boolean);
      const exp = parseFloat(eS ?? "");
      const wr = parseFloat((wS ?? "").replace(/%$/, ""));
      if (!exp || exp <= 0 || !wr || wr <= 0) {
        print(paneId, t("term.usageFinumber", { n: "finumber <exp> <wr%>" }));
        return true;
      }
      print(paneId, `${(exp / (wr / 100)).toFixed(0)}`);
      return true;
    }
    if (head === "snowball") {
      const bals = arg.split(/\s+/).filter(Boolean).map(Number);
      if (!bals.length || bals.some((x) => Number.isNaN(x) || x <= 0)) {
        print(paneId, t("term.usageSnowball", { n: "snowball <bal...>" }));
        return true;
      }
      print(paneId, [...bals].sort((a, b) => a - b).join(" → "));
      return true;
    }
    if (head === "rentcheck") {
      const [rS, pS] = arg.split(/\s+/).filter(Boolean);
      const rent = parseFloat(rS ?? "");
      const price = parseFloat(pS ?? "");
      if (!rent || rent <= 0 || !price || price <= 0) {
        print(paneId, t("term.usageRentcheck", { n: "rentcheck <rent> <price>" }));
        return true;
      }
      const ratio = (rent / price) * 100;
      print(paneId, `${ratio.toFixed(2)}% ${ratio >= 1 ? "PASS" : "FAIL"} (GRM ${(price / rent / 12).toFixed(1)})`);
      return true;
    }
    if (head === "caprate") {
      const [nS, pS] = arg.split(/\s+/).filter(Boolean);
      const noi = parseFloat(nS ?? "");
      const price = parseFloat(pS ?? "");
      if (Number.isNaN(noi) || !price || price <= 0) {
        print(paneId, t("term.usageCaprate", { n: "caprate <noi> <price>" }));
        return true;
      }
      print(paneId, `${((noi / price) * 100).toFixed(2)}%`);
      return true;
    }
    if (head === "finalgrade") {
      const [cS, wS, tS] = arg.split(/\s+/).filter(Boolean);
      const cur = parseFloat((cS ?? "").replace(/%$/, ""));
      const w = parseFloat((wS ?? "").replace(/%$/, "")) / 100;
      const target = parseFloat((tS ?? "").replace(/%$/, ""));
      if ([cur, target].some((x) => Number.isNaN(x)) || Number.isNaN(w) || w <= 0 || w >= 1) {
        print(paneId, t("term.usageFinalgrade", { n: "finalgrade <cur%> <w%> <target%>" }));
        return true;
      }
      const need = (target - cur * (1 - w)) / w;
      print(paneId, need > 100 ? `${need.toFixed(1)}% (impossible)` : need < 0 ? "already there (0% needed)" : `${need.toFixed(1)}% needed`);
      return true;
    }
    if (head === "honors") {
      const gpa = parseFloat(arg.trim());
      if (Number.isNaN(gpa) || gpa < 0 || gpa > 4.5) {
        print(paneId, t("term.usageHonors", { n: "honors <gpa>" }));
        return true;
      }
      print(paneId, gpa >= 3.9 ? "summa cum laude" : gpa >= 3.7 ? "magna cum laude" : gpa >= 3.5 ? "cum laude" : "no honors");
      return true;
    }
    if (head === "hindex") {
      const cites = arg.split(/\s+/).filter(Boolean).map(Number);
      if (!cites.length || cites.some((x) => Number.isNaN(x) || x < 0)) {
        print(paneId, t("term.usageHindex", { n: "hindex <cites...>" }));
        return true;
      }
      const s = [...cites].sort((a, b) => b - a);
      let h = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] >= i + 1) h = i + 1;
        else break;
      }
      print(paneId, `${h}`);
      return true;
    }
    if (head === "packing") {
      const days = parseInt(arg.trim(), 10);
      if (!days || days < 1 || days > 60) {
        print(paneId, t("term.usagePacking", { n: "packing <days>" }));
        return true;
      }
      print(paneId, `tops ${days}, bottoms ${Math.ceil(days / 2)}, underwear ${days}, socks ${days}, +1 layer, chargers, docs, meds`);
      return true;
    }
    if (head === "jetlag") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const hrs = parseFloat(parts[0] ?? "");
      const dir = (parts[1] ?? "east").toLowerCase();
      if (!hrs || hrs <= 0 || (dir !== "east" && dir !== "west")) {
        print(paneId, t("term.usageJetlag", { n: "jetlag <hrs> [east|west]" }));
        return true;
      }
      print(paneId, dir === "east" ? `seek morning light, ~${Math.ceil(hrs)} days to adjust` : `seek evening light, ~${Math.ceil(hrs / 1.5)} days to adjust`);
      return true;
    }
    if (head === "babyname") {
      const boys = ["Liam", "Noah", "Oliver", "Elijah", "James", "William", "Benjamin", "Lucas", "Henry", "Alexander"];
      const girls = ["Olivia", "Emma", "Charlotte", "Sophia", "Isabella", "Ava", "Mia", "Evelyn", "Luna", "Harper"];
      const rnd = new Uint8Array(2);
      crypto.getRandomValues(rnd);
      print(paneId, `boy: ${boys[rnd[0] % boys.length]} / girl: ${girls[rnd[1] % girls.length]}`);
      return true;
    }
    if (head === "duedate") {
      const q = arg.trim().split(/\s+/)[0] ?? "";
      const d = new Date(q);
      if (!q || Number.isNaN(d.getTime())) {
        print(paneId, t("term.usageDuedate", { n: "duedate <date>" }));
        return true;
      }
      d.setDate(d.getDate() + 280);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]})`);
      return true;
    }
    if (head === "period") {
      const [dS, cS] = arg.split(/\s+/).filter(Boolean);
      const d = dS ? new Date(dS) : null;
      const cycle = parseInt(cS ?? "", 10);
      if (!d || Number.isNaN(d.getTime()) || !cycle || cycle < 15 || cycle > 60) {
        print(paneId, t("term.usagePeriod", { n: "period <date> <cycle>" }));
        return true;
      }
      d.setDate(d.getDate() + cycle);
      print(paneId, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
      return true;
    }
    if (head === "vaccines") {
      const mo = parseFloat(arg.trim());
      if (Number.isNaN(mo) || mo < 0 || mo > 216) {
        print(paneId, t("term.usageVaccines", { n: "vaccines <months>" }));
        return true;
      }
      if (mo < 2) print(paneId, "birth: HepB");
      else if (mo < 4) print(paneId, "2mo: DTaP, Hib, Polio, PCV, Rota");
      else if (mo < 6) print(paneId, "4mo: DTaP, Hib, Polio, PCV, Rota");
      else if (mo < 12) print(paneId, "6mo: DTaP, Hib, Polio, PCV, Rota + flu yearly");
      else if (mo < 15) print(paneId, "12mo: MMR, Varicella, HepA");
      else if (mo < 48) print(paneId, "15-18mo: DTaP");
      else print(paneId, "4-6y: DTaP, Polio, MMR, Varicella");
      return true;
    }
    if (head === "lifespan") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { dog: "~13 years", cat: "~15 years", rabbit: "~9 years", hamster: "~2.5 years", guineapig: "~6 years", parrot: "~50 years", turtle: "~100 years", goldfish: "~15 years", horse: "~28 years", cow: "~20 years" };
      if (!table[q]) {
        print(paneId, t("term.usageLifespan", { n: "lifespan <animal>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "dogage") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const yrs = parseFloat(parts[0] ?? "");
      const size = (parts[1] ?? "m").toLowerCase();
      if (!yrs || yrs <= 0 || yrs > 30 || !["s", "m", "l"].includes(size)) {
        print(paneId, t("term.usageDogage", { n: "dogage <years> [s|m|l]" }));
        return true;
      }
      const per = size === "s" ? 4 : size === "m" ? 5 : 7;
      const human = yrs <= 1 ? yrs * 15 : yrs <= 2 ? 15 + (yrs - 1) * 9 : 24 + (yrs - 2) * per;
      print(paneId, `~${Math.round(human)} human years`);
      return true;
    }
    if (head === "catage") {
      const yrs = parseFloat(arg.trim());
      if (!yrs || yrs <= 0 || yrs > 35) {
        print(paneId, t("term.usageCatage", { n: "catage <years>" }));
        return true;
      }
      const human = yrs <= 1 ? yrs * 15 : yrs <= 2 ? 15 + (yrs - 1) * 9 : 24 + (yrs - 2) * 4;
      print(paneId, `~${Math.round(human)} human years`);
      return true;
    }
    if (head === "chocdog") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const kg = parseFloat(parts[0] ?? "");
      const g = parseFloat(parts[1] ?? "");
      const dark = ((parts[2] ?? "dark").toLowerCase().startsWith("d"));
      if (!kg || kg <= 0 || !g || g <= 0) {
        print(paneId, t("term.usageChocdog", { n: "chocdog <kg> <g> <dark|milk>" }));
        return true;
      }
      const mgkg = ((dark ? 5 : 2) * g) / kg;
      print(paneId, mgkg < 20 ? `${mgkg.toFixed(1)} mg/kg mild — monitor (ask vet)` : mgkg < 40 ? `${mgkg.toFixed(1)} mg/kg moderate — call vet` : `${mgkg.toFixed(1)} mg/kg severe — vet NOW`);
      return true;
    }
    if (head === "gestation") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, number> = { dog: 63, cat: 64, rabbit: 31, horse: 336, cow: 283, pig: 114, sheep: 152, goat: 150, elephant: 640, human: 280, hamster: 16, guineapig: 68 };
      if (table[q] === undefined) {
        print(paneId, t("term.usageGestation", { n: "gestation <animal>" }));
        return true;
      }
      print(paneId, `${table[q]} days`);
      return true;
    }
    if (head === "plantcare") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { pothos: "water 1-2wk, bright indirect", monstera: "water 1-2wk, bright indirect", snakeplant: "water 2-4wk, low light ok", zz: "water 3-4wk, low light ok", peacelily: "water weekly, medium light", spider: "water weekly, bright indirect", fiddle: "water weekly, bright direct", rubber: "water 1-2wk, bright indirect", aloe: "water 3wk, bright direct", fern: "water 2x week, humid shade" };
      if (!table[q]) {
        print(paneId, t("term.usagePlantcare", { n: "plantcare <name>" }));
        return true;
      }
      print(paneId, table[q]);
      return true;
    }
    if (head === "gdd") {
      const [aS, bS, cS] = arg.split(/\s+/).filter(Boolean);
      const a = parseFloat(aS ?? "");
      const b = parseFloat(bS ?? "");
      const tbase = parseFloat(cS ?? "");
      if ([a, b, tbase].some((x) => Number.isNaN(x))) {
        print(paneId, t("term.usageGdd", { n: "gdd <tmax> <tmin> <tbase>" }));
        return true;
      }
      print(paneId, `${Math.max(0, (a + b) / 2 - tbase).toFixed(1)} GDD`);
      return true;
    }
    if (head === "companion") {
      const q = arg.trim().toLowerCase().replace(/\s+/g, "");
      const table: Record<string, string> = { tomato: "basil", basil: "tomato", carrot: "onion", onion: "carrot", corn: "beans + squash", beans: "corn", squash: "corn", lettuce: "carrot", cucumber: "nasturtium", nasturtium: "cucumber", pepper: "basil", cabbage: "dill", dill: "cabbage", potato: "beans", spinach: "strawberry", strawberry: "spinach", marigold: "everything" };
      if (!table[q]) {
        print(paneId, t("term.usageCompanion", { n: "companion <veg>" }));
        return true;
      }
      print(paneId, `plant with ${table[q]}`);
      return true;
    }
    if (head === "compost") {
      const [gS, bS] = arg.split(/\s+/).filter(Boolean);
      const g = parseFloat(gS ?? "");
      const b = parseFloat(bS ?? "");
      if (Number.isNaN(g) || g < 0 || Number.isNaN(b) || b < 0 || (g === 0 && b === 0)) {
        print(paneId, t("term.usageCompost", { n: "compost <greens> <browns>" }));
        return true;
      }
      print(paneId, `in ${(g + b).toFixed(1)} lbs → ~${((g + b) * 0.4).toFixed(1)} lbs finished`);
      return true;
    }
    if (head === "eggs") {
      const hens = parseFloat(arg.trim());
      if (!hens || hens <= 0 || hens > 1000) {
        print(paneId, t("term.usageEggs", { n: "eggs <hens>" }));
        return true;
      }
      print(paneId, `~${(hens * 0.8).toFixed(1)}/day, ~${(hens * 0.8 * 7 / 12).toFixed(1)} dozen/week`);
      return true;
    }
    if (head === "honey") {
      const hives = parseFloat(arg.trim());
      if (!hives || hives <= 0 || hives > 1000) {
        print(paneId, t("term.usageHoney", { n: "honey <hives>" }));
        return true;
      }
      print(paneId, `~${(hives * 40).toFixed(0)} lbs/year`);
      return true;
    }
    if (head === "syrup") {
      const taps = parseFloat(arg.trim());
      if (!taps || taps <= 0 || taps > 10000) {
        print(paneId, t("term.usageSyrup", { n: "syrup <taps>" }));
        return true;
      }
      print(paneId, `~${(taps * 0.25).toFixed(1)} quarts/season`);
      return true;
    }
    if (head === "mead") {
      const gal = parseFloat(arg.trim());
      if (!gal || gal <= 0 || gal > 1000) {
        print(paneId, t("term.usageMead", { n: "mead <gal>" }));
        return true;
      }
      print(paneId, `${(gal * 3).toFixed(1)} lbs honey + water to ${gal} gal`);
      return true;
    }
    if (head === "jerky") {
      const lbs = parseFloat(arg.trim());
      if (!lbs || lbs <= 0) {
        print(paneId, t("term.usageJerky", { n: "jerky <lbs>" }));
        return true;
      }
      print(paneId, `~${(lbs / 3).toFixed(2)} lbs finished`);
      return true;
    }
    if (head === "cure") {
      const [lS, pS] = arg.split(/\s+/).filter(Boolean);
      const lbs = parseFloat(lS ?? "");
      const ppm = parseFloat((pS ?? "").replace(/ppm$/i, ""));
      if (!lbs || lbs <= 0 || !ppm || ppm <= 0 || ppm > 1000) {
        print(paneId, t("term.usageCure", { n: "cure <lbs> <ppm>" }));
        return true;
      }
      print(paneId, `${((lbs * 453.592 * ppm) / 1e6 / 0.0625).toFixed(1)}g pink salt (6.25%)`);
      return true;
    }
    if (head === "quilt") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const w = parseFloat(parts[0] ?? "");
      const h = parseFloat(parts[1] ?? "");
      const sq = parts[2] === undefined ? 10 : parseFloat(parts[2]);
      if (!w || w <= 0 || !h || h <= 0 || !sq || sq <= 0) {
        print(paneId, t("term.usageQuilt", { n: "quilt <w> <h> [sq]" }));
        return true;
      }
      print(paneId, `${Math.ceil(w / sq) * Math.ceil(h / sq)} patches (${sq}in)`);
      return true;
    }
    if (head === "boardfeet") {
      const [lS, wS, tS] = arg.split(/\s+/).filter(Boolean);
      const nums = [lS, wS, tS].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => !x || x <= 0)) {
        print(paneId, t("term.usageBoardfeet", { n: "boardfeet <l> <w> <t>" }));
        return true;
      }
      print(paneId, `${((nums[0] * nums[1] * nums[2]) / 144).toFixed(2)} bf`);
      return true;
    }
    if (head === "concrete") {
      const [lS, wS, dS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const W = parseFloat(wS ?? "");
      const D = parseFloat(dS ?? "");
      if (!L || L <= 0 || !W || W <= 0 || !D || D <= 0) {
        print(paneId, t("term.usageConcrete", { n: "concrete <l> <w> <d>" }));
        return true;
      }
      const yd = (L * W * (D / 12)) / 27;
      print(paneId, `${yd.toFixed(2)} yd³ (~${Math.ceil(yd / 0.6)}x 80lb bags)`);
      return true;
    }
    if (head === "paint") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(parts[0] ?? "");
      const W = parseFloat(parts[1] ?? "");
      const coats = parts[2] === undefined ? 2 : parseInt(parts[2], 10);
      if (!L || L <= 0 || !W || W <= 0 || !coats || coats < 1) {
        print(paneId, t("term.usagePaint", { n: "paint <l> <w> [coats]" }));
        return true;
      }
      print(paneId, `${(((L * W) / 350) * coats).toFixed(2)} gal`);
      return true;
    }
    if (head === "drywall") {
      const [lS, wS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const W = parseFloat(wS ?? "");
      if (!L || L <= 0 || !W || W <= 0) {
        print(paneId, t("term.usageDrywall", { n: "drywall <l> <w>" }));
        return true;
      }
      print(paneId, `${Math.ceil((L * W) / 32)} sheets (4x8)`);
      return true;
    }
    if (head === "tile") {
      const [lS, wS, tS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const W = parseFloat(wS ?? "");
      const ti = parseFloat(tS ?? "");
      if (!L || L <= 0 || !W || W <= 0 || !ti || ti <= 0) {
        print(paneId, t("term.usageTile", { n: "tile <l> <w> <tilein>" }));
        return true;
      }
      print(paneId, `${Math.ceil(((L * 12) * (W * 12)) / (ti * ti) * 1.1)} tiles (+10%)`);
      return true;
    }
    if (head === "fence") {
      const [lS, sS] = arg.split(/\s+/).filter(Boolean);
      const len = parseFloat(lS ?? "");
      const sp = parseFloat(sS ?? "");
      if (!len || len <= 0 || !sp || sp <= 0) {
        print(paneId, t("term.usageFence", { n: "fence <len> <spacing>" }));
        return true;
      }
      print(paneId, `${Math.floor(len / sp) + 1} posts, ~${Math.ceil(len * 2)} pickets (6in)`);
      return true;
    }
    if (head === "decking") {
      const [lS, wS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const W = parseFloat(wS ?? "");
      if (!L || L <= 0 || !W || W <= 0) {
        print(paneId, t("term.usageDecking", { n: "decking <l> <w>" }));
        return true;
      }
      print(paneId, `${Math.ceil((W * 12) / 5.5)} boards (${L}ft, 5.5in)`);
      return true;
    }
    if (head === "mulch") {
      const [lS, wS, dS] = arg.split(/\s+/).filter(Boolean);
      const nums = [lS, wS, dS].map((x) => parseFloat(x ?? ""));
      if (nums.some((x) => !x || x <= 0)) {
        print(paneId, t("term.usageMulch", { n: "mulch <l> <w> <depthin>" }));
        return true;
      }
      print(paneId, `${((nums[0] * nums[1] * (nums[2] / 12)) / 27).toFixed(2)} yd³`);
      return true;
    }
    if (head === "sod") {
      const [lS, wS] = arg.split(/\s+/).filter(Boolean);
      const L = parseFloat(lS ?? "");
      const W = parseFloat(wS ?? "");
      if (!L || L <= 0 || !W || W <= 0) {
        print(paneId, t("term.usageSod", { n: "sod <l> <w>" }));
        return true;
      }
      print(paneId, `${((L * W) / 450).toFixed(1)} pallets (450sqft)`);
      return true;
    }
    if (head === "solar") {
      const kwh = parseFloat(arg.trim());
      if (!kwh || kwh <= 0) {
        print(paneId, t("term.usageSolar", { n: "solar <kwh>" }));
        return true;
      }
      print(paneId, `${Math.ceil(kwh / 48)}x 400W panels (~48kWh/mo each)`);
      return true;
    }
    if (head === "battery") {
      const [wS, lS] = arg.split(/\s+/).filter(Boolean);
      const wh = parseFloat(wS ?? "");
      const load = parseFloat(lS ?? "");
      if (!wh || wh <= 0 || !load || load <= 0) {
        print(paneId, t("term.usageBattery", { n: "battery <wh> <w>" }));
        return true;
      }
      print(paneId, `${(wh / load).toFixed(1)} hours`);
      return true;
    }
    if (head === "wiregauge") {
      const [aS, fS] = arg.split(/\s+/).filter(Boolean);
      const amps = parseFloat(aS ?? "");
      const feet = parseFloat(fS ?? "");
      if (!amps || amps <= 0 || !feet || feet <= 0) {
        print(paneId, t("term.usageWiregauge", { n: "wiregauge <amps> <feet>" }));
        return true;
      }
      let awg = "12";
      if (amps <= 15) awg = feet <= 50 ? "14" : "12";
      else if (amps <= 20) awg = feet <= 50 ? "12" : "10";
      else if (amps <= 30) awg = feet <= 30 ? "10" : "8";
      else if (amps <= 40) awg = "8";
      else if (amps <= 55) awg = "6";
      else awg = "4";
      print(paneId, `${awg} AWG copper (rule of thumb)`);
      return true;
    }
    if (head === "led") {
      const w = parseFloat(arg.trim());
      if (!w || w <= 0) {
        print(paneId, t("term.usageLed", { n: "led <w>" }));
        return true;
      }
      print(paneId, `${(w * 100).toFixed(0)} lm (~${(w * 100 / 15).toFixed(0)}W incandescent)`);
      return true;
    }
    if (head === "tiresize") {
      const [wS, rS, dS] = arg.split(/\s+/).filter(Boolean);
      const w = parseFloat(wS ?? "");
      const ratio = parseFloat(rS ?? "");
      const rim = parseFloat(dS ?? "");
      if (!w || w <= 0 || !ratio || ratio <= 0 || !rim || rim <= 0) {
        print(paneId, t("term.usageTiresize", { n: "tiresize <width> <ratio> <rim>" }));
        return true;
      }
      const dia = rim + ((2 * w * ratio) / 100 / 25.4);
      print(paneId, `${dia.toFixed(1)}in dia, ${Math.round(63360 / (dia * Math.PI))} revs/mile`);
      return true;
    }
    if (head === "mpg") {
      const [mS, gS] = arg.split(/\s+/).filter(Boolean);
      const miles = parseFloat(mS ?? "");
      const gal = parseFloat(gS ?? "");
      if (!miles || miles <= 0 || !gal || gal <= 0) {
        print(paneId, t("term.usageMpg", { n: "mpg <miles> <gal>" }));
        return true;
      }
      print(paneId, `${(miles / gal).toFixed(1)} mpg`);
      return true;
    }
    if (head === "evrange") {
      const [kS, mS] = arg.split(/\s+/).filter(Boolean);
      const kwh = parseFloat(kS ?? "");
      const eff = parseFloat(mS ?? "");
      if (!kwh || kwh <= 0 || !eff || eff <= 0) {
        print(paneId, t("term.usageEvrange", { n: "evrange <kwh> <miper>" }));
        return true;
      }
      print(paneId, `${(kwh * eff).toFixed(0)} miles`);
      return true;
    }
    if (head === "chargetime") {
      const [kS, pS] = arg.split(/\s+/).filter(Boolean);
      const kwh = parseFloat(kS ?? "");
      const kw = parseFloat(pS ?? "");
      if (!kwh || kwh <= 0 || !kw || kw <= 0) {
        print(paneId, t("term.usageChargetime", { n: "chargetime <kwh> <kw>" }));
        return true;
      }
      const h = kwh / kw;
      print(paneId, h < 1 ? `${Math.round(h * 60)} min` : `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`);
      return true;
    }
    if (head === "torque") {
      const lbft = parseFloat(arg.trim());
      if (!lbft) {
        print(paneId, t("term.usageTorque", { n: "torque <lbft>" }));
        return true;
      }
      print(paneId, `${(lbft * 1.35582).toFixed(1)} N-m`);
      return true;
    }
    if (head === "horsepower") {
      const [tS, rS] = arg.split(/\s+/).filter(Boolean);
      const tq = parseFloat(tS ?? "");
      const rpm = parseFloat(rS ?? "");
      if (!tq || tq <= 0 || !rpm || rpm <= 0) {
        print(paneId, t("term.usageHorsepower", { n: "horsepower <tq> <rpm>" }));
        return true;
      }
      print(paneId, `${(((tq * rpm) / 5252).toFixed(1))} hp`);
      return true;
    }
    if (head === "gearinches") {
      const [rS, cS, wS] = arg.split(/\s+/).filter(Boolean);
      const ring = parseFloat(rS ?? "");
      const cog = parseFloat(cS ?? "");
      const wheel = parseFloat(wS ?? "");
      if (!ring || ring <= 0 || !cog || cog <= 0 || !wheel || wheel <= 0) {
        print(paneId, t("term.usageGearinches", { n: "gearinches <ring> <cog> <wheelin>" }));
        return true;
      }
      const gi = (wheel * ring) / cog;
      print(paneId, `${gi.toFixed(1)}in (${(gi * 0.0254 * Math.PI).toFixed(2)}m development)`);
      return true;
    }
    if (head === "triathlon") {
      const parts = arg.split(/\s+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.some((x) => Number.isNaN(x) || x < 0)) {
        print(paneId, t("term.usageTriathlon", { n: "triathlon <sw> <bk> <rn> [t1] [t2]" }));
        return true;
      }
      const total = parts.reduce((a, b) => a + b, 0);
      print(paneId, `${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")}`);
      return true;
    }
    if (head === "olytotal") {
      const [sS, cS] = arg.split(/\s+/).filter(Boolean);
      const sn = parseFloat(sS ?? "");
      const cj = parseFloat(cS ?? "");
      if (!sn || sn <= 0 || !cj || cj <= 0) {
        print(paneId, t("term.usageOlytotal", { n: "olytotal <snatch> <cj>" }));
        return true;
      }
      print(paneId, `${(sn + cj).toFixed(1)} total`);
      return true;
    }
    if (head === "ppg") {
      const [pS, gS] = arg.split(/\s+/).filter(Boolean);
      const pts = parseFloat(pS ?? "");
      const g = parseFloat(gS ?? "");
      if (Number.isNaN(pts) || !g || g <= 0) {
        print(paneId, t("term.usagePpg", { n: "ppg <pts> <games>" }));
        return true;
      }
      print(paneId, `${(pts / g).toFixed(1)} ppg`);
      return true;
    }
    if (head === "bracket") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 2 || n > 1024) {
        print(paneId, t("term.usageBracket", { n: "bracket <teams>" }));
        return true;
      }
      print(paneId, `${n - 1} games, ${Math.ceil(Math.log2(n))} rounds`);
      return true;
    }
    if (head === "roundrobin") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 2 || n > 1000) {
        print(paneId, t("term.usageRoundrobin", { n: "roundrobin <teams>" }));
        return true;
      }
      print(paneId, `${(n * (n - 1)) / 2} games`);
      return true;
    }
    if (head === "swissrounds") {
      const n = parseInt(arg.trim(), 10);
      if (!n || n < 2 || n > 100000) {
        print(paneId, t("term.usageSwissrounds", { n: "swissrounds <players>" }));
        return true;
      }
      print(paneId, `${Math.ceil(Math.log2(n))} rounds`);
      return true;
    }
    if (head === "hotp") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const secret = (parts[0] ?? "").toUpperCase().replace(/[^A-Z2-7]/g, "");
      const counter = parseInt(parts[1] ?? "", 10);
      if (!secret || Number.isNaN(counter) || counter < 0) {
        print(paneId, t("term.usageHotp", { n: "hotp <secret> <counter>" }));
        return true;
      }
      try {
        const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        let bits = "";
        for (const c of secret) bits += alpha.indexOf(c).toString(2).padStart(5, "0");
        const bytes = new Uint8Array(Math.floor(bits.length / 8));
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
        const msg = new Uint8Array(8);
        let cc = counter;
        for (let i = 7; i >= 0; i--) { msg[i] = cc & 0xff; cc = Math.floor(cc / 256); }
        const k = await crypto.subtle.importKey("raw", bytes as unknown as ArrayBuffer, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
        const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, msg as unknown as ArrayBuffer));
        const off = sig[19] & 0x0f;
        const code = (((sig[off] & 0x7f) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3]) % 1e6;
        print(paneId, String(code).padStart(6, "0"));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
      }
      return true;
    }
    if (head === "bsod") {
      print(paneId, ":(", "Your PC ran into a problem and needs to restart.", "Stop code: TERMINAL_OVERRUN");
      return true;
    }
    if (head === "segfault") {
      print(paneId, "Segmentation fault (core dumped)");
      return true;
    }
    if (head === "nullpointer") {
      print(paneId, "Exception in thread main: NullPointerException (it was null all along)");
      return true;
    }
    if (head === "undef") {
      print(paneId, "undefined is not a function (did you mean to call it?)");
      return true;
    }
    if (head === "dvorak") {
      if (!arg) {
        print(paneId, t("term.usageDvorak", { n: "dvorak <text>" }));
        return true;
      }
      const q = "qwertyuiop[]asdfghjkl;'zxcvbnm,./";
      const d = "'[],.pyfgcrl/=aoeuidhtns-;qjkxbmwvz";
      print(paneId, arg.split("").map((c) => {
        const low = c.toLowerCase();
        const i = q.indexOf(low);
        if (i < 0) return c;
        const n = d[i];
        return c !== low ? n.toUpperCase() : n;
      }).join(""));
      return true;
    }
    if (head === "colemak") {
      if (!arg) {
        print(paneId, t("term.usageColemak", { n: "colemak <text>" }));
        return true;
      }
      const q = "qwertyuiopasdfghjkl;zxcvbnm";
      const cm = "qwfpgjluyarstdhneiozxcvbkm";
      print(paneId, arg.split("").map((c) => {
        const low = c.toLowerCase();
        const i = q.indexOf(low);
        if (i < 0) return c;
        const n = cm[i];
        return c !== low ? n.toUpperCase() : n;
      }).join(""));
      return true;
    }
    if (head === "root") {
      print(paneId, `${root.split("/").filter(Boolean).pop() ?? root}`, root);
      return true;
    }
    return false;
  }

  function expandHistory(cmd: string, h: string[]): string | null {
    // "!!" = last command, "!3" = history entry #3 (as numbered by `history`),
    // "!foo" = most recent command starting with "foo".
    if (cmd !== "!!" && !cmd.startsWith("!")) return cmd;
    const prefix = cmd === "!!" ? "" : cmd.slice(1);
    if (!prefix) return h[0] ?? null;
    if (/^\d+$/.test(prefix)) {
      const n = Number(prefix);
      return n >= 1 && n <= h.length ? h[n - 1] : null;
    }
    return h.find((x) => x.startsWith(prefix)) ?? null;
  }

  async function run(termId: string, paneId: string, raw?: string, historySeed?: string[]) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    let command = (raw ?? pane?.cmd ?? "").trim();
    // Leading "/" resolves against the slash menu: an exact function match
    // runs the completed command ("/git" -> "git"), anything else (absolute
    // paths like "/tmp", unknown names) runs literally in the shell.
    if (command.startsWith("/")) {
      if (command.length === 1) {
        print(paneId, t("terminal.slashHint"));
        return;
      }
      const stripped = command.slice(1);
      const lower = stripped.toLowerCase();
      const hit = SLASH_BY_LEN.find((c) => {
        const name = c.cmd.toLowerCase();
        return lower === name || lower.startsWith(`${name} `);
      });
      if (hit) {
        const rest = stripped.slice(hit.cmd.length).trimStart();
        command = rest ? `${hit.insert.replace(/\s+$/, "")} ${rest}` : hit.insert.trim();
      }
    }
    const h = historySeed ?? hist;
    if (command === "!!" || command.startsWith("!")) {
      const prefix = command === "!!" ? "" : command.slice(1);
      const found = expandHistory(command, h);
      if (!found) {
        if (prefix) print(paneId, t("term.noMatch", { n: prefix }));
        else print(paneId, t("term.noHistory"));
        return;
      }
      command = found;
    }
    // Alias expansion: a saved shortcut in first position expands in place
    // (loop-capped, cycle-safe — an alias can reference another alias).
    {
      const aliases = loadAliases();
      const seen = new Set<string>();
      let guard = 0;
      for (;;) {
        const sp = command.search(/\s/);
        const first = (sp < 0 ? command : command.slice(0, sp)).toLowerCase();
        const exp = aliases[first];
        if (!exp || seen.has(first) || guard >= 10) break;
        seen.add(first);
        guard += 1;
        command = exp + (sp < 0 ? "" : command.slice(sp));
      }
    }
    if (!root || !command || pane?.busy) return;
    // Fresh scrollback for robot runs (opt-in): the echo becomes line one.
    if (tfeat.clearBeforeRun && /^(rn|test|full|retest|reflaky|rerun|dryrun|rtag|runset|runchanged)\b/.test(command)) {
      updatePane(paneId, (p) => (p.lines.length ? { ...p, lines: [], echoes: [] } : p));
    }
    const t0 = Date.now();
    updatePane(paneId, (p) => ({ ...p, busy: true, lastCode: null, flashFail: false, startedAt: t0, runningCmd: command, lastRun: command }));
    const stamp = tfeat.timestamps ? `[${new Date().toLocaleTimeString("en-GB", { hour12: false })}] ` : "";
    print(paneId, `${stamp}${promptChar} ${command}`);
    // Track the echo line for jump-to-command + copy-block features.
    updatePane(paneId, (p) => ({ ...p, echoes: [...(p.echoes ?? []).slice(-200), p.lines.length - 1] }));
    pushHist(command);
    histIdx.current[paneId] = -1;
    // Linked panes (opt-in): mirror the command into the term's other
    // idle panes. History/aliases already expanded above.
    if (tfeat.linkInput && active && active.id === termId) {
      for (const p of active.panes) {
        if (p.id !== paneId && !p.busy) void runLinked(termId, p.id, command);
      }
    }
    updatePane(paneId, (p) => ({ ...p, cmd: "" }));
    try {
      if (!(await builtin(termId, paneId, command))) await shell(paneId, command);
    } finally {
      finishRun(paneId, t0);
    }
  }

  /** Shared run completion: timing pill, slow-flash, branch refresh. */
  function finishRun(paneId: string, t0: number) {
    const ms = Date.now() - t0;
    const slowMs = Math.max(1, Math.min(300, tfeat.slowSeconds ?? 10)) * 1000;
    const fb = { failed: false, slow: ms >= slowMs };
    updatePane(paneId, (p) => {
      const failed = p.lastCode != null && p.lastCode !== 0;
      const slow = ms >= slowMs;
      fb.failed = failed;
      fb.slow = slow;
      // Stamp the echo line with the outcome (opt-in). Builtins have no
      // exit code, so they only get the duration pill (when enabled).
      let lines = p.lines;
      if (tfeat.echoStatus) {
        const idxs = (p.echoes ?? []).filter((i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < p.lines.length);
        const last = idxs.length ? idxs[idxs.length - 1] : -1;
        const mark = p.lastCode == null
          ? (tfeat.autoTiming ? ` · ${fmtMs(ms)}` : "")
          : failed
            ? ` ✗${p.lastCode}${tfeat.autoTiming ? ` · ${fmtMs(ms)}` : ""}`
            : ` ✓${tfeat.autoTiming ? ` · ${fmtMs(ms)}` : ""}`;
        if (last >= 0 && mark) {
          lines = p.lines.slice();
          lines[last] = `${p.lines[last]}${mark}`;
        }
      }
      return {
        ...p,
        lines,
        busy: false,
        runId: null,
        startedAt: null,
        runningCmd: null,
        lastMs: tfeat.autoTiming ? ms : null,
        // Slow-command finish flash (own toggle + 10s floor). Red when the
        // command failed, green when it passed. flashError extends the red
        // flash to failed commands of any duration.
        flashKey: (tfeat.flashDone && slow) || (tfeat.flashError && failed) ? Date.now() : p.flashKey,
        flashFail: failed && ((tfeat.flashDone && slow) || tfeat.flashError),
      };
    });
    // Opt-in completion beep for slow commands (same floor as the flash).
    if (tfeat.bellDone && fb.slow) bellDone(fb.failed);
    // Keep the rich prompt's branch/dirty chip fresh (cheap repo-level call).
    if (tfeat.richPrompt) void refreshGit();
  }

  // Focus the prompt when switching tabs/panes (opt-in). Deferred a tick
  // so the target pane exists in the DOM; harmless when it doesn't.
  useEffect(() => {
    if (!tfeat.focusOnSwitch || !active) return;
    const id = window.setTimeout(() => {
      (document.querySelector(`[data-pane-id="${focusPaneId}"] .term-prompt input`) as HTMLInputElement | null)?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [activeId, focusPaneId, tfeat.focusOnSwitch]);

  // Un-renamed tabs follow the focused pane's folder (opt-in). Manually
  // renamed tabs never match `term N`, so they are left alone.
  useEffect(() => {
    if (!tfeat.autoTabCwd || !active) return;
    if (!/^term \d+$/.test(active.name)) return;
    const label = shortCwd(focusPane?.cwd ?? active.panes[0]?.cwd ?? "");
    if (!label || active.name === label) return;
    const id = active.id;
    setTerms((ts) => ts.map((t) => (t.id === id && /^term \d+$/.test(t.name) && t.name !== label ? { ...t, name: label } : t)));
  }, [terms, activeId, focusPaneId, tfeat.autoTabCwd]);

  /** Linked-pane mirror of run(): echo + execute, no history/alias work. */
  async function runLinked(termId: string, paneId: string, command: string) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!root || !command || !pane || pane.busy) return;
    const t0 = Date.now();
    updatePane(paneId, (p) => ({ ...p, busy: true, lastCode: null, flashFail: false, startedAt: t0, runningCmd: command, lastRun: command }));
    print(paneId, `${promptChar} ${command}`);
    updatePane(paneId, (p) => ({ ...p, echoes: [...(p.echoes ?? []).slice(-200), p.lines.length - 1] }));
    try {
      if (!(await builtin(termId, paneId, command))) await shell(paneId, command);
    } finally {
      finishRun(paneId, t0);
    }
  }

  function nav(paneId: string, dir: 1 | -1) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane) return;
    let i = histIdx.current[paneId] ?? -1;
    i = dir === 1 ? Math.min(i + 1, hist.length - 1) : Math.max(i - 1, -1);
    histIdx.current[paneId] = i;
    updatePane(paneId, (p) => ({ ...p, cmd: i === -1 ? "" : hist[i] ?? "" }));
  }

  function promptAdd(kind: "file" | "folder") {
    if (onRequestNew) {
      onRequestNew(kind === "folder" ? "folder" : "resource");
      return;
    }
  }

  /** Alt+Up/Down: cycle pane focus and land in that pane's prompt. */
  function cyclePane(d: 1 | -1) {
    const ps = active?.panes ?? [];
    if (ps.length < 2) return;
    const i = ps.findIndex((p) => p.id === focusPaneId);
    const next = ps[(i < 0 ? 0 : i + d + ps.length) % ps.length];
    setFocusPaneId(next.id);
    requestAnimationFrame(() => {
      (document.querySelector(`[data-pane-id="${next.id}"] .term-prompt input`) as HTMLInputElement | null)?.focus();
    });
  }

  /** Toggle one folded command block (pane chips + fold/unfold commands share this). */
  function toggleFold(paneId: string, k: number) {
    updatePane(paneId, (prev) => {
      const n = new Set(prev.openBlocks ?? []);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return { ...prev, openBlocks: [...n] };
    });
  }

  // Project file cache for Tab completion (30s TTL, capped walk).
  const fileCache = useRef<{ root: string; at: number; files: string[]; truncated: boolean } | null>(null);
  async function projectFiles(): Promise<{ files: string[]; truncated: boolean }> {
    const now = Date.now();
    const hit = fileCache.current;
    if (hit && hit.root === root && now - hit.at < 30000) return hit;
    const files: string[] = [];
    let truncated = false;
    try {
      const tree = await api.listTree(root);
      const walk = (nodes: TreeNode[] | undefined): void => {
        for (const n of nodes ?? []) {
          if (truncated) return;
          if (files.length >= 8000) { truncated = true; return; }
          const rel = n.path === root ? "" : n.path.startsWith(`${root}/`) ? n.path.slice(root.length + 1) : n.path;
          if (!rel) {
            if (n.children?.length) walk(n.children);
            continue;
          }
          files.push(n.is_dir ? `${rel}/` : rel);
          if (n.is_dir && n.children?.length) walk(n.children);
        }
      };
      walk(Array.isArray(tree) ? (tree as TreeNode[]) : [tree as TreeNode]);
    } catch { /* ignore — completion just finds nothing */ }
    fileCache.current = { root, at: now, files, truncated };
    return fileCache.current;
  }
  /** Bash-style Tab path completion for the focused pane's prompt. */
  async function completeInPane(paneId: string) {
    const pane = terms.flatMap((x) => x.panes).find((q) => q.id === paneId);
    const cmd = pane?.cmd ?? "";
    if (!cmd || pane?.busy) return;
    const m = cmd.match(/(\S*)$/);
    const token = m ? m[1] : "";
    if (!token || token.startsWith("/") || token.startsWith("~")) return;
    const norm = token.startsWith("./") ? token.slice(2) : token;
    const { files } = await projectFiles();
    const hits = files.filter((f) => f.startsWith(norm)).slice(0, 50);
    if (!hits.length) return;
    const prefix = cmd.slice(0, cmd.length - token.length);
    if (hits.length === 1) {
      const done = hits[0].endsWith("/") ? hits[0] : `${hits[0]} `;
      updatePane(paneId, (prev) => (prev.cmd === cmd ? { ...prev, cmd: prefix + done } : prev));
      return;
    }
    let common = hits[0];
    for (const h of hits.slice(1)) {
      let i = 0;
      while (i < common.length && common[i] === h[i]) i++;
      common = common.slice(0, i);
    }
    if (common.length > norm.length) {
      updatePane(paneId, (prev) => (prev.cmd === cmd ? { ...prev, cmd: prefix + common } : prev));
      return;
    }
    print(paneId, hits.slice(0, 10).join("   "));
    if (hits.length > 10) print(paneId, `… (${hits.length - 10} more)`);
  }

  if (!active) return <div className="muted">initializing terminal…</div>;

  return (
    <div className="term-root" data-term-theme={termTheme} data-term-design={termDesign}>
      <div className="panel-card term-side" aria-label="Terminal actions">
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupNew")}</span>
          <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("file")} title={t("tip.termAddFile")}>
            <FilePlus size={14} aria-hidden /> {t("terminal.file")}
          </button>
          <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("folder")} title={t("tip.termAddFolder")}>
            <FolderPlus size={14} aria-hidden /> {t("terminal.folder")}
          </button>
        </div>
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupDisplay")}</span>
          <label className="term-pick" title="Terminal color theme (themes lists all, theme sets one)">
            <span>Theme</span>
            <select value={termTheme} onChange={(e) => applyTermAppearance({ terminalTheme: e.target.value })} aria-label="Terminal color theme">
              <option value={TERMINAL_THEME_AUTO}>Auto (UI theme)</option>
              <optgroup label="Dark">
                {TERMINAL_THEMES.filter((th) => th.mode === "dark").map((th) => (
                  <option key={th.id} value={th.id}>{th.name}</option>
                ))}
              </optgroup>
              <optgroup label="Light">
                {TERMINAL_THEMES.filter((th) => th.mode === "light").map((th) => (
                  <option key={th.id} value={th.id}>{th.name}</option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="term-pick" title="Terminal frame design (designs lists all, design sets one)">
            <span>Design</span>
            <select value={termDesign} onChange={(e) => applyTermAppearance({ terminalDesign: e.target.value })} aria-label="Terminal design">
              {TERMINAL_DESIGNS.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </label>
          <div className="term-fontstep" title="Terminal font size (fontsize command, Ctrl+= / Ctrl+-)">
            <button onClick={() => applyTermFontSize(termFontSize - 1)} disabled={termFontSize <= TERMINAL_FONT_MIN} aria-label="Decrease terminal font size">−</button>
            <span aria-live="polite">{termFontSize}px</span>
            <button onClick={() => applyTermFontSize(termFontSize + 1)} disabled={termFontSize >= TERMINAL_FONT_MAX} aria-label="Increase terminal font size">+</button>
          </div>
        </div>
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupRun")}</span>
          <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "pwd")} title={t("tip.termPwd")}>
            <Folder size={14} aria-hidden /> pwd
          </button>
          <button className="term-run" disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rn")} title={t("tip.termRn")}>
            <Play size={14} aria-hidden /> rn
          </button>
          <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rf")} title={t("tip.termRf")}>
            <FlaskConical size={14} aria-hidden /> rf
          </button>
          {QUICK_FNS.map((q) => (
            <button key={q.label} disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, q.cmd)} title={q.title}>
              <q.Icon size={14} aria-hidden /> {q.label}
            </button>
          ))}
        </div>
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupTools")}</span>
          <button className={showHist ? "active" : ""} onClick={() => setShowHist((v) => !v)} title="Browse, re-run or recall command history">
            <HistoryIcon size={14} aria-hidden />{t("terminal.historyBtn")}{hist.length ? ` (${hist.length})` : ""}
          </button>
          <button disabled={!focusPane} onClick={() => focusPane && void requestClear(focusPane.id)} title={t("terminal.clear")}>
            <Eraser size={14} aria-hidden /> {t("terminal.clear")}
          </button>
          <button disabled={!hist.length} onClick={() => { setHist([]); storeHist(root, []); histIdx.current = {}; }} title={t("terminal.clearHistHint")}>
            <Trash2 size={14} aria-hidden /> {t("terminal.clearHist")}
          </button>
        </div>
        <span className="term-spacer" style={{ flex: 1, minHeight: 4 }} />
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupPanes")}</span>
          <button onClick={splitActive} disabled={!active || active.panes.length >= MAX_PANES} title="Split active terminal (split)">
            <Columns2 size={14} aria-hidden /> {t("terminal.split")}
          </button>
          {active && active.panes.length > 1 && (
            <button onClick={unsplitActive} title="Collapse to one pane (unsplit)">
              <Minimize2 size={14} aria-hidden /> {t("terminal.unsplit")}
            </button>
          )}
        </div>
      </div>
      <div className="term-main">
        <div className="panel-card term-tabsbar">
          <div className="term-tabs" role="tablist" aria-label="Terminals">
          <SquareTerminal size={14} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
          {terms.map((x) => {
            const busy = x.panes.some((p) => p.busy);
            const renaming = renamingId === x.id;
            const termMs = Math.max(-1, ...x.panes.map((p) => p.lastMs ?? -1));
            const termFailed = x.panes.some((p) => p.lastCode != null && p.lastCode !== 0);
            const runningCmd = tfeat.runningCmd ? x.panes.find((p) => p.busy && p.runningCmd)?.runningCmd : undefined;
            return (
              <span key={x.id} role="tab" tabIndex={0} aria-selected={x.id === active.id} className={`term-tab${x.id === active.id ? " active" : ""}${busy ? " busy" : ""}${x.unread ? " unread" : ""}`}
                onClick={() => { if (!renaming) { setActiveId(x.id); setFocusPaneId(x.panes[0]?.id ?? ""); } }}
                onDoubleClick={() => { setRenamingId(x.id); setRenameDraft(x.name); }}
                onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setActiveId(x.id); setTabMenu({ x: e.clientX, y: e.clientY, id: x.id }); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(x.id);
                    setFocusPaneId(x.panes[0]?.id ?? "");
                  }
                }}
                title={`${x.name} · ${x.panes.length} pane${x.panes.length === 1 ? "" : "s"}${busy ? ` · ${t("terminal.running")}${runningCmd ? ` $ ${runningCmd.slice(0, 40)}` : ""}` : termMs >= 0 ? ` · ${fmtMs(termMs)}` : ""} · ${t("terminal.renameTitle")}`}>
                {busy && <span className="term-dot busy sm" aria-hidden />}
                {!busy && x.unread && <span className={`term-dot unread sm${termFailed ? " fail" : ""}`} aria-hidden />}
                {renaming ? (
                  <input
                    className="term-rename"
                    autoFocus
                    value={renameDraft}
                    placeholder={t("terminal.renamePlaceholder")}
                    maxLength={40}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => { renameTerm(x.id, renameDraft); setRenamingId(null); }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") { renameTerm(x.id, renameDraft); setRenamingId(null); }
                      else if (e.key === "Escape") setRenamingId(null);
                    }}
                  />
                ) : (
                  <span className="term-tab-name">{x.name}{x.panes.length > 1 ? ` ×${x.panes.length}` : ""}</span>
                )}
                {terms.length > 1 && !renaming && (
                  <span className="term-tab-x" role="button" aria-label={t("terminal.closeTab", { n: x.name })} title={t("terminal.closeTab", { n: x.name })}
                    onClick={(e) => { e.stopPropagation(); void closeTerm(x.id); }}>
                    <X size={12} aria-hidden />
                  </span>
                )}
              </span>
            );
          })}
          <button className="term-newbtn" onClick={() => addTermCapped()} disabled={terms.length >= MAX_TERMS} title="New terminal (new)"><Plus size={13} aria-hidden /> {t("terminal.newTerm")}</button>
          {active.panes.length === 1 && (() => {
            const fp = focusPane ?? active.panes[0];
            if (!fp) return null;
            const full = fp.cwd ? `${root}/${fp.cwd}` : root;
            return (
              <>
                <span style={{ flex: 1, minWidth: 8 }} />
                <span className="term-mdiv" aria-hidden />
                <span className="term-status">
                  <span className={`term-dot${fp.busy ? " busy" : ""}`} aria-hidden />
                  <span
                    className={`term-cwdpill${tfeat.copyCwd ? " clickable" : ""}`}
                    title={tfeat.copyCwd ? `${full} — click to copy` : full}
                    onClick={tfeat.copyCwd ? () => copyFullCwd(full) : undefined}
                  >
                    {copiedCwdTerm ? <Check size={12} aria-hidden /> : <Folder size={12} aria-hidden />}
                    <span>{shortCwd(fp.cwd)}</span>
                  </span>
                  {tfeat.runningCmd && fp.busy && fp.runningCmd && (
                    <span className="term-cmd" title={fp.runningCmd}>{fp.runningCmd.slice(0, 48)}</span>
                  )}
                  {!!fp.lines.length && (
                    <span className="term-lines muted">{fp.lines.length}</span>
                  )}
                  {fp.lastMs != null && (
                    <span className={`term-lines${msTone(fp.lastMs)}`} title={`last command took ${fmtMs(fp.lastMs)}`}>{fmtMs(fp.lastMs)}</span>
                  )}
                  {fp.busy && (
                    <span className="term-running">
                      <LoaderCircle size={12} aria-hidden className="spin" />
                      {t("terminal.running")}
                      {tfeat.liveElapsed && fp.startedAt != null && ` ${Math.max(0, Math.round((Date.now() - fp.startedAt) / 1000))}s`}
                    </span>
                  )}
                </span>
                <div className="dg-actionbar" role="group" aria-label="Pane actions">
                  <button className="icon-btn dg-act" onClick={() => copyPane(fp.id)} title={t("terminal.copy")}>
                    {copiedPane === fp.id ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  </button>
                  <button className="icon-btn dg-act" onClick={() => void requestClear(fp.id)} title={t("terminal.clear")}>
                    <Eraser size={13} aria-hidden />
                  </button>
                  {fp.busy && !!fp.runId && (
                    <button className="icon-btn danger dg-act" onClick={() => stopPane(fp.id)} title={t("terminal.stop")}>
                      <Square size={12} aria-hidden />
                    </button>
                  )}
                </div>
              </>
            );
          })()}
        </div>
        {tabMenu && (() => {
          const target = terms.find((x) => x.id === tabMenu.id);
          if (!target) return null;
          const close = () => setTabMenu(null);
          const item = (label: string, Icon: typeof X, fn: () => void, danger = false, disabled = false) => (
            <button key={label} className={danger ? "danger" : ""} disabled={disabled} onClick={() => { close(); fn(); }}>
              <Icon size={14} aria-hidden /> {label}
            </button>
          );
          return (
            <>
              <div className="dock-menu-veil" onClick={close} onContextMenu={(e) => { e.preventDefault(); close(); }} />
              <MenuShell className="dock-menu" style={{ left: tabMenu.x, top: tabMenu.y }} onContextMenu={(e) => e.preventDefault()}>
                <div className="dock-menu-head">{target.name}</div>
                {item(t("terminal.renameTerm"), Pencil, () => { setRenamingId(target.id); setRenameDraft(target.name); })}
                {item(t("terminal.newTermHere"), SquareTerminal, () => addTermCapped(focusPane?.cwd ?? ""), false, terms.length >= MAX_TERMS)}
                {item(t("terminal.duplicateTerm"), Copy, () => duplicateTerm(target.id), false, terms.length >= MAX_TERMS)}
                {item(t("terminal.reloadTerm"), RotateCcw, () => void reloadTerm(target.id))}
                {item(t("terminal.saveTranscript"), Save, () => saveTranscript(target.id))}
                {item(t("terminal.copyCwd"), Folder, () => {
                  const tp = target.id === activeId ? (focusPane ?? target.panes[0]) : target.panes[0];
                  void copyFallback(tp?.cwd ? `${root}/${tp.cwd}` : root);
                })}
                <div className="dock-sep" />
                {item(t("terminal.closeOthers"), X, () => void closeOthers(target.id), false, terms.length <= 1)}
                {item(t("terminal.closeTab", { n: target.name }), X, () => void closeTerm(target.id), true)}
              </MenuShell>
            </>
          );
        })()}
      </div>
      {showHist && hist.length > 0 && (
        <div className="term-hist">
          <div className="term-hist-head">
            <HistoryIcon size={13} aria-hidden />
            <strong>{t("terminal.histTitle")}</strong>
            <span className="muted">{t("terminal.histHint")}</span>
            <span style={{ flex: 1 }} />
            <button className="icon-btn sm" onClick={() => setShowHist(false)} aria-label={t("common.close")}>
              <X size={13} aria-hidden />
            </button>
          </div>
          <div className="term-hist-list">
            {hist.map((h, i) => (
              <div key={`${i}:${h}`} className="kwrow term-hist-row" title={h} onClick={() => focusPane && updatePane(focusPane.id, (p) => ({ ...p, cmd: h }))} style={{ cursor: "pointer" }}>
                <span className="term-hist-cmd">{h}</span>
                <button className="icon-btn sm" title="Run now in focused pane"
                  onClick={(e) => { e.stopPropagation(); focusPane && run(active.id, focusPane.id, h); }}>
                  <Play size={12} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {showHist && !hist.length && (
        <div className="muted" style={{ fontSize: 12 }}>{t("terminal.noHist")}</div>
      )}
      <div className={`term-panes${zoomPane ? " zoomed" : ""}`}>
        {active.panes.map((p) => (
          <PaneView key={p.id} pane={p}
            cwdLabel={shortCwd(p.cwd)}
            cwdFull={p.cwd ? `${root}/${p.cwd}` : root}
            bare={active.panes.length === 1}
            promptChar={promptChar}
            gitBranch={gitInfo?.branch}
            gitDirty={gitInfo ? !gitInfo.clean : false}
            gitAhead={gitInfo?.ahead ?? 0}
            gitBehind={gitInfo?.behind ?? 0}
            exitCode={p.lastCode}
            hist={hist}
            tfeat={tfeat}
            onOpenFile={openPaneFile}
            onOpenUrl={(url) => openPaneUrl(p.id, url)}
            onFind={(v) => updatePane(p.id, (prev) => ({ ...prev, find: v }))}
            lightBg={termLightBg}
            onToggleFold={(k) => toggleFold(p.id, k)}
            onFontStep={(d) => applyTermFontSize(d === "reset" ? TERMINAL_FONT_DEFAULT : termFontSize + d)}
            onTabComplete={() => void completeInPane(p.id)}
            onCyclePane={(d) => cyclePane(d)}
            onEof={() => void closePane(active.id, p.id)}
            zoomed={zoomPane === p.id}
            canZoom={active.panes.length > 1}
            onZoom={() => setZoomPane((z) => (z === p.id ? null : p.id))}
            onFocusPane={() => setFocusPaneId(p.id)}
            onCmd={(v) => updatePane(p.id, (prev) => ({ ...prev, cmd: v }))}
            onSubmit={() => run(active.id, p.id)}
            onSubmitRaw={(c) => run(active.id, p.id, c)}
            onNav={(dir) => nav(p.id, dir)}
            onClear={() => void requestClear(p.id)}
            onStop={() => stopPane(p.id)}
            canStop={p.busy && !!p.runId}
            onCopy={() => copyPane(p.id)}
            copied={copiedPane === p.id}
            onClose={() => void closePane(active.id, p.id)}
            canClose={active.panes.length > 1}
            placeholder={t("terminal.placeholder")} />
        ))}
      </div>
      </div>
    </div>
  );
}
