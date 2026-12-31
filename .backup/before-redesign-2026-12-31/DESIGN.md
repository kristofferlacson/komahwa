---
name: PANEL
description: A dark manga and manhwa catalogue and reader. Open to visitors; every title is printed on a sheet of its own cover's colour.
colors:
  ground: "#0b0b0d"
  layer: "#121215"
  card: "#19191d"
  raised: "#212126"
  raised-hover: "#2b2b31"
  line: "#35353c"
  line-soft: "#232328"
  accent: "#b5e61d"
  accent-hover: "#c5f043"
  accent-press: "#a2cf14"
  on-accent: "#0b0b0d"
  accent-wash: "#b5e61d1f"
  ink: "#f4f2ed"
  ink-2: "#aba9a4"
  ink-3: "#8f8d89"
  ink-off: "#6a696d"
  stock: "#d1cdc2"
  sheet-ink: "#0b0b0d"
  danger: "#ff6b5e"
  danger-wash: "#ff6b5e1f"
typography:
  display-large:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 630
    lineHeight: 1.03
  display:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 630
    lineHeight: 1.04
  name:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 630
    lineHeight: 1.11
  headline:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 630
    lineHeight: 1.21
  section:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 630
    lineHeight: 1.27
  title:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 630
    lineHeight: 1.33
  lead:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 450
    lineHeight: 1.5
  body:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 450
    lineHeight: 1.57
  label:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.54
  caption:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 450
    lineHeight: 1.47
rounded:
  cover: "6px"
  control: "12px"
  panel: "14px"
  sheet: "14px"
  full: "9999px"
spacing:
  page-x-phone: "16px"
  page-x-tablet: "24px"
  page-x-desktop: "40px"
  control-gap: "12px"
  section-gap: "48px"
  section-gap-desktop: "64px"
  inspector-pad: "20px"
  sheet-pad-phone: "20px"
  sheet-pad-tablet: "28px"
  sheet-pad-desktop: "36px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-press}"
  button-primary-disabled:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink-off}"
  button-primary-on-sheet:
    backgroundColor: "{colors.sheet-ink}"
    textColor: "{colors.stock}"
    rounded: "{rounded.full}"
    padding: "0 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.raised-hover}"
  button-secondary-on-sheet:
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.full}"
    padding: "0 24px"
    height: "48px"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "40px"
  icon-button:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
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
  search-field:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 16px 0 40px"
    height: "40px"
  search-field-hover:
    backgroundColor: "{colors.raised-hover}"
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
  sheet:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.sheet}"
    padding: "36px"
  sheet-house:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.sheet}"
    padding: "36px"
  account-prompt:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "16px"
    width: "336px"
  nav-item:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 16px"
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
  page-strip-tick-lit-on-sheet:
    backgroundColor: "{colors.sheet-ink}"
  cover:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.cover}"
  menu:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "6px"
  dialog:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
  inspector:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    width: "416px"
    padding: "20px"
---

# Design System: PANEL

## Overview

**Creative North Star: "Black Ink, Coloured Paper"**

PANEL is ink. The page is near-black with warm paper-white type, and colour arrives on sheets. A title that is given room is printed on a sheet: a flat block of bright stock in its own cover's colour, with black text and a black button on it. PANEL has one colour of its own, lime, which marks the way forward on the dark page, the current selection, progress, and the one sheet where PANEL speaks for itself ("Read your own files"). Everything else that has colour is a cover or a sheet made from one.

The rest is quiet on purpose. Structure comes from hairlines and tonal steps, not from boxes: lists are rows on the ground, sections are a heading and their content, and a panel only gets a border and a fill when it is a real container (the inspector, a dialog, the import drop zone). Printed things have small corners (covers 6px, sheets 14px); things you press are round (buttons, search, navigation items, choices are full pills). Type is one family, Public Sans, at its own spacing, on a fixed scale that does not flex with the viewport.

It refuses the streaming-site template: no auto-rotating banner carousel, no stack of look-alike cover rows or top lists, no gradient laid over a cover, no stat tiles. Where a usual site would repeat a block, PANEL uses a switch: one shelf for two formats, one list for three charts. Trending is one numbered row of covers, and the cover that is pressed is answered by a sheet directly under the row. It also refuses its own first look, kept as the anti-reference: dark panels with a little cover colour mixed in, which turned most covers to the same brown.

