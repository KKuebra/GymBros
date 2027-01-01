// Shared helpers for the website checks. Node built-ins only: the validate service
// runs `npm run test:site` without `npm ci`.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "site");

export const CONTACT = {
  email: "k_uebra@live.de",
  name: "Kübra Korkmaz",
  street: "Tegernseer Landstraße 256",
  city: "81549 München",
};
export const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";

const FORBIDDEN_WORDS = ["Testgruppe", "TestFlight", "private Test-App", "private test app", "GymBros"];

export function listFiles(dir = SITE_DIR, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix + entry.name;
    return entry.isDirectory() ? listFiles(join(dir, entry.name), `${rel}/`) : [rel];
  });
}

export function read(file) {
  return readFileSync(join(SITE_DIR, file), "utf8");
}

export function section(html, pattern) {
  const match = pattern.exec(html);
  assert.ok(match, `missing block ${pattern}`);
  return match[0];
}

export function textOf(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

export function findForbidden(text) {
  const lower = text.toLowerCase();
  return FORBIDDEN_WORDS.filter((word) => lower.includes(word.toLowerCase()));
}
