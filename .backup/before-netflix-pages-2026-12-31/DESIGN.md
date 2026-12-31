---
name: PANEL
description: A dark manga and manhwa catalogue and reader. Open to visitors; the page is a dark room lit by cover artwork.
colors:
  ground: "#0b0b0d"
  layer: "#121215"
  card: "#19191d"
  raised: "#212126"
  raised-hover: "#2b2b31"
  line: "#35353c"
  line-soft: "#232328"
  accent: "#ffb224"
  accent-hover: "#ffc552"
  accent-press: "#e89b0c"
  on-accent: "#0b0b0d"
  accent-wash: "#ffb2241f"
  ink: "#f4f2ed"
  ink-2: "#aba9a4"
  ink-3: "#8f8d89"
  ink-off: "#6a696d"
  danger: "#ff6b5e"
  danger-wash: "#ff6b5e1f"
typography:
  hero-large:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "5.5rem"
    fontWeight: 740
    lineHeight: 1
    letterSpacing: "-0.025em"
  hero:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 740
    lineHeight: 1.03
    letterSpacing: "-0.025em"
  display-large:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 740
    lineHeight: 1.03
    letterSpacing: "-0.025em"
  display:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 740
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  name:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 740
    lineHeight: 1.11
    letterSpacing: "-0.025em"
  rank-numeral:
    fontFamily: "Bricolage Grotesque, Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "7.7rem"
    fontWeight: 800
    lineHeight: 0.76
    letterSpacing: "-0.04em"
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
  section-gap: "56px"
  section-gap-desktop: "80px"
  inspector-pad: "20px"
  stage-pad-phone: "20px"
  stage-pad-tablet: "28px"
  stage-pad-desktop: "36px"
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
  button-primary-on-stage:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.full}"
    padding: "0 24px"
    height: "48px"
  button-primary-on-stage-hover:
    backgroundColor: "#ffffff"
  button-primary-on-stage-active:
    backgroundColor: "{colors.ink-2}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.raised-hover}"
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
  stage:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "36px"
  account-prompt:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "16px"
    width: "336px"
  nav-bar:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    height: "56px"
  nav-bar-bottom:
    backgroundColor: "{colors.layer}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "6px"
    height: "64px"
  nav-item:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  nav-item-active:
    backgroundColor: "#ffffff1a"
    textColor: "{colors.ink}"
  page-strip-tick:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.full}"
    height: "6px"
  page-strip-tick-lit:
    backgroundColor: "{colors.accent}"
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

**Creative North Star: "The Dark Room"**

PANEL is a dark room, and cover artwork is the only bright thing in it. The page is near-black with warm paper-white type. Artwork fills the top of Home and sits behind whichever title is featured, and it fades into the ground through a mask; nothing is laid over it. Words are few, large, and white. PANEL has one colour of its own, amber, which marks the way forward on the dark page, the current selection, progress, and focus. Everything else that has colour is a cover.

The rest is quiet on purpose. Structure comes from hairlines and tonal steps, not from boxes: lists are rows on the ground, sections are a heading and their content, and a panel only gets a border and a fill when it is a real container (the inspector, the filter panel, a dialog). Printed things have small corners (covers 6px, stages and panels 14px); things you press are round (buttons, search, navigation, choices are full pills). Navigation is a pill of smoked glass that floats over the page: across the top from 768px, across the bottom on phones. There is no sidebar. Type is two families on a fixed scale: Bricolage Grotesque for the large lines, Public Sans for everything else.

It refuses the streaming-site template: no auto-rotating banner carousel, no stack of look-alike cover rows or top lists, no gradient laid over a cover, no stat tiles. Where a usual site would repeat a block, PANEL uses a switch: one shelf for two formats, one list for three charts. Trending is one row of covers behind large outlined numerals, and the cover that is pressed is answered on a stage directly under the row. The two earlier looks are kept as anti-references: dark panels with a little cover colour mixed in, and the lime-and-coloured-sheets look with a sidebar that this one replaced on 2026-12-31 (the sheet, its notch, and the colour read from a cover were removed from the code that day).

**Key Characteristics:**
- Near-black ground, paper-white ink, hairline dividers.
- Cover artwork is the light: behind the hero and behind a featured title, masked so it fades to the ground.
- Amber is PANEL's own: the main action on the ground, selection, progress, focus.
- A featured title sits on a stage, a dark panel whose main button is paper-white, so amber never sits against a cover.
- Navigation floats: a glass pill at the top from 768px, at the bottom on phones, with one highlight that slides to the current section.
- A ranked row answered in place: press a cover, its stage opens under the row.
- A switch instead of a repeated block.
- Progress is drawn as the thing it measures: one tick per page or chapter.
- Round to press, nearly square to read: pills for controls, 6px covers, 14px stages and panels.
- A display face for the large lines, a text face for the rest, on a fixed rem scale.
- Flat at rest. Only things that float above the page cast a shadow.
- Phone and desktop are equals: the same row, the same stage, the same inspector, different placement.

## Colors

A near-black neutral ramp with a slight cool cast, warm paper-white ink, one amber, and one warm red for danger. The interface owns no other hue; covers supply the rest.

