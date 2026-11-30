// Lightweight offline spell checker for Robot Framework prose.
// Checks comments / documentation / test names — never code, variables,
// paths, tags or known keywords. Zero dependencies, runs in the editor.

export type Misspelling = {
  line: number; // 1-based
  column: number; // 1-based
  length: number;
  word: string;
  suggestions: string[];
};

const CUSTOM_KEY = "easyrf.spell.dict.v1";

// ~1000 common English words (lowercase). Kept compact on purpose —
// tech/Robot terms live in TECH_WORDS below.
const BASE_WORDS = (
  "a about above after again against all almost also always among amount another any anyone around because been before being below between both but can cannot could did do does doing down during each few for from further had has have having here how into is it its itself more most other over own same should so some such than that the their them then there these they this those through to under until up very was were what when where which while who whom why with you your time people way day man thing woman life child world school state family student group country problem hand part place case week company system program question work night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car community name team minute idea kid body information back parent face others level office door health person art war history party result change morning reason research girl guy moment air teacher force education able above across act action add admin after age ago agree air allow almost alone along already always among amount another any anyone area around arrive art ask assume attack author avoid away baby back bad ball bank bar base beat beautiful become bed before begin behind believe belong below best better between beyond big bill bit black blood board body book born both bottom box boy break bring broad broke brown build built buy call calm came can capital car carry catch cause cell center central century certain chair chance change charge check child choice choose church citizen city civil claim class clear close coach cold color come common cost could count country course court cover create crime cross cry culture cup current cut deal death debate decade decide deep defense degree demand did die differ different difficult dinner direct door doubt down draw dream dress drink drive drop dry due during each early east easy eat edge education effect effort eight either election else employee end energy enjoy enough enter entire even evening event ever every everybody everything else exact exist expect expense explain eye face fact fail fall false far fast father fear feel few field fight figure fill film final fine finger finish fire fish floor fly focus follow food foot force foreign forget form forth forty forum found frame free fresh friend front full fund future game garden gas general girl give glass goal gold good great green ground group grow growth guess gun guy habit hair half hall hand hang happen happy hard have head health hear heart heat heavy help here high history hit hold home hope horse hospital hot hotel hour house how huge human hundred hurry hurt idea identify image imagine impact import issue item join just keep key kid kill kind kitchen know land large last late later laugh law lead learn least leave left leg legal less let letter level lie life light like likely limit line link list live load local long look lose loss lot love low luck made mail main make man many march mark market marry match matter may maybe mean meet member memory mental month more morning most mother mouth move movie much music must name nation near neck need never new news next night none nor north note nothing notice now number occur offer office often oil old once one only open word work world worry would write yard year yes yet young able about above accept accord across action actor after again allow almost alone along aloud alter angel anger angle ankle apart apple apply arena arrange arrest arrive art aside ask asset avoid awake award aware bacon badge baker basic beach beard beast begin belly below bench berry birth black blade blame blank blast blend bless blind block blood board boast body bonus book booth bound brain brand brave bread break brick bride brief bring broad broke brown brush build bunch buy cabin cable cake calm camera camp can cancel cannon canvas carry catch cause cell chain chair chalk champ chant chaos charm chart chase cheap check cheese chest chief child choir choose civil claim class clean clear clerk click cliff climb clock close cloth cloud coach coast color comedy common cool copy cost could count court cover crack craft crash crazy cream crime cross crowd crown crude crush cry curve cycle daily dance death delay depth diary dirty divide dizzy donor doubt dozen draft drain drama drank dream dress dried drink drive eager early earth eight elbow elder elect elite empty enemy enjoy enter entry equal error essay event every exact exist extra faint faith false fault favor feast fence fever field fifth fifty fight final first flame flash fleet floor flour fluid focus force forth forty forum found frame fresh front frost fruit funny giant given glass globe glory glove grade grain grand grant grape grass great green greet greetings guard guess guest guide habit happy heart heavy hello honey honor horse hotel house human hurry ideal image imply index inner input issue joint judge juice knife knock known label large laugh layer learn least leave legal lemon level light limit linen liver local logic loose lover lower lucky lunch magic major maker march match maybe mayor meant medal media metal merry might minor minus model money month moral motor mount mouse mouth movie music nasty never night noble noise north novel nurse occur ocean offer often older olive open opera order other ought outer owner paint panel paper party patch pause peace penny phase phone photo piano piece pilot pitch place plain plane plant plate point pound power press price pride prime print prize proof proud prove queen quick quiet quite radio raise range rapid ratio reach ready realm rebel refer renew reply rider right river roast robot roman rough round route royal rural salad scale scene score sense serve setup settle seven shade shake shall shape share sharp sheep sheet shelf shell shift shine shirt shock short shout shown sight silly since sixth skill skirt sleep slice slide smoke snake solar solid solve sorry sound south space spare speak speed spell spend spice split spoke sport staff stage stair stand start state steam steel steep stick still stock stone stood store storm story strip style sugar suite sunny super sweet table taken taste teach teeth thank their theme there thick thing think third those three threw throw thumb tiger tight tired title today token tooth topic total touch tough tower town track trade trail train treat trend trial tribe trick truck truly trust truth twice under union unite until upper upset urban usual valid value video visit vital voice voter waste watch water wheel where which while white whole whose woman women world worry worth would wound write wrong wrote yield young youth hello world verify login logout user admin test suite case task smoke health service check compose content guard shared flat layout module action call generic page valid invalid empty equal contain start should with from that this have will there their what when which while born bring brown build check childclass could cover").split(/\s+/);

