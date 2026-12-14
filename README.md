# Fotbal planner

A web app for organising casual football sessions. Players sign up through a shared link, and the
organiser manages sessions and keeps track of who has paid. In English and Czech.

**Live:** [fotbal.mike-le.info](https://fotbal.mike-le.info/)

## Features

**For players (no account needed)**

- Sign up for a session from a shared link, with capacity limits and duplicate-name checks
- Join the waitlist when a session is full; the first in line gets a place when someone cancels
- Cancel a registration, and see the price and payment details, including a payment QR code
- The app remembers you on your device, so cancelling doesn't need your phone number again
- Share a session from your phone's share sheet, with a link preview
- Look back at past games: the match recap, the full match video and who bailed
- Install the app on your phone's home screen

**For the organiser**

- Create sessions with date, location, capacity, price and payment information; open or close sign-up
- Create next week's session from an existing one, and add a player by hand
- Attach a full match video and a match recap
- See unpaid players across all past sessions, grouped by phone number, mark them as paid, and send
  payment reminders
- Player stats: games played, unpaid games and cancellations

## Tech stack

- **React 19** and **TypeScript**, built with **Vite**
- **TanStack Query** for server state, **axios** for HTTP
- **Tailwind CSS 4** with **daisyUI 5**
- **React Router 7**
- **Vitest** and **Testing Library** for tests
- Backend: a self-hosted **Strapi 5** API (separate repository)
- Hosted on **Vercel**

## Getting started

Prerequisites: Node.js 22 or later, and a running Strapi backend with the session and player
content types.

```bash
npm ci
cp .env.example .env    # set VITE_STRAPI_URL, e.g. http://localhost:1337
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run ESLint |
| `npm test` | Run the tests once |
| `npm run preview` | Preview the production build |

## Project structure

```text
src/
├── pages/            route screens: home, public session, past game, admin dashboard,
│                     session, debts, players, login, not found
├── components/       shared components, plus one folder per screen (admin-dashboard,
│                     admin-session, past-game, public-session)
├── i18n/             English and Czech text, one file per area
├── lib/              API client and calls (sessions, players, debts, auth), hooks and logic
└── types.ts          types for the Strapi content
```

Admin routes live under `/admin` and require login. The home page, the public session page
(`/s/:id`) and past games (`/past/:id`) don't.

## Quality

The quality gate is `npm run lint && npm run build && npm test`, and CI runs it on every pull
request. Work is planned, built and reviewed with the Claude Code workflow in
[`CLAUDE.md`](CLAUDE.md) and `.claude/`.

## Deployment

The app is a static single-page app on Vercel; `vercel.json` rewrites every route to `index.html`.
Set `VITE_STRAPI_URL` in the Vercel project to the production API. Production deploys from `main`;
releases are tagged `vYYYY.MM.DD`.
