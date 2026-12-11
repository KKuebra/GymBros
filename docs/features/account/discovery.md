# Discovery: Account (sign-up, sign-in, 18+ gate, terms, deletion)

> Gate 1 skipped under D15 (Kübra, 2026-12-10): written by the product-owner without a Kübra gate.
> Every decision taken instead of asking her is listed in "Assumptions (no Kübra gate, D15)".
> Backlog item: B-01. Milestone: M1 Identity. Has UI: yes. Lives in `docs/features/account/`.

## Problem
Adult members of the start gyms who want a training partner have no way into GymBros yet. Every
other feature (gym, level, profile, swipe, chat, posts) needs to know who a person is, that the
person is 18 or older, and that the person accepted the rules of the community. GDPR and both
app stores also require that a person can delete the account and its data from inside the app.
Without this feature nothing else can be used, tested by stakeholders, or published.

## Target users
- Adult members of the 3 start gyms (D5), German-speaking, on their own phone (iOS or Android),
  often on the go — need a quick, familiar sign-up and sign-in with email and password (D7) that
  works with password managers.
- People who use a screen reader, large fonts or only a keyboard / switch control — need every
  step operable and understandable without sight or fine motor control (BFSG).
- People under 18 — must not get an account (backlog frame: 18+ only).
- Users who leave — need to delete everything without contacting anyone.
- Testers from M1 on (D14) and store reviewers (demo account, roadmap track S step 12) — use the
  same sign-up and sign-in as everybody else.

## Goal and value
After this ships, an adult can create an account with email and password, confirm the email,
accept the terms, sign in and out, recover a forgotten password and delete the account in the
app. The team knows it worked when:
- a new user gets from "open the app" to a verified, signed-in account on a real device (M1 demo);
- nobody can get an account without a birth date that is 18+ and without accepting the terms
  (enforced by the API, proven by automated tests);
- deleting an account removes the account and its personal data (proven by automated tests);
- every acceptance criterion is covered by an automated test (architecture §7, no manual tests).
No target value or tracking is set (D6, no analytics in the MVP); the number of verified accounts
versus started sign-ups can be read from the database if needed.

## Scope
### In
- Sign-up with email, password and birth date (D7). Password rules as in architecture §4.
- 18+ gate on the birth date (D20).
- Mandatory acceptance of the terms of use (incl. community rules) and acknowledgement of the
  privacy policy at sign-up, with links to both pages (D16).
- Email verification by code, "send a new code", clear message when the code is wrong or expired.
  Unverified accounts disappear after 7 days (architecture §4).
- Sign-in, staying signed in, sign-out.
- "Forgot password" by code, with a notice mail after the change.
- Change password while signed in (Should, D21).
- Settings area with links to privacy policy, terms of use, imprint and contact (pages from B-15
  and B-17; URLs are configuration).
- Account deletion in the app: easy to find in settings, one confirmation with the password,
  immediate and final (D21).
- Routing after sign-in to the first unfinished onboarding step (D19). The steps themselves belong
  to `gym-membership`, `level-form` and `profile`.

### Out
- Social logins (D7); Sign in with Apple is not required because no third-party login exists (ADR).
- Changing the email address (D21; trigger: users ask for it via support).
- Multi-factor authentication, breached-password check (ADR, revisit after launch).
- In-app data export (D21; requests go through the support contact and are answered by hand).
- The public web page for deletion requests that Google requires (B-17 `support-contact`).
- Re-acceptance of changed terms (trigger: the terms text changes after launch).
- Admin role and admin screens (M3 `safety`).
- Showing age or birth date anywhere (D20).
- Session or device management screens ("signed in on 2 devices").

## Constraints
- Accessibility: BFSG / EN 301 549 / WCAG 2.1 AA. Form fields with visible labels, errors as text
  and announced, no time limit the user cannot extend for entering codes, password managers and
  paste allowed, font scaling never disabled.
- GDPR: data minimisation (only email, password hash, acceptance record; no birth date kept, D20);
  deletion is a hard delete of rows and photos (architecture §6).
- Security as in architecture §4 and §7: no account enumeration, rate limits, Argon2id, reset
  revokes all sessions. Never log or return email, password, hash, codes or tokens.
- Store rules ([knowledge note](../../shared/knowledge/store-publishing-rules.md)): deletion must
  be possible in the app (Apple, Google); users accept terms before they can create content
  (Google UGC policy; the first content is the profile photo in `profile`).
