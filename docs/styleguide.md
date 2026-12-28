# Styleguide — GymBros

Status: **v1.12 (2026-12-28)**. Base approved by Kübra on 2026-12-09 (decisions in section 9).
v1.9 sets section 12 to pure design variant A "Fullbleed", chosen by Kübra on 2026-12-15 (no mix with
variant B), and amends section 4 rule 6. v1.11 aligns section 12 with the prototype (scrolling deck card,
`expo-linear-gradient` approved, own chat bubbles yellow).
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

Not allowed as a pair: any text on a photo without a backing panel or dark gradient (rule 6 in section 4).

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
6. **Text over photos** (swipe card, profile hero, liked tiles, post caption) sits either on a solid
   `surface.raised` panel or on a **dark gradient whose alpha is at least 0.90 everywhere behind the
   text** (v1.7, variant A, section 12). A gradient is allowed only where the text block lies fully
   inside the 0.90 zone; the fade-out above that zone must not carry text. Text directly on the
   bare photo is never allowed. Still to be checked with a bright real photo.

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
| Chat | organism | Header with back button, avatar and name; bubbles left (other) and right (own) with one flat corner; input with a round send button at the bottom | Other: `surface.raised` (section 2), text `text.primary`. Own (decided by Kübra, 2026-12-15, replaces the 2026-12-09 outline rule): yellow filled, `color.accent` fill with `text.onAccent` for author, body and time (16.57:1); the yellow fill is allowed here as a filled surface with black text (section 4, 2a) and does not count as a call to action; own and other bubbles are told apart by side, corner shape and the author line ("Du" / name), not colour alone; screen reader reads "Du:" / "&lt;name&gt;:" before each message |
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

## 12. Variant A "Fullbleed" — deck card, profile detail, sticky filter bar, swipe tutorial, match dialog, liked lists, tab bar

Chosen by Kübra on 2026-12-15: pure variant A, no mixing with other variants (Kübra: "mach einfach alles A ohne zu mixen"; the earlier A+B mix with the stat card is withdrawn). Source of truth for the look: `docs/shared/prototype/design-ideas/index.html` (tab A) and `notes.md`. Everything here uses the dark theme and the tokens of sections 2 and 7;
only the values below are new. Brand rules stay: yellow is a fill with black text (section 4), one
yellow action per screen where it is a call to action, the logo always has both swoosh arcs (section 8).

**Decisions of 2026-12-15 (team):**
1. Text on photos may sit on a dark gradient with alpha ≥ 0.90 behind the text (section 4, rule 6). Used for all info text on the deck card, the profile hero and the liked tiles.
2. Short level names on cards, chips and tiles; full names in profile detail and filter sheet.
3. Sport colours only as a small accent (dot), always together with emoji and text.
4. Swipe buttons are icon-only: round ✕ and ✓ (68). The ⓘ button sits on the card, bottom right. Stamps read "LET'S TRAIN" and "NOPE".
5. "Geliked" shows everyone who liked me, openly, without blur.
6. Deck card: at most 2 sport badges; the rest appears in the profile detail.

### 12.1 New tokens

