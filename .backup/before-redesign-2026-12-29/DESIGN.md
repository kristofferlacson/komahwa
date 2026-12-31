---
name: PANEL
description: A dark manga and manhwa catalogue and reader. Open to visitors; a reader returns to the page they stopped at.
colors:
  ground: "#0a0a0a"
  layer: "#141414"
  card: "#1b1b1b"
  raised: "#222222"
  raised-hover: "#2a2a2a"
  line: "#303030"
  line-soft: "#222222"
  accent: "#b5e61d"
  accent-hover: "#c5f043"
  accent-press: "#a2cf14"
  on-accent: "#0a0a0a"
  accent-wash: "#b5e61d1f"
  ink: "#ffffff"
  ink-2: "#a0a0a0"
  ink-3: "#8c8c8c"
  ink-off: "#666666"
  danger: "#ff6b5e"
  danger-wash: "#ff6b5e1f"
typography:
  display:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.11
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.21
    letterSpacing: "-0.025em"
  section:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.27
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  lead:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.625
  body:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.57
    fontFeature: "'ss01' on"
  label:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.54
  caption:
    fontFamily: "Manrope Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.47
rounded:
  control: "12px"
  panel: "16px"
  sheet: "20px"
  full: "9999px"
spacing:
  page-x-phone: "16px"
  page-x-tablet: "24px"
  page-x-desktop: "40px"
  control-gap: "12px"
  section-gap: "40px"
  section-gap-desktop: "56px"
  inspector-pad: "20px"
  tinted-pad-phone: "16px"
  tinted-pad-tablet: "28px"
  tinted-pad-desktop: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-press}"
  button-primary-disabled:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink-off}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.raised-hover}"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  icon-button:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    size: "40px"
  icon-button-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.accent}"
  input:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "40px"
  segmented-option-selected:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.accent}"
    rounded: "9px"
    height: "32px"
  chip:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "32px"
  chip-selected:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.accent}"
  pill:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "36px"
  pill-selected:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.accent}"
  tinted-panel:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "32px"
  account-prompt:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "16px"
    width: "336px"
  nav-item:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    height: "44px"
  nav-item-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
  page-strip-tick:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.full}"
    height: "6px"
  page-strip-tick-lit:
    backgroundColor: "{colors.accent}"
  cover:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.control}"
  menu:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "6px"
  dialog:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "24px"
  inspector:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    width: "416px"
    padding: "20px"
---

# Design System: PANEL

## Overview

**Creative North Star: "The Lit Page"**

PANEL is a dark room with one light in it. The ground is near-black, the surfaces are four steps of charcoal, and the only bright thing the interface owns is a single lime. Everything else that has colour is a cover, and a title given room (the Home spotlight, a title page header) tints its panel with a little of its own cover. A visitor lands on the catalogue's front page with one trending title in the spotlight; a signed-in reader with something to resume gets where they stopped above it. Either way the brightest marks on a screen are the one way forward (one lime button) and the trail already read (lime ticks).

The system is quiet on purpose. Structure comes from hairlines and tonal steps, not from boxes: lists are rows on the ground, sections are a heading and their content, and a panel only gets a border and a fill when it is a real container (the inspector, a dialog, the import drop zone). The one filled panel in the page flow is the tinted one, and it holds a single title. Type is one family, Manrope, heavy for names and medium for everything else, on a fixed scale that does not flex with the viewport.

It refuses the streaming-site template: no auto-rotating banner carousel, no stack of look-alike cover rows or top lists, no gradient laid over a cover, no stat tiles. Where a usual site would repeat a block, PANEL uses a switch: one shelf for two formats, one list for three charts. Reading numbers are plain figures in a definition list, progress is never a percentage ring, and nothing sits above a heading.

**Key Characteristics:**
- Near-black ground, charcoal layers, hairline dividers; cover art supplies all other colour.
- One title given room at a time, on a flat panel tinted from its own cover.
- A switch instead of a repeated block.
- One lime, three jobs: the primary action, the current selection, progress.
- Progress is drawn as the thing it measures: one tick per page or chapter.
- One typeface on a fixed rem scale; weight carries hierarchy.
- Flat at rest. Only things that float above the page cast a shadow.
- Phone and desktop are equals: the same inspector, the same order, different placement.

## Colors

