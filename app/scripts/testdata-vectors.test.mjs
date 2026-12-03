// Wave-port vector tests: TypeScript ports assert the same canonical vectors
// as the Python template-generator suite.
// Run: npm run test:vectors (needs local esbuild, provided via vite)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/testData.ts --bundle --platform=node --format=esm --log-level=error --outfile=/tmp/easyrf-testdata.mjs", { cwd: appDir });
const t = await import("/tmp/easyrf-testdata.mjs");

let n = 0;
const eq = (a, b, msg) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b)); process.exitCode = 1; } };
const ok = (c, msg) => { n++; if (!c) { console.error("FAIL", msg); process.exitCode = 1; } };
const throws = (f, msg) => { n++; try { f(); console.error("FAIL (no throw)", msg); process.exitCode = 1; } catch { /* expected */ } };

// --- mod97 plumbing (Wikipedia GB82 WEST vector rearranged must residue 1)
ok(t.mod97("3214282912345698765432161182") === 1, "mod97 GB82 vector");

// --- CUSIP (Apple 037833100, Microsoft 594918104)
ok(t.validateCusip("037833100"), "cusip apple");
ok(t.validateCusip("594918104"), "cusip microsoft");
for (let i = 0; i < 30; i++) {
  const c = t.generateCusip();
  ok(/^[0-9A-Z]{9}$/.test(c) && t.validateCusip(c), "cusip round-trip " + c);
  for (const alt of "0123456789") {
    if (alt !== c[8]) ok(!t.validateCusip(c.slice(0, 8) + alt), "cusip tamper " + c);
  }
}
ok(!t.validateCusip("037833101") && !t.validateCusip("short"), "cusip rejects");

// --- SEDOL (BAE 0263494)
ok(t.validateSedol("0263494"), "sedol bae");
for (let i = 0; i < 30; i++) {
  const s = t.generateSedol();
  ok(/^\d{7}$/.test(s) && t.validateSedol(s), "sedol round-trip " + s);
  for (const alt of "0123456789") {
    if (alt !== s[6]) ok(!t.validateSedol(s.slice(0, 6) + alt), "sedol tamper " + s);
  }
}

// --- LEI (known answers + round-trips)
ok(t.validateLei("00000000000000000098"), "lei all-zero known");
ok(t.validateLei("00000000000000000195"), "lei ...00195 known");
ok(!t.validateLei("00000000000000000000"), "lei bad check rejects");
for (let i = 0; i < 30; i++) {
  const l = t.generateLei();
  ok(l.length === 20 && t.validateLei(l), "lei round-trip " + l);
}

// --- ISSN (0317-8471)
ok(t.validateIssn("0317-8471"), "issn canonical");
ok(t.validateIssn("0378-5955"), "issn second vector");
for (let i = 0; i < 20; i++) {
  const s = t.generateIssn();
  ok(t.validateIssn(s), "issn round-trip " + s);
  const digits = s.replace("-", "");
  for (const alt of "0123456789X") {
    if (alt !== digits[7]) ok(!t.validateIssn(digits.slice(0, 7) + alt), "issn tamper " + s);
  }
}

// --- UPC-E (Wikipedia vectors, both number systems)
eq(t.expandUpce("06543217"), "065100004327", "upce ns0");
eq(t.expandUpce("16543214"), "165100004324", "upce ns1");
eq(t.expandUpce("04252614"), "042100005264", "upce eoeeoo");
for (let i = 0; i < 30; i++) {
  const u = t.generateUpce(i % 2);
  ok(u.length === 8 && t.validateUpce(u), "upce round-trip " + u);
  for (const alt of "0123456789") {
    if (alt !== u[7]) ok(!t.validateUpce(u.slice(0, 7) + alt), "upce tamper " + u);
  }
}
throws(() => t.expandUpce("06543218"), "upce bad check throws");

// --- UUID v5 (Python-docs anchor)
eq(t.generateUuidV5("python.org"), "886313e1-3b8a-5372-9b90-0c9aee199e5d", "uuid5 anchor");
eq(t.generateUuidV5("python.org"), t.generateUuidV5("python.org"), "uuid5 deterministic");
ok(t.generateUuidV5("other.org") !== t.generateUuidV5("python.org"), "uuid5 name isolation");
throws(() => t.generateUuidV5("x", "bogus"), "uuid5 bad ns throws");

// --- ULID decode (boundaries + live window)
eq(t.decodeUlid("00000000000000000000000000"), { ulid: "00000000000000000000000000", timestampMs: 0, randomnessHex: "00000000000000000000" }, "ulid zero");
eq(t.decodeUlid("7ZZZZZZZZZZZZZZZZZZZZZZZZZ").timestampMs, 2 ** 48 - 1, "ulid max time");
const live = t.generateUlid();
const before = Date.now();
const back = t.decodeUlid(live);
ok(back.timestampMs >= before - 5000 && back.timestampMs <= Date.now() + 1000, "ulid live window");
ok(t.validateUlidValue(live) && !t.validateUlidValue("short") && !t.validateUlidValue("01ARZ3NDEKTSV4RRFFQ69G5FIL"), "ulid validate");
throws(() => t.decodeUlid("nope"), "ulid bad throws");