- Email via Brevo free plan, 300 mails per day; gyms launch on different days (ADR).
- German UI only, i18n keys from day one.
- Tests: automated only (ADR no manual tests); each AC id in a test name.

## MVP and cut-first list
- MVP (user-visible): sign up, verify email, accept terms, sign in, sign out, reset a forgotten
  password, delete the account, open privacy policy / terms / imprint / contact from settings.
- Cut first if time runs short: 1. change password while signed in (workaround: sign out and use
  "forgot password"). Nothing else: the rest is a legal or store requirement.

## Tensions and decisions
- 2026-12-10 — Google requires terms acceptance before users create content, while B-01 only said
  "GDPR consent" → acceptance of the terms of use (incl. community rules) is part of sign-up; the
  text is a page of B-15 (D16), because the first content (profile photo) follows right after
  sign-up and one acceptance step is simpler than a second one later.
- 2026-12-10 — Swipe cards in Kübra's draft show age vs. data minimisation → no age shown, birth
  date not kept (D20), because the product only needs "18+ yes/no" (backlog assumption 3) and the
  draft is a visual reference only.
- 2026-12-10 — Apple wants deletion to be easy vs. protection against deletion by someone holding
  an unlocked phone → one confirmation step with the current password (D21); Apple allows
  confirmation steps.
- 2026-12-10 — No account enumeration vs. telling a user "this email is already registered" → the
  app always says "check your mails"; the owner of an existing account gets a mail instead
  (architecture §4). Slightly less direct, but safe.

## Assumptions (no Kübra gate, D15)
Decisions taken by the product-owner instead of asking Kübra. Each can be changed in the PR review.
1. Terms acceptance (D16): one mandatory, not pre-ticked confirmation at sign-up: "I accept the
   terms of use and community rules and have read the privacy policy", with links to both pages.
   Date and text version of the acceptance are recorded. No optional consents exist, because the
   MVP has no newsletter, analytics or marketing.
2. Legal basis: processing rests on the user contract (terms); the acceptance step is not a
   separate GDPR consent for optional processing. The privacy policy (B-15) states this. Trigger to
   revisit: any optional processing is added (analytics, marketing mails).
3. 18+ gate (D20): the birth date is used only for the check and is not kept; the product stores
   only that the check passed and when. Age is never shown. A person under 18 gets a neutral
   message, no account and no stored data. No lockout after a failed check (self-declared age,
   same accepted risk as gym and Wellpass).
4. Onboarding order (D19): verify email → choose gym (and Wellpass) → rate levels → display name
   and photo. All steps are mandatory before the user counts as "complete"; a user who leaves
   continues at the first unfinished step after the next sign-in.
5. Account deletion (D21): in settings, confirmed by entering the current password, takes effect
   immediately, no grace period, no undo. Chat partners later see "deleted user"
   (architecture §6).
6. Account management scope (D21): sign-out and "forgot password" are Must; change password is
   Should; change email is Won't now.
7. Data access requests (GDPR Art. 15) are answered by hand through the support contact (B-17);
   no in-app export in the MVP. Trigger: more than occasional requests.
8. Settings links point to configurable URLs. Until B-15 / B-17 pages are live, test builds for
   developers may use placeholder URLs; real users (stakeholder test build) only get a build once
   the terms and privacy pages are live.

## Risks
- Whoever controls the mailbox controls the account (reset by mail, no MFA) — accepted for the
  MVP (ADR). Trigger to revisit: an account takeover is reported.
- Verification mails land in spam — own domain with SPF, DKIM, DMARC (architecture §9). Trigger:
  testers report missing codes.
- Brevo cap of 300 mails per day on a launch day — staggered gym launch (ADR).
- Until M5 verification is tested locally with a fake mailer; no real Brevo mails before M5 (D25).
- The terms and privacy texts (B-15) are not ready when the first hosted stakeholder build is due
  (M5) — sign-up cannot go to real users without them (assumption 8). Trigger: first hosted test
  build planned.
- Self-declared birth date can be faked — accepted (backlog frame, 18+ self-declared).
- Must scope of M1 is large (several auth flows); no estimate yet (D11).

## Open questions
- How is the password confirmation for deletion checked without weakening rate limits? — owner:
  software-architect (design).
- Exact text and version handling of the acceptance record — owner: software-architect (design),
  text from B-15.
- Screen sequence and wording of the sign-up and deletion steps — owner: ux-designer (preview,
  decided by the team under D15).

## Decision
Not gated (D15, Kübra, 2026-12-10). Decided by the product-owner on 2026-12-10; Kübra reviews the
result in the PR.
