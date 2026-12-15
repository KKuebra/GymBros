import { DEMO_CROWD } from "./demo-data";

// Fake data only: invented captions, generated images.

export interface DemoPost {
  /** Email of the demo user in `demo-data.ts`. */
  readonly email: string;
  /** Big text on the generated image. */
  readonly headline: string;
  readonly caption: string | null;
  readonly color: string;
}

/** Posted for "today" every time the seed or `demo:refresh-posts` runs. */
const CORE_POSTS: readonly DemoPost[] = [
  {
    email: "mia@demo.gymbros.local",
    headline: "LEG DAY",
    caption: "Kniebeugen bis die Treppe zum Gegner wird.",
    color: "#e76f51",
  },
  {
    email: "jonas@demo.gymbros.local",
    headline: "5 K",
    caption: null,
    color: "#2a9d8f",
  },
  {
    email: "lena@demo.gymbros.local",
    headline: "BOXEN",
    caption: "Sparring am Morgen.",
    color: "#8d6cc4",
  },
  {
    email: "sophie@demo.gymbros.local",
    headline: "PULL",
    caption: "Endlich 5 saubere Klimmzüge.",
    color: "#d62e79",
  },
  {
    email: "emma@demo.gymbros.local",
    headline: "CARDIO",
    caption: "Intervalle auf dem Rudergerät.",
    color: "#43aa8b",
  },
  {
    email: "noah@demo.gymbros.local",
    headline: "PUSH",
    caption: "Brusttag im Pulse Studio.",
    color: "#577590",
  },
];

export const DEMO_POSTS: readonly DemoPost[] = [
  ...CORE_POSTS,
  ...DEMO_CROWD.posts,
];