// --- TOTP URI (exact string)
eq(t.generateTotpUri("user@example.com", "Acme", "JBSWY3DPEHPK3PXP", 6, 30),
  "otpauth://totp/Acme:user%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Acme&digits=6&period=30", "totp uri");
ok(t.generateTotpUri("a@b.co").startsWith("otpauth://totp/EasyRF:a%40b.co?secret="), "totp uri defaults");
throws(() => t.generateTotpUri("", "X"), "totp empty account throws");

// --- Gravatar (independent MD5 via node:crypto)
const g = t.generateGravatarUrl("User@Example.COM ");
const md5 = createHash("md5").update("user@example.com").digest("hex");
eq(g, `https://www.gravatar.com/avatar/${md5}?s=80&d=identicon`, "gravatar url");
throws(() => t.generateGravatarUrl("not-an-email"), "gravatar bad email throws");

// --- IFSC
for (let i = 0; i < 20; i++) {
  const x = t.generateIfsc();
  ok(/^[A-Z]{4}0[A-Z0-9]{6}$/.test(x) && t.validateIfsc(x), "ifsc round-trip " + x);
}
ok(t.generateIfsc("HDFC").startsWith("HDFC0"), "ifsc bank code");
ok(!t.validateIfsc("HDFC1123456"), "ifsc zero-rule rejects");
throws(() => t.generateIfsc("HD1"), "ifsc bad bank throws");

// --- Gulf IBANs (lengths + round-trips + country isolation)
for (const [gen, cc, len] of [[t.generateQatarIban, "QA", 29], [t.generateKuwaitIban, "KW", 30], [t.generateOmanIban, "OM", 23]]) {
  for (let i = 0; i < 20; i++) {
    const x = gen();
    ok(x.length === len && x.startsWith(cc) && t.validateIban(x) && t.validateIban(x, cc), `iban ${cc} round-trip ` + x);
    ok(!t.validateIban(x, "SA"), `iban ${cc} country isolation`);
    const bad = x.slice(0, -1) + (x.slice(-1) === "0" ? "1" : "0");
    ok(!t.validateIban(bad), `iban ${cc} tamper rejects`);
  }
}
ok(!t.validateIban("QA00QNBA" + "0".repeat(21)), "iban bad check rejects");

// --- text helpers
ok(t.validateSlug("hello-world-test") && !t.validateSlug("Hello World") && !t.validateSlug("-abc"), "slug");
eq(t.extractEmails("a@b.co and x@y.zz, dup a@b.co, bad a@b"), ["a@b.co", "x@y.zz"], "extract emails");
eq(t.maskEmail("user@example.com"), "u***@example.com", "mask email");
eq(t.maskEmail("a@example.com"), "***@example.com", "mask email short");
eq(t.maskName("Mohammed Ali"), "M******d A*i", "mask name");
eq(t.stripArabicDiacritics("مَرْحَبًا"), "مرحبا", "diacritics");
eq(t.stripArabicDiacritics("السَّلَامُ عَلَيْكُمْـ"), "السلام عليكم", "tatweel");
eq(t.estimateReadingTime(new Array(201).join("word ")), { words: 200, wpm: 200, minutes: 1 }, "reading time");
eq(t.estimateReadingTime("hi"), { words: 1, wpm: 200, minutes: 1 }, "reading time floor");

console.log(`testdata-vectors batch1: ${n} assertions so far (continuing)`);

// --- WIF (prefix property: uncompressed 5, compressed K/L)
for (let i = 0; i < 20; i++) {
  for (const comp of [true, false]) {
    const w = t.generateWif(comp);
    ok(t.validateWif(w), "wif round-trip " + w);
    ok(comp ? w[0] === "K" || w[0] === "L" : w[0] === "5", "wif prefix " + w);
    const bad = w.slice(0, -1) + (w.slice(-1) === "1" ? "2" : "1");
    ok(!t.validateWif(bad), "wif tamper rejects");
  }
}
ok(!t.validateWif("short") && !t.validateWif(""), "wif rejects");

