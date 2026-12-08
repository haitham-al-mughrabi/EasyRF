import { useEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode, type ReportSuite } from "./api";
import { loadSettings, aiBackendFor } from "./settings";
import { generatePassword, generatePhone, generateUsername, generateUuid, generateCoinFlip, generateDice, generateParagraph, toSnakeCase, pick, COUNTRIES } from "./testData";
import { loadNotes, storeNotes } from "./NotesPanel";
import { useT } from "./i18n";
import {
  Check,
  Columns2,
  Copy,
  Eraser,
  FilePlus,
  FlaskConical,
  Folder,
  FolderPlus,
  GitBranch,
  History as HistoryIcon,
  Info,
  List,
  LoaderCircle,
  Minimize2,
  Package,
  Play,
  Plus,
  Square,
  SquareTerminal,
  Trash2,
  X,
} from "lucide-react";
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
  { cmd: "clear", insert: "clear", desc: "Wipe this pane" },
  { cmd: "history", insert: "history", desc: "Show saved command history (history clear wipes it)" },
  { cmd: "repeat", insert: "repeat ", desc: "Re-run a command n times (repeat <n> <cmd>)" },
  { cmd: "export", insert: "export ", desc: "Save this pane's transcript to a file" },
  { cmd: "json", insert: "json ", desc: "Pretty-print a JSON file" },
  { cmd: "copy", insert: "copy", desc: "Copy this pane's output" },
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
  { cmd: "aireview", insert: "aireview ", desc: "AI review of the diff" },
  { cmd: "commitmsg", insert: "commitmsg", desc: "AI commit message for staged changes" },
  { cmd: "otp", insert: "otp", desc: "Random 6-digit verification code" },
  { cmd: "varcheck", insert: "varcheck ", desc: "Unresolved ${VAR} references in a file" },
  { cmd: "gentest", insert: "gentest ", desc: "AI test case for a keyword" },
  { cmd: "gendoc", insert: "gendoc ", desc: "AI [Documentation] for a keyword" },
  { cmd: "exportall", insert: "exportall ", desc: "Save every pane's transcript to a folder" },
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
  { cmd: "!!", insert: "!!", desc: "Repeat the last command" },
];

// Longest-name-first so multi-word commands ("add file") win over prefixes.
const SLASH_BY_LEN = [...SLASH_COMMANDS].sort((a, b) => b.cmd.length - a.cmd.length);

const HIST_KEY = "easyrf.termhist.v1";
const HIST_CAP = 50;
const MAX_PANES = 3;

// One-click actions for the toolbar. Each runs as if typed in the focused pane
// (tracked + stoppable like any other command).
const QUICK_FNS = [
  { label: "versions", title: "python + robot versions", cmd: "python3 --version && python3 -m robot --version", Icon: Info },
  { label: "ls", title: "list pane directory", cmd: "ls -la", Icon: List },
  { label: "git", title: "git status", cmd: "git status", Icon: GitBranch },
  { label: "pip list", title: "installed python packages", cmd: "pip list", Icon: Package },
];

type PaneState = { id: string; lines: string[]; cmd: string; busy: boolean; cwd: string; runId: string | null };
type TermState = { id: string; name: string; panes: PaneState[] };

// Strip ANSI color/motion codes so tool output (pytest, robot, ls --color)
// stays readable in the plain <pre> log.
function stripAnsi(s: string): string {
  return s
    .replace(/\x1b\][^\x07]*(?:\x07|\x1b\\)/g, "")
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
}

