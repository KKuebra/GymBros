# Story: Profile (one photo, display name)

> Written by the product-owner under D15. Backlog item B-04, milestone M1. Depends on `account`; shows data of `gym-membership` and `level-form`.
> Basis: [discovery.md](discovery.md), backlog D1, D19, D20, D23. Preview: `preview/` (built in parallel by the ux-designer; reference only).
> The ticket cut is done by the software-architect in `design.md`.

## User story

**US-1** As a new user, I want to set a display name and one photo, so that other members can recognise whom they would meet in the gym, without learning my full name.

**US-2** As a user, I want to see and change my profile later, so that my photo and name stay up to date.

## Acceptance criteria

### Name and photo in onboarding (US-1)
- **AC-1** (Must) — Given I finished the level step, Then the next and last onboarding screen asks for a display name and a photo.
- **AC-2** (Must) — Given the name field, When I enter 1 to 30 characters (after leading and trailing spaces are removed), Then it is accepted, including umlauts and emoji. It does not need to be unique.
- **AC-3** (Must) — Given an empty name (or only spaces) or more than 30 characters, When I try to continue, Then I cannot, and I am told in text what is wrong.
- **AC-4** (Must) — Given the screen text, Then it says that only the display name is shown to others and that my full name is never visible; I may use a first name or a nickname.
- **AC-5** (Must) — Given the photo area, Then I can choose a photo from the camera or from the gallery, exactly one.
- **AC-6** (Must) — Given I have not chosen a photo, When I try to continue, Then I cannot, and I am told in text that a photo is required.
- **AC-7** (Must) — Given I chose a photo, Then I see it before I continue, and I can pick another one instead.
- **AC-8** (Must) — Given a valid name and photo, When I continue, Then both are saved, onboarding is complete, and I see my own profile. Only now do I count as a complete user.
- **AC-9** (Must) — Given I leave before finishing and sign in again, Then I return to this step (`account` AC-13); name and photo entered but not saved may need to be entered again.

### Permissions (US-1)
- **AC-10** (Must) — Given I deny camera access, Then I am told in text why it is needed, offered the gallery instead, and offered a way to the system settings; the app does not crash or stay stuck.
- **AC-11** (Must) — Given I deny photo (gallery) access, Then the same applies with the camera as alternative.
- **AC-12** (Must) — Given I deny both, Then I am told that a photo is required to use GymBros and shown how to allow access in the settings.

### Photo content and privacy
- **AC-13** (Must) — Given I upload a photo, Then the stored photo carries no location data or other camera metadata.
- **AC-14** (Must) — Given a file that is not a supported image or is too large, Then it is refused with a message, nothing is stored, and my previous photo stays.
- **AC-15** (Must) — Given a photo of mine, Then it is delivered only to users who are signed in and allowed to see me under the visibility rule; it has no public link.

### Own profile and changes (US-2)
- **AC-16** (Must) — Given I am a complete user, When I open my profile, Then I see my photo, display name, gym and rated levels, each with a way to edit it (gym and levels through their screens).
- **AC-17** (Must) — Given I change my display name under the same rules as AC-2 and AC-3 and save, Then my profile shows the new name.
- **AC-18** (Must) — Given I choose a new photo and save, Then it replaces the old one, and the old photo is deleted.
- **AC-19** (Must) — Given my profile, Then there is no way to remove the photo without replacing it.
- **AC-20** (Must) — Given I change name or photo several times, Then there is no product limit or waiting time for normal use. A technical abuse limit of 30 photo uploads per hour per user applies (see design); if I reach it, I am told in text to try again later.
- **AC-21** (Should) — Given I leave the edit screen without saving, Then nothing changes.

### What others will see (proven by tests now, visible in M2)
- **AC-22** (Must) — Given another user looks at my profile, Then they see photo, display name, gym name and rated levels, and nothing else: no email, birth date, age, full name or Wellpass status.

## Edge cases and errors
- No network or upload fails halfway → I am told it was not saved; my previous photo and name stay; I can retry.
- Very large photo from the gallery → it is accepted if within the limit, otherwise refused with a message (AC-14); the limit is set in design.
- Portrait, landscape or square photo → shown without distortion; crop is decided in the preview.
- Name with only emoji or special characters → accepted if 1 to 30 characters.
- Name that looks like a real full name → allowed; the user decides what to show (D1).
- Done twice (double tap on save) → one save, no duplicate upload.
- Deleting the account → name and photo are deleted with it (`account` AC-26).
- Inappropriate names or photos → no automatic filter; the terms apply; reporting comes in M3. Until then only invited testers use the app.

## Quality requirements
- Accessibility (WCAG 2.1 AA, BFSG):
  - **AC-A1** — The name field has a visible label, shows the length limit in text, and errors are text and announced.
  - **AC-A2** — "Take photo", "Choose from gallery" and "Replace photo" are labelled buttons; a screen reader says whether a photo is set.
  - **AC-A3** — The photo has the accessible name "Profilfoto von <display name>"; users are not asked to write alt text.
  - **AC-A4** — Touch targets at least 48; fully operable by keyboard / switch control; visible focus; usable at 200 % font; no meaning by colour alone.
  - An automated a11y check per screen (testing rule).
- Security / GDPR:
  - Full name is never shown (D1); no age or birth date (D20).
  - EXIF and GPS are removed on the server; photos are never logged and never returned outside the visibility rule.
  - Photo and name are deleted with the account.
  - The terms were accepted at sign-up before the photo is uploaded (D16).
- Performance: upload of a normal phone photo completes within a normal interaction time on mobile data; the user sees progress (exact budget in design).
- Language: German UI only.

## Priorities
| Item | Priority | Why |
|---|---|---|
| Display name (AC-1 to 4, 17) | Must | Swipe decision needs a name; D1 privacy |
| Mandatory photo from gallery (AC-5 to 8, 18, 19) | Must | Swipe decision needs a face (D23) |
| Photo from camera inside the flow (part of AC-5) | Should | Cut-first fallback: gallery only |
| Permission handling (AC-10 to 12) | Must | Store behaviour and dead-end avoidance |
| Metadata removal and delivery rule (AC-13 to 15) | Must | GDPR, privacy |
| Own profile screen (AC-16, 20) | Must | Completes the M1 demo |
| Discard without saving (AC-21) | Should | Convenience |
| What others see (AC-22) | Must | Data minimisation (D20, D24) |
| Accessibility criteria (AC-A1 to A4) | Must | BFSG, never optional |

## Out of scope
More than one photo, videos; bio, age, gender, height or other attributes; viewing other users' profiles (M2); reporting a profile (M3); automatic image filter or face check; user-written alt text; visibility settings beyond the visibility rule; photo editing beyond choosing and (if the preview shows it) cropping.

## Assumptions
Those of [discovery.md](discovery.md) apply. Added here:
1. Supported formats and size limit are set by the software-architect (architecture §4 gives the direction); the story requires only the visible behaviour (AC-14).
2. AC-9: unsaved entries on this step may be lost when the app is closed; only saved data is guaranteed (simplest behaviour).
3. AC-15 and AC-22 are tested at data level now (what the API returns) and with the real swipe views in M2.
4. A user with no camera and no gallery access cannot finish onboarding (AC-12); accepted, because the photo is mandatory (D23).

## Changelog
- 2026-12-11 — AC-20 reworded (product-ownership decision D15): no product limit for normal use; the technical abuse limit of 30 photo uploads per hour per user (GB-016 A3, GB-024 A9) is accepted and applies.