// --- LTC / DOGE / XRP / testnet / P2SH
for (let i = 0; i < 20; i++) {
  const l = t.generateLtc();
  ok(l[0] === "L" && t.validateLtc(l), "ltc round-trip " + l);
  const dg = t.generateDoge();
  ok(dg[0] === "D" && t.validateDoge(dg), "doge round-trip " + dg);
  const x = t.generateXrp();
  ok(x[0] === "r" && t.validateXrp(x), "xrp round-trip " + x);
  const tb = t.generateBtcTestnet();
  ok((tb[0] === "m" || tb[0] === "n") && t.validateBtcTestnet(tb), "testnet round-trip " + tb);
  const p2 = t.generateBtcP2sh();
  ok(p2[0] === "3" && t.validateBtcP2sh(p2), "p2sh round-trip " + p2);
  ok(!t.validateLtc(dg) && !t.validateDoge(l), "version isolation");
}
ok(t.validateXrp("r9cZA1mLK5R5Am25ArfXFmqgNwjZgnfk59"), "xrp genesis proof");
ok(t.detectCryptoNetwork("r9cZA1mLK5R5Am25ArfXFmqgNwjZgnfk59") === "ripple", "detect ripple");
ok(t.detectCryptoNetwork(t.generateLtc()) === "litecoin", "detect litecoin");
ok(t.detectCryptoNetwork(t.generateDoge()) === "dogecoin", "detect dogecoin");

// --- Bech32 segwit (BIP-173 vectors verbatim)
const SEGWIT_OK = {
  "BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4": ["bc", 0, "751e76e8199196d454941c45d1b3a323f1433bd6"],
  "tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7": ["tb", 0, "1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262"],
  "BC1SW50QA3JX3S": ["bc", 16, "751e"],
  "bc1zw508d6qejxtdg4y5r3zarvaryvg6kdaj": ["bc", 2, "751e76e8199196d454941c45d1b3a323"],
};
for (const [addr, [hrp, ver, prog]] of Object.entries(SEGWIT_OK)) {
  ok(t.validateSegwit(addr), "segwit valid " + addr);
  eq(t.decodeSegwit(addr), { hrp, witnessVersion: ver, programHex: prog }, "segwit decode " + addr);
}
for (const bad of ["tc1qw508d6qejxtdg4y5r3zarvary0c5xw7kg3g4ty",
  "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5",
  "BC13W508D6QEJXTDG4Y5R3ZARVARY0C5XW7KN40WF2",
  "bc1rw5uspcuh", "bc1gmk9yu",
  "tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sL5k7",
  "abcdef1qpzry9x8gf2tvdw0s3jn54khce6mua7lmqqqxw", "A12UEL5L"]) {
  ok(!t.validateSegwit(bad), "segwit invalid " + bad);
}
for (let i = 0; i < 20; i++) {
  for (const hrp of ["bc", "tb"]) {
    for (const ver of [0, 1]) {
      const a = t.generateSegwit(hrp, ver);
      ok(t.validateSegwit(a), "segwit round-trip " + a);
      const dd = t.decodeSegwit(a);
      ok(dd.hrp === hrp && dd.witnessVersion === ver, "segwit decode round-trip");
      ok(t.validateSegwit(a.toUpperCase()), "segwit uppercase");
      ok(!t.validateSegwit(a.slice(0, -1) + (a.slice(-1) === "q" ? "p" : "q")), "segwit tamper");
    }
  }
}
throws(() => t.generateSegwit("ltc", 0), "segwit bad hrp throws");

throws(() => t.generateSegwit("ltc", 0), "segwit bad hrp throws");

// --- geohash round-trips + canonical vector
eq(t.encodeGeohash(42.6, -5.6, 5), "ezs42", "geohash canonical");
for (let i = 0; i < 30; i++) {
  const lat = 60 + (i % 7) - 3.3, lon = -120 + i * 3.7, pr = 1 + (i % 12);
  const h = t.encodeGeohash(lat, lon, pr);
  ok(h.length === pr, "geohash length " + h);
  const cell = t.decodeGeohash(h);
  ok(Math.abs(cell.latitude - lat) <= cell.latError + 1e-9, "geohash lat containment");
  ok(Math.abs(cell.longitude - lon) <= cell.lonError + 1e-9, "geohash lon containment");
  eq(t.encodeGeohash(cell.latitude, cell.longitude, pr), h, "geohash re-encode " + h);
}
throws(() => t.encodeGeohash(91, 0), "geohash bad lat throws");
const near = t.geohashNeighbors("ezs42");
eq(Object.keys(near).sort(), ["e", "n", "ne", "nw", "s", "se", "sw", "w"], "neighbors keys");
ok(new Set(Object.values(near)).size === 8, "neighbors distinct");
ok(t.decodeGeohash(near.n).latitude > t.decodeGeohash("ezs42").latitude, "neighbor north above");