| Token | Value | Use |
|---|---|---|
| `color.scrim.zone` | `rgba(0,0,0,0.93)` | solid part of the photo scrim behind text (gradient start 0.96, 0.90 at the end of the text zone): all info text on the deck card, profile hero, liked tiles |
| `color.onPhoto.text` | `#FFFFFF` | name, goals text and "Stark in" on the scrim |
| `color.onPhoto.textSoft` | `#E4E4E7` | gym line, level word in badges |
| `color.onPhoto.glass` | `rgba(255,255,255,0.16)` | fill of sport badges on the deck card and profile hero |
| `color.onPhoto.glassBorder` | `rgba(255,255,255,0.35)` | 1 px outline of badges |
| `color.onPhoto.button` | `rgba(255,255,255,0.20)` | info button on the deck card |
| `color.onPhoto.buttonDark` | `rgba(0,0,0,0.65)` | close button on the profile hero |
| `color.level.off` | `rgba(255,255,255,0.30)` | unfilled level bars on photos (profile hero, liked tiles); on panels use `border.decorative` |
| `color.cat.kampf` | `#FF5A5A` | sport dot, category Kampfsport |
| `color.cat.ausdauer` | `#38BDF8` | sport dot, Ausdauer |
| `color.cat.kraft` | `#C4B5FD` | sport dot, Kraft (Bodybuilding, Powerlifting) |
| `color.cat.func` | `#FB923C` | sport dot, Functional (CrossFit, HYROX) |
| `color.cat.cali` | `#4ADE80` | sport dot, Calisthenics |
| `color.cat.fit` | `#E5E7EB` | sport dot, Allgemeines Fitnesstraining |
| `color.scrim.strong` | `rgba(0,0,0,0.96)` | bottom stop of the photo scrim gradient (12.4) |
| `color.scrim.text` | `rgba(0,0,0,0.9)` | scrim gradient stop at the top of the text zone; everything below is at least this dark |
| `color.scrim.fade` | `rgba(0,0,0,0.55)` | middle stop of the fade above the text zone (no text there) |
| `color.scrim.clear` | `rgba(0,0,0,0)` | top stop of the fade |
| `color.onPhoto.dotOff` | `rgba(255,255,255,0.4)` | inactive photo dots on the deck card |
| `color.overlay.tutorial` | `rgba(0,0,0,0.86)` | swipe tutorial overlay |
| `color.overlay.hint` | `rgba(0,0,0,0.8)` | hint pill in the tutorial |
| `color.overlay.dim` | `rgba(0,0,0,0.65)` | dims the blurred photo behind the match dialog |
| `color.tutorial.nope` | `rgba(255,255,255,0.12)` | left tutorial half (flat fill, 12.4) |
| `color.tutorial.like` | `rgba(255,230,0,0.2)` | right tutorial half (flat fill, 12.4) |
| `radius.card` | 16 | deck card and profile hero corners |
| `radius.tile` | 14 | liked grid tiles |
| `size.btn.round.l / m / s` | 68 / 48 / 44 | ✕ ✓ buttons, profile action row / info button on the card and close button / tile buttons |

`color.cat.*` is an accent for a **dot and edge only** (see 12.3). It never fills a badge, never
colours text, never replaces emoji and name. These hues are close to `status.error`, `status.success`
and `status.warning`; that is accepted because a sport dot never carries a status and always sits
beside the sport name.

New type sizes (system font, weights as listed; all scale with the system font size, section 6):

| Role | Size / weight | Where |
|---|---|---|
| Card name | 36 / 800, line 1.05, letter-spacing -0.01 em | deck card, profile hero (on the photo) |
| Match title | 52 / 900 italic, line 0.95, `color.accent` | match dialog |
| Stamp | 30 / 900 italic | LET'S TRAIN, NOPE |
| Screen title | 30 / 800 italic | "Geliked" header |
| Tutorial headline | 22 / 900 italic | NOPE / LET'S TRAIN halves |
| Gym line | 15 / 400 | card (on the photo), hero |
| "Sucht"-pill, badge, goals | 14 / 800, 14 / 700, 14 / 600 | pill, badge and goals text on card and hero |
| "Stark in" | 15 / 400, line 1.4, max 2 lines, key word 700 in `color.accent` | deck card (max. 2 lines) and profile hero |
| Profile section label | 13 / 700, `color.accent`, 0.06 em, written in capitals in the string | profile detail |
| Tab label | 12 / 400 | tab bar (exception to the 14 minimum of section 6) |
| Count badge | 11 / 800 | tab bar badge (exception, digits only) |

Section labels in capitals are limited to short single words ("ZIELE", "LEVEL") and are typed in capitals
in the string, never via `textTransform` (section 6).

### 12.2 Icons

One family: **Ionicons** from `@expo/vector-icons` (`import Ionicons from '@expo/vector-icons/Ionicons'`).
Outline style, 24 px by default; filled variant only for the active tab. Names verified in the
installed glyph map on 2026-12-15.

