---
name: Komahwa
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

# Design System: Komahwa

## Overview

**Creative North Star: "The Dark Room"**

Komahwa is a dark room, and cover artwork is the only bright thing in it. The page is near-black with warm paper-white type. Artwork fills the top of Home and sits behind whichever title is featured, and it fades into the ground through a mask; nothing is laid over it. Words are few, large, and white. Komahwa has one colour of its own, amber, which marks the way forward on the dark page, the current selection, progress, and focus. Everything else that has colour is a cover.

The rest is quiet on purpose. Structure comes from hairlines and tonal steps, not from boxes: lists are rows on the ground, sections are a heading and their content, and a panel only gets a border and a fill when it is a real container (the inspector, the filter panel, a dialog, the chapter list with its own controls, the sign-in form over its artwork). Printed things have small corners (covers 6px, stages and panels 14px); things you press are round (buttons, search, navigation, choices are full pills). Navigation is a pill of smoked glass that floats over the page: across the top from 768px, across the bottom on phones. There is no sidebar. Type is two families on a fixed scale: Bricolage Grotesque for the large lines, Public Sans for everything else.

It refuses the streaming-site template: no auto-rotating banner carousel, no stack of look-alike cover rows or top lists, no gradient laid over a cover, no stat tiles. Where a usual site would repeat a block, Komahwa uses a switch: one shelf for two formats, one list for three charts. Trending is one row of covers behind large outlined numerals, and the cover that is pressed is answered on a stage directly under the row. The two earlier looks are kept as anti-references: dark panels with a little cover colour mixed in, and the lime-and-coloured-sheets look with a sidebar that this one replaced on 2026-12-31 (the sheet, its notch, and the colour read from a cover were removed from the code that day).