// --- haversine / destination / bearing / qibla / compass
ok(Math.abs(t.calculateDistanceKm(0, 0, 0, 180) - Math.PI * 6371.0) < 0.01, "haversine antipode");
ok(Math.abs(t.calculateDistanceKm(0, 0, 0, 1) - (2 * Math.PI * 6371.0) / 360) < 0.01, "haversine degree");
eq(t.calculateDistanceKm(24.7136, 46.6753, 24.7136, 46.6753), 0, "haversine zero");
const dest = t.calculateDestinationPoint(0, 0, 90, (Math.PI * 6371.0) / 2);
ok(Math.abs(dest.latitude) < 1e-6 && Math.abs(dest.longitude - 90) < 1e-6, "destination equator");
const destN = t.calculateDestinationPoint(0, 0, 0, (Math.PI * 6371.0) / 2);
ok(Math.abs(destN.latitude - 90) < 1e-6, "destination pole");
eq(t.calculateBearing(0, 0, 1, 0).bearingDegrees, 0, "bearing north");
eq(t.calculateBearing(0, 0, 0, 1).bearingDegrees, 90, "bearing east");
eq(t.calculateBearing(24.7136, 46.6753, 21.4225, 39.8262), t.calculateQibla(24.7136, 46.6753), "qibla equals bearing");
eq(t.calculateQibla(30, 39.8262).bearingDegrees, 180, "qibla meridian south");
eq(t.degreesToCompass(96).compass, "E", "compass E");
eq(t.degreesToCompass(348.75, 16).compass, "N", "compass 16-wind boundary");

// --- DMS round-trip with the panel's own DMS format
for (let i = 0; i < 10; i++) {
  const lat = 20 + i * 1.234, lon = 40 + i * 0.789;
  const dms = t.generateCoordsDms(String(lat), String(lon));
  const la = t.parseDms(dms.en.split(" ")[0]);
  const lo = t.parseDms(dms.en.split(" ")[1]);
  ok(Math.abs(la.decimal - Math.round(lat * 3600) / 3600) < 2e-6, "dms lat round-trip");
  ok(Math.abs(lo.decimal - Math.round(lon * 3600) / 3600) < 2e-6, "dms lon round-trip");
}
eq(t.parseDms("24°42'49\"N"), { decimal: 24.713611, hemisphere: "N" }, "dms known");
throws(() => t.parseDms("24°70'00.0\"N"), "dms bad minutes throws");

// --- NMEA (classic GPGGA *47 vector)
eq(t.parseNmeaGpgga("$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47").latitude, 48.1173, "nmea classic lat");
for (let i = 0; i < 20; i++) {
  const la = -80 + i * 7.3, lo = -170 + i * 11.1;
  const s = t.generateNmeaGpgga(la, lo);
  const p = t.parseNmeaGpgga(s);
  ok(Math.abs(p.latitude - la) < 2e-6 && Math.abs(p.longitude - lo) < 2e-6, "nmea gpgga round-trip " + s);
  ok(!t.validateSegwit(s), "sanity");
  const r = t.generateNmeaRmc(la, lo);
  const rp = t.parseNmeaRmc(r);
  ok(Math.abs(rp.latitude - la) < 2e-6 && rp.status === "A", "nmea rmc round-trip " + r);
}
throws(() => t.parseNmeaGpgga("$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*00"), "nmea bad checksum throws");

// --- IPv6 helpers
eq(t.expandIpv6("fe80::1"), "fe80:0000:0000:0000:0000:0000:0000:0001", "expand");
eq(t.compressIpv6("fe80:0:0:0:0:0:0:1"), "fe80::1", "compress");
eq(t.generateLinkLocalIpv6("00:11:22:33:44:55"), "fe80::211:22ff:fe33:4455", "link-local EUI-64");
for (let i = 0; i < 10; i++) {
  const lla = t.generateLinkLocalIpv6();
  ok(lla.startsWith("fe80::"), "link-local prefix " + lla);
  eq(t.compressIpv6(t.expandIpv6(lla)), lla, "expand/compress round-trip");
}
ok(/^fd[0-9a-f:]*\/48$/.test(t.generateUlaPrefix()), "ula shape");
eq(t.generatePtrRecord("8.8.8.8"), "8.8.8.8.in-addr.arpa", "ptr v4");
ok(t.validatePtrRecord("8.8.8.8.in-addr.arpa"), "ptr validate v4");
ok(!t.validatePtrRecord("8.8.8.in-addr.arpa"), "ptr bad rejects");
eq(t.generateSolicitedNode("fe80::211:22ff:fe33:4455"), "ff02::1:ff33:4455", "solicited node");
const cls = t.classifyIp("10.0.0.1");
eq(cls, { address: "10.0.0.1", version: 4, isPrivate: true, isLoopback: false, isMulticast: false, isReserved: false, isGlobal: false, isLinkLocal: false }, "classify private");
ok(t.classifyIp("127.0.0.1").isLoopback && t.classifyIp("224.0.0.1").isMulticast && t.classifyIp("8.8.8.8").isGlobal, "classify specials");
ok(t.isCgnatIp("100.64.0.1") && !t.isCgnatIp("100.63.255.255") && !t.isCgnatIp("100.128.0.0"), "cgnat range");
eq(t.generateNat64("8.8.8.8"), "64:ff9b::808:808", "nat64");
eq(t.generate6to4("8.8.8.8"), "2002:808:808::", "6to4");
throws(() => t.generateNat64("999.1.1.1"), "nat64 bad throws");

