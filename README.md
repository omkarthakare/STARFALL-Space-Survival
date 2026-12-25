# STARFALL — Space Survival

A 3D browser arcade space survival game built with **React, TypeScript, Vite, Three.js / React Three Fiber, Zustand, Tailwind CSS**, backed by **Node.js / Express.js** and **Supabase PostgreSQL & Authentication**.

## Implemented Features

### 3D Gameplay & Combat
- **Three.js + React Three Fiber** 3D space arena with procedural ships, rotating asteroid fields (with fragment splitting), deep starfield, volumetric nebula clouds, and pooled instanced projectiles/particles.
- **5 Unlockable Ships**: `FALCON MK-IV`, `PHANTOM X-9`, `TITAN AEGIS`, `VIPER FURY`, `NOVA APEX` — each with distinct 3D models, speed, hull, shield, damage multiplier, and signature special abilities.
- **5 Switchable Weapons** (`1`–`5`): Plasma Cannon, Laser Blaster, Homing Missile Launcher, Spread Shot, Piercing Railgun.
- **4 Special Abilities** (`Space`): EMP Blast, Energy Shield, Missile Barrage, Time Slow.
- **5 Enemy Classes**: Scout, Fighter, Tank, Interceptor, Elite — with distinct AI movement & firing patterns.
- **3 Unique Bosses**: Void Destroyer (Wave 5), Nebula Reaper (Wave 10), Star Eater (Wave 15+) with multi-phase attack patterns.
- **4 Playable Game Modes**: Survival, Boss Rush, Time Attack, Training.
- **Desktop & Mobile Controls**: WASD/Arrows + Mouse Aim + Click + Shift Boost + Space Ability + ESC Pause, plus Mobile Touch Virtual Joystick & Action Buttons.

### Progression, Audio & Online Backend
- **Upgrades**: 11 multi-level upgrades across Ship, Weapons, and Abilities affecting real combat stats.
- **Missions & Achievements**: Daily mission progress tracking & claiming, plus 6 career achievements.
- **Procedural Web Audio Engine**: Ambient space synth drone + laser, explosion, boost, shield, pickup, and boss intro SFX respecting browser autoplay policies.
- **Graphics Presets**: `LOW`, `MEDIUM`, `HIGH` adaptive DPR, shadows, starfield, and asteroid density.
- **Express + Supabase Backend**: Authenticated game session lifecycle, server-side score plausibility validation, rate limiting, RLS-protected PostgreSQL schema, and global paginated leaderboards.

---

## Project Structure

```
STARFALL/
  src/                     # React + Three.js frontend
  server/                  # Node.js + Express + TypeScript backend
  supabase/migrations/     # PostgreSQL schema & RLS policies
  tests/e2e/               # Playwright browser tests
```

---

## Local Development

### 1. Frontend
```bash
npm install
cp .env.example .env
npm run dev
```

### 2. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
npm run dev
```

### 3. Database (`supabase/`)
Run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) in your Supabase SQL Editor.

---

## Testing & Verification

```bash
# Frontend TypeScript, lint, unit & component tests, and production build
npm run typecheck
npm run lint
npm test
npm run build

# Backend TypeScript, API integration tests, and production build
cd server
npm run typecheck
npm test
npm run build
```

---

## Deployment

### Frontend (Vercel)
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

### Backend (Render)
- Root Directory: `server`
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Health Check Path: `/api/health`
- Environment Variables: `NODE_ENV=production`, `PORT`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

> Note: Render free-tier web services spin down after periods of inactivity, so the first request after idle may take ~30–50 seconds to wake up.
