// Level questionnaire content (backlog D44). Source of truth for the texts and the
// answer scores: docs/shared/reference/level-assessment.html. IDs are stable and
// stored by the API; never rename them, add new ones instead.

/** Sports of the level questionnaire in display order. */
export const SPORT_IDS = [
  "fitness",
  "bodybuilding",
  "powerlifting",
  "crossfit",
  "hyrox",
  "martial",
  "calisthenics",
  "endurance",
] as const;
export type SportId = (typeof SPORT_IDS)[number];

/** Level scale: 1 Anfänger, 2 Mit Trainingserfahrung, 3 Fortgeschritten. */
export const TRAINING_LEVELS = [1, 2, 3] as const;
export type TrainingLevel = (typeof TRAINING_LEVELS)[number];

/** Answer id for "Trifft auf mein Training nicht zu" (a missing value, not a score). */
export const SKIP_ANSWER_ID = "skip";

/** Number of regular questions before the optional follow-up question. */
export const QUESTION_COUNT = 3;
/** Index of the question that measures how independently the person trains. */
export const AUTONOMY_QUESTION_INDEX = 1;

export interface AnswerOption {
  /** Stable id: `<questionId>.<score>`. */
  readonly id: string;
  readonly score: TrainingLevel;
  readonly label: string;
}

export interface LevelQuestion {
  readonly id: string;
  readonly prompt: string;
  /** Three options in score order (1 to 3). */
  readonly options: readonly AnswerOption[];
}

export interface Discipline {
  readonly id: string;
  readonly label: string;
  /** Replaces the sport's questions for this discipline (martial arts partner drills). */
  readonly questions?: readonly LevelQuestion[];
}

export interface Sport {
  readonly id: SportId;
  readonly label: string;
  /** Present when the sport needs a discipline (martial, endurance). */
  readonly disciplineLabel?: string;
  readonly disciplines?: readonly Discipline[];
  /** The QUESTION_COUNT regular questions; the second one is the autonomy question. */
  readonly questions: readonly LevelQuestion[];
  /** Asked when the first answers do not settle the level. */
  readonly extra: LevelQuestion;
}

function question(
  id: string,
  prompt: string,
  labels: readonly [string, string, string],
): LevelQuestion {
  return {
    id,
    prompt,
    options: labels.map((label, index) => ({
      id: `${id}.${index + 1}`,
      score: TRAINING_LEVELS[index] ?? 1,
      label,
    })),
  };
}

const PARTNER_STRIKING = question(
  "martial.partner.striking",
  "Wie sehen deine Partnerübungen meist aus?",
  [
    "Ich lerne angeleitete Abläufe.",
    "Ich mache regelmäßig bekannte Technikübungen.",
    "Ich übe auch mit wechselnden Vorgaben in kontrollierten Runden.",
  ],
);

const PARTNER_GRAPPLING = question(
  "martial.partner.grappling",
  "Wie sehen deine Übungsrunden meist aus?",
  [
    "Ich übe vor allem angeleitete Techniken.",
    "Ich mache regelmäßig Runden aus vorgegebenen Positionen.",
    "Ich übe auch in freien Runden mit wechselnden Positionen.",
  ],
);

const PARTNER_THROWS = question(
  "martial.partner.throws",
  "Wie übst du mit einem Partner?",
  [
    "Meist mit festem, angeleitetem Ablauf.",
    "Regelmäßig mit wechselnden Vorgaben.",
    "Auch in freien Übungsrunden.",
  ],
);

const PARTNER_GENERAL = question(
  "martial.partner.general",
  "Wie sehen deine Partnerübungen meist aus?",
  [
    "Ich lerne gerade Grundabläufe.",
    "Ich mache die üblichen Partnerübungen regelmäßig.",
    "Ich übe regelmäßig auch mit wechselnden Aufgaben oder Vorgaben.",
  ],
);

const MARTIAL_GUIDANCE = question(
  "martial.guidance",
  "Wie viel Anleitung brauchst du bei bekannten Partnerübungen?",
  [
    "Ich brauche meistens Anleitung.",
    "Bekannte Übungen mache ich selbstständig.",
    "Ich passe Übungen selbstständig an die gemeinsame Aufgabe an.",
  ],
);

const MARTIAL_CHANGE = question(
  "martial.change",
  "Was machst du, wenn sich eine Vorgabe im Training ändert?",
  [
    "Ich lasse mir den neuen Ablauf zeigen.",
    "Bei vertrauten Änderungen übe ich selbstständig weiter.",
    "Ich passe die Übung gemeinsam mit meinem Partner an die neue Vorgabe an.",
  ],
);

const GENERIC_EXTRA = question(
  "generic.extra",
  "Wie gehst du vor, wenn eine geplante Übung oder Einheit nicht wie erwartet klappt?",
  [
    "Ich brauche Hilfe, um sie anzupassen.",
    "Ich nutze eine einfachere Variante, die ich schon kenne.",
    "Ich passe die Einheit daran an, was ich damit trainieren wollte.",
  ],
);