const TECH_WORDS = (
  "robot framework playwright selenium browser api suite teardown setup template timeout documentation tags argument return keyword test task variable variables resource library metadata catenate evaluate log repeat teardown teardown async await teardown playwright screenshot locator page object model teardown todo FIXME NOTE HACK XXX todo fixme login logout signup username password email phone token auth oauth url uri json xml yaml html css javascript java typescript xpath scrollable python venv pip pytest pabot rfbrowser webdriver grid playwright smoke sanity regression acceptance e2e backend frontend devops ci cd docker kubernetes git commit push pull branch merge rebase stash diff checkout untracked staged unstaged vars uat qa prod dev stage prod staging localhost endpoint payload header query param body response request status code teardown teardown catenate append remove create dictionary list evaluate repeat retry wait sleep fail pass skip teardown teardown teardown catenate greet greeting compose smoke health service module action call generic page login provider coordinator training musaned uat localhost teardown teardown"
).split(/\s+/);

const ACRONYMS = new Set(
  "api url uri ui ux qa uat e2e ci cd http https json xml yaml html css js ts py db sql os id ip dns tcp tls otp sms otp pin otp".split(/\s+/)
);

const BASE_SET = new Set<string>([...BASE_WORDS, ...TECH_WORDS, "not"].map((w) => w.toLowerCase()));

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return dp[b.length];
}

export function loadCustomDict(): Set<string> {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x) => typeof x === "string").map((x: string) => x.toLowerCase()));
  } catch {
    return new Set();
  }
}

export function addCustomWord(word: string): void {
  const w = word.toLowerCase().trim();
  if (!w) return;
  try {
    const cur = loadCustomDict();
    cur.add(w);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([...cur].slice(0, 2000)));
  } catch {
    /* ignore */
  }
}

export function setCustomDict(words: string[]): void {
  try {
    const clean = [...new Set(words.map((w) => w.toLowerCase().trim()).filter(Boolean))].slice(0, 2000);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(clean));
  } catch {
    /* ignore */
  }
}