A black-and-charcoal neutral ramp with one lime accent and one warm red for danger.

### Primary
- **Page Lime** (`accent`, #b5e61d): the solid primary button, lit page-strip ticks, the selection outline on a cover, the active tab underline, the active navigation icon, lime text and outline on a selected chip or pill, the rank number of the title in the spotlight, the focus ring, the text caret, and text selection. Text on it is `on-accent` (#0a0a0a).
- **Lime Lift** (`accent-hover`, #c5f043) and **Lime Press** (`accent-press`, #a2cf14): hover and pressed states of the primary button only.
- **Lime Wash** (`accent-wash`, lime at 12% alpha): the fill behind a selected chip or pill and behind the import drop zone while a file is held over it.

### Neutral
- **Ground** (#0a0a0a): the page, the reader, and the text colour on lime.
- **Layer** (#141414): the navigation rail and bottom bar, the inspector, dialogs, input fields, the hover fill of a row, the row of the title in the spotlight, and the base every tinted panel is mixed into.
- **Card** (#1b1b1b): the cover frame before its image arrives (a catalogue cover shows its own colour there instead), skeletons, the page backing in the chapter view.
- **Raised** (#222222): secondary buttons, the selected chip in a segmented control, the active navigation item, menus, the account prompt, toasts, the selected list row. **Raised Hover** (#2a2a2a) is its hover step.
- **Line** (#303030): borders on controls and containers, unlit page-strip ticks, the sheet handle. **Line Soft** (#222222): dividers between regions (rail edge, tab rail, list rules).
- **Ink** (#ffffff): names, headings, values, button labels.
- **Ink 2** (#a0a0a0): readable secondary text and resting icons.
- **Ink 3** (#8c8c8c): the quietest readable text (captions, hints, counts, placeholders). It is the darkest grey that still passes 4.5:1 on Card.
- **Ink Off** (#666666): disabled labels, the hover border of a field, the resting underline of a text link. Never body or caption text.

### Tertiary
- **Signal Red** (`danger`, #ff6b5e) with **Red Wash** (`danger-wash`, 12% alpha): destructive buttons, field errors, inline error messages, destructive menu items.

### Named Rules

**The Three Jobs Rule.** Lime does three things and nothing else: it marks the primary action, the current selection, and progress. Links, hovers, headings, icons at rest, and decoration never use it.

**The One Solid Rule.** A view carries one solid lime button. Selection is shown as lime text or a lime outline on a neutral or washed chip, never as a second solid fill. A disabled primary button drops to Raised with Ink Off text, because lime is for things that can be pressed; a loading one stays lime. When two things on a view could claim the lime, the reader's own reading wins: on Home, "Continue chapter N" takes it and the spotlight's action goes neutral.

**The Borrowed Colour Rule.** The interface owns no hue but lime and danger red. Every other colour on screen comes from a cover. A tinted panel is the only surface that borrows one: it takes the cover's hue and chroma (chroma capped at 0.16), fixes the lightness at 0.62, and mixes 17% of that into Layer, so a dark cover tints as clearly as a bright one and text keeps one contrast. It is flat, never a gradient, and with no colour it stays plain Layer.

## Typography

**Font:** Manrope Variable, self-hosted, with `ui-sans-serif, system-ui, sans-serif` as fallback. Stylistic set `ss01` is on everywhere. One family does every job; there is no display face and no mono. Numbers that update or line up use tabular figures.

Body weight is 500, not 400: on a black ground, medium holds its shape where regular thins out.

### Hierarchy
- **Display** (800, 2.25rem / 2.5rem, -0.025em): a title's name where it is given room and the column is wide: the title page from 1024px, and the Home spotlight from 1024px to 1279px and again from 1440px (between those the ranking sits beside it and the name steps down).
- **Headline** (800, 1.75rem / 2.125rem, -0.025em): page titles (Browse, Library, Import, the sign-in heading) and a spotlight or title page name wherever it is not at Display.
- **Section** (800, 1.375rem / 1.75rem, -0.025em): Home's own heading (the greeting, or "Discover" for a visitor), the name in the resume lead, empty-state and error headings, figures (Home's reading totals, a title page's figures row), the wordmark.
- **Title** (800, 1.125rem / 1.5rem, -0.025em): section headings, the inspector's title name, dialog titles, rank numbers beside the spotlight.
- **Lead** (500, 1rem / 1.625, max about 36rem): descriptions, summaries, and empty-state copy in Ink 2; also the text size of inputs and large buttons, and of every field on phones (16px stops iOS zooming on focus). At 800 it is the account prompt's heading.
- **Body** (500, 0.875rem / 1.375rem): the default. Bold (700) for names in rows, button labels, pills, tabs, and navigation.
- **Label** (600, 0.8125rem / 1.25rem): field labels and small headings inside the inspector; at 500 in Ink 2 or Ink 3 for metadata lines; at 700 for a poster's name.
- **Caption** (500, 0.75rem / 1.1rem): "Last read" lines, the facts under a poster, chapter counts under covers, bottom-navigation labels (700), the Sample and "In library" tags (700).

### Named Rules

**The Fixed Scale Rule.** Sizes are fixed rem steps, about 1.2 apart. Nothing in the product scales with the viewport; a size only changes at a breakpoint.

**The Weight Rule.** Hierarchy is weight and colour before it is size: 800 for a name or heading, 700 for something pressable, 600 for a label, 500 for prose. Headings are sentence case with tight tracking (-0.025em); nothing is set in spaced capitals.

**The No Eyebrow Rule.** A section is named by a plain heading and nothing sits above it: no kicker, no category label, no small line over a title's name. Facts go under the name. Where a facts line has to wrap, the dots between facts never open or close a line: each dot belongs to the fact after it and is clipped away at a line's start.

## Layout

**Shell.** From 768px a fixed navigation rail on Layer: 232px expanded from 1024px (collapsible by the reader), 72px compact with icons only below that or when collapsed. Under 768px the rail is replaced by a 64px bottom bar with five equal slots (Home, Browse, Library, Import, then Sign in for a visitor or Account for a reader) and safe-area padding. The shell is open to everyone: Home, Browse, and title pages need no account, and Library and Import explain themselves to a visitor inside the shell. The chapter view and the sign-in screens sit outside it.

**Content column.** One page wrapper for every screen: max width 88rem, side margins 16px, 24px from 640px, 40px from 1024px; top and bottom 24px, 36px from 1024px. Forms sit in a 42rem column that keeps the page's left margin instead of centring.

**Preview beside inspector.** The selected thing stays on the left and its inspector sits on the right. The inspector is one component in three placements: a docked 26rem column from 1280px (the page gives up 26rem of right padding), a 26rem right-side panel over a scrim from 768px, and a bottom sheet (max 92dvh) on phones.

**Rhythm.** Home sections are 40px apart (56px from 1024px); a title page's are 40px (48px from 1024px); a section heading sits 16px above its content. Library and Browse stack their header, controls, and grid 20px apart. Inside the inspector, groups are 28px apart with 20px padding. Controls in a row are 12px apart.

**Grids.**
- Library grid: `auto-fill` columns, minimum 8.25rem (9.25rem from 640px), 16px or 20px column gap, 28px row gap. Each card pins its count and strip to its foot so strips align across a row.
- Browse grid: the Library grid's columns and gaps, holding posters.
- Home spotlight: a tinted panel with the cover column beside the text. Cover column 7rem, 12.5rem from 640px, 13.5rem from 1024px, 16rem from 1440px. The ranking sits under the panel and moves beside it (a 20rem column) from 1280px.
- Title page header: the same panel and cover steps, a little wider on desktop (7rem, 12.5rem from 640px, 15rem from 1024px, 17rem from 1440px). Below it, the text column sits beside a 19rem aside from 1024px.
- Shelves that scroll sideways bleed to the page edge, hide their scrollbar, and snap covers to the page margin. Covers are sized so a whole number fit and the row ends on a cover cut at 45%: 2 on phones, 3 from 640px, 4 from 768px, 5 from 1024px, 6 from 1280px, 7 from 1536px.
- Switched list: one column of 6 rows on phones; 12 rows in two columns from 768px and three from 1280px, filled down each column.

**Breakpoints.** 416px (`xs`, paired buttons sit side by side instead of stacked), 640px, 768px (rail replaces bottom bar; sheet becomes side panel; the spotlight's cover strip becomes a named list), 1024px (rail expands; wider margins), 1280px (inspector docks; the ranking moves beside the spotlight), 1440px (the spotlight and title page covers take their widest step), 1536px, 1600px (`3xl`).

**Touch.** Buttons, fields, and icon buttons are 44px tall below 768px and 40px above it. Actions that only appear on hover (the add button on a poster, the shelf arrows) exist for fine pointers only; on touch the same action lives on the title's page.

### Named Rules

**The One Block Rule.** A block is never repeated to show a second set of the same kind. Two formats share one shelf and three charts share one list, each behind a pill switch. A page may hold one shelf of posters per section; it never stacks look-alike rows.

**The Held Frame Rule.** Content that is replaced in place keeps its frame. The spotlight has one height per breakpoint whatever title it shows (the name and summary are clamped to fit beside the cover), so the ranking that drives it never moves under the pointer or the finger.

## Elevation & Depth

Flat at rest. Depth is tonal: Ground, then Layer, then Card, then Raised, each a small step lighter, separated by hairlines. A tinted panel is a tonal step too: a flat fill with no border and no shadow. Nothing in the page flow has a shadow.

**Shadow Vocabulary**
- **Panel shadow** (`0 18px 48px -12px rgb(0 0 0 / 0.7), 0 2px 6px rgb(0 0 0 / 0.4)`): menus, the account prompt, dialogs, and the inspector when it overlays the page. Nothing else.
- **Scrim** (black at 70%): behind dialogs and the overlay inspector. It fades with the swipe as the panel is dragged away.

**The Floating Only Rule.** A shadow means "this is above the page and will go away". The docked inspector, cards, rows, and buttons never cast one.

### Motion

Motion is recorded here because depth and movement are one system in this build. The values live in the sidecar.

- **Press:** everything pressable scales to 0.97 over 160ms. Colour changes take 150ms.
- **Curves:** a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for arrivals and presses, a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`) for the inspector. Transitions name their properties; nothing uses `transition: all`.
- **Durations:** menus and the account prompt 160ms, dialogs and newly arrived thumbnails 220ms (from 96% scale and transparent), the docked inspector 260ms. The overlay inspector takes 400ms to open, follows the finger while swiped, and its exit is shortened by how hard it was flung. Only drawers and dialogs may run past 300ms.
- **Swap:** content replaced in place (the spotlight's title, the switched list) fades in over 160ms from 35% opacity, opacity only. It starts most of the way there, so skimming a ranking never flashes an empty panel. The panel's tint follows over 300ms (ease), and the covers in the phone strip fade between 55% and 100% in 150ms as the choice moves.
- **Nothing plays by itself.** The spotlight changes only when the reader points at, tabs to, or taps a ranked title. Shelves move only when scrolled or stepped, and a step is instant under reduced motion.
- **Hover** changes colour or brightness only (covers brighten to 110%); nothing moves on hover. Pointing at a ranked title swaps the spotlight's content inside its held frame, which is a fade, not travel.
- **Loading** is a slow light sweep across a Card-coloured block (1.4s, linear), not a pulse.
- **Reduced motion:** travel and scale are removed and a 200ms fade stays. Transitions are swapped, not deleted.

## Shapes

Three radii, by size of thing: 12px for controls and covers, 16px for floating panels (menus, the account prompt) and row hover areas, 20px for sheets, dialogs, bordered containers, and tinted panels. Small inner parts step down to stay concentric (9px inside a segmented control, 10px for menu items, 6px for tags and for the small covers in rows and in the phone strip). Fully round is for chips, pills, the avatar, ticks, and the heart badge on a cover.

Borders are 1px hairlines in Line or Line Soft. Covers get a 1px inner ring of white at 8% so dark artwork does not melt into the ground. The only heavier strokes are the 2px lime marks: the focus ring (2px offset, sitting on the border for fields), the selection outline on a cover (2px offset), the active tab underline, and the dashed edge of the import drop zone.

Covers are always 2:3, sized by CSS before the image arrives.

## Components

### Buttons
Solid, compact, bold labels (700), 12px radius. Three sizes: 36px small, 40px medium (44px on phones), 48px large with 1rem text.
- **Primary:** Page Lime with near-black text. Hover lightens, press darkens. One per view. Disabled goes Raised with Ink Off text; loading keeps the lime, hides the label in place, and shows a spinner so the width does not change.
- **Secondary (the default):** Raised with a Line border and white text; hover is Raised Hover.
- **Ghost:** Ink 2 text, no fill; hover gains Raised and white text. For low-weight actions such as Cancel and "Add chapter".
- **Danger:** Red Wash with a 40% red border and red text. Only for actions that delete.
- **Icon button:** a 40px (44px on phones) square, Ink 2 icon, Raised on hover. When it is a toggle that is on, it is Raised with a lime icon.
- All buttons press to 0.97 scale and show the lime focus ring. Disabled secondary, ghost, and danger buttons drop to 45% opacity.

### Fields
Layer fill, Line border, 12px radius, 40px tall (44px on phones), white text, Ink 3 placeholder, lime caret.
- Label above in Label style; an "Optional" note sits at the right of the label in Ink 3.
- Hover: border Ink Off. Focus: border and ring both lime, drawn as one line. Error: red border with a red message below that replaces the hint. Disabled: 50% opacity.
- Selects hide the native arrow and draw a 16px chevron in Ink 2 at the right.

### Segmented control and chips
- **Segmented control:** a Layer track with a Line border and 4px padding; options are 32px (36px on phones). The selected option is a Raised chip with lime text.
- **Chips:** fully round, 32px (36px on phones), Line border, Ink 2 text. On: lime border, Lime Wash fill, lime text.
- **Pill choice:** a few exclusive choices as full pills, one step larger than chips: 36px (40px on phones), 16px side padding, bold Body text, 6px apart. Off: Line border, Ink 2 text; hover takes an Ink Off border and white text. On: lime border, lime text, Lime Wash fill. Each pill is a button that reports whether it is pressed. It is the switch on a shelf (Manga, Manhwa), on a list (Top rated, New series, Just completed), and the format and genre filters on Browse. On phones a switch drops to its own row under the heading; a long filter row scrolls sideways.
- **Genre links:** the same pill at rest, as a link, never lit. On a tinted panel they step down to 32px (36px on phones) with a hairline of white at 15% (35% on hover), because Line would vanish into the tint.

### Navigation
- **Rail:** Layer with a Line Soft right edge. Items are 44px rows with a 20px icon and a bold label. Active: Raised fill, white label, lime icon. The foot holds the account button, which opens a menu, or a "Sign in" row for a visitor.
- **Bottom bar:** Layer with a Line Soft top edge; five slots, icon over a caption-size bold label. Active: white label, lime icon. The fifth slot is "Sign in" for a visitor and "Account" (a menu) for a reader; it is held in place while the session is checked so the row never jumps.
- **Shelf tabs:** bold text links on a Line Soft rule with a count in Ink 3. Active: white text and a 2px lime underline. When the row overflows it scrolls sideways and fades at the side that has more.
- Only sections that work are listed.

### Cover
The one image component: 2:3, 12px radius, inner hairline ring, fades in over 200ms. With no image it shows the title's name in heavy Ink 2 lettering on Raised. A sample title carries a small "Sample" tag at the top left (near-black at 85%, white bold caption); a favourite carries a small round heart badge at the top right. Selected covers get the 2px lime outline. Covers brighten slightly on hover. A catalogue cover fills its frame with its own colour until the image arrives. Small covers in rows and strips use a 6px radius.

### Tinted panel (signature)
The surface a single title is given room on: the Home spotlight and the title page header. 20px radius, no border, no shadow, padding 16px (28px from 640px, 32px from 1024px). The cover's colour arrives as `--tint`; the panel keeps only its hue and chroma at a fixed lightness and mixes it into Layer, and the change between titles takes 300ms. Browsers without relative colour mix 16% of the raw colour into Layer instead. Names and figures stay white. Secondary text uses the tinted grey (`ink-tint`: Ink 2 leaning toward the panel's hue, lightness 0.73, chroma capped at 0.04), falling back to Ink 2. The catalogue supplies the colour; when it gives none the server reads one from the cover (the strongest hue, skipping near-white, near-black, and grey), and with none at all the panel is plain Layer.

### Spotlight and ranking (signature)
One trending title on a tinted panel, and the ranking of six that chooses it.
- **Panel:** cover on the left (it is a second way in, not a tab stop), then the name as the link (three lines on phones, two from 640px), a facts line that starts with the rank ("No. 1 · Manga · 1997 · Ongoing · 91%", two lines at most; the year steps aside below 360px), up to four genres on one line, a summary clamped to three lines (four from 1024px, six from 1440px), and the buttons at the foot: the library action and a neutral "Details", both large.
- **From 768px** the ranking is a named list: rank number, a small cover, the name, and one line of facts. Pointing at or tabbing to a row puts that title in the spotlight; clicking opens it. A finger's first tap selects and its second opens. The row of the title on show has a Layer fill and a lime number; the others have Ink 3 numbers. Under the panel the list reads down two columns of three; from 1280px it is one column beside the panel, spread to the panel's height.
- **Below 768px** the ranking is a strip of six numbered covers, each a button that reports whether it is pressed. The one on show is at full strength with the 2px lime outline and a lime number; the rest sit at 55% opacity with Ink 3 numbers.
- Nothing rotates by itself, and the panel keeps one height per breakpoint.

### Resume lead
For a reader with something to go back to, Home starts with "Continue reading": the last title's cover (5.5rem, 7rem from 640px), its name at Section size, one line of where they stopped, a page strip, and the view's one solid lime button, large, labelled "Continue chapter N" (full width below 416px). Up to two more titles sit beside it as rows with their own strips. While this section is present, or still loading for a signed-in reader, the spotlight's action is neutral, so the lime never appears in one place and then moves.

### Library action
The next real step for a catalogue title, as one large button whose label changes with the reader's state: "Add to Library", then "Import chapters", "Start reading", or "Continue reading". It is the view's lime button unless the view has spent its lime elsewhere, in which case it is a secondary button. A catalogue title never offers reading before the reader has imported chapters for it.

### Poster and shelf
- **Poster:** a cover with the name under it (bold Label, two lines) and one facts line (Caption, Ink 3). The whole poster is the link. A title already kept carries an "In library" tag with a check at the top left (near-black at 85%, white bold Caption, 6px radius). Otherwise, for fine pointers only, a 36px add button (near-black at 85%, 12px radius) appears at the top right on hover or keyboard focus.
- **Shelf:** one row of posters that bleeds to the page margins, snaps to the margin, hides its scrollbar, and ends on a cover cut at 45% so the row says there is more. Fine pointers get back and forward icon buttons beside the heading; each step moves 80% of the row and the buttons disable at the ends. Switching what a shelf holds starts it again from its first cover.
- Posters also fill the Browse grid, where "Show more" (a large secondary button) adds the next page and a plain count sits beside it.

### Switched list
Three charts in the space of one: a ledger of rows under a three-way pill switch. Each row is a small cover, the name, one facts line, and the score at the right in bold Ink 2, on a Line Soft rule with the usual Layer hover. Only "Top rated" is numbered (Ink 3, bold), and it is an ordered list; the other two are plain lists. Changing the switch swaps the rows in place with the swap fade.

### Title page header
A tinted panel holding one title's record, in this order: the name first, as the page heading; the original name if it differs; a facts line (format, status, year) and the credits; genre links; a figures row (reader score, reading lists, chapters, volumes) as bold Section-size values over small labels, skipping any the catalogue lacks; then the library action. For a title not yet kept, one line sits under the button: "Chapters are not included. You read your own files after importing them." For a kept title a line above the button says which shelf it is on, and a neutral "Open in library" joins the action.

### Account prompt
What a visitor gets for pressing Add: a small popover anchored under the pressed button, never a redirect. Raised, Line border, 16px radius, 16px padding, panel shadow, at most 21rem wide, with the menu's motion. A bold one-line heading, one line of Ink 2, then two equal buttons: "Create account" (secondary) and "Sign in" (ghost). Neither is lime, because the view's lime is the button that was pressed. It closes on navigation or when its button leaves the page, and focus returns to that button.

### Catalogue note
Every catalogue screen ends with one small line (Label size, Ink 3, max 46rem) crediting the catalogue's source and saying that PANEL hosts no chapters.

### Page strip (signature)
Progress drawn as the thing it measures. A row of equal ticks with 2px gaps, 6px tall (4px in dense places), fully round ends; ticks behind the reader are lime, the rest are Line. One tick per page or per chapter, capped per placement (48 in the reader header, 32 on Home's lead, 24 in rows, 20 under library covers); past the cap each tick is an equal share. A started run always lights at least one tick and an unfinished one never lights the last. It is announced as one sentence ("Page 5 of 12"). Always paired with the plain count in text.

### Rows and lists
Rows sit directly on the ground, with no card. A pressable row has a hover fill in Layer and a rounded hit area that extends past its content; a selected list row is Raised. The list view has a caption-weight column header on a Line Soft rule. Category links and tabular rows are separated by Line Soft rules, not boxes.

### Inspector
A Layer panel with one title's record: small cover and name, the primary action, shelf and favourite, rating, chapters, notes, facts, then edit and remove at the foot behind a Line Soft rule. Docked, it has a Line Soft left edge and its own close button; as an overlay it has the panel shadow, a scrim, and (on phones) 20px top corners and a 40px handle.

### Menu, dialog, toast
- **Menu:** Raised, Line border, 16px radius, 6px padding, panel shadow. Items are 40px with a 16px icon; the highlighted item is Raised Hover; destructive items are red.
- **Confirm dialog:** Layer, Line border, 20px radius, 24px padding, max 28rem, centred over the scrim. Title, a short consequence in Lead, then Cancel (ghost) and a confirm button that names the action.
- **Toast:** Raised, Line border, 12px radius, bottom right; above the bottom bar on phones.

### States
- **Empty and error states** are left-aligned text, not centred illustrations: a Section heading, one or two Lead sentences in Ink 2 (max 34rem), then the buttons that fix it.
- **Inline error:** Red Wash box with a 40% red border and red text, 12px radius.
- **Skeletons** take the exact shape of what is loading.

## Do's and Don'ts

### Do:
- **Do** keep lime (#b5e61d) to its three jobs: the primary action, the current selection, and progress.
- **Do** give each view one solid lime button, and show selection as lime text or a 2px lime outline on a neutral chip.
- **Do** use the page strip for every reading-progress display, paired with the count in words.
- **Do** use #a0a0a0 and #8c8c8c for readable secondary text, and keep #666666 for disabled labels and decorative marks.
- **Do** build structure from tonal steps and 1px hairlines; put rows and sections straight on the ground.
- **Do** keep covers at 2:3 with a 12px radius and the inner hairline ring.
- **Do** keep controls at 44px on phones and 40px from 768px.
- **Do** press at `scale(0.97)` over 160ms, name transition properties, and keep everything but drawers and dialogs at 300ms or less.
- **Do** swap travel for a 200ms fade under reduced motion.
- **Do** list only sections that work in the navigation.
- **Do** give one title room at a time, on a flat panel tinted from its own cover at fixed lightness, with secondary text in the tinted grey.
- **Do** use a pill switch where a block would otherwise repeat: one shelf for two formats, one list for three charts.
- **Do** hand the lime to the reader's own reading when it competes: "Continue chapter N" is solid, the spotlight's action goes neutral.
- **Do** keep the frame still when content is replaced in place, and fade the new content in from 35% over 160ms.
- **Do** end a shelf on a cut cover, and keep hover-only actions to fine pointers.
- **Do** answer a visitor's Add with the prompt at the button, offering both ways in without lime.
- **Do** say beside the action that chapters are the reader's own files.

### Don't:
- **Don't** use lime for links, hover states, headings, resting icons, or decoration.
- **Don't** put a second solid lime fill beside the primary button.
- **Don't** show reading progress as a percentage ring, a plain bar, or a stat tile.
- **Don't** set body or caption text in #666666.
- **Don't** add an interface colour beyond lime and danger red; cover art supplies the rest.
- **Don't** wrap rows, sections, or figures in bordered cards; a border and fill mean a real container.
- **Don't** put a shadow on anything that is not floating above the page.
- **Don't** use fluid type, a second typeface, or spaced capitals.
- **Don't** move things on hover, use `transition: all`, or delete transitions under reduced motion.
- **Don't** build the streaming-site template: an auto-rotating banner carousel, stacked look-alike cover rows or top lists, stat tiles. One shelf with a switch is the answer to a second row.
- **Don't** let anything rotate or advance by itself; the spotlight moves only when the reader chooses.
- **Don't** put a kicker, eyebrow, or category label above a heading or a title's name.
- **Don't** tint a panel with a gradient, with the cover's own lightness, or with any colour that is not a cover's.
- **Don't** show a "Read" action for a title the reader has no chapters of, or send a visitor to a sign-in wall.