export const SPORTS: readonly Sport[] = [
  {
    id: "fitness",
    label: "Allgemeines Fitnesstraining",
    questions: [
      question("fitness.q1", "Wie läuft eine typische Einheit ab?", [
        "Ich probiere verschiedene Übungen aus.",
        "Ich habe eine feste Übungsroutine.",
        "Ich passe meine Routine an mein Trainingsziel an.",
      ]),
      question(
        "fitness.q2",
        "Wie viel Hilfe brauchst du bei deinen üblichen Übungen?",
        [
          "Ich lasse mir Übungen oft zeigen.",
          "Die meisten Übungen mache ich selbstständig.",
          "Ich kann Übungen auch selbstständig austauschen oder anpassen.",
        ],
      ),
      question("fitness.q3", "Wann erhöhst du Gewicht oder Wiederholungen?", [
        "Das entscheide ich spontan.",
        "Wenn mir die bisherigen Sätze leichtfallen.",
        "Wenn ich mein geplantes Wiederholungsziel zuverlässig erreiche.",
      ]),
    ],
    extra: GENERIC_EXTRA,
  },
  {
    id: "bodybuilding",
    label: "Bodybuilding / Muskelaufbau",
    questions: [
      question(
        "bodybuilding.q1",
        "Wie sieht dein Muskelaufbautraining normalerweise aus?",
        [
          "Ich probiere gerade verschiedene Übungen aus.",
          "Ich trainiere nach einer festen Routine.",
          "Ich trainiere nach einem Plan mit Schwerpunkten für bestimmte Muskelgruppen.",
        ],
      ),
      question(
        "bodybuilding.q2",
        "Wie findest du bei einer bekannten Übung das passende Gewicht?",
        [
          "Ich brauche dabei meistens Hilfe.",
          "Ich finde selbst ein Gewicht für meine geplanten Wiederholungen.",
          "Ich passe das Gewicht daran an, wie viele saubere Wiederholungen ich noch schaffen würde.",
        ],
      ),
      question(
        "bodybuilding.q3",
        "Wann steigerst du bei einer Übung das Gewicht?",
        [
          "Ich weiß noch nicht, wann ich steigern soll.",
          "Wenn ich meine geplanten Wiederholungen sauber schaffe.",
          "Wenn ich mein Wiederholungsziel über mehrere Einheiten zuverlässig erreiche.",
        ],
      ),
    ],
    extra: question(
      "bodybuilding.extra",
      "Was machst du, wenn du bei einer Übung mehrere Wochen festhängst?",
      [
        "Ich brauche Hilfe, um zu entscheiden, was ich ändern kann.",
        "Ich probiere eine Anpassung bei Gewicht oder Wiederholungen.",
        "Ich schaue mir meine letzten Einheiten an und teste eine gezielte Anpassung.",
      ],
    ),
  },
  {
    id: "powerlifting",
    label: "Powerlifting / Maximalkraft",
    questions: [
      question(
        "powerlifting.q1",
        "Wie trainierst du Kniebeuge, Bankdrücken oder Kreuzheben?",
        [
          "Ich lerne gerade die Abläufe.",
          "Ich trainiere meine Übungen regelmäßig.",
          "Ich plane meine Übungen gezielt für ein Kraftziel.",
        ],
      ),
      question("powerlifting.q2", "Wie legst du deine Arbeitssätze fest?", [
        "Ich brauche dabei meistens Hilfe.",
        "Ich folge selbstständig einem festen Plan.",
        "Ich passe die Vorgaben bei Bedarf an meine Leistung an.",
      ]),
      question(
        "powerlifting.q3",
        "Wie planst du schwere und leichte Einheiten?",
        [
          "Ich plane sie noch nicht im Voraus.",
          "Mein Wochenplan gibt sie vor.",
          "Ich stimme sie über mehrere Wochen auf mein Ziel ab.",
        ],
      ),
    ],
    extra: GENERIC_EXTRA,
  },
  {
    id: "crossfit",
    label: "CrossFit / Functional Fitness",
    questions: [
      question("crossfit.q1", "Wie trainierst du komplexere Bewegungen?", [
        "Ich lerne noch die Grundlagen.",
        "Ich nutze regelmäßig bekannte Varianten.",
        "Ich arbeite gezielt an Bewegungen, die ich im Workout brauche.",
      ]),
      question("crossfit.q2", "Wie wählst du die Variante für ein Workout?", [
        "Ich brauche meistens Hilfe bei der Auswahl.",
        "Ich passe bekannte Übungen selbst an.",
        "Ich passe Übungen und Gewichte an das Ziel des Workouts an.",
      ]),
      question("crossfit.q3", "Wie gehst du längere Workouts an?", [
        "Ich starte und mache bei Bedarf Pause.",
        "Ich teile mir Tempo oder Wiederholungen ein.",
        "Ich plane Tempo, Satzgrößen und Pausen für die einzelnen Abschnitte.",
      ]),
    ],
    extra: GENERIC_EXTRA,
  },
  {
    id: "hyrox",
    label: "HYROX",
    questions: [
      question("hyrox.q1", "Wie kombinierst du Laufen und Stationen?", [
        "Ich trainiere sie bisher überwiegend getrennt.",
        "Ich kombiniere mehrere Laufabschnitte und Stationen.",
        "Ich trainiere längere Abfolgen mit gezielten Übergängen.",
      ]),
      question(
        "hyrox.q2",
        "Wie selbstständig absolvierst du kombinierte Einheiten?",
        [
          "Ich brauche dabei meistens Anleitung.",
          "Ich absolviere bekannte Kombinationen selbstständig.",
          "Ich passe Stationen und Laufabschnitte selbst an das Ziel der Einheit an.",
        ],
      ),
      question(
        "hyrox.q3",
        "Wie wählst du dein Lauftempo zwischen den Stationen?",
        [
          "Nach Gefühl.",
          "Mit einem groben Zieltempo.",
          "Mit einem Zieltempo, das ich auf die Stationen abstimme.",
        ],
      ),
    ],
    extra: GENERIC_EXTRA,
  },
  {
    id: "martial",
    label: "Kampfsport",
    disciplineLabel: "Welche Disziplin trainierst du hauptsächlich?",
    questions: [PARTNER_GENERAL, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
    extra: GENERIC_EXTRA,
    disciplines: [
      {
        id: "boxing",
        label: "Boxen",
        questions: [PARTNER_STRIKING, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      {
        id: "kickboxing",
        label: "Kickboxen",
        questions: [PARTNER_STRIKING, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      {
        id: "muaythai",
        label: "Muay Thai",
        questions: [PARTNER_STRIKING, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      {
        id: "bjj",
        label: "BJJ / Grappling",
        questions: [PARTNER_GRAPPLING, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      {
        id: "judo",
        label: "Judo",
        questions: [PARTNER_THROWS, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      {
        id: "wrestling",
        label: "Ringen",
        questions: [PARTNER_THROWS, MARTIAL_GUIDANCE, MARTIAL_CHANGE],
      },
      { id: "mma", label: "MMA" },
      { id: "karate", label: "Karate" },
      { id: "taekwondo", label: "Taekwondo" },
      { id: "other", label: "Andere Disziplin" },
    ],
  },
  {
    id: "calisthenics",
    label: "Calisthenics",
    questions: [
      question("calisthenics.q1", "Wie trainierst du deine Hauptübungen?", [
        "Ich lerne gerade die Grundlagen.",
        "Ich trainiere feste Varianten regelmäßig.",
        "Ich arbeite gezielt auf anspruchsvollere Varianten hin.",
      ]),
      question("calisthenics.q2", "Wie gehst du eine schwierigere Übung an?", [
        "Ich brauche meistens Hilfe bei der Wahl einer Vorübung.",
        "Ich nutze selbstständig eine bekannte leichtere Variante.",
        "Ich plane mehrere aufeinander aufbauende Schritte.",
      ]),
      question("calisthenics.q3", "Woran erkennst du deinen Fortschritt?", [
        "Daran, wie sich die Übung anfühlt.",
        "An sauberen Wiederholungen oder an meiner Haltezeit.",
        "An festen Kriterien für den Wechsel zur nächsten Variante.",
      ]),
    ],
    extra: GENERIC_EXTRA,
  },
  {
    id: "endurance",
    label: "Laufen / Ausdauer",
    disciplineLabel: "Was trainierst du hauptsächlich?",
    questions: [
      question("endurance.q1", "Wie sieht deine Trainingswoche aus?", [
        "Ich trainiere, wenn es passt.",
        "Ich trainiere regelmäßig, meist ähnlich lange oder intensiv.",
        "Ich plane unterschiedliche Einheiten für ein Trainingsziel.",
      ]),
      question(
        "endurance.q2",
        "Wie legst du die Belastung für eine Einheit fest?",
        [
          "Ich brauche meist Hilfe, um eine passende Belastung zu finden.",
          "Ich unterscheide bewusst zwischen lockeren und anstrengenden Einheiten.",
          "Ich lege die Intensität passend zum jeweiligen Trainingsziel fest.",
        ],
      ),
      question(
        "endurance.q3",
        "Wie passt du eine Einheit an deine Tagesform an?",
        [
          "Ich trainiere so lange, wie es sich gut anfühlt.",
          "Ich verkürze die Einheit oder mache sie leichter.",
          "Ich verändere die Einheit gezielt und berücksichtige die nächsten Trainingstage.",
        ],
      ),
    ],
    extra: GENERIC_EXTRA,
    disciplines: [
      { id: "running", label: "Laufen" },
      { id: "cycling", label: "Radfahren" },
      { id: "rowing", label: "Rudern" },
      { id: "swimming", label: "Schwimmen" },
      { id: "mixed", label: "Mehrere Ausdauersportarten" },
    ],
  },
];