| Use | Ionicons name | Size |
|---|---|---|
| Nope button | `close` | 32 |
| Like button | `checkmark` | 32 |
| Info button on the card | `information-circle-outline` | 24 |
| Close profile | `chevron-down` | 24 |
| Filter button | `options-outline` | 20 |
| Remove filter chip | `close` | 16 |
| Gym line | `location-outline` | 16 |
| "Sucht"-pill | `locate-outline` | 18 |
| "Stark in" (deck card 18, profile 20) | `star-outline` | 18 / 20 |
| Goals: Muskeln / Kraft / Abnehmen / Ausdauer / Beweglich / Wettkampf / Fitness | `barbell-outline` / `flash-outline` / `flame-outline` / `pulse-outline` / `infinite-outline` / `trophy-outline` / `sparkles-outline` | 18 on the deck card and hero, 24 in profile goal tiles |
| Tab Swipen | `layers-outline` (active `layers`) | 24 |
| Tab Community | `people-outline` (active `people`) | 24 |
| Tab Chats | `chatbubble-ellipses-outline` (active `chatbubble-ellipses`) | 24 |
| Tab Anfragen (was Geliked) | `barbell-outline` (active `barbell`), **no heart**; do not use `fitness`, its glyph is a heart with a pulse line (v1.12) | 24 |
| Tab Profil | `person-outline` (active `person`) | 24 |
| Retry in error state | `refresh` | 20 |

Sports keep their emoji (as in the prototype; one emoji per sport, defined in the sport list of the
feature). Goal and UI icons are Ionicons; do not mix emoji into UI icons.

### 12.3 Components

**Deck card** (`organism/SwipeCard`, variant A "Fullbleed"). The first screen of the card is the full-bleed photo with all info on a dark gradient at the bottom.
The card scrolls vertically in place (see Scrolling and gestures below). Fills the deck area: margin 8 left and right (as the filter bar and tab bar, same grid), between sticky
filter bar and action row. Corner `radius.card` 16, `overflow: 'hidden'`, fill `surface.default`. The card below the top one:
`scale 0.94`, `translateY 14`, `opacity 0.55`. Stack of the first screen, bottom to top: photo, photo dots, scrim, info block, info button; stamps sit over the whole card.

- **Photo:** `contentFit="cover"`, `contentPosition="top"`, fills the card. Photo dots (decorative, hidden from screen readers): top 8, left and right 10, gap 4, three segments of height 4, `radius` 2, first `#FFFFFF`, others `rgba(255,255,255,0.40)`.
- **Scrim:** `PhotoScrim variant="card"` (12.4), the zone sits behind the whole info block. Gradient in the HTML: 72 % of the card height, 0.96 at the bottom, 0.90 at 45 %, 0.55 at 75 %, 0 at the top.
- **Info block** (bottom, padding 0 64 16 16 so the info button has room; gap 8), top to bottom:
  1. "Sucht"-pill: fill `color.accent`, text and icon `color.text.onAccent`, 14 / 800, padding 5 12 5 8, `radius.pill`, icon `locate-outline` 18, gap 6, aligned left. Text "Sucht: Hyrox · Laufen" (one line, ellipsis).
  2. Name 36 / 800 (line 1.05, letter-spacing -0.01 em), one line, ellipsis.
  3. Gym line: 15, `onPhoto.textSoft`, icon `location-outline` 16, gap 4, pulled up by 4 under the name.
  4. **Sport badges** (`molecule/SportBadge`): row with wrap, gap 6. Badge: height 34, padding 0 12 0 8, `radius.pill`, fill `onPhoto.glass`, 1 px `onPhoto.glassBorder`, gap 7: emoji 18, short sport name 14 / 700, three level bars (4 wide, 6 / 10 / 14 high, filled `color.accent`, unfilled `color.level.off`, "Offen" = dashed outlines), short level word 14 / 500 `onPhoto.textSoft`. The sport colour dot (`color.cat.*`, 8 px) sits in front of the emoji. At most 2 badges, the rest only in the profile detail (a third element "+n" is not shown).
  5. **Goals:** row with wrap, gap 4 14, 14 / 600, each Ionicons 18 `color.accent` + goal word, gap 5.
  6. **"Stark in"**: 15 / 1.4, max 2 lines (`numberOfLines={2}`), label "Stark in:" 700 in `color.accent`, rest `onPhoto.text`.
