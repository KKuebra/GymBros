# Story: Account (sign-up, sign-in, 18+ gate, terms, deletion)

> Written by the product-owner under D15 (no Kübra gate). Backlog item B-01, milestone M1.
> Basis: [discovery.md](discovery.md), backlog D7, D16, D19, D20, D21. Preview: `preview/` (built in parallel by the ux-designer; reference only).
> The ticket cut is done by the software-architect in `design.md`.

## User story

**US-1** As an adult member of a start gym, I want to create an account with email and password, confirm my email and accept the rules, so that I can use GymBros and be sure that only adults who accepted the rules are in it.

**US-2** As a registered user, I want to sign in and out and to reset a forgotten password, so that I get back into my account without asking anyone.

**US-3** As a user, I want to delete my account and my data inside the app, so that I stay in control of my personal data.

**US-4** As a user, I want to open the privacy policy, terms of use, imprint and contact from the settings, so that I can read the rules and reach the team at any time.

## Acceptance criteria

### Sign-up and 18+ gate (US-1)
- **AC-1** (Must) — Given I am not signed in, When I enter a valid email, a valid password, a birth date that makes me 18 or older, and tick the acceptance, Then I am asked for the code from the mail I received and I do not yet get access to the app.
- **AC-2** (Must) — Given I enter a birth date that makes me younger than 18, When I submit, Then I see a neutral message that GymBros is for adults only, no account is created, and nothing I typed is stored.
- **AC-3** (Must) — Given the acceptance box is not ticked, When I submit, Then I cannot continue and I am told in text that the acceptance is required. The box is never pre-ticked.
- **AC-4** (Must) — Given the sign-up screen, Then the acceptance text has working links to the terms of use (incl. community rules) and to the privacy policy.
- **AC-5** (Must) — Given I enter an invalid email, a password shorter than 8 characters, a very common password or an impossible birth date, When I submit, Then I see which field is wrong and why, in text next to that field, and my other entries are kept.
- **AC-6** (Must) — Given an account with my email already exists, When I sign up with that email, Then I see exactly the same "check your mails" screen as a new user, and the owner of the existing account receives a mail instead. The app never says that the email is taken.
- **AC-7** (Must) — Given I sign up, Then the 18+ result, the acceptance and its time and text version are recorded, and my birth date is not kept.

### Email verification (US-1)
- **AC-8** (Must) — Given I received a code, When I enter the correct code in time, Then my email is verified, I am signed in and continue at the first onboarding step (gym, see `gym-membership`).
- **AC-9** (Must) — Given I enter a wrong code, When I submit, Then I see a clear message and can try again; after 5 wrong tries the code no longer works and I am told to request a new one.
- **AC-10** (Must) — Given my code expired (15 minutes) or I did not get it, When I ask for a new code, Then a new code is sent, the old one stops working, and I see confirmation. Asking too often shows a message to wait, not an error screen.
- **AC-11** (Must) — Given my email is not verified, When I try to sign in, Then I cannot get into the app and I am offered to enter or request a code.
- **AC-12** (Should) — Given an account stays unverified for 7 days, Then it disappears and the email can be used again for a new sign-up.

### Onboarding continuation (US-1)
- **AC-13** (Must) — Given I left onboarding before finishing (gym, levels, name and photo), When I sign in again, Then I land on the first unfinished step and cannot reach the rest of the app before all steps are done.

### Sign-in and sign-out (US-2)
- **AC-14** (Must) — Given a verified account, When I enter my email and password, Then I am signed in.
- **AC-15** (Must) — Given wrong email or wrong password, When I submit, Then I see the same message in both cases, without telling which one was wrong.
- **AC-16** (Must) — Given I am signed in and close and reopen the app, Then I am still signed in.
- **AC-17** (Must) — Given I am signed in, When I sign out, Then I am back at the sign-in screen and cannot get back into my account without signing in again.
- **AC-18** (Must) — Given too many failed attempts in a short time, Then I see a message to try again later.

### Forgot password (US-2)
- **AC-19** (Must) — Given I tap "forgot password" and enter my email, Then I always see the same "check your mails" screen, whether or not an account exists.
- **AC-20** (Must) — Given I have a valid reset code, When I enter it with a new valid password, Then my password is changed, all my other sessions are signed out, and I get a mail that my password was changed.
- **AC-21** (Must) — Given a wrong or expired reset code, Then I see a clear message and can request a new code.
- **AC-22** (Should) — Given I am signed in, When I enter my current and a new password in settings, Then the password changes, I get the notice mail, and my other sessions are signed out. A wrong current password is refused with a message.

