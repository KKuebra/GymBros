import type {
  CountryCode,
  SeekingFocus,
  SportId,
  TrainingGoal,
  TrainingLevel,
} from "@gymbro/shared";
import { buildCrowd } from "./demo-crowd";

// Fake data only: invented gyms and people, no real persons or places.

export interface SeedGym {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly countryCode: CountryCode;
  readonly source: "curated";
  readonly isWellpass: boolean;
}

export const SEED_GYMS: readonly SeedGym[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Demo Gym Mitte",
    city: "Berlin",
    countryCode: "DE",
    source: "curated",
    isWellpass: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Iron Temple Demo",
    city: "Hamburg",
    countryCode: "DE",
    source: "curated",
    isWellpass: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Pulse Studio Demo",
    city: "München",
    countryCode: "DE",
    source: "curated",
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
  readonly assessments: readonly DemoAssessment[];
  readonly goals: readonly TrainingGoal[];
  readonly strengthText: string | null;
  readonly seekingFocus: readonly SeekingFocus[];
  readonly seekingText: string | null;
}

/** Answers as scores per regular question; the seeder turns them into answer ids. */
export interface DemoAssessment {
  readonly sportId: SportId;
  readonly disciplineId?: string;
  readonly scores: readonly [TrainingLevel, TrainingLevel, TrainingLevel];
  /** `null` = follow-up skipped (level stays open). */
  readonly followUp?: TrainingLevel | null;
}

/** All demo users share this password (fake, local only). */
export const DEMO_PASSWORD = "Demo-Passwort-1";

const GYM_MITTE = SEED_GYMS[0] as SeedGym;
/** The one demo gym that is not part of Wellpass. */
const GYM_PULSE = SEED_GYMS[2] as SeedGym;

const CORE_USERS: readonly DemoUser[] = [
  {
    email: "mia@demo.gymbros.local",
    displayName: "Mia",
    color: "#e76f51",
    gym: GYM_MITTE,
    likesEveryone: true,
    assessments: [
      { sportId: "powerlifting", scores: [2, 2, 2] },
      { sportId: "endurance", disciplineId: "running", scores: [1, 1, 2] },
    ],
    goals: ["general_fitness", "weight_loss"],
    strengthText: "Kniebeugen, Grundlagen",
    seekingFocus: [{ sportId: "endurance", disciplineId: "running" }],
    seekingText: "Lauf-Partner für entspannte Runden",
  },
  {
    email: "jonas@demo.gymbros.local",
    displayName: "Jonas",
    color: "#2a9d8f",
    gym: GYM_MITTE,
    likesEveryone: true,
    assessments: [{ sportId: "bodybuilding", scores: [3, 3, 3] }],
    goals: ["muscle_gain", "competition_prep"],
    strengthText: "Hypertrophie, Ernährung",
    seekingFocus: [{ sportId: "bodybuilding", disciplineId: null }],
    seekingText: "Spotter für schwere Brusttage",
  },
  {
    email: "lena@demo.gymbros.local",
    displayName: "Lena",
    color: "#8d6cc4",
    gym: null,
    likesEveryone: true,
    assessments: [
      { sportId: "martial", disciplineId: "boxing", scores: [2, 2, 2] },
      { sportId: "endurance", disciplineId: "running", scores: [3, 3, 3] },
    ],
    goals: ["endurance", "weight_loss"],
    strengthText: "Boxen, Technik",
    seekingFocus: [{ sportId: "endurance", disciplineId: null }],
    seekingText: "Ich kann boxen, brauche dich für Ausdauer",
  },
  {
    email: "tim@demo.gymbros.local",
    displayName: "Tim",
    color: "#3a86ff",
    gym: GYM_MITTE,
    likesEveryone: true,
    assessments: [
      { sportId: "powerlifting", scores: [3, 3, 3] },
      { sportId: "bodybuilding", scores: [2, 2, 2] },
    ],
    goals: ["muscle_gain", "strength"],
    strengthText: null,
    seekingFocus: [{ sportId: "powerlifting", disciplineId: null }],
    seekingText: null,
  },
  {
    email: "sophie@demo.gymbros.local",
    displayName: "Sophie",
    color: "#d62e79",
    gym: GYM_MITTE,
    likesEveryone: true,
    assessments: [
      { sportId: "endurance", disciplineId: "mixed", scores: [2, 2, 2] },
    ],
    goals: ["endurance", "mobility"],
    strengthText: "Ausdauer, Beweglichkeit",
    seekingFocus: [],
    seekingText: "Gemeinsam locker trainieren",
  },
  {
    email: "leon@demo.gymbros.local",
    displayName: "Leon",
    color: "#f4a261",
    gym: GYM_MITTE,
    likesEveryone: false,
    assessments: [
      { sportId: "martial", disciplineId: "boxing", scores: [1, 1, 1] },
      { sportId: "powerlifting", scores: [1, 1, 2] },
    ],
    goals: ["general_fitness"],
    strengthText: null,
    seekingFocus: [{ sportId: "martial", disciplineId: "boxing" }],
    seekingText: "Sparring mit Kopfschutz, gern Anfänger",
  },
  {
    email: "emma@demo.gymbros.local",
    displayName: "Emma",
    color: "#43aa8b",
    gym: null,
    likesEveryone: false,
    assessments: [
      { sportId: "bodybuilding", scores: [1, 1, 2] },
      { sportId: "endurance", disciplineId: "cycling", scores: [2, 2, 3] },
    ],
    goals: ["muscle_gain", "weight_loss"],
    strengthText: "Radfahren, Intervalle",
    seekingFocus: [
      { sportId: "bodybuilding", disciplineId: null },
      { sportId: "hyrox", disciplineId: null },
    ],
    seekingText: "Hyrox-Vorbereitung zu zweit",
  },
  {
    email: "noah@demo.gymbros.local",
    displayName: "Noah",
    color: "#577590",
    gym: GYM_PULSE,
    likesEveryone: false,
    assessments: [
      { sportId: "powerlifting", scores: [2, 2, 1] },
      // Follow-up skipped: the level stays open (null).
      { sportId: "fitness", scores: [1, 2, 3], followUp: null },
    ],
    goals: ["strength"],
    strengthText: "Bankdrücken",
    seekingFocus: [],
    seekingText: null,
  },
];

/** The generated demo users (about 70, varied sports, levels and texts) and their posts. */
export const DEMO_CROWD = buildCrowd(SEED_GYMS);

export const DEMO_USERS: readonly DemoUser[] = [
  ...CORE_USERS,
  ...DEMO_CROWD.users,
];
