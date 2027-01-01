# Design ideas: swipe, profile, match, liked (2026-12-15)

Preview: [index.html](index.html). It is one self-contained file that works offline. It has tabs A, B and C plus a side-by-side comparison. Every phone frame is a live, clickable app instance.

Input: Kübra's feedback on the prototype from 2026-12-15:
- It looks ugly and boring and is hard to read.
- Goals and strengths must be visible at a glance.
- The photo needs to be bigger.
- The filters stay visible on screen.
- The first swipe needs an explanation.
- The buttons are icon-only ✕ and ✓.
- The look is "Tinder, but for sport".

Brand colours, the yellow rule (yellow as a fill with black text) and the logo with both swoosh arcs are kept.

## Common to all variants

- **Screens:**
  - first-time tutorial
  - deck with a sticky filter bar
  - drag gesture with the stamps "LET'S TRAIN" and "NOPE"
  - expanded profile
  - match
  - "Geliked" list, where liking back leads to a match
  - filter sheet
  - tab bar: Swipen, Community, Chats, Geliked (with a count badge), Profil
- **States:** deck loading, no results for the filters, everyone seen, error, liked loading, liked empty, chat after a match.
- **Filter bar:** active filters show as removable chips that wrap onto a second line instead of scrolling, so everything filtered stays visible. The Filter button shows a count. The sheet shows a live result count ("5 Leute anzeigen").
- **Level:** three bars plus a word. "Level offen" uses dashed bars.
- **Icons:** sports use emoji. Goals use a set of inline SVG icons (dumbbell, bolt, flame, pulse, loop, trophy, spark).
- **Buttons:** round ✕ (outlined) and ✓ (yellow fill) with no labels. The buttons scale up while the card is dragged in their direction.
- **Stamps:** they are fills with black text, never yellow on the photo.
- **Photos:** the photos are generated placeholders. Legibility on very bright real photos still needs checking.

## A · Fullbleed (Tinder-close)

- **Idea:** the photo fills the whole card. Name, gym, sport badges with level bars, goal icons and "Stark in" sit on a dark gradient. A yellow "Sucht: …" pill is the first thing you read. The info button is on the card.
- **Strengths:** the photo is largest and feels closest to Tinder. The fewest new patterns are needed. Liked is a 2-column photo grid like Tinder's "Likes You".
- **Risks:**
  - Text sits on a gradient over the photo, which breaks styleguide §4 rule 6 (a solid panel or ≥ 80 % scrim). The gradient is about 90 % where the text is, but bright photos must be tested.
  - With more than two sports, the badge row grows into the photo.
- **Styleguide change needed:** allow a gradient scrim instead of a solid panel.

## B · Stat-Card (player card)

- **Idea:** the photo takes the top ~60 %. Below it is a fixed stat panel with one row per sport (emoji, name, 3-segment meter, level word), goal tiles and "Stark in". The ⓘ button sits between ✕ and ✓.
- **Strengths:**
  - It is the most readable variant, because every card has the same layout and people are easy to compare.
  - It needs no text on the photo except the name.
  - The match screen shows "Das passt bei euch".
  - Liked is a dense list with stats.
  - The tutorial is a 3-step coach mark that highlights the real buttons.
- **Risks:** the photo is smaller than in A, which works against "the photo should take much more space". It feels more "app" and less "Tinder". People with three or more sports need a "+1" or a scrolling panel.

## C · Editorial (sport poster)

- **Idea:**
  - huge italic name in capitals
  - skewed yellow band "SUCHT: HYROX · LAUFEN"
  - colour-coded sport chips by category (Kampfsport red, Ausdauer blue, Kraft lilac, Functional orange, Calisthenics green)
  - the logo swoosh used as decoration
  - a yellow full-screen match screen with "MATCH."
- **Strengths:** it is the most distinctive and has the most brand character (it matches the italic, heavy logo). Colour coding makes the sport readable before any text is. It works as an eye-catcher.
- **Risks:**
  - It needs new colour tokens (`cat.*`).
  - Capitals are against styleguide §6, which allows them only for short brand words.
  - Long names ("Maximilian") need the font to shrink.
  - The poster style may tire with daily use.
  - It needs the most implementation effort, because of the skewed chips and the per-category colours.

## Recommendation

**A as the base, with B's level meter and B's "Das passt bei euch" on the match screen.**

A gives Kübra what she asked for first: a big photo and the Tinder feel. The yellow "Sucht" pill and the badge row answer "what does this person want and what are they good at" without a tap. Take two elements from C: the colour-coded sport chips (as a small coloured dot in the badge, not a full fill) and the italic display type for the match title.

What has to happen if A is chosen:
- styleguide §4 rule 6 changes to "gradient scrim ≥ 90 % behind text"
- at most 2 sport badges show on the card, with the rest in the profile

## Open questions

1. **Short level labels on cards ("Erfahren" instead of "Mit Trainingserfahrung")?** Recommendation: yes on cards and chips, and the full label in the profile and filter sheet. Otherwise the filter chip alone fills a whole line.
2. **Text on a gradient instead of a solid panel (A, C):** should styleguide §4 rule 6 change? Recommendation: yes, a gradient ≥ 90 % behind the text area, checked with a bright real photo.
3. **Undo for the last NOPE in the deck (Tinder "rewind")?** Recommendation: not now. It adds a third button and goes against "no labels, only ✓ ✕". The Geliked list already has undo.
4. **Colour per sport category (C):** take it over as small accents in A or B? Recommendation: yes, as a colour dot or edge only, always together with emoji and text.
5. **Should "Geliked" show everyone who liked me, or be blurred until they appear in the deck (Tinder Gold model)?** Recommendation: show everyone. That is the product decision behind the new tab.

## Decision: A + B (Kübra, 2026-12-15) — WITHDRAWN

"A gefällt mir gut, aber die Anzeige des ersten Screens mit Fähigkeiten usw. gefällt mir bei B besser, alles andere A."

- **From B:** the deck card only. Photo on top (all remaining height, about 60 %), fixed stat panel below with up to 2 sport rows (emoji tile, short name, 3-segment level bars, short level word), up to 3 goal tiles with icons and "Stark in" on one line. The "Sucht" pill sits on the photo (yellow fill as in A), name and gym on a scrim. The small round ⓘ between ✕ and ✓ opens the profile.
- **From A:** profile detail, sticky filter bar, tutorial, match dialog, liked lists, tab bar, all tokens, radii and type.
- **Consistency:** the card uses the same pill, name size and level meter as the A profile hero; no new colours.
- Spec: `docs/styleguide.md` section 12 (v1.8, withdrawn).

## Decision: pure A (Kübra, 2026-12-15, final)

The A+B mix above is withdrawn: "mach einfach alles A ohne zu mixen". The deck card is variant A's full-bleed card again. Spec: `docs/styleguide.md` section 12 (v1.9).
