# Version 1 — Technical Write-Up

This document explains what was built, why it was built that way, and how each piece works — for a developer (including future-you) or an AI assistant picking this codebase up cold, with no memory of how it got here.

**Status:** Version 1 is feature-complete and currently in daily personal use for real-world testing. Anything that surfaces during that testing — bugs or new feature ideas — belongs in [Known limitations / ideas for v2](#known-limitations--ideas-for-v2) at the bottom of this document.

## Contents
- [Goals and constraints](#goals-and-constraints)
- [Tech stack decisions](#tech-stack-decisions)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [Authentication](#authentication)
- [Core architectural pattern: ID references + lookup hooks](#core-architectural-pattern-id-references--lookup-hooks)
- [Feature walkthroughs](#feature-walkthroughs)
- [Navigation structure](#navigation-structure)
- [Environment variables and secrets](#environment-variables-and-secrets)
- [Firestore security rules](#firestore-security-rules)
- [Build and deployment](#build-and-deployment)
- [Known limitations / ideas for v2](#known-limitations--ideas-for-v2)

## Goals and constraints

This is a personal expense tracker, built with three constraints held throughout:
1. **Zero cost.** Every backend choice had to fit inside a free tier with no credit card, until the Places API was added deliberately (with billing enabled but usage that should never leave the free tier).
2. **No backend code to maintain.** The app talks directly to Firebase from the client — there's no server to deploy or scale.
3. **Simple to use.** No forced categorization, no required fields beyond amount — everything else (category, subcategory, place, person) is optional and free-typed, remembered as you go rather than pre-configured.

## Tech stack decisions

| Decision | Why |
|---|---|
| **React Native + Expo** over native Android/iOS | One codebase for both platforms; Expo Go allows live testing without a Mac (even for iOS) and without native build tooling. |
| **Firebase Firestore** (NoSQL) over PostgreSQL | Expense data is inherently per-user and isolated — no cross-user joins, no shared data. Firestore connects directly from the client with no backend, and scales this shape of data well. A relational database (Postgres/Supabase) would help mainly for admin-wide analytics or shared/multi-user data, neither of which this app has. See [the ID-reference pattern](#core-architectural-pattern-id-references--lookup-hooks) below for how we got relational-style rename behavior without switching databases. |
| **Firebase Anonymous Auth** as the default | No login screen, no friction — every install just works. Upgradeable to email/password later (see [Authentication](#authentication)) without losing data or changing the user's ID. |
| **EAS Build/Update** over Firebase Data Connect / Google Cloud SQL for Postgres | Firebase's own Postgres option (Data Connect) requires an always-on, continuously-billed Cloud SQL instance and the Blaze plan — it isn't actually free. Supabase would be free if we ever move to relational, but wasn't needed. |
| **Google Places API** via direct REST calls, not a UI library | Avoids a heavy third-party autocomplete component with its own styling assumptions; a small `fetch`-based wrapper (see `src/lib/placesApi.js`) integrates cleanly with the app's existing custom components. |

## Project structure

```
App.js                      Navigation tree: bottom tabs, each owning a nested stack
index.js                     Expo entry point
app.json / eas.json          Expo config / EAS build profiles
.env / .env.example          Firebase + Google Places config (see below)

src/
  lib/
    firebase.js              Firebase app/auth/db initialization
    auth.js                  Email-link / restore-backup flows
    AuthContext.js           React context exposing { uid, email }, runs recurring backfill on launch
    expenses.js               Firestore CRUD for expenses (manual, split-generated, recurring-generated)
    recurring.js              Recurring expense templates + the backfill algorithm
    categories.js             ID-based category store (find-or-create, rename, archive)
    subcategories.js          ID-based subcategory store (scoped to a categoryId)
    categoryLookup.js         Hook: resolves categoryId/subcategoryId -> display name
    places.js                 ID-based place store (find-or-create by Google placeId or by name, rename, archive)
    placeLookup.js             Hook: resolves placeId -> display name/maps link
    placesApi.js               Google Places REST wrapper (autocomplete search + place details)
    tags.js                    Generic flat name-based store, still used for Place and Person quick-suggestions
    dateUtils.js                Date math: start/end of day, week, and month; month arithmetic with day clamping

  components/
    TagInput.js                Free-text field with autocomplete dropdown (category/subcategory/person)
    PlaceInput.js               Place field: own-history autocomplete + "search a new place" modal
    RenameModal.js              Text-input modal used by Categories/Places settings screens
    PasswordInput.js            Password field with Show/Hide toggle
    ExpenseListItem.js          One row in the expense list

  screens/
    ExpenseListScreen.js        Home tab: total, date range, applied-filter chips, expense list
    FiltersScreen.js            Dedicated screen for combining Category/Subcategory/Place/Person filters
    AddExpenseScreen.js         Add an expense (manual or split-across-months)
    EditExpenseScreen.js        Edit/delete an existing expense
    RecurringListScreen.js      List of recurring templates (active/stopped)
    AddRecurringScreen.js       Create a recurring template
    SummaryScreen.js            Monthly totals + breakdowns
    SettingsScreen.js           Menu: Sign in & Backup / Categories / Places
    BackupSettingsScreen.js     Link email / restore a backup
    CategoriesScreen.js         Rename/archive categories and subcategories
    PlacesScreen.js             Rename/archive places
```

**A requirement for anywhere `TagInput`/`PlaceInput` is used:** the screen's outer `ScrollView` (Add/Edit Expense, Add Recurring) must have `keyboardShouldPersistTaps="handled"`. Without it, Android treats a tap on a suggestion as a tap outside the currently-focused input and blurs/dismisses the keyboard before the suggestion's own `onPress` runs — the suggestion list closes, but nothing gets selected. This isn't specific to `TagInput`'s own internals; it has to be set on every scrollable ancestor, not just the one immediately wrapping the suggestion list.

## Data model

Everything lives under `users/{uid}/...` in Firestore, scoped by the signed-in user's ID.

### `expenses/{id}`
```
amount            number
categoryId        string (-> categories/{id})
subcategoryId      string | null (-> subcategories/{id})
placeId            string | null (-> places/{id})
person             string (free text, not ID-referenced - see note below)
note               string
date               Firestore Timestamp
source              "manual" | "split" | "recurring"
groupId             string | null   - shared by all installments of one split, or the recurring template's id
groupIndex          number | null   - e.g. 2 (of 3) for a split
groupTotal          number | null   - e.g. 3, total installment count for a split
```

### `categories/{id}` and `subcategories/{id}`
```
categories:     { name, nameLower, archived, createdAt }
subcategories:  { categoryId, name, nameLower, archived, createdAt }
```
`id` is an auto-generated Firestore document ID, deliberately independent of the name (see the [ID-reference pattern](#core-architectural-pattern-id-references--lookup-hooks)). `nameLower` exists purely so a case-insensitive "does this name already exist" lookup can be done with a plain Firestore `where` equality query.

### `places/{id}`
```
{ name, nameLower, mapsLink, placeId, archived, createdAt }
```
`placeId` here is *Google's* place ID (from the Places API), stored so a future search for the same real-world place is recognized and reused rather than duplicated, even if the typed text varies slightly.

### `recurringExpenses/{id}`
```
{ amount, categoryId, subcategoryId, placeId, person, note,
  startDate, endDate (null = open-ended), active, lastGeneratedDate }
```
A template, not an expense — see [recurring expenses](#3-recurring-expenses--the-backfill-algorithm) below for how entries get generated from it.

### `places`/`categories` vs `people` — an intentional inconsistency

`person` on an expense is a plain string, backed by the generic flat store in `tags.js` (same mechanism originally used for all four tag types). Category, subcategory, and place were upgraded to ID-referenced records because (a) rename needed to propagate and (b) place needed to store a Google-resolved maps link. Person never needed either, so it was deliberately left on the simpler mechanism rather than upgraded for consistency's own sake.

## Authentication

There is no login screen. On first launch, `firebase.js` signs the device in **anonymously** — this is what scopes all Firestore data under `users/{uid}/...` without asking the user to do anything.

The risk: an anonymous account's data is tied to that one device's local storage. Uninstall the app, clear storage, or switch phones, and a *new* anonymous UID is created — the old data still exists in Firestore but is no longer reachable.

The mitigation (`BackupSettingsScreen.js` / `src/lib/auth.js`):
- **Link an email** (`linkEmailAccount`) upgrades the anonymous account to a permanent email/password account **without changing its UID** — all existing data stays attached.
- **Restore a backup** (`signInWithBackupAccount`) signs in with a previously-linked email/password on a new device/install, replacing whatever anonymous session is active, and regaining access to that account's data.

`AuthContext.js` exposes `{ uid, email }` via React context and keeps both in sync as auth state changes (initial anonymous sign-in, linking, or switching accounts).

## Core architectural pattern: ID references + lookup hooks

This is the single most important pattern in the codebase, and it exists to solve one problem: **renaming a category (or place) needs to update every expense that used it, instantly, without a bulk-update job.**

**The naive approach** (what v1 started with) copies the category name as a plain string onto every expense. Renaming then means either leaving old expenses with the stale name, or rewriting every matching expense document — expensive and easy to get subtly wrong (e.g. via a batched write with a `where` query that must stay in sync with however many expenses exist).

**The pattern used instead:**
1. Categories/subcategories/places are their own Firestore documents with a **stable, name-independent ID** (`categories.js`, `subcategories.js`, `places.js` — all expose `findOrCreate*`, `rename*`, `set*Archived`, `subscribeTo*`).
2. Expenses store the **ID** (`categoryId`, `subcategoryId`, `placeId`), never a copy of the name.
3. Renaming = one `updateDoc` on one document. Every expense referencing that ID reflects the new name the next time it's displayed — no migration needed.
4. Since nothing is denormalized, **every screen that displays an expense's category/place must resolve the ID to a name itself.** This is done via two hooks — `useCategoryLookup(uid)` and `usePlaceLookup(uid)` — each subscribing to the relevant collection(s) and exposing resolver functions (`categoryName(id)`, `placeName(id)`, etc.) plus a `findByName` helper used for scoping autocomplete suggestions.
5. Screens that list/filter/summarize expenses (`ExpenseListScreen`, `SummaryScreen`, `RecurringListScreen`) use an **adapter pattern**: map the raw Firestore data into a shape with `category`/`subcategory`/`place` as resolved display strings, then run all the existing filter/group logic against those resolved strings unchanged. This keeps the filtering code itself simple (string equality) while the ID/name resolution happens once, up front.

**A consequence: delete became archive.** If a category document were hard-deleted, any expense still referencing its ID would have nothing to resolve — it'd display blank. So "removing" a category or place from Settings sets `archived: true` (hides it from future autocomplete) rather than deleting the document. Historical expenses keep resolving correctly regardless.

**Why not just use PostgreSQL if this is what we needed?** This get us the specific benefit we needed (rename propagation via a foreign-key-like reference) without giving up Firestore's zero-backend, scales-per-user-naturally model. A full relational migration was considered and explicitly deferred — see the "Tech stack decisions" table above.

## Feature walkthroughs

### 1. Split expenses
`addSplitExpense` (`expenses.js`) divides a fixed total across N consecutive months, generating N independent expense documents in one batch write, tagged with a shared `groupId` and `groupIndex/groupTotal` (e.g. "2 of 3") for display. The **last** installment absorbs any rounding remainder so the sum always exactly equals the original total. All installments are created immediately — unlike recurring expenses, there's nothing to wait for since the total count is known upfront.

### 2. Category → Subcategory autocomplete scoping
Subcategory suggestions aren't a flat list — `AddExpenseScreen`/`EditExpenseScreen`/`AddRecurringScreen` use `findCategoryByName` to find the currently-typed category (if it matches an existing one), then filter subcategories to `s.categoryId === matched.id`. This means subcategory suggestions are only ever relevant to whichever category is currently selected.

### 3. Recurring expenses & the backfill algorithm
A recurring expense is a **template**, not a ledger entry. `runRecurringBackfill` (`recurring.js`) is called every app launch (from `AuthContext.js`) and:
1. Loads all `active` templates (or specific ones, right after creation).
2. For each, walks forward month-by-month from `lastGeneratedDate` (or `startDate` if never generated) up to today, capped at 36 periods as a safety limit against a very long-unused app.
3. Batch-creates one expense document per due month, tagged `source: "recurring"` and `groupId: <templateId>`.
4. Updates `lastGeneratedDate`, and deactivates the template if it just generated through its `endDate`.

This means opening the app after being away for 3 months correctly backfills all 3 months of rent, dated to their correct months — not lumped into today.

### 4. Filters (`ExpenseListScreen.js` + `FiltersScreen.js`)
Filtering has two independent axes that combine together:

**Date range** — This Week / This Month / All Time / Custom, shown as a segmented control. Week and month both filter on a bounded start *and* end (`startOfWeek`/`endOfWeek`, `startOfMonth`/`endOfMonth` in `dateUtils.js`; week starts Sunday), so an expense dated outside the current period never leaks in regardless of when it was created (relevant for split/recurring expenses, which are dated into future months at creation time). Custom opens a From/To date picker pair (`@react-native-community/datetimepicker`, the same component used on Add/Edit Expense) and filters inclusively between the two selected days.

**Category / Subcategory / Place / Person** — a dedicated `FiltersScreen`, pushed from a "⚙ Filters" chip on the expense list, modeled after Amazon/Flipkart-style filter screens: a left column lists the three filterable types (Category, Place, Person — Subcategory isn't its own top-level entry since it's meaningless without a category), and the right pane shows the selectable values for whichever type is active, with a small dot next to any left-column entry that currently has a value set. Picking a category reveals its subcategories inline in the same pane. All four filters (category, subcategory, place, person) combine with **AND** — e.g. Category = Gym *and* Place = ABS Fitness at once — and are committed back to the expense list via `navigation.navigate("ExpensesList", { filters })`, the standard React Navigation pattern for returning data to a previous screen. `Reset` clears the screen's selections; `Apply` is what actually commits them.

Back on the expense list, every active filter shows as its own removable chip ("Category: Gym ✕") next to the Filters chip, so the current filter state is always visible without opening the Filters screen — tapping a chip's ✕ drops just that one filter directly.

Option lists shown in `FiltersScreen` (which categories/places/people appear as choices at all) are always derived from expenses within the currently-selected date range, not the full all-time tag lists, so stale/irrelevant options don't clutter the picker.

### 5. Google Places integration (`placesApi.js`, `PlaceInput.js`, `places.js`)
The Place field is a hybrid, not a pure live-search box:
- Typing autocompletes from **your own previously-saved places** first (instant, free, and guarantees exact reuse — critical since filtering matches by `placeId`).
- A **"🔍 Search a new place on Maps"** action opens a live Google Places Autocomplete search, debounced 300ms, using a **session token** (`newSessionToken()`) shared across the keystrokes-search calls and the final Place Details call — this is what keeps normal usage inside Google's free per-session pricing tier rather than the paid per-request tier. A fresh token is generated after each completed/abandoned search.
- Selecting a result calls the Place Details endpoint and constructs a maps link directly from coordinates (`https://www.google.com/maps/search/?api=1&query={lat},{lng}&query_place_id={placeId}`) — no map SDK, no map rendering, just a URL.
- `findOrCreatePlace` dedupes by Google's `placeId` first, falling back to name-matching (and backfilling the maps link onto an existing name-only record) so searching for a place you'd already saved as plain text upgrades it instead of creating a duplicate.

Net effect: visiting the same cafe 10 times a month costs **one** Google API call, ever — the other 9 visits reuse the saved record for free.

## Navigation structure

`App.js` sets up a bottom tab navigator (Expenses 💰 / Recurring 🔁 / Summary 📊 / Settings ⚙️), where **each tab owns its own native stack navigator** so that pushing e.g. Add/Edit Expense keeps the tab bar visible and only affects that tab's stack:

```
Tab.Navigator
├─ ExpensesTab   -> Stack: ExpensesList -> Filters / AddExpense / EditExpense
├─ RecurringTab  -> Stack: RecurringList -> AddRecurring
├─ SummaryTab    -> Stack: SummaryHome
└─ SettingsTab   -> Stack: SettingsHome -> BackupSettings / Categories / Places
```

## Environment variables and secrets

All config is loaded via Expo's `EXPO_PUBLIC_*` env var convention (`process.env.EXPO_PUBLIC_...`, inlined at bundle time):

- `.env` (git-ignored) holds real values for local development.
- `.env.example` (committed) documents the required variable names with empty values.
- **EAS builds don't read the local `.env`** — EAS uploads the project respecting `.gitignore`, so a git-ignored `.env` would be silently excluded from a cloud build. Instead, the same variables are registered as **EAS Environment Variables** (`eas env:set preview --name ... --value ...`), scoped to the `preview` environment, which `eas.json`'s `build.preview.environment: "preview"` explicitly links to.

Two env vars exist:
- `EXPO_PUBLIC_FIREBASE_*` (6 vars) — the Firebase web SDK config. **Not a secret** — Firebase's own documentation confirms this is safe to expose publicly; the real access control is the Firestore security rules below. Moved to env vars mainly so GitHub's secret scanner (which flags `AIzaSy...`-shaped strings) doesn't produce false-positive noise on a public repo.
- `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` — a real, billable key, restricted via Google Cloud's **API restrictions** to the Places API only (the correct security boundary for a key that ships inside a client app and can't truly be hidden). Application restrictions (Android/iOS) were deliberately left off since they only work with native Maps SDKs, not the plain REST calls this app makes.

## Firestore security rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

One rule, recursively covering every current and future subcollection under a user's document — a user (anonymous or email-linked) can only ever read/write their own data. No per-collection rule changes were needed as new collections (`subcategories`, `places`, etc.) were introduced.

## Build and deployment

- **EAS Build** (`eas build --platform android --profile preview`) produces a standalone, installable `.apk`. `eas.json`'s `preview` profile uses `distribution: internal` and `buildType: apk` (rather than the Play-Store-oriented `.aab`).
- **Signing** is fully EAS-managed (a keystore was generated once on the first build and is reused automatically for every subsequent build).
- **iOS** was deliberately kept on the free path: Expo Go loads the app directly, with no Apple Developer account ($99/year) needed unless/until a fully standalone iOS build with its own home-screen icon is wanted.
- Updating the app after a code change means: make the change → `eas build` again → install the new APK over the old one. Same package name + same signing key means Android treats it as an in-place update, preserving local storage (and therefore the anonymous auth session and all synced data).
- **Expo Go has a hard SDK-version ceiling.** The Expo Go app on a device only supports a specific Expo SDK (its version number tracks the SDK it supports, e.g. Expo Go 54.x only runs SDK 54 projects), and Play Store won't necessarily offer the newest Expo Go build the moment a new project SDK ships. When Expo Go reports the project as incompatible and reinstalling doesn't help, that's this ceiling, not a device problem — the fallback used here is testing JS-only changes via a rebuilt `preview` APK instead of Expo Go. A `development`-profile EAS build (`expo-dev-client`) would remove this dependency on Expo Go entirely going forward, at the cost of one extra one-time build; not yet set up.

## Known limitations / ideas for v2

This is the running backlog for v2 — add to it as real-world use during the v1 testing phase surfaces new gaps or requests, rather than opening a separate document.

- **No rename-with-historical-update for Person** — person stays a flat, non-ID-referenced string (see the note in [Data model](#placescategories-vs-people--an-intentional-inconsistency)).
- **Recurring templates don't support editing** (only Stop/Delete) — changing an amount or category means deleting and recreating the template.
- **Filters are single-select per dimension** — e.g. Category can be "All" or exactly one category, not several at once (though Category/Subcategory/Place/Person do combine together with AND — see the Filters section under Feature walkthroughs above).
- **Summary tab isn't affected by the Expenses tab's filters or date range** — it always shows the current calendar month's breakdown, with no way to view a different month or a filtered subset there.
- **Google Places search requires network connectivity** — offline, only previously-saved places autocomplete.
- Considered and explicitly deferred: migrating to PostgreSQL/Supabase (see "Tech stack decisions"), and a fully interactive pin-drop map view (would require `react-native-maps` + a Google Maps SDK key with the same billing implications as Places, and its own native build).
