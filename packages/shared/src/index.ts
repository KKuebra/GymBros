// Public entry of @gymbro/shared: contract types (request/response DTOs,
// Socket.IO events) and constants (error codes, categories, levels).
// Feature tickets add their exports here; see docs/architecture.md §3.
// One file per feature slug; every M1 contract change starts here (README).

/** Path prefix of every REST route of the API (docs/architecture.md §6). */
export const API_VERSION_PREFIX = "/v1";

export * from "./problem.js";
export * from "./account.js";
export * from "./gym-list.js";
export * from "./gym-membership.js";
export * from "./level-form.js";
export * from "./profile.js";