### Primary
- **Page Amber** (`accent`, #ffb224): the solid primary button on the ground, lit page-strip ticks, the ring around the open cover in the ranked row and that cover's numeral, the selection outline on a library cover, the active tab underline, the active icon in the bottom bar, amber text and outline on a selected chip or pill, the count on a Filters button, the star of the rating mark, the focus ring, the text caret, and text selection. Text on it is `on-accent` (#0b0b0d).
- **Amber Lift** (`accent-hover`, #ffc552) and **Amber Press** (`accent-press`, #e89b0c): hover and pressed states of the primary button on the ground.
- **Amber Wash** (`accent-wash`, amber at 12% alpha): the fill behind a selected chip or pill.

### Neutral
- **Ground** (#0b0b0d): the page, the reader, the text colour on amber, and the lettering of a stage's paper-white button.
- **Layer** (#121215): a stage, the inspector, dialogs, form fields, bordered containers, the hover fill of a row. At 80% over a blur it is the glass of the navigation bars.
- **Card** (#19191d): the cover frame before its image arrives (a catalogue cover shows its own colour there instead), skeletons, a page in the reader before its image arrives.
- **Raised** (#212126): secondary buttons, search fields, the selected chip in a segmented control, the avatar, menus, the account prompt, toasts, the selected list row, the chips for filters in use. **Raised Hover** (#2b2b31) is its hover step.
- **Line** (#35353c): borders on controls and containers, unlit page-strip ticks, the handle on the phone inspector. **Line Soft** (#232328): dividers between regions (tab rail, list rules, the reader's header edge).
- **Ink** (#f4f2ed): names, headings, values, button labels, and the fill of a stage's main button. A little warm, so long sessions are not lit by pure white.
- **Ink 2** (#aba9a4): readable secondary text, resting icons, resting navigation labels.
- **Ink 3** (#8f8d89): the quietest readable text (captions, hints, counts, placeholders, list numbers). It is the darkest grey that still passes 4.5:1 on Card.
- **Ink Off** (#6a696d): disabled labels, the hover border of a field, the resting underline of a text link, and the outline of a closed rank numeral. Never body or caption text.

### Tertiary
- **Signal Red** (`danger`, #ff6b5e) with **Red Wash** (`danger-wash`, 12% alpha): destructive buttons, field errors, inline error messages, destructive menu items.

### Named Rules

**The House Colour Rule.** Amber is PANEL's own colour and nothing else is. It marks the primary action on the ground, the current selection, progress, and focus. Links, hovers, headings, icons at rest, and decoration never use it, and it is never the fill of a panel or a section. The one mark outside those jobs is the star of the rating mark, which is amber wherever a score is shown.

**The One Solid Rule.** A group of buttons carries one solid amber button, and the others are neutral. Selection is shown as amber text or an amber outline on a neutral or washed chip, never as a second solid fill. A disabled primary button drops to Raised with Ink Off text, because its colour is for things that can be pressed; a loading one keeps its colour. For a visitor, Home has two such groups, far apart: the hero and the close.

**The Stage Button Rule.** On a stage the main button is paper-white (Ink fill, Ground lettering; hover pure white, press Ink 2), not amber. A stage can have a cover behind it, and amber would fight the cover. The title page's hero takes the same button for the same reason: its artwork sits behind it. The page strip and the focus ring stay amber on a stage.

**The Unlit Artwork Rule.** Artwork is never darkened by a gradient or tint laid over it. It is masked, so it fades out to the ground toward the words. The ground stays the ground, and the words sit on it, not on the picture.

**The Context Rule.** Shared parts are never told where they are. Button, page strip, and cover read their colours from context values (`--btn-*`, `--btn2-*`, `--strip-on`, `--strip-off`, `--cover-edge`) set once on the page root. A stage swaps only the main button's four values (`--btn-bg`, `--btn-bg-hover`, `--btn-bg-press`, `--btn-fg`); everything else on it is the same as on the ground.

## Typography

**Display font:** Bricolage Grotesque, self-hosted as a variable font (Latin), falling back to Public Sans. It is always set the same way: weight 740, tracking -0.025em. It carries Home's hero line and section headings, a featured title's name, the closing heading, and the Browse and Library page headings. The rank numerals use it at 800 and -0.04em.

**Text font:** Public Sans, self-hosted as a variable font (Latin and Latin Extended, so romanised names keep their macrons), with `ui-sans-serif, system-ui, sans-serif` as fallback. It does every other job at its own spacing; nothing in it is tracked in or out except the wordmark. There is no mono. Numbers that update or line up use tabular figures.

Body weight is 450, not 400: on a near-black ground a slightly heavier regular holds its shape.

### Hierarchy
- **Hero Large** (display, 5.5rem / 5.5rem): Home's hero line from 1536px. Nothing else.
- **Hero** (display, 4.5rem / 4.625rem): Home's hero line from 1280px. Nothing else.
- **Display Large** (display, 3.75rem / 3.875rem): the hero line from 640px; the resume lead's name and the closing heading from 1280px.
- **Display** (display, 3rem / 3.125rem): a featured title's name on wide screens (the open stage from 1280px, the title page from 1024px), and from 640px the resume lead's name, the closing heading, and the Browse and Library page headings.
- **Name** (display, 2.25rem / 2.5rem): the hero line, the closing heading, and the Browse and Library page headings on phones; Home's main section headings and a stage's name from 640px.
- **Rank numeral** (display 800, -0.04em, line-height 0.76): 1.1 times the cover's width, so 7.7rem on phones up to 11.55rem from 1536px. Drawn as a 2px outline. Two-digit numerals drop to 0.86 times the width at -0.07em.
- **Headline** (1.75rem / 2.125rem): in the display face, Home's main section headings and a featured title's name on phones, and Home's smaller section headings from 640px. In Public Sans 630, the headings of form screens (sign in, create account, edit details) and figures (Home's reading totals).
- **Section** (1.375rem / 1.75rem): in the display face, Home's smaller section headings on phones. In Public Sans 630, empty-state and error headings. In Public Sans 900 with -0.02em tracking it is the wordmark in the top bar.
- **Title** (630, 1.125rem / 1.5rem): section headings on a title page, the inspector's title name, dialog titles, headings inside bordered containers; at 600, the rating mark on a title page; at 450, the hero's line of explanation from 640px.
- **Lead** (450, 1rem / 1.5rem, 1.625 for running prose, max about 30rem to 46rem): summaries, descriptions, and empty-state copy; the facts line on a stage (500); the text of large buttons, and of every field on phones (16px stops iOS zooming on focus). At 630 it is the account prompt's heading and the numbers in the rated list; at 600 a name in a "Continue reading" row.
- **Body** (450, 0.875rem / 1.375rem): the default. At 600 for names in rows, button labels, pills, tabs, the top bar's sections, and "See all" links.
- **Label** (600, 0.8125rem / 1.25rem): field labels, small headings inside the inspector, a poster's name, the name under a ranked cover, genre links on a stage; at 450 in Ink 2 or Ink 3 for metadata lines.
- **Caption** (450, 0.75rem / 1.1rem): the facts under a poster, chapter counts under covers; at 600 for bottom-bar labels and the Sample and "In library" tags.

### Named Rules

**The Fixed Scale Rule.** Sizes are fixed rem steps, about 1.2 apart, with two display steps and two hero steps above them. Nothing in the product scales with the viewport; a size only changes at a breakpoint. The two hero steps are only ever Home's hero line. (Two things are sized from their own box, not from the window: a rank numeral from its cover's width, and the lettering on a cover with no image.)

**The Two Faces Rule.** The display face is for the few large lines that lead a view: Home's hero line and section headings, a featured title's name, the closing heading, the Browse and Library page headings, the rank numerals. It is one unit (740, -0.025em) wherever it appears. The headings of form screens (sign in, create account, edit details), headings inside panels, and all running text stay in Public Sans.

**The Weight Rule.** In Public Sans, hierarchy is weight and colour before it is size: 630 for a name or heading, 600 for a label or anything pressable, 450 for prose, and 900 for the wordmark alone. Headings are sentence case; nothing is set in spaced capitals.

**The No Eyebrow Rule.** A section is named by a plain heading and nothing sits above it: no kicker, no category label. Facts go under the name. Where a facts line has to wrap, the dots between facts never open or close a line: each dot belongs to the fact after it and is clipped away at a line's start.

## Layout

**Shell.** From 768px one bar floats at the top: a glass pill 56px tall and at most 86rem wide, 12px below the window's edge, holding the wordmark at the left, the three sections in the middle (Home, Browse, Library), and the catalogue search and the account at the right. It stays in place while the page scrolls under it, and the strip around it lets presses through to the page. Under 768px the bar is at the foot instead: a glass pill 64px tall, at most 28rem wide, 12px from the sides and the bottom (or the safe area, if that is larger), with four equal slots (the three sections, then Sign in for a visitor or Account for a reader). The page keeps 92px of bottom padding on phones so nothing ends up under it. The shell is open to everyone: Home, Browse, and title pages need no account, and Library explains itself to a visitor inside the shell. The chapter view and the sign-in screens sit outside it.

**Content column.** One page wrapper for every screen: max width 88rem, side margins 16px, 24px from 640px, 40px from 1024px; top and bottom 24px, 36px from 1024px. Forms sit in a 42rem column that keeps the page's left margin instead of centring.

**Hero.** Home opens on a hero that runs edge to edge, with its words on the page's margins. It is at least 36rem tall (42rem from 640px; the smaller of 46rem and 88% of the window from 1280px). From 768px it starts under the floating bar, so the artwork reaches the window's top edge. The artwork is a band across the top (52% of the hero, 58% from 768px) fading down into the ground; from 1280px it is the right 62% of the hero, fading left and down. The words sit at the lower left: the heading (at most 10em wide), one line of explanation (at most 30rem), and two large buttons that stack below 416px. On phones a glass row with the wordmark and the search sits at the top of the hero, because phones have no top bar.

**Preview beside inspector.** The selected thing stays on the left and its inspector sits on the right. The inspector is one component in three placements: a docked 26rem column from 1280px (the page gives up 26rem of right padding), a 26rem right-side panel over a scrim from 768px, and a bottom panel (max 92dvh) on phones.

**Browse.** Four parts stacked 20px apart: the page heading in the display face; a toolbar; a row of chips for the filters in use, shown only when there are some; the poster grid. The toolbar is one wrapping row, 12px apart: the search field (it takes the spare width, starting from 16rem), the format pills (All, Manga, Manhwa), a sort select (11rem), and a "Filters" button. On phones the search field and the Filters button share the first row and the format pills take the second; the sort select is shown from 640px, and below that it sits inside the filter panel. Browse opens sorted by "Top rated", the first choice in the sort list; with a search it opens on "Best match". Every choice is kept in the address, so a view can be shared or returned to.

**Rhythm.** Home sections are 56px apart (80px from 1024px); a title page's are 40px (48px from 1024px); a Home section heading sits 20px or 24px above its content. Library and Browse stack their header, controls, and grid 20px apart. Inside the inspector, groups are 28px apart with 20px padding. Controls in a row are 12px apart. A stage is padded 20px, 28px from 640px, 36px on wide screens.

**Grids.**
- Library grid: `auto-fill` columns, minimum 8.25rem (9.25rem from 640px), 16px or 20px column gap, 28px row gap. Each card pins its count and strip to its foot so strips align across a row.
- Browse grid: the Library grid's columns and gaps, holding posters.
- Shelves that scroll sideways bleed to the page edge, hide their scrollbar, and snap covers to the page margin. Covers are sized so a whole number fit and the row ends on a cover cut at 45%: 2 on phones, 3 from 640px, 4 from 768px, 5 from 1024px, 6 from 1280px, 7 from 1536px.
- The ranked row on Home is a shelf whose items are sized by the cover, not by the row: covers are 7rem wide (8.5rem from 640px, 9.5rem from 1024px, 10.5rem from 1536px), and each item is as wide as its numeral plus its cover.
- The open stage on Home is one column: on phones its words start 128px down, under an 11rem band of the title's cover; from 1280px the words keep to the left 60% and the cover fills the right 62%.
- The close on Home ("Keep your place", visitors only) is one column until 1024px, then two (1.15fr and 1fr, 48px apart): the heading and paragraph at the left, the buttons at the right.
- The resume lead in the hero: the cover column beside the text (5.5rem, 8.5rem from 640px, 10rem from 1024px).
- Title page header: a hero that runs edge to edge, with its content on the page's margins and, from 768px, starting under the floating bar. The artwork is a band across the top (16rem, 18rem from 640px, 21rem from 768px, 23rem from 1024px). The content starts inside the band (144px down, 176px from 640px, 224px from 768px, 240px from 1024px) and ends 16px above the page (12px from 1024px). The cover column sits beside the text, both resting on the same foot: the cover is 44% of the width on phones (13rem at most), 13rem from 640px, 15rem from 1024px, with 16px, 28px, then 40px between it and the text. On phones only the name sits beside the cover; the facts, genres, and actions run full width under it. When the artwork is the title's cover, the text column is capped at 34rem from 1280px, because the cover fills the right 62%. Below the hero, the text column sits beside a 19rem aside from 1024px.
- Switched list: one column of 6 rows on phones; 12 rows in two columns of six from 768px and three columns of four from 1280px, filled down each column.

**Breakpoints.** 416px (`xs`, paired buttons sit side by side instead of stacked), 640px, 768px (top bar replaces bottom bar; the inspector becomes a side panel), 1024px (wider margins; the search field appears in the top bar), 1280px (inspector docks; artwork moves to the right side; the hero line takes the Hero step; the chapter list takes two columns), 1536px (the hero line takes Hero Large).

**Touch.** Buttons, fields, and icon buttons are 44px tall below 768px and 40px above it. Actions that only appear on hover (the add button on a poster, the shelf arrows, the zoom inside a cover) exist for fine pointers only; on touch the same action lives on the title's page.

### Named Rules

**The One Block Rule.** A block is never repeated to show a second set of the same kind. Two formats share one shelf and three charts share one list, each behind a pill switch. A page may hold one shelf of posters per section; it never stacks look-alike rows.

**The Held Frame Rule.** Content that is replaced in place keeps its frame. The open stage on Home has one height per breakpoint whatever title it shows: the name always takes two lines of room, the genres line keeps its line, and the summary is clamped to three lines inside a fixed minimum. The page under it holds still while the reader goes through the ranking. What leads Home (the wall and premise, or the reader's last title) waits until the session is known, so the page never opens one way and then rearranges.

**The Answer Under Its Source Rule.** The ranked row is the same at every width: the row stays in place, the pressed cover does not move, and its stage opens directly beneath, 24px below, pushing the page down. The open cover is marked on the row itself, by its amber ring and filled numeral.

## Elevation & Depth

Flat at rest. Depth is tonal: Ground, then Layer, then Card, then Raised, each a small step lighter, separated by hairlines. A stage is not a floating thing: it is a Layer panel in the page flow with no border and no shadow. Nothing in the page flow has a shadow.

**Shadow Vocabulary**
- **Panel shadow** (`0 18px 48px -12px rgb(0 0 0 / 0.7), 0 2px 6px rgb(0 0 0 / 0.4)`): menus, the account prompt, dialogs, and the inspector when it overlays the page.
- **Bar shadow** (`inset 0 0 0 1px rgb(255 255 255 / 0.08), 0 10px 32px -10px rgb(0 0 0 / 0.7)`): the navigation bars, the glass row at the top of Home on phones, and the reader's chapter bar. The inset line is the glass's edge.
- **Glass** (Layer at 80% over `blur(20px) saturate(1.5)`): the same four bars. The blur is what keeps their words readable over covers.
- **Scrim** (black at 70%): behind dialogs and the overlay inspector. It fades with the swipe as the panel is dragged away.

**The Floating Only Rule.** A shadow means "this floats above the page": the navigation bars, menus, the account prompt, dialogs, the overlay inspector. The docked inspector, stages, cards, rows, and buttons never cast one. Glass is for the navigation bars only.

### Motion

Motion is recorded here because depth and movement are one system in this build. The values live in the sidecar.

- **Press:** everything pressable scales to 0.97 over 160ms. Colour changes take 150ms.
- **Curves:** a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for arrivals and presses, a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`) for the inspector. Transitions name their properties; nothing uses `transition: all`.
- **Navigation highlight:** one mark per bar (white at 10%) sits behind the current section and slides to the next one as a spring (0.35s, bounce 0.12). Under reduced motion it changes place without the slide.
- **Hero arrival, once:** the wall of covers fades in over 800ms while settling from 108% scale over 1100ms. The words rise 12px and fade in over 500ms, in reading order, each 70ms after the last. A single cover used as artwork fades in over 500ms.
- **Sections:** lower sections on Home come up 24px and fade in as they are scrolled to, over the first 14rem of their entry. It is tied to the scroll position in CSS, with no script; a browser without scroll timelines shows the page as it is.
- **Open and close:** the stage under the ranked row grows and collapses by its grid row over 220ms (ease-out). It is the one height animation in the product, so it is kept short. Closed, it is hidden from Tab as well, and it keeps its last title while it closes so it never empties on the way.
- **Swap:** content replaced in place (the open stage's title, the switched list) fades in over 160ms from 35% opacity, opacity only. It starts most of the way there, so going through a ranking never flashes an empty stage.
- **Durations elsewhere:** menus and the account prompt 160ms, dialogs 220ms (from 96% scale and transparent), the docked inspector 260ms. The overlay inspector takes 400ms to open, follows the finger while swiped, and its exit is shortened by how hard it was flung. Apart from the hero's one arrival, only drawers and dialogs may run past 300ms.
- **Reader bars:** the reading screen's two bars step aside while the reader scrolls down and come back on the way up, on a tap on the pages (a second tap puts them away), at the end of the chapter, and whenever a bar holds keyboard focus. They stay put in the first 80px of a chapter, and a move under 12px is ignored. Each slides off its own edge: 250ms coming in, 200ms going out, on the ease-out curve. Under reduced motion they fade over 200ms where they stand and are out of reach while hidden.
- **Nothing plays by itself.** The stage changes only when the reader presses a cover. Shelves move only when scrolled or stepped, and a step is instant under reduced motion.
- **Hover** changes colour or brightness (covers brighten to 110%, a ranked name goes from Ink 2 to Ink, a closed numeral's outline goes from Ink Off to Ink 2). Under a mouse, the picture inside a cover also grows to 104% over 300ms; the frame itself does not move, and nothing changes place.
- **Loading** is a slow light sweep across a Card-coloured block (1.4s, linear), not a pulse.
- **Reduced motion:** travel and scale are removed and a 200ms fade stays. The hero fades without settling or rising, sections do not rise, the stage opens at once instead of growing, and presses do not scale. Transitions are swapped, not deleted.

## Shapes

Printed things are nearly square-cornered; things you press are round.

- **Full pill:** buttons, icon buttons, search fields, both navigation bars and their items, chips, pill choices, genre links, the avatar, ticks, the heart badge and the add button on a cover.
- **6px:** covers, at every size a cover is the subject.
- **12px:** form fields, the segmented control's track, toasts, inline errors, and the hover area of a row.
- **14px:** stages, and everything that is a container: menus, the account prompt, dialogs, bordered panels, the top corners of the phone inspector.
- Small inner parts step down: 9px inside a segmented control, 10px for menu items, 4px for tags on a cover and for the small covers in list rows.

Borders are 1px hairlines in Line or Line Soft. Covers get a 1px inner edge (white at 8%) so artwork does not melt into what it sits on. The heavier strokes are 2px marks: the focus ring (amber, 2px offset, sitting on the border for fields), the amber ring around the open cover in the ranked row (3px offset), the outline of a rank numeral, the amber selection outline on a library cover, and the active tab underline.

Covers are always 2:3, sized by CSS before the image arrives. The hero's wall is the one place covers are turned: a grid of covers rotated -7 degrees, every second one dropped 2rem, as decoration behind the words.

## Components

### Buttons
Full pills with 600 labels. Three sizes: 36px small (14px side padding), 40px medium (44px on phones, 20px padding), 48px large (24px padding, 1rem text).
- **Primary:** on the ground, Page Amber with near-black text; hover lightens, press darkens. On a stage, paper-white with near-black text; hover pure white, press Ink 2. Disabled goes Raised with Ink Off text; loading keeps its colour, hides the label in place, and shows a spinner so the width does not change.
- **Secondary (the default):** Raised with a Line border and Ink text; hover is Raised Hover. The same on a stage.
- **Ghost:** Ink 2 text, no fill; hover gains Raised and Ink text. For low-weight actions such as Cancel.
- **Danger:** Red Wash with a 40% red border and red text. Only for actions that delete.
- **Icon button:** a 40px (44px on phones) circle, Ink 2 icon, Raised on hover. When it is a toggle that is on, it is Raised with an amber icon.
- A button is never told where it is: it reads its colours from the context it sits in. All buttons press to 0.97 scale and show the focus ring. Disabled secondary, ghost, and danger buttons drop to 45% opacity.

### Fields
- **Form field:** Layer fill, Line border, 12px radius, 40px tall (44px on phones), Ink text, Ink 3 placeholder, amber caret. Label above in Label style; an "Optional" note sits at the right of the label in Ink 3. Hover: border Ink Off. Focus: border and ring both amber, drawn as one line. Error: red border with a red message below that replaces the hint. Disabled: 50% opacity. Selects hide the native arrow and draw a 16px chevron in Ink 2 at the right.
- **Search field:** a full pill, Raised with no visible border, 40px (44px on phones), a 16px search icon in Ink 2 at the left; hover is Raised Hover; focus draws the amber border and ring. It is the catalogue search: in the top bar from 1024px (16rem wide), in Home's glass row on phones, and on Browse. Submitting it lands on Browse with the results.

### Segmented control and chips
- **Segmented control:** a Layer track with a Line border, 12px radius, and 4px padding; options are 32px (36px on phones). The selected option is a Raised chip with amber text.
- **Chips:** fully round, 32px (36px on phones), Line border, Ink 2 text in 600 Label, 6px apart. On: amber border, Amber Wash fill, amber text. Any number can be on at once: the genres in the filter panel and on the edit form.
- **Pill choice:** a few exclusive choices as full pills, one step larger than chips: 36px (40px on phones), 16px side padding, 600 Body text, 6px apart. Off: Line border, Ink 2 text; hover takes an Ink Off border and Ink text. On: amber border, amber text, Amber Wash fill. Each pill is a button that reports whether it is pressed. It is the switch on a shelf (Manga, Manhwa), on a list (Top rated, New series, Just completed), the format choice on Browse, and the rating and status choices in the filter panel. On phones a switch drops to its own row under the heading; a row that does not fit wraps.
- **Genre links:** the same pill at rest, as a link, never lit. On a stage they step down to 32px (36px on phones) in Label size with Ink text.

### Navigation
- **Top bar (from 768px):** a glass pill, 56px tall, floating 12px below the window's top edge. The wordmark at the left links Home. The three sections (Home, Browse, Library) sit in the middle as 40px pills with 600 Body labels and no icons: Ink 2 at rest, Ink on hover or when current. At the right: the search field from 1024px (below that, a round search icon that goes to Browse; neither is shown on Browse, which has its own field), then the account. A reader gets a round avatar (36px, Raised, their initial) that opens a menu; a visitor gets a "Sign in" secondary button.
- **Bottom bar (phones):** a glass pill, 64px tall, floating 12px above the window's foot; four slots (Home, Browse, Library, then the account), a 20px icon over a caption-size 600 label. Current: Ink label, amber icon. The fourth slot is "Sign in" for a visitor and "Account" (a menu that opens upward) for a reader.
- **Active highlight:** one pill of white at 10% behind the current section, in both bars. It is one shared element per bar, so it slides from the old section to the new one instead of blinking.
- In both bars the account slot is held in place while the session is checked, so the bar never jumps.
- **Shelf tabs:** 600 text links on a Line Soft rule with a count in Ink 3. Active: Ink text and a 2px amber underline. When the row overflows it scrolls sideways and fades at the side that has more.
- Only sections that work are listed. A "Skip to content" link is the first Tab stop.

### Cover
The one image component: 2:3, 6px radius, inner hairline edge. The image fades in over 300ms. With no image it shows the title's name in heavy Ink 2 lettering on Raised, sized to the cover. A sample title carries a small "Sample" tag at the top left (near-black at 85%, Ink 600 Caption, 4px radius); in the library, a favourite carries a small round heart badge at the top right. Covers brighten slightly on hover, and under a mouse the picture grows a little inside its frame. A catalogue cover fills its frame with its own colour until the image arrives. The image is decorative; the name is always in text beside it.

### Artwork (signature)
Cover art used as the picture behind words: the hero's wall of covers, one title's cover cropped wide, or a title's banner. It sits behind the content, takes no presses, and is hidden from screen readers. It is a band across the top of its frame on small screens and the right 62% from 1280px, and it is masked so it fades to nothing toward the words (see the Unlit Artwork Rule). Where words start inside the band, the band's foot shows no picture at all, so they sit on clean ground: on the title page the lowest 26% is clear and the picture is whole from 72% up.
- **Wall:** up to 24 covers from the two popular lists, taken turn about so manga and manhwa mix, in a grid of four columns (six from 640px to 1279px), turned -7 degrees. For a visitor, and for a reader with nothing to resume.
- **Single cover:** the title's cover, filling the frame, cropped toward its upper part. For the resume lead, the open stage, and the title page of a title with no banner.
- **Banner:** a title's own wide artwork from the catalogue, on its title page when it has one. It is already wide, so it stays a band across the top at every width and never moves to the right side.

### Stage (signature)
The surface a single title is given room on: the open title under Home's ranked row. A Layer panel, 14px radius, no border, no shadow, padded 20px (28px from 640px, 36px on wide screens).
- **Type:** the name in the display face; facts in Ink at 500; summaries, genres, credits, and notes under buttons in Ink 2.
- **Parts:** one paper-white primary button, any number of ordinary secondaries, covers and page strips as on the ground.
- **Artwork:** on Home the stage has the title's own cover behind it (an 11rem band across the top; the right 62% from 1280px, where it runs the stage's full height).
- **Title page:** its header is not a panel. It is a hero on the ground with artwork behind it, and it borrows one thing from the stage: the paper-white primary button.
- **Change:** going from one title to the next swaps the content and the artwork in place; the stage does not move or change height.

### Hero
The top of Home. It is one of two things, decided once the session is known.
- **Premise (a visitor):** the heading "Find any series. Read it here." over the wall, one line of explanation in Ink 2 ("An open catalogue of manga and manhwa, with a reader built in."), then "Create account" (amber, large) and "Browse the catalogue" (secondary, large). A signed-in reader with nothing to resume gets a greeting as the heading, the premise as the line under it, and "Browse the catalogue" (amber) with "Open library".
- **Resume lead (a reader with something to go back to):** the last title's cover as the artwork, and in front of it the cover (5.5rem, 8.5rem from 640px, 10rem from 1024px), the name (two lines at most, Headline to Display Large by width), one Lead line of where they stopped, a page strip (at most 28rem wide), then "Continue chapter N" (amber, large) and "Open library". Up to two more titles follow in a "Continue reading" section below the hero, as rows with their own strips, two columns from 768px.

### Ranked row and its stage (signature)
Trending, as one numbered row of covers answered in place.
- **Row:** a shelf of buttons. Each is a cover with its numeral standing beside it at the left, a little behind the cover (the cover overlaps it by about a quarter of its width), and the name under the cover (600 Label, two lines). The whole row is one Tab stop; the arrow keys, Home, and End move along it. Each button reports whether its stage is open.
- **Numerals:** drawn as a 2px outline in Ink Off with no fill; the outline goes Ink 2 on hover.
- **Open cover:** wears a 2px amber ring, 3px off the cover, and its numeral is filled amber; its name is Ink. Closed covers have Ink 2 names.
- **Stage:** opens directly under the row, 24px below it, with the open title's cover as its artwork. In order: the name as the link (two lines of room, Headline to Display by width), the rating mark and then a facts line that starts with the rank ("No. 1 · Manhwa · 2024 · Ongoing"), up to four genres on one line, the summary (three lines), the library action and "Details", both large, and one line: "Chapters come from Asura Scans or MangaDex, when they have them." or, for a kept title, which shelf it is on.
- **Behaviour:** pressing another cover swaps the stage's content without moving it. Pressing the open cover closes the stage. For a visitor the first title starts open; when the reader's own reading leads the page the row starts closed. Nothing opens or advances by itself.

### Close: "Keep your place"
What an account is for, said once at full size at the foot of Home, for visitors only. It sits on the ground with no panel: a display heading (Name, Display from 640px, Display Large from 1280px) and a short paragraph in Ink 2 (Lead, at most 36rem) at the left; at the right "Create account" (amber, large), "Sign in" (secondary, large), and one line in Ink 2 ("An account is free."). A signed-in reader does not get it.

### Library action
The next real step for a catalogue title, as one large primary button whose label changes with the reader's state: "Add to Library", then "Start reading" or "Continue reading", or "Open in library" for a kept title with nothing to read yet. It is the primary of whatever it sits on, which in this build is always a stage, so it is paper-white. On the title page a title not yet kept leads with "Start reading" instead, and "Add to Library" steps down to the secondary beside it (see Title page header).

### Rating mark
How readers score a title, shown the same way wherever a score appears: one filled amber star, then the score out of 10 to one decimal (8.4), in Ink at 600 with tabular figures, 4px apart, never wrapping. The star is as tall as the text beside it (1em), so the mark takes the size of the line it sits on: Caption as the first item of a poster's facts line, Body at the right of a switched-list row, Lead ahead of a stage's facts on Home, Headline in the title page's figures. Screen readers hear one sentence ("Rated 8.4 out of 10"). A title with no score shows no mark, and nothing stands in for it. The rating pills in the filter panel borrow the star at 14px in the pill's own text colour ("8+").

### Poster and shelf
- **Poster:** a cover with the name under it (600 Label, two lines) and one facts line (Caption, Ink 3) that opens with the rating mark, 8px before the facts. The whole poster is the link. A title already kept carries an "In library" tag with a check at the top left (near-black at 85%, Ink 600 Caption, 4px radius). Otherwise, for fine pointers only, a 36px round add button (near-black at 85%) appears at the top right on hover or keyboard focus.
- **Shelf:** one row of posters that bleeds to the page margins, snaps to the margin, hides its scrollbar, and ends on a cover cut at 45% so the row says there is more. Fine pointers get back and forward icon buttons beside the heading; each step moves 80% of the row and the buttons disable at the ends. Switching what a shelf holds starts it again from its first cover.
- Posters also fill the Browse grid, where "Show more" (a large secondary button) adds the next page and a plain count sits beside it. While a changed search or filter is fetched, the grid stays in place at 50% opacity.

### Filters in use
The choices made in the filter panel, as a row of chips between Browse's toolbar and its grid, shown only when there are some. Each is a Raised pill with no border, 32px (36px on phones), Ink text in 600 Label, with a small close mark in Ink 2 at the right; hover is Raised Hover. Pressing a chip removes that filter. One chip per genre, one for the status, one for the rating (with the star), one for the years. The row ends with "Clear all" as plain 600 text in Ink 2. The Filters button carries the same count in amber after its label, and says it in words to screen readers.

### Filter panel
Browse's filters, in the overlay inspector's own drawer: a bottom panel on phones, a 26rem side panel from 768px. Padded 20px (24px from 768px), groups 28px apart, under a "Filters" heading at Title size in Public Sans 630, the same as the inspector's title name. In order: the sort select (below 640px only, where the toolbar has no room for it); the genres as chips, any number at once, with the note "A title must have every genre you pick." (Label, Ink 3); the rating as pills (Any, 7+, 8+, 9+, each with the star); the status as pills (Any, Ongoing, Completed, On hiatus); two selects side by side, "Released from" and "Released up to", which move together so the range is never empty. Each group has a 600 Label name above it. The foot stays in reach however far the panel scrolls: a Line Soft rule over Layer, with "Clear all" (secondary, large, disabled when nothing is chosen) and "Show titles" (amber, large, taking the rest of the row). Every choice applies at once, so "Show titles" only closes the panel.

### Switched list
Three charts in the space of one: a ledger of rows under a three-way pill switch. Each row is a small cover (2.5rem wide, 4px radius), the name, one facts line, and the rating mark at the right, on a Line Soft rule with the usual Layer hover. Only "Top rated" is numbered (Ink 3), and it is an ordered list; the other two are plain lists. Changing the switch swaps the rows in place with the swap fade.

### Title page header
A hero like Home's, holding one title's record on the ground with no panel. Its artwork is the title's banner when it has one, otherwise its cover (see Artwork). The content rises in once, as Home's hero words do. In order: the cover; the name, as the page heading in the display face, and the original name if it differs (Lead, Ink 2); one facts row that opens with the rating mark at Title size, then format, status, year, chapters, and volumes in Ink at 500 (volumes step aside on phones); one line in Ink 2 with the credits and "On N reading lists"; genre links; then the actions, both large. Anything the catalogue lacks is skipped. For a title not yet kept: "Start reading" (primary, so paper-white here) and "Add to Library" (secondary). "Start reading" shows its spinner while the chapter list is fetched and is disabled when there is nothing to read; then one line in Ink 2 under the buttons says why (no chapter source lists the title, or its source only links to the publisher's site, or has no English chapters). For a kept title a line above the buttons says which shelf it is on, and the library action ("Continue reading" or "Start reading") is joined by an "Open in library" secondary. Reading needs no account: a visitor's "Start reading" opens the chapter straight away. "Add to Library" still answers a visitor with the account prompt.

### Chapter list
A title's chapters on its page, under the summary. Its heading carries the count ("Chapters 404", the number in Ink 3 at 500, tabular). Below 1280px it is one column at most 46rem wide; from 1280px the rows fill two columns, 40px apart, row by row, so showing all of them only adds rows below. Newest first; 30 rows, then a secondary button "Show all N chapters". Each row sits on a Line Soft rule with the usual Layer hover and 12px hit area: the chapter's number and name at the left (600 Body, one line), and at the right its state in tabular Label: the page count in Ink 3, "Page 5 of 12" once started, or "Read" in Ink 2 with a small amber check. Under them, the translating group's name when the source gives one (Label, Ink 3). A row the reader has started and not finished also carries a 4px page strip (at most 24 ticks). Until the title is in the reader's library the source's list stands in; for a signed-in reader, opening a chapter adds the title first. A visitor's row opens the chapter with no account, and nothing is saved.
- **Loading:** five 44px bars, 12px radius, 8px apart.
- **Error:** the standard error state with its retry.
- **Empty:** the same sentence that sits beside the disabled button, in Ink 2 Lead, then a text link to the title on its source ("This title on MangaDex"), when a source lists it.
- **Credit:** one line under the list (Label, Ink 3) naming whichever source the title uses ("Chapters are read from Asura Scans." or MangaDex) and, when chapters name their translating group, saying so; it also counts chapters that can only be read on the publisher's site.

### Reading screen
The chapter view sits outside the shell, on Ground, with two bars of its own: the way out above, the way on below.
- **Top bar:** fixed to the window's top edge, Ground with a Line Soft rule under it, 56px tall. A round Home icon button at the left (44px, Ink 2, Raised on hover); the title as the page heading (600 Body, one line) over the chapter's name in Label Ink 2, with the page count beside it in tabular Ink 3 ("5 / 12"); a "Details" secondary button at the right, which opens the title's page. A 4px page strip (at most 48 ticks, 1px gaps) runs the bar's full width along its foot.
- **Chapter bar:** a glass pill floating 12px above the window's foot (or the safe area, if larger), 56px tall, at most 24rem wide, 6px padding, with three equal steps: "Prev", "Chapters", "Next". Each step is a full pill in 600 Body Ink with a 20px chevron (an 18px list icon for Chapters); hover is white at 10%. With nowhere to go a step stays in place in Ink Off, switched off, so the bar keeps its shape. The page keeps room under its last buttons so the bar never covers them.
- **Chapter picker:** "Chapters" opens the overlay inspector's drawer (a bottom panel on phones, a 26rem side panel from 768px), padded 20px. Its head stays in place on Layer while the list moves under it: "Chapters" at Title size, the title's name in Ink 2, and, past 30 chapters, a "Go to chapter" field that narrows the list by number. Rows are newest first, at least 44px tall, 12px radius, Raised on hover, with the chapter's number and name in 600 Body. The chapter being read sits on Raised and says "Reading" in amber 600 Label; the list opens with it in the middle. A read chapter drops to Ink 2 and carries a small amber check with "Read". Loading is six 44px bars; a failed list says so in Ink 2 Lead over a secondary "Try again".
- **Pages:** manhwa is one unbroken strip, at most 45rem wide, with no gaps; manga is at most 56rem wide with 8px between pages.
- The bars step aside while reading (see Motion).

### Reader page
In the reading screen each page is a box on Card at its own shape, so the column does not jump as images load. A page whose size is not known holds a 2:3 box until its image reports its real shape. A page that fails shows, centred in its box, "Page N did not load." (Lead, Ink 2) over a secondary "Try again", which asks for the chapter afresh. A visitor reads in the same view, and under the end-of-chapter buttons one line in Ink 2 says "Your place is not saved. Create an account to keep it.", with the text link's usual underline on "Create an account".

### Account prompt
What a visitor gets for pressing Add: a small popover anchored under the pressed button, never a redirect. Raised, Line border, 14px radius, 16px padding, panel shadow, at most 21rem wide, with the menu's motion. A one-line heading (Lead size, 630), one line of Ink 2, then two equal buttons: "Create account" (secondary) and "Sign in" (ghost). Neither is amber. It closes on navigation or when its button leaves the page, and focus returns to that button.

### Catalogue note
Every catalogue screen ends with one small line (Label size, Ink 3, max 46rem) crediting AniList for names, covers, and summaries, and Asura Scans, MangaDex, and the groups that translate for chapters, and saying that PANEL stores none of them.

### Page strip (signature)
Progress drawn as the thing it measures. A row of equal ticks with 2px gaps, 6px tall (4px in dense places), fully round ends. Ticks behind the reader are amber and the rest are Line, on the ground and on a stage alike. One tick per page or per chapter, capped per placement (48 in the reader header, 32 on Home's lead, 24 in rows, 20 under library covers); past the cap each tick is an equal share. A started run always lights at least one tick and an unfinished one never lights the last. It is announced as one sentence ("Page 5 of 12"). Always paired with the plain count in text.

### Rows and lists
Rows sit directly on the ground, with no card. A pressable row has a hover fill in Layer and a 12px hit area that extends past its content; a selected list row is Raised. The list view has a caption-weight column header on a Line Soft rule. Category links and tabular rows are separated by Line Soft rules, not boxes. Text links are 600 Ink with a 2px underline in Ink Off that turns Ink on hover.

### Inspector
A Layer panel with one title's record: small cover and name, the primary action (amber, full width), shelf and favourite, rating, chapters, notes, facts, then edit and remove at the foot behind a Line Soft rule. A title with nothing to read gets one line in Ink 2 in place of the primary action. Docked, it has a Line Soft left edge and its own close button; as an overlay it has the panel shadow, a scrim, and (on phones) 14px top corners and a 40px handle.

### Menu, dialog, toast
- **Menu:** Raised, Line border, 14px radius, 6px padding, panel shadow. Items are 40px with a 16px icon; the highlighted item is Raised Hover; destructive items are red.
- **Confirm dialog:** Layer, Line border, 14px radius, 24px padding, max 28rem, centred over the scrim. Title, a short consequence in Lead, then Cancel (ghost) and a confirm button that names the action (amber, or the danger button when it deletes).
- **Toast:** Raised, Line border, 12px radius, bottom right; above the bottom bar on phones.

### States
- **Empty and error states** are left-aligned text, not centred illustrations: a Section heading, one or two Lead sentences in Ink 2 (max 34rem), then the buttons that fix it.
- **Inline error:** Red Wash box with a 40% red border and red text, 12px radius.
- **Skeletons** take the exact shape of what is loading, including the ranked row with its numerals and the open stage's height at each breakpoint. The title page loads as a cover-shaped block with two bars beside it and, from 640px, a button-shaped bar, standing where the hero's cover and name will be.

## Do's and Don'ts

### Do:
- **Do** keep amber (#ffb224) as PANEL's own colour: the primary action on the ground, the current selection, progress, and focus.
- **Do** give each group of buttons one solid amber button at most, and show selection as amber text or a 2px amber outline on a neutral chip.
- **Do** give a featured title a stage: a Layer panel (#121215) with a 14px radius, the name in the display face, and a paper-white (#f4f2ed) main button with near-black lettering.
- **Do** put artwork behind words by masking it so it fades to the ground: a band across the top on small screens, the right 62% from 1280px.
- **Do** let shared parts read their colours from context (`--btn-*`, `--btn2-*`, `--strip-*`, `--cover-edge`), so one Button, one PageStrip, and one Cover serve the ground and the stage.
- **Do** answer a ranked cover under its row: the row stays in place, the stage opens 24px beneath it, the open cover wears the amber ring and a filled numeral, and pressing it again closes the stage.
- **Do** float the navigation: a glass pill at the top from 768px and at the bottom on phones, with one highlight that slides to the current section.
- **Do** set the large lines (Home's hero and section headings, a featured title's name, the Browse and Library page headings, the rank numerals) in Bricolage Grotesque at 740 and -0.025em, and everything else in Public Sans.
- **Do** use the page strip for every reading-progress display, paired with the count in words.
- **Do** use #aba9a4 and #8f8d89 for readable secondary text, and keep #6a696d for disabled labels and decorative marks.
- **Do** build structure from tonal steps and 1px hairlines; put rows and sections straight on the ground.
- **Do** keep things you press as full pills, covers at 2:3 with a 6px radius and the inner edge, fields at 12px, stages and containers at 14px.
- **Do** keep controls at 44px on phones and 40px from 768px, and keep the page clear of the floating bottom bar.
- **Do** set Public Sans names and headings at 630, labels and pressable text at 600, prose at 450, at the typeface's own spacing.
- **Do** press at `scale(0.97)` over 160ms, name transition properties, and keep everything but the hero's one arrival, drawers, and dialogs at 300ms or less.
- **Do** swap travel for a 200ms fade under reduced motion.
- **Do** list only sections that work in the navigation.
- **Do** use a pill switch where a block would otherwise repeat: one shelf for two formats, one list for three charts.
- **Do** keep the frame still when content is replaced in place, and fade the new content in from 35% over 160ms.
- **Do** end a shelf on a cut cover, and keep hover-only actions to fine pointers.
- **Do** answer a visitor's Add with the prompt at the button, offering both ways in without amber.
- **Do** say plainly, beside the action, when a title has nothing to read here.
- **Do** show a score as the rating mark: one filled amber star, then the score out of 10 to one decimal, in Ink at 600.

### Don't:
- **Don't** use amber for links, hover states, headings, resting icons (the rating star aside), or decoration, or as the fill of a panel.
- **Don't** put a second solid amber fill beside the primary button, or an amber button on a stage.
- **Don't** lay a gradient or a dark tint over a cover or over artwork; mask the artwork instead.
- **Don't** bring back a sidebar or a navigation rail, or a bar that sits flush against the window's edge.
- **Don't** bring back the earlier looks: bright sheets in a cover's colour with black ink, lime, or dark panels with cover colour mixed in.
- **Don't** put glass or blur on anything but the navigation bars.
- **Don't** show reading progress as a percentage ring, a plain bar, or a stat tile.
- **Don't** set body or caption text in #6a696d.
- **Don't** add an interface colour beyond amber and danger red; covers supply the rest.
- **Don't** wrap rows, sections, or figures in bordered cards; a border and fill mean a real container.
- **Don't** put a shadow on anything that is not floating above the page, a stage included.
- **Don't** use fluid type, a third typeface, the display face for running text or for headings inside panels, or spaced capitals.
- **Don't** round a cover like a control or square off a button; the two shapes say what can be pressed.
- **Don't** move things out of place on hover, use `transition: all`, or delete transitions under reduced motion.
- **Don't** build the streaming-site template: an auto-rotating banner carousel, stacked look-alike cover rows or top lists, stat tiles. One shelf with a switch is the answer to a second row.
- **Don't** let anything rotate, open, or advance by itself; the stage changes only when the reader presses a cover.
- **Don't** put a kicker, eyebrow, or category label above a heading or a title's name.
- **Don't** leave a reading action live for a title with nothing to read here, or send a visitor to a sign-in wall.