**Key Characteristics:**
- Near-black ground, paper-white ink, hairline dividers.
- Cover artwork is the light: behind the hero and behind a featured title, masked so it fades to the ground.
- Amber is Komahwa's own: the main action on the ground, selection, progress, focus.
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
- **Page Amber** (`accent`, #ffb224): the solid primary button on the ground, lit page-strip ticks, the ring around the open cover in the ranked row and that cover's numeral, the selection outline on a library cover, the active tab underline, the active icon in the bottom bar, a switched-on icon on the reader's rail, amber text and outline on a selected chip or pill, the count on a Filters button, the star of the rating mark, the focus ring, the text caret, and text selection. Text on it is `on-accent` (#0b0b0d).
- **Amber Lift** (`accent-hover`, #ffc552) and **Amber Press** (`accent-press`, #e89b0c): hover and pressed states of the primary button on the ground.
- **Amber Wash** (`accent-wash`, amber at 12% alpha): the fill behind a selected chip or pill.

### Neutral
- **Ground** (#0b0b0d): the page, the reader, the text colour on amber, and the lettering of a stage's paper-white button.
- **Layer** (#121215): a stage, the inspector, dialogs, the chapter panel, the About panel, the sign-in panel, form fields, bordered containers, the hover fill of a row. At 80% over a blur it is the glass of the navigation bars.
- **Card** (#19191d): the cover frame before its image arrives (a catalogue cover shows its own colour there instead), skeletons, a page in the reader before its image arrives.
- **Raised** (#212126): secondary buttons, search fields, the selected chip in a segmented control, the avatar, menus, the search suggestions, the account prompt, toasts, the selected list row, the chips for filters in use, the hover fill of a row inside a Layer panel. **Raised Hover** (#2b2b31) is its hover step.
- **Line** (#35353c): borders on controls and containers, unlit page-strip ticks, the handle on the phone inspector. **Line Soft** (#232328): dividers between regions (tab rail, list rules), and the border and inner rules of the chapter panel, the About panel, and the sign-in panel.
- **Ink** (#f4f2ed): names, headings, values, button labels, and the fill of a stage's main button. A little warm, so long sessions are not lit by pure white.
- **Ink 2** (#aba9a4): readable secondary text, resting icons, resting navigation labels.
- **Ink 3** (#8f8d89): the quietest readable text (captions, hints, counts, placeholders, list numbers). It is the darkest grey that still passes 4.5:1 on Card.
- **Ink Off** (#6a696d): disabled labels, the hover border of a field, the resting underline of a text link, and the outline of a closed rank numeral. Never body or caption text.

### Tertiary
- **Signal Red** (`danger`, #ff6b5e) with **Red Wash** (`danger-wash`, 12% alpha): destructive buttons, field errors, inline error messages, destructive menu items.

### Named Rules

**The House Colour Rule.** Amber is Komahwa's own colour and nothing else is. It marks the primary action on the ground, the current selection, progress, and focus. Links, hovers, headings, icons at rest, and decoration never use it, and it is never the fill of a panel or a section. Two marks sit outside those jobs: the star of the rating mark, which is amber wherever a score is shown, and Komahwa's own name, whose mark has an amber strip and whose wordmark ends in amber.

**The One Solid Rule.** A group of buttons carries one solid amber button, and the others are neutral. Selection is shown as amber text or an amber outline on a neutral or washed chip, never as a second solid fill. A disabled primary button drops to Raised with Ink Off text, because its colour is for things that can be pressed; a loading one keeps its colour. For a visitor, Home has two such groups, far apart: the hero and the close.

**The Stage Button Rule.** On a stage the main button is paper-white (Ink fill, Ground lettering; hover pure white, press Ink 2), not amber. A stage can have a cover behind it, and amber would fight the cover. The title page's billboard takes the same button for the same reason: its artwork sits behind it. The page strip and the focus ring stay amber on a stage.

**The Unlit Artwork Rule.** Artwork is never darkened by a gradient or tint laid over it. It is masked, so it fades out to the ground toward the words. The ground stays the ground, and the words sit on it, not on the picture. Where words do have to stand over a picture (a title page's name, original name, and facts, from 640px), the mask holds the picture far back under them and the words carry a soft dark edge of their own; still nothing is laid over the picture.

**The Context Rule.** Shared parts are never told where they are. Button, page strip, and cover read their colours from context values (`--btn-*`, `--btn2-*`, `--strip-on`, `--strip-off`, `--cover-edge`) set once on the page root. A stage swaps only the main button's four values (`--btn-bg`, `--btn-bg-hover`, `--btn-bg-press`, `--btn-fg`); everything else on it is the same as on the ground.

## Typography

**Display font:** Bricolage Grotesque, self-hosted as a variable font (Latin), falling back to Public Sans. It is always set the same way: weight 740, tracking -0.025em. It carries Home's hero line and section headings, a featured title's name, the closing heading, the heading of every screen (Browse, Library, edit details, sign in, create account, a page message), and the title page's section headings. The rank numerals use it at 800 and -0.04em.

**Text font:** Public Sans, self-hosted as a variable font (Latin and Latin Extended, so romanised names keep their macrons), with `ui-sans-serif, system-ui, sans-serif` as fallback. It does every other job at its own spacing; nothing in it is tracked in or out except the wordmark. There is no mono. Numbers that update or line up use tabular figures.

Body weight is 450, not 400: on a near-black ground a slightly heavier regular holds its shape.

### Hierarchy
- **Hero Large** (display, 5.5rem / 5.5rem): Home's hero line from 1536px. Nothing else.
- **Hero** (display, 4.5rem / 4.625rem): Home's hero line and a title page's name from 1280px. Nothing else.
- **Display Large** (display, 3.75rem / 3.875rem): the hero line from 640px; a title page's name from 1024px; the resume lead's name and the closing heading from 1280px.
- **Display** (display, 3rem / 3.125rem): the open stage's name from 1280px, and from 640px a title page's name, the resume lead's name, the closing heading, and the page headings (Browse, Library, edit details, a page message).
- **Name** (display, 2.25rem / 2.5rem): the hero line, the closing heading, a title page's name, and the page headings on phones; Home's main section headings, a stage's name, and the sign-in heading from 640px. A title page's name longer than 28 characters is set one step smaller at every width (Headline on phones, up to Display Large from 1280px).
- **Rank numeral** (display 800, -0.04em, line-height 0.76): 1.1 times the cover's width, so 7.7rem on phones up to 11.55rem from 1536px. Drawn as a 2px outline. Two-digit numerals drop to 0.86 times the width at -0.07em.
- **Headline** (1.75rem / 2.125rem): in the display face, Home's main section headings, the open stage's name, and the sign-in heading on phones, and the smaller section headings on Home and the title page from 640px. In Public Sans 630, figures (Home's reading totals). In Public Sans 900 it is the wordmark on the sign-in screens.
- **Section** (1.375rem / 1.75rem): in the display face, the smaller section headings on Home and the title page on phones, and the chapter panel's heading at every width. In Public Sans 630, empty-state and error headings inside a page. In Public Sans 900 with -0.02em tracking, in capitals, it is the wordmark in the top bar: KOMA in Ink, HWA in amber.
- **Title** (630, 1.125rem / 1.5rem): the inspector's title name, the headings of the filter panel and the chapter picker, dialog titles; at 600, the rating mark on a title page; at 450, the hero's line of explanation from 640px.
- **Lead** (450, 1rem / 1.5rem, 1.625 for running prose, max about 30rem to 46rem): summaries, descriptions, and empty-state copy; the facts line on a stage (500); the text of large buttons, and of every field on phones (16px stops iOS zooming on focus). At 630 it is the account prompt's heading and the numbers in the rated list; at 600 a name in a "Continue reading" row and "Chapter N" in the chapter panel.
- **Body** (450, 0.875rem / 1.375rem): the default. At 600 for names in rows, button labels, pills, tabs, the top bar's sections, and "See all" links.
- **Label** (600, 0.8125rem / 1.25rem): field labels, small headings inside the inspector, a poster's name, the name under a ranked cover; at 450 in Ink 2 or Ink 3 for metadata lines.
- **Caption** (450, 0.75rem / 1.1rem): the facts under a poster, chapter counts under covers; at 600 for bottom-bar labels and the Sample and "In library" tags.

### Named Rules

**The Fixed Scale Rule.** Sizes are fixed rem steps, about 1.2 apart, with two display steps and two hero steps above them. Nothing in the product scales with the viewport; a size only changes at a breakpoint. The two hero steps are for a hero's one line only: Home's hero line, and at the lower step a title page's name. (Two things are sized from their own box, not from the window: a rank numeral from its cover's width, and the lettering on a cover with no image.)

**The Two Faces Rule.** The display face is for the few large lines that lead a view: Home's hero line and section headings, a featured title's name, the closing heading, the heading of every screen (Browse, Library, edit details, sign in, create account, a page message), the section headings on Home and the title page (the chapter panel's "N Chapters" among them), the rank numerals. It is one unit (740, -0.025em) wherever it appears. Headings inside the inspector, a drawer, or a dialog, empty and error headings inside a page, and all running text stay in Public Sans.

**The Weight Rule.** In Public Sans, hierarchy is weight and colour before it is size: 630 for a name or heading, 600 for a label or anything pressable, 450 for prose, and 900 for the wordmark alone. Headings are sentence case; nothing is set in spaced capitals.

**The No Eyebrow Rule.** A section is named by a plain heading and nothing sits above it: no kicker, no category label. Facts go under the name. Where a facts line has to wrap, the dots between facts never open or close a line: each dot belongs to the fact after it and is clipped away at a line's start.

## Layout

**Shell.** From 768px one bar floats at the top: a glass pill 56px tall and at most 86rem wide, 12px below the window's edge, holding the wordmark at the left, the three sections in the middle (Home, Browse, Library), and the catalogue search and the account at the right. It stays in place while the page scrolls under it, and the strip around it lets presses through to the page. Under 768px the bar is at the foot instead: a glass pill 64px tall, at most 28rem wide, 12px from the sides and the bottom (or the safe area, if that is larger), with four equal slots (the three sections, then Sign in for a visitor or Account for a reader). The page keeps 92px of bottom padding on phones so nothing ends up under it. The shell is open to everyone: Home, Browse, and title pages need no account, and Library explains itself to a visitor inside the shell. The reading screen and the sign-in screens sit outside it.

**Content column.** One page wrapper for every screen: max width 88rem, side margins 16px, 24px from 640px, 40px from 1024px; top and bottom 24px, 36px from 1024px. Forms sit in a 42rem column that keeps the page's left margin instead of centring.

**Hero.** Home opens on a hero that runs edge to edge, with its words on the page's margins. It is at least 36rem tall (42rem from 640px; the smaller of 46rem and 88% of the window from 1280px). From 768px it starts under the floating bar, so the artwork reaches the window's top edge. The artwork is a band across the top (52% of the hero, 58% from 768px) fading down into the ground; from 1280px it is the right 62% of the hero, fading left and down. The words sit at the lower left: the heading (at most 10em wide), one line of explanation (at most 30rem), and two large buttons that stack below 416px. On phones a glass row with the wordmark and the search sits at the top of the hero, because phones have no top bar.

**Preview beside inspector.** The selected thing stays on the left and its inspector sits on the right. The inspector is one component in three placements: a docked 26rem column from 1280px (the page gives up 26rem of right padding), a 26rem right-side panel over a scrim from 768px, and a bottom panel (max 92dvh) on phones.

**Browse.** Four parts stacked 20px apart: the page heading in the display face; a toolbar; a row of chips for the filters in use, shown only when there are some; the poster grid. The toolbar is one wrapping row, 12px apart: the search field (it takes the spare width, starting from 16rem), the format pills (All, Manga, Manhwa), a sort select (11rem), and a "Filters" button. On phones the search field and the Filters button share the first row and the format pills take the second; the sort select is shown from 640px, and below that it sits inside the filter panel. Browse opens sorted by "Top rated", the first choice in the sort list; with a search it opens on "Best match". Every choice is kept in the address, so a view can be shared or returned to.

**Rhythm.** Home sections are 56px apart (80px from 1024px); a title page's are 48px (56px from 1024px); a Home section heading sits 20px or 24px above its content. Library and Browse stack their header, controls, and grid 20px apart. Inside the inspector, groups are 28px apart with 20px padding. Controls in a row are 12px apart. A stage is padded 20px, 28px from 640px, 36px on wide screens.

**Grids.**
- Library grid: `auto-fill` columns, minimum 8.25rem (9.25rem from 640px), 16px or 20px column gap, 28px row gap. Each card pins its count and strip to its foot so strips align across a row.
- Browse grid: the Library grid's columns and gaps, holding posters.
- Shelves that scroll sideways bleed to the page edge, hide their scrollbar, and snap covers to the page margin. Covers are sized so a whole number fit and the row ends on a cover cut at 45%: 2 on phones, 3 from 640px, 4 from 768px, 5 from 1024px, 6 from 1280px, 7 from 1536px.
- The ranked row on Home is a shelf whose items are sized by the cover, not by the row: covers are 7rem wide (8.5rem from 640px, 9.5rem from 1024px, 10.5rem from 1536px), and each item is as wide as its numeral plus its cover.
- The open stage on Home is one column: on phones its words start 128px down, under an 11rem band of the title's cover; from 1280px the words keep to the left 60% and the cover fills the right 62%.
- The close on Home ("Keep your place", visitors only) is one column until 1024px, then two (1.15fr and 1fr, 48px apart): the heading and paragraph at the left, the buttons at the right.
- The resume lead in the hero: the cover column beside the text (5.5rem, 8.5rem from 640px, 10rem from 1024px).
- Title page header: a billboard that runs edge to edge, with its content on the page's margins and, from 768px, starting under the floating bar. The artwork is a band across the top at every width (22rem, 24rem from 640px, 27rem from 768px, 30rem from 1024px). The content starts inside the band (80px down, 112px from 640px, 160px from 768px). On phones it is one column: the cover alone in the middle, 54% of the width (15rem at most), then the words 24px under it. From 640px it is two columns, both starting at the same top: the cover (13rem, 15rem from 1024px; 28px, then 40px from the text) and one column of words beside it, at most 46rem wide, holding everything said about the title down to the summary and the genres. Below the billboard, the chapter panel sits beside a 19rem About panel from 1024px, 56px apart, and the About panel stays in view 96px from the window's top while a long chapter list scrolls; then "More like this" and the catalogue note.
- Sign-in screens: one panel, at most 27rem wide, centred in the window over the wall of covers, with the wordmark at the top left.
- Page message (a screen that is only a message): set like Home's hero, at least 34rem tall with its words at the foot; from 1280px the smaller of 42rem and 88% of the window, words centred in the height. From 768px it starts under the floating bar.
- Switched list: one column of 6 rows on phones; 12 rows in two columns of six from 768px and three columns of four from 1280px, filled down each column.

**Breakpoints.** 416px (`xs`, paired buttons sit side by side instead of stacked), 640px (a title page's words move beside its cover, and its banner is held back under them), 768px (top bar replaces bottom bar; the inspector becomes a side panel), 1024px (wider margins; the search field appears in the top bar), 1280px (inspector docks; artwork moves to the right side; the hero line and a title page's name take the Hero step), 1536px (the hero line takes Hero Large).

**Touch.** Buttons, fields, and icon buttons are 44px tall below 768px and 40px above it. Actions that only appear on hover (the add button on a poster, the shelf arrows, the zoom inside a cover) exist for fine pointers only; on touch the same action lives on the title's page.

### Named Rules

**The One Block Rule.** A block is never repeated to show a second set of the same kind. Two formats share one shelf and three charts share one list, each behind a pill switch. A page may hold one shelf of posters per section; it never stacks look-alike rows.

**The Held Frame Rule.** Content that is replaced in place keeps its frame. The open stage on Home has one height per breakpoint whatever title it shows: the name always takes two lines of room, the genres line keeps its line, and the summary is clamped to three lines inside a fixed minimum. The page under it holds still while the reader goes through the ranking. What leads Home (the wall and premise, or the reader's last title) waits until the session is known, so the page never opens one way and then rearranges.

**The Answer Under Its Source Rule.** The ranked row is the same at every width: the row stays in place, the pressed cover does not move, and its stage opens directly beneath, 24px below, pushing the page down. The open cover is marked on the row itself, by its amber ring and filled numeral.

## Elevation & Depth

Flat at rest. Depth is tonal: Ground, then Layer, then Card, then Raised, each a small step lighter, separated by hairlines. A stage is not a floating thing: it is a Layer panel in the page flow with no border and no shadow. Nothing in the page flow has a shadow, except the two things that stand in front of artwork: the cover on a title page's billboard and the sign-in panel.

**Shadow Vocabulary**
- **Panel shadow** (`0 18px 48px -12px rgb(0 0 0 / 0.7), 0 2px 6px rgb(0 0 0 / 0.4)`): menus, the search suggestions, the account prompt, dialogs, the inspector when it overlays the page, the cover on a title page's billboard, and the sign-in panel.
- **Bar shadow** (`inset 0 0 0 1px rgb(255 255 255 / 0.08), 0 10px 32px -10px rgb(0 0 0 / 0.7)`): the navigation bars, the glass row at the top of Home on phones, and the reader's three bars. The inset line is the glass's edge.
- **Glass** (Layer at 80% over `blur(20px) saturate(1.5)`): the same bars. The blur is what keeps their words readable over covers.
- **Text edge** (`0 1px 2px rgb(0 0 0 / 0.55), 0 2px 22px rgb(0 0 0 / 0.5)`, as a text shadow): words set over a picture. It is a legibility device, not depth: a bright patch behind a letter does not swallow it. Only for words that stand over artwork (a title page's name, original name, and facts row); never on words that sit on the ground or on a panel.
- **Scrim** (black at 70%): behind dialogs and the overlay inspector. It fades with the swipe as the panel is dragged away.

**The Floating Only Rule.** A shadow means "this floats above the page": the navigation bars, menus, the account prompt, dialogs, the overlay inspector. Two things that stand in front of artwork take the same shadow: the cover on a title page's billboard and the sign-in panel. The docked inspector, stages, the chapter panel, cards, rows, and buttons never cast one. Glass is for the navigation bars only, which includes the reading screen's three bars.

### Motion

Motion is recorded here because depth and movement are one system in this build. The values live in the sidecar.

- **Press:** everything pressable scales to 0.97 over 160ms. Colour changes take 150ms.
- **Curves:** a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for arrivals and presses, a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`) for the inspector. Transitions name their properties; nothing uses `transition: all`.
- **Navigation highlight:** one mark per bar (white at 10%) sits behind the current section and slides to the next one as a spring (0.35s, bounce 0.12). Under reduced motion it changes place without the slide.
- **Hero arrival, once:** the wall of covers fades in over 800ms while settling from 108% scale over 1100ms. The words rise 12px and fade in over 500ms, in reading order, each 70ms after the last. A title page's billboard arrives the same way (cover and name, facts, actions, summary), and so do the sign-in panel and a page message, in one beat. A single cover or banner used as artwork fades in over 500ms.
- **Sections:** lower sections on Home come up 24px and fade in as they are scrolled to, over the first 14rem of their entry. It is tied to the scroll position in CSS, with no script; a browser without scroll timelines shows the page as it is.
- **Open and close:** the stage under the ranked row grows and collapses by its grid row over 220ms (ease-out). It is the one height animation in the product, so it is kept short. Closed, it is hidden from Tab as well, and it keeps its last title while it closes so it never empties on the way.
- **Swap:** content replaced in place (the open stage's title, the switched list) fades in over 160ms from 35% opacity, opacity only. It starts most of the way there, so going through a ranking never flashes an empty stage.
- **Saved:** the check beside "Added to your library" is drawn in, over 260ms on the ease-out curve, 80ms after it appears. It is the one flourish in the library drawer, and it marks the moment the title is safe.
- **Durations elsewhere:** menus and the account prompt 160ms (the search suggestions have no entrance at all: they answer typing, and typing never waits on motion), dialogs 220ms (from 96% scale and transparent), the docked inspector 260ms. The overlay inspector takes 400ms to open, follows the finger while swiped, and its exit is shortened by how hard it was flung. Apart from the hero's one arrival, only drawers and dialogs may run past 300ms.
- **Reader bars:** the reading screen's three bars step aside while the reader scrolls down and come back on the way up, on a tap on the pages (a second tap puts them away), at the end of the chapter, and whenever a bar holds keyboard focus. They stay put in the first 80px of a chapter, and a move under 12px is ignored. Each leaves by its own edge and goes 24px past it: the top bar up, the rail to the right, the chapter stepper down on phones and up from 768px. 250ms coming in, 200ms going out, on the ease-out curve. Under reduced motion they fade over 200ms where they stand and are out of reach while hidden.
- **Auto-scroll:** in the reading screen the page can move on by itself, at 110px a second, only after the reader switches it on from the rail. It stops at a tap on the pages, at the end of the chapter, or when the chapter picker opens. A toast says how to stop it, because the rail leaves as soon as the page moves.
- **Nothing plays by itself.** The stage changes only when the reader presses a cover, and auto-scroll runs only while the reader has it switched on. Shelves move only when scrolled or stepped, and a step is instant under reduced motion.
- **Hover** changes colour or brightness (covers brighten to 110%, a ranked name goes from Ink 2 to Ink, a closed numeral's outline goes from Ink Off to Ink 2). Under a mouse, the picture inside a cover also grows to 104% over 300ms; the frame itself does not move, and nothing changes place.
- **Loading** is a slow light sweep across a Card-coloured block (1.4s, linear), not a pulse.
- **Reduced motion:** travel and scale are removed and a 200ms fade stays. The hero fades without settling or rising, sections do not rise, the stage opens at once instead of growing, the check is simply there, and presses do not scale. Transitions are swapped, not deleted.

## Shapes

Printed things are nearly square-cornered; things you press are round.

- **Full pill:** buttons, icon buttons, search fields, both navigation bars and their items, the reader's three bars and their items, chips, pill choices, genre links, the avatar, ticks, the heart badge and the add button on a cover.
- **6px:** covers, at every size a cover is the subject.
- **12px:** form fields, the segmented control's track, toasts, inline errors, and the hover area of a row.
- **14px:** stages, and everything that is a container: menus, the search suggestions, the account prompt, dialogs, the chapter panel, the About panel, the sign-in panel, the top corners of the phone inspector.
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
- **Search field:** a full pill, Raised with no visible border, 40px (44px on phones), a 16px search icon in Ink 2 at the left; hover is Raised Hover; focus draws the amber border and ring. It is the catalogue search: in the top bar from 1024px (16rem wide), in Home's glass row on phones, and on Browse. Submitting it lands on Browse with the results. Outside Browse it suggests titles as a name is typed (see Search suggestions).

### Search suggestions
What the catalogue search offers under its field once two letters are typed, outside Browse. A popup on the menu's surface (Raised, Line border, 14px radius, 6px padding, panel shadow), 8px under the field and aligned to its left edge, as wide as the field and never under 22rem, at most 28rem tall. Up to five titles, each a row with a small cover (2.25rem wide, 4px radius), the name (600 Body, one line) over format, year, and status (Label, Ink 2; or "Also called …" when the title was found under a name the row does not show), a mature title's mark first and in plain words, and the rating mark at Label size at the right. A last row, "See all results for …", behind a 16px search icon in Ink 2, opens Browse with the search; so does Enter. Rows have the menu item's 10px radius, and the highlighted row is Raised Hover. With no rows to show, one line of Body in Ink 2 says why: "Searching…" beside a small spinner, "No title matches …", or the error. Choosing a title opens its page, and the field is empty there; a locked title asks the reader's age first, over the page they are on (see Age question), and a no leaves the field as it was. It appears at once, with no entrance.

### Segmented control and chips
- **Segmented control:** a Layer track with a Line border, 12px radius, and 4px padding; options are 32px (36px on phones). The selected option is a Raised chip with amber text. The options are equally wide until a label needs more room than its share; then that one takes what it needs.
- **Chips:** fully round, 32px (36px on phones), Line border, Ink 2 text in 600 Label, 6px apart. On: amber border, Amber Wash fill, amber text. Any number can be on at once: the genres in the filter panel and on the edit form.
- **Pill choice:** a few exclusive choices as full pills, one step larger than chips: 36px (40px on phones), 16px side padding, 600 Body text, 6px apart. Off: Line border, Ink 2 text; hover takes an Ink Off border and Ink text. On: amber border, amber text, Amber Wash fill. Each pill is a button that reports whether it is pressed. It is the switch on a shelf (Manga, Manhwa), on a list (Top rated, New series, Just completed), the format choice on Browse, and the rating and status choices in the filter panel. On phones a switch drops to its own row under the heading; a row that does not fit wraps.
- **Genre links:** the same pill at rest, as a link, never lit (Home's "Browse by genre"). On a title page the genres are not pills: they are one line of text links (see Title page header).

### Navigation
- **Top bar (from 768px):** a glass pill, 56px tall, floating 12px below the window's top edge. The wordmark at the left links Home. The three sections (Home, Browse, Library) sit in the middle as 40px pills with 600 Body labels and no icons: Ink 2 at rest, Ink on hover or when current. At the right: the search field from 1024px (below that, a round search icon that goes to Browse; neither is shown on Browse, which has its own field), then Continue, then the account. Continue opens the library drawer: a 40px pill with a 20px book-and-ribbon icon and a 600 Body label, Ink 2 at rest, Ink on white at 10% on hover. Below 1280px only the icon shows; the label stays for screen readers. A reader gets a round avatar (36px, Raised, their initial) that opens a menu (Mature series, the sample titles, Sign out); a visitor gets a "Sign in" secondary button.
- **Bottom bar (phones):** a glass pill, 64px tall, floating 12px above the window's foot; five slots (Home, Browse, Continue, Library, then the account), a 20px icon over a caption-size 600 label. Current: Ink label, amber icon. Continue sits in the middle, under the thumb. It opens the library drawer over the page, so it is never the current section. The last slot is "Sign in" for a visitor and "Account" (a menu that opens upward) for a reader.
- **Active highlight:** one pill of white at 10% behind the current section, in both bars. It is one shared element per bar, so it slides from the old section to the new one instead of blinking.
- In both bars the account slot is held in place while the session is checked, so the bar never jumps.
- **Shelf tabs:** 600 text links on a Line Soft rule with a count in Ink 3. Active: Ink text and a 2px amber underline. When the row overflows it scrolls sideways and fades at the side that has more.
- Only sections that work are listed. A "Skip to content" link is the first Tab stop.

### Mark and wordmark
The mark is a K made of three panels: a tall amber strip with 14-in-512 corners (a manhwa scroll) as the stem, and two slanted paper-white panels (manga) as the arms, with gutters between all three. It never changes colour and is never outlined. On its own it sits on a Ground tile with rounded corners: the browser tab and the home-screen icon. Beside the name it has no tile, is 1.05 times the text's height, and sits 0.4em before the wordmark. The wordmark is one word in capitals, Public Sans 900, -0.02em: KOMA in Ink and HWA in amber. It appears in the top bar, in the glass row at the top of Home on phones, at the top left of the sign-in screens, and alone at 60% while the app starts.

### Cover
The one image component: 2:3, 6px radius, inner hairline edge. The image fades in over 300ms, small at first; on a sharper screen a better one takes its place while the cover is on screen, three covers at a time, with no fade. With no image it shows the title's name in heavy Ink 2 lettering on Raised, sized to the cover. A sample title carries a small "Sample" tag at the top left (near-black at 85%, Ink 600 Caption, 4px radius); in the library, a favourite carries a small round heart badge at the top right. A mature title carries its mark at the bottom left (see Mature mark). Covers brighten slightly on hover, and under a mouse the picture grows a little inside its frame. A catalogue cover fills its frame with its own colour until the image arrives. The image is decorative; the name is always in text beside it.

### Artwork (signature)
Cover art used as the picture behind words: the wall of covers, one title's cover cropped wide, or a title's banner. It sits behind the content, takes no presses, and is hidden from screen readers. It is a band across the top of its frame on small screens and the right 62% from 1280px, and it is masked so it fades to nothing toward the words (see the Unlit Artwork Rule). Where words start inside the band, the band's foot shows no picture at all, so they sit on clean ground: the lowest 20% on a page message, the lowest 8% on a title page (14% from 640px), where the picture is whole from 80% up (94% from 640px).
- **Wall:** up to 24 covers from the two popular lists, taken turn about so manga and manhwa mix, in a grid of four columns (six from 640px to 1279px), turned -7 degrees. On Home for a visitor and for a reader with nothing to resume, and behind a page message. Behind the sign-in panel it fills the whole window at 40% strength, fading down the page, and stays a band at every width.
- **Single cover:** the title's cover, filling the frame, cropped toward its upper part. For the resume lead and the open stage. On the title page of a title with no banner it stands in for the banner at half strength, so the cover in front leads.
- **Banner:** a title's own wide artwork from the catalogue, on its title page when it has one. A title page's artwork stays a band across the top at every width and never moves to the right side. From 640px, once the words stand beside the cover, it is also held far back where they are: at 20% through the first 30% of the width, coming up to full strength at 80%. Whatever the picture, the words read.
- **Words over a picture:** the few words that stand over artwork (a title page's name, original name, and facts row) carry the text edge, a soft two-layer dark shadow (see Elevation). Nothing else does.

### Stage (signature)
The surface a single title is given room on: the open title under Home's ranked row. A Layer panel, 14px radius, no border, no shadow, padded 20px (28px from 640px, 36px on wide screens).
- **Type:** the name in the display face; facts in Ink at 500; summaries, genres, credits, and notes under buttons in Ink 2.
- **Parts:** one paper-white primary button, any number of ordinary secondaries, covers and page strips as on the ground.
- **Artwork:** on Home the stage has the title's own cover behind it (an 11rem band across the top; the right 62% from 1280px, where it runs the stage's full height).
- **Title page:** its header is not a panel. It is a billboard on the ground with artwork behind it, and it borrows one thing from the stage: the paper-white primary button.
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
The next real step for a catalogue title, as one large primary button whose label changes with the reader's state: "Add to Library" (with a plus), then "Start reading" or "Continue reading" (each behind a small filled play icon), or "Open in library" for a kept title with nothing to read yet. It is the primary of whatever it sits on, which in this build is always a stage, so it is paper-white. On the title page a title not yet kept leads with "Start reading" instead, and "Add to Library" steps down to the secondary beside it (see Title page header).

### Rating mark
How readers score a title, shown the same way wherever a score appears: one filled amber star, then the score out of 10 to one decimal (8.4), in Ink at 600 with tabular figures, 4px apart, never wrapping. The star is as tall as the text beside it (1em), so the mark takes the size of the line it sits on: Caption as the first item of a poster's facts line, Body at the right of a switched-list row, Lead ahead of a stage's facts on Home, Title ahead of the title page's facts. Screen readers hear one sentence ("Rated 8.4 out of 10"). A title with no score shows no mark, and nothing stands in for it. The rating pills in the filter panel borrow the star at 14px in the pill's own text colour ("8+").

### Mature mark
How a title that is not for everyone is told apart, in two kinds that are never taken for each other: "18+" (explicit) is a solid light chip, Ink with Ground lettering; "Suggestive" is a quiet dark one, Raised with Ink lettering. Both are 600 Caption in Public Sans, 4px radius, 2px by 6px padding, with no border, no icon, and no red, because it states a fact and is not a warning. It sits 6px in from a cover's bottom left corner (posters, library covers, the ranked row, the resume lead) and opens the facts row of a title page and of a stage, centred on the line. Where a cover is too small to carry it (list rows, suggestions, continue rows, the inspector) the same word is the first of the row's facts, as plain text. A general title carries nothing. The wall of covers cannot carry a mark, so a mature title never hangs on it.

A search by name also finds mature titles the reader has not chosen to see, and those are locked. A locked "18+" title shows its cover as a blur of colours, with the mark sharp on top of it; a locked "Suggestive" one shows its cover as it is. Neither offers the add button, and opening either asks the reader's age first (see Age question).

### Poster and shelf
- **Poster:** a cover with the name under it (600 Label, two lines) and one facts line (Caption, Ink 3) that opens with the rating mark, 8px before the facts. The whole poster is the link. On Browse, a title found under a name it does not show says "Also called …" in place of its facts. A title already kept carries an "In library" tag with a check at the top left (near-black at 85%, Ink 600 Caption, 4px radius). Otherwise, for fine pointers only, a 36px round add button (near-black at 85%) appears at the top right on hover or keyboard focus.
- **Shelf:** one row of posters that bleeds to the page margins, snaps to the margin, hides its scrollbar, and ends on a cover cut at 45% so the row says there is more. Fine pointers get back and forward icon buttons beside the heading; each step moves 80% of the row and the buttons disable at the ends. Switching what a shelf holds starts it again from its first cover.
- Posters also fill the Browse grid. The next 50 titles come in by themselves from 1200px before its foot, with eight poster skeletons in their place while they are fetched. After six such pages the list waits for "Show more" (a large secondary button), which keeps the foot of the page in reach, and then goes on. A plain count sits beside it. When the next titles fail to load the ones on screen stay: a line in Ink 2 says what went wrong and the button reads "Try again". While a changed search or filter is fetched, the grid stays in place at 50% opacity.

### Filters in use
The choices made in the filter panel, as a row of chips between Browse's toolbar and its grid, shown only when there are some. Each is a Raised pill with no border, 32px (36px on phones), Ink text in 600 Label, with a small close mark in Ink 2 at the right; hover is Raised Hover. Pressing a chip removes that filter. One chip per genre, one for the status, one for the rating (with the star), one for the years. The row ends with "Clear all" as plain 600 text in Ink 2. The Filters button carries the same count in amber after its label, and says it in words to screen readers.

### Filter panel
Browse's filters, in the overlay inspector's own drawer: a bottom panel on phones, a 26rem side panel from 768px. Padded 20px (24px from 768px), groups 28px apart, under a "Filters" heading at Title size in Public Sans 630, the same as the inspector's title name. In order: the sort select (below 640px only, where the toolbar has no room for it); the genres as chips, any number at once, with the note "A title must have every genre you pick." (Label, Ink 3); the rating as pills (Any, 7+, 8+, 9+, each with the star); the status as pills (Any, Ongoing, Completed, On hiatus); two selects side by side, "Released from" and "Released up to", which move together so the range is never empty; and "Mature series", one line that says what is shown now, with "Change" as a text link that closes the panel and opens the setting. Each group has a 600 Label name above it. The foot stays in reach however far the panel scrolls: a Line Soft rule over Layer, with "Clear all" (secondary, large, disabled when nothing is chosen) and "Show titles" (amber, large, taking the rest of the row). Every choice applies at once, so "Show titles" only closes the panel.

### Switched list
Three charts in the space of one: a ledger of rows under a three-way pill switch. Each row is a small cover (2.5rem wide, 4px radius), the name, one facts line, and the rating mark at the right, on a Line Soft rule with the usual Layer hover. Only "Top rated" is numbered (Ink 3), and it is an ordered list; the other two are plain lists. Changing the switch swaps the rows in place with the swap fade.

### Title page header
A billboard holding one title's record on the ground, with no panel. The banner runs edge to edge behind (or the cover at half strength, when there is no banner; see Artwork), and the title's cover stands in front of it with the panel shadow: alone and large in the middle on phones, a left column from 640px. From 640px everything said about the title is one column beside the cover, starting level with the cover's top: the name is lifted 0.14em so its capitals meet the cover's top edge. The name, the original name, and the facts row stand over the picture and carry the text edge. It arrives once, as Home's hero words do. In order: the cover; the name, as the page heading in the display face (Name on phones, stepping up to Hero from 1280px; a name longer than 28 characters is one step smaller), and the original name if it differs (Lead, Ink 2); one facts row that opens with the rating mark at Title size (only a mature title's mark comes before it), then format, status, year, chapters, and volumes in Ink at 500 (volumes step aside on phones); then the actions, both large, stacked at full width on phones and side by side from 640px; then the summary and the genres, last in the column. Anything the catalogue lacks is skipped.
- **Actions:** for a title not yet kept, "Start reading" (primary, so paper-white here, behind a small filled play icon) and "Add to Library" (secondary). "Start reading" shows its spinner while the chapter list is fetched and is disabled when there is nothing to read; then one line in Ink 2 under the buttons says why (no chapter source lists the title, or its source only links to the publisher's site, or has no English chapters). For a kept title a line above the buttons says which shelf it is on, and the library action ("Continue reading" or "Start reading") is joined by an "Open in library" secondary. Reading needs no account: a visitor's "Start reading" opens the chapter straight away. "Add to Library" still answers a visitor with the account prompt.
- **Summary:** the last block of the words column, 28px under the actions, in Lead Ink 2 (under the cover and the rest on phones). A summary past 280 characters opens folded (five lines on phones, three from 640px) with a text link, "Read the full summary", that turns to "Show less". Unfolding it moves nothing above it.
- **Genres:** one line of Body text under the summary: "Genres:" in Ink 3, then the genres as 500 Ink links with commas between, underlined on hover. Each opens Browse with that genre. There are no genre pills on this page.
- **About:** the chapter panel's partner, beside it from 1024px, where it stays in view 96px from the window's top. The same panel: Layer, 14px radius, a Line Soft border, no shadow. A head as tall as the chapter panel's, so the two names sit on one line, with "About" in the display face at Section size. Then a row per fact, divided by Line Soft rules, padded 16px (20px from 640px) by 14px: the label in Label Ink 3 over the value in Body Ink. Story and Art share a row, half each; Creator, Popularity ("On N reading lists"), Also called, and Themes each take a full row, the last two at the end because they can arrive after the page is up and must not move the rows above. A foot row holds the text link "This title on MyAnimeList" ("This title on AniList" for the few titles MyAnimeList does not list).
- **More like this:** one poster shelf under a display-face heading, with the shelf arrows.

### Chapter list
A title's chapters on its page, in a panel of their own: Layer, 14px radius, a Line Soft border, no shadow, as tall as its content. It is a real container because it holds a list with its own controls.
- **Head:** padded 16px (20px from 640px). The count as the heading, in the display face at Section size ("404 Chapters"), and at the right a secondary button that switches the order, with an icon and its current state as the label ("Newest" or "Oldest"). Past 30 chapters a search field follows, in the house search style ("Search chapters"), which matches the start of a chapter's number or any part of its name.
- **Rows:** divided by Line Soft rules, edge to edge, Raised on hover. At the left, "Chapter N" (600 Lead, one line) over one line with the chapter's name and its translating group, when there are any (Label, Ink 3). At the right, in tabular Label: the reader's own state first ("Read" in Ink 2 with a small amber check, or "Page 5 of 12" in Ink 3 over a 4px page strip of at most 24 ticks); otherwise the day the chapter came out in Ink 3 (today, yesterday, n days ago, then a date), or the page count when the source gives no date. A chapter with no known page count shows no count, here and in the inspector.
- **Length:** newest first, 30 rows; the foot, behind a Line Soft rule, holds a secondary "Show all N chapters". A search looks through every chapter.
- **Opening:** until the title is in the reader's library the source's list stands in; for a signed-in reader, opening a chapter adds the title first. A visitor's row opens the chapter with no account, and nothing is saved.
- **Loading:** five 44px bars, 12px radius, 8px apart, inside the panel.
- **Error:** the standard error state with its retry, inside the panel.
- **Empty:** the same sentence that sits beside the disabled button, in Ink 2 Lead, then a text link to the title on its source ("This title on MangaDex"), when a source lists it.
- **No match:** one line in Ink 2 ("No chapter matches “12”. Try its number.").
- **Source:** in the panel's foot, under "Show all". The words "Chapters are read from" (Label, Ink 3) and the house select beside them, at most 20rem wide from 640px; on phones the select drops under the words at full width. The selected option is the source in use. There is an option for every source that was asked, the one with the most chapters first ("Asura Scans · 201 chapters", where a chapter in parts counts once and extras do not count); one that cannot be chosen is disabled and says why ("MangaDex · no chapters", "Lagoon Scans · not answering"). Choosing another changes the select at once, and the rows stay at half opacity (150ms) until the new list arrives. It is shown whenever there is something to read, also when only one source has the title.
- **Credit:** one line under the source row (Label, Ink 3): when chapters were filled in from other sources it names them ("This list draws on MangaDex and Weeb Central."), when chapters name their translating group it says so, it counts chapters that can only be read on the publisher's site, and it ends with a text link to the title at the source in use ("This title on Weeb Central").

### Reading screen
The chapter view sits outside the shell, on Ground. Nothing is fixed to it but one page strip; its controls are three floating glass bars, the same smoked glass as the navigation.
- **Page strip:** 4px tall, at most 48 ticks with 1px gaps, the window's full width along its top edge. It belongs to the top bar and leaves with it.
- **Top bar:** a glass pill, 56px tall, 8px under the strip, saying what is being read: the title as the page heading (600 Body, one line) over the chapter's number and name in Label Ink 2, and at the right the page count in tabular Label Ink 2 ("5 / 12"). On phones it spans the window, 12px from the sides. From 768px it sits at the left, 16px in, as wide as its words (16rem at least, 36rem at most).
- **Chapter stepper:** a glass pill, 56px tall, 6px padding: a round 44px step back, a middle button, a round 44px step on. The middle button says "Ch. 12 / 404" in tabular 600 Body, the last chapter's number in Ink 3, and opens the chapter picker. Steps are 20px chevrons in Ink; hover is white at 10%. With nowhere to go a step stays in place in Ink Off, switched off, so the stepper keeps its shape. On phones it floats at the bottom centre, 12px above the foot (or the safe area, if larger), and the page keeps room under its last buttons for it. From 768px it sits at the top right, 12px down and 16px in.
- **Rail:** a vertical glass pill of round 44px icon buttons, 6px padding: Home, Details (the title's page), Chapters, Full screen, Auto-scroll. Icons are 20px in Ink 2; hover is Ink on white at 10%. A switch that is on shows its icon in amber on a Raised fill, as icon-button toggles do everywhere else, and reports that it is pressed: full screen and auto-scroll swap to the icon for turning them off. Full screen is left out where the browser cannot do it. On phones the rail sits at the right edge, 12px in, centred in the window's height; from 768px it hangs under the stepper, 16px in. It holds this screen's tools; it is not the app's navigation.
- **Auto-scroll and stepping aside:** see Motion.
- **Chapter picker:** "Chapters" opens the overlay inspector's drawer (a bottom panel on phones, a 26rem side panel from 768px), padded 20px. Its head stays in place on Layer while the list moves under it: "Chapters" at Title size, the title's name in Ink 2, and, past 30 chapters, a "Go to chapter" field that narrows the list by number. Rows are newest first, at least 44px tall, 12px radius, Raised on hover, with the chapter's number and name in 600 Body. The chapter being read sits on Raised and says "Reading" in amber 600 Label; the list opens with it in the middle. A read chapter drops to Ink 2 and carries a small amber check with "Read". Loading is six 44px bars; a failed list says so in Ink 2 Lead over a secondary "Try again".
- **Pages:** manhwa is one unbroken strip, at most 45rem wide, with no gaps; manga is at most 56rem wide with 8px between pages.

### Library drawer
The library within reach of every page. It opens from Continue in the navigation, and after "Add to Library" to confirm what was added. It is the overlay inspector's drawer (a bottom panel on phones, a 26rem side panel from 768px), padded 20px, its parts 28px apart, with the close button at the top right.
- **Just added:** first in the drawer, above a Line Soft rule. A 20px mark and a Title-size heading say how it stands: a spinner with "Adding to your library", an amber check with "Added to your library", or a red warning circle with "Not added to your library". Under it the cover (5.5rem), the name in 600 Lead (two lines at most), its format and status in Ink 2, and the next step: "Start reading" in amber. When it failed, the reason stands there in red with "Try again". When no source has chapters yet, one line in Ink 2 says so. The drawer opens with the press and does not wait for the server.
- **Lists:** "Continue reading" (started, something left, not set aside; the last one read first), then "Also in your library" ("Your library" when it stands alone), at Title size in Public Sans, each a list of continue rows. Titles more mature than the reader chose to see are left out, as on Home. The count at the foot includes them.
- **Foot:** "Open library" with the count in Ink 2, a full-width large secondary button that stays in place on Layer behind a Line Soft rule while the lists move under it.
- **States:** loading is five row-shaped blocks; empty is the standard empty state ("Nothing in your library yet", "Browse the catalogue"); a failure is the standard error state with "Try again"; a visitor reads "Your library needs an account" with "Create account" and "Sign in".
- It closes on every link inside it. The keyboard goes back to the button that opened it or, when adding took that button away, to what took its place.

### Continue row
A library title as one pressable row that says where the reader stopped, and goes on from there. On Home and in the library drawer. The cover (3.5rem), the name in 600 Lead on one line, where they stopped in tabular Body Ink 2 ("Chapter 9 · Page 3 of 24"), a 4px page strip, and at the right a 36px Raised circle with a small filled play icon. 8px padding, 12px radius, Raised at 60% on hover. A title not started says "Not started · 223 chapters", one that is finished so far "All caught up" with no play mark (it opens the title's record), and one set aside says so first ("Dropped · Chapter 2").

### Sign-in screens
Sign in and create account, outside the shell. The wall of covers hangs behind at 40% strength, fading down the page; without it the screen is the plain ground. The wordmark sits at the top left (Headline size) and links Home. The form is in one panel, centred: Layer, 14px radius, a Line Soft border, the panel shadow, padded 24px (36px from 640px), at most 27rem wide, rising in once. Inside: the heading in the display face (Headline, Name from 640px), one Lead line in Ink 2, the fields, then two lines of Body in Ink 2 with text links: the way to the other form, and "Keep browsing without an account".

### Page message
A message that is all a screen shows: a page that does not exist, a title that is not in the catalogue, the Library without an account. It is set like Home's hero, so it reads as a page of Komahwa and not as a fault: the wall of covers as its artwork (a band across the top 52%, the right 62% from 1280px), the heading in the display face (Name, Display from 640px), one or two Lead sentences in Ink 2 (at most 34rem), then large buttons, amber first. It rises in once.

### Reader page
Each page of a chapter is a box on Card at its own shape, so the column does not jump as images load. A page whose size is not known holds a 2:3 box until its image reports its real shape. A page that fails shows, centred in its box, "Page N did not load." (Lead, Ink 2) over a secondary "Try again", which asks for the chapter afresh. A visitor reads in the same view, and under the end-of-chapter buttons one line in Ink 2 says "Your place is not saved. Create an account to keep it.", with the text link's usual underline on "Create an account".

### Account prompt
What a visitor gets for pressing Add: a small popover anchored under the pressed button, never a redirect. Raised, Line border, 14px radius, 16px padding, panel shadow, at most 21rem wide, with the menu's motion. A one-line heading (Lead size, 630), one line of Ink 2, then two equal buttons: "Create account" (secondary) and "Sign in" (ghost). Neither is amber. It closes on navigation or when its button leaves the page, and focus returns to that button.

### Catalogue note
Every catalogue screen ends with one small line (Label size, Ink 3, max 46rem) crediting AniList for names, covers, and summaries, MangaBaka for the other names a title goes by, and Asura Scans, Lagoon Scans, Weeb Central, MangaTown, MangaDex, and the groups that translate for chapters, and saying that Komahwa stores none of them. manga18fx, the source of explicit manhwa, is named only to a reader who chose 18+.

### Page strip (signature)
Progress drawn as the thing it measures. A row of equal ticks with 2px gaps, 6px tall (4px in dense places), fully round ends. Ticks behind the reader are amber and the rest are Line, on the ground and on a stage alike. One tick per page or per chapter, capped per placement (48 along the top of the reading screen, 32 on Home's lead, 24 in rows, 20 under library covers); past the cap each tick is an equal share. A started run always lights at least one tick and an unfinished one never lights the last. It is announced as one sentence ("Page 5 of 12"). Always paired with the plain count in text.

### Rows and lists
Rows sit directly on the ground, with no card. A pressable row has a hover fill in Layer and a 12px hit area that extends past its content; a selected list row is Raised. Rows inside a Layer panel (the chapter panel, the chapter picker) hover to Raised instead. The list view has a caption-weight column header on a Line Soft rule. Category links and tabular rows are separated by Line Soft rules, not boxes. Text links are 600 Ink with a 2px underline in Ink Off that turns Ink on hover.

### Inspector
A Layer panel with one title's record: small cover and name, the primary action (amber) with "Details" beside it (secondary), shelf and favourite, rating, chapters, notes, facts, then edit and remove at the foot behind a Line Soft rule. Both buttons are large and fill the row together, the primary one wider; where they do not fit they stack. "Details" opens the title's page, as it does on Home and in the reading screen. A title with nothing to read gets one line in Ink 2 in place of the primary action. Docked, it has a Line Soft left edge and its own close button; as an overlay it has the panel shadow, a scrim, and (on phones) 14px top corners and a 40px handle.

- **Chapters:** the heading with the count, then ten rows, at least 44px tall. A longer list has the chapter search above it ("Search chapters", as on the title's page) and a full-width secondary "Show more chapters" under it, which brings 50 more at a time. It starts at the chapter the primary action opens, with a quiet "Show earlier chapters" (ghost) above the first row. A search looks through every chapter and shows its first ten matches the same way.

### Menu, dialog, toast
- **Menu:** Raised, Line border, 14px radius, 6px padding, panel shadow. Items are 40px with a 16px icon; the highlighted item is Raised Hover; destructive items are red.
- **Confirm dialog:** Layer, Line border, 14px radius, 24px padding, max 28rem, centred over the scrim. Title, a short consequence in Lead, then Cancel (ghost) and a confirm button that names the action (amber, or the danger button when it deletes).
- **Age question:** the confirm dialog, asked over the page the reader is on when they open a locked title. The heading names the series and its mark (""Love Quest" is marked 18+"). One sentence says what it has and asks "Are you 18 or older?", a Label line in Ink 3 says what a yes changes and for how long, then Cancel and "I am 18 or older", which opens the series. A reader who already sees suggestive series is not asked their age again: the sentence says that only those are shown so far, and the button reads "Open it". A locked title opened by its address asks the same over the page's loading shapes, as "This series", and a no goes back to the page before, or to Browse. A question like this is always a dialog over the page, never a page of its own.
- **Mature series dialog:** the confirm dialog holding one choice, because it asks for the reader's word. A segmented control (Hidden, Suggestive, 18+) named "On Home and in Browse", one Body line on what the chosen step adds, two lines tall whatever it says so the buttons hold still, then a Label line in Ink 3 on how long the choice lasts. The confirm button reads "I am 18 or older" when it turns mature series on and "Save" otherwise. The keyboard starts on the step in force. One line that ends in "Change" leads to it from the foot of Browse's lists and from the filter panel; a search by name leaves that line out, because it leaves no series out.
- **Toast:** Raised, Line border, 12px radius, bottom right; above the bottom bar on phones. Besides results, one toast says how to stop auto-scroll in the reading screen. A toast can carry one action as a text button: "Try again" when a title could not be added and the library drawer is no longer open to say so, "Open library" after loading the sample titles.

### States
- **Empty and error states** are left-aligned text, not centred illustrations: a Section heading, one or two Lead sentences in Ink 2 (max 34rem), then the buttons that fix it. When the message is all the screen shows, it becomes a page message (see above).
- **Inline error:** Red Wash box with a 40% red border and red text, 12px radius.
- **Skeletons** take the exact shape of what is loading, including the ranked row with its numerals and the open stage's height at each breakpoint. Opened from a list, the title page needs none: it stands at once with what the list said, and the banner fades in behind it. Opened by its address, it loads as a cover-shaped block with two bars, a button-shaped bar, and a block for the summary beside it (under it on phones), standing where the billboard's cover and words will be.

## Do's and Don'ts

### Do:
- **Do** keep amber (#ffb224) as Komahwa's own colour: the primary action on the ground, the current selection, progress, and focus.
- **Do** give each group of buttons one solid amber button at most, and show selection as amber text or a 2px amber outline on a neutral chip.
- **Do** give a featured title a stage: a Layer panel (#121215) with a 14px radius, the name in the display face, and a paper-white (#f4f2ed) main button with near-black lettering.
- **Do** put artwork behind words by masking it so it fades to the ground: a band across the top on small screens, the right 62% from 1280px.
- **Do** let shared parts read their colours from context (`--btn-*`, `--btn2-*`, `--strip-*`, `--cover-edge`), so one Button, one PageStrip, and one Cover serve the ground and the stage.
- **Do** answer a ranked cover under its row: the row stays in place, the stage opens 24px beneath it, the open cover wears the amber ring and a filled numeral, and pressing it again closes the stage.
- **Do** float the navigation: a glass pill at the top from 768px and at the bottom on phones, with one highlight that slides to the current section. The reading screen floats its own three glass bars the same way.
- **Do** set the large lines (Home's hero line, a featured title's name, every screen's heading, the section headings on Home and the title page, the rank numerals) in Bricolage Grotesque at 740 and -0.025em, and everything else in Public Sans.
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
- **Do** give the few words that stand over artwork the text edge, and hold the picture back under them with the mask; use it nowhere else.
- **Do** show a score as the rating mark: one filled amber star, then the score out of 10 to one decimal, in Ink at 600.
- **Do** mark a mature title wherever it shows, with the chip on a cover and with the word in a line of facts, and keep "18+" and "Suggestive" looking different.

### Don't:
- **Don't** use amber for links, hover states, headings, resting icons (the rating star aside), or decoration, or as the fill of a panel.
- **Don't** put a second solid amber fill beside the primary button, or an amber button on a stage.
- **Don't** lay a gradient or a dark tint over a cover or over artwork; mask the artwork instead.
- **Don't** bring back a sidebar or a navigation rail for the app's sections, or a bar that sits flush against the window's edge. The reading screen's icon rail is that screen's tools, not navigation, and its page strip on the window's top edge is progress, not a bar.
- **Don't** bring back the earlier looks: bright sheets in a cover's colour with black ink, lime, or dark panels with cover colour mixed in.
- **Don't** put glass or blur on anything but the navigation bars, the reading screen's three bars included. (The blurred cover of a locked 18+ title is a picture made that way, not an effect.)
- **Don't** show reading progress as a percentage ring, a plain bar, or a stat tile.
- **Don't** set body or caption text in #6a696d.
- **Don't** add an interface colour beyond amber and danger red; covers supply the rest.
- **Don't** wrap rows, sections, or figures in bordered cards; a border and fill mean a real container: one that floats or slides in, a list with its own controls (the chapter panel) and the About panel that pairs with it, or a form over artwork (the sign-in panel).
- **Don't** put a shadow on anything that is not floating above the page or standing in front of artwork, a stage and the chapter panel included.
- **Don't** use fluid type, a third typeface, the display face for running text or for headings inside the inspector, a drawer, or a dialog, or spaced capitals.
- **Don't** round a cover like a control or square off a button; the two shapes say what can be pressed.
- **Don't** move things out of place on hover, use `transition: all`, or delete transitions under reduced motion.
- **Don't** build the streaming-site template: an auto-rotating banner carousel, stacked look-alike cover rows or top lists, stat tiles. One shelf with a switch is the answer to a second row.
- **Don't** let anything rotate, open, or advance by itself; the stage changes only when the reader presses a cover, and the page scrolls by itself only while the reader has auto-scroll switched on.
- **Don't** put a kicker, eyebrow, or category label above a heading or a title's name.
- **Don't** leave a reading action live for a title with nothing to read here, or send a visitor to a sign-in wall.