- **Info button** (`atom/RoundButton` 44): bottom 16, right 14, fill `onPhoto.button`, 1.5 px `#FFFFFF` border, icon `information-circle-outline` 24, accessible name "Details ansehen". It scrolls the card down to the details (about half the photo height, name and badges stay in view). Tapping anywhere else on the card opens nothing.
- **Short and full level names:**

| Level | Short (cards, chips, tiles) | Full (profile detail, filter sheet) |
|---|---|---|
| 0 | Offen | Level offen |
| 1 | Anfänger | Anfänger |
| 2 | Erfahren | Mit Trainingserfahrung |
| 3 | Fortgeschritten | Fortgeschritten |

- **Stamps** (over the card): top 34, text 30 / 900 italic, black on a fill, never yellow text on the photo. Like: "LET'S TRAIN", left 18, fill `color.accent`, rotate -14°. Nope: "NOPE", right 18, fill `#FFFFFF`, rotate +14°. Shape: inner View with 3 px black border, radius 10, padding 6 14, inside an outer View with the same fill as 3 px ring (padding 3, radius 13). Opacity = min(1, |dx| / 90) for the matching direction.
- **Scrolling and details:** the card is a vertical scroll view inside the swipeable card. Page 1 is the photo with the overlay (height = visible card height), below it the full profile details (`ProfileBody`: sections as in the profile detail body, on `bg.default`). No scroll indicator. The full-screen `ProfileDetail` is **not** opened from the deck; it is used only from the Geliked / Mich geliked grids.
- **Gesture:** left/right swipe works at any scroll position. A direction lock decides per touch: no decision below 10 dp of movement, horizontal if |dx| > 1.2 × |dy|, otherwise vertical; the first decision holds for the whole touch, so diagonal scrolling never moves the card and a swipe never scrolls. While swiping, scrolling is off. Card follows the finger: `translateX = dx`, `translateY = dy × 0.3`, `rotate = dx / 14` deg. Release with |dx| > 100 (or fast fling) flies the card out (`translateX ±520`, `translateY 40`, rotate ±28°, 320 ms ease-in, opacity to 0) and decides; otherwise it springs back (250 ms ease-out). Buttons trigger the same fly-out. Reduce motion: fade out instead of flying.
- **Swipe buttons** (`atom/RoundButton`, no labels, accessible name still set in code), **below the card** (not part of the scrolling card): row centred, gap 28, height 88, order ✕, ✓. Nope: 68 circle, fill `surface.default`, 2.5 px `#FFFFFF` border, icon `close` 32 white. Like: 68 circle, fill `color.accent`, icon `checkmark` 32 `text.onAccent`. Pressed: scale 0.92. While the card is dragged toward a side, the matching button scales to 1.12.

**Profile detail** (`organism/ProfileDetail`, full screen over the tab bar, slides up 250 ms). Opened only from the Geliked / Mich geliked grids, never from the deck card.
Hero: height 470, same photo; info block (on the photo, this is where the text-on-gradient rule applies): "Sucht"-pill (14 / 800, as on the deck card), name, gym line, **sport badges** (row with wrap, gap 6; badge: height 34, padding 0 12 0 8, `radius.pill`, fill `onPhoto.glass`, 1 px `onPhoto.glassBorder`, gap 7: category dot 8, emoji 18, short sport name 14 / 700, three level bars 4-wide 6/10/14 high with `color.level.off`, short level word 14 / 500), goals row (Ionicons 18 `color.accent` + word 14 / 600) and "Stark in" (15, max 2 lines), on the scrim (55 % of the hero), right padding 16. Close button top 12, right 12, 44 circle, fill `onPhoto.buttonDark`,
icon `chevron-down`. Below: scroll body with sections, padding 16, label style see 12.1:
"Sucht Partner für" (tags 34 high, fill `surface.raised`, emoji + **full** sport name, then the quote 17 / 1.45),
"Darin bin ich stark", "ZIELE" (3-column grid, gap 8, tile fill `surface.default`, radius `radius.m`, padding 12 6, Ionicons 24 `color.accent` + word 13 / 600), "LEVEL" (rows: emoji tile 40 × 40 `radius.m`, sport name 16 / 600 with parent sport and **full** level name 13 in `text.secondary`, three-segment meter: 22 × 8, gap 3, radius 4, fill `color.accent`, unfilled `border.decorative`, "Offen" dashed `border.control`).
Fixed action row at the bottom: ✕ and ✓ round buttons (68, as above), gap 28, padding 16 0 18, on a black bar (12.4), body gets 110 bottom padding.

