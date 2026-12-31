---
version: 1
slug: "client-src-routes-home-tsx"
primary_target: "client/src/routes/Home.tsx"
related_targets: ["client/src/routes/Browse.tsx","client/src/routes/CatalogTitle.tsx","client/src/components/Catalog.tsx","client/src/app/AppShell.tsx","client/src/app/router.tsx","client/src/routes/Library.tsx","client/src/routes/Import.tsx","client/src/routes/Auth.tsx"]
---

# Surface brief: PANEL app, open catalogue and personal library

## Scope

The app shell (open to everyone), Home as the catalogue's front page, Browse, the catalogue title page, the account prompt on personal screens, sign in and sign up, My Library, the import flow, and a basic chapter view. The full reader, bookmarks, history, statistics, community, and settings come in later phases and inherit this brief.

## Mode

Operate. A visitor is choosing what to read next; a reader is resuming, organising a shelf, or adding a chapter.

## Audience and job

The general public, most of them arriving without an account. Jobs, in order of frequency: see what is worth reading now, look up a title by name, open a title and judge it, keep it in a library, import their own files for it, resume reading.

## Proof

Catalogue information (names, covers, summaries, scores, popularity) comes live from AniList and is credited on every catalogue screen. PANEL holds no chapters: the only chapters ever shown are files the reader imported. Library data is the reader's own. Generated sample titles are labelled as samples.

## Constraints

- Signing in is optional. Home, Browse, and title pages work for everyone. Library and Import explain that they need an account and offer the way in; they never bounce a visitor to a sign-in wall.
- No dead controls and no promise of reading that cannot be kept: a catalogue title never shows a "Read" button unless the reader has imported chapters for it.
- No scraping and no hosted chapters, by the owner's own rule.
- Phone and desktop are equals.
- The brief's muted grey `#666666` fails contrast for small text, so readable secondary text uses `#aba9a4` and `#8f8d89`; the faintest grey (`#6a696d`) is kept for disabled and decorative marks.
- The owner's reference image (`.impeccable/reference/owner-reference.png`) is a mood, not a template. In the owner's words: "it should be modernized, provides great user-experience, and very different from the usual reading sites."

## Direction contract

Replaced on 2026-12-29. The owner looked at the first build and said: "The design looks very generic, make it more modernized, and use better color schemes". The first contract (dark panels tinted from the cover, Manrope) is kept in `.backup/before-redesign-2026-12-29/` as the anti-reference.

**THESIS:** Black ink and coloured paper. The page is ink; every title is printed on a sheet of bright stock in its own cover's colour, with black type on it. PANEL still does what a manga and manhwa site does (trending, popular, search, title pages) and still refuses the usual reading-site furniture: the auto-rotating banner carousel, the wall of identical cover rows, stacked look-alike top lists, stat tiles, badge and star noise. Where a usual site would repeat a block, PANEL uses a switch. What changed is where colour lives. The first build mixed a little cover colour into a dark panel; most catalogue covers are yellow, orange, or coral, and darkened they all turned to the same brown. Now the colour is kept bright and the text goes dark.

**OWN-WORLD:** Ground `#0b0b0d`, layers `#121215`, `#19191d`, `#212126`, hairlines `#35353c` and `#232328`, paper-white ink `#f4f2ed` with greys `#aba9a4` and `#8f8d89`. Lime `#b5e61d` is PANEL's own colour: the primary action on the ground, the current selection, progress, focus, and the one house sheet ("Read your own files"). A sheet takes its cover's hue and keeps it light: lightness held between 0.76 and 0.86 and chroma between 0.075 and 0.165 in OKLCH, giving up chroma before lightness when the colour is out of gamut; a grey or missing cover colour gets plain newsprint `#d1cdc2`. On a sheet the text is ink `#0b0b0d`, the primary button is solid ink with lettering in the sheet's colour, and the secondary button is an ink outline. Flat, never a gradient. Public Sans throughout on a fixed rem scale: 630 for names and headings, 600 for labels and buttons, 450 for prose. Buttons, search fields, navigation items, and choices are full pills; covers are 6px; controls 12px; panels and sheets 14px. Signature moves: the sheet, the page strip (one tick per page or chapter), and the ranked row whose open cover is answered by a sheet directly under it, joined by a notch.

**STORY:** A visitor reads the premise as the page's heading ("Find any series. Read it from your own files."), sees what is trending as one numbered row of covers with the first already open on its sheet, presses another cover and the sheet under the row changes colour and content without moving, opens the title, and reads beside the button that chapters come from their own files. Further down, the one lime sheet says it outright ("Read your own files") and gives the way in. Pressing Add without an account opens a small prompt at the button. With an account, Home starts with where they stopped, on a sheet in that cover's colour, and the trending row starts closed beneath it.

**FIRST VIEWPORT:** Desktop: the 232px navigation rail with no edge line and pill items; the premise as the heading with the pill search field and "Sign in" on the same line; "Trending now"; a row of numbered covers that bleeds off the right edge (six to eight visible), the open one wearing a 2px ring in its sheet's colour; directly under the row, the sheet with a notch pointing at that cover: the name large at the left (up to 3.75rem), a facts line that starts with the rank, genres, and at the right the summary, an ink "Add to Library", an outlined "Details", and the line "Chapters are not included. You read your own files." The sheet keeps one height for every title. A signed-in reader with something to resume gets "Continue reading" first: the last title on a sheet in its cover's colour with an ink "Continue chapter N", and up to two more titles beside it. Phone: heading, search, the cover row, the sheet stacked under it, bottom navigation.

**FORM:** A ranked row answered in place (Taste draw: `dashboard` kind, `--media work`, layout `inline`: "Answer under its source. Keep the row in place. Hold the trigger still."; seed 4139286746; type Public Sans). Kept from the first build: the switchboard for the Manga and Manhwa switch on one shelf and for the three charts in one list, ledger rows inside that list, folio for the title page facts. Pinned by the owner: "Dark-first interface." "Lime-green accent color for active states and important actions." "a clean sidebar on desktop and a mobile-friendly navigation menu" "Signing in should not be the landing page, its just optional" "it should be modernized, provides great user-experience, and very different from the usual reading sites" and, on 2026-12-29, "The design looks very generic, make it more modernized, and use better color schemes".

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- Whether guests should be able to import and read without an account (would need anonymous sessions).
- Light and AMOLED themes arrive with reader settings in Phase 2.