// --- MAC / domain / URL validators
ok(t.validateMac("00:1A:2B:3C:4D:5E") && t.validateMac("00-1a-2b-3c-4d-5e"), "mac good");
ok(!t.validateMac("00:11-22:33-44:55") && !t.validateMac("GG:00:00:00:00:00"), "mac bad");
ok(t.validateDomain("example.com") && t.validateDomain("localhost"), "domain good");
ok(!t.validateDomain("-bad.com") && !t.validateDomain("example.123"), "domain bad");
ok(t.validateUrl("https://example.com/path?q=1"), "url good");
ok(!t.validateUrl("not a url") && !t.validateUrl("ftp://example.com/x"), "url bad");
eq(t.normalizeUrl("HTTPS://Example.COM:443/a/"), "https://example.com/a", "normalize");
eq(t.parseUrl("https://user:pass@example.com:8080/p?q=1#f"), { scheme: "https", host: "example.com", port: 8080, path: "/p", query: "q=1", fragment: "f" }, "parse url");
eq(t.extractUrls("See https://example.com/a and http://x.co."), ["https://example.com/a", "http://x.co"], "extract urls");

// --- DNS records (all 7 types validate through shape)
for (const kind of ["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SRV"]) {
  const r = t.generateDnsRecord(kind);
  ok(r.type === kind && typeof r.value === "string" && r.value.length > 0 && [300, 3600, 86400].includes(r.ttl), "dns " + kind);
}
throws(() => t.generateDnsRecord("BOGUS"), "dns bad type throws");

// --- WiFi + EPC QR round-trips
eq(t.generateWifiQr("Home", "secret123"), "WIFI:T:WPA;S:Home;P:secret123;;", "wifi exact");
eq(t.parseWifiQr(t.generateWifiQr("H;x", "p:ss", "WPA", true)), { auth: "WPA", ssid: "H;x", password: "p:ss", hidden: true }, "wifi escape round-trip");
throws(() => t.parseWifiQr("WIFI:T:WPA;S:Home;"), "wifi missing terminator throws");
const epc = t.generateEpcQr("ACME Ltd", "DE89370400440532013000", 12.5, { bic: "DEUTDEFF", reference: "RF4112345678901234" });
eq(epc, "BCD\n002\n1\nSCT\nDEUTDEFF\nACME Ltd\nDE89370400440532013000\nEUR12.50\n\nRF4112345678901234\n", "epc exact");
eq(t.parseEpcQr(epc).amount, 12.5, "epc parse amount");
throws(() => t.parseEpcQr(epc.replace("EUR12.50", "EUR12.5")), "epc bad amount throws");

