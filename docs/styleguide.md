# Styleguide — GymBros

Status: **APPROVED v1.1 (2026-12-09), approved by Kübra** (decisions in section 9; v1.1 adds the
layout reference in section 11, sections 1 to 10 unchanged).
Owner: ux-designer. Scope: React Native / Expo app for iOS and Android, German UI.
Tokens live in `apps/mobile/src/shared/theme` and in the `:root` variables of every feature
preview; this file is the contract. A new value means a new token here first.

Product name: **GymBros**. Claim: **"Never train alone"** (brand line, English; where it is shown as
text it is a foreign-language phrase and needs the language marked, `accessibilityLanguage="en"` on iOS).

## 0. Open status of the inputs

- **Logo seen (v0.3):** `apps/Logo.jpeg` (project root `/apps/Logo.jpeg`). The frontend developer
  moves it to `apps/mobile/assets/` later; update the path here then. The yellow and the typography
  were compared against it by eye (see sections 1 and 6). **Rule (2026-12-11): the logo always
  includes the two swoosh arcs; the tagline is optional** (section 8).
- Brand colours are Kübra's: black, white, yellow. Black and white are exact. Yellow is
  **provisional, read off the logo by eye** (nobody has the hex value and no pixel was sampled).
  All contrast values were **calculated by hand** with the WCAG 2.1 relative
  luminance formula, not measured with a tool. They must be re-checked with a tool once one can run.

## 1. Brand palette (raw values, never used directly in components)

| Name | Hex | Status |
|---|---|---|
| brand.black | `#000000` | Kübra |
| brand.white | `#FFFFFF` | Kübra |
| brand.yellow | `#FFE600` | **approved by Kübra (2026-12-09), stays provisional until she gives an exact value** (read off the logo by eye, not sampled) |

Relative luminance: black 0, white 1, yellow 0.7785 (R 1.0, G 0.7913, B 0). If Kübra changes the
yellow, every ratio in section 3 that contains yellow must be recalculated; the rule in section 4 stays.

Logo check (v0.3): the logo yellow is a pure, slightly greenish lemon yellow with no orange cast, the
same hue family as `#FFE600`. `#FFE600` is kept. The logo may be a touch lighter (somewhere up to
about `#FFF000`); that would raise every yellow-on-black ratio (16.57 up to about 17.7) and keep
black-on-yellow above 16, so **no pass/fail result in section 3 can change within that range**. The
only forbidden pairs (yellow on white, white on yellow) stay at about 1.2 to 1.3. An exact value only
matters for visual match, not for accessibility.

## 2. Semantic tokens (dark theme, the only theme in the MVP)

Components use only these names. Hex values are in the theme file once, nowhere else.

| Token | Value | Use |
|---|---|---|
| `color.bg.default` | `#000000` | screen background |
| `color.surface.default` | `#121212` | cards, list rows, sheets, input fields |
| `color.surface.raised` | `#1E1E1E` | pressed rows, dialogs, tab bar, chat bubbles of others |
| `color.text.primary` | `#FFFFFF` | all main text, headings |
| `color.text.secondary` | `#B3B3B3` | hints, captions, timestamps, placeholder text (never the only label) |
| `color.text.onAccent` | `#000000` | text and icons on yellow fills |
| `color.accent` | `#FFE600` | primary action fill, selected state fill, accent text/icons on dark |
| `color.accent.pressed` | `#E6CF00` | pressed primary action (plus a visible change of shape, see 5) |
| `color.focus` | `#FFE600` | focus ring, 3 px, 2 px offset (gap shows the surface) |
| `color.border.control` | `#6B6B6B` | outline of input fields, checkboxes, unselected chips (identifies a control) |
| `color.border.strong` | `#FFFFFF` | outline of secondary buttons |
| `color.border.decorative` | `#2E2E2E` | dividers between list rows; carries no meaning, so no contrast requirement |
| `color.text.disabled` | `#6B6B6B` | disabled controls; exempt from contrast, still recognisable (section 5) |
| `color.status.error` | `#FF6B6B` | error text and icon, destructive action fill |
| `color.status.success` | `#4ADE80` | success text and icon |
| `color.status.warning` | `#FF9F1C` | warning text and icon (orange, deliberately not yellow) |