**Sticky filter bar** (`organism/FilterBar`). Top row height 48, padding 0 16: logo left (height 26, both swoosh arcs), Filter button right. Filter button: height 40, padding 0 14, `radius.pill`, 1.5 px `border.strong`, icon `options-outline` 20, label "Filter" 14 / 600, count badge (min 18 × 18, `radius.pill`, fill `color.accent`, text `text.onAccent` 12) when filters are active. Below: chip row, padding 2 12 10, **wraps to a second line, does not scroll**. Chip: height 34, padding 0 10 0 12, `radius.pill`, fill `color.accent`, text `text.onAccent` 14 / 600, `close` 16 black as remove. Level chip shows the short names ("Erfahren – Fortgeschritten") plus level bars. No filters: text "Keine Filter aktiv" 14 `text.secondary`. The bar is not part of the scrolling deck. The filter sheet keeps section 11 (full level names, live count "5 Leute anzeigen"); its option chips: height 40, padding 0 14, `radius.pill`, 1.5 px `border.control`, selected = `color.accent` fill with check icon.

**Swipe tutorial** (`organism/SwipeTutorial`, first open only, "Verstanden" stores it). Overlay on the deck, fill `rgba(0,0,0,0.86)`, two halves side by side.
Left half: circle 64 white with `close` 32 black, "NOPE" 22 / 900 italic white, text "Nach links wischen: nächste Person" 15. Right half: circle 64 `color.accent` with `checkmark` black, "LET'S TRAIN" 22 / 900 italic `color.accent`, text "Nach rechts wischen: Du willst mit ihr oder ihm trainieren" 15. Half tint: left white 0.22 to 0.2 black, right yellow 0.30 to 0.2 black (flat fills in RN, see 12.4). Hand emoji 52 sways ±14° (2.4 s loop; static when reduce motion). Bottom (16 padding): hint pill "Nach unten scrollen: ganzes Profil ansehen" (fill `rgba(0,0,0,0.8)`, 15, icon `chevron-down-circle-outline` 20) and the only yellow button "Verstanden" (full width, height 48, `radius.pill`).

**Match dialog** (`organism/MatchDialog`, full screen, modal). Background: the other person's photo blurred and dimmed (12.4). Centre column, gap 18, padding 24: two overlapping circle photos (124 × 124, 4 px `color.accent` ring, second overlaps by -24), "LET'S TRAIN!" (match title, two lines), "Du und **Name** wollt zusammen trainieren." 17 / 1.45, common tags (tag: height 34, `surface.raised`, 14 / 600), primary button "Nachricht schreiben" (yellow, 48, full width, Ionicons `chatbubble-ellipses-outline`), secondary "Weiter swipen" (outline `border.strong`, 48, full width). Shown as a dialog above everything, one yellow action only.

