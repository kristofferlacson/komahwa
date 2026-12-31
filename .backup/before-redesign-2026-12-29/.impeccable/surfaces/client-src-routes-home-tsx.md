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
- Muted text `#666666` from the brief fails contrast for small text, so readable secondary text uses `#A0A0A0` and `#8C8C8C`; `#666666` is kept for disabled and decorative marks.
- The owner's reference image (`.impeccable/reference/owner-reference.png`) is a mood, not a template. In the owner's words: "it should be modernized, provides great user-experience, and very different from the usual reading sites."

## Direction contract

**THESIS:** PANEL does what a manga and manhwa site does (trending, popular, search, title pages) with the calm of the owner's reference: one title given room at a time, big plain type, pill choices with a lime outline. It refuses the usual reading-site furniture: the auto-rotating banner carousel, the wall of identical cover rows, the stack of look-alike top lists, the cluttered ranking sidebar, the badge and star noise. Where a usual site would repeat a block, PANEL uses a switch: one shelf for two formats, one list for three charts.

**OWN-WORLD:** Black ground `#0A0A0A`, charcoal layers `#141414`, `#1B1B1B`, `#222222`, `#303030` hairlines. One lime `#B5E61D`, used only for the primary action, the current selection, and progress. Cover art supplies every other colour: a title's large surface is tinted with a little of its own cover's dominant colour, flat, never a gradient. Manrope throughout on a fixed rem scale. Radius 12px on controls and covers, 16px on panels, 20px on sheets and the spotlight; choices are full pills. A tinted panel fixes its lightness and takes only the cover's hue, so every title tints as clearly as the next and text keeps one contrast. Signature moves: the page strip (progress drawn as one tick per page or chapter), and the spotlight that the ranking drives by pointing, tabbing, or tapping.

**STORY:** A visitor reads the premise under the page name ("Find any series. Read it from your own files."), lands on what is trending, points at or taps a title in the ranking and it takes the spotlight, opens it, and sees beside the button that chapters come from their own files. Pressing Add without an account opens a small prompt right at the button, with both ways in. With an account, one press keeps the title in the library, a dropped file becomes a chapter, and Home starts with where they stopped, holding the view's one lime button.

**FIRST VIEWPORT:** Desktop: the 232px navigation rail; the page name with the one-line premise, a search box top right; the "Trending now" heading; the spotlight panel, tinted from its cover, holding one trending title (2:3 cover, name at display size, one line of facts starting with its rank, a short summary, the lime action and Details); the numbered trending list beside it. The panel keeps one height for every title, so the ranking never moves while it is used. A signed-in reader gets "Continue reading" above it: the last title large with the lime "Continue chapter N", and the spotlight's own action goes neutral. Phone: premise, search, heading, the spotlight stacked, then the ranking as a strip of six numbered covers that select the spotlight on tap; bottom navigation.

**FORM:** Spotlight with a ranking that drives it (Taste hand: spotlight; switchboard for the Manga and Manhwa switch on one shelf and for the three charts in one list; ledger rows inside that list; folio for the title page facts). seed: none (pinned) "Dark-first interface." "Black and charcoal backgrounds." "Lime-green accent color for active states and important actions." "Rounded containers and subtle borders." "a clean sidebar on desktop and a mobile-friendly navigation menu" "Poster cards with hover effects and quick actions." "Signing in should not be the landing page, its just optional" "Make it similar to existing manga/mwnha reading sites but with better design" and, revising it, "it should be modernized, provides great user-experience, and very different from the usual reading sites".

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- Whether guests should be able to import and read without an account (would need anonymous sessions).
- Light and AMOLED themes arrive with reader settings in Phase 2.