No `status.info` in the MVP. Add it when a screen needs it.

## 3. Contrast pairs (WCAG 2.1: text 4.5:1, large text 3:1, UI components 3:1)

Calculated by hand, rounded to two decimals. "Pass" is against the threshold named in the column.

| Foreground on background | Ratio | Threshold | Result |
|---|---|---|---|
| text.primary `#FFFFFF` on bg.default `#000000` | 21.00 | 4.5 | pass |
| text.primary on surface.default `#121212` | 18.73 | 4.5 | pass |
| text.primary on surface.raised `#1E1E1E` | 16.67 | 4.5 | pass |
| text.secondary `#B3B3B3` on bg.default | 10.01 | 4.5 | pass |
| text.secondary on surface.default | 8.93 | 4.5 | pass |
| text.secondary on surface.raised | 7.95 | 4.5 | pass |
| accent `#FFE600` on bg.default | 16.57 | 4.5 | pass |
| accent on surface.default | 14.78 | 4.5 | pass |
| accent on surface.raised | 13.15 | 4.5 | pass |
| text.onAccent `#000000` on accent `#FFE600` | 16.57 | 4.5 | pass |
| text.onAccent on accent.pressed `#E6CF00` | 13.29 | 4.5 | pass |
| focus `#FFE600` on bg.default / surface.default / surface.raised | 16.57 / 14.78 / 13.15 | 3 | pass |
| border.control `#6B6B6B` on bg.default | 3.94 | 3 | pass |
| border.control on surface.default | 3.51 | 3 | pass |
| border.control on surface.raised | 3.12 | 3 | pass (thin margin, do not darken) |
| border.strong `#FFFFFF` on bg.default | 21.00 | 3 | pass |
| status.error `#FF6B6B` on bg.default | 7.56 | 4.5 | pass |
| status.error on surface.default | 6.75 | 4.5 | pass |
| status.error on surface.raised | 6.01 | 4.5 | pass |
| text.onAccent `#000000` on status.error fill (destructive button) | 7.56 | 4.5 | pass |
| status.success `#4ADE80` on bg.default | 12.05 | 4.5 | pass |
| status.success on surface.default | 10.75 | 4.5 | pass |
| status.success on surface.raised | 9.57 | 4.5 | pass |
| status.warning `#FF9F1C` on bg.default | 10.23 | 4.5 | pass |
| status.warning on surface.default | 9.13 | 4.5 | pass |
| status.warning on surface.raised | 8.12 | 4.5 | pass |
| **Forbidden:** accent `#FFE600` on `#FFFFFF` | **1.27** | 3 | **fail** |
| **Forbidden:** `#FFFFFF` text on accent `#FFE600` | **1.27** | 4.5 | **fail** |
| `color.border.decorative`, `color.text.disabled` | – | – | exempt (decorative / disabled), see 5 |

Not allowed as a pair: any text on a photo without a backing panel (rule 6 in section 4).

## 4. Rule for yellow (approved by Kübra, 2026-12-09)

Yellow on white is 1.27:1 and fails everywhere. The rule makes this impossible by design.

1. **Dark theme only in the MVP.** Yellow appears only on black or near-black.
2. **Allowed uses of yellow:** (a) as a fill with black text or black icon (primary button, selected
   chip, badge, active tab indicator); (b) as text, icon or line on `bg.default`, `surface.default`
   or `surface.raised` (13:1 and better); (c) as the focus ring.
3. **Forbidden:** yellow on white or any light surface, white text on yellow, yellow text on a
   yellow tint, yellow on a photo.
4. **One yellow action per screen.** Yellow means "the thing to do next" or "selected". It is
   scarce on purpose; secondary actions are outlined in `border.strong`, tertiary actions are text.
5. **Yellow never carries a status.** Warning is orange and always comes with an icon and text, so
   warning and brand accent are told apart by more than hue. Selected state is yellow fill plus a
   check icon and `accessibilityState.selected`, never colour alone.
