import type { Level, LevelCategory, TrainingGoal } from "@gymbro/shared";

// Fake data only: invented gyms and people, no real persons or places.

export interface SeedGym {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
  readonly isWellpass: boolean;
}

export const SEED_GYMS: readonly SeedGym[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Demo Gym Mitte",
    locationLabel: "Berlin",
    isWellpass: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Iron Temple Demo",
    locationLabel: "Hamburg",
    isWellpass: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Pulse Studio Demo",
    locationLabel: "München",
    isWellpass: false,
  },
];

export interface DemoUser {
  readonly email: string;
  readonly displayName: string;
  readonly color: string;
  /** `null` = Wellpass user without a gym (D39). */
  readonly gym: SeedGym | null;
  /** Likes every complete person in the gym (re-run the seed after you finish onboarding). */
  readonly likesEveryone: boolean;
  readonly ratings: readonly { category: LevelCategory; level: Level }[];
  readonly goals: readonly TrainingGoal[];
}

/** All demo users share this password (fake, local only). */
export const DEMO_PASSWORD = "Demo-Passwort-1";

const GYM_MITTE = SEED_GYMS[0] as SeedGym;
/** The one demo gym that is not part of Wellpass. */
const GYM_PULSE = SEED_GYMS[2] as SeedGym;

export const DEMO_USERS: readonly DemoUser[] = [
  {
    email: "mia@demo.gymbros.local",
    displayName: "Mia",
    color: "#e76f51",
    gym: GYM_MITTE,
    likesEveryone: true,
    ratings: [
      { category: "strength", level: "intermediate" },
      { category: "cardio", level: "beginner" },
    ],
    goals: ["general_fitness", "weight_loss"],
  },
  {
    email: "jonas@demo.gymbros.local",
    displayName: "Jonas",
    color: "#2a9d8f",
    gym: GYM_MITTE,
    likesEveryone: true,
    ratings: [{ category: "bodybuilding", level: "pro" }],
    goals: ["muscle_gain", "competition_prep"],
  },
  {
    email: "lena@demo.gymbros.local",
    displayName: "Lena",
    color: "#8d6cc4",
    gym: null,
    likesEveryone: true,
    ratings: [
      { category: "boxing", level: "intermediate" },
      { category: "cardio", level: "pro" },
    ],
    goals: ["endurance", "weight_loss"],
  },
  {
    email: "tim@demo.gymbros.local",
    displayName: "Tim",
    color: "#3a86ff",
    gym: GYM_MITTE,
    likesEveryone: true,
    ratings: [
      { category: "strength", level: "pro" },
      { category: "bodybuilding", level: "intermediate" },
    ],
    goals: ["muscle_gain", "strength"],
  },
  {
    email: "sophie@demo.gymbros.local",
    displayName: "Sophie",
    color: "#d62e79",
    gym: GYM_MITTE,
    likesEveryone: true,
    ratings: [{ category: "cardio", level: "intermediate" }],
    goals: ["endurance", "mobility"],
  },
  {
    email: "leon@demo.gymbros.local",
    displayName: "Leon",
    color: "#f4a261",
    gym: GYM_MITTE,
    likesEveryone: false,
    ratings: [
      { category: "boxing", level: "beginner" },
      { category: "strength", level: "beginner" },
    ],
    goals: ["general_fitness"],
  },
  {
    email: "emma@demo.gymbros.local",
    displayName: "Emma",
    color: "#43aa8b",
    gym: null,
    likesEveryone: false,
    ratings: [
      { category: "bodybuilding", level: "beginner" },
      { category: "cardio", level: "intermediate" },
    ],
    goals: ["muscle_gain", "weight_loss"],
  },
  {
    email: "noah@demo.gymbros.local",
    displayName: "Noah",
    color: "#577590",
    gym: GYM_PULSE,
    likesEveryone: false,
    ratings: [{ category: "strength", level: "intermediate" }],
    goals: ["strength"],
  },
];