// Short prompt label for a pane dir: "" -> "~", else "~/rel" (front-trimmed).
function shortCwd(cwd: string): string {
  if (!cwd) return "~";
  const s = `~/${cwd}`;
  return s.length > 26 ? "…/" + s.slice(-25) : s;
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

let seq = 0;
const nextId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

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

function PaneView({ pane, cwdLabel, cwdFull, bare, onFocusPane, onCmd, onSubmit, onSubmitRaw, onNav, onClear, onStop, canStop, onCopy, copied, onClose, canClose, placeholder }: {
  pane: PaneState;
  cwdLabel: string;
  cwdFull: string;
  /** When true the header lives in the merged tab strip — render body only. */
  bare?: boolean;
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
  const preRef = useRef<HTMLPreElement | null>(null);
  const [slashIdx, setSlashIdx] = useState(0);
  const [slashFocus, setSlashFocus] = useState(false);
  useEffect(() => {
    const el = preRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pane.lines, pane.busy]);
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
    <div className={`term-pane${pane.busy ? " busy" : ""}`}>
      {!bare && (
      <div className="term-pane-head">
        <span className={`term-dot${pane.busy ? " busy" : ""}`} aria-hidden />
        <Folder size={12} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
        <span className="term-cwd" title={cwdFull}>{cwdLabel}</span>
        {!!pane.lines.length && (
          <span className="term-lines muted" title={t("terminal.lines", { n: pane.lines.length })}>{pane.lines.length}</span>
        )}
        <span style={{ flex: 1 }} />
        {pane.busy && (
          <span className="term-running">
            <LoaderCircle size={12} aria-hidden className="spin" />
            {t("terminal.running")}
          </span>
        )}
        <button className="icon-btn sm" onClick={onCopy} title={t("terminal.copy")}>
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
        </button>
        <button className="icon-btn sm" onClick={onClear} title={t("terminal.clear")}><Eraser size={13} aria-hidden /></button>
        {canStop && <button className="icon-btn sm danger" onClick={onStop} title={t("terminal.stop")}><Square size={12} aria-hidden /></button>}
        {canClose && <button className="icon-btn sm" onClick={onClose} title={t("terminal.closePane")}><X size={13} aria-hidden /></button>}
      </div>
      )}
      {pane.lines.length ? (
        <pre className="log term-out" ref={preRef}>{pane.lines.slice(-500).join("\n")}</pre>
      ) : (
        <div className="term-empty">{t("terminal.emptyOut")}</div>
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
      <div className="term-prompt">
        <span className="term-ps1" title={cwdFull}>{cwdLabel}</span>
        <span className="term-dollar" aria-hidden>$</span>
        <input value={pane.cmd} onChange={(e) => onCmd(e.target.value)}
          onFocus={() => { onFocusPane(); setSlashFocus(true); }}
          onBlur={() => setSlashFocus(false)}
          onKeyDown={(e) => {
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
          }}
          placeholder={placeholder} disabled={pane.busy}
          style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
          aria-label={placeholder} />
        {canStop && (
          <button className="term-stop" onClick={onStop} title={t("terminal.stop")}>
            <Square size={11} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Terminal({ root, onChanged, onRequestNew, onOpenFile, onFixAll, onOpenBuilder, aiKey }: { root: string; onChanged: () => void; onRequestNew?: (kind: "resource" | "robot" | "pylib" | "variables" | "folder") => void; onOpenFile?: (absPath: string) => void; onFixAll?: () => void; onOpenBuilder?: (kind: "kw" | "test") => void; aiKey?: string }) {
  const { t } = useT();
  const [terms, setTerms] = useState<TermState[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [focusPaneId, setFocusPaneId] = useState<string>("");
  const [hist, setHist] = useState<string[]>(() => loadHist(root));
  const [env, setEnv] = useState<string>("detecting environment…");
  const [copiedPane, setCopiedPane] = useState<string>("");
  const [showHist, setShowHist] = useState(false);
  const histIdx = useRef<Record<string, number>>({});
  const loadDepth = useRef(0);
  const watchDepth = useRef(0);
  const dirStack = useRef<Record<string, string[]>>({});
  const sleepers = useRef(new Map<string, { cancelled: boolean }>());
  const termCount = useRef(0);

  const active = terms.find((x) => x.id === activeId) ?? terms[0];
  const focusPane: PaneState | undefined = active?.panes.find((p) => p.id === focusPaneId) ?? active?.panes[0];

  function makePane(lines: string[] = [], cwd = ""): PaneState {
    return { id: nextId("pane"), lines, cmd: "", busy: false, cwd, runId: null };
  }

  function makeTerm(banner: string[]): TermState {
    termCount.current += 1;
    return { id: nextId("term"), name: `term ${termCount.current}`, panes: [makePane(banner)] };
  }

  // Fresh terminal per project, with a neofetch-style banner once env resolves.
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
      const term = makeTerm(bannerLines(root, e));
      setTerms([term]);
      setActiveId(term.id);
      setFocusPaneId(term.panes[0].id);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  function updatePane(paneId: string, fn: (p: PaneState) => PaneState) {
    setTerms((ts) => ts.map((term) => ({ ...term, panes: term.panes.map((p) => (p.id === paneId ? fn(p) : p)) })));
  }

  function print(paneId: string, ...parts: string[]) {
    updatePane(paneId, (p) => ({ ...p, lines: [...p.lines, ...parts] }));
  }

  function pushHist(command: string) {
    setHist((h) => {
      const next = [command, ...h.filter((x) => x !== command)].slice(0, HIST_CAP);
      storeHist(root, next);
      return next;
    });
  }

  function addTerm() {
    const term = makeTerm(bannerLines(root, env));
    setTerms((ts) => [...ts, term]);
    setActiveId(term.id);
    setFocusPaneId(term.panes[0].id);
  }

  function closeTerm(termId: string) {
    setTerms((ts) => {
      if (ts.length <= 1) return [makeTerm(bannerLines(root, env))];
      return ts.filter((x) => x.id !== termId);
    });
  }

  function splitActive() {
    if (!active || active.panes.length >= MAX_PANES) return;
    const pane = makePane([`— split ${active.panes.length + 1} · same project root · type \`help\` —`]);
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [...x.panes, pane] } : x)));
    setFocusPaneId(pane.id);
  }

  function unsplitActive() {
    if (!active) return;
    const keep = active.panes.find((p) => p.id === focusPaneId) ?? active.panes[0];
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [{ ...keep }] } : x)));
    setFocusPaneId(keep.id);
  }

  function closePane(termId: string, paneId: string) {
    setTerms((ts) => ts.map((x) => {
      if (x.id !== termId) return x;
      if (x.panes.length <= 1) return makeTerm(bannerLines(root, env));
      return { ...x, panes: x.panes.filter((p) => p.id !== paneId) };
    }));
  }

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
      let out = stripAnsi(r.output) || "(no output)";
      if (cap > 0 && out.length > cap) out = `${out.slice(0, cap)}\n… (truncated, ${out.length - cap} more chars)`;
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
    const text = pane.lines.join("\n");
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
        const sys = "You are a Robot Framework expert helping inside the EasyRF IDE. Be concise.";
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
      updatePane(paneId, (p) => ({ ...p, lines: [] }));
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
      closePane(termId, paneId);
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
    if (head === "reset") {
      updatePane(paneId, (p) => ({ ...p, lines: bannerLines(root, env), cmd: "" }));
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
        await api.writeFile(abs, pane ? pane.lines.join("\n") : "");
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
      if (!hist.length) {
        print(paneId, t("term.noHistory"));
        return true;
      }
      print(paneId, ...hist.slice().reverse().map((x, i) => `${hist.length - i}. ${x}`));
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
        "find: grep <text> · find <pat> · usages <kw> · doc <kw> · var [filter]",
        "git: st · status · diff · br · branches · co <b> · lg · stash · pop · commit <msg> · push · pull · fetch · amend",
        "files: cat · open · add file · mkdir · cp · mv · rm · ren · info · reveal · backup",
        "tools: tidy · lint · doctor · fix · serve · py · pyfile · pip install · venv",
        "data: uuid · pass · mail · phone · coin · dice · pin · lorem · slug · token · b64",
        "term: help · which · echo · sleep · jobs · load · repeat · export · calc · cheat",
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
        const r = await api.apiSend("GET", url, [], [], undefined, 15);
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
        const r = await api.apiSend("POST", url, [["Content-Type", "application/json"]], [], bodyText, 15);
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
        const r = await api.apiSend("GET", `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, [], [], undefined, 15);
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
        const r = await api.apiSend("GET", url, [], [], undefined, 15);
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
        const r = await api.apiSend("GET", `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(word)}&max=12`, [], [], undefined, 15);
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
        const r = await api.apiSend("GET", url, [], [], undefined, 30);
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
        const r = await api.apiSend("PUT", url, [["Content-Type", "application/json"]], [], bodyText, 15);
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
      setTerms((ts) => ts.map((x) => ({ ...x, panes: x.panes.map((p) => ({ ...p, lines: [] })) })));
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
        const r = await api.apiSend("GET", "https://api.ipify.org", [], [], undefined, 10);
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
          const r = await api.apiSend("GET", url, [], [], undefined, 15);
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
      ];
      print(paneId, tips[Math.floor(Math.random() * tips.length)]);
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
          await api.writeFile(`${root}/${dir}/pane-${i}.txt`, p.lines.join("\n"));
        }
        onChanged();
        print(paneId, t("term.exportedAll", { n: i, d: dir }));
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
    if (head === "totp") {
      const secret = arg.trim().replace(/\s+/g, "").toUpperCase();
      if (!secret || !/^[A-Z2-7]+=*$/.test(secret)) {
        print(paneId, t("term.usageTotp", { n: "totp <base32-secret>" }));
        return true;
      }
      try {
        if (!crypto.subtle) throw new Error("WebCrypto unavailable");
        const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        let bits = "";
        for (const c of secret.replace(/=+$/, "")) {
          const v = ALPHA.indexOf(c);
          if (v < 0) throw new Error("invalid base32");
          bits += v.toString(2).padStart(5, "0");
        }
        const bytes = new Uint8Array(Math.floor(bits.length / 8));
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
        const ctr = new ArrayBuffer(8);
        new DataView(ctr).setBigUint64(0, BigInt(Math.floor(Date.now() / 30000)));
        const key = await crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
        const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, ctr));
        const off = sig[sig.length - 1] & 0x0f;
        const code = ((sig[off] & 0x7f) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
        print(paneId, String(code % 1000000).padStart(6, "0"));
      } catch (e: any) {
        print(paneId, String(e?.message ?? e));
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
        const r = await api.apiSend("GET", `https://rdap.org/domain/${domain}`, [], [], undefined, 15);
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
        const r = await api.apiSend("GET", `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`, [], [], undefined, 15);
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
        const r = await api.apiSend("GET", `http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city,isp,org,query`, [], [], undefined, 15);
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
        const bytes = new Uint8Array(Math.floor(bits.length / 8));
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
    updatePane(paneId, (p) => ({ ...p, busy: true }));
    print(paneId, `$ ${command}`);
    pushHist(command);
    histIdx.current[paneId] = -1;
    updatePane(paneId, (p) => ({ ...p, cmd: "" }));
    try {
      if (!(await builtin(termId, paneId, command))) await shell(paneId, command);
    } finally {
      updatePane(paneId, (p) => ({ ...p, busy: false, runId: null }));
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

  if (!active) return <div className="muted">initializing terminal…</div>;

  return (
    <div className="term-root">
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
          <button disabled={!focusPane} onClick={() => focusPane && updatePane(focusPane.id, (p) => ({ ...p, lines: [] }))} title={t("terminal.clear")}>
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
            return (
              <span key={x.id} role="tab" tabIndex={0} aria-selected={x.id === active.id} className={`term-tab${x.id === active.id ? " active" : ""}${busy ? " busy" : ""}`}
                onClick={() => { setActiveId(x.id); setFocusPaneId(x.panes[0]?.id ?? ""); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(x.id);
                    setFocusPaneId(x.panes[0]?.id ?? "");
                  }
                }}
                title={`${x.name} · ${x.panes.length} pane${x.panes.length === 1 ? "" : "s"}${busy ? ` · ${t("terminal.running")}` : ""}`}>
                {busy && <span className="term-dot busy sm" aria-hidden />}
                <span className="term-tab-name">{x.name}{x.panes.length > 1 ? ` ×${x.panes.length}` : ""}</span>
                {terms.length > 1 && (
                  <span className="term-tab-x" role="button" aria-label={t("terminal.closeTab", { n: x.name })} title={t("terminal.closeTab", { n: x.name })}
                    onClick={(e) => { e.stopPropagation(); closeTerm(x.id); }}>
                    <X size={12} aria-hidden />
                  </span>
                )}
              </span>
            );
          })}
          <button className="icon-btn sm" onClick={addTerm} title="New terminal (new)"><Plus size={13} aria-hidden /> {t("terminal.newTerm")}</button>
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
                  <span className="term-cwdpill" title={full}>
                    <Folder size={12} aria-hidden />
                    <span>{shortCwd(fp.cwd)}</span>
                  </span>
                  {!!fp.lines.length && (
                    <span className="term-lines muted">{fp.lines.length}</span>
                  )}
                  {fp.busy && (
                    <span className="term-running">
                      <LoaderCircle size={12} aria-hidden className="spin" />
                      {t("terminal.running")}
                    </span>
                  )}
                </span>
                <div className="dg-actionbar" role="group" aria-label="Pane actions">
                  <button className="icon-btn dg-act" onClick={() => copyPane(fp.id)} title={t("terminal.copy")}>
                    {copiedPane === fp.id ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  </button>
                  <button className="icon-btn dg-act" onClick={() => updatePane(fp.id, (p) => ({ ...p, lines: [] }))} title={t("terminal.clear")}>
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
      <div className="term-panes">
        {active.panes.map((p) => (
          <PaneView key={p.id} pane={p}
            cwdLabel={shortCwd(p.cwd)}
            cwdFull={p.cwd ? `${root}/${p.cwd}` : root}
            bare={active.panes.length === 1}
            onFocusPane={() => setFocusPaneId(p.id)}
            onCmd={(v) => updatePane(p.id, (prev) => ({ ...prev, cmd: v }))}
            onSubmit={() => run(active.id, p.id)}
            onSubmitRaw={(c) => run(active.id, p.id, c)}
            onNav={(dir) => nav(p.id, dir)}
            onClear={() => updatePane(p.id, (prev) => ({ ...prev, lines: [] }))}
            onStop={() => stopPane(p.id)}
            canStop={p.busy && !!p.runId}
            onCopy={() => copyPane(p.id)}
            copied={copiedPane === p.id}
            onClose={() => closePane(active.id, p.id)}
            canClose={active.panes.length > 1}
            placeholder={t("terminal.placeholder")} />
        ))}
      </div>
      </div>
    </div>
  );
}