6. **Text over photos** (swipe card name, post caption) always sits on a solid `surface.raised`
   panel or a black scrim of at least 80 %, never directly on the photo. To be checked in the
   preview with a bright photo.

**Light theme: no theme in the MVP (approved by Kübra, 2026-12-09; light theme planned after launch).**
Reasons: the brand is black-on-yellow; a light theme needs a second, tested colour set; every ticket
already needs VoiceOver, TalkBack, 200 % font size and contrast checks, and a second theme doubles
that. Honest trade-off: a dark-only app ignores the OS light setting, and some users with visual
impairments read light backgrounds better. WCAG 2.1 AA does not require a theme choice, but this is
recorded as a known limitation in `docs/accessibility.md` and a light theme is planned after launch.
When it comes, yellow stays a fill with black text and never text, line or icon on white; any
accent text on light surfaces uses black with a yellow marker or underline. Expo setting for the MVP:
`userInterfaceStyle: "dark"`, light status bar content.

## 5. States (never by colour alone)

| State | Rule |
|---|---|
| Pressed | `accent.pressed` plus the control sinks 1 px / shrinks to 98 % (shape change, not only colour); respects reduce motion |
| Focused | 3 px `color.focus` ring, 2 px offset; also used for external keyboard and switch access |
| Selected | yellow fill, check icon, `accessibilityState.selected` |
| Disabled | `text.disabled`, no fill, dashed 1.5 px `border.control`, `accessibilityState.disabled`; the reason is shown as text where the user needs to know it |
| Error | `status.error` text plus error icon plus message linked to the field; field border becomes 2 px |
| Success | `status.success` text plus check icon plus text; announced with `announceForAccessibility` |
| Warning | `status.warning` text plus warning icon plus text |
| Loading | skeleton on `surface.default`; busy state via `accessibilityState.busy`; no spinner alone for longer than 1 s |

## 6. Typography (direction)

- **Body and UI text: system font** (SF Pro on iOS, Roboto on Android), no custom font. Regular and
  semibold, bold for emphasis.
- **Scale:** 14 (caption, smallest size for information) · 16 (body, never smaller) · 20 · 24 · 32.
  Line height about 1.5 for body, 1.2 to 1.3 for headings. The 12 px size from the generic scale is not used.
- **Scaling:** all sizes scale with the system font size; `allowFontScaling` is never disabled and
  `maxFontSizeMultiplier` is never set below 2.0, so 200 % works. Layouts grow (wrapping, no fixed heights).
- **Display font for headings only (decided: no custom font, approved by Kübra, 2026-12-09):** a heavy, italic display face
  matching the wordmark, limited to the screen title (24 and up) and never for body, buttons,
  inputs or numbers that must be read quickly. Headings stay real text with `accessibilityRole="header"`,
  never an image.
  - **MVP recommendation: no custom font (confirmed against the logo, v0.3).** The wordmark is a
    heavy, forward-slanted, wide sans with squared corners, set in capitals. The system font at
    weight 800 and `fontStyle: "italic"` matches weight and slant; it is rounder and narrower than the
    logo, which is accepted. This needs no dependency, no licence and no bundle size.
  - **Capitals:** the logo uses capitals, the app does not by default. Screen titles stay in normal
    case (German compound nouns in capitals are hard to read and screen readers may spell them).
    Capitals only for single short brand words (for example "GYM", tab labels are not affected).
    Never `textTransform` on text that carries information; write the capitals in the string.
  - **Colour in titles:** titles are white. A yellow word in a title (like "BROS") is allowed once per
    screen and only on black or near-black, per section 4.
  - If Kübra wants the exact wordmark face later: the font needs a licence that allows embedding in
    an app (for example SIL Open Font License), German glyphs (ä, ö, ü, ß), and an italic heavy
    weight; loading it needs `expo-font`, which counts as a new library and needs her approval.
    I have not verified any licence yet; candidates are proposed only after Kübra names or shares
    the font of her logo.

## 7. Spacing, shape, motion