// --- calendar math
eq(t.getNthWeekday(2026, 11, 4, 3), { date: "2026-11-20", found: true, weekday: 4, occurrence: 3 }, "nth weekday");
eq(t.getNthWeekday(2026, 2, 0, 5).found, false, "nth weekday missing");
eq(t.parseDuration("PT2H15M30S"), 8130, "duration");
eq(t.parseDuration("PT45S"), 45, "duration seconds");
throws(() => t.parseDuration("tomorrow"), "duration bad throws");
eq(t.countBusinessDays("2026-01-04", "2026-01-08"), 5, "count business days");
eq(t.addBusinessDays("2026-01-04", 3), "2026-01-07", "add business days");
eq(t.getNextBusinessDay("2026-01-01"), "2026-01-04", "next business day");
eq(t.getLastBusinessDay(2026, 1), "2026-01-29", "last business day");
eq(t.getLastBusinessDay(2026, 11), "2026-11-30", "last business day nov");
eq(t.addMonths("2026-01-31", 1), "2026-02-28", "add months clamp");
eq(t.addMonths("2024-01-31", 1), "2024-02-29", "add months leap");
eq(t.addMonths("2026-10-15", 4), "2027-02-15", "add months rollover");
eq(t.diffInMonths("2026-01-15", "2026-04-14"), 2, "diff months partial excluded");
eq(t.diffInMonths("2026-04-15", "2026-01-15"), -3, "diff months negative");
eq(t.addYears("2024-02-29", 1), "2025-02-28", "add years clamp");
eq(t.diffInYears("2020-06-15", "2026-06-14"), 5, "diff years");
const easter = { 2020: "2020-04-12", 2021: "2021-04-04", 2022: "2022-04-17", 2023: "2023-04-09", 2024: "2024-03-31", 2025: "2025-04-20", 2026: "2026-04-05", 2027: "2027-03-28", 2028: "2028-04-16", 2029: "2029-04-01", 2030: "2030-04-21" };
for (const [y, exp] of Object.entries(easter)) eq(t.getEasterDate(Number(y)), exp, "easter " + y);
eq(t.formatTimeAgo("2026-12-02 10:00", "2026-12-02 10:00"), "just now", "timeago now");
eq(t.formatTimeAgo("2026-12-02 09:59", "2026-12-02 10:00"), "1 minute ago", "timeago minute");
eq(t.formatTimeAgo("2026-11-30 10:00", "2026-12-02 10:00"), "2 days ago", "timeago days");
eq(t.formatTimeAgo("2025-12-02 10:00", "2026-12-02 10:00"), "1 year ago", "timeago year");
throws(() => t.formatTimeAgo("2026-12-03 10:00", "2026-12-02 10:00"), "timeago future throws");
eq(t.getWeekendDays("SA"), ["Friday", "Saturday"], "weekend SA");
eq(t.getWeekendDays("US"), ["Saturday", "Sunday"], "weekend US");
ok(t.validateCron("0 9 * * 1-5") && t.validateCron("*/15 0 1,15 * 1-5"), "cron good");
ok(!t.validateCron("61 * * * *") && !t.validateCron("* * * *") && !t.validateCron("5-2 * * * *"), "cron bad");
for (const good of ["* * * * *", "0 0 29 2 *", "30 4 1 JAN MON", "0-30/5 9-17 * * SUN", "0 0 * * 7"]) {
  ok(t.validateCron(good), "cron good " + good);
}
eq(t.convertTimeBetweenZones("2026-01-01 12:00", "Asia/Riyadh", "UTC").target, "2026-01-01 09:00", "tz riyadh->utc");
eq(t.convertTimeBetweenZones("2026-01-01 12:00", "Asia/Riyadh", "Asia/Dubai").target, "2026-01-01 13:00", "tz riyadh->dubai");
eq(t.convertTimeBetweenZones("2026-01-15 12:00", "America/New_York", "UTC").target, "2026-01-15 17:00", "tz ny winter");
throws(() => t.convertTimeBetweenZones("2026-01-01 12:00", "Mars/Olympus", "UTC"), "tz bad zone throws");
ok(t.isHijriLeapYear(1447) && !t.isHijriLeapYear(1446), "hijri leap");
eq(t.hijriMonthLength(1447, 9), 30, "ramadan length");
eq(t.hijriMonthLength(1447, 2), 29, "safar length");
eq(t.hijriMonthLength(1447, 12), 30, "leap dhu al-hijjah");
eq(t.hijriMonthLength(1446, 12), 29, "common dhu al-hijjah");

