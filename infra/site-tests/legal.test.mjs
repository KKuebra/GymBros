// Content checks for the legal pages (GB-040). They guard facts, numbers and DE/EN parity;
// the legal wording itself is reviewed by Kübra (docs/features/app-store-release/legal-review.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTACT, OSM_COPYRIGHT, SITE_DIR, findForbidden, listFiles, read, section, textOf } from "./helpers.mjs";

const REPO_DIR = join(SITE_DIR, "..", "..");
const TERMS_VERSION_FILE = join(REPO_DIR, "packages/shared/src/contracts/common.ts");
const REVIEW_FILE = join(REPO_DIR, "docs/features/app-store-release/legal-review.md");

const DRAFT_COMMENT = "<!-- DRAFT: team text, not legal advice, review by Kübra before publishing -->";
const PDPA_COMMENT = "<!-- OPEN: PDPA wording to be checked by Kübra -->";
const DATA_CATEGORY_COUNT = 15;

const TERMS = { de: "nutzungsbedingungen.html", en: "en/terms.html" };
const PRIVACY = { de: "datenschutz.html", en: "en/privacy.html" };
const LEGAL_PAGES = [...Object.values(TERMS), ...Object.values(PRIVACY)];

const DATE_LABEL = { de: "Stand:", en: "Last updated:" };

const TERMS_TEXT = {
  de: {
    free: "kostenlos",
    age: "GymBro ist ab 18 Jahren.",
    zeroTolerance:
      "Sei respektvoll. Belästigung, Beleidigung, anzügliche Inhalte und Spam sind verboten. Wir dulden das nicht.",
    rules: [
      "Belästigung",
      "Beleidigungen",
      "Drohungen",
      "sexuelle oder anzügliche Inhalte",
      "anzügliche Profilfotos oder Trainingsfotos",
      "Spam",
      "Fake-Profile",
    ],
    reporting: [
      "Du kannst Personen und Inhalte melden und blockieren. Wir prüfen jede Meldung innerhalb von 24 Stunden.",
      "Inhalte entfernen und Konten löschen",
    ],
    account: [
      "jederzeit",
      "Einstellungen › Konto löschen",
      "Meldungen, die du geschickt hast, bleiben ohne deinen Namen gespeichert, damit wir andere schützen können.",
    ],
  },
  en: {
    free: "free of charge",
    age: "GymBro is for people aged 18 and over.",
    zeroTolerance:
      "Be respectful. Harassment, insults, suggestive content and spam are not allowed. We have zero tolerance.",
    rules: [
      "harassment",
      "insults",
      "threats",
      "sexual or suggestive content",
      "suggestive profile photos or training photos",
      "spam",
      "fake profiles",
    ],
    reporting: [
      "You can report and block people and content. We review every report within 24 hours.",
      "remove content and delete accounts",
    ],
    account: [
      "at any time",
      "Settings › Delete account",
      "Reports you sent stay stored without your name so we can protect others.",
    ],
  },
};

const PRIVACY_TEXT = {
  de: {
    birthDate: "Geburtsdatum",
    notStored: "nicht gespeichert",
    purposes: ["Nutzungsvereinbarung", "berechtigtes Interesse", "Einwilligung"],
    safety: ["letzten 10 Nachrichten", "300 Zeichen", "nur die Betreiberin", "keinen Nachrichtentext"],
    retention: [
      "Ausnahme: Nachrichten, die als Beleg an einer Meldung hängen",
      "24 Stunden",
      "30 Tage nach der Entscheidung",
      "12 Monate nach der Entscheidung",
      "ohne Verknüpfung zu dir",
    ],
    backups: /Sicherungskopien: 7 Tage\..*7 weitere Tage/,
    accessLogs: /Zugriffsprotokolle des Webservers: Löschung nach spätestens 7 Tagen/,
    recipients: ["Deutschland", "Frankreich (EU)", "keine Push-Benachrichtigungen", "nicht für Werbung"],
    gyms: [
      "Die Studiodaten stammen aus OpenStreetMap und stehen unter der Open Database License (ODbL).",
      "kein Empfänger",
      "speichern wir nicht",
      "nicht in Protokolle",
    ],
    rights: [
      "Einstellungen › Konto löschen",
      "sofort",
      "Auskunft",
      "Berichtigung",
      "Löschung",
      "Einschränkung",
      "Datenübertragbarkeit",
      "Widerspruch",
      "Aufsichtsbehörde",
    ],
    thailand: ["Personal Data Protection Act (PDPA)", "von Deutschland aus betrieben", "Server stehen in Deutschland"],
  },
  en: {
    birthDate: "date of birth",
    notStored: "not stored",
    purposes: ["user agreement", "legitimate interest", "consent"],
    safety: ["last 10 messages", "300 characters", "only to the operator", "no message text"],
    retention: [
      "Exception: messages attached to a report as evidence",
      "24 hours",
      "30 days after the decision",
      "12 months after the decision",
      "without any link to you",
    ],
    backups: /Backups: 7 days\..*7 more days/,
    accessLogs: /Access logs of the web server: deleted after 7 days at the latest/,
    recipients: ["Germany", "France (EU)", "no push notifications", "not use it for advertising"],
    gyms: [
      "The gym data comes from OpenStreetMap and is available under the Open Database License (ODbL).",
      "not a recipient",
      "do not store",
      "not write it to logs",
    ],
    rights: [
      "Settings › Delete account",
      "immediately",
      "access",
      "rectification",
      "erasure",
      "restriction",
      "portability",
      "objection",
      "supervisory authority",
    ],
    thailand: ["Personal Data Protection Act (PDPA)", "operated from Germany", "servers are in Germany"],
  },
};