| Token | Values |
|---|---|
| `space.1…8` | 4, 8, 12, 16, 24, 32, 48, 64 (4-pt base); screen padding 16 |
| `radius.s / m / l / pill` | 8 / 12 / 20 / 999 |
| `size.touch.min` | 48 (dp/pt) for every interactive element, a 44 pt minimum on iOS is covered; `hitSlop` only enlarges |
| `elevation` | no shadows on dark; depth through `bg.default` → `surface.default` → `surface.raised` |
| `motion.duration.short / medium` | 150 ms / 250 ms, ease-out; with reduce motion on, replace by instant change or fade |
| Icons | one family, 24 px, always with a text label or an accessible name |

## 8. Logo, app icon and splash (decision by Kübra)

**Kübra's decision: no new logo and no separate brand mark.** Her existing logo (black background,
"GYM" white, "BROS" yellow, claim "NEVER TRAIN ALONE", yellow swooshes) is used **unchanged**:

- **App icon:** the logo, centred on a square black background. Not redrawn, recoloured or cropped.
- **Splash / start screen:** the same logo on black.
- **Known limit, accepted by Kübra:** at icon size the claim "NEVER TRAIN ALONE" is not legible. She
  knows this and decided this way. Nobody shortens, enlarges or removes the claim to fix it.
- **Technical notes for the build:** keep the logo inside the central 66 % so Android's adaptive mask
  does not cut it; the background layer is solid `#000000`. Store assets (App Store 1024 px without
  alpha, Android adaptive foreground/background, splash) are cut from her file by the implementing
  ticket; they are not designed here.
- **Logo in the UI (Kübra, 2026-12-11):** the logo **always includes the two yellow swoosh arcs**
  (one above-right, one below-left, together an orbit around the wordmark); a wordmark without the
  arcs is not the logo. The tagline "NEVER TRAIN ALONE" is **optional** and may be left out where
  space is short (screen headers, previews). Inside the previews the logo is an inline SVG redrawn
  from `apps/Logo.jpeg` (system font stands in for the wordmark face); the app uses the original
  file (cut by the implementing ticket), never this SVG. Minimum height in a screen header: 48.
- **Accessibility:** the logo is an image with the accessible name "GymBros"; where it sits next to
  the product name as text it is decorative and hidden from screen readers. The claim as text
  (outside the image) is marked as English.
- **Logo file:** `apps/Logo.jpeg` (relative to the project root, 1536 x 1024 px, JPEG, black
  background). It stays there for now; the frontend developer moves it to `apps/mobile/assets/`
  and updates this path. A JPEG has no alpha channel, so the black is part of the image: this suits
  the icon and the splash (both solid black) but means the logo cannot sit on any other surface.
  The 3:2 landscape format must be placed centred on a square for the icon, never stretched or cropped.

## 9. Decisions (approved by Kübra, 2026-12-09)

No open points remain.

1. Yellow `#FFE600` approved. It stays provisional until she gives an exact value; then recalculate
   the ratios in section 3 that contain yellow.
2. Dark theme only in the MVP; a light theme comes after launch.
3. Rule for yellow in section 4 approved, including "one yellow action per screen" and "warning is orange".
4. System font instead of a custom font file; system font weight 800 italic for titles.
5. Her logo `apps/Logo.jpeg` is used unchanged as app icon and splash (section 8); the claim is not
   legible at icon size, accepted.

## 10. Component inventory

No shared components yet (`apps/mobile/src/shared/ui` is not built). Atoms, molecules and organisms
are listed here by the feature previews as they appear, one line each with level and status.

Built in the previews of `account` and `gym-membership` (2026-12-11; mapped to the GB-008 form kit, not yet code):

| Level | Component | Status |
|---|---|---|
| atom | Button (primary, secondary, destructive), TextLink (in-app, external with icon) | GB-008, built in preview |
| molecule | TextField, PasswordField, CheckboxField, ChoiceGroup, FormError | GB-008, built in preview |
| molecule | StepHeader ("Schritt x von y" plus bar, D19) | **new**, proposed for GB-008 |
| molecule | ListRow (settings row with chevron or external icon, danger variant) | **new**, feature level until a second feature needs it |
| molecule | CodeField, BirthDateField, TermsAcceptance | feature level (`account`) |
| organism | StateView (loading skeleton, error, empty), MissingGymHint, UnderageNotice | StateView GB-008; the other two feature level |
| template | FormScreen | GB-008, built in preview |

