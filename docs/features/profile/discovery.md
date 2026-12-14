# Discovery: Profile (one photo, display name)

> Gate 1 skipped under D15 (Kübra, 2026-12-10): written by the product-owner without a Kübra gate.
> Every decision taken instead of asking her is listed in "Assumptions (no Kübra gate, D15)".
> Backlog item: B-04. Milestone: M1 Identity. Has UI: yes. Lives in `docs/features/profile/`.
> Depends on: `account` (B-01); shows data of `gym-membership` (B-02) and `level-form` (B-03).

## Problem
A swipe decision (M2) needs a face and a name: people want to recognise whom they would meet in
the gym. At the same time users must stay private: only a first name or nickname is visible, never
the full name (D1), and photos must not leak location data. Today there is no profile, so nobody
can be shown to anyone.

## Target users
- Every user — needs to add one photo and a display name quickly, and change them later.
- Users who care about privacy — need control over which name is shown and certainty that the
  photo carries no hidden location data.
- Screen reader users — need to know which photo is set and to operate camera, gallery and
  replace actions by label.
- Users who decline camera or photo access — need a clear way forward.

## Goal and value
After this ships, every user who finished onboarding has exactly one photo and a display name, and
sees an own profile with photo, display name, gym and level ratings. This completes the M1 demo
"sign-up to finished profile on a real device". It worked when a user cannot finish onboarding
without photo and name, can replace both later, and the stored photo carries no location metadata
(proven by automated tests).

## Scope
### In
- Display name: free text, first name or nickname, freely chosen (D1), 1 to 30 characters after
  removing leading and trailing spaces, not unique, changeable any time (D23).
- Exactly one profile photo, mandatory, from camera or gallery, replaceable any time; no "remove
  without replacement" (D23).
- Onboarding step: last step after levels (D19). After it the user counts as "complete".
- Own profile screen: photo, display name, gym, level ratings, with edit entries for each
  (gym and levels edited through their features).
- The photo has an accessible name built from the display name ("Profilfoto von <name>"); users do
  not write alt text (D23).
- Clear handling when camera or photo access is denied (explain and offer the other source or the
  system settings).

### Out
- More than one photo, videos (B-04 "exactly one photo").
- Bio or free text about oneself, age, gender, height, other attributes (D23; trigger: testers say
  photo, name, gym and levels are not enough to decide).
- Viewing other users' profiles (M2 `swipe` / `match-chat`).
- Reporting a profile (M3 `safety`).
- Automatic image filter or face check (backlog "Not in MVP").
- Profile visibility settings beyond the visibility rule.

## Constraints
- Accessibility: BFSG / WCAG 2.1 AA. Name field with visible label, length limit and errors as
  text; photo actions as labelled buttons; at least 48 touch target; no meaning by colour alone.
- Privacy: the full name is never shown (D1); the server strips EXIF and GPS from every photo
  (architecture §4); photos are delivered only after the visibility check, no public URLs.
- Store rules: the profile photo is user-generated content; terms are accepted at sign-up before it
  is uploaded (D16). Report and block for profiles come in M3 before any store submission.
- Budget: photos are stored on the server disk at a fixed maximum size (architecture §9).
- Never log or return photos outside the visibility rule.
- Tests: automated only.

## MVP and cut-first list
- MVP (user-visible): add a photo and a display name in onboarding; see and edit the own profile.
- Cut first if time runs short: 1. taking a photo with the camera inside the flow (gallery only;
  people can take the photo with their camera app first). Nothing else: without photo and name
  there is nothing to swipe on.

## Tensions and decisions
- 2026-12-10 — "Exactly one photo" vs. a user who wants no photo → photo is mandatory (D23), because
  the swipe decision is based on it (B-04 value). A user who does not want a photo cannot use
  swiping; accepted.
- 2026-12-10 — Short bio would help decisions vs. more moderation load and scope → no bio in the
  MVP (D23).
- 2026-12-10 — Kübra's draft shows name and age on the card vs. data minimisation → no age (D20).
- 2026-12-10 — Display name abuse (offensive names) vs. no automatic filter → handled by the terms
  (D16) and reports in M3; no word filter in the MVP.

## Assumptions (no Kübra gate, D15)
Decisions taken by the product-owner instead of asking Kübra. Each can be changed in the PR review.
1. Display name 1 to 30 characters after trimming, any letters including umlauts and emoji, not
   unique, changeable any time without a limit (D23; backlog assumption 14 confirmed).
2. Photo mandatory, exactly one, from camera or gallery; replace only, no delete without
   replacement (D23). The old photo is deleted when replaced.
3. Display name and photo are the last onboarding step (D19), so the user has accepted the terms and
   set gym and levels before uploading content.
4. No bio, age or other attributes (D23, D20).
5. Accessible name of the photo is generated from the display name; no user-written alt text.
6. What others see in M2: photo, display name, gym name, rated levels (D22, D24). The own profile
   shows the same data.
7. No check that the photo shows a person; the terms (D16) say it should show the user, and
   violations are reported in M3.

## Risks
- Inappropriate photos or names reach other users once M2 is live, before M3 report and block.
  Until M3, only invited testers (D14, known people) use the app and problems are reported to the
  contact (B-17) by hand; no store release before M3 (roadmap). Hosted test builds only start at
  M5 (D25), so this risk applies to local use until then. Trigger: first hosted test build.
- Photo storage grows with every replace — old photo deleted on replace (assumption 2).
- Users without camera or gallery permission get stuck — explained fallback (scope).

## Open questions
- Crop and aspect ratio of the profile photo, and how the photo appears on the swipe card —
  owner: ux-designer (preview, decided by the team under D15).
- Maximum upload size and formats — owner: software-architect (design; architecture §4 gives the
  direction).

## Decision
Not gated (D15, Kübra, 2026-12-10). Decided by the product-owner on 2026-12-10; Kübra reviews the
result in the PR.