// --- money math
eq(t.getCurrencyDecimals("SAR"), 2, "decimals SAR");
eq(t.getCurrencyDecimals("KWD"), 3, "decimals KWD");
eq(t.getCurrencyDecimals("JPY"), 0, "decimals JPY");
throws(() => t.getCurrencyDecimals("XXX"), "decimals unknown throws");
eq(t.getCurrencyNumeric("SAR"), 682, "numeric SAR");
eq(t.getCurrencyNumeric("KWD"), 414, "numeric KWD");
eq(t.amountInWords(115), "One Hundred Fifteen and 00/100 SAR", "words 115");
eq(t.amountInWords(0), "Zero and 00/100 SAR", "words 0");
throws(() => t.amountInWords(-1), "words negative throws");
eq(t.calculateVat(100), { net: 100, ratePercent: 15, vat: 15, gross: 115 }, "vat");
eq(t.extractVat(115), { gross: 115, ratePercent: 15, net: 100, vat: 15 }, "extract vat");
eq(t.compoundInterest(1000, 5, 1), { principal: 1000, amount: 1051.16, interest: 51.16 }, "compound");
eq(t.calculateNpv(200, [100, 100, 100], 10), { presentValue: 248.69, npv: 48.69, profitable: true }, "npv");
eq(t.calculateNpv(200, "100,100,100", 10).npv, 48.69, "npv string form");
eq(t.calculateBreakEven(10000, 50, 30), { breakEvenUnits: 500, breakEvenRevenue: 25000, unitMargin: 20 }, "break-even");
eq(t.calculateBreakEven(10001, 50, 30).breakEvenUnits, 501, "break-even ceil");
throws(() => t.calculateBreakEven(100, 30, 30), "break-even zero margin throws");
eq(t.calculateDepreciation(10000, 1000, 9), { method: "straight-line", annual: 1000 }, "depreciation SL");
const ddSched = t.calculateDepreciation(10000, 1000, 5, "double-declining").schedule || [];
ok(ddSched.length === 5, "ddb schedule length");
ok(Math.abs(ddSched.reduce((a, s) => a + s.depreciation, 0) - 9000) < 0.05, "ddb sums to cost-salvage");
ok(Math.abs(ddSched[4].bookValue - 1000) < 0.01, "ddb ends at salvage");
eq(ddSched[0].depreciation, 4000, "ddb first year");
for (let i = 0; i < 20; i++) {
  const cs = t.generateCreditScore();
  ok(cs.score >= 300 && cs.score <= 850 && t.creditBand(cs.score).band === cs.band, "credit round-trip");
}
for (const [score, band] of [[300, "Poor"], [579, "Poor"], [580, "Fair"], [669, "Fair"], [670, "Good"], [739, "Good"], [740, "Very Good"], [799, "Very Good"], [800, "Exceptional"], [850, "Exceptional"]]) {
  eq(t.creditBand(score), { score, band }, "credit band " + score);
}
eq(t.calculateDividendYield(2.5, 50), 5, "dividend yield");
eq(t.calculateSharpeRatio(12, 4, 10), { excess: 8, sharpe: 0.8 }, "sharpe");
throws(() => t.calculateSharpeRatio(12, 4, 0), "sharpe zero vol throws");
eq(t.calculateBondPrice(1000, 5, 10, 5), { price: 1000, couponPayment: 50 }, "bond par identity");
eq(t.calculateBondPrice(1000, 0, 5, 5).price, 783.53, "bond zero-coupon");
ok(t.calculateBondPrice(1000, 5, 10, 8).price < 1000, "bond discount below par");
eq(t.calculateOptionPayoff("call", 100, 120, 5), { intrinsic: 20, net: 15 }, "call payoff");
eq(t.calculateOptionPayoff("put", 100, 120, 5), { intrinsic: 0, net: -5 }, "put otm");
eq(t.calculateCif(10000, 800, 200), 11000, "cif");
eq(t.calculateFuelCost(500, 8, 2.18), { litres: 40, totalCost: 87.2 }, "fuel");
eq(t.calculateVolumetricWeight(50, 40, 30), 12, "volumetric");
eq(t.calculateOvertimePay(100, 2), 300, "overtime");
eq(t.calculateZakatOnGold(100, 300), { nisabMet: true, zakatable: 30000, zakat: 750 }, "zakat gold");
eq(t.calculateZakatOnGold(84.9, 300), { nisabMet: false, zakatable: 0, zakat: 0 }, "zakat below nisab");