**Liked lists** (`organism/LikedGrid`, tab "Geliked"). Header padding 4 16 12: title "Geliked" 30 / 800 italic, subline 15 `text.secondary` with the count in `color.accent` bold ("3 Leute wollen mit dir trainieren. Like zurück = Match."). **No blur, no lock**: everyone who liked me is shown. Grid: 2 columns, gap 10, padding 0 12 16, tile aspect ratio 3 : 4.3, `radius.tile` 14, photo cover, scrim 65 % of the tile height. On the tile: name 20 / 800 and first sport (emoji, short name, level bars) 13 / 600 at bottom 58; at bottom 8 two 44 round buttons (✕ left, ✓ right, same style as 12.3) with 8 side inset. Tapping the tile opens the profile detail; ✓ creates the match dialog, ✕ hides the person with a toast "Name ausgeblendet" and undo. Empty list: state with icon, text and the action "Zum Swipen".

**Tab bar** (`organism/TabBar`). Height 66 plus safe area, fill `surface.default`, 1 px top border `border.decorative`. Five tabs, equal width: icon 24 above label 12, gap 3. Inactive `text.secondary`, active `color.accent` plus the filled icon (state never by colour alone). Order: Swipen, Community, Chats, Geliked, Profil. Count badge on Geliked: at top 6, left 50 % + 6, min 18 × 18, `radius.pill`, fill `color.accent`, text `text.onAccent` 11 / 800, padding 0 5; show "9+" above 9.

**States** keep the shared pattern: loading = skeleton card (`surface.default`, `surface.raised` bars, shimmer 1.3 s), empty and error = centred icon circle 72 (`surface.raised`), title 22 / 800, text 16 `text.secondary`, max width 270, then one action (`Neu laden`, `Filter ändern`).

### 12.4 React Native implementation

**Approved packages only** (ADR `docs/shared/decisions/2026-12-09-tech-stack.md`):
`expo-image` (photos, `blurRadius`), `expo-linear-gradient` (scrim), `react-native-gesture-handler` + `react-native-reanimated` (swipe, tab and sheet motion), `expo-router`, `react-native-safe-area-context`, React Native core (`View`, `Text`, `Pressable`, `StyleSheet`).

**Icons: `@expo/vector-icons` (Ionicons) is approved by Kübra (2026-12-15).** ADR addendum of 2026-12-15 in `docs/shared/decisions/2026-12-09-tech-stack.md`. `@react-native-community/datetimepicker` is approved at the same time (not used by this section).

**Gradient: `expo-linear-gradient` is approved by Kübra (ADR addendum 2026-12-15)** and used for the photo scrim (info block on the deck card, profile hero, liked tiles), the profile action bar and the tutorial halves. Implement it once in `shared/ui/atoms/PhotoScrim` with a single prop (`variant="card" | "tile" | "hero" | "bar"`). The ≥ 0.90 alpha rule of section 4, rule 6 applies to the zone behind the text. `react-native-svg` and `expo-blur` stay unapproved.

**`PhotoScrim` geometry** (anchored to the bottom of its parent, `pointerEvents="none"`, absolute; the gradient stops follow these values):
- *Zone:* one View, `backgroundColor: color.scrim.zone` (0.93), height = measured info block height (`onLayout`) + 16 top padding + bottom padding. All text lives inside it, so the ≥ 0.90 rule holds regardless of text length or font scale. On the deck card the block is the whole info block (pill to "Stark in", about 190 to 230 px zone plus the 96 px fade).
- *Fade:* 8 stacked Views directly above the zone, each 12 px high, black, alpha from bottom to top: 0.82, 0.70, 0.58, 0.47, 0.36, 0.26, 0.16, 0.07 (together about 96 px; target curve 0.90 → 0.55 at 40 % → 0).
- Deck card (`variant="card"`): zone over the whole measured info block. Tile and hero: the zone covers the measured text block (tile: name, sport row and button row), the same fade sits above it.
- Profile action bar: solid `#000000` bar, plus the same 8-band fade above it.
- Tutorial halves: flat fills (left `rgba(255,255,255,0.12)`, right `rgba(255,230,0,0.20)`), no gradient.
Do not use `opacity` on a parent view for the scrim (it would also fade the text).

**Blur:** `expo-blur` is not approved and `backdrop-filter` does not exist in RN. Sport badges on the deck card and in the profile hero use the flat `onPhoto.glass` fill (no blur; the HTML blurs 6 px) over the scrim; this is the final look, not a fallback. Match background: a second `expo-image` with `blurRadius={20}` and a black View at alpha 0.65 on top (dims like `brightness(.35)`).

