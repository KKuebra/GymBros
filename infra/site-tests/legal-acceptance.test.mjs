// Tester checks for GB-040: facts the acceptance criteria name that legal.test.mjs does not pin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE_DIR, read, section, textOf } from "./helpers.mjs";

const REVIEW_FILE = join(SITE_DIR, "..", "..", "docs/features/app-store-release/legal-review.md");
const PAGES = { de: "datenschutz.html", en: "en/privacy.html" };

// One pattern per list item, in page order.
const EXPECTED = {
  de: {
    data: [
      /E-Mail-Adresse und Passwort.*nur als Hash/,
      /mindestens 18 Jahre.*Zeitpunkt/,
      /Version der Nutzungsbedingungen.*Zeitpunkt/,
      /Sprache der App.*E-Mails/,
      /Fitnessstudio.*Wellpass/,
      /Studios, die du angelegt hast.*nur bis zur Freigabe/,
      /Profil: Name, Foto und Texte/,
      /Antworten.*Level/,
      /Trainingsziele/,
      /Swipen \(Trainingsanfragen\)/,
      /Trainingspartnerschaften und Chat-Nachrichten/,
      /Trainingsbeiträge mit Fotos/,
      /blockiert/,
      /ausgeblendet/,
      /^Meldungen$/,
    ],
    purposes: [
      /Konto.*Trainingspartnern.*Chat.*Beiträge.*Nutzungsvereinbarung.*lit\. b/,
      /Sicherheit, Moderation, Schutz vor Missbrauch.*berechtigtes Interesse.*lit\. f/,
      /Fotos und Kamera.*Einwilligung.*lit\. a/,
    ],
    stored: [/wer gemeldet hat/, /wer oder was gemeldet/, /Grund/, /Kommentar \(bis zu 300 Zeichen\)/, /Entscheidung/],
    safety: [/Wird eine Nachricht gemeldet, hängen wir diese Nachricht an/, /per E-Mail über die Meldung informiert/, /keinen Kommentar und kein Foto/],
    retention: [
      /Meldungen gegen dich.*bis zur Entscheidung.*wie alle anderen/,
      /Blockierte Personen und ausgeblendete Inhalte.*mit deinem Konto/,
    ],
    recipients: [
      /netcup GmbH: Hosting von Server, Datenbank und Fotos.*Deutschland/,
      /Brevo.*Bestätigungscodes.*Meldungen.*Frankreich \(EU\)/,
      /Apple.*App Store.*eigener Verantwortung.*laut Apple/,
    ],
    noSale: /verkaufen deine Daten nicht/,
    once: ["24 Stunden", "30 Tage", "12 Monate"],
  },
  en: {
    data: [
      /email address and password.*only as a hash/,
      /at least 18 years old.*time/,
      /version of the terms of use.*time/,
      /app language.*emails/,
      /gym membership.*Wellpass/,
      /gyms you created.*only until they are approved/,
      /profile: name, photo and texts/,
      /answers.*level/,
      /training goals/,
      /swipe decisions \(training requests\)/,
      /training partnerships and chat messages/,
      /training posts with photos/,
      /blocked/,
      /hidden/,
      /^reports$/,
    ],
    purposes: [
      /Account.*training partners, chat and posts.*user agreement.*6\(1\)\(b\)/,
      /Safety, moderation, abuse prevention.*legitimate interest.*6\(1\)\(f\)/,
      /photos and camera.*consent.*6\(1\)\(a\)/,
    ],
    stored: [/who reported/, /who or what was reported/, /reason/, /comment \(up to 300 characters\)/, /decision/],
    safety: [/If a message is reported, we attach that message/, /notified of the report by email/, /no comment and no photo/],
    retention: [
      /Reports against you.*until they are decided.*like all others/,
      /Blocked people and hidden items.*with your account/,
    ],
    recipients: [
      /netcup GmbH: hosting of server, database and photos.*Germany/,
      /Brevo.*verification codes.*reports.*France \(EU\)/,
      /Apple.*App Store.*own responsibility.*according to Apple/,
    ],
    noSale: /do not sell your data/,
    once: ["24 hours", "30 days", "12 months"],
  },
};

// AC-17: item -> the "Page · section" cell its checklist row must carry.
const REVIEW_ROWS = [
  [/Retention: evidence and comment 30 days/, "Privacy · `retention`"],
  [/Retention: rest of the report 12 months/, "Privacy · `retention`"],
  [/Evidence: last 10 messages/, "Privacy · `safety`"],
  [/PDPA paragraph/, "Privacy · `thailand`"],
  [/Gym list from OpenStreetMap under the ODbL/, "Privacy · `gyms`"],
  [/Processors netcup.*Brevo.*data processing agreement/, "Privacy · `recipients`"],
];

function sectionHtml(file, id) {
  return section(read(file), new RegExp(`<section id="${id}">[\\s\\S]*?</section>`));
}

function items(file, id) {
  return [...sectionHtml(file, id).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) => textOf(match[1]).trim());
}

function assertMatchesEach(texts, patterns) {
  assert.equal(texts.length, patterns.length);
  patterns.forEach((pattern, index) => assert.match(texts[index], pattern));
}

for (const [lang, file] of Object.entries(PAGES)) {
  const expected = EXPECTED[lang];

  test(`AC-7 ${file}: each data category is the expected one`, () => {
    assertMatchesEach(items(file, "data"), expected.data);
  });

  test(`AC-8 ${file}: stored report fields, message evidence, notification mail`, () => {
    assertMatchesEach(items(file, "safety"), expected.stored);
    const text = textOf(sectionHtml(file, "safety"));
    for (const pattern of expected.safety) assert.match(text, pattern);
  });

  test(`AC-9 ${file}: reports against a deleted user, blocks and hidden items`, () => {
    const list = items(file, "retention");
    for (const pattern of expected.retention) assert.ok(list.some((item) => pattern.test(item)), String(pattern));
  });

  test(`AC-9 ${file}: each report retention value is stated once`, () => {
    const text = textOf(read(file));
    for (const value of expected.once) assert.equal(text.split(value).length - 1, 1, value);
  });

  test(`AC-10 ${file}: task and location per recipient, no sale`, () => {
    assertMatchesEach(items(file, "recipients"), expected.recipients);
    assert.match(textOf(sectionHtml(file, "recipients")), expected.noSale);
  });

  test(`AC-16 ${file}: each purpose has its own legal basis`, () => {
    assertMatchesEach(items(file, "purposes"), expected.purposes);
  });
}

test("AC-17 legal-review.md: checklist rows name page and section", () => {
  const rows = readFileSync(REVIEW_FILE, "utf8").split("\n").filter((line) => line.startsWith("|"));
  for (const [item, place] of REVIEW_ROWS) {
    const row = rows.find((line) => item.test(line));
    assert.ok(row?.split("|")[2].includes(place), `${item} -> ${place}`);
  }
});
