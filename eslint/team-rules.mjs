// KübrasClan team rules, shared by all workspaces.
// Source: ~/.claude/kuebras-clan/templates/lint/team-rules.mjs, adapted for GymBro.
// Limits are team choices (skill `clean-code`); ESLint defaults are 50 / 20 / 4 / 3.
// Docs: https://eslint.org/docs/latest/rules/

export const cleanCodeRules = {
  "max-lines-per-function": [
    "error",
    { max: 40, skipBlankLines: true, skipComments: true },
  ],
  complexity: ["error", { max: 10 }],
  "max-depth": ["error", { max: 3 }],
  "max-params": ["error", { max: 3 }],
  "no-console": "error",
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-non-null-assertion": "error",
  "@typescript-eslint/consistent-type-imports": "error",
};

// Tests may be longer (one describe block can exceed 40 lines).
export const testOverrides = {
  files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "**/__tests__/**"],
  rules: { "max-lines-per-function": "off" },
};

// ESLint does not merge the options of one rule across config objects: the
// last matching object wins. Every object therefore repeats the patterns of
// the more general objects before it, so overlapping globs keep all limits.
const restrict = (files, patterns, ignores) => ({
  files,
  ...(ignores ? { ignores } : {}),
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

// Import boundaries of the frontend (skills `frontend-architecture`, `atomic-design`).
// Not used yet: the mobile app adopts them in apps/mobile/eslint.config.mjs.
const sharedImportsFeatures = {
  group: ["@/features/*", "**/features/**", "@/app/*", "**/app/**"],
  message: "shared/ must not depend on features or routes.",
};
const uiImportsApi = {
  group: ["@/shared/api", "@/shared/api/*", "**/shared/api/**"],
  message: "UI components stay presentational: no API access.",
};

export const appBoundaries = [
  restrict(["src/shared/**"], [sharedImportsFeatures]),
  restrict(["src/shared/ui/**"], [sharedImportsFeatures, uiImportsApi]),
  restrict(
    ["src/shared/ui/atoms/**"],
    [
      sharedImportsFeatures,
      uiImportsApi,
      {
        group: ["**/molecules/**", "**/organisms/**", "**/templates/**"],
        message: "Atoms must not import higher atomic levels.",
      },
    ],
  ),
  restrict(
    ["src/shared/ui/molecules/**"],
    [
      sharedImportsFeatures,
      uiImportsApi,
      {
        group: ["**/organisms/**", "**/templates/**"],
        message: "Molecules must not import organisms or templates.",
      },
    ],
  ),
  restrict(
    ["src/shared/ui/organisms/**"],
    [
      sharedImportsFeatures,
      uiImportsApi,
      {
        group: ["**/templates/**"],
        message: "Organisms must not import templates.",
      },
    ],
  ),
  restrict(
    ["src/features/**"],
    [
      {
        group: ["@/features/*/*", "../../*/**"],
        message:
          "Import other features only via their index.ts (better: move shared code to shared/).",
      },
    ],
  ),
];

// Import boundaries of the backend (skill `backend-architecture`,
// docs/architecture.md §3: controller -> service -> repository (Prisma)).
const otherModulesRepository = {
  group: ["../../*/**/*.repository", "../*/*.repository"],
  message: "Use another module's exported service, not its repository.",
};
const prismaOutsideRepositories = {
  group: ["@prisma/*", "**/generated/prisma", "**/generated/prisma/**"],
  message: "Only repositories and src/database/ use Prisma.",
};
const controllerDataAccess = {
  group: ["**/*.repository", "**/database/**"],
  message: "Controllers call services, never repositories or the database.",
};
const domainFramework = {
  group: [
    "@nestjs/*",
    "@prisma/*",
    "**/*.repository",
    "**/*.controller",
    "**/database/**",
  ],
  message: "Domain code must not import framework, ORM or other layers.",
};

export const apiBoundaries = [
  restrict(
    ["src/modules/**/*.ts"],
    [otherModulesRepository, prismaOutsideRepositories],
    ["src/modules/**/*.repository.ts"],
  ),
  restrict(["src/modules/**/*.repository.ts"], [otherModulesRepository]),
  restrict(
    ["src/modules/**/*.controller.ts"],
    [otherModulesRepository, prismaOutsideRepositories, controllerDataAccess],
  ),
  restrict(
    ["src/modules/*/domain/**"],
    [otherModulesRepository, prismaOutsideRepositories, domainFramework],
  ),
];

// packages/shared holds contract types and constants only (docs/architecture.md §3).
export const sharedPackageBoundaries = [
  restrict(
    ["src/**"],
    [
      {
        group: [
          "@nestjs/*",
          "@prisma/*",
          "react",
          "react-native",
          "expo",
          "expo-*",
          "node:*",
        ],
        message:
          "packages/shared contains contract types and constants only: no framework or runtime APIs.",
      },
    ],
  ),
];
