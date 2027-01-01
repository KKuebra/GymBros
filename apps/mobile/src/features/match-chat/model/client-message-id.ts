const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
const ID_LENGTH = 24;

/** Random id that makes a retried send idempotent (API: 16-64 chars of [A-Za-z0-9_-]). */
export function newClientMessageId(): string {
  let id = "";
  for (let i = 0; i < ID_LENGTH; i += 1) {
    id += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  }
  return id;
}
