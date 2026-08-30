# Moneyman

A simple, private expense tracker for Android and iOS. Built for personal daily use — no ads, no third-party accounts, no clutter.

**Status:** Version 1 is feature-complete and in daily personal use. See [VERSION_1.md](VERSION_1.md) for the technical write-up, including the running backlog of ideas being considered for v2.

## Features

- **Quick expense entry** — amount, category, subcategory, place, person, note, and date
- **Split expenses** — divide a one-time cost (e.g. a 3-month gym membership) evenly across future months automatically
- **Recurring expenses** — rent, subscriptions, SIPs — set once, with an optional end date, and monthly entries generate themselves
- **Place search** — search real places via Google Maps; save one once and reuse it instantly on every future visit, with an exact link back to it
- **Filtering** — by week / month / all-time / a custom date range, combined with category, subcategory (nested under category), place, and person filters that all apply together at once
- **Monthly summary** — total spend with breakdowns by category, subcategory, place, and person
- **Cloud sync** — your data follows you across app updates automatically
- **Optional backup** — link an email/password to recover your data after a reinstall or a new phone
- **Manage your data** — rename or archive categories and places from Settings; a rename updates every expense that used it, instantly

## Tech stack

| Layer | Choice |
|---|---|
| App | React Native + Expo (SDK 57) |
| Navigation | React Navigation (bottom tabs + nested stacks) |
| Data & sync | Firebase Firestore |
| Auth | Firebase Authentication (anonymous, upgradeable to email/password) |
| Place search | Google Places API |
| Builds | EAS Build (Android APK) + EAS Update |

See [VERSION_1.md](VERSION_1.md) for the full technical write-up — data model, architecture decisions, and how each feature actually works under the hood.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) and npm
- A Firebase project with **Firestore** and **Authentication** (Anonymous + Email/Password sign-in methods) enabled
- A Google Cloud project with the **Places API** enabled (same project as your Firebase project, since a Firebase project *is* a Google Cloud project) — requires a billing account attached, though normal personal use stays within Google's free tier
- An [Expo](https://expo.dev) account, for building a standalone app

### Setup

```bash
git clone <this-repo>
cd moneyman
npm install
cp .env.example .env
```

Fill in `.env` with:
- Your Firebase project's web config (Firebase console → Project settings → General → Your apps)
- Your Google Places API key (Google Cloud console → APIs & Services → Credentials)

### Run it locally

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app on your phone (Android or iOS). This requires `npx expo start` to be running on your computer every time — Expo Go loads the app live from that dev server, so closing the terminal or losing the connection means the app can't load until you start it again.

### Build a standalone app (Android)

```bash
npx eas build --platform android --profile preview
```

This produces an installable `.apk` you can put directly on your phone — a real, standalone app with no laptop or Expo Go needed afterward. See [VERSION_1.md](VERSION_1.md) for the one-time EAS/Firebase/Google Cloud setup this depends on.

There's no equivalent one-command standalone build for iOS yet — a real, standalone iOS app (same no-laptop-needed experience as the Android APK) requires an Apple Developer Program membership ($99/year) and distributing through TestFlight. Until/unless that's set up, iOS testing stays on Expo Go above.

## Project structure

```
App.js                Navigation structure (tabs + nested stacks)
src/
  components/          Reusable UI pieces (inputs, dropdowns, modals)
  lib/                 Firebase/Firestore data access and business logic
  screens/             One file per screen
```

## License

Private project, built for personal use.