### Deletion (US-3)
- **AC-23** (Must) — Given I am signed in, Then I find "delete account" in settings without searching through other screens.
- **AC-24** (Must) — Given I start deletion, Then I see in text what will be deleted and that it cannot be undone, and I must enter my current password to continue.
- **AC-25** (Must) — Given a wrong password, Then nothing is deleted and I see a message.
- **AC-26** (Must) — Given the right password, When I confirm, Then my account, profile data and photo are deleted immediately, I am signed out, and I cannot sign in with these credentials any more. A new sign-up with the same email is possible.
- **AC-27** (Must) — Given I delete my account, Then other users who had contact with me see "deleted user" instead of my name and photo (relevant from M2).

### Settings links (US-4)
- **AC-28** (Must) — Given I am signed in, When I open settings, Then I can open the privacy policy, terms of use, imprint and contact; each opens the published page.

## Edge cases and errors
- No network during any step → clear message that I am offline, my entries stay, I can retry; nothing is half-created.
- Code entry: pasting the code or using the mail app's code suggestion works; the code field is not limited by a time pressure I cannot extend (a new code can always be requested).
- Very long email or password (over 128 characters) → refused with a message, not a crash.
- Birth date: future date, impossible date (31 February) → field error. Exactly 18 today counts as 18+.
- Sign-up submitted twice (double tap, slow network) → one account, one code mail.
- Password manager and paste into password fields work; password can be shown on request.
- Deletion interrupted by network loss → I am told whether it happened; I can retry.
- Signed out on another device after reset or password change → I see the sign-in screen, not an error.
- Mail is slow or in spam → the screen tells me to check the spam folder and offers a new code.

## Quality requirements
- Accessibility (WCAG 2.1 AA, BFSG):
  - **AC-A1** — Every field has a visible label (no placeholder-only), errors are text next to the field and announced by VoiceOver and TalkBack, not by colour alone.
  - **AC-A2** — All flows work with screen reader, keyboard / switch control and 200 % font size without cut-off text; touch targets at least 48; visible focus; contrast per styleguide.
  - **AC-A3** — Code entry accepts paste and autofill; the password field has a "show password" control with a text name.
  - **AC-A4** — Each screen has a title for screen readers; focus moves to the first error or the new screen's title on change.
  - An automated a11y check per screen (testing rule).
- Security / GDPR:
  - Only email, password hash and the acceptance and 18+ records are stored; no birth date. No optional consents.
  - No message tells whether an email has an account (AC-6, AC-15, AC-19).
  - Never log or return email, password, hash, codes or tokens.
  - Deletion removes the personal data, not just hides it (AC-26).
- Performance: sign-in and sign-up respond within a normal interaction time on mobile data (exact budget in design).
- Language: German UI only.

## Priorities
| Item | Priority | Why |
|---|---|---|
| Sign-up, 18+ gate, terms acceptance (AC-1 to 7) | Must | Entry point; age gate and terms are concept, legal and store requirements |
| Email verification (AC-8 to 11, 13) | Must | Reset and notices depend on a real email |
| Unverified accounts expire (AC-12) | Should | Hygiene; the rest works without it |
| Sign-in, sign-out (AC-14 to 18) | Must | Basic use |
| Forgot password (AC-19 to 21) | Must | D21; without it locked-out users are lost |
| Change password signed in (AC-22) | Should | D21; workaround is "forgot password" (first to cut) |
| In-app deletion (AC-23 to 27) | Must | GDPR, Apple and Google |
| Settings links (AC-28) | Must | Legal and store requirement |
| Accessibility criteria (AC-A1 to A4) | Must | BFSG, never optional |

## Out of scope
Social logins; change of email address; multi-factor authentication; breached-password check; in-app data export; deletion request web page (B-17); re-acceptance of changed terms; admin screens; showing age or birth date; device and session management screens; Wellpass, gym, level, photo and name entry (other features).

## Assumptions
Those of [discovery.md](discovery.md) apply. Added here:
1. Code and rate-limit values (6 digits, 15 minutes, 5 tries, 7 days, 8 to 128 characters) are taken from architecture §4; the story only requires the visible behaviour.
2. AC-27 can only be tested once chat exists (M2); until then the test covers that the data is gone.
3. The legal pages (B-15) exist as URLs; until live, links may point to placeholders in developer builds only (discovery assumption 8).
4. The privacy policy and terms texts are drafted by the team; Kübra reviews them in the PR (D16).