## 11. Layout reference (Kübra's draft)

Kübra's clickable draft "Jim Bro" is the reference for **layout, components and interaction
patterns only** (decided 2026-12-09).

- **Local file (use this):** `docs/shared/reference/jim-bro.html`, one self-contained HTML file,
  unchanged export. Open it in a browser; "Ohne Anmeldung ansehen" skips sign-up. It loads Google
  Fonts from the network; the local file is for looking only and is never copied into a preview
  or into the app.
- **Origin:** https://claude.ai/artifact/Li1MLEEmEHkoQx3Vs39ZMf
- **Personal data check (2026-12-10):** no photos, API keys, phone numbers or real emails. Seed
  profiles use first names only (Lena, Deniz, Sophie, Marco, ...), one demo profile uses Kübra's
  first name and age, and real gym brand names appear (Fitness First, McFit, John Reed, Urban Gym).
  Decided by Kübra (2026-12-10): this demo data is sample data and may stay in the repo unchanged
  (the repo is private). The rule stays: prototype content is not copied into previews, tests or
  fixtures; use our own fictional data.

**Not taken from the draft:** colours, fonts and product name (sections 1 to 8 apply), and any
feature or rule. Scope comes only from `docs/backlog.md` (D1 to D7). The draft shows things that are
out of scope or decided differently (match score and ranking, quiz questions, photo proof of
membership, one photo per day with a locked feed, reactions, gender filter, no profile photo);
none of these is built because it appears in the draft.

### Patterns taken over

| Pattern | Level | Taken from the draft | Adapted to this styleguide |
|---|---|---|---|
| Bottom tab bar | organism | 4 tabs, icon plus text label, active tab with a filled pill behind the icon, count badge on a tab | Pill `accent` with `text.onAccent` icon (section 4, 2a); bar on `surface.raised`; badge as a fill with a number, never a dot alone; each tab ≥ 48 |
| Screen header | molecule | Large title on the left, context (gym name) small on the right, truncated | Title in the display style of section 6; context in `text.secondary` |
| Swipe card stack | organism | One card on top, the next one slightly scaled behind it; photo area at the top with name and age, info area below with pills and bio | No shadow, depth via `surface.default` / `surface.raised` (section 7); name on a scrim of at least 80 % or a solid panel (section 4, rule 6); `radius.l` |
| Like / skip buttons under the stack | molecule | Two round buttons, like larger than skip; the swipe gesture is optional, the buttons do the same thing | Like = the one yellow action of the screen (fill `accent`, black icon); skip outlined in `border.strong`, not red (red is reserved for errors); accessible names "&lt;name&gt; liken" / "&lt;name&gt; überspringen" |
| Swipe feedback while dragging | atom | "LIKE" / "NOPE" stamp fades in with the drag | Always text, never colour alone; on a scrim, never directly on the photo; no movement with reduce motion (section 7) |
| Empty state | molecule | Icon, short heading, one sentence, optional outlined action, centred | Text in `text.primary` / `text.secondary`; at most one action |
| Match dialog | organism | Modal over a dark scrim: heading, avatar, one sentence, primary "Nachricht schreiben", text button "Weiter swipen" | Heading may be yellow text on the surface (section 4, 2b); focus moves into the dialog and back on close |
| Matches list | molecule | Row with round avatar, name, last message on one line with ellipsis, divider | Divider `border.decorative`; whole row is one button, ≥ 48 high |
| Chat | organism | Header with back button, avatar and name; bubbles left (other) and right (own) with one flat corner; input with a round send button at the bottom | Other: `surface.raised` (section 2). Own (decided by Kübra, 2026-12-09): `surface.default` with a `border.control` outline instead of the draft's yellow fill, because the send button is the one yellow action; own and other bubbles are told apart by side and corner shape, not colour; screen reader reads "Du:" / "&lt;name&gt;:" before each message |
| Single and multi choice rows | molecule | Full-width rows with title, optional subtitle and a radio or checkbox mark on the right | Selected = yellow fill of the mark plus check icon plus `accessibilityState` (section 5); row ≥ 48 |
| Chips | atom | Rounded toggle chips in a wrapping row | ≥ 48 high (the draft uses 38); `radius.pill`; selected as in section 5 |
| Step header in forms | molecule | Back button, "Schritt x von y", thin progress bar, primary button pinned at the bottom | Progress also as text, not only as the bar; button disabled state as in section 5 |
| Post card | organism | Header with avatar, name, time; photo in 4:5; optional label on the photo; caption below | Label on the photo on a scrim of at least 80 % (section 4, rule 6); caption as real text below the photo |
| Profile screen | organism | Large avatar centred, name, a box with label/value rows, actions stacked at the bottom | Labels `text.secondary`; destructive action in `status.error` with text, plus confirmation |

