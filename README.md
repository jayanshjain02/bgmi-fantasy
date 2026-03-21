# BGMI Fantasy Platform

A full-stack fantasy eSports platform for the BGMI competitive circuit.  
Users build a squad of 11 players, earn points from kills and placements, and compete on a live leaderboard.  
Admins control registration and enter match results through a dedicated dashboard.

---

## Project Structure

```
bgmi-fantasy-v2/
├── backend/                   Express + MongoDB API
│   ├── server.js              Entry point
│   ├── seed.js                Populates DB with teams & players
│   ├── .env.example           Environment variable template
│   ├── models/
│   │   ├── User.js            Username, saved team, teamSaved flag
│   │   ├── Player.js          Name, team ref, price, kill stats
│   │   ├── Team.js            Name, short code, color
│   │   ├── Match.js           Per-match team positions + kill entries
│   │   └── Settings.js        Singleton: registrationOpen, tournamentName
│   ├── routes/
│   │   ├── auth.js            User login (JWT), admin login
│   │   ├── players.js         CRUD — admin writes, public reads
│   │   ├── teams.js           CRUD — admin writes, public reads
│   │   ├── matches.js         Submit results, get scores
│   │   ├── users.js           Save team, leaderboard, list users
│   │   └── settings.js        Toggle registration, update tournament name
│   ├── middleware/
│   │   └── auth.js            requireAdmin / requireUser JWT guards
│   └── controllers/
│       └── scoring.js         Pure scoring logic (positionPoints, computeAllPlayerPoints)
│
└── frontend/                  Vite + React
    ├── index.html
    ├── vite.config.js         Dev proxy: /api → localhost:4000
    ├── .env.example
    └── src/
        ├── main.jsx
        ├── App.jsx            Routing: user flow + /admin route
        ├── index.css          Global styles
        ├── constants/
        │   └── theme.js       Color + font tokens
        ├── utils/
        │   ├── api.js         All fetch calls in one place
        │   └── scoring.js     Client-side validation mirrors backend
        ├── hooks/
        │   └── useApi.js      Generic data-fetching hook
        ├── components/
        │   ├── NavBar.jsx
        │   ├── PlayerCard.jsx
        │   └── SquadPanel.jsx
        └── pages/
            ├── LoginScreen.jsx
            ├── HomePage.jsx
            ├── TeamBuilder.jsx
            ├── StatsPage.jsx
            ├── LeaderboardPage.jsx
            ├── AdminLogin.jsx     Accessible at /admin
            └── AdminDashboard.jsx Registration toggle, player editor, match entry, user list
```

---

## Local Setup

### 1. Backend

```bash
cd backend
cp .env.example .env        # fill in MONGO_URI, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
npm install
npm run seed                 # populate MongoDB with 16 teams + 64 players
npm run dev                  # starts on port 4000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # VITE_API_URL can stay empty for local dev
npm install
npm run dev                  # starts on port 5173, proxies /api to :4000
```

### 3. Admin panel

Navigate to `http://localhost:5173/admin` and log in with the credentials you set in `backend/.env`.

---

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/user/login` | — | Register or log in by username, returns JWT |
| POST | `/api/auth/admin/login` | — | Log in with admin credentials, returns JWT |

### Settings
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/settings` | — | Get tournament settings |
| PATCH | `/api/settings` | Admin | Toggle registration, update name |

### Teams
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/teams` | — | List all teams |
| POST | `/api/teams` | Admin | Create team |
| PATCH | `/api/teams/:id` | Admin | Update team |
| DELETE | `/api/teams/:id` | Admin | Delete team |

### Players
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/players` | — | List all players (team populated) |
| POST | `/api/players` | Admin | Create player |
| PATCH | `/api/players/:id` | Admin | Update name, price, kills, team |
| DELETE | `/api/players/:id` | Admin | Delete player |

### Matches
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/matches` | — | List all completed matches |
| GET | `/api/matches/scores` | — | Computed fantasy points per player |
| POST | `/api/matches` | Admin | Submit match result (positions + kills) |
| DELETE | `/api/matches/:id` | Admin | Delete a match result |

### Users
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users/me` | User | Get current user's saved team |
| POST | `/api/users/team` | User | Save team of 11 (validates all rules server-side) |
| GET | `/api/users/leaderboard` | — | Ranked list of all users by score |
| GET | `/api/users` | Admin | List all registered users |

---

## Scoring Rules

| Event | Points |
|-------|--------|
| Kill | 1 pt per kill |
| 1st place | 5 pts |
| 2nd place | 4 pts |
| 3rd / 4th | 3 pts |
| 5th – 8th | 2 pts |
| 9th – 12th | 1 pt |
| 13th – 16th | 0 pts |

Placement points are awarded per player per match, based on their team's finishing position.

---

## Team Building Rules

- Exactly **11 players** required
- Max **2 players from the same team**
- Total price must not exceed **100 points**

All three rules are validated on both client (for live UI feedback) and server (for integrity).

---

## Deployment

### Backend → Railway / Render

1. Push `backend/` to a GitHub repo (or use a monorepo)
2. Set environment variables in the Railway/Render dashboard (same keys as `.env.example`)
3. Set start command: `node server.js`
4. Run the seed script once after first deploy: `node seed.js`

### Frontend → Vercel

1. Push `frontend/` to a GitHub repo
2. Set `VITE_API_URL` in Vercel environment variables to your Railway/Render backend URL  
   e.g. `https://bgmi-fantasy-api.railway.app`
3. Vercel auto-detects Vite — no extra config needed

### Admin access in production

Go to `https://your-vercel-url.app/admin` and log in with the credentials stored in your backend `.env`.

---

## Admin Workflow (match day)

1. Go to `/admin` → **Matches** tab
2. Click **"+ Enter Match"**
3. Set each team's finishing position (1–16, no duplicates)
4. Enter kill counts per player (leave blank for 0)
5. Click **"Submit Match Result"**

Scores update live for all users immediately.

To lock teams before a match day starts:
- Go to **Overview** tab → click **"Close Registration"**

To reopen after:
- Click **"Open Registration"**
