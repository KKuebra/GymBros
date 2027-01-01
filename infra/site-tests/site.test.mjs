// Repeatable checks for the static website (GB-039). Node built-ins only:
// the validate service runs `npm run test:site` without `npm ci`.
// The checks live outside infra/site/, because that whole directory is published.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTACT, OSM_COPYRIGHT, SITE_DIR, findForbidden, listFiles, read, section, textOf } from "./helpers.mjs";

const CADDY_FILE = join(SITE_DIR, "..", "proxy", "site.caddy");

const NAV = {
  de: { home: "/", terms: "/nutzungsbedingungen", privacy: "/datenschutz", support: "/hilfe" },
  en: { home: "/en/", terms: "/en/terms", privacy: "/en/privacy", support: "/en/support" },
};

// One line per page: adding a page means adding a line here.
const PAGES = [
  { file: "index.html", path: "/", lang: "de", twin: "/en/", title: "Startseite" },
  { file: "en/index.html", path: "/en/", lang: "en", twin: "/", title: "Home" },
  { file: "hilfe.html", path: "/hilfe", lang: "de", twin: "/en/support", title: "Hilfe und Kontakt" },
  { file: "en/support.html", path: "/en/support", lang: "en", twin: "/hilfe", title: "Support" },
  { file: "datenschutz.html", path: "/datenschutz", lang: "de", twin: "/en/privacy", title: "Datenschutzerklärung" },
  { file: "en/privacy.html", path: "/en/privacy", lang: "en", twin: "/datenschutz", title: "Privacy policy" },
  { file: "nutzungsbedingungen.html", path: "/nutzungsbedingungen", lang: "de", twin: "/en/terms", title: "Nutzungsbedingungen" },
  { file: "en/terms.html", path: "/en/terms", lang: "en", twin: "/nutzungsbedingungen", title: "Terms of use" },
];

const ODBL_URL = "https://opendatacommons.org/licenses/odbl/1-0/";

const LANDING_TEXT = {
  de: ["Trainingspartner", "Fitnessstudio", "Deutschland", "Thailand", "ab 18 Jahren", "Im App Store laden"],
  en: ["training partners", "gym", "Germany", "Thailand", "aged 18 and over", "Download on the App Store"],
};

const SUPPORT_TEXT = {
  de: {
    lead: "Fragen oder Probleme? Schreib uns eine E-Mail:",
    osmFirst: "Die Studiodaten stammen aus OpenStreetMap und stehen unter der Open Database License (ODbL).",
    howTo: [
      "Fragen, Probleme und Löschwünsche",
      "Person melden",
      "Nachricht melden",
      "lange",
      "blockieren",
      "Einstellungen › Blockierte Personen",
      "Einstellungen › Konto löschen",
    ],
    osm: ["abgeleitete Datenbank", "auf Anfrage", "Open Database License (ODbL) 1.0"],
  },
  en: {
    lead: "Questions or problems? Send us an email:",
    osmFirst: "The gym data comes from OpenStreetMap and is available under the Open Database License (ODbL).",
    howTo: [
      "Questions, problems and deletion requests",
      "Report person",
      "Report message",
      "long press",
      "Block",
      "Settings › Blocked people",
      "Settings › Delete account",
    ],
    osm: ["derivative database", "on request", "Open Database License (ODbL) 1.0"],
  },
};

// ---------- helpers ----------

function listHtmlFiles() {
  return listFiles().filter((file) => file.endsWith(".html"));
}

// Maps a site path to the file Caddy serves (`try_files {path} {path}.html`).
function pathToFile(sitePath) {
  const rel = sitePath.replace(/^\//, "");
  if (rel === "" || rel.endsWith("/")) return `${rel}index.html`;
  if (/\.[a-z0-9]+$/i.test(rel)) return rel;
  return `${rel}.html`;
}

function isExternal(target) {
  return target === "#" || /^(mailto:|https:\/\/)/.test(target);
}

function attrValues(html, attr) {
  const pattern = new RegExp(`\\s${attr}="([^"]*)"`, "g");
  return [...html.matchAll(pattern)].map((match) => match[1]);
}

function anchors(html) {
  return [...html.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, text]) => ({
    href: /href="([^"]*)"/.exec(attrs)?.[1],
    current: /aria-current="page"/.test(attrs),
    text: text.trim(),
  }));
}

function pageByPath(sitePath) {
  return PAGES.find((page) => page.path === sitePath);
}

// ---------- helper self-tests ----------

test("helper: forbidden-word check finds bad wording", () => {
  assert.deepEqual(findForbidden("GymBros ist eine private Test-App via TestFlight"), [
    "TestFlight",
    "private Test-App",
    "GymBros",
  ]);
  assert.deepEqual(findForbidden("GymBro helps you find training partners"), []);
});

test("helper: site paths map to files", () => {
  assert.equal(pathToFile("/"), "index.html");
  assert.equal(pathToFile("/en/"), "en/index.html");
  assert.equal(pathToFile("/hilfe"), "hilfe.html");
  assert.equal(pathToFile("/en/terms"), "en/terms.html");
  assert.equal(pathToFile("/style.css"), "style.css");
});

test("page table: every html file is listed and every listed file exists", () => {
  const onDisk = listHtmlFiles().sort();
  assert.deepEqual(onDisk, PAGES.map((page) => page.file).sort());
  for (const page of PAGES) assert.equal(pathToFile(page.path), page.file);
});

// ---------- generic checks over every page ----------

