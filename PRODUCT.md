# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Specified by the owner in the project brief. This replaces the earlier delegated Next.js choice.

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Framer Motion, GSAP where appropriate, Lucide React icons, Recharts.
- **Backend:** Node.js, Express, TypeScript.
- **Database:** PostgreSQL with Prisma. The owner wants it at Supabase (2027-01-01); the one on the computer stays for development.
- **Authentication:** Better Auth, or another secure solution.
- **File storage:** Supabase Storage, or compatible object storage.
- **Real time:** Socket.IO for live comments and notifications.
- **Also needed:** a virtualized list or image-loading solution for large reading sessions. (No archive extraction library since importing was removed on 2026-12-31.)
- **Metadata:** AniList or Jikan, within their capabilities and usage rules. They supply metadata only. Never assume they provide chapter content.
- **Chapters:** five open chapter sources, listed under Hard constraints. Each has its own file in `server/src/source/`.

## Users

Since 2026-12-31: the owner, and people the owner shares the app with privately. It is not released to the public (owner: "this won't be publicly used"). Each person keeps a personal library and reads mostly on a phone, also on tablet and desktop.

The original brief named manga readers, manhwa and webtoon enthusiasts, and comic lovers from the general public. That audience returns only if the app is ever released, which would need a different chapter source first (see Hard constraints).

## Product Purpose

Komahwa is a personal manga and manhwa reading platform: a premium digital reader, a personal reading library, and a community in one. People find a series in the catalogue, read its chapters inside the app in manga or manhwa/webtoon modes, organize their collections, track progress, and discuss chapters with other readers.

Success means the reading experience is beautiful, comfortable for long sessions, fast on large chapters, easy to navigate, highly customizable, and responsive on every device.

## Positioning

A reader, a personal library, and a community in one app. Since 2026-12-31 it is a private tool, not a public product, so it has no market position to defend. No sharper competitive claim has been set; do not invent one.

## Operating Context

- **Desktop:** floating top navigation bar (the owner dropped the sidebar on 2026-12-31), large reading canvas, optional settings/comments sidebar, multi-column layouts.
- **Tablet:** collapsible navigation, adaptable reader layout, responsive cards.
- **Mobile:** mobile-first reading, bottom navigation, full-screen reader, touch-friendly controls, swipe navigation for manga, smooth vertical scrolling for manhwa, settings drawer.
- Sessions are long. Chapters can be large, with very tall vertical images.

## Capabilities and Constraints

### Hard constraints

- **Private use only (owner, 2026-12-31).** Chapters are read from Asura Scans, Lagoon Scans, Weeb Central, MangaDex and MangaTown (since 2027-01-02), and explicit manhwa also from manga18fx (since 2027-01-01). The owner accepted this because the app "won't be publicly used". Komahwa stores no chapter pages and passes none on. **Before any public release, replace the chapter source with a licensed one.** (Until this date the rule was: legal content only, readers import their own files.)
- **No locks worked around (2026-12-31).** A chapter source is only asked in the open, by a program that names itself. Where a site puts up a browser check, a login, a paywall, or a locked data service, Komahwa does not get past it: the source is left out and that is said plainly.
- **Never anything sexual that involves minors, whatever the setting (owner, 2027-01-01).** A mature title is listed only when what is known about it says its cast is grown up. One that leaves this open stays out, harmless ones included. This is not a setting and must not become one.
- **Opening a mature series asks the reader's age first (owner, 2027-01-01).** A search by name finds them for everyone, marked. Home and lists leave them out until a person who says they are 18 or older turns them on. A suggestive series is never treated the same as an explicit one.
- **Not a static mockup.** Core features must really work. No non-functional buttons, fake interactions, or decorative controls.
- **Manga and manhwa are both required.** Neither format is optional.
- **Signing in is optional** (owner, 2026-12-27: "Signing in should not be the landing page, its just optional"). Anyone can open Home, Browse, and title pages. An account is needed only for the personal parts: the library, a saved reading place, and later comments and profiles. Reading a chapter needs no account (owner, 2026-12-31: "to be able to read, it should not require signing in").
- **A catalogue and six chapter sources, no pages stored.** Names, covers, summaries, and scores come from AniList. Chapters come from Asura Scans and Lagoon Scans (manhwa, matched by the title's own names), Weeb Central and MangaDex (manga and manhwa, matched by the title's AniList id), MangaTown (manga and manhwa, matched by the title's own names), and manga18fx (explicit manhwa only, matched by the title's own names), and only when they have them. Komahwa stores no pages. What was answered about a title (names, summary, chapter list) is kept for two days so that it opens at once (since 2027-01-01). Page images pass through Komahwa's server on their way to the reader, because MangaDex refuses browsers that ask from any site but localhost.
- Each account's library, reading places, reading history, and private collections are isolated from other accounts. What a series is (names, cover, chapters) is stored once and shared (since 2027-01-02).
- Reusable components, maintainable architecture, clear API separation, proper error handling.
- Skeleton loading states and designed empty states.

### Main sections

Home, Discover, My Library, Reading History, Statistics, Community, Settings, User Profile. Navigation is persistent: a floating bar across the top from tablet width up, and a floating bar across the bottom on phones. (The sidebar was dropped on 2026-12-31.)

### Home

- **Hero:** welcome message, featured title with large cover art, title, description, Continue Reading and Add to Library buttons.
- **Continue Reading:** recently opened titles with cover, title, current chapter, progress, last read date, and a continue action.
- **Recently Added:** titles recently added to the library.
- **Popular Categories:** Action, Adventure, Fantasy, Romance, Drama, Thriller, Mystery, Horror, Slice of Life, Isekai, Psychological, Comedy.
- **Reading Overview:** total titles, completed, currently reading, chapters read, total reading time.

### Discover

- Search by title, author, artist, genre, and tags.
- Lists: trending, popular manga, popular manhwa, recently updated, highest rated, recently completed.
- Filters and sorting: manga or manhwa, genre, status (ongoing, completed, hiatus), release year, rating, popularity, alphabetical.
- Poster cards with hover effects and quick actions.

### My Library

- Shelves: Currently Reading, Plan to Read, Completed, On Hold, Dropped, Favorites.
- Grid and list views. Search, sort, and filter inside the library.
- Custom collections, for example Favorite Romance, Completed Masterpieces, Psychological Thrillers, To Read This Year.
- Per title: edit reading status, update chapter progress, personal rating, personal notes, reading history.
- Add titles from the catalogue. (Adding a title by hand was removed together with importing on 2026-12-31.)

### Reader (the core feature)

The reader detects the format automatically and lets the user switch modes by hand.

- **Manga mode:** single page, double page, right-to-left and left-to-right navigation, vertical scrolling option, fit width, fit height, original size, zoom, fullscreen, keyboard navigation, previous and next page, page counter, chapter navigation.
- **Manhwa/webtoon mode:** continuous vertical scrolling, seamless image stacking, lazy loading, smooth scrolling, automatic progress tracking, adjustable reading width, background customization, scroll position restoration, jump to next chapter. Must handle long vertical images and large chapters.
- **Toolbar:** previous and next chapter, previous and next page, reading mode selector, zoom, fullscreen, settings, return to library.
- **Progress, saved automatically:** title, chapter, page, scroll position, last reading time, completion percentage. Synced across devices. Returning to a title restores the last position.

### Reader settings

A sidebar or collapsible panel inside the reader. Settings persist between sessions.

- **Appearance:** dark, light, AMOLED, custom background color.
- **Reading mode:** single page, double page, vertical scrolling, continuous scrolling.
- **Reading direction:** right to left, left to right, vertical.
- **Customization:** image fit, reading width, page spacing, scroll speed, keyboard shortcuts, auto-hide toolbar.
- **Language:** preferred interface language.

### Saving a series

- **"Add to Library" is the only way to save something (owner, 2027-01-02:** "Add to library and bookmark are just the same right? Then just use add to library if that's the case"**).** The place in every series is kept by itself. Page bookmarks are gone.
- **The library drawer** opens after adding, to confirm it, and from "Continue" in the navigation at any time. It shows where the reader stopped in each series, a press away from going on.

### Reading History

A timeline showing cover, title, chapter, last reading date, reading duration, and status. Users can resume reading or remove entries.

### Statistics

- Totals: titles, chapters read, reading time, completed series, currently reading.
- Most-read genres, monthly activity, weekly trends, reading streaks, favorite series.
- Interactive charts.
- A yearly reading recap in the spirit of Spotify Wrapped.

### Community

