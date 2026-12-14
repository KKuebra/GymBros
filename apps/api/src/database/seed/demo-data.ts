import type { Level, LevelCategory } from "@gymbro/shared";

// Fake data only: invented gyms and people, no real persons or places.

export interface SeedGym {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
}

export const SEED_GYMS: readonly SeedGym[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Demo Gym Mitte",
    locationLabel: "Berlin",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Iron Temple Demo",
    locationLabel: "Hamburg",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Pulse Studio Demo",
    locationLabel: "München",
  },
];

export interface DemoUser {
  readonly email: string;
  readonly displayName: string;
  readonly color: string;
  readonly hasWellpass: boolean;
  /** Likes every complete person in the gym (re-run the seed after you finish onboarding). */
  readonly likesEveryone: boolean;
  readonly ratings: readonly { category: LevelCategory; level: Level }[];
}

/** All demo users train in the first gym and share this password (fake, local only). */
export const DEMO_PASSWORD = "Demo-Passwort-1";
export const DEMO_GYM = SEED_GYMS[0] as SeedGym;

export const DEMO_USERS: readonly DemoUser[] = [
  {
    email: "mia@demo.gymbros.local",
    displayName: "Mia",
    color: "#e76f51",
    hasWellpass: false,
    likesEveryone: true,
    ratings: [
      { category: "strength", level: "intermediate" },
      { category: "cardio", level: "beginner" },
    ],
  },
  {
    email: "jonas@demo.gymbros.local",
    displayName: "Jonas",
    color: "#2a9d8f",
    hasWellpass: false,
    likesEveryone: true,
    ratings: [{ category: "bodybuilding", level: "pro" }],
  },
  {
    email: "lena@demo.gymbros.local",
    displayName: "Lena",
    color: "#8d6cc4",
    hasWellpass: true,
    likesEveryone: true,
    ratings: [
      { category: "boxing", level: "intermediate" },
      { category: "cardio", level: "pro" },
    ],
  },
  {
    email: "tim@demo.gymbros.local",
    displayName: "Tim",
    color: "#3a86ff",
    hasWellpass: false,
    likesEveryone: true,
    ratings: [
      { category: "strength", level: "pro" },
      { category: "bodybuilding", level: "intermediate" },
    ],
  },
  {
    email: "sophie@demo.gymbros.local",
    displayName: "Sophie",
    color: "#d62e79",
    hasWellpass: false,
    likesEveryone: true,
    ratings: [{ category: "cardio", level: "intermediate" }],
  },
  {
    email: "leon@demo.gymbros.local",
    displayName: "Leon",
    color: "#f4a261",
    hasWellpass: false,
    likesEveryone: false,
    ratings: [
      { category: "boxing", level: "beginner" },
      { category: "strength", level: "beginner" },
    ],
  },
  {
    email: "emma@demo.gymbros.local",
    displayName: "Emma",
    color: "#43aa8b",
    hasWellpass: false,
    likesEveryone: false,
    ratings: [
      { category: "bodybuilding", level: "beginner" },
      { category: "cardio", level: "intermediate" },
    ],
  },
  {
    email: "noah@demo.gymbros.local",
    displayName: "Noah",
    color: "#577590",
    hasWellpass: false,
    likesEveryone: false,
    ratings: [{ category: "strength", level: "intermediate" }],
  },
];