**Gesture and layout:**
- Card drag: the swipe and its direction lock are implemented with `PanResponder` on the card (capture phase once the lock is horizontal; the scroll view is disabled during a horizontal drag, which iOS needs); transform `translateX`, `translateY × 0.3`, `rotate dx/14 deg`; stamp opacity and button scale derived from `dx`. Buttons call the same fly-out animation. Both exist (gesture and buttons) because the gesture is never the only way. Details: `docs/shared/knowledge/variant-a-in-react-native.md`.
- Deck card layout: a vertical `ScrollView` inside the swipeable card; page 1 is a `View` of the measured deck height with the photo absolutely filling it, `PhotoScrim` and the info block anchored at the bottom, then `ProfileBody`. Drag, stamps and fly-out wrap the whole card.
- Photos with `expo-image`: `contentFit="cover"`, `transition={150}`, `cachePolicy="memory-disk"`, placeholder = `surface.raised`. Deck keeps only the top two cards mounted and prefetches the next photo.
- Shadows: none (section 7); depth comes from the scrim and the under-card scale.
- Safe areas: top bar below the status bar, tab bar and action row above the home indicator (`react-native-safe-area-context`).
- Fonts: system font; weight 900 italic is `fontWeight: '900'` with `fontStyle: 'italic'`.
- Filter chips wrap with `flexDirection: 'row'`, `flexWrap: 'wrap'`, not a horizontal `ScrollView`.
- Tokens: add the 12.1 tokens to `apps/mobile/src/shared/theme` only; no raw hex values in components.

**Component inventory additions (section 10):**

| Level | Component | Status |
|---|---|---|
| atom | RoundButton (68 / 48 / 44), LevelBars, SportDot, CountBadge, PhotoScrim | **new**, variant A (LevelBars: the 22 × 8 meter in the profile detail; the 4-wide bars in badges on card and hero and on liked tiles) |
| molecule | SportBadge, GoalItem, FilterChip, SeekPill, LikedTile | **new**, variant A |
| organism | SwipeCard, ProfileDetail, FilterBar, SwipeTutorial, MatchDialog, LikedGrid, TabBar | **new**, variant A (feature level first; promote when a second feature needs it) |

### 12.5 App-Store-release additions (v1.12, preview `docs/features/app-store-release/preview/`)

Wording and positioning (discovery "Positioning"): the product name is **GymBro** (not GymBros) in every
screen text; the tab "Geliked" becomes **"Anfragen" / "Requests"** with a non-heart icon (12.2) and the count badge of
open requests; the words "like", "match" and "Geliked" are not used in UI text. All values below use existing tokens, **no new colour or token**.