- Comments must belong to a specific title and chapter.
- Avatars, likes and reactions, reply threads, report, sort by newest or popular, user profiles.
- Spoiler protection: flagged comments stay hidden until the reader chooses to reveal them.

### File import (removed 2026-12-31)

The owner dropped this feature: "There's no need for the import feature". Chapters now come from MangaDex. Chapters imported before that date stay readable, and the old import tables stay in the database so a schema update never deletes rows.

### AI reading assistant (optional)

- Chapter summaries from user-provided content, spoiler-free recaps of chapters already read, explanations of unfamiliar terms, character reminders, reading notes, story-arc summaries.
- Must respect reading progress. Never reveal anything from chapters the user has not read.
- Optional. It must never interrupt normal reading.

### Profile and account

- **Profile:** picture, username, biography, favorite manga, favorite manhwa, statistics, public collections, reading activity.
- **Account settings:** edit profile, change password, notification preferences, privacy, reading preferences, theme preferences, account management.

### Notifications (in-app)

New chapter releases for followed titles, reading reminders, replies to comments, likes and reactions, community activity, reading streak milestones. Users can customize which ones they get.

### Data

- Suggested entities: Users, UserProfiles, Titles, Chapters, UserLibrary, ReadingProgress, ReadingHistory, Collections, CollectionItems, Comments, CommentReplies, Reactions, Notifications, UserSettings, ImportedFiles, ReadingStatistics.
- Proper relationships, indexes, constraints, and timestamps.

### Build order

1. **Phase 1:** application layout, authentication, user dashboard, personal library, file importing.
2. **Phase 2:** manga reader, manhwa reader, reading settings, reading progress sync.
3. **Phase 3:** reading history, statistics dashboard, collections, user profiles.
4. **Phase 4:** community comments, notifications, AI reading assistant.

### Build status

**Phase 1 is built and tested (2026-12-27):** app layout, sign up and sign in, Home, My Library, file import, plus a basic chapter view so imported chapters can be read and resumed.

How it was built (decisions made during the build):

- **Layout:** `client/` (React app), `server/` (Express API), `shared/contract.ts` (the API types both sides use). Run everything with `npm run dev` from the project root while the app is being changed, or `npm start` for everyday reading: the same app at the same address, built small (see the note on faster pages below).
- **Database in development:** an embedded PostgreSQL that starts with the app. Nothing to install. Data lives in `.data/pg`. In production, point `DATABASE_URL` at any PostgreSQL server.
- **File storage:** local disk (`.data/storage`) behind a small storage interface. Supabase Storage or S3 can replace it later without touching the rest of the code.
- **Import formats that work:** CBZ, ZIP, CBR, PDF, JPG, PNG, WebP. Pages are put in natural reading order and get a small preview image.
- **Import limits:** 500 MB per archive or PDF, 40 MB per image, 1,000 pages per chapter, 500 files per upload, 2 GB unpacked per archive. All can be changed in `server/.env`.
- **Sample data:** the app can generate 8 invented titles with drawn artwork. They are labelled "Sample" and can be loaded or removed from the account menu.
- **Navigation shows only what is built**, so there are no dead links. Other sections are added as their phases ship.
- **The chapter view is a stand-in.** It stacks the pages, saves the page you are on, and resumes there. Reading modes, zoom, and settings are Phase 2.
- **Continue reading** lists only titles with something left to read that are not on the Completed or Dropped shelf. Finishing a chapter moves the reader's place to the next unread chapter.
- **Design review:** an independent finish review ran on the built screens. Its eight fixes were applied and its verdict was "ship". The design system is recorded in `DESIGN.md`.
- **Tested in a real browser:** sign up, sign in and out, sample data, library filters, title details, add/edit/remove, CBZ and image import, reading and resuming, keyboard-only use, reduced motion, phone and tablet layouts.
- **Not used yet:** Framer Motion, GSAP, Recharts, Socket.IO. Each arrives with the phase that needs it.

**Open catalogue added (2026-12-27).** The owner asked for a public landing page "similar to existing manga/manhwa reading sites but with better design". What changed:

- **Home is public.** It is the catalogue's front page: a spotlight on one trending title with the trending ranking that chooses it (point, tab, or tap), a "Most popular" shelf with a Manga and Manhwa switch, one "What to read next" list with a switch (Top rated, New series, Just completed), and genre shortcuts. Under the page name a visitor reads the premise: "Find any series. Read it from your own files."
- **For a signed-in reader, Home starts with "Continue reading":** the last title shown large with the page's one lime button ("Continue chapter N"). Their reading totals sit at the foot, and totals that are still zero are not shown.
- **On phones the trending ranking is a strip of numbered covers.** Tapping one opens it. (Since 2026-12-29 every screen size uses this numbered row. See the redesign note below.)
- **Browse** (new): search by name, filter by manga or manhwa, genre, status, and release year; sort by popularity, trending, rating, newest, or name.
- **Title pages** (new): cover, summary, score, popularity, facts, themes, and recommendations. "Add to Library" keeps a title; chapters appear there once the reader imports their own files for it. The line "Chapters are not included. You read your own files after importing them." sits right under the button.
- **Adding without an account** opens a small prompt next to the button that was pressed, with "Create account" and "Sign in". The visitor stays on the page.
- **Every title panel takes its colour from its own cover.** When the catalogue gives no colour for a cover, it is read from the cover image. (Since 2026-12-29 the colour is a bright sheet, not a dark tint. See the redesign note below.)
- **Library and Import** stay personal. A visitor who opens them sees a short explanation with "Create account" and "Sign in", not a sign-in wall.
- **Catalogue source:** AniList, read by the server and cached (about 20 minutes for lists, an hour for a title). It allows roughly 30 requests a minute for the whole app, which is fine for development and small use; a busy public site would need its own copy of the data or a paid source.
- **Left out on purpose:** adult titles (since 2027-01-01 they can be turned on, see "Mature series" below) and light novels; titles from outside Japan and Korea (the product is manga and manhwa).
- **Differences from the Discover brief, and why:** search matches names only (the source cannot search by author or tag); "recently updated" became "New series" because the source has no feed of new chapters.
- **Reading a planned title** moves it from "Plan to read" to "Currently reading" the first time one of its chapters is opened.
- **Navigation:** Home, Browse, Library, Import.
- **Sign out** returns to the public Home.
- **Tested in a real browser:** browsing as a visitor, the add-to-library prompt (mouse, keyboard, phone), sign up and return to the same page, adding from Home, Browse, and a title page, importing a CBZ into a catalogue title (its catalogue cover is kept), reading and resuming, the move from "Plan to read" to "Currently reading", tap-to-select on the phone ranking, sign out, the account prompts, returning to the page after sign-in, and layouts from 360px to 1920px wide.
- **Design review:** an independent review pass asked for eight fixes (premise up front, touch access to the spotlight, reliable tint, fewer repeated lists, a clearer way back into reading, a better account prompt, two layout bugs). All eight were applied and re-tested the same day.

**Redesign (2026-12-29).** The owner looked at Home and said: "The design looks very generic, make it more modernized, and use better color schemes", and asked where the reading feature is. What changed:

- **New look: black ink and coloured paper.** The page is near-black with warm off-white text. Each title is shown on a block of bright colour taken from its own cover, with black text on it, like a page printed on coloured stock. The old dark tinted panels are gone: most covers are yellow or orange, and those colours turned to brown when darkened.
- **Trending is one row of numbered covers.** Pressing a cover opens that title on its coloured sheet right under the row (name, facts, summary, "Add to Library", "Details"). Pressing it again closes the sheet. A small notch on the sheet points at the open cover. Arrow keys move along the row.
- **"Continue reading" sits on a sheet in its cover's colour**, with the other titles in progress beside it.
- **"Read your own files" block on Home** (the one lime block). It says plainly that Komahwa has no chapters of its own and gives the way in: "Create account" and "Sign in" for a visitor; "Import files" and "Load sample titles" for a signed-in reader. It goes away once the reader has chapters of their own.
- **Where reading is:** Library, then a title, then a chapter. It needs imported files or the sample titles. The chapter view is still the Phase 1 stand-in; the full reader is Phase 2.
- **Typeface changed to Public Sans** (self-hosted, open licence). Manrope is no longer loaded.
- **Buttons, search fields, and navigation items are full pills.** Covers keep small 6px corners.
- **Colours:** background `#0b0b0d`, text `#f4f2ed`, lime `#b5e61d`. A title with a grey or missing cover colour gets a plain newsprint sheet (`#d1cdc2`).
- **Title pages** use the same coloured sheet for their header.
- **Tested in a real browser** on a separate test copy: Home as a visitor and signed in, the cover row by mouse and keyboard, reduced motion, title page, Browse, Library, title details, the chapter view, Import, the add-title form, sign in and sign up, at phone, tablet, and desktop widths.
- **The files from before the redesign** are kept in `.backup/before-redesign-2026-12-29/`.