// ---------- helpers ----------

function mainOf(file) {
  return section(read(file), /<main>[\s\S]*<\/main>/);
}

function sectionHtml(file, id) {
  return section(read(file), new RegExp(`<section id="${id}">[\\s\\S]*?</section>`));
}

function sectionText(file, id) {
  return textOf(sectionHtml(file, id));
}

function assertIncludesAll(text, phrases) {
  for (const phrase of phrases) assert.ok(text.includes(phrase), `missing "${phrase}"`);
}

function listItems(html) {
  return [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) => textOf(match[1]).trim());
}

function sectionIds(file) {
  return [...mainOf(file).matchAll(/<section id="([^"]+)">/g)].map((match) => match[1]);
}

// Dates are written differently per language, so they are compared through `datetime` instead.
function numbersIn(file) {
  const withoutDates = mainOf(file).replace(/<time[\s\S]*?<\/time>/g, " ");
  return [...new Set(textOf(withoutDates).match(/\d+/g))].sort();
}

function dateTimes(file) {
  return [...mainOf(file).matchAll(/<time datetime="([^"]+)">/g)].map((match) => match[1]);
}

function currentTermsVersion() {
  const source = readFileSync(TERMS_VERSION_FILE, "utf8");
  const version = /CURRENT_TERMS_VERSION = "([^"]+)"/.exec(source)?.[1];
  assert.ok(version, "CURRENT_TERMS_VERSION not found");
  return version;
}

function assertContact(html) {
  assert.ok(html.includes(`<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>`));
  assertIncludesAll(textOf(html), [CONTACT.name, CONTACT.street, CONTACT.city]);
}

// ---------- terms ----------

for (const lang of ["de", "en"]) {
  const file = TERMS[lang];
  const expected = TERMS_TEXT[lang];

  test(`AC-1 ${file}: current version and date`, () => {
    const versionLine = section(mainOf(file), /<p>Version [\s\S]*?<\/p>/);
    assert.equal(currentTermsVersion(), "2027-01");
    assert.ok(versionLine.includes(`Version ${currentTermsVersion()} `));
    assert.ok(versionLine.includes(`${DATE_LABEL[lang]} <time datetime="`));
  });

  test(`AC-2 ${file}: 18 and over`, () => {
    assertIncludesAll(sectionText(file, "age"), [expected.age]);
  });

  test(`AC-3 ${file}: community rules with zero tolerance`, () => {
    assertIncludesAll(sectionText(file, "community-rules"), [expected.zeroTolerance]);
    assert.deepEqual(listItems(sectionHtml(file, "community-rules")), expected.rules);
  });

  test(`AC-4 ${file}: report, block, 24 hours, removal`, () => {
    assertIncludesAll(sectionText(file, "reporting"), expected.reporting);
  });

  test(`AC-5 ${file}: account deletion and kept reports`, () => {
    assertIncludesAll(sectionText(file, "account"), expected.account);
  });

  test(`AC-6 ${file}: operator, contact, free of charge`, () => {
    assertContact(sectionHtml(file, "operator"));
    assertIncludesAll(sectionText(file, "operator"), [expected.free]);
  });
}

