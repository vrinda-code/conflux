# Conflux

Campus navigation, shared-resource booking and an AI guide for the core academic area of **MAHE Bengaluru** (MIT Bengaluru, Govindapura, Yelahanka).

> **Coverage:** the map covers places within a **500 m radius** of the campus centre (`13.12645, 77.58906`), taken from OpenStreetMap. Buildings outside that circle, or not named in OpenStreetMap, are not included. The radius can be widened with `--radius=` (see below).

**Stack:** MongoDB · Express 5 · React 19 · Node · TypeScript · Leaflet + OpenStreetMap · Claude API

## Features

| Page | What it does |
| --- | --- |
| `/` Home | Destination search, live network stats, quick access to places, active alert banner |
| `/map` | Full OpenStreetMap map, search + category filters, walking routes (distance and time), "my location" start point |
| `/resources` | Live shuttle / bike / EV availability, book and cancel (sign-in required) |
| `/operations` | Admin only: stats, toggle availability, post and resolve alerts |
| `/login` | Register / sign in (JWT) |
| `/about` | Project overview |
| Chat bubble | AI assistant on every page, answers from live campus data and links places on the map |

## Setup

```bash
# 1. API
cd server
cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET (see below)
npm install
npm run seed                # resources, alerts and the admin account
npm run import:osm -- --replace   # loads campus places from OpenStreetMap
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

Generate a JWT secret:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` before seeding to create the admin login.
`npm run seed` wipes resources, bookings and alerts (users and locations are kept).

## AI assistant

`POST /api/chat` builds a snapshot of the live database (places, resource availability, active alerts)
and sends it with the conversation to Claude. The model is told to answer only from that data and never
invent timings or menus. Place names in replies become "show on map" chips.

- Set `ANTHROPIC_API_KEY` in `server/.env` to enable Claude (`ANTHROPIC_MODEL` is configurable).
- With no key, the chatbot still works in a simple keyword fallback mode, so the app never breaks.
- The API key lives only on the server. The endpoint is rate-limited (15 requests/minute per IP).

## Campus places come from OpenStreetMap

There are no hand-written locations. `npm run import:osm` asks the Overpass API for every **named**
building, gate, food place, sports area and shop within **500 m** of the campus centre
(`13.12645, 77.58906`) and stores them with their real coordinates and names, so the pins match what
the map shows.

```bash
npm run import:osm -- --replace        # first time: clears old locations, then imports
npm run import:osm                     # later: adds new places, keeps your edits
npm run import:osm -- --radius=800     # search wider (default is 500 m)
```

Notes:
- Only places that are **named in OpenStreetMap** are imported. If a building is missing, add it on
  openstreetmap.org (it's a free, editable map), then re-run the import.
- Types and categories (Hostel, Academic, Food, ...) are guessed from OSM tags and the place name.
  Fix any wrong ones in the database, or remove junk entries from **Operations → Locations → Remove**.
- Admins can still drag a pin on **Map → Edit positions** to fine-tune it.
- Names appear next to the pins on the map once you zoom in.

## OpenStreetMap notes

- Tiles come from `tile.openstreetmap.org` and routes from the FOSSGIS OSRM walking service
  (`routing.openstreetmap.de`). Both are free community services with fair-use limits, which is fine for
  a student project. For real traffic, use a tile provider (MapTiler, Stadia, ...) or self-host.
- The "© OpenStreetMap contributors" attribution is required and is shown on the map and in the footer.
- If the routing service is unreachable, the app falls back to a straight-line estimate and says so.

## API overview

| Method | Route | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | signed in |
| GET | `/api/locations` (`?q=`, `?category=`), `/api/locations/:id` | public |
| POST / PATCH / DELETE | `/api/locations`, `/api/locations/:id` | admin |
| GET | `/api/resources` | public |
| PATCH | `/api/resources/:id` | admin |
| GET / POST | `/api/bookings/mine`, `/api/bookings` | signed in |
| PATCH | `/api/bookings/:id/cancel` | owner |
| GET | `/api/alerts`, `/api/stats` | public |
| POST / PATCH | `/api/alerts`, `/api/alerts/:id/resolve` | admin |
| POST | `/api/chat` | public, rate-limited |

## Deploying

- **API:** set all `server/.env` values on your host, plus `CLIENT_URL` (your site's origin). Build with `npm run build`, run with `npm start`.
- **Client:** set `VITE_API_URL` to your API's URL ending in `/api`, run `npm run build`, and host `client/dist`.
  Add a rewrite of all paths to `index.html` so deep links like `/map` work on refresh.
- In MongoDB Atlas, restrict Network Access to your host instead of `0.0.0.0/0` where you can.

## Security

Never commit `server/.env`. It is already in `.gitignore`.
