// Reporting content and people (design §6.1, §3.3).

export const REPORT_TYPES = ["user", "post", "message", "chat"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_REASONS = [
  "harassment",
  "sexual",
  "spam_fake",
  "underage",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Maximum length of the optional free-text comment of a report. */
export const REPORT_COMMENT_MAX = 300;