export function suggestionsFor(word: string, extra?: Set<string>): string[] {
  const low = word.toLowerCase();
  if (low.length < 3 || low.length > 20) return [];
  const pool: string[] = [];
  // Only scan words with same first letter + similar length (fast).
  for (const c of BASE_SET) {
    if (c[0] !== low[0]) continue;
    if (Math.abs(c.length - low.length) > 2) continue;
    pool.push(c);
  }
  if (extra) {
    for (const c of extra) {
      if (c[0] !== low[0]) continue;
      if (Math.abs(c.length - low.length) > 2) continue;
      pool.push(c);
    }
  }
  const scored: { w: string; d: number }[] = [];
  for (const c of pool) {
    if (c === low) return [];
    const d = levenshtein(low, c);
    if (d <= 2) scored.push({ w: c, d });
  }
  scored.sort((a, b) => a.d - b.d || a.w.length - b.w.length);
  return scored.slice(0, 3).map((s) => s.w);
}

export type SpellOptions = {
  knownKeywords?: string[];
  knownVariables?: string[];
  customDict?: Set<string>;
  minLength?: number;
};

const VAR_RE = /[$@&%]\{[^}]*\}/g;
const URL_RE = /https?:\/\/[^\s|]+/g;
const PATH_RE = /[A-Za-z0-9_.\-\\/]*\.(?:robot|resource|py|yaml|yml|json|xml|txt|csv|toml|cfg|ini)\b/gi;
const SECTION_RE = /^\s*\|?\s*\*{3}.*\*{3}\s*\|?\s*$/;
const WORD_RE = /[A-Za-z][A-Za-z']*/g;

export function findMisspellings(content: string, opts: SpellOptions = {}): Misspelling[] {
  const minLen = opts.minLength ?? 3;
  const custom = opts.customDict ?? new Set<string>();
  // Known project words (keyword/variable names) are never typos.
  const known = new Set<string>();
  for (const k of opts.knownKeywords ?? []) {
    for (const w of k.toLowerCase().split(/[^a-z]+/)) if (w.length >= 3) known.add(w);
  }
  for (const v of opts.knownVariables ?? []) {
    const inner = v.replace(/^[$@&%]\{|\}$/g, "");
    for (const w of inner.toLowerCase().split(/[^a-z]+/)) if (w.length >= 3) known.add(w);
  }
  // Robot structural words are never typos.
  const structural = new Set(
    "settings variables test tests task tasks keyword keywords comments documentation metadata suite teardown setup template timeout force default tags tag library resource name language given when then and but for end if else while try except finally return break continue group skip as in range enumerate zip documentation teardown setup template timeout arguments return".split(/\s+/)
  );

  const out: Misspelling[] = [];
  const lines = content.split("\n");
  const cap = Math.min(lines.length, 4000);
  for (let li = 0; li < cap; li++) {
    const raw = lines[li];
    if (!raw || raw.length > 600) continue;
    if (SECTION_RE.test(raw)) continue;
    // Mask variables / urls / paths with spaces so columns stay aligned.
    let masked = raw;
    const mask = (re: RegExp) => {
      masked = masked.replace(re, (m) => " ".repeat(m.length));
    };
    mask(VAR_RE);
    mask(URL_RE);
    mask(PATH_RE);

    // Skip pure settings/import lines' first cell? We still check trailing
    // prose (e.g. Documentation text) — the structural first word is skipped
    // via the `structural` set, paths are masked, so no special-casing needed.

    let m: RegExpExecArray | null;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(masked))) {
      const word = m[0];
      const start = m.index;
      if (word.length < minLen) continue;
      if (word.length > 24) continue;
      // snake_case / CamelCase code fragments: skip words glued to _ or digits
      const before = raw[start - 1];
      const after = raw[start + word.length];
      if (before === "_" || after === "_" || /\d/.test(before ?? "") || /\d/.test(after ?? "")) continue;
      // ALL-CAPS acronyms (API, URL, UI…) are fine
      if (word === word.toUpperCase() && word.length <= 6) continue;
      const low = word.toLowerCase();
      if (BASE_SET.has(low) || structural.has(low) || known.has(low) || custom.has(low)) continue;
      if (ACRONYMS.has(low)) continue;
      // Capitalized first word of a sentence is still checked lowercase — already did.
      const suggestions = suggestionsFor(low, known);
      out.push({ line: li + 1, column: start + 1, length: word.length, word, suggestions });
      if (out.length >= 200) return out;
    }
  }
  return out;
}