// --- clinical generators
for (let i = 0; i < 30; i++) {
  const p = t.generatePainScore();
  const exp = p.score === 0 ? "None" : p.score <= 3 ? "Mild" : p.score <= 6 ? "Moderate" : "Severe";
  ok(p.category === exp && p.score >= 0 && p.score <= 10, "pain consistency");
}
eq(t.calculateQsofa(24, 15, 95), { score: 2, risk: "High" }, "qsofa");
eq(t.calculateQsofa(16, 15, 120), { score: 0, risk: "Low" }, "qsofa low");
eq(t.calculateQsofa(30, 8, 70).score, 3, "qsofa max");
for (const [s, d, exp] of [[119, 79, "Normal"], [125, 78, "Elevated"], [125, 82, "Hypertension Stage 1"], [145, 92, "Hypertension Stage 2"], [181, 110, "Hypertensive Crisis"], [150, 121, "Hypertensive Crisis"], [180, 120, "Hypertension Stage 2"]]) {
  eq(t.categorizeBloodPressure(s, d).category, exp, "bp " + s + "/" + d);
}
eq(t.calculateBsa(170, 70), { bsaM2: 1.8181, method: "mosteller" }, "bsa mosteller");
eq(t.calculateBsa(170, 70, "dubois"), { bsaM2: 1.8097, method: "dubois" }, "bsa dubois");
throws(() => t.calculateBsa(0, 70), "bsa bad throws");
eq(t.calculateIdealWeight(178, "male"), { heightCm: 178, sex: "male", idealWeightKg: 73.18 }, "devine male");
eq(t.calculateIdealWeight(165, "female").idealWeightKg, 56.91, "devine female");
eq(t.calculateIdealWeight(140, "male").idealWeightKg, 50, "devine clamp");
eq(t.calculateBmr(70, 178, 30, "male"), { bmrKcalPerDay: 1667.5 }, "bmr male");
eq(t.calculateBmr(60, 165, 30, "female"), { bmrKcalPerDay: 1320.3 }, "bmr female (JS half-up; Python banker's gives 1320.2)");
eq(t.calculateMap(120, 80), { systolic: 120, diastolic: 80, map: 93.3, category: "Normal" }, "map");
eq(t.calculateShockIndex(110, 100), { shockIndex: 1.1, flag: "Concern" }, "shock");
eq(t.categorizeFastingGlucose(110).category, "Prediabetes", "glucose band");
eq(t.categorizeLdl(145).category, "Borderline High", "ldl band");
eq(t.calculateCreatinineClearance(60, 70, 1), { clearanceMlMin: 77.8 }, "cockcroft");
eq(t.calculateCreatinineClearance(60, 70, 1, "female"), { clearanceMlMin: 66.1 }, "cockcroft female");
eq(t.calculateBurnArea("head,left_arm"), { areas: ["head", "leftArm"], tbsaPercent: 18, severity: "Moderate" }, "burns partial");
eq(t.calculateBurnArea(["head", "anteriorTorso", "posteriorTorso", "leftArm", "rightArm", "leftLeg", "rightLeg", "perineum"]).tbsaPercent, 100, "burns total 100");
throws(() => t.calculateBurnArea("wing"), "burns bad throws");
eq(t.calculateApgar(2, 2, 2, 2, 2), { score: 10, category: "Normal" }, "apgar max");
eq(t.calculateApgar(0, 0, 0, 0, 0).category, "Critically Low", "apgar min");
eq(t.calculateGcs(4, 5, 6), { total: 15, severity: "Mild" }, "gcs max");
eq(t.calculateGcs(1, 1, 1).severity, "Severe", "gcs min");
throws(() => t.calculateGcs(5, 5, 6), "gcs bad eye throws");
eq(t.calculateDrugRemaining(100, 6, 6), { remainingMg: 50, eliminatedPercent: 50 }, "drug half-life");
eq(t.getPregnancyTrimester(20), { week: 20, trimester: "Second" }, "trimester");
eq(t.getBloodCompatibility("A+"), { bloodGroup: "A+", canDonateTo: ["A+", "AB+"], canReceiveFrom: ["O-", "O+", "A-", "A+"] }, "blood A+");
eq(t.getBloodCompatibility("O-").canDonateTo.length, 8, "O- universal donor");
eq(t.getBloodCompatibility("AB+").canDonateTo, ["AB+"], "AB+ donate");
for (const x of ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]) {
  for (const y of ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]) {
    ok(t.getBloodCompatibility(x).canDonateTo.includes(y) === t.getBloodCompatibility(y).canReceiveFrom.includes(x), "blood reciprocity " + x + y);
  }
}
eq(t.calculateHeartRateZones(30, 60), { hrMax: 190, target: 151, zones: { "50%": 125, "60%": 138, "70%": 151, "80%": 164, "85%": 170.5 } }, "karvonen");
eq(t.calculateMacroCalories(10, 20, 10), { proteinKcal: 40, carbsKcal: 80, fatKcal: 90, totalKcal: 210 }, "atwater");

// --- misc
const ref = t.generateReference();
ok(ref.name && ref.title && ref.company && ref.relationship && ref.phone && ref.email, "reference shape");
eq(t.detectTextScript("Hello world"), "latin", "script latin");
eq(t.detectTextScript("مرحبا بالعالم"), "arabic", "script arabic");
eq(t.detectTextScript("Hello مرحبا"), "mixed", "script mixed");
eq(t.detectTextScript("12345"), "other", "script other");
eq(t.detectTextLanguage("Hello world"), { script: "latin", likelyLanguage: "en", note: "Heuristic: Latin script assumed English." }, "language heuristic");
eq(t.convertSpeed(100, "knots", "kmh").converted, 185.2, "knots exact");
eq(t.convertSpeed(60, "mph", "kmh").converted, 96.5606, "mph exact");
throws(() => t.convertSpeed(1, "kmh", "furlongs"), "speed bad unit throws");
eq(t.mixHexColors("#000000", "#FFFFFF"), "#808080", "mix midpoint");
eq(t.mixHexColors("#FF0000", "#0000FF", 0.5), "#800080", "mix red-blue");
eq(t.toSnakeCase("helloWorld"), "hello_world", "snake");
eq(t.toSnakeCase("Hello World Test"), "hello_world_test", "snake words");
eq(t.toCamelCase("hello_world_test"), "helloWorldTest", "camel");
eq(t.toCamelCase("Hello World", true), "HelloWorld", "pascal");
eq(t.convertGpa(4.5), { gpa: 4.5, fromScale: 5, toScale: 4, converted: 3.6, percent: 90 }, "gpa convert");
eq(t.convertGpa(3.6, 4, 5).converted, 4.5, "gpa reverse");
for (const [score, grade] of [[100, "A+"], [95, "A+"], [94.9, "A"], [85, "B+"], [79.9, "C+"], [70, "C"], [69.9, "D+"], [65, "D+"], [64.9, "D"], [60, "D"], [59.9, "F"], [0, "F"]]) {
  eq(t.classifySaudiGrade(score).grade, grade, "saudi grade " + score);
}

console.log(`testdata-vectors: ${n} assertions, ${process.exitCode ? "FAILURES" : "all passing"}`);