**Redesign (2026-12-31).** The owner said: "I'm not satisfied with the current design of the landing page and want it to feel more modern", with Netflix's landing page as the reference for the feel ("cinematic, dark, confident, with a strong hero, bold typography, and clear calls to action"), as inspiration and not a copy. During the work the owner also said: "I am not a fan of the sidebar", asked for a colour other than the light green, a clearer order of sections, a more modern navigation bar, and for phones to come first ("most people reads on their phone"). What changed:

- **New look: the covers are the cinema.** The page is dark and cover artwork is the only bright thing on it. The artwork fades into the page instead of sitting in a box. The coloured sheets from 2026-12-29 are gone everywhere, including title pages.
- **Home opens with a hero.** A visitor sees a tilted wall of covers behind the premise ("Find any series. Read it from your own files.") with "Create account" and "Browse the catalogue". A reader with something to resume sees that title instead: its cover as the artwork, its name large, the page strip, and "Continue chapter N".
- **Order of Home:** hero, Continue reading (the next two titles in progress), Trending now, Most popular, What to read next, Genres, Your reading, then "Read your own files" as the page's close (until the reader has chapters of their own).
- **Trending now** is still one row of covers, now behind large outlined numbers. The open title shows under the row on a dark stage with its own cover as the backdrop. Arrow keys still move along the row.
- **Amber replaces lime.** Accent `#ffb224`. It marks the main action, the current selection, progress, and focus. On a stage the main button is paper-white, so amber never fights a cover.
- **Headings use Bricolage Grotesque** (self-hosted, open licence). Public Sans stays for everything else.
- **The sidebar is gone.** Navigation is a floating glass pill: across the top from 768px (name, the four sections, search, account), across the bottom on phones (Home, Browse, Library, Import, Account). One highlight slides to the current section. On phones the name and search sit in a glass row at the top of Home.
- **Motion:** the hero fades in once, sections rise as they scroll into view, covers zoom a little under a mouse, buttons and covers press in, the navigation highlight slides. With reduced motion only the fades remain.
- **Tested in a real browser** on a separate test copy: Home as a visitor and signed in (with sample titles), the account menu, the cover row by keyboard, the sliding highlight, reduced motion, Library and its details panel, Import, Browse, and a title page, at 360px to 1700px wide. No sideways scrolling at any width. **Not yet tried on a real phone.**
- **The files from before this redesign** are kept in `.backup/before-redesign-2026-12-31/`.

**Reading from MangaDex, import removed, new Browse (2026-12-31).** The owner said: "There's no need for the import feature", asked to "use an API for us to be able to read the mangas or manwhas, but this won't be publicly used so it is fine", and asked for a modernized Browse page with "some indicator for the rating", "like maybe star", and a better advanced filter. What changed:

- **Import is gone.** The Import page, the form for adding a title by hand, the upload routes, their size limits, and the packages only they used (multer, yauzl, node-unrar-js, pdfjs-dist, @napi-rs/canvas) were removed. Chapters imported earlier stay readable.
- **Chapters come from MangaDex** (`api.mangadex.org`, no key needed). A catalogue title is matched to MangaDex by its AniList id, never by name alone, so the wrong series is never shown. English chapters only, one translation per chapter number. All of this lives in one file, `server/src/source/mangadex.ts`, so the source can be swapped later.
- **What is stored:** when a library title is opened, its chapter list is copied into the reader's library (number, name, page count, MangaDex id). Pages are never stored. Their addresses are fetched from MangaDex each time a chapter is opened. Progress, "Continue reading", and chapter counts work as before.
- **Reading from a title page.** The public title page lists the chapters, newest first, each with the name of the group that translated it. For a signed-in reader, "Start reading" or pressing a chapter adds the title to the library and opens the reader. (At first a visitor got the account prompt here; later the same day reading was opened to everyone. See the next note.)
- **Coverage is partial.** Series licensed in English often have nothing readable on MangaDex (Berserk has 404 chapters, Solo Leveling has none). The title page says so plainly and links to the title on MangaDex.
- **When things go wrong:** the chapter list has its own loading, error, and empty states. A page that fails shows "Page N did not load." with "Try again". A chapter MangaDex has removed says so.
- **Rating mark:** one amber star and the score out of 10 (for example 8.4), wherever a score is shown: posters, list rows, the hero, and the title page.
- **Browse:** search, format pills, sort, and a "Filters" button that counts the filters in use. Filters open in a panel (a bottom sheet on phones, a side panel from 768px): several genres at once (a title must have all of them), minimum rating (7+, 8+, 9+), status, and a range of release years. Filters in use show as chips that can be removed one by one. They all live in the page address, so a filtered view can be bookmarked or shared.
- **Navigation:** Home, Browse, Library, plus Account on phones.
- **Home wording:** "Find any series. Read it here." The closing "Read your own files" block became "Keep your place" (create account, sign in), shown to visitors only.
- **Tested in a real browser** on a separate test copy: opening and reading a MangaDex chapter, resuming it on a phone-sized screen, the library after reading, a title with nothing to read, a chapter that does not exist, every Browse filter, the filter panel by keyboard, at 360px to 1440px wide. No sideways scrolling. **Not yet tried on a real phone.**
- **Limits to know:** pages load in MangaDex's smaller "data saver" quality.
- **The files from before this change** are kept in `.backup/before-reader-api-2026-12-31/`.

**Reading without an account, new title page, top rated first (2026-12-31, later the same day).** The owner said: "At default, in the browse, should be the highest rating to loweest", "to be able to read, it should not require signing in", and "improve as well the details page, maek it modernized as well". After seeing it on a phone-sized screen: "the image looks way too small, kindly improve it especially on the mobile view". What changed:

- **Browse opens on "Top rated".** With no chosen order the list runs from the highest rating down. A search still opens on "Best match". "Most popular" is one choice away.
- **Reading needs no account.** A visitor's "Start reading" or chapter opens the reader straight from the catalogue (`/title/<id>/read/<chapter number>`), with previous and next chapter. Nothing is saved for a visitor, and the end of each chapter says so with a link to create an account. A signed-in reader still reads through their library, which keeps their place; if they open a visitor's reading address they land on the title page.
- **The title page opens on a hero**, like Home. The series' wide banner from AniList runs across the top and fades into the page; a title without a banner uses its cover (at the right on wide screens, as on Home). The cover stands in front, and on a phone it takes close to half the width. One line gives the rating first, then format, status, year, chapters, and volumes. The boxed panel and the row of big numbers are gone.
- **The chapter list** shows how many chapters there are beside its heading and runs in two columns on wide screens.
- **Page images pass through Komahwa's server.** Found while testing: MangaDex's image servers answer "not found" to a browser unless the page it asks from is on localhost, except for pages many people read recently. A phone on the home network would have lost most pages of less-read chapters. Now the server fetches each page and passes it on, so it works from any device, and MangaDex never sees the reader's device. The server only fetches addresses MangaDex itself gave it.
- **Tested in a real browser:** a visitor reading, moving to the next chapter, going back, a chapter that does not exist, chapters that failed before the fix, Browse's default order, and the title page with and without a banner at 360px to 1920px wide. On a separate test copy, signed in: reading through the library still keeps the place. **Not yet tried on a real phone.**
- **Left out on purpose:** a visitor's place is not remembered on the device. An account is what keeps it.
- **The files from before this change** are kept in `.backup/before-guest-reading-2026-12-31/`.

**More places to read from, and a proper reading screen (2026-12-31, evening).** The owner said: "use asurascans as the reference for the mawha for the manwha reader", "comix.li for the manga or manwha that does not exist in asuracans", and "As for the redaer page, there should be buttons like go home, or go to details page of what you ar reading, switch chapters". What changed:

