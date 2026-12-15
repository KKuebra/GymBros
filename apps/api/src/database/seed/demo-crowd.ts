import type {
  SeekingFocus,
  SportId,
  TrainingGoal,
  TrainingLevel,
} from "@gymbro/shared";
import type { DemoAssessment, DemoUser, SeedGym } from "./demo-data";
import type { DemoPost } from "./demo-posts";

// Fake data only: invented first names, texts and generated pictures, no real persons.

const FIRST_NAMES = [
  "Anna",
  "Ben",
  "Clara",
  "David",
  "Elias",
  "Finn",
  "Greta",
  "Hannah",
  "Ida",
  "Jakob",
  "Katharina",
  "Luca",
  "Marie",
  "Nils",
  "Oskar",
  "Paula",
  "Rike",
  "Samira",
  "Tobias",
  "Ulla",
  "Viktor",
  "Wiebke",
  "Xaver",
  "Yasmin",
  "Zoe",
  "Alina",
  "Bastian",
  "Carla",
  "Dennis",
  "Eva",
  "Felix",
  "Gina",
  "Henri",
  "Isabell",
  "Julian",
  "Kira",
  "Lukas",
  "Maja",
  "Nico",
  "Olivia",
  "Philipp",
  "Ronja",
  "Sven",
  "Theresa",
  "Uwe",
  "Vera",
  "Wanda",
  "Jan",
  "Lisa",
  "Max",
  "Nele",
  "Pia",
  "Rafael",
  "Sarah",
  "Timo",
  "Ute",
  "Lars",
  "Mareike",
  "Niklas",
  "Anja",
  "Dirk",
  "Elif",
  "Farid",
  "Heike",
  "Ingo",
  "Jule",
  "Kemal",
  "Lotta",
  "Moritz",
  "Nadine",
  "Omar",
  "Pascal",
] as const;

const COLORS = [
  "#e76f51",
  "#2a9d8f",
  "#8d6cc4",
  "#3a86ff",
  "#d62e79",
  "#f4a261",
  "#43aa8b",
  "#577590",
  "#b5651d",
  "#6d597a",
  "#1d7874",
  "#c44569",
] as const;

/** Level per user in turn; `null` = questionnaire answered, level stays open. */
const LEVEL_CYCLE: readonly (TrainingLevel | null)[] = [
  1,
  2,
  3,
  2,
  1,
  3,
  2,
  null,
  3,
];

interface Archetype {
  readonly sportId: SportId;
  readonly disciplineId?: string;
  readonly goals: readonly TrainingGoal[];
  readonly strength: string;
  readonly seekingFocus: readonly SeekingFocus[];
  readonly seekingText: string;
  readonly headline: string;
  readonly caption: string;
}

const any = (sportId: SportId, disciplineId: string | null = null) => ({
  sportId,
  disciplineId,
});

const ARCHETYPES: readonly Archetype[] = [
  {
    sportId: "martial",
    disciplineId: "boxing",
    goals: ["endurance", "general_fitness"],
    strength: "Boxen, Technik",
    seekingFocus: [any("endurance", "running")],
    seekingText: "Ich kann boxen, brauche dich für Ausdauer",
    headline: "BOXEN",
    caption: "Pratzen und Schattenboxen.",
  },
  {
    sportId: "martial",
    disciplineId: "bjj",
    goals: ["competition_prep", "strength"],
    strength: "Bodenkampf, Guard",
    seekingFocus: [any("martial", "bjj")],
    seekingText: "Rolling-Partner nach Feierabend",
    headline: "BJJ",
    caption: "Zwei Stunden Rollen, alles tut weh.",
  },
  {
    sportId: "martial",
    disciplineId: "muaythai",
    goals: ["endurance", "weight_loss"],
    strength: "Kicks, Clinch",
    seekingFocus: [any("martial", "muaythai"), any("martial", "boxing")],
    seekingText: "Sparring mit Köpfchen, nicht mit Ego",
    headline: "THAI",
    caption: "Low Kicks bis der Sack wackelt.",
  },
  {
    sportId: "martial",
    disciplineId: "judo",
    goals: ["mobility", "strength"],
    strength: "Würfe, Haltegriffe",
    seekingFocus: [any("martial", "judo"), any("martial", "wrestling")],
    seekingText: "Randori-Partner gesucht",
    headline: "JUDO",
    caption: "Uchi-Komi am Morgen.",
  },
  {
    sportId: "endurance",
    disciplineId: "running",
    goals: ["endurance", "weight_loss"],
    strength: "Ausdauer, Tempo",
    seekingFocus: [any("endurance", "running"), any("hyrox")],
    seekingText: "Lauf-Buddy für 10 km am Wochenende",
    headline: "10 K",
    caption: "Sub 55 ist in Reichweite.",
  },
  {
    sportId: "endurance",
    disciplineId: "cycling",
    goals: ["endurance", "general_fitness"],
    strength: "Radfahren, Intervalle",
    seekingFocus: [any("endurance", "cycling")],
    seekingText: "Gemeinsame Ausfahrten am Sonntag",
    headline: "RIDE",
    caption: "Grundlagenausdauer, 80 km.",
  },
  {
    sportId: "endurance",
    disciplineId: "swimming",
    goals: ["endurance", "mobility"],
    strength: "Kraulen, Technik",
    seekingFocus: [any("endurance", "swimming"), any("endurance", "rowing")],
    seekingText: "Bahnen ziehen und Technik tauschen",
    headline: "SWIM",
    caption: "3 km im Freibad.",
  },
  {
    sportId: "hyrox",
    goals: ["competition_prep", "endurance"],
    strength: "Sled, Wall Balls",
    seekingFocus: [any("hyrox"), any("endurance")],
    seekingText: "Ausdauer für Hyrox aufbauen",
    headline: "HYROX",
    caption: "Sled Push, 4 x 50 m.",
  },
  {
    sportId: "crossfit",
    goals: ["general_fitness", "competition_prep"],
    strength: "Olympisches Gewichtheben",
    seekingFocus: [any("crossfit"), any("calisthenics")],
    seekingText: "Partner für die WOD-Hölle",
    headline: "WOD",
    caption: "Fran in unter 6 Minuten.",
  },
  {
    sportId: "calisthenics",
    goals: ["strength", "mobility"],
    strength: "Klimmzüge, Handstand",
    seekingFocus: [any("calisthenics")],
    seekingText: "Muscle-up lernen, gern gegenseitig",
    headline: "PULL",
    caption: "Endlich der erste Muscle-up.",
  },
  {
    sportId: "powerlifting",
    goals: ["strength", "competition_prep"],
    strength: "Kniebeuge, Kreuzheben",
    seekingFocus: [any("powerlifting")],
    seekingText: "Spotter und Videofeedback",
    headline: "SQUAT",
    caption: "Neue Bestleistung im Training.",
  },
  {
    sportId: "bodybuilding",
    goals: ["muscle_gain", "strength"],
    strength: "Hypertrophie, Ernährung",
    seekingFocus: [any("bodybuilding")],
    seekingText: "Push-Pull-Beine im Wechsel",
    headline: "PUSH",
    caption: "Brusttag, Pump pur.",
  },
  {
    sportId: "fitness",
    goals: ["general_fitness", "weight_loss"],
    strength: "Regelmäßig dranbleiben",
    seekingFocus: [any("fitness"), any("endurance")],
    seekingText: "Motivation zu zweit, 3x pro Woche",
    headline: "FIT",
    caption: "Dritte Einheit diese Woche.",
  },
  {
    sportId: "martial",
    disciplineId: "mma",
    goals: ["competition_prep", "endurance"],
    strength: "Ringen, Takedowns",
    seekingFocus: [any("martial", "boxing"), any("martial", "bjj")],
    seekingText: "Striking verbessern, Ringen kann ich anbieten",
    headline: "MMA",
    caption: "Sparring-Runde 5 von 5.",
  },
];

