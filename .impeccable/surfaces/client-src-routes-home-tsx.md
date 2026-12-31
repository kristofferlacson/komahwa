---
version: 1
slug: "client-src-routes-home-tsx"
primary_target: "client/src/routes/Home.tsx"
related_targets: ["client/src/routes/Browse.tsx","client/src/routes/CatalogTitle.tsx","client/src/components/Catalog.tsx","client/src/app/AppShell.tsx","client/src/app/router.tsx","client/src/routes/Library.tsx","client/src/routes/Import.tsx","client/src/routes/Auth.tsx"]
---

# Surface brief: PANEL app, open catalogue and personal library

## Scope

The app shell (open to everyone), Home as the catalogue's front page, Browse, the catalogue title page, the account prompt on personal screens, sign in and sign up, My Library, the chapter list on a title page, and a basic chapter view. (The import flow was removed on 2026-12-31.) The full reader, bookmarks, history, statistics, community, and settings come in later phases and inherit this brief.

## Mode

Operate. A visitor is choosing what to read next; a reader is resuming, organising a shelf, or opening the next chapter.

## Audience and job

Since 2026-12-31 the owner and people they share the app with privately, most of them on a phone. Jobs, in order of frequency: resume reading, see what is worth reading now, look up a title by name, open a title and judge it (its rating at a glance), read it, keep it in a library.

## Proof

Catalogue information (names, covers, summaries, scores, popularity) comes live from AniList and is credited on every catalogue screen. Chapters come from MangaDex, matched by AniList id, and each one names the group that translated it. PANEL stores no pages. Library data is the reader's own. Generated sample titles are labelled as samples.

## Constraints

- Signing in is optional. Home, Browse, and title pages work for everyone. Reading a chapter needs no account either (owner, 2026-12-31); a visitor's place is simply not saved. Library explains that it needs an account and offer the way in; it never bounces a visitor to a sign-in wall.
- No dead controls and no promise of reading that cannot be kept: "Start reading" is disabled, with the reason beside it, when MangaDex has nothing readable for a title.
- Private use only (owner, 2026-12-31): chapters are read from MangaDex's public API and never stored. A public release needs a licensed source first.
- Phone and desktop are equals.
- The brief's muted grey `#666666` fails contrast for small text, so readable secondary text uses `#aba9a4` and `#8f8d89`; the faintest grey (`#6a696d`) is kept for disabled and decorative marks.
- The owner's reference image (`.impeccable/reference/owner-reference.png`) is a mood, not a template. In the owner's words: "it should be modernized, provides great user-experience, and very different from the usual reading sites."

## Direction contract

Replaced on 2026-12-31. The owner said: "I'm not satisfied with the current design of the landing page and want it to feel more modern. Redesign it using Netflix's landing page as the reference for the overall feel: cinematic, dark, confident, with a strong hero, bold typography, and clear calls to action. Treat Netflix as inspiration for the mood and structure, not something to copy". The second contract (black ink and coloured paper, lime, the sidebar) is kept in `.backup/before-redesign-2026-12-31/` as the anti-reference. The first is in `.backup/before-redesign-2026-12-29/`.

seed: none (pinned). The owner's words fix the direction, so no concept seed was rolled.

**THESIS:** The covers are the cinema. The page is a dark room and cover artwork is the only bright thing in it: it fills the hero, fades into the ground through a mask, and sits behind whichever title is featured. Words are few, large, and white. PANEL keeps what makes it its own: the ranked row with outlined numerals, the page strip, the honest line about where chapters come from and when there are none.

**OWN-WORLD:** Ground `#0b0b0d`, layers `#121215`, `#19191d`, `#212126`, paper-white ink `#f4f2ed` with greys `#aba9a4` and `#8f8d89`. Amber `#ffb224` replaces lime as PANEL's own colour: the main action on the ground, the current selection, progress, focus. On a stage (a featured title over its own artwork) the main button is paper-white instead, so amber never fights a cover. Artwork is never covered by a gradient overlay; it is masked so it fades to the ground. Display face Bricolage Grotesque at 740 and -0.025em for headings and names; Public Sans for everything else. Buttons, search, and navigation are full pills; covers 6px; panels 14px. Navigation is a floating glass pill: across the top from 768px, across the bottom on phones, with one highlight that slides to the current section. There is no sidebar.

**STORY:** A visitor lands on a wall of covers tilted behind the premise ("Find any series. Read it here."), with "Create account" and "Browse the catalogue" under it. Below, "Trending now" is a row of covers behind large outlined numerals; the first is open on a stage under the row, its own cover as the backdrop, and pressing another cover swaps the stage in place. Then what is popular, the three charts, genres, and the close: "Keep your place", with the way in. A reader with something to resume gets that title as the hero instead: its cover as the artwork, its name large, the page strip, "Continue chapter N".

**FIRST VIEWPORT:** Desktop: the floating bar (wordmark, three sections, search, account); artwork on the right 62% of the window fading left and down into the ground; the heading at the lower left at up to 5.5rem, one line of explanation, two buttons; "Trending now" starts at the fold. Phone: a glass row with the wordmark and search, artwork as a band across the top half, heading, two full-width buttons, the floating bottom bar.

**FORM:** Taste draw: `site` kind, `--media work`, layout `field` ("Face the active record across the collection"), seed 933042520, type Bricolage Grotesque 740. Section order on Home: hero, Continue reading (readers only), Trending now, Popular, the three charts, Genres, Your reading (readers only), Keep your place (visitors only), the AniList and MangaDex credit. Pinned by the owner on 2026-12-31: "I am not a fan of the sidebar"; "Change as well the color scheme of like light green or something, use a different one"; "provide better hierchy of the sections"; "Make the navbar more modernized as well"; "make sure this is mobile friendly as well, since most people reads on their phone". Still pinned from before: "Dark-first interface." and "Signing in should not be the landing page, its just optional".

**MOTION:** Owned by Emil's skills. The hero artwork and words fade and settle once on arrival; sections rise as they scroll in (CSS scroll timeline, no script); covers zoom slightly under a mouse; everything pressable scales to 0.97; the navigation highlight slides between sections; the stage swaps content without moving. Reduced motion keeps the fades and drops the movement.

**FINISH:** Checked in the browser at 360 to 1700px wide, signed out and signed in, with reduced motion and the keyboard. Not yet tried on a real phone.

## Open decisions

- Whether a visitor's reading place should be remembered on their own device. (Reading itself is open to everyone since 2026-12-31.)
- Light and AMOLED themes arrive with reader settings in Phase 2.