### Further patterns in the draft (layout only)

| Pattern | Level | What the draft does | Adapted to this styleguide |
|---|---|---|---|
| Navigation model | template | Tab bar for the 4 top-level areas; full-screen stack views (chat, sign-up steps, verification) hide the tab bar and have a back button | Same model; back button ≥ 48 with name "Zurück"; focus moves to the screen title after each navigation |
| Welcome screen | template | Large headline, short text, primary button, text button below | One yellow button; headline in the display style (section 6) |
| Form screen | template | Title, labelled fields, inline error text under the field, primary button, switch link ("Neu hier?") | Visible label above the field; error text linked with `aria-describedby`, with icon and text; input kept |
| Password field with show/hide | molecule | Text button "Zeigen" inside the field, `aria-pressed` | Keep: visible text, ≥ 48 wide, state in the name |
| Status notice | molecule | Box with icon, bold lead word and sentence ("Status: ausstehend", "Abgelehnt: ...") | Icon plus text always; `role="status"` for info, `role="alert"` for errors; colours from `status.*` |
| Photo upload box | molecule | Camera button as a label for a file input, preview, replace action | Native picker; preview with alt text; "Anderes Foto" as outlined action |
| Two-step confirm for rejecting | pattern | First tap reveals a reason field and changes the button to "Ablehnung bestätigen" | Fine for destructive actions; focus moves to the new field |
| Composer with chips | organism | Photo preview, chips for workout type, optional caption, "Posten" disabled until a type is chosen | Disabled state shows why (hint text), section 5 |
| Post gate (blurred feed with message) | organism | Feed blurred and `inert` until the user posts | Layout only; the rule itself is out of scope (D1 to D7) |
| Reaction buttons | atom | Emoji plus count, `aria-pressed`, label "emoji + number" | Needs a text name ("Stark, 3"); the emoji alone is not a name; reactions themselves are out of scope |
| Round avatar with initial | atom | Coloured circle with the first letter | Colours from the tokens, not the draft's six accent colours; initial is decorative, name is next to it |
| Count tile ("Leute heute") | molecule | Large number, short label, small avatar row | Number plus text; avatar row hidden from assistive tech |
| Live region for results | pattern | Hidden `aria-live` element announces "Verifiziert. Foto gelöscht." | Keep; also show the message visibly (toast, ≥ 5 s) |
| Progress bar in a form | atom | Thin bar under the step header | Also "Schritt x von y" as text |

### Accessibility conflicts in the draft (do not copy)

