# FitDay — Personalized Daily Exercise Tracker

A mobile-first, offline-capable PWA for planning weekly workouts, running guided exercise & rest timers, and tracking streaks.

## Features
- **Today Screen**: Daily workout list with progress ring, streak counter, optimistic set checkboxes, and quick-start timer.
- **Guided Workout Player**: Full-screen Exercise → Rest → Next Set flow with timestamp-accurate circular countdown, Web Audio API beeps/chime, Wake Lock, and completion rating.
- **Weekly Plan Editor**: Mon–Sun tabs, drag-and-drop reordering, 49 prebuilt exercises + custom exercise CRUD, day duplication, and starter templates.
- **History & Stats**: 12-week calendar heatmap, timezone-aware streaks (rest days don't break streaks), weekly completion %, and per-exercise progress.
- **Offline & PWA**: IndexedDB mutation queue (`POST /api/sync`) and service worker caching for Today's workout.

## Local Setup

1. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
3. Push database schema & seed exercises:
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Production / Postgres
Start local Postgres with Docker:
```bash
docker compose up -d db
```
Update `DATABASE_URL` in `.env` and `provider = "postgresql"` in `prisma/schema.prisma`.