// ---------- privacy policy ----------

for (const lang of ["de", "en"]) {
  const file = PRIVACY[lang];
  const expected = PRIVACY_TEXT[lang];

  test(`AC-7 ${file}: data categories, date of birth only as not stored`, () => {
    const data = sectionHtml(file, "data");
    assert.equal(data.match(/<ul>/g)?.length, 1);
    assert.equal(listItems(data).length, DATA_CATEGORY_COUNT);
    const sentences = textOf(mainOf(file)).split(/(?<=[.!?])\s+/);
    const aboutBirthDate = sentences.filter((sentence) => sentence.includes(expected.birthDate));
    assert.equal(aboutBirthDate.length, 1);
    assert.ok(aboutBirthDate[0].includes(expected.notStored));
  });

  test(`AC-8 ${file}: reports and safety`, () => {
    assertIncludesAll(sectionText(file, "safety"), expected.safety);
  });

  test(`AC-9 ${file}: retention of reports`, () => {
    assertIncludesAll(sectionText(file, "retention"), expected.retention);
  });

  test(`AC-10 ${file}: recipients`, () => {
    const names = ["netcup GmbH", "Brevo (Sendinblue SAS)", "Apple", "Expo"];
    assertIncludesAll(sectionText(file, "recipients"), [...names, ...expected.recipients]);
  });

  test(`AC-11 ${file}: OpenStreetMap and gym search`, () => {
    assertIncludesAll(sectionText(file, "gyms"), ["OpenStreetMap", "ODbL", ...expected.gyms]);
    assert.ok(sectionHtml(file, "gyms").includes(`href="${OSM_COPYRIGHT}"`));
  });

  test(`AC-12 ${file}: backups, access logs, deletion and rights`, () => {
    assert.match(sectionText(file, "retention"), expected.backups);
    assert.match(sectionText(file, "retention"), expected.accessLogs);
    assertIncludesAll(sectionText(file, "rights"), [CONTACT.email, ...expected.rights]);
  });

  test(`AC-13 ${file}: Thailand section with open marker`, () => {
    assert.ok(sectionHtml(file, "thailand").includes(PDPA_COMMENT));
    assertIncludesAll(sectionText(file, "thailand"), expected.thailand);
  });

  test(`AC-16 ${file}: controller, legal bases and date at the end`, () => {
    assertContact(sectionHtml(file, "controller"));
    assertIncludesAll(sectionText(file, "purposes"), expected.purposes);
    const end = mainOf(file).split("</section>").at(-1);
    assert.ok(end.includes(`${DATE_LABEL[lang]} <time datetime="`));
  });
}

// ---------- all legal pages ----------

for (const file of LEGAL_PAGES) {
  test(`${file}: draft comment directly after the doctype`, () => {
    assert.ok(read(file).startsWith(`<!doctype html>\n${DRAFT_COMMENT}\n`));
  });

  test(`AC-14 ${file}: no "Likes" or "Matches"`, () => {
    assert.doesNotMatch(read(file), /\b(likes|matches)\b/i);
  });
}

test("AC-14 infra/site: no test wording, no noindex and no test files", () => {
  for (const file of listFiles()) {
    assert.ok(!file.endsWith(".mjs"), `${file} would be published`);
    assert.deepEqual(findForbidden(read(file)), [], file);
    assert.doesNotMatch(read(file), /noindex/i, file);
  }
});

for (const [name, pair] of Object.entries({ terms: TERMS, privacy: PRIVACY })) {
  test(`AC-15 ${name}: same sections, numbers and dates in German and English`, () => {
    assert.ok(sectionIds(pair.de).length > 0);
    assert.deepEqual(sectionIds(pair.de), sectionIds(pair.en));
    assert.deepEqual(numbersIn(pair.de), numbersIn(pair.en));
    assert.deepEqual(dateTimes(pair.de), dateTimes(pair.en));
  });
}

// ---------- review checklist ----------

test("AC-17 legal-review.md: lists every item Kübra has to check", () => {
  const review = readFileSync(REVIEW_FILE, "utf8");
  assertIncludesAll(review, LEGAL_PAGES);
  assertIncludesAll(review, [
    "30 days",
    "12 months",
    "last 10 messages",
    "PDPA",
    "ODbL",
    "non-trader",
    "netcup",
    "Brevo",
    "data processing agreement",
    "tracking",
  ]);
});
