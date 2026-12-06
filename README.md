# Fotbal 2026

A web app for organising casual football sessions. Players sign up through a shared link, and the
organiser builds teams, runs the game with a round timer, records goals and keeps track of who has
paid.

**Live:** [fotbal-2026.vercel.app](https://fotbal-2026.vercel.app)

## Features

**For players (no account needed)**

- Sign up for a session from a shared link, with capacity limits and duplicate-name checks
- Cancel a registration and see payment details, including a payment QR code
- Follow a game in progress: teams, recent goals and standings
- Look back at past games, with the match recap and the full match video

**For the organiser**

- Create sessions with date, location, capacity and payment information, and open or close sign-up
- Build teams by drag and drop, for two-team or three-team games
- Run the game with a round timer (with a notification when time is up) and record goals, with undo
- Three-team games use a fixed round-robin, so every team plays the same amount; standings rank by
  points, then goal difference
- Attach goal videos and a full match video
- See unpaid players across all past sessions, grouped by phone number, and mark them as paid

## Tech stack

- **React 19** and **TypeScript**, built with **Vite**
- **TanStack Query** for server state, **axios** for HTTP
- **Tailwind CSS 4** with **daisyUI**, **dnd-kit** for drag and drop
- **React Router 7**
- Backend: a self-hosted **Strapi 5** API (separate repository)
- Hosted on **Vercel**

## Getting started

Prerequisites: Node.js 20 or later, and a running Strapi backend with the session, player, team,
round and goal content types.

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
| `npm run preview` | Preview the production build |

## Project structure

```text
src/
├── pages/            route screens: public session, past game, admin dashboard, session, game, debts
├── features/game/    live game (two- and three-team modes), team board, round timer, goal videos
├── components/       layout, auth guard, payment card
├── lib/              API client and calls (sessions, game, debts, auth)
└── types.ts          types for the Strapi content
```

Admin routes live under `/admin` and require login; the public session page (`/s/:id`) and past
games (`/past/:id`) don't.

## Quality

ESLint and the TypeScript build are the checks today; there is no test suite yet. Work is planned,
built and reviewed with the Claude Code workflow in [`CLAUDE.md`](CLAUDE.md) and `.claude/`.

## Deployment

The app is a static single-page app on Vercel; `vercel.json` rewrites every route to `index.html`.
Set `VITE_STRAPI_URL` in the Vercel project to the production API.