- **Asura Scans is the first source for manhwa.** Its open data service (`api.asurascans.com`) answers a program that names itself. Solo Leveling went from nothing readable to 201 chapters, Omniscient Reader's Viewpoint to 322. Chapters Asura keeps for paying or early readers are left out until it opens them.
- **comix.li could not be used.** Its pages only carry a title's details. The chapter list and the pages come from a data service that answers "Missing token" to anything but its own site, and the token is made by a deliberately scrambled script. Getting past that is breaking a lock, so Komahwa does not do it. Asura's own web pages sit behind a browser check too, and those are not touched either: only its open data service is used.
- **MangaDex stays** as the source for manga and the fallback for manhwa: when Asura does not have a title, has no chapters for it, or does not answer.
- **The source is chosen per title, automatically.** The first source in the title's list that has chapters is used, and the title page names it ("Chapters are read from Asura Scans"). A source that fails is left alone for a minute, so nobody waits on it at every tap.
- **Matching by name is strict.** Asura keeps no catalogue id, so a title matches only when exactly one Korean series there carries one of the title's own names (English, romanised, or Korean). A series' own title beats one that only lists the name as an alias ("Solo Leveling" over its sequel). Anything less sure is no match, and MangaDex is asked instead.
- **The library keeps working across sources.** Each chapter remembers where it came from (`asura:<series>:<number>`, or a bare MangaDex id as before). Chapters already in a library keep their source and the reader's place; new numbers are added from whichever source the title uses now. No database change was needed.
- **The reading screen has two bars.** Above: Home, the title and chapter with the page count, and Details (the title's page). Below, in thumb reach: Prev, Chapters, Next. "Chapters" opens the full list (a sheet on phones, a side panel on wide screens) on the chapter being read, with read chapters marked and a "Go to chapter" field once a title has more than 30. The bars step aside on the way down the page and return on the way up, on a tap, at the end of the chapter, or for the keyboard.
- **Manhwa reads as one strip.** Asura gives each page's size, so the page holds its place before the image arrives and nothing jumps.
- **Tested in a real browser:** as a visitor (title page, start reading, bars hiding and returning, the chapter list, jumping to a chapter, Prev and Next, Details, Home, first and last chapter, manga with its gaps, 360px to 1440px, with and without reduced motion) and signed in on a separate test copy (a manhwa added from Asura, read marks, the place kept and resumed, a title added earlier from MangaDex still reading). With Asura made to answer "blocked", titles fell back to MangaDex. **Not yet tried on a real phone.**
- **Limits to know:** Asura's pages are large (often 300 KB to 1 MB each). If Asura closes its data service or renames a series, those chapters stop loading and the title falls back to MangaDex for new ones.
- **The files from before this change** are kept in `.backup/before-more-sources-2026-12-31/`.

**Every page in the cinema look, and reader controls like the manhwa sites (2026-12-31, night).** The owner said: "make this look like netflix as well, modernize it, basically every page should be modernizex" and "As for the reader page, maybe make it similar to asura or comixli or just cobine them with regards to the buttons". On seeing the first version of the title page: "Maybe make it in a way where there as an image then a banner behind" and "the chapter list should be something like this, but shoud follow our ccurrnet design language" (a screenshot of a chapter panel: a count, a "Newest" switch, a search field, and a date on every row). What changed:

- **The reading screen has three floating bars.** At the top, what is being read and the page count, under a page strip that runs along the window's edge. A chapter stepper ("‹ Ch. 74 / 200 ›": previous, the chapter list, next) under the thumb on phones and at the top right on wide screens. A rail of icons (Home, the title's details, the chapter list, full screen, auto-scroll) beside the thumb on phones and under the stepper on wide screens. Each bar leaves by its own edge on the way down the page and comes back on the way up or on a tap.
- **Auto-scroll and full screen are real.** Auto-scroll moves the page at one reading pace and stops on a tap, at the end of the chapter, or when the chapter list opens. Full screen is given back when the reader leaves the reading screen, and its button is not shown where the browser has none (an iPhone).
- **Left out of the reference's rail:** comments, settings and help. Nothing sits behind them yet (see Reader settings and Community in the build order), and a button that does nothing is worse than no button.
- **The title page is a billboard.** The banner runs edge to edge behind (the cover stands in, held back, when a title has no banner), the cover stands in front of it (in the middle and large on a phone, at the left from 640px), then the name in the display face, the rating and facts, "Start reading" with a play mark and "Add to Library" (full width on a phone), the summary folded to a few lines, and the genres as one line of links. "About" (credits, themes, popularity, the AniList link) and "More like this" follow the chapters.
- **The chapter list is a panel of its own:** how many chapters, a switch between newest and oldest first, a search by number or name once a title has more than 30, then a row per chapter with its name and translating group under the number and, at the right, the reader's own progress or else the day it came out.
- **Chapters now carry the day they came out.** Both sources give it (`published_at` at Asura Scans, `publishAt` at MangaDex). It is passed along with the list and nothing is stored, so there was no database change.
- **Sign in and Create account** show the form in a panel over the wall of covers from Home, thinned out. The sign-up line that still spoke of imported files was corrected.
- **Pages that are only a message** (a page that does not exist, a title not in the catalogue, the Library without an account) are set like Home's hero, with the wall of covers as their picture. "Edit details" took the display face like the other page headings. Home, Browse and the Library were already in this look and were left alone.
- **Tested in a real browser:** as a visitor on the running app (reader controls at 360, 390, 820 and 1440px, both motion settings, auto-scroll, full screen, the chapter list from both buttons; the title page with and without a banner; sorting, searching and opening a chapter; sign in, sign up and the message pages) and signed in on a separate test copy (the title page in its library state, read marks and progress in the chapter panel, continue reading into the reader, the Library, a title's panel, Edit details). No console errors and no sideways scrolling. Not tested on a real phone.
- **The files from before this change** are kept in `.backup/before-netflix-pages-2026-12-31/`. The server files changed for the dates are not in it: `server/src/source/shared.ts`, `asura.ts`, `mangadex.ts`, `server/src/routes/catalog.ts`, `shared/contract.ts`, `server/scripts/check-source.ts` (their earlier state is in `.backup/before-more-sources-2026-12-31/` only from before the sources work, so treat that as the wider rollback).

**Search suggestions, bookmarks, and a third chapter source (2026-12-31, late night).** The owner said: "In the search bar, whenever you type, there should be recommendation as results", "Also, kindly add a bookmark feature", and, about Ctrl+Alt+Resign, "At comix, its already at chapter 62 yet its still chapter 60 for us, kindly fix that". What changed:

- **The search field suggests titles while you type.** From the second letter, a list opens under the field: up to five titles (cover, name, format, year, status, rating) and a last row, "See all results". A row opens the title. Enter without a row chosen runs the search on Browse, as before. It waits 300ms after the last key so the catalogue is not asked on every letter, and it says so when it is searching, when nothing matches, and when the catalogue cannot be reached. Nothing in it animates, because it follows typing.
- **Bookmarks (removed again on 2027-01-02, see the last entry).** The reader's rail has a bookmark button that marks the page on screen; pressing it again unmarks it. A new Bookmarks page (`/bookmarks`) shows every marked page as a picture, grouped by title, newest first. A picture opens the reader on that page (`/read/<chapter>?page=5`). Each one can be removed, and a removal can be undone from the message that confirms it. The page is reached from the Library's header, the account menu, and the message shown after marking a page.
- **Bookmarks belong to an account.** A new `Bookmark` table holds the account, the chapter and the page number: one mark per page per account, removed with the chapter or the account. A visitor who presses the button is told bookmarks need an account, with a way to sign in.
- **Left out of the bookmark brief for now:** personal notes and tags on a bookmark, and marking a single panel within a page.
- **Lagoon Scans is a chapter source for manhwa.** MangaDex had 15 of this title's chapters and stopped at 60. Lagoon Scans, one of the groups that translates it, has all of them on its own site. It has no data service, so Komahwa reads its public web pages (search, a series page, a chapter page), which it serves to anyone and its robots file leaves open, with a client that names itself. The title went from 15 chapters to 63 (1 to 62, with a 54.5).
- **Sources now fill each other in.** Every source in a title's list is asked at once, and each chapter number is read from the first that has it (Asura Scans, then Lagoon Scans, then MangaDex for manhwa). Before, the first source with any chapters was used alone, so a source that was behind or had gaps held the title back. The title page names every source the list draws on, and a chapter from one of the lesser ones says which in its row. Solo Leveling, Omniscient Reader and Pick Me Up list the same chapters as before.
- **Page counts can be unknown.** Lagoon's series page does not say how long a chapter is, so such a chapter has no page count until it is opened. Lists leave the count out instead of showing "0 pages".
- **comix.li is still not used.** Nothing about it changed: its chapters sit behind a token made by a scrambled script. Nyx Scans, the other group on this title, was looked at and left out: its newest chapter is for paying readers, and its data service refuses to hand out pages.
- **Tested in a real browser** on a separate copy with its own data: marking, unmarking, the gallery, opening a marked page, removing and undoing, the server's refusals (a page past the end, someone else's chapter), a visitor's view, and reading chapter 62 of Ctrl+Alt+Resign as a visitor and as a member. Not tested on a real phone.
- **The files from before these changes** are in `.backup/before-bookmarks-2026-12-31/` and `.backup/before-lagoon-2026-12-31/`.