for (const page of PAGES) {
  test(`AC-2 ${page.file}: language switch links both languages and marks the current one`, () => {
    const nav = section(read(page.file), /<nav class="lang-switch"[\s\S]*?<\/nav>/);
    const links = anchors(nav);
    const own = links.find((link) => link.href === page.path);
    const twin = links.find((link) => link.href === page.twin);
    assert.ok(own && twin, "switch must link the page and its twin");
    assert.equal(page.lang === "de" ? own.text : twin.text, "Deutsch");
    assert.equal(page.lang === "en" ? own.text : twin.text, "English");
    assert.ok(own.current && !twin.current, "current language marked with aria-current");
    assert.equal(pageByPath(page.twin).twin, page.path, "twin points back");
  });

  test(`AC-3 ${page.file}: html lang and title`, () => {
    const html = read(page.file);
    assert.match(html, new RegExp(`<html lang="${page.lang}">`));
    const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
    assert.ok(title.includes("GymBro"), `title "${title}" lacks GymBro`);
    assert.ok(title.includes(page.title), `title "${title}" lacks ${page.title}`);
  });

  test(`AC-6 ${page.file}: no test wording and no noindex`, () => {
    const html = read(page.file);
    assert.deepEqual(findForbidden(html), []);
    assert.doesNotMatch(html, /noindex/i);
  });

  test(`AC-7 ${page.file}: brand links home, footer links terms, privacy, support`, () => {
    const html = read(page.file);
    const nav = NAV[page.lang];
    const header = section(html, /<header class="site-header">[\s\S]*?<\/header>/);
    assert.match(header, new RegExp(`<a class="site-header__brand" href="${nav.home}">GymBro</a>`));
    const footerLinks = anchors(section(html, /<footer class="site-footer">[\s\S]*?<\/footer>/));
    const hrefs = footerLinks.map((link) => link.href);
    for (const target of [nav.terms, nav.privacy, nav.support]) assert.ok(hrefs.includes(target), target);
  });

  test(`AC-8 ${page.file}: every internal link resolves to a file`, () => {
    const html = read(page.file);
    const targets = [...attrValues(html, "href"), ...attrValues(html, "src")];
    for (const target of targets.filter((value) => !isExternal(value))) {
      assert.ok(target.startsWith("/"), `use absolute paths: ${target}`);
      assert.ok(existsSync(join(SITE_DIR, pathToFile(target.split("#")[0]))), `dead link ${target}`);
    }
  });

  test(`AC-9 ${page.file}: no scripts, handlers or external resources`, () => {
    const html = read(page.file);
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
    assert.doesNotMatch(html, /<(img|source|iframe|video|audio|object|embed)\b/i);
    const links = [...html.matchAll(/<link\s[^>]*>/g)].map(([tag]) => tag);
    assert.deepEqual(links, ['<link rel="stylesheet" href="/style.css" />']);
    for (const value of attrValues(html, "src")) assert.doesNotMatch(value, /^(https?:)?\/\//);
  });

  test(`AC-10 ${page.file}: viewport meta and no tables`, () => {
    const html = read(page.file);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1" \/>/);
    assert.doesNotMatch(html, /<table/i);
  });
}

// ---------- stylesheet and CSP ----------

test("AC-9 style.css: no imports and no external urls", () => {
  const css = read("style.css");
  assert.doesNotMatch(css, /@import/i);
  assert.doesNotMatch(css, /url\(/i);
});

test("AC-9 site.caddy: strict CSP still in place", () => {
  const caddy = readFileSync(CADDY_FILE, "utf8");
  assert.ok(caddy.includes("default-src 'none'"));
  assert.ok(caddy.includes("try_files {path} {path}.html"));
});

test("AC-10 style.css: long strings wrap, no fixed pixel widths", () => {
  const css = read("style.css");
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(css, /width:\s*\d+px/);
});

// ---------- content per page ----------

for (const lang of ["de", "en"]) {
  const nav = NAV[lang];

  test(`AC-1 ${lang} landing: facts, App Store link and page links`, () => {
    const html = read(pathToFile(nav.home));
    const main = section(html, /<main>[\s\S]*<\/main>/);
    const text = textOf(main);
    for (const phrase of LANDING_TEXT[lang]) assert.ok(text.includes(phrase), phrase);
    const store = anchors(main).find((link) => link.text === LANDING_TEXT[lang].at(-1));
    assert.equal(store?.href, "#");
    const hrefs = anchors(main).map((link) => link.href);
    for (const target of [nav.terms, nav.privacy, nav.support]) assert.ok(hrefs.includes(target), target);
  });

  test(`AC-4 ${lang} support: contact data and how-to`, () => {
    const html = read(pathToFile(nav.support));
    const text = textOf(html);
    assert.ok(html.includes(`<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>`));
    for (const value of [SUPPORT_TEXT[lang].lead, CONTACT.name, CONTACT.street, CONTACT.city]) {
      assert.ok(text.includes(value), value);
    }
    for (const phrase of SUPPORT_TEXT[lang].howTo) assert.ok(text.includes(phrase), phrase);
  });

  test(`AC-5 ${lang} support: OpenStreetMap source and ODbL`, () => {
    const osm = section(read(pathToFile(nav.support)), /<section class="osm"[\s\S]*?<\/section>/);
    const firstParagraph = textOf(/<p>[\s\S]*?<\/p>/.exec(osm)?.[0] ?? "").trim();
    assert.ok(firstParagraph.startsWith(SUPPORT_TEXT[lang].osmFirst), "web.osm.1 comes first");
    assert.ok(osm.includes(`href="${OSM_COPYRIGHT}"`));
    assert.ok(osm.includes(`href="${ODBL_URL}"`));
    assert.ok(osm.includes(`href="mailto:${CONTACT.email}"`));
    for (const phrase of SUPPORT_TEXT[lang].osm) assert.ok(textOf(osm).includes(phrase), phrase);
  });
}
