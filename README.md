# Conflux

Campus navigation, shared-resource booking and a campus assistant for the core academic area of
**MAHE Bengaluru** (MIT Bengaluru, Govindapura, Yelahanka).

> **Coverage:** the map covers places within a **500 m radius** of the campus centre
> (`13.12645, 77.58906`), taken from OpenStreetMap. Buildings outside that circle, or not named in
> OpenStreetMap, are not included. The radius can be widened with `--radius=` (see below).

**Stack:** MongoDB · Express 5 · React 19 · Node.js · TypeScript · Vite · Leaflet + OpenStreetMap

---

## Features

| Page | What it does |
| --- | --- |
| **Home** `/` | Destination search, live network stats, quick access to places, active alert banner |
| **Map** `/map` | OpenStreetMap map with name labels, search and category filters, walking routes with distance and time, "my location" start point |
| **Resources** `/resources` | Live shuttle / bike / EV availability. Book and cancel (sign-in required) |
| **Operations** `/operations` | Admin only: stats, toggle availability, post and resolve alerts, remove places |
| **Login** `/login` | Register and sign in (JWT) |
| **About** `/about` | Project overview |
| **Chat bubble** | On every page. Answers questions about places, shuttles, bikes and EV charging from live data, and links places on the map |

Admins can also tick **Edit positions** on the Map page and drag a pin to fine-tune where it sits.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[React app<br/>React Router pages]
        MAP[Leaflet map]
        CHAT[Chat widget]
    end

    subgraph Server[Node.js + Express API]
        AUTH[Auth<br/>JWT + bcrypt]
        ROUTES[REST routes<br/>locations, resources,<br/>bookings, alerts, stats]
        BOT[Campus assistant<br/>rule-based]
    end

    DB[(MongoDB)]
    OSMT[OpenStreetMap<br/>map tiles]
    OSRM[OSM walking<br/>routing service]
    OVP[Overpass API<br/>one-time import]

    UI -->|/api requests| AUTH
    UI -->|/api requests| ROUTES
    CHAT -->|POST /api/chat| BOT
    AUTH --> DB
    ROUTES --> DB
    BOT --> DB
    MAP -->|tiles| OSMT
    MAP -->|walking route| OSRM
    OVP -->|npm run import:osm| DB
```

**How a request flows:** the React app calls the Express API under `/api`. Protected routes check a JWT
(sent as a `Bearer` token) and the user's role, then read or write MongoDB through Mongoose. The map
tiles and walking routes are fetched straight from OpenStreetMap services by the browser, not through
the API.

**Data model (MongoDB collections):**

| Collection | Holds |
| --- | --- |
| `users` | name, email, bcrypt password hash, role (`student` or `admin`) |
| `locations` | campus places: name, type, category, coordinates, availability, OSM id |
| `resources` | shuttles, bikes, EV chargers: type, location, capacity, availability |
| `bookings` | user + resource + seats + status (`active` / `cancelled`) |
| `alerts` | title, message, severity, active flag |

**Project structure:**

```
conflux/
├── .github/workflows/ci-cd.yml    CI/CD pipeline (GitHub Actions)
├── client/                        React + Vite front end
│   └── src/
│       ├── pages/                 Home, Map, Resources, Operations, Login, About
│       ├── components/            Navbar, CampusMap, ChatWidget, ...
│       ├── context/               Auth (login state)
│       ├── hooks/ lib/ api/       Data hooks, map + routing helpers, axios client
│       └── styles/app.css
└── server/                        Express + MongoDB API
    └── src/
        ├── models/                User, Location, Resource, Booking, Alert
        ├── controllers/ routes/   One pair per feature
        ├── services/chatService.ts   The campus assistant
        ├── middleware/            Auth, error handling
        ├── seed.ts                Resources, alerts, admin account
        └── importOsm.ts           Loads campus places from OpenStreetMap
```

---

## How to run it

### What you need
- **Node.js 22 or newer** (check with `node -v`)
- **MongoDB**: either MongoDB Community Server installed locally, or a free MongoDB Atlas cluster
- **Git** and a code editor such as VS Code

### First-time setup

You need **two terminals**: one for the API and one for the website.

**Terminal 1: the API**

```bash
cd server
npm install
```

Create your settings file by copying the template:

- Windows: `copy .env.example .env`
- Mac / Linux: `cp .env.example .env`

Open `server/.env` and fill in the values (see the table below). At minimum set `JWT_SECRET`, and set
`ADMIN_EMAIL` and `ADMIN_PASSWORD` if you want an admin login. Then load the data and start the server:

```bash
npm run seed                      # resources, alerts and your admin account
npm run import:osm -- --replace   # campus places from OpenStreetMap (needs internet)
npm run dev                       # API on http://localhost:5000
```

Wait for `MongoDB connected ✅` and `Conflux API running on http://localhost:5000`.

**Terminal 2: the website**

```bash
cd client
npm install
npm run dev                       # http://localhost:5173
```