function userGym(index: number, gyms: readonly SeedGym[]): SeedGym | null {
  const slot = index % 10;
  if (slot <= 4) return gyms[0] ?? null; // Demo Gym Mitte: most people
  if (slot <= 7) return null; // Wellpass without a gym
  return gyms[slot === 8 ? 1 : 2] ?? null; // Iron Temple (Wellpass) / Pulse
}

function assessmentOf(
  archetype: Archetype,
  level: TrainingLevel | null,
): DemoAssessment {
  const base = {
    sportId: archetype.sportId,
    ...(archetype.disciplineId ? { disciplineId: archetype.disciplineId } : {}),
  };
  return level === null
    ? { ...base, scores: [1, 2, 3], followUp: null }
    : { ...base, scores: [level, level, level] };
}

/** Every fourth user shows no free text at all, every seventh only one of them. */
function textsOf(
  index: number,
  archetype: Archetype,
): Pick<DemoUser, "strengthText" | "seekingFocus" | "seekingText"> {
  const bare = index % 4 === 3;
  return {
    strengthText: bare || index % 7 === 2 ? null : archetype.strength,
    seekingFocus: bare ? [] : archetype.seekingFocus,
    seekingText: bare || index % 7 === 5 ? null : archetype.seekingText,
  };
}

function toDemoUser(index: number, gyms: readonly SeedGym[]): DemoUser {
  const name = FIRST_NAMES[index] ?? `Demo${index}`;
  const archetype = ARCHETYPES[index % ARCHETYPES.length] as Archetype;
  const second = ARCHETYPES[(index + 5) % ARCHETYPES.length] as Archetype;
  const secondLevel = LEVEL_CYCLE[(index + 4) % LEVEL_CYCLE.length] ?? 1;
  const level = LEVEL_CYCLE[index % LEVEL_CYCLE.length] ?? null;
  return {
    email: `${name.toLowerCase()}@demo.gymbros.local`,
    displayName: name,
    color: COLORS[index % COLORS.length] as string,
    gym: userGym(index, gyms),
    // A few like everyone, so matches come fast after `demo:like-back`.
    likesEveryone: index % 9 === 0,
    assessments: [
      assessmentOf(archetype, level),
      ...(index % 2 === 0 ? [assessmentOf(second, secondLevel)] : []),
    ],
    goals: archetype.goals,
    ...textsOf(index, archetype),
  };
}

function toPost(user: DemoUser, index: number): DemoPost {
  const archetype = ARCHETYPES[index % ARCHETYPES.length] as Archetype;
  return {
    email: user.email,
    headline: archetype.headline,
    caption: index % 3 === 1 ? null : archetype.caption,
    color: user.color,
  };
}

/** About 70 generated demo users, spread over the gyms, and a post for every second one. */
export function buildCrowd(gyms: readonly SeedGym[]): {
  readonly users: readonly DemoUser[];
  readonly posts: readonly DemoPost[];
} {
  const users = FIRST_NAMES.map((_, index) => toDemoUser(index, gyms));
  const posts = users.flatMap((user, index) =>
    index % 2 === 0 ? [toPost(user, index)] : [],
  );
  return { users, posts };
}