**Found by any name, and a tidier top of the title page (2026-12-31, late night, later).** The owner said: "there are instances wherein the name is job change log instead of 'Ctrl+alt+resign', so once you search it would show as well", about the About block "this section feels so out of place", and about the top of the title page "Kindly improve this part of the page, make it modernized and proper". What changed:

- **Search finds a title under its other names.** AniList knows few of the names a series goes by on other sites ("Job Log" for Ctrl+Alt+Resign, not "Job Change Log"). When a typed name finds fewer than five titles there, Komahwa also asks MangaBaka, an open catalogue that keeps every name of a series beside its AniList id, which titles go by it. A title found that way says so: "Also called Job Change Log", in the suggestions and on Browse. The reader's filters still apply to it.
- **MangaBaka is credited** in the note at the foot of the catalogue pages. Its data is free for personal use with credit. If it does not answer within four seconds, search and the title page carry on without it.
- **The title page lists a title's other English names** ("Also called") in its About panel.
- **A name that only differs in punctuation is no longer shown twice** ("Pick Me Up!" under "Pick Me Up").
- **The top of the title page is one column beside the cover:** name, original name, rating and facts, the buttons, the summary, the genres. Before, the summary and genres ran underneath the cover as a second block. The cover and the name start on the same line. On a phone nothing moved: the cover stands alone, then the same column.
- **The banner is held back where the words are.** From 640px the picture is at a fifth of its strength under the words and comes up to full strength toward the right, and the name and facts carry a soft dark edge. A bright, busy banner (One Piece) no longer swallows the name.
- **About is a panel, the chapter list's partner.** Same surface and head as the chapter list beside it, one row per fact (Story and Art share a row; Also called; Themes; Popularity), the AniList link at its foot. From 1024px it stays in view while a long chapter list scrolls. Before, it was loose text with a larger heading than the list's.
- **Tested in a real browser** as a visitor at 390, 680, 820, 1100, 1440 and 1833px on titles with a dark banner, a bright banner and none, and signed in on a separate copy. Not tested on a real phone.
- **The files from before this change** are in `.backup/before-title-top-2026-12-31/`.

**Faster pages, and the MyAnimeList link (2026-12-31, after midnight).** The owner said: "instead of anilist, it should be myanimelist" and "if possible, all pages should load faster". What changed:

