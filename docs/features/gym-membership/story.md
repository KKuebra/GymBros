# Story: Gym membership (choose gym, Wellpass checkbox)

> Written by the product-owner under D15. Backlog item B-02, milestone M1. Depends on `account` and `gym-list`.
> Basis: [discovery.md](discovery.md), backlog D3, D19, D24. Preview: `preview/` (built in parallel by the ux-designer; reference only).
> The ticket cut is done by the software-architect in `design.md`.

## User story

**US-1** As a new user, I want to choose the gym where I train and say whether I use Wellpass, so that the app knows whom I see and to whom I am shown.

**US-2** As a user, I want to change my gym and Wellpass setting later, so that my profile stays right when I switch gyms or start or stop using Wellpass.

## Acceptance criteria

### Onboarding step (US-1)
- **AC-1** (Must) — Given I just verified my email, Then the first screen I see is the gym choice, with all gyms from the list shown with name and location label.
- **AC-2** (Must) — Given the gym choice, When I select a gym, Then exactly one gym is selected at a time, and I can see which one it is by more than colour.
- **AC-3** (Must) — Given no gym is selected, When I try to continue, Then I cannot, and I am told in text that a gym is required.
- **AC-4** (Must) — Given the Wellpass checkbox, Then it is unticked at first, and next to it a text explains: if ticked, I see people and posts of all gyms and am shown in all gyms, and this cannot be limited.
- **AC-5** (Must) — Given I selected a gym and (not) ticked Wellpass, When I continue, Then both choices are saved and I move on to the next onboarding step (levels).
- **AC-6** (Must) — Given my gym is not in the list, Then I see a hint that the list is curated by hand with a link to the contact page; there is no form to request a gym.
- **AC-7** (Must) — Given I leave before continuing and sign in again, Then I return to this step (see `account` AC-13) and my previous choice is shown if I had saved one.

### Change later (US-2)
- **AC-8** (Must) — Given I finished onboarding, When I open my own profile or settings, Then I can see my current gym and Wellpass status and open the change screen.
- **AC-9** (Must) — Given the change screen, When I choose another gym and save, Then my gym is the new one, and my profile shows the new gym name.
- **AC-10** (Must) — Given I tick or untick Wellpass and save, Then the setting is saved; after unticking I am shown only in my own gym again.
- **AC-11** (Must) — Given I change gym or Wellpass, Then the same explanation as in onboarding is visible, so I know the effect on who sees me.
- **AC-12** (Must) — Given I change either value several times in a row, Then there is no limit or waiting time.
- **AC-13** (Should) — Given I changed my mind, When I leave the change screen without saving, Then nothing changes.

### Visibility data (for M2, proven by tests now)
- **AC-14** (Must) — Given any user, Then exactly one gym and one Wellpass yes/no are stored for them, and both are available to the visibility rule of swipe and posts (M2, M4).
- **AC-15** (Must) — Given another user looks at my profile (M2), Then they can see my gym name but not my Wellpass status.
- **AC-16** (Must) — Given a user who is not signed in or not onboarded, Then my gym and Wellpass status are not available to them.

## Edge cases and errors
- Gym list cannot be loaded (no network, server error) → message with a retry; I cannot continue without a gym, my other data is untouched.
- Only one gym in the list or very long names → still readable; long names wrap, no text is cut off at 200 % font.
- Saving fails (offline) → I am told it was not saved; the previous values stay.
- Done twice (double tap on save) → one change, no error.
- Gym renamed in the list while I have it chosen → I stay a member and see the new name (`gym-list` AC-6).
- Existing matches and chats when I change gym or untick Wellpass → kept; only deck and feed change (to be confirmed in M2 design).

## Quality requirements
- Accessibility (WCAG 2.1 AA, BFSG):
  - **AC-A1** — The gym list is a single-choice group: a screen reader announces each gym with name, location, and selected or not selected.
  - **AC-A2** — The Wellpass checkbox announces its state and its explanation text as its description.
  - **AC-A3** — All rows and the checkbox are at least 48 touch target, fully operable by keyboard / switch control, visible focus, usable at 200 % font.
  - **AC-A4** — Selected state is visible by more than colour (icon or text), contrast per styleguide.
  - **AC-A5** — An error (no gym chosen, not saved) is text and announced.
  - An automated a11y check per screen (testing rule).
- Security / GDPR:
  - The gym and Wellpass status are personal data; shown only to users allowed by the visibility rule, never publicly.
  - Gym and Wellpass can only be changed by the signed-in owner of the profile.
- The word "Wellpass" is used as text only, no logo (backlog).
- Language: German UI only.

## Priorities
| Item | Priority | Why |
|---|---|---|
| Choose gym in onboarding (AC-1 to 3, 5, 7) | Must | Scope of everything a user sees |
| Wellpass checkbox with explanation (AC-4, 5) | Must | D3; the informed choice is the legal and product guard |
| Missing-gym hint (AC-6) | Must | Dead end otherwise |
| Change gym and Wellpass later (AC-8 to 12) | Should in cut order, Must by default | D24; workaround is the support contact |
| Discard without saving (AC-13) | Should | Convenience |
| Stored data and visibility inputs (AC-14 to 16) | Must | M2 depends on it |
| Accessibility criteria (AC-A1 to A5) | Must | BFSG, never optional |

Note for the cut order: if time runs short, change-later (AC-8 to 12) goes first; then the Wellpass checkbox only together with the backlog cut "Wellpass cross-gym visibility".

## Out of scope
Proof of gym or Wellpass membership; several gyms per user; Wellpass opt-out of cross-gym visibility; showing Wellpass status to others; requesting a missing gym in the app; location, distance, "near me"; the visibility rule itself (M2).

## Assumptions
Those of [discovery.md](discovery.md) apply. Added here:
1. AC-8 to 12 are Must for the release but listed as the first cut item if time runs short (discovery cut list).
2. Whether a gym change needs an extra confirmation is left to the ux-designer; the story requires only that the effect is visible (AC-11).
3. Where "change" lives (profile or settings) is decided in the preview; the story requires only that it is reachable from one of them (AC-8).
4. AC-15 is tested in M2 when other users' profiles exist; until then the test covers that the API data model keeps the two values separate and the Wellpass status is not part of any response about other users.