| Component | Rule |
|---|---|
| Swipe button captions | the round ✕ and ✓ buttons get a visible caption below (`font 14 / 600`, `text.primary`): "Überspringen" / "Lass uns trainieren" (EN "Skip" / "Let's train"); width 140, icon circle stays 68 |
| `atom/Tag` (status pill) | height 28, `radius.pill`, text 14 / 700 plus icon 16; filled `accent` + black text = positive ("Zugesagt"), outline `border.control` = neutral ("Wartet auf Antwort"), outline `status.warning` = needs attention ("Wartet auf Freigabe") |
| `organism/ActionSheet` | `surface.raised`, top radius 20, centred caption 14 `text.secondary`, rows 52 high with 24 icon + 16 / 600 label, destructive row in `status.error`, last row "Abbrechen"; scrim `overlay.dim` |
| `organism/ConfirmDialog` | `surface.raised`, `radius.l`, title 20 / 700, text names the consequence, destructive button (`status.error` fill) above the secondary "Abbrechen" |
| `organism/Toast` | `surface.raised`, 1.5 px `border.strong`, check icon in `status.success`, text 16 / 600; bottom, 16 above the tab bar; disappears after 4 s, never the only place for an error |
| Danger row in lists | `status.error` text and chevron, separated from other rows by 24 px, never directly next to a primary action |
| Preview-only markers | dashed `border.control` box "optional (Should)" is a preview annotation, not a product element |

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
- 2026-12-15 v1.7: design variant A "Fullbleed" chosen by Kübra (section 12: tokens, type sizes, Ionicons set, deck card, profile detail, sticky filter bar, swipe tutorial, match dialog, liked lists, tab bar, React Native implementation). Section 4 rule 6 changed: text on photos may sit on a dark gradient with alpha >= 0.90 behind the text. Short level names on cards and chips, full names in profile and filter sheet. Sport colours only as dots. Icon-only swipe buttons and stamps "LET'S TRAIN" / "NOPE". "Geliked" shown openly. Logo rule unchanged. Open: `expo-linear-gradient` and `@expo/vector-icons` are not in the tech-stack ADR (fallback and note in 12.4). v1.5 and v1.6 were not recorded here.
- 2026-12-15 v1.8: Deck card from variant B (Kübra 2026-12-15): photo on top (all remaining height, about 60 %), fixed stat panel below with max. 2 sport rows (emoji tile, short name, level bars, short level word), max. 3 goal tiles with Ionicons, "Stark in" on one line; "Sucht"-pill on the photo; name and gym on a scrim; stamps over the whole card; round ✕ / ✓ (68) with a small round ⓘ (48) between them. Everything else stays variant A. Text-on-gradient rule now only for name and gym on the card, profile hero and liked tiles; sport badges with glass fill only in the hero. `@expo/vector-icons` (Ionicons) and `@react-native-community/datetimepicker` approved by Kübra 2026-12-15 (ADR addendum on branch `docs/m2-specs`); `expo-linear-gradient` and `expo-blur` stay unapproved (stacked-View fallback unchanged).
- 2026-12-15 v1.9: Back to pure variant A for the deck card (Kübra 2026-12-15, "mach einfach alles A ohne zu mixen"); v1.8 B card withdrawn. Section 12.3 deck card is again the full-bleed card of variant A: photo dots, yellow "Sucht"-pill, name, gym, sport badges with level bars, goal icons, "Stark in" (max. 2 lines) on the gradient, info button on the card (bottom right), stamps "LET'S TRAIN" / "NOPE", round icon-only ✕ / ✓ (68) without a button between them. Text-on-gradient rule scope again card, profile hero and liked tiles; glass badges as in A. StatPanel, SportRow and GoalTile removed from the inventory. Unchanged: `@expo/vector-icons` (Ionicons) and `@react-native-community/datetimepicker` approved; `expo-linear-gradient` (answer pending) and `expo-blur` unapproved, the stacked-View fallback is the default and a later switch to `expo-linear-gradient` changes only `PhotoScrim`.
- 2026-12-15 v1.10 (implementation): the overlay values already described in 12.3 and 12.4 (scrim
  gradient stops, photo dots, tutorial overlay and halves, hint pill, match dim) get token names in
  the 12.1 table, so the app theme stays the only place for colour values. No visual change.
- 2026-12-15 v1.11: styleguide aligned with the prototype and Kübra's decisions of 2026-12-15. Own chat bubbles stay yellow filled with black text (replaces the outline rule). `expo-linear-gradient` approved (ADR addendum), `PhotoScrim` uses it; stacked-View fallback no longer the default. Deck card (12.3) scrolls vertically in place (photo with overlay, then `ProfileBody`), swipe works at any scroll position with a direction lock, tap on the card opens nothing, ⓘ "Details ansehen" scrolls to the details, ✕/✓ below the card, tutorial hint "Nach unten scrollen: ganzes Profil ansehen"; full-screen `ProfileDetail` only from the Geliked / Mich geliked grids.
- 2026-12-28 v1.12: App-Store release preview. Tab "Geliked" renamed "Anfragen" with a non-heart icon, product name GymBro, visible captions under the swipe buttons, Tag, ActionSheet, ConfirmDialog, Toast and danger-row rules (section 12.5). No new colour tokens. Awaiting Kübra's approval of the preview.