- **A title's About panel links to MyAnimeList.** "This title on MyAnimeList" replaces "This title on AniList". AniList names each title's MyAnimeList page, so nothing else is asked. The few titles MyAnimeList does not list keep the AniList link.
- **The catalogue itself still comes from AniList** (names, covers, summaries, scores, search, filters). Moving all of it was looked at and not done: the free MyAnimeList data service (Jikan) could not be reached from this computer at all, MyAnimeList's own service needs a personal key and has no filters or sorting for Browse, and MyAnimeList has no banner pictures. If the owner wants MyAnimeList scores shown, that is the next step to decide.
- **Covers and banners are made smaller on the way in.** AniList hands out a cover at full size, 100 to 670 KB each. The server now fetches it, makes it the width the screen needs (160, 360, 720 or 1920 pixels) and passes it on as WebP; browsers keep it for a year. Browse went from 3.9 MB of pictures to 0.4 MB, Home from 3.0 MB to 0.6 MB, a title page from 1.5 MB to 0.3 MB. Checked sharp on a phone-sized screen at triple density.
- **An answer Komahwa has seen before is shown at once.** When a catalogue answer is past its fresh period (10 to 60 minutes), it is still shown immediately and a new one is fetched for the next visit, for up to a day. Before, the first visit after the fresh period waited 1 to 2 seconds on AniList. Chapter lists are not treated this way: a new chapter must show on the first look.
- **A title page asks AniList and MangaBaka together**, not one after the other: about 0.4 s off a title's first opening.
- **`npm start` runs the built app.** Same address, same data as `npm run dev`. Development mode sends the browser 17 MB of script on a first load; the built app sends 0.25 MB. Use `npm run dev` while the app is being changed (it shows changes at once), `npm start` to read.
- **Not done:** loading a title before it is tapped (it would spend AniList's small allowance on titles nobody opens), and splitting the main script (it is almost all libraries every page needs).
- **Why Grand Blue Dreaming shows no chapters** (asked the same night): it is sold officially in English, so MangaDex only links to the publisher, and MangaDex is the only manga source. The owner's idea for it, to be built when they send the brief back: more sources for manga too, the source with the most chapters as each title's default, and a way to switch source by hand.
- **Tested** on a separate copy in a real browser, signed out and signed in. Not tested on a real phone.
- **The files from before this change** are in `.backup/before-speed-2026-12-31/`.

**A fourth chapter source, the best one by default, and a switch (2026-12-31, after midnight, later).** The owner said: "Some titles still show no chapters, because the one source they depend on only links out to the publisher's own site. Widen chapter coverage again by adding more places to read from, for both manga and manhwa. For every title, check all the available sources and use the one with the most readable chapters as the default", "Let me switch between the sources a title has, show clearly which one is in use and how many chapters each offers, and remember my choice", "Match titles carefully so the wrong series is never shown, cope gracefully when a source is slow, blocked, or missing a chapter, and keep my library, bookmarks, and reading progress working whichever source a chapter comes from", "tell me plainly if a source cannot be used reliably". What changed:

- **Weeb Central is a chapter source, for manga and manhwa.** It serves its pages to anyone, its robots file leaves them open, and its pictures load with no lock. Manga had one source (MangaDex) and now has two. Grand Blue Dreaming went from nothing to read to 133 chapters, One Piece from 1 to 1,203.
- **A title is only matched when Weeb Central itself names the same AniList entry** on its series page. A series with no such link is taken only when it is the one exact match by name. A wrong series was not shown in any check.
- **The source with the most chapters is the default.** Every source in a title's list is asked at once (manhwa: Asura Scans, Lagoon Scans, Weeb Central, MangaDex; manga: MangaDex, Weeb Central). The list is built on the one with the most chapters, and a chapter it lacks is filled in from the others, saying which in its row. On a tie the earlier source in the list wins. This replaces the fixed order from earlier the same day.
- **Switching.** The foot of the chapter panel says "Chapters are read from" with a select: the source in use is the one selected, and every source that was asked is listed with its chapter count, the largest first. One that has nothing, or did not answer, is listed greyed out and says so. (First built as a row at the top of the panel, shown only when there was a choice. The owner pointed at the foot line the same night: "I should be able to switch in here which should be the source". It moved there and is now always shown, so a title with one source says so plainly.)
- **The choice is remembered in the browser**, per title, not in the account: a phone and a computer can each have their own. This was chosen so the database did not have to change.
- **Library, progress and bookmarks keep working.** A library title stays on the source it was added from until the reader picks another: new chapters are added, nothing moves by itself. When the reader picks another source, the same chapters are pointed at it, so read marks, the reading place and bookmarks stay. One limit: sources can cut a chapter into pages differently, so after a switch a bookmark or a saved page may land on a slightly different picture.
- **Slow, blocked, or missing.** Each source gets 5 seconds; one that is slow or fails is left out of that answer and left alone for a minute, and the others still answer. A chapter the chosen source lacks comes from another source.
- **Looked at and left out, plainly:** Comick still lists titles but no longer holds any pages. MangaPill refuses its pictures to any other site (a lock, not worked around). Natomanga and Mangakakalot answer with a browser check. comix.li still needs its token. Jikan cannot be reached from this computer. Others that answered and could be added later if a title needs them: MangaTown (added on 2027-01-02, see below), MangaHere, MangaKatana, MangaBuddy, MangaFreak, Flame Comics.
- **Speed.** A chapter list's first opening takes 1.3 to 2.2 seconds (it waits for the slowest source that answers), a repeat is instant.
- **Tested** on a separate copy in a real browser at phone and desktop sizes, signed out and signed in: Grand Blue Dreaming reads from chapter 1, switching Solo Leveling between Asura Scans and Weeb Central changes where pages come from and keeps the 201 rows, the 2 read chapters, the reading place and the 3 bookmarks, the choice survives a reload, an unknown source name is refused. Not tested on a real phone.
- **The files from before this change** are in `.backup/before-source-switch-2026-12-31/`.

**The app is renamed Komahwa and has an icon (2026-12-31, after midnight, later still).** The owner said: "im planning to change the name of the app, and would like to add an icon as well", asked for name ideas, then proposed the name themselves: "What if komahwa? i'd like you to be creative", and agreed to the K built from panels. What changed:

- **The name is Komahwa** everywhere a person sees it: the browser tab, the top bar, the sign-in screens, messages, the catalogue note.
- **The icon** is in the browser tab, on a phone's home screen (iPhone and Android), and beside the name in the app. Its files are drawn by `server/scripts/make-icons.ts`; run it again after changing the mark.
- **On a phone's Home the search hint is "Search"**, because the longer name left no room for "Search manga and manhwa".
- **Kept as "panel" on purpose:** the project folder, the package names, the database, the browser's saved settings (`panel:prefs`), and the name the app gives to chapter sources (`panel-reader`). Renaming them would sign the owner out, drop saved source choices, or need the database moved, for nothing a reader sees.
- **Added to the home screen it still opens in the browser.** Opening full screen like an installed app is one setting away (`display` in `client/public/manifest.webmanifest`) and was not asked for.
- **Not checked:** whether another app already uses the name. That matters only for a public release.
- **The files from before this change** are in `.backup/before-rename-2026-12-31/`.

**Mature series, found by a search and opened after an age check (2027-01-01).** The owner asked why some series could not be found ("How come some manwha series are missing like 'Circles' 'Love Quest' 'Can I live with you (manga)'"). The catalogue left out every mature title. Then the owner said: "Let me find, open, and read those series like any other", "Keep them hidden by default and show them only after someone turns on a setting and confirms they are 18 or older", "Label them clearly, and don't treat a mildly suggestive series the same as an explicit one", "Never show anything sexual that involves minors, whatever the setting", and, for chapters, "add one made for mature manhwa, such as Manga18, only if it fills real gaps and can be read openly within the site's own rules". What changed:

- **A search by name finds them for everyone, and opening one asks.** A dialog over the page the reader is on says what the series is marked and asks "Are you 18 or older?". One press opens it, and turns the setting below on as far as that series needs. Cancel leaves the reader where they were. (First built, the setting kept them out of searches too. The owner looked for "love quest" signed out and said: "How come it is still not appearing, they should be searchable but once you click them, thats when it asks". The question was then a page of its own, and the owner said: "When it asks, it should just be a modal".)
- **Until then an 18+ series shows little in a search:** its name, its rating and its mark, over a cover so blurred that only the colours are left, with no summary and no add button. A suggestive one shows its cover.
- **One setting, three steps, for Home and for lists:** Hidden (the default), Suggestive (nudity and innuendo, no explicit sex), 18+ (explicit too). Leaving Hidden takes pressing "I am 18 or older". It is in the account menu ("Mature series") and, for visitors too, at the foot of Browse and in the filter panel.
- **It counts for one person in one place.** An account keeps its choice in that browser. A visitor's choice ends with the tab. Another account, another tab, or signing out starts hidden. The choice is never part of a page's address, so a shared link asks the next person too.
- **The server holds them back.** Home, lists, "More like this", title pages and chapters answer without mature titles unless the request asks for them. A search by name lists them as locked, and it is the server that blurs the cover.
- **Marks.** "18+" is a solid light chip, "Suggestive" a quiet dark one: on covers, on the title page, and as the first fact in lists.
- **The library keeps what its reader put there,** marked, and it stays readable whatever the setting. Home leaves it out of its lists while the setting is off. The mark is kept among the title's genres, so there was no database change.
- **The age check.** All of it must pass before a mature title is listed or opened, and there is no way to turn it off. (1) AniList's tags must say the cast is grown up ("Primarily Adult Cast", "College" or "Office", with at least half the votes), and no tag, name or summary may point to someone under age. (2) MangaBaka's tags, which are far more detailed, must name nobody under age and no school without a college. If MangaBaka cannot be asked, the title is not shown. (3) When a title is opened, MangaDex's tags are read as well. The rules are in `server/src/catalog/maturity.ts`, with their check in `server/scripts/check-source.ts`.
- **What the age check leaves out.** Among the most popular titles, the first part passes 27 of 50 explicit manhwa, 10 of 50 explicit manga, 3 of 50 suggestive manhwa and 4 of 50 suggestive manga. The second part then refused 7 of the 46 titles looked at. Some of what is left out is surely harmless. That is the price of the rule, on purpose.
- **A fifth chapter source, manga18fx, for explicit manhwa only.** It filled a real gap: Circles has 218 chapters there and 161 on MangaDex. It serves its pages to anyone, its robots file leaves them open, and its pictures carry no lock. It files series under other names, so a title matches only when exactly one series there goes by one of the title's own names. When several do and carry its Korean name, they are copies of one series, and the longest is taken. The note at the foot of the catalogue names it only to a reader who chose 18+.
- **Looked at and left out, plainly:** manga18.club turns this program away and its robots file closes its data service. manga18.me can be opened, but its terms forbid passing its pages on.
- **The three series that were asked for** can be found, opened and read from chapter 1: Circles (the catalogue calls it "Drama Queens"; searching "Circles" finds it first) with 218 chapters, Love Quest with 48, Can I Live With You? (suggestive) with 88.
- **Four more were asked for next.** Someone Stop Her! (asked for as "can someone stop her?") is found under that name, with 127 chapters: manga18fx holds two copies of it, which used to leave it unmatched. Guilty Circle is found too, its cast is at college, but it can only be read from chapter 88, because MangaDex no longer has the ones before and no other source has the series. **Lust Geass and Sex & Dungeon stay out:** both catalogues place them among high school students, and MangaBaka tags sex between students and with teachers. That is the age check doing its work, not a gap to fill.
- **Speed.** Home and lists ask for nothing new and are as fast as before. A search by name costs a few small extra requests the first time a mature series turns up in it (four at most in the searches tried), waits two seconds for them at most, and none after that.
- **Not built, because nobody asked:** a "mature only" filter on Browse. The setting is kept per browser, not in the account.
- **Tested** on a separate copy in a real browser at phone and desktop sizes, as a visitor and signed in: the age question, the dialog, all three steps, search, suggestions, reading, switching source, adding to the library, the reading place, a bookmark, editing a title, turning the setting off, signing out, and a second account. Not tested on a real phone.
- **The state before this change** is the commit `74e6458`.

**The reader and every other page load faster, second round (2027-01-01, later).** The owner said: "it still takes way too long to load in the raders page, (fasten the load for all pages)". What changed:

- **A chapter's pages come in reading order.** The page being opened is fetched first, with the line to itself, then the one under it, then the rest, three screens ahead of the reader. Before, four or five pages were fetched at once and slowed each other down. A jump to the end of a chapter no longer fetches the pages in between.
- **A page is passed on while it is still coming in,** so the top of a long manhwa page is on screen early. Before, the server waited for all of it.
- **What is pressed next is fetched ahead:** the chapter behind "Start reading" and "Continue", and the next chapter once the end of this one is near, each with the page it opens on. On a phone, where the first page can leave room under it, the second one too. Nothing else is fetched ahead: the sources are not asked for titles nobody opened.
- **A title opened from a list is there at once,** with what the list already said of it. Its banner, themes, other names and similar titles follow. One that is in the library says so, with the right buttons, from the first moment. A mature title still waits for the server, which checks it every time.
- **Covers come in small first** (230 pixels wide). On a screen that can show more, a sharp one (460, as wide as AniList has them) takes over once the cover is looked at. AniList's sharp files weigh up to 690 KB, and a phone used to wait for all of them.
- **Answers are kept in `.data/answers`,** so a restart no longer makes every page slow again: names, summaries, search results and chapter lists, for two days after their fresh period. Never a chapter's pages, nor where they can be found. The folder can be deleted at any time; it fills again.
- **A chapter list from last time is shown at once and corrected a few seconds later** when there are new chapters, on the title's page and in the library. This replaces the earlier rule that a chapter list is always waited for.
- **The sources are asked for all of a title's names at the same time,** not one name after another.
- **A cover without a colour of its own gets a plain frame until it is in.** Reading the colour out of the picture held a title's page up by as much as 1.5 seconds. That code is gone.
- **Weeb Central's chapters are read whatever a series calls them.** Spy x Family counts in "Mission 12", Sailor Moon in "Act 12", Monster in "Kapitel 12", Slam Dunk and Vagabond in "# 12". Komahwa only knew "Chapter" and "Episode", so these showed nothing to read there. Spy x Family went from 0 to 163 chapters.
- **Measured** on the running app in development mode, at phone size, the same way before and after: "Start reading" to the first page 0.9 to 1.3 s, now 0.4 to 0.6; the next chapter 0.7 to 1.2 s, now 0.01 to 0.14. On a separate copy: a title from a list 1.4 to 1.8 s, now about 0.1; covers of a list nobody opened yet, on a phone, 2.6 to 3.8 s after the list, now 0.1 to 0.7; a chapter picked from the list 0.6 to 0.8 s, against 1.2 with its pages fetched side by side.
- **What is left is outside Komahwa:** a title opened by its address for the first time waits 2.5 to 3.3 seconds for AniList and the chapter sources, and the line here carries about 1.1 MB a second in all.
- **Tested** on a separate copy in a real browser, as a visitor and signed in: reading, jumping to the end, a page that fails and "Try again", next and previous chapter, a bookmark's page, the saved place, adding by reading, a list that was out of date after a restart, and the age question. Not tested on a real phone.

**The database can live at Supabase (2027-01-01).** The owner asked for accounts, saved places, and bookmarks to be kept there. What was decided and built:

- **Supabase is the PostgreSQL server, nothing more.** `DATABASE_URL` in `server/.env` decides: an address on this computer starts the built-in database as before; any other address is used as it is, and the next start makes the tables there. Use the "Session pooler" address (port 5432): the direct one needs IPv6.
- **Accounts stay with Better Auth.** They are in the `user` table, not under Supabase's own Authentication page, which stays empty. Supabase's Data API is not used and should be off.
- **The line is encrypted and the certificate is checked** (`server/src/connection.ts`). Supabase signs its own certificates, so its public root is in `server/assets/supabase-ca.crt`, valid until April 2031.
- **A wrong password is tried once, not over and over,** because Supabase locks a computer out for about half an hour after a few tries.
- **Kept fast.** Every lookup now travels (33 ms there and back from here to Singapore, the nearest region). Who is signed in is therefore kept in a signed cookie for five minutes, and connections stay open for five minutes. Opening a chapter's record: 9 ms with the database here, 177 ms far away before this, 107 ms now; after a pause 781 ms, now 113. The region matters most: Sydney, which the first project used, is 123 ms away, so the same record takes 381 ms there. "Add to Library" made 26 trips to the database one after the other, 0.7 to 1.2 s with Singapore and 2.4 to 2.8 s with Sydney. It makes 3 since 2027-01-02 (see the next entry).
- **The tables are locked (2027-01-02).** Supabase offers every table in `public` on the web, to anyone with the project's public key, and its table editor marked all eleven "UNRESTRICTED": password hashes and sessions could be read that way. Komahwa never uses or shows that key. Each start now switches row level security on wherever it is off (`server/scripts/lock-tables.ts`, part of `npm run db:push`, under a second). There are no policies, on purpose: nobody gets a row through that door, and the app, which owns the tables, is not held back. Reading Supabase straight from the browser one day would need policies first.
- **Tested** on a stand-in (an encrypted PostgreSQL behind a line of the same length, with a user that is not a superuser): first start on an empty database, sign-up, saved place, bookmark, a second device, a second account, forged cookies, a cut line, and a full copy of the rows. Supabase's real server accepted the connection up to the login. The owner's first real project (Sydney, 2027-01-02) took the tables, a sign-up and two titles. It no longer existed a little later, before the lock could be run there, so the lock has only been tried on the stand-in.
- **Moving the owner's own rows over** is still to be done, once the project exists and before anyone signs up there.

**Each series once, an instant library, and one way to save (2027-01-02).** The owner said: "Make sure it is efficient in the backend", "it still takes way too long to load, also when you click add to library, itakes way too long to load", "there should be some sort of side drawer that shows your bookmarks, theere should also be a button for that", and that bookmarks and "Add to Library" are the same. What was decided and built:

- **A series and its chapters are one row each, shared by every account.** Before, each account had its own copy of all of it. An account keeps a `LibraryEntry` (shelf, rating, favourite, notes, the chapter source it reads from, and `edits`: only the details it changed) and a `ReadingProgress` row per chapter opened. Samples, and titles with pages of their own stored here, stay private to their owner (`ownerId`).
- **The move runs by itself at the next start** (`server/scripts/share-series.ts`, part of `npm run db:push`), in one transaction: completely or not at all. Libraries, reading places, ratings, notes and changed details stay. The rows as they were stay in the database, in a schema of their own named `before_sharing`, which Supabase does not show on the web.
- **Saved bookmarks are not deleted.** The app no longer shows them, but the `Bookmark` table stays until the owner says it can go. So does `before_sharing`.
- **The catalogue's check stays in front of every add.** A title is looked up and vetted again each time, also when another account already has it, so a shared row never lets one past the age question or the rule about minors.
- **The browser holds the library as one list.** Home, Library, the drawer, the marks on covers and the title page read from it. So searching, filtering and sorting the library asks the server nothing, and a change shows at once, with the server's answer correcting it. A change that could not be saved is put back and said out loud.
- **"Add to Library" counts from the press.** The button answers, then the drawer opens, and saving goes on behind it. Adding no longer waits for a chapter list that nobody had looked up yet: the chapters follow.
- **The last look at the library is kept in the browser** (`panel:last-visit`), so the next visit opens on it while the server is asked. It goes when the reader signs out, and counts for nothing once their session has run out.
- **Measured** the same way before and after, with the database as far away as Singapore (33 ms there and back), at phone size. "Add to Library" until the page shows it: 0.9 to 1.2 s, now 0.03 to 0.07 (the very first press 0.06 to 0.44, the most when the computer is busy). Going to another shelf in the Library: 0.15 to 0.19 s, now 0.03. Home with the reader's own place, after a reload: 0.57 to 0.88 s, now 0.28 to 0.43. Library from its address: 0.23 to 1 s, now 0.15 to 0.17. In trips to the database: adding 26, now 3; Home's own part 9, now 1; changing a title's shelf 10, now 1; opening a chapter 5, now 1; saving the place 3, now 1.
- **What cannot be made faster from here:** each trip to the database takes as long as the distance (33 ms to Singapore, 123 ms to Sydney), the first request after five quiet minutes has to connect anew, which is several trips, and a title nobody opened yet waits for AniList and the chapter sources.
- **Tested** on a separate copy in a real browser at phone and desktop sizes: adding from a title page, a poster and Home, with a slow server and with a failing one, the drawer's states, the place after leaving the reader, switching sources, notes and edits, removing and adding again, two accounts in one browser, 320 px wide, less motion, and the keyboard. The move ran on a copy with four accounts and as a user without special rights, as at Supabase: 1,521 facts compared, none different. Not tested on a real phone or on the owner's own Supabase project.

**More to read, more to browse, and pages that open at their top (2027-01-02, later).** The owner said: "Sometimes, when i click a certain series, it immediately goes to the mid part of the page, not at the top". They also asked why Aridorok and Serim's Golden Rule had no chapters and Joahamyeon Meongcheonghaejinda only three when comix.li has them all: "kindly check every series, and also when browsing, there's very few selection". What was found and built:

- **A page opens at its top, and on the way back where it was left** (`usePlaceOnPage` in `client/src/lib/hooks.ts`). Nothing had ever moved the window when the page changed, so a series opened as far down as the page before it had been scrolled. The reading screen keeps its own place, as before. React Router's own scroll keeper was looked at and left out: it runs after the reading screen's, and would open a saved page at the top of its chapter.
- **MangaTown is a chapter source, for manhwa and manga.** It has all three series complete (39, 29 and 36 chapters), two of them under the name a translator gave them ("Aching", "You Become Dumb if You Like Someone"). It serves its pages to anyone, its robots file leaves them open, and its pictures carry no lock. Its terms allow personal use, and no program that asks faster than a person would. So a series is looked up by its Korean or Japanese name first, which takes about four requests in all, and other names are only tried when that finds nothing. Its robots file closes its search; MangaHere, run by the same people, has the same series under the same addresses and leaves its search open, so series are looked for there.
- **comix.li itself stays out.** It gives its chapters to its own site only (found 2026-12-31). That is a lock, and locks are not worked around.
- **More ways a series looked empty, fixed at the sources already in use.** Asura Scans is also searched under the names translators gave a series. Weeb Central's rows are read when they count by season ("S3 - Chapter 235": Tower of God went from nothing to 652 chapters) or as "No. 96" (Hima-Ten!), and a series it keeps as whole volumes lists those (Nana).
- **The fullest source is counted in whole chapters.** One in parts (12.1, 12.2) counts once and extras (12.5) not at all, or a source that cuts its chapters up would always come first. A list put together from several sources no longer shows a chapter whole and in parts.
- **A first list does not wait for the slowest source.** It is shown once one source has every chapter there is, or after a second half of them, and the rest follows within seconds. Eight series nobody had opened took 0.3 to 2.6 s before and 0.06 to 1.4 s now.
- **Browse goes on by itself.** It brings 50 titles at a time (36 before) as the reader nears the foot, six times in a row, then waits for "Show more". A list goes up to 5,000 titles, which is as far as AniList lets one go (2,160 before). It is kept for an hour as far as it was scrolled, so going back from a series lands on the same place. When the next titles fail to load, the ones on screen stay.
- **Covers keep up with the scroll on a phone.** The sharp covers of titles already scrolled past held up the small ones of the titles coming into view, so in a list nobody had opened yet only 16 to 30% of the covers on screen had a picture while it moved. Sharp ones are now fetched three at a time, for covers on screen only: 100%. AniList's picture server sends about 1 MB a second, and that is the limit that is left.
- **A changed source counts from the next press.** A chapter that had been fetched ahead used to open with the old source's pages for a moment.
- **Checked** on 112 of the most read, trending and new manhwa: 14 had nothing to read before, 1 now. 68 such manga: 7 before, 2 now (Shangri-La Frontier, and a two-chapter exhibition extra of Vagabond). 40 manhwa picked at random from the 150th to the 2,000th most read: at least 19 before, 4 now, and 5 more stop well before the newest chapter. 30 manga picked the same way, down to the 4,000th: none has nothing now. Each was checked by the program's own matching; wrong series were not seen, but the 250 were not read one by one.
- **Limits to know.** MangaTown's pictures take about 0.8 s each (Weeb Central 0.4), and it hands out many manga chapters one page at a time, so those fill in a little later when read fast.
- **Tested** on a separate copy in a real browser at phone and desktop sizes: the three series from the cover to a chapter's pages, a library title saved with three chapters (it has 36 after opening it), Browse down to 291 titles and back, a next page that fails, and 25 ways of going between pages, also with less motion and in a browser that leaves the place to the page, as Safari may. Not tested on a real phone.

**A shorter library panel (2027-01-02, later still).** The owner said, with a picture of a title with 218 chapters in the library panel: "It should not immediatley show all chapters if there are too many ,instead, there should be a show more chapters type of thing, also chapters should be searchable there, also an option to go to details page instead of immedateily start reading".

- **Ten chapters at first, and "Show more chapters" for 50 more.** The list starts at the chapter the reader is on, so cutting it short does not hide their place; "Show earlier chapters" brings the ones before it.
- **Chapters can be searched there** by number ("12", "Chapter 12") or name, with the same field and the same rule as on the title's page (`findChapters` in `client/src/lib/library.ts`).
- **"Details" stands beside "Start reading".** It was there as a small "Catalogue page" link under the name, which did not read as the way to the details page.

### Open decisions

- **A visitor's reading place.** Reading is open to everyone since 2026-12-31, but only an account keeps the place. Remembering a visitor's place on their own device is possible later if it is missed.
- **Chapter coverage.** Manga is read from MangaDex, Weeb Central or MangaTown, manhwa from those three plus Asura Scans and Lagoon Scans, and explicit manhwa from manga18fx too. On 2027-01-02 that left about 1 in 10 of the less read manhwa with nothing to read, mostly ones sold in English. Three more open sites were tried for those and do not have them either.
- **Remembering the chosen source, and the choice about mature series, in the account.** Both are kept per browser today. Keeping them in the account would carry them between devices and needs a small database change.
- **MyAnimeList scores.** Asked of the owner on 2026-12-31, not answered yet.
- **Catalogue at scale.** AniList's request limit is shared by all visitors. Decide on a long-term source before a public launch.
- **AI provider** for the reading assistant.
- **Production hosting** for the server itself and file storage. The database goes to Supabase (owner, 2027-01-01); the server still runs on the owner's computer. The owner plans to use Vercel (2027-01-02). That cannot include the chapter sources: Vercel's acceptable use policy (April 2026) forbids scraping and proxying, Komahwa does both to show a chapter, and Vercel may suspend an account for it. Another host does not solve this: Netlify, Railway, Render, Fly.io and DigitalOcean all forbid content that infringes copyright, and Railway also forbids proxies, and scrapers that break a site's terms (checked 2027-01-02). The owner wants a public link for their portfolio, and not on Vercel (2027-01-02: "what i wanted was another option aside from vercel so we can run it publicly (only for portfolio tbh)"). A samples-only version for Vercel was built that day and taken out again at their request. Suggested instead, not answered yet: Railway, with the chapter sources switched off there. Its free plan runs the server and PostgreSQL together, needs no card, sleeps when idle and wakes by itself (checked 2027-01-02).

## Brand Commitments

- **Name:** Komahwa (owner, 2026-12-31). "Koma" is a manga panel in Japanese; "hwa" is the hwa of manhwa and the Korean counter for chapters. So the name covers both formats. It was PANEL until then, chosen "for now" on 2026-12-27 (EPILOG was considered).
- **Mark:** a K made of three panels: a tall amber strip (a manhwa scroll) and two slanted paper-white panels (manga), with gutters between them. The wordmark is KOMA in paper-white and HWA in amber.
- **Visual reference:** received 2026-12-27 and saved at `.impeccable/reference/owner-reference.png` (a dark reader screen with lime pill buttons). The owner's guidance on it: "I'm not saying to totally follow this exactly, like the color etc, what i am trying to say is it should be modernized, provides great user-experience, and very different from the usual reading sites." So it is a mood, not a template: calm dark layout, big plain titles, pill choices with a lime outline, room to breathe. Its reader composition (a large reading area with a settings/comments sidebar) guides the Phase 2 reader.
- **Direction stated by the owner:** dark-first, minimalist, modern, premium, cinematic. Black and charcoal backgrounds. Lime-green accent for active states and important actions. Rounded containers (about 12–20px) with subtle borders. Smooth transitions, micro-interactions, and subtle hover animations. Clean, highly readable typography. Consistent spacing. High-quality cover artwork. No visual clutter.
- **Suggested palette:** primary background `#0A0A0A`, secondary background `#141414`, card `#1B1B1B`, elevated `#222222`, accent `#B5E61D`, primary text `#FFFFFF`, secondary text `#A0A0A0`, muted text `#666666`, borders `#303030`.
- **Suggested typefaces:** Inter, Manrope, or Plus Jakarta Sans. Manrope was used until 2026-12-29. **In use now:** Bricolage Grotesque for headings and names (since 2026-12-31) and Public Sans for everything else, both self-hosted.
- **Amber is Komahwa's own colour (since 2026-12-31; it was lime before).** It marks the primary action on the dark page, the current selection, progress, and focus. Cover art supplies every other colour.
- **Cover artwork is the page's light (since 2026-12-31).** It fills the hero and sits behind a featured title, fading into the dark page. The coloured sheets of 2026-12-29 were removed.
- **Colours in use since 2026-12-31:** background `#0b0b0d`, layers `#121215` / `#19191d` / `#212126`, borders `#35353c`, text `#f4f2ed`, secondary text `#aba9a4` and `#8f8d89`, accent `#ffb224` (amber). These replace the suggested palette above.
- **Text contrast.** The suggested muted grey `#666666` is too faint for small text, so readable secondary text uses lighter greys (now `#aba9a4` and `#8f8d89`). The faintest grey is kept for disabled and decorative marks.
- **Signature detail:** the page strip. Progress is drawn as one tick per page or chapter, lit up to where the reader stopped.

## Evidence on Hand

- **The reference image arrived on 2026-12-27** (see Brand Commitments).
- Phase 1 code exists and runs (see Build status). No real content files or licensed cover art exist yet; sample titles use artwork the app draws itself.
- Realistic sample data is allowed during development. The app must stay ready for real database integration.
- Title metadata comes from AniList (in use since 2026-12-27). Jikan remains an alternative.
- Chapters come from the five sources named under Hard constraints (the first in use since 2026-12-31).

## Product Principles

1. The reading experience matters most. Every other feature supports it.
2. Manga and manhwa are equals. Each gets a reader built for its format.
3. Private use only. Chapters are read from their source at the moment of reading; the app stores and passes on none of them.
4. Everything shown must work. No decorative controls.
5. Phone and desktop are both first-class.

## Accessibility & Inclusion

No formal standard has been set. The brief requires excellent readability, keyboard navigation in the reader, touch-friendly controls, and a selectable interface language.
