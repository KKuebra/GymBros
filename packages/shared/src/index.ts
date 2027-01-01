// Public entry of @gymbro/shared: contract types (request/response DTOs)
// and constants (categories, levels). No runtime logic, see docs/architecture.md §3.

/** Path prefix of every REST route of the API (docs/architecture.md §6). */
export const API_VERSION_PREFIX = "/v1";

export * from "./constants/gym-catalog.js";
export * from "./constants/reports.js";
export * from "./contracts/common.js";
export * from "./contracts/account.js";
export * from "./contracts/gym.js";
export * from "./contracts/level-catalogue.js";
export * from "./contracts/level-form.js";
export * from "./contracts/profile.js";
export * from "./contracts/swipe.js";
export * from "./contracts/training-goals.js";
export * from "./contracts/match-chat.js";
export * from "./contracts/training-posts.js";
export * from "./contracts/blocks.js";