Open **http://localhost:5173** in your browser.

### Every day after that

Run `npm run dev` inside `server` and `npm run dev` inside `client`. Keep both terminals open while you
use the site. Stop each with **Ctrl + C**.

### How to see it working
1. **Map:** click a place and check that a walking route appears.
2. **Chat bubble:** ask "where can I eat?" or "which shuttles are free?".
3. **Sign up**, then book something on **Resources**.
4. **Sign in as admin** (your `ADMIN_EMAIL`) to see **Operations** in the navbar, toggle availability and post an alert.
5. Check the API directly: http://localhost:5000/api/health and http://localhost:5000/api/locations.

### Environment variables

All of these go in `server/.env`. Never commit this file (it is already in `.gitignore`).

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. Local: `mongodb://127.0.0.1:27017/conflux` |
| `JWT_SECRET` | Yes | Long random string used to sign login tokens |
| `PORT` | No | API port (default `5000`) |
| `CLIENT_URL` | No | Website origin(s) allowed to call the API (default `http://localhost:5173`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | No | Used by `npm run seed` to create the admin login (password 8+ characters) |

Generate a `JWT_SECRET` with:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

The client has one optional variable, `VITE_API_URL`, only needed when the API is hosted on a different
address. In local development Vite forwards `/api` to the server, so it is not needed.

---

## How it works

### Campus places from OpenStreetMap

There are no hand-written locations. `npm run import:osm` asks the Overpass API for every **named**
building, gate, food place, sports area and shop within **500 m** of the campus centre, and stores them
with their real coordinates, so the pins match what the map shows.

```bash
npm run import:osm -- --replace        # first time: clears old places, then imports
npm run import:osm                     # later: adds new places, keeps your edits
npm run import:osm -- --radius=800     # search wider (default is 500 m)
```

- Only places **named in OpenStreetMap** are imported. If a building is missing, add it on
  openstreetmap.org and re-run the import.
- Categories (Hostel, Academic, Food, ...) are guessed from OSM tags and the name. Remove junk entries
  from **Operations → Locations → Remove**, or fine-tune pins with **Map → Edit positions**.
- Overpass is a free public service and is sometimes busy. The script retries across several servers;
  if all fail, wait a few minutes and run it again. A failed run never changes your data.

### Map and walking routes

Map tiles come from OpenStreetMap, and walking routes from the community OSRM service at
`routing.openstreetmap.de`. If routing is unreachable, the app shows a straight-line estimate and says
so. Both services are free with fair-use limits, which is fine for a student project. The
"© OpenStreetMap contributors" credit is shown on the map and in the footer.

### The campus assistant

The chat bubble calls `POST /api/chat`. The assistant is **rule-based**, not a generative AI. It reads the
live database and answers three kinds of question: about a named place, about shuttles / bikes / EV
charging (including seats currently free), and about a kind of place ("where can I eat?"). Anything else
gets a short hint about what it can help with. It never invents information, and place names in its
replies become "show on map" buttons. The endpoint is rate-limited to 15 requests per minute per IP.

### Security

- Passwords are hashed with bcrypt. Login uses JWT tokens that expire after 7 days.
- Public sign-up always creates student accounts. Admins are created only by the seed script.
- Admin-only routes check the user's role in the database on every request.
- Input is validated with Zod, and the API uses Helmet, CORS limits and rate limiting.

---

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
| GET | `/api/health` | public |

---

## Deploying

| Part | Where | Settings |
| --- | --- | --- |
| Database | **MongoDB Atlas** | Free cluster, a database user, and your host's IPs under Network Access |
| API | **Render** (Web Service) | Root directory `server`. Build `npm install && npm run build`. Start `npm start`. Add the env vars above, with `CLIENT_URL` set to your website's URL |
| Website | **Vercel** or **Netlify** | Root directory `client`. Build `npm run build`, output `dist`. Set `VITE_API_URL` to `https://<your-api-host>/api` |

Load the data into your hosted database once: put the Atlas connection string in a local `server/.env`,
run `npm run seed` and `npm run import:osm -- --replace`, then switch `.env` back.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Website shows no data, terminal shows `ECONNREFUSED` | The API is not running. Start `npm run dev` in `server` |
| `Missing required environment variable` | `server/.env` is missing, or `MONGODB_URI` / `JWT_SECRET` is empty |
| `MongoDB connection failed` | Local MongoDB service is not running (Windows: `services.msc` → MongoDB Server → Start), or the Atlas password / IP allow-list is wrong |
| `npm run import:osm` fails with `502` or an error page | Overpass is busy. Wait a few minutes and retry |
| Port 5000 already in use | Another server is still running. Close that terminal or change `PORT` |
| No **Operations** link | You are not signed in as the admin. Check `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then re-run `npm run seed` |
| A pin is slightly off | Sign in as admin → Map → **Edit positions** → drag the pin |

Never commit `server/.env`. If a secret ever leaks, rotate it immediately.