| Draft behaviour | WCAG | Accessible alternative |
|---|---|---|
| Card stack decided by swiping (drag with a threshold); the buttons exist | 2.5.1 | Keep the two buttons as the primary path, swipe optional; both have the same result and a spoken name; no result only by gesture |
| Match overlay, flying card and stamps animate | 2.3.3 / reduce motion | Draft respects `prefers-reduced-motion`; keep: no movement, instant change |
| Stamps "LIKE" / "NOPE" and the like button identified by colour (green, red, volt) | 1.4.1 | Text or icon in every case; skip is not red; like = yellow fill plus icon plus name |
| Muted text `#A3A8B3` on `#1A1C21` and white text on coloured gradients (varying contrast) | 1.4.3 | Only token pairs from section 3; text on photos on a scrim of at least 80 % |
| Photo area carries name and age over a gradient | 1.4.3 | Solid or scrim panel behind the name |
| Chips 38 px high; some ghost buttons 44 px | 2.5.8, team default | ≥ 48 for every control |
| Reaction buttons labelled only with emoji and number | 1.1.1, 2.5.3 | Visible or accessible text name |
| Selected state of chips and rows only by border colour | 1.4.1 | Check icon plus `aria-pressed` / `accessibilityState` (section 5) |
| Card is an `article` with one long `aria-label` including bio | 1.3.1 | Real heading for the name, text for the bio, buttons in reading order; no hidden content in one label |
| Blurred feed hidden with `aria-hidden` and `inert`, without an explanation for the focus order | 1.3.1, 2.4.3 | The explanatory message is real text and reachable; the action leads to the composer |
| Input focus shown only by border colour (`outline: none` on text fields) | 2.4.7, 1.4.11 | Focus ring ≥ 3:1 from `focus` token, 2 px offset, on every control |
| Chat replies re-render the whole screen (input value and focus restored by script) | 4.1.3 | Append the message only; announce through `role="log"`; keep focus untouched |
| Account deletion and log-out are ghost text buttons next to each other | 3.3.4 | Separate, confirm with the consequence named (section 11 table, profile row) |

### Rules for using the reference

- Measurements in the draft (radii 14 to 28, chips 38 px, shadows) are not taken over; tokens from
  section 7 apply.
- A pattern goes into section 10 (component inventory) only once a feature preview has built it.
- If a feature preview needs a pattern that differs from this table, the ux-designer records it in
  the feature's `preview-notes.md` and changes this section with Kübra's approval.

## Changelog

- 2026-12-09 v0.1: colour tokens, contrast pairs, yellow rule, typography direction, icon draft.
- 2026-12-09 v0.2: icon draft removed; section 8 now records Kübra's decision (own logo unchanged as
  icon and splash). Yellow and typography still unchecked against the logo (file not found).
- 2026-12-09 v0.3: logo seen (`apps/logo.jpeg`). Yellow `#FFE600` kept (matches by eye; no contrast
  value changes, range check added). Typography confirmed: system font, weight 800, italic, no custom
  font; rules for capitals and yellow words in titles added. Logo path recorded in sections 0 and 8.
- 2026-12-09 v1.0: approved by Kübra. All open points from section 9 moved to decisions: yellow
  `#FFE600` (provisional until an exact value), dark theme only in the MVP, yellow rule, system font,
  logo unchanged as app icon and splash. Status markers in sections 1, 4 and 6 updated.
- 2026-12-09 v1.1: approved by Kübra. Section 11 added, layout reference to Kübra's draft "Jim Bro":
  layout, components and interaction patterns only; colours, fonts, name and scope unchanged.
  Own chat bubbles: `surface.default` with `border.control` outline (Kübra's decision), not yellow.
- 2026-12-09 v1.1 (fix): logo path corrected to `apps/Logo.jpeg` (capital L, as the file is named;
  matters on case-sensitive file systems such as Linux and Docker). No content change.
- 2026-12-10 v1.2: section 11 now points to the local file `docs/shared/reference/jim-bro.html` (claude.ai link kept as origin), records the personal data check, and adds further layout patterns and a list of accessibility conflicts in the draft with accessible alternatives. No token or colour change. Approved 2026-12-10 under backlog decision D15 (team decides Stage A; Kübra only merges PRs). Only section 11 changed; personal data question decided (demo data may stay, see section 11).
- 2026-12-11 v1.3: section 10 lists the components built in the `account` and `gym-membership` previews (StepHeader and ListRow are new). No token, colour or rule change. Approved under D15.
- 2026-12-11 v1.4: logo rule (sections 0 and 8, Kübra's feedback): the logo always includes the two swoosh arcs, the tagline is optional; the previews of `account` and `gym-membership` now draw the logo with both arcs. Section 10 lists the components of the `level-form` and `profile` previews (CategoryLevelGroup, LevelSummary, PhotoPicker, PermissionHint, ProfilePhoto, ProfileSummary); ChoiceGroup gets a neutral "selected" variant for the option "Nicht bewertet". Wording rule for forms: questions are inviting and never ask "how good are you". No token or colour change. Approved under D15.