**Key Characteristics:**
- Near-black ground, paper-white ink, hairline dividers.
- A title given room sits on a flat sheet of its cover's colour, kept light, printed in black ink.
- Lime is PANEL's own: the primary action on the ground, selection, progress, focus, and the one house sheet.
- A ranked row answered in place: press a cover, its sheet opens under the row, joined by a notch.
- A switch instead of a repeated block.
- Progress is drawn as the thing it measures: one tick per page or chapter.
- Round to press, nearly square to read: pills for controls, 6px covers, 14px sheets.
- One typeface on a fixed rem scale; weight carries hierarchy.
- Flat at rest. Only things that float above the page cast a shadow.
- Phone and desktop are equals: the same row, the same sheet, the same inspector, different placement.

## Colors

A near-black neutral ramp with a slight cool cast, warm paper-white ink, one lime, one warm red for danger, and a newsprint stock for sheets that have no cover colour.

### Primary
- **Page Lime** (`accent`, #b5e61d): on the ground, the solid primary button, lit page-strip ticks, the selection outline on a library cover, the active tab underline, the active navigation icon, lime text and outline on a selected chip or pill, the focus ring, the text caret, and text selection. It is also the fill of the house sheet. Text on it is `on-accent` (#0b0b0d).
- **Lime Lift** (`accent-hover`, #c5f043) and **Lime Press** (`accent-press`, #a2cf14): hover and pressed states of the primary button on the ground only.
- **Lime Wash** (`accent-wash`, lime at 12% alpha): the fill behind a selected chip or pill and behind the import drop zone while a file is held over it.

### Secondary
- **Newsprint** (`stock`, #d1cdc2): the colour of a sheet whose cover has no colour to give (grey, missing, or not yet read).
- **Sheet Ink** (`sheet-ink`, #0b0b0d): everything printed on a sheet: text, the primary button's fill, the secondary button's outline, lit page-strip ticks, the focus ring.

### Neutral
- **Ground** (#0b0b0d): the page, the reader, and the text colour on lime.
- **Layer** (#121215): the navigation rail and bottom bar, the inspector, dialogs, form fields, bordered containers, the hover fill of a row.
- **Card** (#19191d): the cover frame before its image arrives (a catalogue cover shows its own colour there instead), skeletons, page thumbnails.
- **Raised** (#212126): secondary buttons, search fields, the selected chip in a segmented control, the active navigation item, menus, the account prompt, toasts, the selected list row. **Raised Hover** (#2b2b31) is its hover step.
- **Line** (#35353c): borders on controls and containers, unlit page-strip ticks on the ground, the sheet handle. **Line Soft** (#232328): dividers between regions (bottom bar edge, tab rail, list rules).
- **Ink** (#f4f2ed): names, headings, values, button labels. A little warm, so long sessions are not lit by pure white.
- **Ink 2** (#aba9a4): readable secondary text and resting icons.
- **Ink 3** (#8f8d89): the quietest readable text (captions, hints, counts, placeholders, closed rank numbers). It is the darkest grey that still passes 4.5:1 on Card.
- **Ink Off** (#6a696d): disabled labels, the hover border of a field, the resting underline of a text link. Never body or caption text.

### Tertiary
- **Signal Red** (`danger`, #ff6b5e) with **Red Wash** (`danger-wash`, 12% alpha): destructive buttons, field errors, inline error messages, destructive menu items.

### Named Rules

**The House Colour Rule.** Lime is PANEL's own colour and nothing else is. On the ground it marks the primary action, the current selection, progress, and focus. As a fill it is the one house sheet, where PANEL says how reading works. Links, hovers, headings, icons at rest, and decoration never use it, and nothing on a sheet is lime: there the same jobs are done in ink.

**The One Solid Rule.** A view carries one solid lime button. Selection is shown as lime text or a lime outline on a neutral or washed chip, never as a second solid fill. A disabled primary button drops to Raised with Ink Off text, because its colour is for things that can be pressed; a loading one keeps its colour. A sheet's primary button is ink, so a sheet never competes for the lime, and a view with the house sheet (Home) carries no lime button at all.

**The Sheet Colour Rule.** The interface owns no hue but lime and danger red. Every other colour comes from a cover, and a sheet is the only surface that borrows one. It keeps the cover's hue and holds the rest light: lightness between 0.76 and 0.86 and chroma between 0.075 and 0.165 in OKLCH. A colour the screen cannot show gives up chroma, never lightness, so black ink has one contrast on every title. A cover with chroma under 0.035, or no colour at all, gets Newsprint. A sheet is flat, never a gradient, and never darkened.

**The Context Rule.** A sheet changes what the shared parts are made of, not which parts are used. Button, page strip, and cover read their colours from context values (`--btn-*`, `--btn2-*`, `--strip-on`, `--strip-off`, `--cover-edge`) that the ground sets one way and a sheet another. Everything on a sheet that is not pure ink is ink mixed into the sheet's own colour: secondary text 76%, the secondary button's outline 46%, hairlines and unlit ticks 22%.

## Typography

**Font:** Public Sans, self-hosted as a variable font (Latin and Latin Extended, so romanised names keep their macrons), with `ui-sans-serif, system-ui, sans-serif` as fallback. One family does every job; there is no display face and no mono. It is set at its own spacing: nothing is tracked in or out except the wordmark. Numbers that update or line up use tabular figures.

Body weight is 450, not 400: on a near-black ground a slightly heavier regular holds its shape.

### Hierarchy
- **Display Large** (630, 3.75rem / 3.875rem): the name on Home's open sheet from 1600px. Nothing else.
- **Display** (630, 3rem / 3.125rem): a title's name on its own sheet from 1024px (the open sheet, the resume lead, the title page header).
- **Name** (630, 2.25rem / 2.5rem): the same names from 640px to 1023px, and the house sheet's heading from 640px.
- **Headline** (630, 1.75rem / 2.125rem): Home's own heading (the premise for a visitor, the greeting for a reader), page titles (Browse, Library, Import, the sign-in heading), a sheet's name on phones, and figures (Home's reading totals, a title page's figures row).
- **Section** (630, 1.375rem / 1.75rem): Home's section headings, rank numbers under the trending covers, empty-state and error headings. At 900 with -0.02em tracking it is the wordmark.
- **Title** (630, 1.125rem / 1.5rem): section headings on a title page, the inspector's title name, dialog titles, headings inside bordered containers.
- **Lead** (450, 1rem / 1.5rem, 1.625 for running prose, max about 36rem to 46rem): summaries, descriptions, and empty-state copy; the facts line on a sheet (500); the text of large buttons, and of every field on phones (16px stops iOS zooming on focus). At 630 it is the account prompt's heading; at 600 a name in a row on a sheet.
- **Body** (450, 0.875rem / 1.375rem): the default. At 600 for names in rows, button labels, pills, tabs, navigation, and "See all" links.
- **Label** (600, 0.8125rem / 1.25rem): field labels, small headings inside the inspector, a poster's name, the name under a ranked cover, genre links on a sheet; at 450 in Ink 2 or Ink 3 for metadata lines.
- **Caption** (450, 0.75rem / 1.1rem): the facts under a poster, chapter counts under covers; at 600 for bottom-navigation labels and the Sample and "In library" tags.

### Named Rules

**The Fixed Scale Rule.** Sizes are fixed rem steps, about 1.2 apart, with two display steps above them. Nothing in the product scales with the viewport; a size only changes at a breakpoint. The two display steps are only ever a title's name on its own sheet.

**The Weight Rule.** Hierarchy is weight and colour before it is size: 630 for a name or heading, 600 for a label or anything pressable, 450 for prose, and 900 for the wordmark alone. Headings are sentence case at the typeface's own spacing; nothing is set in spaced capitals.

**The No Eyebrow Rule.** A section is named by a plain heading and nothing sits above it: no kicker, no category label, no small line over a title's name. Facts go under the name. Where a facts line has to wrap, the dots between facts never open or close a line: each dot belongs to the fact after it and is clipped away at a line's start.

## Layout

**Shell.** From 768px a fixed navigation rail on Layer with no edge line: 232px expanded from 1024px (collapsible by the reader), 72px compact with icons only below that or when collapsed. Under 768px the rail is replaced by a 64px bottom bar with five equal slots (Home, Browse, Library, Import, then Sign in for a visitor or Account for a reader) and safe-area padding. The shell is open to everyone: Home, Browse, and title pages need no account, and Library and Import explain themselves to a visitor inside the shell. The chapter view and the sign-in screens sit outside it.

**Content column.** One page wrapper for every screen: max width 88rem, side margins 16px, 24px from 640px, 40px from 1024px; top and bottom 24px, 36px from 1024px. Forms sit in a 42rem column that keeps the page's left margin instead of centring.

**Preview beside inspector.** The selected thing stays on the left and its inspector sits on the right. The inspector is one component in three placements: a docked 26rem column from 1280px (the page gives up 26rem of right padding), a 26rem right-side panel over a scrim from 768px, and a bottom sheet (max 92dvh) on phones.

**Rhythm.** Home sections are 48px apart (64px from 1024px); a title page's are 40px (48px from 1024px); a Home section heading sits 20px above its content. Library and Browse stack their header, controls, and grid 20px apart. Inside the inspector, groups are 28px apart with 20px padding. Controls in a row are 12px apart. A sheet is padded 20px, 28px from 640px, 36px from 1024px.

**Grids.**
- Library grid: `auto-fill` columns, minimum 8.25rem (9.25rem from 640px), 16px or 20px column gap, 28px row gap. Each card pins its count and strip to its foot so strips align across a row.
- Browse grid: the Library grid's columns and gaps, holding posters.
- Shelves that scroll sideways bleed to the page edge, hide their scrollbar, and snap covers to the page margin. Covers are sized so a whole number fit and the row ends on a cover cut at 45%: 2 on phones, 3 from 640px, 4 from 768px, 5 from 1024px, 6 from 1280px, 7 from 1536px.
- The ranked row on Home is a shelf that shows one more cover at every step (3, 4, 5, 6, 7, 8), so its sheet fits under it.
- A sheet with two halves (the open sheet, the house sheet) is one column until 1024px, then two (1.15fr and 1fr, 48px apart): the name or heading at the left, the summary and buttons at the right. The resume sheet splits 1.4fr and 1fr from 1024px with a hairline between the halves.
- Title page header: the cover column beside the text (7rem, 12.5rem from 640px, 15rem from 1024px, 17rem from 1440px). Below it, the text column sits beside a 19rem aside from 1024px.
- Switched list: one column of 6 rows on phones; 12 rows in two columns of six from 768px and three columns of four from 1280px, filled down each column.

**Breakpoints.** 416px (`xs`, paired buttons sit side by side instead of stacked), 640px, 768px (rail replaces bottom bar; sheet becomes side panel), 1024px (rail expands; wider margins; sheets go to two columns), 1280px (inspector docks), 1440px (the title page cover takes its widest step), 1536px, 1600px (`3xl`, the open sheet's name takes Display Large).

**Touch.** Buttons, fields, and icon buttons are 44px tall below 768px and 40px above it. Actions that only appear on hover (the add button on a poster, the shelf arrows) exist for fine pointers only; on touch the same action lives on the title's page.

### Named Rules

**The One Block Rule.** A block is never repeated to show a second set of the same kind. Two formats share one shelf and three charts share one list, each behind a pill switch. A page may hold one shelf of posters per section; it never stacks look-alike rows. Two sheets never sit back to back either: on Home a shelf separates the open title's sheet from the house sheet.

**The Held Frame Rule.** Content that is replaced in place keeps its frame. The open sheet on Home has one height per breakpoint whatever title it shows: the name always takes two lines of room, the genres line keeps its line, and the summary is clamped (three lines, four from 1024px) inside a fixed minimum. The page under it holds still while the reader goes through the ranking.

**The Answer Under Its Source Rule.** The ranked row is the same at every width: the row stays in place, the pressed cover does not move, and its sheet opens directly beneath, pushing the page down. The notch on the sheet's top edge points at the open cover and follows it while the row scrolls.

## Elevation & Depth

Flat at rest. Depth is tonal: Ground, then Layer, then Card, then Raised, each a small step lighter, separated by hairlines. A sheet is not a depth step: it is a flat block of colour in the page flow with no border and no shadow. Nothing in the page flow has a shadow.

**Shadow Vocabulary**
- **Panel shadow** (`0 18px 48px -12px rgb(0 0 0 / 0.7), 0 2px 6px rgb(0 0 0 / 0.4)`): menus, the account prompt, dialogs, and the inspector when it overlays the page. Nothing else.
- **Scrim** (black at 70%): behind dialogs and the overlay inspector. It fades with the swipe as the panel is dragged away.

**The Floating Only Rule.** A shadow means "this is above the page and will go away". The docked inspector, sheets, cards, rows, and buttons never cast one.

### Motion

Motion is recorded here because depth and movement are one system in this build. The values live in the sidecar.

- **Press:** everything pressable scales to 0.97 over 160ms. Colour changes take 150ms.
- **Curves:** a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for arrivals and presses, a strong ease-in-out (`cubic-bezier(0.77, 0, 0.175, 1)`) for the notch moving across the sheet, a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`) for the inspector. Transitions name their properties; nothing uses `transition: all`.
- **Durations:** menus and the account prompt 160ms, dialogs and newly arrived thumbnails 220ms (from 96% scale and transparent), the docked inspector 260ms. The overlay inspector takes 400ms to open, follows the finger while swiped, and its exit is shortened by how hard it was flung. Only drawers and dialogs may run past 300ms.
- **Sheet colour:** a sheet's colour is a registered colour property (`--sheet`), so it fades from one title's to the next over 200ms (ease) and takes everything mixed from it along: secondary ink, hairlines, the button's lettering.
- **Open and close:** the sheet under the ranked row grows and collapses by its grid row over 220ms (ease-out). It is the one height animation in the product, so it is kept short. Closed, it is hidden from Tab as well, and it keeps its last title while it closes so it never empties on the way.
- **Notch:** slides to the newly chosen cover over 240ms, tracks the cover 1:1 with no transition while the row scrolls, and fades out (150ms) when that cover is scrolled out of the row.
- **Swap:** content replaced in place (the open sheet's title, the switched list) fades in over 160ms from 35% opacity, opacity only. It starts most of the way there, so going through a ranking never flashes an empty sheet.
- **Nothing plays by itself.** The sheet changes only when the reader presses a cover. Shelves move only when scrolled or stepped, and a step is instant under reduced motion.
- **Hover** changes colour or brightness only (covers brighten to 110%, a ranked name goes from Ink 2 to Ink); nothing moves on hover.
- **Loading** is a slow light sweep across a Card-coloured block (1.4s, linear), not a pulse.
- **Reduced motion:** travel and scale are removed and a 200ms fade stays. The sheet still changes colour; its notch stops sliding and it opens at once instead of growing. Transitions are swapped, not deleted.

## Shapes

Printed things are nearly square-cornered; things you press are round.

- **Full pill:** buttons, icon buttons, search fields, navigation items, chips, pill choices, genre links, the avatar, ticks, the heart badge and the add button on a cover.
- **6px:** covers, at every size a cover is the subject.
- **12px:** form fields, the segmented control's track, toasts, inline errors, and the hover area of a row.
- **14px:** sheets, and everything that is a container: menus, the account prompt, dialogs, bordered panels, the import drop zone, the top corners of the phone inspector.
- Small inner parts step down: 9px inside a segmented control, 10px for menu items, 4px for tags on a cover and for the small covers in list rows, 3px for the notch.

Borders are 1px hairlines in Line or Line Soft. Covers get a 1px inner edge so artwork does not melt into what it sits on: white at 8% on the ground, black at 14% on a sheet. The heavier strokes are 2px marks: the focus ring (2px offset, sitting on the border for fields; lime on the ground, ink on a sheet), the ring around the open cover in the ranked row (3px offset, in that title's sheet colour), the lime selection outline on a library cover, the active tab underline, and the dashed edge of the import drop zone.

Covers are always 2:3, sized by CSS before the image arrives. The notch is a 16px square turned 45 degrees, half out of the sheet's top edge, in the sheet's colour.

## Components

### Buttons
Full pills with 600 labels. Three sizes: 36px small (14px side padding), 40px medium (44px on phones, 20px padding), 48px large (24px padding, 1rem text).
- **Primary:** on the ground, Page Lime with near-black text; hover lightens, press darkens. On a sheet, solid ink with lettering in the sheet's own colour; hover and press mix a little of the sheet back in (84% and 92% ink). One per view on the ground, one per sheet. Disabled goes Raised with Ink Off text; loading keeps its colour, hides the label in place, and shows a spinner so the width does not change.
- **Secondary (the default):** on the ground, Raised with a Line border and Ink text; hover is Raised Hover. On a sheet, no fill, an outline of ink at 46%, ink text; hover fills with ink at 10%.
- **Ghost:** Ink 2 text, no fill; hover gains Raised and Ink text. For low-weight actions such as Cancel and "Add chapter". Ground only.
- **Danger:** Red Wash with a 40% red border and red text. Only for actions that delete. Ground only.
- **Icon button:** a 40px (44px on phones) circle, Ink 2 icon, Raised on hover. When it is a toggle that is on, it is Raised with a lime icon.
- A button is never told where it is: it reads its colours from the context it sits in. All buttons press to 0.97 scale and show the focus ring. Disabled secondary, ghost, and danger buttons drop to 45% opacity.

### Fields
- **Form field:** Layer fill, Line border, 12px radius, 40px tall (44px on phones), Ink text, Ink 3 placeholder, lime caret. Label above in Label style; an "Optional" note sits at the right of the label in Ink 3. Hover: border Ink Off. Focus: border and ring both lime, drawn as one line. Error: red border with a red message below that replaces the hint. Disabled: 50% opacity. Selects hide the native arrow and draw a 16px chevron in Ink 2 at the right.
- **Search field:** a full pill, Raised with no visible border, 40px (44px on phones), a 16px search icon in Ink 2 at the left; hover is Raised Hover; focus draws the lime border and ring. It is the catalogue search on Home and Browse.

### Segmented control and chips
- **Segmented control:** a Layer track with a Line border, 12px radius, and 4px padding; options are 32px (36px on phones). The selected option is a Raised chip with lime text.
- **Chips:** fully round, 32px (36px on phones), Line border, Ink 2 text. On: lime border, Lime Wash fill, lime text.
- **Pill choice:** a few exclusive choices as full pills, one step larger than chips: 36px (40px on phones), 16px side padding, 600 Body text, 6px apart. Off: Line border, Ink 2 text; hover takes an Ink Off border and Ink text. On: lime border, lime text, Lime Wash fill. Each pill is a button that reports whether it is pressed. It is the switch on a shelf (Manga, Manhwa), on a list (Top rated, New series, Just completed), and the format and genre filters on Browse. On phones a switch drops to its own row under the heading; a long filter row scrolls sideways.
- **Genre links:** the same pill at rest, as a link, never lit. On a sheet they step down to 32px (36px on phones) in Label size with the sheet's secondary outline and ink text.

### Navigation
- **Rail:** Layer, no edge line. Items are 44px pills with a 20px icon and a 600 label. Active: Raised fill, Ink label, lime icon. Hover: Raised at 60%. The foot holds the account button, which opens a menu, or a "Sign in" item for a visitor. The wordmark sits at the top (the letter P when the rail is compact).
- **Bottom bar:** Layer with a Line Soft top edge; five slots, icon over a caption-size 600 label. Active: Ink label, lime icon. The fifth slot is "Sign in" for a visitor and "Account" (a menu) for a reader; it is held in place while the session is checked so the row never jumps.
- **Shelf tabs:** 600 text links on a Line Soft rule with a count in Ink 3. Active: Ink text and a 2px lime underline. When the row overflows it scrolls sideways and fades at the side that has more.
- Only sections that work are listed.

### Cover
The one image component: 2:3, 6px radius, inner hairline edge, fades in over 200ms. With no image it shows the title's name in heavy Ink 2 lettering on Raised, sized to the cover. A sample title carries a small "Sample" tag at the top left (near-black at 85%, Ink 600 Caption, 4px radius); a favourite carries a small round heart badge at the top right. Covers brighten slightly on hover. A catalogue cover fills its frame with its own colour until the image arrives.

### Sheet (signature)
The surface a single title is given room on: the open title under Home's ranked row, the resume lead, the title page header. A flat block in the cover's colour (see the Sheet Colour Rule), 14px radius, no border, no shadow, padded 20px (28px from 640px, 36px from 1024px).
- **Ink:** names, facts, and figures are Sheet Ink. Secondary text (summaries, genres, credits, notes under buttons) is the sheet's softened ink. Hairlines inside a sheet use the sheet's own line colour.
- **Parts:** one primary button in ink with sheet-coloured lettering, any number of outlined secondaries, a page strip with ink ticks, covers with a dark inner edge. Focus rings and text selection are ink.
- **Colour source:** the catalogue names a colour for most covers. When it gives none, and for a reader's own titles, the colour is read from the cover image in the browser (the strongest hue, skipping near-white, near-black, and grey pixels). Until a colour is known, or if there is none, the sheet is Newsprint.
- **Change:** going from one title to the next fades the sheet's colour over 200ms while the content swaps.

### House sheet (signature)
The same sheet in Page Lime: PANEL speaking for itself. There is one, on Home: "Read your own files". A Name-size heading and a short paragraph at the left; at the right an ink primary button, an outlined secondary, and one line of secondary ink. A visitor gets "Create account" and "Sign in"; a signed-in reader gets "Import files" and "Load sample titles". It is shown until the reader has chapters of their own, then it goes away.

### Ranked row and its sheet (signature)
Trending, as one numbered row of covers answered in place.
- **Row:** a shelf of buttons. Each is a cover with its rank (Section size) and name (600 Label, two lines) under it. The whole row is one Tab stop; the arrow keys, Home, and End move along it. Each button reports whether its sheet is open.
- **Open cover:** wears a 2px ring in its own sheet's colour, 3px off the cover, and its rank number takes the same colour; its name is Ink. Closed covers have Ink 3 numbers and Ink 2 names.
- **Sheet:** opens directly under the row, 24px below it, with the notch pointing at the open cover. At the left, the name as the link (two lines, Headline to Display Large by width), then a facts line that starts with the rank ("No. 1 · Manhwa · 2024 · Ongoing · 81%") and up to four genres on one line. At the right, the summary (three lines, four from 1024px), the library action and an outlined "Details", both large, and one line: "Chapters are not included. You read your own files." or, for a kept title, which shelf it is on.
- **Behaviour:** pressing another cover changes the sheet's colour and content without moving it. Pressing the open cover closes the sheet. For a visitor the first title starts open; when the reader's own reading leads the page the row starts closed. Nothing opens or advances by itself.

### Resume lead
For a reader with something to go back to, Home starts with "Continue reading" on a sheet in the last title's cover colour: the cover (5.5rem, 8.5rem from 640px, 10rem from 1024px), its name (Headline, Name, then Display), one Lead line of where they stopped, a page strip in ink, and an ink primary button, large, labelled "Continue chapter N" (full width below 416px). Up to two more titles sit on the same sheet as rows with their own strips: beside the lead behind a sheet hairline from 1024px, under it below that.

### Library action
The next real step for a catalogue title, as one large primary button whose label changes with the reader's state: "Add to Library", then "Import chapters", "Start reading", or "Continue reading". It is the primary of whatever it sits on, which in this build is always a sheet, so it is ink. A catalogue title never offers reading before the reader has imported chapters for it.

### Poster and shelf
- **Poster:** a cover with the name under it (600 Label, two lines) and one facts line (Caption, Ink 3). The whole poster is the link. A title already kept carries an "In library" tag with a check at the top left (near-black at 85%, Ink 600 Caption, 4px radius). Otherwise, for fine pointers only, a 36px round add button (near-black at 85%) appears at the top right on hover or keyboard focus.
- **Shelf:** one row of posters that bleeds to the page margins, snaps to the margin, hides its scrollbar, and ends on a cover cut at 45% so the row says there is more. Fine pointers get back and forward icon buttons beside the heading; each step moves 80% of the row and the buttons disable at the ends. Switching what a shelf holds starts it again from its first cover.
- Posters also fill the Browse grid, where "Show more" (a large secondary button) adds the next page and a plain count sits beside it.

### Switched list
Three charts in the space of one: a ledger of rows under a three-way pill switch. Each row is a small cover (2.5rem wide, 4px radius), the name, one facts line, and the score at the right in 600 Ink 2, on a Line Soft rule with the usual Layer hover. Only "Top rated" is numbered (Ink 3), and it is an ordered list; the other two are plain lists. Changing the switch swaps the rows in place with the swap fade.

### Title page header
A sheet holding one title's record, in this order: the name first, as the page heading; the original name if it differs; a facts line (format, status, year) and the credits; genre links; a figures row (reader score, reading lists, chapters, volumes) as Headline-size values over small labels, skipping any the catalogue lacks; then the library action. For a title not yet kept, one line sits under the button: "Chapters are not included. You read your own files after importing them." For a kept title a line above the button says which shelf it is on, and an outlined "Open in library" joins the action.

### Account prompt
What a visitor gets for pressing Add: a small popover anchored under the pressed button, never a redirect. Raised, Line border, 14px radius, 16px padding, panel shadow, at most 21rem wide, with the menu's motion. A one-line heading (Lead size, 630), one line of Ink 2, then two equal buttons: "Create account" (secondary) and "Sign in" (ghost). Neither is lime. It closes on navigation or when its button leaves the page, and focus returns to that button.

### Catalogue note
Every catalogue screen ends with one small line (Label size, Ink 3, max 46rem) crediting the catalogue's source and saying that PANEL hosts no chapters.

### Page strip (signature)
Progress drawn as the thing it measures. A row of equal ticks with 2px gaps, 6px tall (4px in dense places), fully round ends. On the ground, ticks behind the reader are lime and the rest are Line; on a sheet they are ink and the sheet's hairline colour. One tick per page or per chapter, capped per placement (48 in the reader header, 32 on Home's lead, 24 in rows, 20 under library covers); past the cap each tick is an equal share. A started run always lights at least one tick and an unfinished one never lights the last. It is announced as one sentence ("Page 5 of 12"). Always paired with the plain count in text.

### Rows and lists
Rows sit directly on the ground, with no card. A pressable row has a hover fill in Layer and a 12px hit area that extends past its content; a selected list row is Raised. A row on a sheet hovers with ink at 10%. The list view has a caption-weight column header on a Line Soft rule. Category links and tabular rows are separated by Line Soft rules, not boxes. Text links are 600 Ink with a 2px underline in Ink Off that turns Ink on hover.

### Inspector
A Layer panel with one title's record: small cover and name, the primary action (lime, full width), shelf and favourite, rating, chapters, notes, facts, then edit and remove at the foot behind a Line Soft rule. Docked, it has a Line Soft left edge and its own close button; as an overlay it has the panel shadow, a scrim, and (on phones) 14px top corners and a 40px handle.

### Menu, dialog, toast
- **Menu:** Raised, Line border, 14px radius, 6px padding, panel shadow. Items are 40px with a 16px icon; the highlighted item is Raised Hover; destructive items are red.
- **Confirm dialog:** Layer, Line border, 14px radius, 24px padding, max 28rem, centred over the scrim. Title, a short consequence in Lead, then Cancel (ghost) and a confirm button that names the action.
- **Toast:** Raised, Line border, 12px radius, bottom right; above the bottom bar on phones.

### States
- **Empty and error states** are left-aligned text, not centred illustrations: a Section heading, one or two Lead sentences in Ink 2 (max 34rem), then the buttons that fix it.
- **Inline error:** Red Wash box with a 40% red border and red text, 12px radius.
- **Skeletons** take the exact shape of what is loading, including the open sheet's height at each breakpoint.

## Do's and Don'ts

### Do:
- **Do** keep lime (#b5e61d) as PANEL's own colour: the primary action on the ground, the current selection, progress, focus, and the house sheet.
- **Do** give each view one solid lime button at most, and show selection as lime text or a 2px lime outline on a neutral chip.
- **Do** print a title that is given room on a sheet of its cover's colour: lightness 0.76 to 0.86, chroma 0.075 to 0.165, giving up chroma before lightness, Newsprint (#d1cdc2) when the cover has no colour.
- **Do** set everything on a sheet in ink (#0b0b0d): text, the primary button with sheet-coloured lettering, the outlined secondary, strip ticks, the focus ring.
- **Do** let shared parts read their colours from context (`--btn-*`, `--btn2-*`, `--strip-*`, `--cover-edge`), so one Button, one PageStrip, and one Cover serve the ground and the sheet.
- **Do** answer a ranked cover under its row: the row stays in place, the sheet opens beneath it with the notch at the open cover, and pressing the open cover closes it.
- **Do** use the page strip for every reading-progress display, paired with the count in words.
- **Do** use #aba9a4 and #8f8d89 for readable secondary text on the ground, and keep #6a696d for disabled labels and decorative marks.
- **Do** build structure from tonal steps and 1px hairlines; put rows and sections straight on the ground.
- **Do** keep things you press as full pills, covers at 2:3 with a 6px radius and the inner edge, fields at 12px, sheets and containers at 14px.
- **Do** keep controls at 44px on phones and 40px from 768px.
- **Do** set names and headings at 630, labels and pressable text at 600, prose at 450, at the typeface's own spacing.
- **Do** press at `scale(0.97)` over 160ms, name transition properties, and keep everything but drawers and dialogs at 300ms or less.
- **Do** swap travel for a 200ms fade under reduced motion.
- **Do** list only sections that work in the navigation.
- **Do** use a pill switch where a block would otherwise repeat: one shelf for two formats, one list for three charts.
- **Do** keep the frame still when content is replaced in place, and fade the new content in from 35% over 160ms.
- **Do** end a shelf on a cut cover, and keep hover-only actions to fine pointers.
- **Do** answer a visitor's Add with the prompt at the button, offering both ways in without lime.
- **Do** say beside the action that chapters are the reader's own files.

### Don't:
- **Don't** use lime for links, hover states, headings, resting icons, or decoration, and don't put lime on a sheet.
- **Don't** put a second solid lime fill beside the primary button, or a lime button on a view that has the house sheet.
- **Don't** darken a cover's colour into a panel, mix it into Layer, or set light text on it. That was the look this one replaced.
- **Don't** fill a sheet with a gradient, or with any colour that is not a cover's, Newsprint, or lime.
- **Don't** set two sheets back to back; put a shelf or a list between them.
- **Don't** show reading progress as a percentage ring, a plain bar, or a stat tile.
- **Don't** set body or caption text in #6a696d.
- **Don't** add an interface colour beyond lime and danger red; covers and their sheets supply the rest.
- **Don't** wrap rows, sections, or figures in bordered cards; a border and fill mean a real container.
- **Don't** put a shadow on anything that is not floating above the page, a sheet included.
- **Don't** use fluid type, a second typeface, tracked-in headings, or spaced capitals.
- **Don't** round a cover like a control or square off a button; the two shapes say what can be pressed.
- **Don't** move things on hover, use `transition: all`, or delete transitions under reduced motion.
- **Don't** build the streaming-site template: an auto-rotating banner carousel, stacked look-alike cover rows or top lists, stat tiles. One shelf with a switch is the answer to a second row.
- **Don't** let anything rotate, open, or advance by itself; the sheet changes only when the reader presses a cover.
- **Don't** put a kicker, eyebrow, or category label above a heading or a title's name.
- **Don't** show a "Read" action for a title the reader has no chapters of, or send a visitor to a sign-in wall.
